package app.stylemate.core.data.photo

import android.graphics.Bitmap
import app.stylemate.core.model.photo.BackgroundSegmenter
import app.stylemate.core.model.photo.Mask
import app.stylemate.core.model.photo.Pixels

/** Resultado de un proveedor: una máscara de primer plano, o un motivo claro de fallo. Nunca un "éxito" inventado. */
sealed interface SegmentationResult {
    /** `confidence` en [0, 1] si el proveedor puede estimarla; `null` si no. */
    data class Success(val mask: Mask, val confidence: Double?, val note: String = "") : SegmentationResult
    data class Failure(val reason: String, val cause: Throwable? = null) : SegmentationResult
}

/**
 * Punto de intercambio del módulo fotográfico: el resto del módulo solo conoce esta interfaz. Hoy hay un proveedor
 * de aprendizaje automático local (ML Kit, en `:app`) y uno clásico por color de fondo; mañana puede haber un modelo
 * específico de prendas. Cancelar = cancelar la corrutina que llama a [segment].
 */
interface GarmentSegmentationProvider {
    val id: String
    /** `false` si el proveedor no puede funcionar ahora (p. ej. el modelo aún no se descarga). */
    suspend fun isAvailable(): Boolean
    /** `bitmap` es la copia de trabajo (ya orientada); el proveedor no debe reciclarla. */
    suspend fun segment(bitmap: Bitmap): SegmentationResult
}

/** Respaldo sin modelos ni red; ver limitaciones en [BackgroundSegmenter]. */
class ClassicSegmentationProvider : GarmentSegmentationProvider {
    override val id = "classic-background"
    override suspend fun isAvailable() = true
    override suspend fun segment(bitmap: Bitmap): SegmentationResult {
        val px = bitmap.toPixels()
        val r = BackgroundSegmenter.segment(px)
        return SegmentationResult.Success(r.mask, r.confidence, r.note)
    }
}

internal fun Bitmap.toPixels(): Pixels {
    val a = IntArray(width * height)
    getPixels(a, 0, width, 0, 0, width, height)
    return Pixels(width, height, a)
}
