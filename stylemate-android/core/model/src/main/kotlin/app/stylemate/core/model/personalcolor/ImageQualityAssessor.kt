package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.photo.Pixels
import app.stylemate.core.model.photo.PhotoQuality
import kotlin.math.hypot
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min

/**
 * Mide sobre los píxeles las `ImageQualityMetrics` que luego juzga `PersonalQualityPolicy`. Una métrica que no se puede medir de forma
 * honesta se devuelve como `null` («no medida»), nunca como un valor inventado. Parámetros provisionales y sin calibrar.
 */
object ImageQualityAssessor {
    private const val CLIP_HIGH_LUMA = 245.0
    private const val CLIP_LOW_LUMA = 8.0
    private const val NEUTRAL_CHROMA = 18.0
    private const val MIN_NEUTRAL_FRACTION = 0.02
    private const val MIN_SIDE_SKIN_PIXELS = 150
    private const val FOCUS_LOG_LO = 0.69897   // log10(5)
    private const val FOCUS_LOG_HI = 1.91381   // log10(81)

    fun assess(px: Pixels, loc: FaceLocation, originalWidth: Int, originalHeight: Int): ImageQualityMetrics {
        val b = loc.box
        val x0 = max(0, Math.floor(b.left).toInt()); val x1 = min(px.width - 1, Math.ceil(b.right).toInt())
        val y0 = max(0, Math.floor(b.top).toInt()); val y1 = min(px.height - 1, Math.ceil(b.bottom).toInt())
        val inFrame = b.insideFraction(px.width, px.height)
        if (x1 - x0 < 8 || y1 - y0 < 8) return ImageQualityMetrics(shortSidePx = min(originalWidth, originalHeight), faceInFrameFraction = inFrame)
        val cw = x1 - x0 + 1; val ch = y1 - y0 + 1
        val gray = DoubleArray(cw * ch); var high = 0; var low = 0
        var skinN = 0; var sumLeft = 0.0; var nLeft = 0; var sumRight = 0.0; var nRight = 0; var sumSkin = 0.0
        val midX = b.centerX
        val yLo = y0 + (ch * 0.15).toInt(); val yHi = y1 - (ch * 0.10).toInt()
        for (y in y0..y1) for (x in x0..x1) {
            val c = px.argb[y * px.width + x]
            val luma = 0.299 * ((c shr 16) and 255) + 0.587 * ((c shr 8) and 255) + 0.114 * (c and 255)
            gray[(y - y0) * cw + (x - x0)] = luma
            if (luma >= CLIP_HIGH_LUMA) high++
            if (luma <= CLIP_LOW_LUMA) low++
            if (SkinPixel.isSkinRange(c) && y in yLo..yHi) {
                val l = ColorLab.rgbToLab(c).l
                if (l > SkinPixel.SHADOW_L && l < SkinPixel.SPECULAR_L) {
                    skinN++; sumSkin += l
                    if (x + 0.5 < midX) { sumLeft += l; nLeft++ } else { sumRight += l; nRight++ }
                }
            }
        }
        val area = cw * ch
        val focus = ramp(log10(1.0 + PhotoQuality.focusMeasure(gray, cw, ch)), FOCUS_LOG_LO, FOCUS_LOG_HI)
        val shadow = if (nLeft >= MIN_SIDE_SKIN_PIXELS && nRight >= MIN_SIDE_SKIN_PIXELS) Math.abs(sumLeft / nLeft - sumRight / nRight) else null
        val faceL = if (skinN > 0) sumSkin / skinN else null
        return ImageQualityMetrics(
            shortSidePx = min(originalWidth, originalHeight),
            focus = focus,
            clippedHighFraction = high.toDouble() / area,
            clippedLowFraction = low.toDouble() / area,
            castMagnitude = castMagnitude(px, loc.box),
            lateralShadow = shadow,
            backlight = if (faceL == null) null else ringLightness(px, loc)?.let { it - faceL },
            faceInFrameFraction = inFrame,
            skinPixelFraction = skinN.toDouble() / area,
        )
    }

    /** L* medio de un anillo alrededor del rostro (fondo inmediato); `null` si no hay anillo dentro de la imagen. */
    private fun ringLightness(px: Pixels, loc: FaceLocation): Double? {
        val b = loc.box; val mx = b.width * 0.3; val my = b.height * 0.3
        val x0 = max(0, (b.left - mx).toInt()); val x1 = min(px.width - 1, (b.right + mx).toInt())
        val y0 = max(0, (b.top - my).toInt()); val y1 = min(px.height - 1, (b.bottom + my).toInt())
        var s = 0.0; var n = 0
        var y = y0
        while (y <= y1) {
            var x = x0
            while (x <= x1) {
                if (!(x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)) { s += ColorLab.rgbToLab(px.argb[y * px.width + x]).l; n++ }
                x += 2
            }
            y += 2
        }
        return if (n < 50) null else s / n
    }

    /**
     * Sesgo de iluminación estimado con los píxeles casi neutros fuera de la caja del rostro (fondo, ropa gris): magnitud de la mediana
     * a*b*. Si hay pocos píxeles así (< 2 %), **no se mide**: sin referencia neutra el sesgo es indistinguible de un color real.
     */
    private fun castMagnitude(px: Pixels, face: FaceBox): Double? {
        val step = max(1, Math.sqrt(px.width.toDouble() * px.height / 40000.0).toInt())
        val aa = ArrayList<Double>(); val bb = ArrayList<Double>(); var total = 0
        var y = 0
        while (y < px.height) {
            var x = 0
            while (x < px.width) {
                total++
                val c = px.argb[y * px.width + x]
                // Se excluye el rostro por posición (no por rango de color: un gris con dominante cálida parece piel).
                if (!(x >= face.left && x <= face.right && y >= face.top && y <= face.bottom)) {
                    val lab = ColorLab.rgbToLab(c)
                    if (lab.chroma < NEUTRAL_CHROMA && lab.l in 20.0..95.0) { aa += lab.a; bb += lab.b }
                }
                x += step
            }
            y += step
        }
        if (aa.size < MIN_NEUTRAL_FRACTION * total || aa.size < 30) return null
        aa.sort(); bb.sort()
        return hypot(aa[aa.size / 2], bb[bb.size / 2])
    }
}
