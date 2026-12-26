package app.stylemate.core.model.photo

import app.stylemate.core.model.Lab
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.color.ColorDetection
import app.stylemate.core.model.color.ColorShare
import kotlin.math.abs
import kotlin.math.sqrt

/**
 * Sugerencia local de color y estampado a partir de los píxeles de la prenda. Sin IA ni internet.
 * Es una sugerencia (Attr.AI con confianza): la persona siempre puede corregirla.
 */
data class GarmentAnalysis(
    /**
     * Color de COMPATIBILIDAD: el color nombrado más cercano al medido (contrato anterior a C1). Es lo que se propone
     * como atributo de la prenda y lo que consumen la interfaz y el generador de outfits, que siempre recibieron
     * colores de la paleta. NO es la medición: para eso está [measuredRgb].
     */
    val primaryRgb: Int,
    val primaryName: String,
    val primaryConfidence: Float,
    /** Otros colores de compatibilidad (nombrados, distintos entre sí y del primario) con ≥ 15 % de la prenda. */
    val secondaryRgb: List<Int>,
    val pattern: Pattern?,
    val patternConfidence: Float,
    /** Proporción aproximada (0..1) del color dominante y de cada secundario MEDIDO, en el mismo orden que [measuredSecondaryRgb]. */
    val primaryShare: Double = 1.0,
    val secondaryShares: List<Double> = emptyList(),
    /** Calidad de la foto para este análisis 0..1. */
    val quality: Float = 1f,
    /** Dos o más colores con peso real: la prenda no es de un solo color. */
    val multicolor: Boolean = false,
    /** RGB MEDIDO (sin redondear a ningún color nombrado) del color dominante. Es la información cromática de C1. */
    val measuredRgb: Int = primaryRgb,
    /** RGB MEDIDOS de los secundarios (≥ 15 %), de mayor a menor. */
    val measuredSecondaryRgb: List<Int> = secondaryRgb,
) {
    /** Vista de dominio con la MEDICIÓN y sus proporciones, lista para guardar y para los cálculos de las fases siguientes. */
    fun toDetection() = ColorDetection(
        primary = ColorShare(measuredRgb, primaryShare),
        secondary = measuredSecondaryRgb.mapIndexed { i, rgb -> ColorShare(rgb, secondaryShares.getOrElse(i) { 0.0 }) },
        confidence = primaryConfidence, quality = quality, multicolor = multicolor,
        analyzerVersion = GarmentAnalyzer.VERSION,
    )
}

object GarmentAnalyzer {
    /** Sube cuando cambia el método: permite saber qué registros se midieron con una versión anterior. */
    const val VERSION = 3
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
        val sample0 = idx.filterIndexed { n, _ -> n % step == 0 }
        val labs0 = sample0.map { ColorLab.rgbToLab(px.argb[it] and 0xFFFFFF) }

        // Reflejos: brillos casi blancos y sin color en una prenda que no es clara no son el color de la prenda.
        val medianL = labs0.map { it.l }.sorted()[labs0.size / 2]
        // Solo si son pocos (≤ 12 %): una zona blanca grande es parte de la prenda (estampado), no un reflejo.
        fun glareLike(l: Lab) = l.l > 94.0 && l.chroma < 8.0
        val glareOn = medianL < 80.0 && labs0.count { glareLike(it) } <= labs0.size * 0.12
        fun isGlare(l: Lab) = glareOn && glareLike(l)
        val keep = labs0.indices.filter { !isGlare(labs0[it]) }
        val useGlareFilter = keep.size >= MIN_PIXELS / 3
        val sample = if (useGlareFilter) keep.map { sample0[it] } else sample0
        val labs = if (useGlareFilter) keep.map { labs0[it] } else labs0
        val centers = kmeans(labs)

        // Cada píxel (completo) se asigna al centro más cercano y se acumula su RGB real.
        val pixelCenter = IntArray(px.width * px.height) { -1 }
        val cCount = IntArray(centers.size)
        val cR = DoubleArray(centers.size); val cG = DoubleArray(centers.size); val cB = DoubleArray(centers.size)
        var counted = 0
        for (i in idx) {
            val rgb = px.argb[i] and 0xFFFFFF
            val lab = ColorLab.rgbToLab(rgb)
            if (useGlareFilter && isGlare(lab)) continue
            var best = 0; var bd = Double.MAX_VALUE
            for (c in centers.indices) { val d = ColorLab.deltaE76(lab, centers[c]); if (d < bd) { bd = d; best = c } }
            pixelCenter[i] = best; cCount[best]++; counted++
            cR[best] += (rgb shr 16) and 0xFF; cG[best] += (rgb shr 8) and 0xFF; cB[best] += rgb and 0xFF
        }
        if (counted < MIN_PIXELS) return null

        // Grupos: centros casi iguales se unen; luego, tonos del MISMO color en sombra o a la luz.
        class Group(val members: MutableList<Int>) {
            var count = 0; var r = 0.0; var g = 0.0; var b = 0.0
            var baseCount = 0 // el mayor miembro define el color "real" del grupo (el de la zona sin sombra)
            var baseRgb = 0
        }
        fun rgbOf(c: Int): Int = ((cR[c] / cCount[c]).toInt().coerceIn(0, 255) shl 16) or ((cG[c] / cCount[c]).toInt().coerceIn(0, 255) shl 8) or (cB[c] / cCount[c]).toInt().coerceIn(0, 255)
        val groups = mutableListOf<Group>()
        for (c in centers.indices.filter { cCount[it] > 0 }.sortedByDescending { cCount[it] }) {
            val lab = ColorLab.rgbToLab(rgbOf(c))
            val g = groups.firstOrNull { gr ->
                val base = ColorLab.rgbToLab(gr.baseRgb)
                ColorLab.deltaE76(base, lab) < MERGE_DE || sameColorOtherShade(base, lab)
            }
            val grp = g ?: Group(mutableListOf()).also { groups += it }
            grp.members += c; grp.count += cCount[c]
            if (cCount[c] > grp.baseCount) { grp.baseCount = cCount[c]; grp.baseRgb = rgbOf(c) }
        }
        val total = counted.toDouble()
        val order = groups.indices.sortedByDescending { groups[it].count }
        val main = order[0]
        val mainShare = groups[main].count / total
        // Color representativo de cada grupo: la mitad más luminosa de sus píxeles. Así una sombra suave en la foto no
        // vuelve "gris" a una prenda blanca ni "más oscura" a una de color: se mide el color de la zona iluminada.
        val groupOfCenter0 = IntArray(centers.size) { -1 }
        groups.forEachIndexed { gi, gr -> gr.members.forEach { groupOfCenter0[it] = gi } }
        val litRgb = IntArray(groups.size) { groups[it].baseRgb }
        run {
            val lum = Array(groups.size) { ArrayList<Long>() }
            for (i in idx) {
                val c = pixelCenter[i]; if (c < 0) continue
                val rgb = px.argb[i] and 0xFFFFFF
                // Se ordena por luminosidad L* escalada; el RGB viaja en los 24 bits bajos.
                lum[groupOfCenter0[c]] += (Math.round(ColorLab.rgbToLab(rgb).l * 100.0) shl 24) or rgb.toLong()
            }
            for (g in groups.indices) {
                val l = lum[g]; if (l.isEmpty()) continue
                l.sort()
                val upper = l.subList(l.size / 2, l.size)
                var r = 0L; var gg = 0L; var b = 0L
                for (v in upper) { val rgb = (v and 0xFFFFFF).toInt(); r += (rgb shr 16) and 0xFF; gg += (rgb shr 8) and 0xFF; b += rgb and 0xFF }
                val n = upper.size
                litRgb[g] = ((r / n).toInt() shl 16) or ((gg / n).toInt() shl 8) or (b / n).toInt()
            }
        }
        val primaryRgb = litRgb[main]
        val mainLab = ColorLab.rgbToLab(primaryRgb)
        val named = nearestNamed(mainLab)
        val dE = ColorLab.deltaE76(mainLab, ColorLab.rgbToLab(named))
        val dEFactor = (1.0 - ((dE - 10.0) / 25.0)).coerceIn(0.55, 1.0)
        val quality = photoQuality(sample0.size, labs0, glareFraction = 1.0 - sample.size.toDouble() / sample0.size)
        val primaryConf = ((0.35 + 0.65 * mainShare).coerceIn(0.0, 1.0) * dEFactor * (0.75 + 0.25 * quality)).coerceIn(0.0, 1.0)

        val secondary = order.drop(1).filter { groups[it].count / total >= 0.15 }
        val secMeasured = secondary.map { litRgb[it] }
        // Compatibilidad: colores nombrados distintos entre sí y del primario (el contrato que existía antes de C1).
        val secCompat = secMeasured.map { nearestNamed(ColorLab.rgbToLab(it)) }.filter { it != named }.distinct()
        val secShare = secondary.map { groups[it].count / total }

        // Se asigna cada píxel a su grupo para el detector de estampados.
        val pixelGroup = IntArray(px.width * px.height) { -1 }
        val groupOfCenter = IntArray(centers.size) { -1 }
        groups.forEachIndexed { gi, gr -> gr.members.forEach { groupOfCenter[it] = gi } }
        for (i in idx) if (pixelCenter[i] >= 0) pixelGroup[i] = groupOfCenter[pixelCenter[i]]
        val counts = IntArray(groups.size) { groups[it].count }

        val (pattern, pconf) = detectPattern(px, pixelGroup, main, order.getOrNull(1)?.takeIf { counts[it] / total >= 0.05 }, mainShare, counts, total)
        val multicolor = secondary.isNotEmpty() && (pattern != Pattern.SOLID)
        return GarmentAnalysis(
            named, NamedColors.nameOf(named) ?: NamedColors.nearestName(named), primaryConf.toFloat(), secCompat, pattern, pconf,
            primaryShare = mainShare, secondaryShares = secShare, quality = quality, multicolor = multicolor,
            measuredRgb = primaryRgb, measuredSecondaryRgb = secMeasured,
        )
    }

    /**
     * Mismo color visto en sombra o a la luz: ambos con color claro, matiz casi igual y croma parecido. Los
     * neutros nunca se unen por esta vía (negro, gris y blanco son colores distintos de una prenda).
     */
    private fun sameColorOtherShade(a: Lab, b: Lab): Boolean {
        if (a.chroma < 18.0 || b.chroma < 18.0) return false
        val dh = abs(a.hue - b.hue).let { if (it > 180) 360 - it else it }
        val ratio = minOf(a.chroma, b.chroma) / maxOf(a.chroma, b.chroma)
        return dh <= 12.0 && ratio >= 0.55 && abs(a.l - b.l) <= 45.0
    }

    /** Calidad 0..1: pocos píxeles, imagen sin contraste o muchos brillos quemados la bajan. */
    private fun photoQuality(sampleSize: Int, labs: List<Lab>, glareFraction: Double): Float {
        val size = (sampleSize / 3000.0).coerceIn(0.3, 1.0)
        val ls = labs.map { it.l }
        val spread = (ls.max() - ls.min()).let { if (it < 4.0) 0.7 else 1.0 }
        val glare = (1.0 - glareFraction * 2.0).coerceIn(0.5, 1.0)
        return (size * spread * glare).toFloat().coerceIn(0f, 1f)
    }

    private val EDGE = listOf(2 to 0, -2 to 0, 0 to 2, 0 to -2)

    private fun nearestNamed(lab: Lab): Int = NamedColors.all.minBy { ColorLab.deltaE76(lab, ColorLab.rgbToLab(it.rgb)) }.rgb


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
