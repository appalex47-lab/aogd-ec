package app.stylemate.photo

import android.graphics.Bitmap
import app.stylemate.core.data.photo.GarmentSegmentationProvider
import app.stylemate.core.data.photo.SegmentationResult
import app.stylemate.core.model.photo.Mask
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest
import com.google.android.gms.tasks.Task
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenter
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/**
 * ML Kit Subject Segmentation (API beta, necesita Google Play services; el modelo se descarga una vez y después
 * corre sin conexión). Detecta "sujetos destacados", no prendas: por eso su resultado siempre pasa por la misma
 * evaluación de calidad que cualquier proveedor. Si Play services o el modelo no están, informa `isAvailable = false`
 * y el procesador usa el siguiente proveedor.
 */
class MlKitSegmentationProvider(private val context: android.content.Context) : GarmentSegmentationProvider {
    override val id = "mlkit-subject"

    private val segmenter: SubjectSegmenter by lazy {
        SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundConfidenceMask().build())
    }

    override suspend fun isAvailable(): Boolean = try {
        val client = ModuleInstall.getClient(context)
        val available = withTimeoutOrNull(4_000) { client.areModulesAvailable(segmenter).await() }
        if (available?.areModulesAvailable() == true) true
        else {
            // Pide la descarga en segundo plano; esta foto usará el proveedor de respaldo.
            runCatching { client.installModules(ModuleInstallRequest.newBuilder().addApi(segmenter).build()) }
            false
        }
    } catch (e: Exception) { false }

    override suspend fun segment(bitmap: Bitmap): SegmentationResult = try {
        val result = segmenter.process(InputImage.fromBitmap(bitmap, 0)).await()
        val buf = result.foregroundConfidenceMask ?: return SegmentationResult.Failure("el modelo no devolvió máscara")
        val n = bitmap.width * bitmap.height
        if (buf.remaining() < n) SegmentationResult.Failure("máscara de tamaño inesperado")
        else {
            val conf = FloatArray(n); buf.rewind(); buf.get(conf, 0, n)
            // Confianza media de los píxeles que el modelo da por prenda: proxy sencillo de qué tan decidido está.
            var s = 0.0; var c = 0
            for (v in conf) if (v >= 0.5f) { s += v; c++ }
            SegmentationResult.Success(Mask.fromConfidence(bitmap.width, bitmap.height, conf), if (c > 0) s / c else 0.0)
        }
    } catch (e: kotlinx.coroutines.CancellationException) { throw e }
    catch (e: Exception) { SegmentationResult.Failure(e.message ?: "falló el modelo", e) }
}

private suspend fun <T> Task<T>.await(): T = suspendCancellableCoroutine { cont ->
    addOnSuccessListener { cont.resume(it) }
    addOnFailureListener { cont.resumeWithException(it) }
    addOnCanceledListener { cont.cancel() }
}
