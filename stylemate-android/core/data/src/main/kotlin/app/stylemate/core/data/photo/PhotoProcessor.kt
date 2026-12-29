package app.stylemate.core.data.photo

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.net.Uri
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.photo.Box
import app.stylemate.core.model.photo.CanvasLayout
import app.stylemate.core.model.photo.Compositor
import app.stylemate.core.model.photo.Finding
import app.stylemate.core.model.photo.MaskOps
import app.stylemate.core.model.photo.MaskRefiner
import app.stylemate.core.model.photo.PhotoQuality
import app.stylemate.core.model.photo.Pixels
import app.stylemate.core.model.photo.QualityIssue
import app.stylemate.core.model.photo.QualityLevel
import app.stylemate.core.model.photo.QualityReport
import app.stylemate.core.model.photo.Severity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlin.math.max
import kotlin.math.roundToInt

/** Etapas con mensaje para el usuario; no se inventan porcentajes: solo se informa en qué etapa va. */
enum class ProcessingStage(val message: String) {
    PREPARING("Preparando fotografía"), IDENTIFYING("Identificando la prenda"), REMOVING("Eliminando el fondo"),
    ADJUSTING("Ajustando la imagen"), FINISHING("Preparando el resultado"),
}

/** Estado final; el nombre dice la verdad: `ORIGINAL_ONLY` = no se pudo recortar y se conserva solo la foto. */
enum class ProcessingStatus { PROCESSED, PROCESSED_WITH_WARNINGS, ORIGINAL_ONLY }

data class ProcessedPhoto(
    val source: Uri,
    /** PNG con transparencia en caché, o `null` si no hubo recorte válido. */
    val processed: Uri?,
    val status: ProcessingStatus,
    val quality: QualityReport,
    val provider: String?,
    val attempts: List<String>,
    val millis: Long,
    val width: Int?,
    val height: Int?,
    /** PNG opaco con la foto completa en el mismo lienzo que [processed]; sirve para restaurar zonas al corregir a mano. */
    val restoreBase: Uri? = null,
)

/**
 * Flujo del módulo fotográfico: orientación → calidad → segmentación (proveedores en orden) → refinado → alfa →
 * recorte → lienzo uniforme. No toca la foto original ni guarda en el armario: devuelve archivos en caché para que
 * el flujo existente de registro los guarde.
 */
class PhotoProcessor(
    private val photos: PhotoStore,
    private val providers: List<GarmentSegmentationProvider>,
) {
    suspend fun process(source: Uri, removeHanger: Boolean = true, onStage: (ProcessingStage) -> Unit = {}): ProcessedPhoto = withContext(Dispatchers.Default) {
        val t0 = System.currentTimeMillis()
        val attempts = mutableListOf<String>()
        onStage(ProcessingStage.PREPARING)
        val full = photos.decodeOriented(source, FULL_SIDE)
        try {
            currentCoroutineContext().ensureActive()
            val work = scaleDown(full, WORK_SIDE)
            try {
                val workPx = work.toPixels()
                val imageFindings = PhotoQuality.assessImage(workPx, full.width, full.height)

                onStage(ProcessingStage.IDENTIFYING)
                var chosen: Chosen? = null
                var bestFailure: List<Finding> = emptyList()
                for (p in providers) {
                    currentCoroutineContext().ensureActive()
                    if (!p.isAvailable()) { attempts += "${p.id}: no disponible"; continue }
                    when (val r = runCatching { p.segment(work) }.getOrElse { if (it is kotlinx.coroutines.CancellationException) throw it else SegmentationResult.Failure(it.message ?: "error", it) }) {
                        is SegmentationResult.Failure -> attempts += "${p.id}: ${r.reason}"
                        is SegmentationResult.Success -> {
                            val refined = MaskRefiner.refine(r.mask, workPx, r.confidence, removeHanger)
                            val blocking = refined?.findings.orEmpty().any { it.severity == Severity.BLOCKING }
                            attempts += "${p.id}: ${if (refined == null) "sin prenda" else if (blocking) "resultado dudoso" else "ok"} ${r.note}".trim()
                            if (refined != null && !blocking) { chosen = Chosen(p.id, refined.alpha, refined.box, refined.findings); break }
                            if (refined != null && bestFailure.isEmpty()) bestFailure = refined.findings
                        }
                    }
                }

                if (chosen == null) {
                    // No se simula éxito: se conserva solo la foto y se explica por qué.
                    val findings = imageFindings + bestFailure.ifEmpty { listOf(Finding(QualityIssue.NO_SUBJECT, Severity.BLOCKING)) }
                    return@withContext ProcessedPhoto(source, null, ProcessingStatus.ORIGINAL_ONLY, QualityReport.of(findings), null, attempts, elapsed(t0), full.width, full.height)
                }

                onStage(ProcessingStage.REMOVING)
                currentCoroutineContext().ensureActive()
                val alphaFull = MaskOps.resize(chosen.alpha, full.width, full.height)
                val fullPx = full.toPixels()
                val argb = Compositor.applyAlpha(fullPx, alphaFull)

                onStage(ProcessingStage.ADJUSTING)
                currentCoroutineContext().ensureActive()
                val sx = full.width.toDouble() / work.width; val sy = full.height.toDouble() / work.height
                val scaledBox = Box(
                    (chosen.box.left * sx).toInt(), (chosen.box.top * sy).toInt(),
                    ((chosen.box.right + 1) * sx).toInt() - 1, ((chosen.box.bottom + 1) * sy).toInt() - 1,
                )
                val crop = CanvasLayout.padded(scaledBox, full.width, full.height, pad = max(3, (full.width * 0.004).roundToInt()))
                val cropped = Bitmap.createBitmap(crop.width, crop.height, Bitmap.Config.ARGB_8888)
                val result: Bitmap
                var baseUri: Uri? = null
                try {
                    cropped.setPixels(argb, crop.top * full.width + crop.left, full.width, 0, 0, crop.width, crop.height)
                    val place = CanvasLayout.fit(crop)
                    result = Bitmap.createBitmap(CanvasLayout.CANVAS, CanvasLayout.CANVAS, Bitmap.Config.ARGB_8888)
                    val dst = android.graphics.Rect(place.dx, place.dy, place.dx + place.drawWidth, place.dy + place.drawHeight)
                    Canvas(result).drawBitmap(cropped, null, dst, Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG))
                    // Base para "Restaurar": la foto completa, opaca, con la misma escala y posición que el recorte.
                    baseUri = runCatching {
                        val k = place.drawWidth.toFloat() / crop.width
                        val base = Bitmap.createBitmap(CanvasLayout.CANVAS, CanvasLayout.CANVAS, Bitmap.Config.ARGB_8888)
                        try {
                            val opaque = Bitmap.createBitmap(full.width, full.height, Bitmap.Config.ARGB_8888)
                            try {
                                opaque.setPixels(IntArray(full.width * full.height) { fullPx.argb[it] or (0xFF shl 24) }, 0, full.width, 0, 0, full.width, full.height)
                                val left = place.dx - crop.left * k; val top = place.dy - crop.top * k
                                Canvas(base).drawBitmap(opaque, null, android.graphics.RectF(left, top, left + full.width * k, top + full.height * k), Paint(Paint.FILTER_BITMAP_FLAG))
                            } finally { opaque.recycle() }
                            photos.stagePng(base)
                        } finally { base.recycle() }
                    }.getOrNull()
                } finally { cropped.recycle() }

                onStage(ProcessingStage.FINISHING)
                val uri = try { photos.stagePng(result) } finally { result.recycle() }
                val report = QualityReport.of(imageFindings + chosen.findings)
                val status = if (report.level == QualityLevel.ADEQUATE) ProcessingStatus.PROCESSED else ProcessingStatus.PROCESSED_WITH_WARNINGS
                ProcessedPhoto(source, uri, status, report, chosen.provider, attempts, elapsed(t0), CanvasLayout.CANVAS, CanvasLayout.CANVAS, baseUri)
            } finally { work.recycle() }
        } finally { full.recycle() }
    }

    private class Chosen(val provider: String, val alpha: app.stylemate.core.model.photo.Mask, val box: Box, val findings: List<Finding>)

    private fun elapsed(t0: Long) = System.currentTimeMillis() - t0

    private fun scaleDown(b: Bitmap, maxSide: Int): Bitmap {
        val m = max(b.width, b.height)
        if (m <= maxSide) return b.copy(Bitmap.Config.ARGB_8888, false)
        val s = maxSide.toDouble() / m
        return Bitmap.createScaledBitmap(b, (b.width * s).roundToInt().coerceAtLeast(1), (b.height * s).roundToInt().coerceAtLeast(1), true)
    }

    private companion object {
        const val FULL_SIDE = 2048
        const val WORK_SIDE = 768
    }
}
