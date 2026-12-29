package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Lab
import app.stylemate.core.model.photo.Pixels
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/** Criterios de píxel (provisionales). */
internal object SkinPixel {
    const val CB_MIN = 77.0; const val CB_MAX = 127.0; const val CR_MIN = 133.0; const val CR_MAX = 173.0
    const val SHADOW_L = 12.0; const val SPECULAR_L = 94.0
    fun isSkinRange(argb: Int): Boolean {
        val r = ((argb shr 16) and 255).toDouble(); val g = ((argb shr 8) and 255).toDouble(); val b = (argb and 255).toDouble()
        val cb = 128.0 - 0.168736 * r - 0.331264 * g + 0.5 * b
        val cr = 128.0 + 0.5 * r - 0.418688 * g - 0.081312 * b
        return cb in CB_MIN..CB_MAX && cr in CR_MIN..CR_MAX
    }
    fun isClipped(argb: Int): Boolean = ((argb shr 16) and 255) >= 250 && ((argb shr 8) and 255) >= 250 && (argb and 255) >= 250
}

/**
 * Píxeles → estadísticas robustas por región (mediana en CIELAB, MAD, fracción utilizable, fiabilidad). Trabaja en memoria sobre `Pixels`;
 * no guarda nada, no registra nada y devuelve solo `RegionMeasurement`. Todos los parámetros son provisionales y sin calibrar.
 */
object FaceRegionExtractor {
    private const val OUTLIER_FLOOR = 8.0
    private const val OUTLIER_K = 2.5
    private const val HAIR_RELIABILITY_CAP = 0.7
    private const val IRIS_RELIABILITY_CAP = 0.7
    /** Si el «cabello» medido es casi igual a la piel (calvicie, gorro claro, región mal colocada) no es una lectura de cabello. */
    private const val HAIR_SKIN_SIMILAR_DELTA_E = 10.0
    private const val HAIR_SKIN_SIMILAR_RELIABILITY = 0.2

    fun extract(px: Pixels, loc: FaceLocation): List<RegionMeasurement> {
        val all = FaceGeometry.regions(loc).map { measure(px, it) }
        val skin = all.filter { it.kind.isSkin && it.exclusion == null && it.pixelCount > 0 }
        if (skin.isEmpty()) return all
        val ref = Lab(skin.map { it.medianLab.l }.average(), skin.map { it.medianLab.a }.average(), skin.map { it.medianLab.b }.average())
        return all.map { r ->
            if (r.kind == RegionKind.HAIR && r.exclusion == null && r.pixelCount > 0 && ColorLab.deltaE76(r.medianLab, ref) < HAIR_SKIN_SIMILAR_DELTA_E)
                r.copy(reliability = min(r.reliability, HAIR_SKIN_SIMILAR_RELIABILITY)) else r
        }
    }

    private fun median(v: DoubleArray, n: Int): Double { val a = v.copyOf(n); a.sort(); return if (n % 2 == 1) a[n / 2] else (a[n / 2 - 1] + a[n / 2]) / 2 }
    private fun empty(kind: RegionKind, reason: RegionExclusionReason) = RegionMeasurement(kind, Lab(0.0, 0.0, 0.0), 0.0, 0, 0.0, 0.0, reason)

    internal fun measure(px: Pixels, s: RegionShape): RegionMeasurement {
        val x0 = max(0, Math.floor(s.cx - s.rx).toInt()); val x1 = min(px.width - 1, Math.ceil(s.cx + s.rx).toInt())
        val y0 = max(0, Math.floor(s.cy - s.ry).toInt()); val y1 = min(px.height - 1, Math.ceil(s.cy + s.ry).toInt())
        val nominal = max(1.0, Math.PI * s.rx * s.ry * (1.0 - s.innerFraction * s.innerFraction))
        if (x1 < x0 || y1 < y0) return empty(s.kind, RegionExclusionReason.TOO_FEW_PIXELS)
        val n0 = (x1 - x0 + 1) * (y1 - y0 + 1)
        val ls = DoubleArray(n0); val aa = DoubleArray(n0); val bb = DoubleArray(n0)
        var n = 0; var inside = 0
        for (y in y0..y1) for (x in x0..x1) {
            val dx = (x + 0.5 - s.cx) / s.rx; val dy = (y + 0.5 - s.cy) / s.ry
            val d2 = dx * dx + dy * dy
            if (d2 > 1.0 || d2 < s.innerFraction * s.innerFraction) continue
            inside++
            val c = px.argb[y * px.width + x]
            if (SkinPixel.isClipped(c)) continue
            val lab = ColorLab.rgbToLab(c)
            val ok = when {
                s.kind.isSkin -> SkinPixel.isSkinRange(c) && lab.l > SkinPixel.SHADOW_L && lab.l < SkinPixel.SPECULAR_L
                s.kind.isIris -> lab.l < 90.0
                else -> true
            }
            if (!ok) continue
            ls[n] = lab.l; aa[n] = lab.a; bb[n] = lab.b; n++
        }
        if (n == 0) return empty(s.kind, RegionExclusionReason.LOW_USABLE_FRACTION)
        var ml = median(ls, n); var ma = median(aa, n); var mb = median(bb, n)
        fun mad(v: DoubleArray, m: Double): Double = median(DoubleArray(n) { Math.abs(v[it] - m) }, n)
        var spread = 1.4826 * sqrt(mad(ls, ml).let { it * it } + mad(aa, ma).let { it * it } + mad(bb, mb).let { it * it })
        // Segunda pasada: fuera los píxeles lejos de la mediana (labios, cejas, vello, reflejos locales).
        val cut = max(OUTLIER_FLOOR, OUTLIER_K * spread)
        var k = 0
        for (i in 0 until n) { val dl = ls[i] - ml; val da = aa[i] - ma; val db = bb[i] - mb; if (sqrt(dl * dl + da * da + db * db) <= cut) { ls[k] = ls[i]; aa[k] = aa[i]; bb[k] = bb[i]; k++ } }
        if (k == 0) return empty(s.kind, RegionExclusionReason.LOW_USABLE_FRACTION)
        if (k < n) {
            n = k; ml = median(ls, n); ma = median(aa, n); mb = median(bb, n)
            spread = 1.4826 * sqrt(mad(ls, ml).let { it * it } + mad(aa, ma).let { it * it } + mad(bb, mb).let { it * it })
        }
        val usable = (n / nominal).coerceIn(0.0, 1.0)
        val coverage = if (inside == 0) 0.0 else (inside / nominal).coerceIn(0.0, 1.0)   // fracción dentro de la imagen
        var rel = Math.sqrt(usable * coverage) * (1.0 - ramp(spread, 5.0, 15.0))
        when {
            s.kind == RegionKind.HAIR -> rel = min(rel, HAIR_RELIABILITY_CAP)
            s.kind.isIris -> rel = min(rel, IRIS_RELIABILITY_CAP)
        }
        return RegionMeasurement(s.kind, Lab(ml, ma, mb), spread, n, usable, rel.coerceIn(0.0, 1.0))
    }
}
