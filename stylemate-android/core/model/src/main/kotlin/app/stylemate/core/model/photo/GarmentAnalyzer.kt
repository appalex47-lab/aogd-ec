package app.stylemate.core.model.photo

import app.stylemate.core.model.Lab
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.Pattern
import kotlin.math.abs
import kotlin.math.sqrt

/**
 * Sugerencia local de color y estampado a partir de los píxeles de la prenda. Sin IA ni internet.
 * Es una sugerencia (Attr.AI con confianza): la persona siempre puede corregirla.
 */
data class GarmentAnalysis(
    /** RGB (sin alfa) del color nombrado más cercano al dominante. */
    val primaryRgb: Int,
    val primaryName: String,
    val primaryConfidence: Float,
    /** Otros colores nombrados con presencia relevante (≥ 15 % de la prenda). */
    val secondaryRgb: List<Int>,
    val pattern: Pattern?,
    val patternConfidence: Float,
)

object GarmentAnalyzer {
    private const val K = 5
    private const val MERGE_DE = 14.0
    private const val MIN_PIXELS = 150

    /**
     * @param useAlpha true si [px] es un recorte (alfa = prenda); false para una foto completa: se mira solo el centro.
     */
    fun analyze(px: Pixels, useAlpha: Boolean): GarmentAnalysis? {
        val inside = BooleanArray(px.width * px.height)
        if (useAlpha) {
            val w = px.width; val h = px.height
            for (y in 0 until h) for (x in 0 until w) {
                val i = y * w + x
                if ((px.argb[i] ushr 24) < 250) continue
                // Se descartan los bordes de la prenda (halo de mezcla con el fondo).
                var edge = false
                for ((dx, dy) in EDGE) {
                    val nx = x + dx; val ny = y + dy
                    if (nx !in 0 until w || ny !in 0 until h || (px.argb[ny * w + nx] ushr 24) < 250) { edge = true; break }
                }
                inside[i] = !edge
            }
        } else {
            val x0 = (px.width * 0.3).toInt(); val x1 = (px.width * 0.7).toInt()
            val y0 = (px.height * 0.3).toInt(); val y1 = (px.height * 0.7).toInt()
            for (y in y0 until y1) for (x in x0 until x1) inside[y * px.width + x] = true
        }
        val idx = inside.indices.filter { inside[it] }
        if (idx.size < MIN_PIXELS) return null

        // Submuestreo para acotar el costo.
        val step = (idx.size / 6000).coerceAtLeast(1)
        val sample = idx.filterIndexed { n, _ -> n % step == 0 }
        val labs = sample.map { ColorLab.rgbToLab(px.argb[it] and 0xFFFFFF) }
        val centers = kmeans(labs)

        // Se agrupan centros casi iguales (sombras del mismo color) y se nombra cada grupo.
        val groupOf = IntArray(centers.size) { -1 }
        val groups = mutableListOf<MutableList<Int>>()
        for (c in centers.indices) {
            val g = groups.indexOfFirst { gr -> ColorLab.deltaE76(centers[gr[0]], centers[c]) < MERGE_DE }
            if (g >= 0) { groups[g] += c; groupOf[c] = g } else { groups += mutableListOf(c); groupOf[c] = groups.lastIndex }
        }

        // Asigna cada píxel (completo) a su grupo.
        val pixelGroup = IntArray(px.width * px.height) { -1 }
        val counts = IntArray(groups.size)
        for (i in idx) {
            val lab = ColorLab.rgbToLab(px.argb[i] and 0xFFFFFF)
            var best = 0; var bd = Double.MAX_VALUE
            for (c in centers.indices) { val d = ColorLab.deltaE76(lab, centers[c]); if (d < bd) { bd = d; best = c } }
            pixelGroup[i] = groupOf[best]; counts[groupOf[best]]++
        }
        val total = idx.size.toDouble()
        val order = groups.indices.sortedByDescending { counts[it] }
        val main = order[0]
        val mainShare = counts[main] / total
        val mainLab = weightedMean(groups[main].map { centers[it] })
        val named = nearestNamed(mainLab)
        val dE = ColorLab.deltaE76(mainLab, ColorLab.rgbToLab(named))
        val dEFactor = (1.0 - ((dE - 10.0) / 25.0)).coerceIn(0.55, 1.0)
        val primaryConf = (0.35 + 0.65 * mainShare).coerceIn(0.0, 1.0) * dEFactor

        val secondary = order.drop(1).filter { counts[it] / total >= 0.15 }
        val secNames = secondary.map { nearestNamed(weightedMean(groups[it].map { c -> centers[c] })) }
            .filter { it != named }.distinct()

        val (pattern, pconf) = detectPattern(px, pixelGroup, main, order.getOrNull(1)?.takeIf { counts[it] / total >= 0.05 }, mainShare, counts, total)
        return GarmentAnalysis(named, NamedColors.nameOf(named) ?: NamedColors.nearestName(named), primaryConf.toFloat(), secNames, pattern, pconf)
    }

    private val EDGE = listOf(2 to 0, -2 to 0, 0 to 2, 0 to -2)

    private fun nearestNamed(lab: Lab): Int = NamedColors.all.minBy { ColorLab.deltaE76(lab, ColorLab.rgbToLab(it.rgb)) }.rgb

    private fun weightedMean(l: List<Lab>) = Lab(l.map { it.l }.average(), l.map { it.a }.average(), l.map { it.b }.average())

    private fun kmeans(data: List<Lab>): List<Lab> {
        // Inicio determinista: el más lejano sucesivamente.
        val centers = mutableListOf(data[data.size / 2])
        while (centers.size < K) {
            val next = data.maxBy { d -> centers.minOf { ColorLab.deltaE76(d, it) } }
            if (centers.minOf { ColorLab.deltaE76(next, it) } < 1.0) break
            centers += next
        }
        repeat(8) {
            val sums = Array(centers.size) { DoubleArray(4) }
            for (d in data) {
                var best = 0; var bd = Double.MAX_VALUE
                for (c in centers.indices) { val x = ColorLab.deltaE76(d, centers[c]); if (x < bd) { bd = x; best = c } }
                val s = sums[best]; s[0] += d.l; s[1] += d.a; s[2] += d.b; s[3] += 1.0
            }
            for (c in centers.indices) if (sums[c][3] > 0) centers[c] = Lab(sums[c][0] / sums[c][3], sums[c][1] / sums[c][3], sums[c][2] / sums[c][3])
        }
        return centers
    }

    /**
     * Liso / rayas / cuadros / lunares con reglas simples y confianza baja a media. Ante la duda devuelve null:
     * es mejor no sugerir que sugerir mal.
     */
    private fun detectPattern(px: Pixels, pg: IntArray, main: Int, second: Int?, mainShare: Double, counts: IntArray, total: Double): Pair<Pattern?, Float> {
        if (mainShare >= 0.86) return Pattern.SOLID to (0.55 + 0.4 * ((mainShare - 0.86) / 0.14)).coerceIn(0.55, 0.95).toFloat()
        if (second == null) return null to 0f
        val w = px.width; val h = px.height
        val colFrac = DoubleArray(w); val colN = IntArray(w)
        val rowFrac = DoubleArray(h); val rowN = IntArray(h)
        for (y in 0 until h) for (x in 0 until w) {
            val g = pg[y * w + x]
            if (g != main && g != second) continue
            val s = if (g == second) 1.0 else 0.0
            colFrac[x] += s; colN[x]++; rowFrac[y] += s; rowN[y]++
        }
        fun profile(sum: DoubleArray, n: IntArray) = sum.indices.filter { n[it] >= 8 }.map { sum[it] / n[it] }
        val cols = profile(colFrac, colN); val rows = profile(rowFrac, rowN)
        if (cols.size < 12 || rows.size < 12) return null to 0f
        val cv = std(cols); val rv = std(rows)
        val cc = crossings(cols); val rc = crossings(rows)
        val strong = 0.22
        return when {
            cv >= strong && rv >= strong && cc >= 4 && rc >= 4 -> Pattern.CHECK to 0.55f
            cv >= strong && cc >= 4 && rv < strong -> Pattern.STRIPES to 0.6f
            rv >= strong && rc >= 4 && cv < strong -> Pattern.STRIPES to 0.6f
            else -> {
                val small = smallBlobs(px, pg, second)
                if (small >= 6 && counts[second] / total < 0.4) Pattern.DOTS to 0.45f else null to 0f
            }
        }
    }

    private fun std(v: List<Double>): Double { val m = v.average(); return sqrt(v.sumOf { (it - m) * (it - m) } / v.size) }

    /** Cruces de la media con histéresis: cuenta cambios claros, no ruido. */
    private fun crossings(v: List<Double>): Int {
        val m = v.average(); val band = 0.1
        var state = 0; var n = 0
        for (x in v) {
            val s = when { x > m + band -> 1; x < m - band -> -1; else -> 0 }
            if (s != 0 && s != state) { if (state != 0) n++; state = s }
        }
        return n
    }

    /** Número de manchas pequeñas (< 3 % de la imagen) del color secundario. */
    private fun smallBlobs(px: Pixels, pg: IntArray, g: Int): Int {
        val w = px.width; val h = px.height
        val seen = BooleanArray(w * h); val limit = (w * h * 0.03).toInt().coerceAtLeast(6)
        var blobs = 0
        val stack = IntArray(w * h)
        for (s in pg.indices) {
            if (pg[s] != g || seen[s]) continue
            var sp = 0; stack[sp++] = s; seen[s] = true; var area = 0
            while (sp > 0) {
                val p = stack[--sp]; area++
                val x = p % w; val y = p / w
                for ((dx, dy) in N4) {
                    val nx = x + dx; val ny = y + dy
                    if (nx !in 0 until w || ny !in 0 until h) continue
                    val q = ny * w + nx
                    if (!seen[q] && pg[q] == g) { seen[q] = true; stack[sp++] = q }
                }
            }
            if (area in 4..limit) blobs++
        }
        return blobs
    }
    private val N4 = listOf(1 to 0, -1 to 0, 0 to 1, 0 to -1)
}
