package app.stylemate.core.model.photo

import app.stylemate.core.model.ColorLab
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

data class BackgroundResult(val mask: Mask, val confidence: Double, val note: String = "")

/**
 * Segmentación clásica por color de fondo, sin modelos ni red. Es el respaldo cuando el modelo de aprendizaje no está
 * disponible y sirve bien con fondos lisos (pared, puerta, cama de un solo color).
 *
 * Idea: el color del fondo se aprende del borde de la foto (hasta 3 tonos), y se marca como fondo lo parecido a él
 * que esté conectado con el borde. **Limitaciones conocidas** (se avisan, no se disimulan): una prenda del mismo tono
 * que el fondo (blanco sobre blanco) se pierde, y los fondos con textura o muchos objetos bajan la confianza.
 */
object BackgroundSegmenter {
    fun segment(px: Pixels): BackgroundResult {
        val w = px.width; val h = px.height; val n = w * h
        val labs = Array(n) { ColorLab.rgbToLab(px.argb[it] and 0xFFFFFF) }

        val ring = max(2, (min(w, h) * 0.03).toInt())
        val sample = ArrayList<Int>()
        for (y in 0 until h) for (x in 0 until w) if (x < ring || y < ring || x >= w - ring || y >= h - ring) sample += y * w + x

        // k-medias (k ≤ 3) con arranque determinista por punto más lejano.
        val centers = ArrayList<DoubleArray>()
        val first = labs[sample[sample.size / 2]]; centers += doubleArrayOf(first.l, first.a, first.b)
        while (centers.size < 3) {
            val far = sample.maxByOrNull { i -> centers.minOf { d(labs[i], it) } } ?: break
            if (centers.minOf { d(labs[far], it) } < 18.0) break
            centers += doubleArrayOf(labs[far].l, labs[far].a, labs[far].b)
        }
        val assign = IntArray(sample.size)
        repeat(6) {
            sample.forEachIndexed { k, i -> assign[k] = centers.indices.minBy { c -> d(labs[i], centers[c]) } }
            for (c in centers.indices) {
                var sl = 0.0; var sa = 0.0; var sb = 0.0; var cnt = 0
                sample.forEachIndexed { k, i -> if (assign[k] == c) { sl += labs[i].l; sa += labs[i].a; sb += labs[i].b; cnt++ } }
                if (cnt > 0) { centers[c][0] = sl / cnt; centers[c][1] = sa / cnt; centers[c][2] = sb / cnt }
            }
        }
        // Radio de cada tono de fondo = media + 2.5 desviaciones de su propia dispersión (acotado).
        val radius = DoubleArray(centers.size)
        val share = DoubleArray(centers.size)
        for (c in centers.indices) {
            val ds = sample.indices.filter { assign[it] == c }.map { d(labs[sample[it]], centers[c]) }
            share[c] = ds.size.toDouble() / sample.size
            if (ds.isNotEmpty()) { val m = ds.average(); val sd = sqrt(ds.sumOf { (it - m) * (it - m) } / ds.size); radius[c] = (m + 2.5 * sd).coerceIn(9.0, 26.0) }
        }
        // Un tono es "fondo" si domina el borde Y aparece en al menos 3 de las 4 esquinas: así una prenda cortada por
        // el borde de la foto no se aprende como fondo.
        val cw = max(ring, (w * 0.08).toInt()); val ch = max(ring, (h * 0.08).toInt())
        fun corner(i: Int): Int { val x = i % w; val y = i / w; val l = x < cw; val r = x >= w - cw; val t = y < ch; val b = y >= h - ch
            return when { l && t -> 0; r && t -> 1; l && b -> 2; r && b -> 3; else -> -1 } }
        val inCorners = Array(centers.size) { BooleanArray(4) }
        sample.forEachIndexed { k, i -> val c = corner(i); if (c >= 0) inCorners[assign[k]][c] = true }
        val bg = centers.indices.filter { share[it] >= 0.12 && inCorners[it].count { v -> v } >= 3 }
        if (bg.isEmpty()) return BackgroundResult(Mask.empty(w, h), 0.0, "sin tono de fondo dominante")

        val candidate = BooleanArray(n) { i -> bg.any { c -> d(labs[i], centers[c]) <= radius[c] } }
        val explained = sample.count { candidate[it] }.toDouble() / sample.size

        // Relleno desde el borde: solo fondo conectado con el borde.
        val isBg = BooleanArray(n); val stack = IntArray(n); var sp = 0
        fun push(i: Int) { if (candidate[i] && !isBg[i]) { isBg[i] = true; stack[sp++] = i } }
        for (x in 0 until w) { push(x); push((h - 1) * w + x) }
        for (y in 0 until h) { push(y * w); push(y * w + w - 1) }
        while (sp > 0) {
            val p = stack[--sp]; val x = p % w; val y = p / w
            if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (y > 0) push(p - w); if (y < h - 1) push(p + w)
        }
        val fg = BooleanArray(n) { !isBg[it] }
        val mask = Mask.fromBooleans(w, h, fg)
        val frac = mask.fraction()
        val fgFactor = when { frac < 0.03 -> 0.2; frac > 0.92 -> 0.2; else -> 1.0 }
        // Si el fondo "explicado" es poco o hay muchos tonos, la escena es compleja.
        val conf = (explained * fgFactor * (if (bg.size >= 3) 0.8 else 1.0)).coerceIn(0.0, 1.0)
        return BackgroundResult(mask, conf, "tonos de fondo=${bg.size}, borde explicado=%.0f %%".format(explained * 100))
    }

    private fun d(l: app.stylemate.core.model.Lab, c: DoubleArray): Double {
        val dl = l.l - c[0]; val da = l.a - c[1]; val db = l.b - c[2]
        return sqrt(dl * dl + da * da + db * db)
    }
}

/** Resultado listo para pintar: alfa final, caja de recorte y hallazgos de calidad. */
class RefinedSubject(val alpha: Mask, val box: Box, val findings: List<Finding>, val subjectFraction: Double)

object MaskRefiner {
    /**
     * Máscara cruda → máscara final: umbral, limpieza de motas, cierre de grietas finas, relleno de huecos pequeños
     * y borde suave. Devuelve `null` si no hay prenda identificable. Se opera a la resolución de trabajo.
     */
    fun refine(raw: Mask, work: Pixels, backgroundConfidence: Double?, removeHanger: Boolean = false): RefinedSubject? {
        val w = raw.width; val h = raw.height
        var on = MaskOps.binarize(raw, 128)
        on = MaskOps.removeSpecks(on, w, h)
        on = MaskOps.dropBorderFragments(on, w, h)
        on = MaskOps.close(on, w, h, 1)
        on = MaskOps.fillSmallHoles(on, w, h)
        // Limpieza por color (fondo colado y cuerpo del gancho) y por forma (gancho delgado).
        on = ColorCleanup.clean(on, work, removeHangerBody = removeHanger)
        if (removeHanger) on = HangerTrimmer.trim(on, w, h)
        val box = MaskOps.boundingBox(on, w, h) ?: return null
        val findings = PhotoQuality.assessSubject(work, on, backgroundConfidence)
        if (findings.any { it.issue == QualityIssue.NO_SUBJECT }) return RefinedSubject(Mask.empty(w, h), box, findings, 0.0)
        val alpha = MaskOps.edgeAlpha(on, w, h, soft = raw)
        return RefinedSubject(alpha, box, findings, on.count { it }.toDouble() / (w * h))
    }
}
