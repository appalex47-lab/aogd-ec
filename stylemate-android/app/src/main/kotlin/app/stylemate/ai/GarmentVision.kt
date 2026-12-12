package app.stylemate.ai

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.net.Uri
import android.util.Base64
import app.stylemate.core.model.engine.AiVision
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Reconocimiento de una prenda por IA a partir de su foto. Solo se llama tras el consentimiento de la persona para ESA prenda.
 * Se envía una sola imagen reducida (máx. 512 px, JPEG sin metadatos ni EXIF); no se guarda en el servidor.
 */
@Singleton
class GarmentVision @Inject constructor(@ApplicationContext private val context: Context) {
    sealed interface Source { data class FromUri(val uri: Uri) : Source; data class FromFile(val path: String) : Source }

    suspend fun analyze(source: Source, category: String, subcategories: List<String>): AiVision.Reply = withContext(Dispatchers.IO) {
        val b64 = prepare(source) ?: return@withContext AiVision.Reply.Error("No se pudo preparar la imagen.")
        try {
            val conn = URL(CohereClient.PROXY_URL.replace("/explain", "/analyze")).openConnection() as HttpURLConnection
            try {
                conn.requestMethod = "POST"; conn.connectTimeout = 10_000; conn.readTimeout = 40_000; conn.doOutput = true
                conn.setRequestProperty("Content-Type", "application/json"); conn.setRequestProperty("Accept", "application/json")
                conn.outputStream.use { it.write(AiVision.request(b64, category, subcategories).toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val body = stream?.use { s -> s.readBytes().take(50_000).toByteArray().toString(Charsets.UTF_8) }.orEmpty()
                AiVision.parse(code, body, subcategories)
            } finally { conn.disconnect() }
        } catch (e: java.io.IOException) {
            AiVision.Reply.Error("No se pudo conectar con la IA. Revisa tu conexión.")
        }
    }

    /** JPEG reducido en base64, con el recorte (si es transparente) puesto sobre gris claro. `null` si no se puede leer. */
    private fun prepare(source: Source): String? = runCatching {
        val opened = when (source) {
            is Source.FromUri -> { { context.contentResolver.openInputStream(source.uri) } }
            is Source.FromFile -> { { File(source.path).inputStream() } }
        }
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        opened()?.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0) return null
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= SIDE) sample *= 2
        val bmp = opened()?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) } ?: return null
        val scale = minOf(1f, SIDE.toFloat() / maxOf(bmp.width, bmp.height))
        val w = (bmp.width * scale).toInt().coerceAtLeast(1); val h = (bmp.height * scale).toInt().coerceAtLeast(1)
        val flat = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        Canvas(flat).apply { drawColor(Color.rgb(245, 245, 245)); drawBitmap(Bitmap.createScaledBitmap(bmp, w, h, true), 0f, 0f, null) }
        val out = ByteArrayOutputStream()
        flat.compress(Bitmap.CompressFormat.JPEG, 80, out)
        bmp.recycle(); flat.recycle()
        val encoded = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        encoded.takeIf { it.length <= AiVision.MAX_IMAGE_CHARS }
    }.getOrNull()

    private companion object { const val SIDE = 512 }
}
