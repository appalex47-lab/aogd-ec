package app.stylemate.core.data.storage

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import androidx.exifinterface.media.ExifInterface
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException
import java.io.OutputStream
import java.util.UUID

class PhotoImportException(message: String, cause: Throwable? = null) : IOException(message, cause)

data class StoredFile(val id: String, val relativePath: String, val width: Int, val height: Int, val bytes: Long)

/** Foto original y miniatura ya escritas en disco. */
/** `catalog` = imagen procesada (recorte con transparencia), si el módulo fotográfico la generó. */
data class StoredPhoto(val original: StoredFile, val thumbnail: StoredFile, val catalog: StoredFile? = null)

/**
 * Almacén privado de fotografías (Modelo de datos §9). Vive en `filesDir/photos`, no es visible en la galería.
 * Al importar, la imagen se reescribe: aplica la orientación EXIF y descarta todos los metadatos (ubicación incluida).
 */
class PhotoStore(
    private val context: Context,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) {
    private val root = File(context.filesDir, "photos").apply { mkdirs() }
    private val staging = File(context.cacheDir, "staging").apply { mkdirs() }

    fun resolve(relativePath: String): File = File(root, relativePath)

    /** Copia una imagen elegida (p. ej. del selector de fotos) a caché para no depender del permiso temporal del URI. */
    suspend fun stageToCache(source: Uri): Uri = withContext(io) {
        val target = File(staging, "${UUID.randomUUID()}.tmp")
        try {
            val input = context.contentResolver.openInputStream(source)
                ?: throw PhotoImportException("No se pudo abrir la imagen")
            input.use { src -> target.outputStream().use { src.copyTo(it) } }
        } catch (e: IOException) {
            target.delete()
            throw if (e is PhotoImportException) e else PhotoImportException("No se pudo copiar la imagen", e)
        }
        Uri.fromFile(target)
    }

    fun newCameraFile(): File = File(staging, "${UUID.randomUUID()}.jpg")

    /** Borra el archivo de caché si el URI apunta a la zona de staging. */
    fun discardStaged(uri: Uri) {
        val file = uri.path?.let(::File) ?: return
        if (file.parentFile?.canonicalPath == staging.canonicalPath) file.delete()
    }

    /**
     * Guarda la original (siempre) y la miniatura. Si hay imagen procesada (`processed`, con transparencia), se
     * guarda además como "catálogo" y la miniatura se genera de ella; la original no se modifica nunca.
     */
    suspend fun import(ownerFolder: String, ownerId: String, source: Uri, processed: Uri? = null): StoredPhoto = withContext(io) {
        val bitmap = decode(source)
        val processedBitmap = processed?.let { runCatching { decode(it) }.getOrNull() }
        try {
            val photoId = UUID.randomUUID().toString()
            val originalRel = "$ownerFolder/$ownerId/original/$photoId.jpg"
            val thumbRel = "$ownerFolder/$ownerId/thumb/$photoId.webp"
            val catalogRel = "$ownerFolder/$ownerId/catalog/$photoId.webp"
            val written = mutableListOf<String>()
            try {
                val original = write(bitmap, originalRel, photoId, MAX_ORIGINAL_SIDE) { it.compress(Bitmap.CompressFormat.JPEG, 90, this) }
                written += originalRel
                val catalog = processedBitmap?.let { pb ->
                    write(pb, catalogRel, photoId, MAX_ORIGINAL_SIDE) { it.compress(webpLossless(), 100, this) }.also { written += catalogRel }
                }
                val thumb = write(processedBitmap ?: bitmap, thumbRel, photoId, THUMB_SIDE) { it.compress(webp(), 85, this) }
                StoredPhoto(original, thumb, catalog)
            } catch (e: Exception) {
                delete(written); throw e
            }
        } finally {
            bitmap.recycle(); processedBitmap?.recycle()
        }
    }

    /** Decodifica con orientación EXIF aplicada y lado mayor ≤ `maxSide`. Lo usa el módulo fotográfico. */
    fun decodeOriented(source: Uri, maxSide: Int = MAX_ORIGINAL_SIDE): Bitmap = decode(source, maxSide)

    /** Escribe un bitmap procesado en caché (PNG con alfa) y devuelve su URI; se borra con [discardStaged]. */
    suspend fun stagePng(bitmap: Bitmap): Uri = withContext(io) {
        val target = File(staging, "${UUID.randomUUID()}.png")
        try {
            val ok = target.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            if (!ok) throw PhotoImportException("No se pudo guardar la imagen procesada")
        } catch (e: IOException) {
            target.delete(); throw PhotoImportException("No se pudo guardar la imagen procesada (¿sin espacio?)", e)
        }
        Uri.fromFile(target)
    }

    fun delete(relativePaths: Collection<String>) {
        relativePaths.forEach { path ->
            val file = resolve(path)
            file.delete()
            // Limpia carpetas vacías hasta la raíz de fotos.
            var dir = file.parentFile
            while (dir != null && dir != root && dir.list().isNullOrEmpty()) {
                dir.delete(); dir = dir.parentFile
            }
        }
    }

    /** Rutas relativas de todos los archivos existentes; lo usa el verificador de integridad (Fase 5). */
    fun allRelativePaths(): Set<String> =
        root.walkTopDown().filter { it.isFile }.map { it.relativeTo(root).invariantSeparatorsPath }.toSet()

    private fun decode(source: Uri, maxSide: Int = MAX_ORIGINAL_SIDE): Bitmap {
        val resolver = context.contentResolver
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        // Con inJustDecodeBounds, decodeStream devuelve siempre null: solo importa que el flujo se pueda abrir.
        val stream = resolver.openInputStream(source) ?: throw PhotoImportException("No se pudo abrir la imagen")
        stream.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw PhotoImportException("La imagen no es válida")

        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
        val options = BitmapFactory.Options().apply { inSampleSize = sample }
        val raw = resolver.openInputStream(source)?.use { BitmapFactory.decodeStream(it, null, options) }
            ?: throw PhotoImportException("No se pudo decodificar la imagen")

        val orientation = resolver.openInputStream(source)?.use {
            ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        } ?: ExifInterface.ORIENTATION_NORMAL
        val matrix = Matrix()
        when (orientation) {
            ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
            ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
            ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
            ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
            ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
            ExifInterface.ORIENTATION_TRANSPOSE -> { matrix.postRotate(90f); matrix.postScale(-1f, 1f) }
            ExifInterface.ORIENTATION_TRANSVERSE -> { matrix.postRotate(270f); matrix.postScale(-1f, 1f) }
        }
        if (matrix.isIdentity) return raw
        val rotated = Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, matrix, true)
        if (rotated !== raw) raw.recycle()
        return rotated
    }

    /** Escribe en un temporal y renombra de forma atómica; así nunca queda un archivo a medias. */
    private fun write(
        source: Bitmap,
        relativePath: String,
        id: String,
        maxSide: Int,
        encode: OutputStream.(Bitmap) -> Boolean,
    ): StoredFile {
        val scale = minOf(1f, maxSide.toFloat() / maxOf(source.width, source.height))
        val scaled = if (scale < 1f) {
            Bitmap.createScaledBitmap(
                source,
                (source.width * scale).toInt().coerceAtLeast(1),
                (source.height * scale).toInt().coerceAtLeast(1),
                true,
            )
        } else source
        val target = resolve(relativePath)
        target.parentFile?.mkdirs()
        val tmp = File(target.parentFile, "${target.name}.part")
        try {
            val ok = tmp.outputStream().use { it.encode(scaled) }
            if (!ok) throw PhotoImportException("No se pudo codificar la imagen")
            if (!tmp.renameTo(target)) throw PhotoImportException("No se pudo guardar la imagen")
            return StoredFile(id, relativePath, scaled.width, scaled.height, target.length())
        } catch (e: IOException) {
            target.delete()
            throw if (e is PhotoImportException) e else PhotoImportException("Error al guardar la imagen (¿sin espacio?)", e)
        } finally {
            if (scaled !== source) scaled.recycle()
            tmp.delete()
        }
    }

    @Suppress("DEPRECATION")
    private fun webpLossless(): Bitmap.CompressFormat =
        if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSLESS else Bitmap.CompressFormat.PNG

    @Suppress("DEPRECATION")
    private fun webp(): Bitmap.CompressFormat =
        if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP

    private companion object {
        const val MAX_ORIGINAL_SIDE = 2048
        const val THUMB_SIDE = 384
    }
}
