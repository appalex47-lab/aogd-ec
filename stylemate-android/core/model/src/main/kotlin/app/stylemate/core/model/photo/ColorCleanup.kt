package app.stylemate.core.model.photo

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Lab
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * Limpieza de la máscara usando el color, para lo que la forma sola no resuelve (§5.3):
 *  1. **Fondo colado:** en una franja junto al borde de la prenda, los píxeles que se parecen mucho más al color del
 *     fondo que al de la prenda se quitan (p. ej. un trozo de madera atrapado entre el gancho y el cuello).
 *  2. **Gancho visible arriba:** en la parte superior, lo que es muy distinto del color de la prenda, de tono neutro
 *     (gris, negro, blanco, metal) y asoma en la silueta (el cuerpo del gancho) se quita, solo si es poco y la prenda es de colores bastante uniformes.
 * **Límite conocido:** un cuello o ribete neutro y contrastante (p. ej. cuello blanco en una prenda oscura) se confunde con un gancho; para eso está el interruptor. Ambos pasos son conservadores y se aplican solo si hay evidencia clara; los umbrales son iniciales.
 */
object ColorCleanup {
    private const val BG_NEAR = 16.0
    private const val SUBJECT_FAR = 18.0
    private const val OUTLIER = 26.0
    private const val NEUTRAL_CHROMA = 18.0

    fun clean(on: BooleanArray, px: Pixels, removeHangerBody: Boolean): BooleanArray {
        val w = px.width; val h = px.height
        val box = MaskOps.boundingBox(on, w, h) ?: return on
        val area = on.count { it }
        val bw = box.width
        val labs = arrayOfNulls<Lab>(on.size)
        fun lab(i: Int): Lab = labs[i] ?: ColorLab.rgbToLab(px.argb[i] and 0xFFFFFF).also { labs[i] = it }

        // Modelo de color de la prenda: píxeles bien dentro de la máscara.
        val interior = MaskOps.erode(on, w, h, max(3, (bw * 0.025).toInt()))
        val subject = centers(interior.indices.filter { interior[it] }, ::lab, 0.10)
        if (subject.isEmpty()) return on

        var out = on

        // 1) Fondo colado en la franja del borde.
        val ring = MaskOps.dilate(on, w, h, max(4, (bw * 0.04).toInt()))
        val bgIdx = on.indices.filter { ring[it] && !on[it] }
        val bg = centers(bgIdx, ::lab, 0.10)
        if (bg.isNotEmpty()) {
            val deep = MaskOps.erode(on, w, h, max(4, (bw * 0.035).toInt()))
            val cleaned = on.copyOf()
            var removed = 0
            for (i in on.indices) if (on[i] && !deep[i]) {
                val l = lab(i)
                val dB = bg.minOf { dist(l, it) }; val dS = subject.minOf { dist(l, it) }
                if (dB < BG_NEAR && dB < 0.6 * dS && dS > SUBJECT_FAR) { cleaned[i] = false; removed++ }
            }
            // Si se iba a quitar una parte grande de la prenda, algo no cuadra (prenda del color del fondo): no tocar.
            if (removed < area * 0.08) out = MaskOps.removeSpecks(cleaned, w, h, 0.02)
        }

        // 1b) Fondo atrapado arriba (p. ej. madera entre el gancho y el cuello): en el 28 % superior, zonas del color del
        // fondo y muy distintas de la prenda, aunque estén rodeadas, se quitan si son pequeñas.
        if (bg.isNotEmpty() && removeHangerBody) {
            val top = box.top + (box.height * 0.28).toInt()
            val like = BooleanArray(on.size)
            for (y in box.top..min(top, h - 1)) for (x in box.left..box.right) {
                val i = y * w + x
                if (!out[i]) continue
                val l = lab(i)
                val dB = bg.minOf { dist(l, it) }; val dS = subject.minOf { dist(l, it) }
                if (dB < BG_NEAR && dB < 0.6 * dS && dS > SUBJECT_FAR) like[i] = true
            }
            val (lbl, comps) = MaskOps.components(like, w, h)
            val kill = BooleanArray(on.size)
            comps.forEachIndexed { c, comp ->
                if (comp.area in 12..(area * 0.03).toInt()) for (y in comp.box.top..comp.box.bottom) for (x in comp.box.left..comp.box.right) if (lbl[y * w + x] == c + 1) kill[y * w + x] = true
            }
            if (kill.any { it }) out = BooleanArray(on.size) { out[it] && !kill[it] }
        }

        // 2) Cuerpo del gancho: partes muy distintas del color de la prenda en la franja superior que dan a la silueta.
        if (removeHangerBody) out = trimTopOutliers(out, px, subject, ::lab, box, area)
        return out
    }

    private fun trimTopOutliers(on: BooleanArray, px: Pixels, subject: List<DoubleArray>, lab: (Int) -> Lab, box: Box, area: Int): BooleanArray {
        val w = px.width; val h = px.height
        // La prenda debe ser de colores bastante uniformes: si no, no se arriesga.
        val inside = on.indices.filter { on[it] }
        val step = max(1, inside.size / 20_000)
        var near = 0; var n = 0
        var k = 0
        while (k < inside.size) { val l = lab(inside[k]); if (subject.minOf { dist(l, it) } <= OUTLIER) near++; n++; k += step }
        if (n == 0 || near.toDouble() / n < 0.85) return on

        val bandBottom = box.top + (box.height * 0.18).toInt()
        val outlier = BooleanArray(on.size)
        for (y in box.top..min(bandBottom, h - 1)) for (x in box.left..box.right) {
            val i = y * w + x
            val l = lab(i)
            // Solo tonos neutros (gris, negro, blanco, metal): un cuello o capucha de color son parte de la prenda.
            if (on[i] && sqrt(l.a * l.a + l.b * l.b) < NEUTRAL_CHROMA && subject.minOf { dist(l, it) } > OUTLIER) outlier[i] = true
        }
        val (label, comps) = MaskOps.components(outlier, w, h)
        val remove = BooleanArray(on.size)
        comps.forEachIndexed { c, comp ->
            if (comp.area > area * 0.04 || comp.area < 6) return@forEachIndexed
            // Debe dar a la silueta por arriba: algún píxel suyo es el más alto de su columna dentro de la máscara.
            var facesUp = false
            loop@ for (y in comp.box.top..comp.box.bottom) for (x in comp.box.left..comp.box.right) {
                if (label[y * w + x] == c + 1 && (y == 0 || !on[(y - 1) * w + x])) { facesUp = true; break@loop }
            }
            if (facesUp) for (y in comp.box.top..comp.box.bottom) for (x in comp.box.left..comp.box.right) if (label[y * w + x] == c + 1) remove[y * w + x] = true
        }
        if (remove.none { it }) return on
        val out = BooleanArray(on.size) { on[it] && !remove[it] }
        return MaskOps.removeSpecks(out, w, h, 0.02)
    }

    private fun dist(a: Lab, c: DoubleArray): Double {
        val dl = a.l - c[0]; val da = a.a - c[1]; val db = a.b - c[2]
        return sqrt(dl * dl + da * da + db * db)
    }

    /** Centros de color (k ≤ 3, arranque determinista) con al menos `minShare` de las muestras. */
    private fun centers(idx: List<Int>, lab: (Int) -> Lab, minShare: Double): List<DoubleArray> {
        if (idx.isEmpty()) return emptyList()
        val step = max(1, idx.size / 4000)
        val s = idx.filterIndexed { k, _ -> k % step == 0 }.map { lab(it) }
        val c = ArrayList<DoubleArray>()
        c += doubleArrayOf(s[s.size / 2].l, s[s.size / 2].a, s[s.size / 2].b)
        while (c.size < 3) {
            val far = s.maxByOrNull { l -> c.minOf { dist(l, it) } } ?: break
            if (c.minOf { dist(far, it) } < 16.0) break
            c += doubleArrayOf(far.l, far.a, far.b)
        }
        val assign = IntArray(s.size)
        repeat(6) {
            s.forEachIndexed { i, l -> assign[i] = c.indices.minBy { k -> dist(l, c[k]) } }
            for (k in c.indices) {
                var a = 0.0; var b = 0.0; var d = 0.0; var cnt = 0
                s.forEachIndexed { i, l -> if (assign[i] == k) { a += l.l; b += l.a; d += l.b; cnt++ } }
                if (cnt > 0) { c[k][0] = a / cnt; c[k][1] = b / cnt; c[k][2] = d / cnt }
            }
        }
        return c.indices.filter { k -> assign.count { it == k }.toDouble() / s.size >= minShare }.map { c[it] }
    }
}
