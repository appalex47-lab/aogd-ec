package app.stylemate.core.model.personalcolor

import kotlin.math.abs
import kotlin.math.exp

/** Entrada del clasificador: índices efectivos (ya con correcciones) y su confianza. `null` = dimensión no disponible. */
data class SeasonInput(
    val warmth: Double?, val warmthConf: Double,
    val depth: Double?, val depthConf: Double,
    val intensity: Double?, val intensityConf: Double,
    val contrast: Double?, val contrastConf: Double,
)

/**
 * Clasificación en las cuatro estaciones y en doce subestaciones (tres por estación). Reglas provisionales y sin calibrar.
 *
 *  - Primer eje: calidez (cálido: Primavera/Otoño; frío: Verano/Invierno).
 *  - Segundo eje, según la familia: cálida → Primavera = clara + brillante, Otoño = profunda + suave;
 *    fría → Verano = clara + suave, Invierno = profunda + brillante. «Brillante» combina saturación (0.6) y contraste (0.4).
 *  - Nunca se fuerza: sin calidez resuelta no hay estación; con calidez pero sin segundo eje claro queda «parcial» (familia cálida/fría).
 *  - La subestación exige estación probable, confianza ≥ 0.6, los tres ejes disponibles, un rasgo dominante y margen sobre el segundo.
 */
object SeasonClassifier {
    const val WARMTH_RESOLVED = 0.20
    const val SECONDARY_RESOLVED = 0.10
    const val SECONDARY_MARGIN = 0.15
    const val SUB_MIN_CONFIDENCE = 0.60
    const val SUB_MIN_TRAIT = 0.20
    const val SUB_MIN_MARGIN = 0.12
    const val SLOPE = 4.0
    private const val MIN_CONF = DimensionAnalyzer.MIN_CONFIDENCE

    private fun sigmoid(x: Double) = 1.0 / (1.0 + exp(-x))

    fun classify(input: SeasonInput): SeasonDetection {
        val w = input.warmth?.takeIf { it.isFinite() && input.warmthConf >= MIN_CONF }
        val lAx = input.depth?.takeIf { it.isFinite() && input.depthConf >= MIN_CONF }?.let { (0.5 - it) * 2.0 }
        val bParts = listOfNotNull(
            input.intensity?.takeIf { it.isFinite() && input.intensityConf >= MIN_CONF }?.let { it to input.intensityConf },
            input.contrast?.takeIf { it.isFinite() && input.contrastConf >= MIN_CONF }?.let { it to input.contrastConf },
        )
        val bAx: Double? = when (bParts.size) {
            2 -> ((0.6 * (input.intensity ?: 0.5) + 0.4 * (input.contrast ?: 0.5)) - 0.5) * 2.0
            1 -> (bParts[0].first - 0.5) * 2.0
            else -> null
        }
        val bConf = if (bParts.isEmpty()) 0.0 else bParts.minOf { it.second } * (if (bParts.size == 1) 0.85 else 1.0)

        // Probabilidades por estación con lo disponible (un eje ausente aporta 0.5: no informa).
        val pw = if (w == null) 0.5 else sigmoid(SLOPE * w)
        val secW = secondary(lAx, bAx, warm = true); val secC = secondary(lAx, bAx, warm = false)
        val ps = { sec: Double? -> if (sec == null) 0.5 else sigmoid(SLOPE * sec) }
        val probs = mapOf(
            Season.SPRING to pw * ps(secW), Season.AUTUMN to pw * (1 - ps(secW)),
            Season.SUMMER to (1 - pw) * ps(secC), Season.WINTER to (1 - pw) * (1 - ps(secC)),
        )
        val candidates = probs.entries.map { SeasonCandidate(it.key, it.value) }.sortedWith(compareByDescending<SeasonCandidate> { it.probability }.thenBy { it.season.ordinal })

        val resolved = buildSet {
            if (w != null && abs(w) >= WARMTH_RESOLVED) add(SeasonAxis.WARMTH)
            if (lAx != null && abs(lAx) >= SECONDARY_RESOLVED) add(SeasonAxis.DEPTH)
            if (bAx != null && abs(bAx) >= SECONDARY_RESOLVED) add(SeasonAxis.BRIGHTNESS)
        }
        val expl = mutableListOf<String>()
        w?.let { expl += "Calidez: ${"%+.2f".format(it)} (${if (it >= WARMTH_RESOLVED) "cálida" else if (it <= -WARMTH_RESOLVED) "fría" else "neutra: no decide familia"})." }
        lAx?.let { expl += "Luminosidad: ${if (it > 0) "más bien clara" else "más bien profunda"} (${"%+.2f".format(it)})." }
        bAx?.let { expl += "Intensidad/contraste: ${if (it > 0) "más bien brillante" else "más bien suave"} (${"%+.2f".format(it)})." }

        if (SeasonAxis.WARMTH !in resolved) {
            return if (resolved.isEmpty() && (lAx == null || bAx == null)) {
                SeasonDetection(SeasonKind.INDETERMINATE, null, null, candidates, resolved, 0.0, "Sin estación no hay subestación.",
                    expl + "No hay calidez resuelta ni otro eje claro: no se fuerza ninguna estación.")
            } else {
                val c = listOf(input.depthConf.takeIf { lAx != null }, bConf.takeIf { bAx != null }).filterNotNull().minOrNull() ?: 0.0
                SeasonDetection(SeasonKind.PARTIAL, null, null, candidates, resolved, c * 0.6, "Sin estación no hay subestación.",
                    expl + "La calidez no está resuelta (neutra o con poca confianza): no se elige entre familia cálida y fría.")
            }
        }
        val warm = w!! > 0
        val sec = if (warm) secW else secC
        val axisConfs = mutableListOf(input.warmthConf)
        if (lAx != null) axisConfs += input.depthConf
        if (bAx != null) axisConfs += bConf
        val minConf = axisConfs.min()
        if (sec == null || abs(sec) < SECONDARY_MARGIN) {
            val fam = if (warm) listOf(Season.SPRING, Season.AUTUMN) else listOf(Season.SUMMER, Season.WINTER)
            return SeasonDetection(SeasonKind.PARTIAL, null, null, candidates.filter { it.season in fam }, resolved, minConf * 0.7,
                "Sin estación no hay subestación.",
                expl + "Familia ${if (warm) "cálida" else "fría"} (${fam.joinToString(" o ") { it.labelEs }}); " +
                    if (sec == null) "falta luminosidad e intensidad para decidir." else "luminosidad e intensidad no inclinan claramente hacia una de las dos.")
        }
        val season = when {
            warm && sec > 0 -> Season.SPRING; warm -> Season.AUTUMN; sec > 0 -> Season.SUMMER; else -> Season.WINTER
        }
        val conf = minConf * (0.5 + 0.5 * probs.getValue(season))
        expl += "Estación probable: ${season.labelEs} (probabilidad relativa ${"%.0f".format(probs.getValue(season) * 100)} %)."

        // Subestación.
        var sub: SubSeason? = null
        var subReason: String? = null
        if (lAx == null || bAx == null) subReason = "Faltan luminosidad o intensidad/contraste con confianza suficiente para elegir una subestación."
        else if (conf < SUB_MIN_CONFIDENCE) subReason = "La confianza (${"%.2f".format(conf)}) no alcanza el mínimo de ${SUB_MIN_CONFIDENCE} para afirmar una subestación."
        else {
            val signals = traitSignals(season, w, lAx, bAx).sortedWith(compareByDescending<Pair<Trait, Double>> { it.second }.thenBy { it.first.ordinal })
            val (t1, s1) = signals[0]; val s2 = signals[1].second
            when {
                s1 < SUB_MIN_TRAIT -> subReason = "Ningún rasgo domina con claridad (el mayor es ${"%.2f".format(s1)}, mínimo $SUB_MIN_TRAIT): no se fuerza subestación."
                s1 - s2 < SUB_MIN_MARGIN -> subReason = "Dos rasgos empatan (${t1.labelEs} y ${signals[1].first.labelEs}): no se fuerza subestación."
                else -> { sub = SubSeason.of(season, t1); expl += "Rasgo dominante: ${t1.labelEs} (${"%.2f".format(s1)} frente a ${"%.2f".format(s2)})." }
            }
        }
        return SeasonDetection(SeasonKind.PROBABLE, season, sub, candidates, resolved, conf.coerceIn(0.0, 1.0), subReason, expl)
    }

    /** Eje secundario con signo: positivo = Primavera (cálido) o Verano (frío). `null` si no hay ningún eje. */
    private fun secondary(lAx: Double?, bAx: Double?, warm: Boolean): Double? {
        if (lAx == null && bAx == null) return null
        val bw = if (warm) bAx else bAx?.let { -it }
        return when {
            lAx != null && bw != null -> 0.65 * lAx + 0.35 * bw
            lAx != null -> lAx
            else -> bw
        }
    }

    /** Intensidad de cada rasgo (0..1+) de la estación dada. */
    private fun traitSignals(season: Season, w: Double, lAx: Double, bAx: Double): List<Pair<Trait, Double>> = when (season) {
        Season.SPRING -> listOf(Trait.LIGHT to lAx, Trait.WARM to w, Trait.BRIGHT to bAx)
        Season.SUMMER -> listOf(Trait.LIGHT to lAx, Trait.COOL to -w, Trait.SOFT to -bAx)
        Season.AUTUMN -> listOf(Trait.SOFT to -bAx, Trait.WARM to w, Trait.DEEP to -lAx)
        Season.WINTER -> listOf(Trait.COOL to -w, Trait.DEEP to -lAx, Trait.BRIGHT to bAx)
    }
}
