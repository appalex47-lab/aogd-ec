package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.photo.Pixels
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

data class PointD(val x: Double, val y: Double) { init { require(x.isFinite() && y.isFinite()) { "Punto no finito" } } }

/** Rectángulo del rostro en píxeles de la imagen que se analiza. */
data class FaceBox(val left: Double, val top: Double, val right: Double, val bottom: Double) {
    init {
        require(left.isFinite() && top.isFinite() && right.isFinite() && bottom.isFinite()) { "Caja no finita" }
        require(right > left && bottom > top) { "Caja vacía o invertida" }
    }
    val width: Double get() = right - left
    val height: Double get() = bottom - top
    val centerX: Double get() = (left + right) / 2
    /** Fracción del área de la caja que cae dentro de una imagen `w × h`. */
    fun insideFraction(w: Int, h: Int): Double {
        val iw = max(0.0, min(right, w.toDouble()) - max(left, 0.0)); val ih = max(0.0, min(bottom, h.toDouble()) - max(top, 0.0))
        return iw * ih / (width * height)
    }
}

enum class LocatorSource(val labelEs: String) { GUIDED_FRAME("marco guiado"), AUTO_ANDROID("detección automática del sistema"), MANUAL("ajuste manual de la persona") }

/**
 * Dónde está el rostro. Es solo un **localizador**: saber dónde está la cara no es segmentar piel, cabello ni ojos.
 * Los ojos (opcionales) permiten medir el iris; sin ellos el color de ojos se declara.
 */
data class FaceLocation(val box: FaceBox, val leftEye: PointD? = null, val rightEye: PointD? = null, val source: LocatorSource, val confidence: Double? = null) {
    init {
        require((leftEye == null) == (rightEye == null)) { "Se necesitan ambos ojos o ninguno" }
        if (leftEye != null && rightEye != null) require(leftEye.x < rightEye.x) { "El ojo izquierdo (de la imagen) debe quedar a la izquierda" }
        require(confidence == null || confidence in 0.0..1.0) { "Confianza fuera de [0,1]" }
    }
    val eyeDistance: Double? get() = if (leftEye != null && rightEye != null) abs(rightEye.x - leftEye.x) else null

    /** Corrección manual: desplaza y escala la caja (y los ojos con ella); el resultado pasa a ser `MANUAL`. */
    fun adjusted(dx: Double, dy: Double, scale: Double = 1.0): FaceLocation {
        require(scale.isFinite() && scale in 0.25..4.0 && dx.isFinite() && dy.isFinite()) { "Ajuste no válido" }
        fun p(q: PointD) = PointD(box.centerX + (q.x - box.centerX) * scale + dx, (box.top + box.bottom) / 2 + (q.y - (box.top + box.bottom) / 2) * scale + dy)
        val cx = box.centerX; val cy = (box.top + box.bottom) / 2
        val nb = FaceBox(cx + (box.left - cx) * scale + dx, cy + (box.top - cy) * scale + dy, cx + (box.right - cx) * scale + dx, cy + (box.bottom - cy) * scale + dy)
        return FaceLocation(nb, leftEye?.let(::p), rightEye?.let(::p), LocatorSource.MANUAL, null)
    }
}

/** Implementaciones: `GuidedFrameLocator` (puro) y, en la app, el localizador de Android. Nunca debe guardar ni registrar la imagen. */
fun interface FaceLocator { fun locate(image: Pixels): FaceLocation? }

/** La persona encuadra el rostro dentro de un óvalo guía: la caja es la del óvalo. Sin ojos (el iris se declara). */
class GuidedFrameLocator(private val widthFraction: Double = 0.52, private val heightFraction: Double = 0.72, private val centerY: Double = 0.50) : FaceLocator {
    init { require(widthFraction in 0.2..1.0 && heightFraction in 0.2..1.0 && centerY in 0.0..1.0) }
    override fun locate(image: Pixels): FaceLocation {
        val w = image.width.toDouble(); val h = image.height.toDouble()
        return FaceLocation(FaceBox(w * (0.5 - widthFraction / 2), h * (centerY - heightFraction / 2), w * (0.5 + widthFraction / 2), h * (centerY + heightFraction / 2)), source = LocatorSource.GUIDED_FRAME)
    }
}

/** Elipse (o círculo) candidata sobre la imagen. */
data class RegionShape(val kind: RegionKind, val cx: Double, val cy: Double, val rx: Double, val ry: Double, val innerFraction: Double = 0.0)

/** Geometría de regiones a partir del rostro (provisional: proporciones medias, no mide anatomía). */
object FaceGeometry {
    fun regions(loc: FaceLocation): List<RegionShape> {
        val b = loc.box; val w = b.width; val h = b.height
        val out = mutableListOf(
            RegionShape(RegionKind.FOREHEAD, b.centerX, b.top + 0.17 * h, 0.20 * w, 0.06 * h),
            RegionShape(RegionKind.CHEEK_LEFT, b.left + 0.27 * w, b.top + 0.62 * h, 0.11 * w, 0.08 * h),
            RegionShape(RegionKind.CHEEK_RIGHT, b.left + 0.73 * w, b.top + 0.62 * h, 0.11 * w, 0.08 * h),
            RegionShape(RegionKind.JAW, b.centerX, b.top + 0.86 * h, 0.12 * w, 0.04 * h),
            RegionShape(RegionKind.HAIR, b.centerX, b.top - 0.10 * h, 0.30 * w, 0.07 * h),
        )
        val d = loc.eyeDistance
        if (d != null && loc.leftEye != null && loc.rightEye != null) {
            val r = d * 0.085
            out += RegionShape(RegionKind.IRIS_LEFT, loc.leftEye.x, loc.leftEye.y, r, r, innerFraction = 0.4)
            out += RegionShape(RegionKind.IRIS_RIGHT, loc.rightEye.x, loc.rightEye.y, r, r, innerFraction = 0.4)
        }
        return out
    }
}
