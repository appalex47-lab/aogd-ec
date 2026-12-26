package app.stylemate.core.model.color

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.NamedColors
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

/**
 * Motor de armonía cromática (C2). Local, determinista y de dominio puro: sin red, sin Android, sin reloj, sin azar.
 *
 * Reutiliza [ColorMetrics] (CIELAB, croma, temperatura) y [ColorLab] (ΔE). No toca el generador de outfits
 * existente: coexiste con `Harmony`, que sigue siendo el que puntúa; la integración formal es de C5.
 *
 * Modelo cromático: la medición y las distancias de color son CIELAB (igual que C1); las relaciones entre matices
 * (vecinos, complementarios, tríadas…) se leen en una rueda de moda derivada del matiz Lab ([wheelHue]). El esquema es
 * geométrico; la compatibilidad además depende de contraste, intensidad, proporción y neutros.
 *
 * Reglas de fondo:
 * - **Independencia del orden.** Las entradas se ordenan de forma canónica y todos los pesos se suman como enteros
 *   (`rol en milésimas × proporción en millonésimas`), así que dos entradas equivalentes dan resultados idénticos y
 *   el umbral del 4 % se decide con aritmética exacta (inclusiva: `peso × 100 ≥ total × 4`).
 * - **Neutros** ([ChromaClass]): solo los colores [ChromaClass.CHROMATIC] forman grupos de matiz y esquemas.
 * - **Continuidad.** Un color pequeño (acento) entra al puntaje de forma progresiva (rampa 4 % → 30 % de peso);
 *   no cambia de golpe el esquema principal.
 * - **Gradualidad.** Ninguna etiqueta (esquema, clase cromática, umbral del 4 %) produce un salto de la cifra: todas se
 *   mezclan con rampas; las etiquetas son discretas, la puntuación no.
 * - **Confianza ≠ compatibilidad.** La confianza no modifica la compatibilidad: ensancha su margen, la redondea más grueso o la oculta.
 * Todos los umbrales son parámetros iniciales a calibrar con datos reales.
 */
object ColorHarmonyEngine {
    /** Matices a menos de esta distancia son el mismo grupo (tonos del mismo color). */
    const val MERGE_HUE = 20.0
    /** Ancho (°) de la transición vecinos → sin esquema, centrada en [ANALOGOUS_MAX] + 10° (80°): vecinos plenos hasta 60°, nulos desde 100°. */
    private const val NEIGHBOUR_FADE = 40.0
    /** Tolerancia angular de los esquemas respecto de su geometría ideal. */
    const val TOLERANCE = 25.0
    /** Distancia mínima en la rueda de moda para llamar «complementarios» a dos matices (180° ± 35°: cubre azul–camel ≈ 149° y rojo–verde ≈ 170°). */
    const val COMPLEMENT_MIN = 145.0
    /** Distancia o extensión máxima de matices «vecinos» (dos pasos de 30° de la rueda + 10° de margen). */
    const val ANALOGOUS_MAX = 70.0
    /** Debajo de esta confianza un artículo no se usa. */
    const val MIN_CONFIDENCE = 0.35f
    /** Debajo de esta confianza de artículo, la evaluación es parcial. */
    const val LOW_ITEM_CONFIDENCE = 0.6f
    /** Debajo de esta confianza de la evaluación no se muestra cifra de compatibilidad. */
    const val SCORE_MIN_CONFIDENCE = 0.5f
    /** Debajo de esta confianza la cifra es provisional. */
    const val PROVISIONAL_BELOW = 0.75f
    /** Un color pesa lo suficiente si `peso × 100 ≥ total × 4` (inclusivo, en enteros). */
    const val MIN_WEIGHT_PERCENT = 4L
    /** Desde este peso un grupo de matiz es parte del esquema principal; debajo es un acento. */
    const val STRUCTURAL_SHARE = 0.12

    /** Croma CIELAB por debajo del cual un color es acromático: no hay matiz ni temperatura medibles (ver A1/A2). */
    const val ACHROMATIC_CHROMA = 5.0

    /** Peso del conjunto desde el cual un grupo de matiz cuenta por completo en el puntaje (rampa de 4 % a 30 %). */
    private const val ACCENT_FULL_SHARE = 0.30
    /** Un color justo por encima del 4 % empieza con influencia 0 y llega a la plena en 7 %: sin salto al cruzar el umbral. */
    private const val FADE_FULL_SHARE = 0.07
    private const val TRANSITION_CHROMA = 3.0
    private const val NEUTRAL_ACCENT_BONUS = 0.03
    private const val SOFT_SHORTFALL_KEPT = 0.35
    private const val RANGE_FLOOR = 0.02
    private const val RANGE_SLOPE = 0.28
    /** Matiz Lab medido de rojo FF0000, naranja FF8000, amarillo FFE000, verde 00A000, azul verdoso 00A0A0, azul 1F4FBF, violeta 8000FF y rojo violáceo C71585. */
    internal val WHEEL_LAB = doubleArrayOf(40.0, 59.9, 94.2, 136.0, 196.4, 293.0, 311.7, 347.9)
    internal val WHEEL_POS = doubleArrayOf(0.0, 60.0, 120.0, 180.0, 210.0, 240.0, 300.0, 330.0)
    private const val ACCESSORY_CAP_MILLI = 600L
    private const val VIVID_INTENSITY = 0.65
    private const val VIVID_LO = 0.55
    private const val VIVID_HI = 0.75
    /** Distancia mínima en el plano a*b* para considerar que dos neutros difieren de temperatura (≈3× el ruido típico de C1). */
    private const val NEUTRAL_TEMP_MIN_AB = 8.0

    // ---------- clasificación cromática (A1/A2) ----------

    /**
     * Umbral de croma entre «casi neutro» y «cromático», continuo en luminosidad y matiz (así un cambio mínimo de luz no
     * cambia de clase de golpe). Datos en `ColorHarmonyEngineTest` y `HarmonyCalibrationTest`:
     * - base 15: los grises azulados (C* 10–11) son casi neutros; los pasteles (rosa, azul, menta, salvia: C* 19–25) no.
     * - familia beige/arena/caqui (matiz Lab 60°–110°, con 10° de transición a cada lado): 22; el beige (C* 11–18) es casi
     *   neutro y el camel (C* 31+) no.
     * - oscuros: sube hasta 28 entre L* 40 y L* 30; el marino y el café oscuro (C* 18–25) son casi neutros, el azul oscuro vivo
     *   (C* 34–52) no.
     */
    fun chromaThreshold(m: ColorMetrics): Double {
        val family = (ramp(m.labHue, 50.0, 60.0) * ramp(120.0 - m.labHue, 0.0, 10.0))
        val base = 15.0 + 7.0 * family
        return base + (28.0 - base) * ramp(40.0 - m.lightness, 0.0, 10.0)
    }

    /** Neutro, casi neutro o cromático (clase dura; la evaluación usa además [chromaticMilli] en la zona de transición). */
    fun chromaClass(m: ColorMetrics): ChromaClass {
        if (m.chroma < ACHROMATIC_CHROMA) return ChromaClass.NEUTRAL
        return if (m.chroma < chromaThreshold(m)) ChromaClass.NEAR_NEUTRAL else ChromaClass.CHROMATIC
    }

    /**
     * Cuánto de un color cuenta como cromático, en milésimas. Dentro de ±[TRANSITION_CHROMA] de C* alrededor del umbral crece
     * linealmente de 0 a 1000: un color en el límite (café 6F4E37) cuenta mitad como cromático y mitad como casi neutro, así que
     * un ruido de ±3 en el RGB no cambia de golpe el esquema.
     */
    fun chromaticMilli(m: ColorMetrics): Long {
        if (m.chroma < ACHROMATIC_CHROMA) return 0L
        val t = chromaThreshold(m)
        return Math.round(ramp(m.chroma, t - TRANSITION_CHROMA, t + TRANSITION_CHROMA) * 1000.0)
    }

    /**
     * Posición de un matiz CIELAB (grados) en la rueda de moda de 12 tonos (rojo 0°, naranja 60°, amarillo 120°, verde 180°,
     * azul verdoso 210°, azul 240°, violeta 300°, rojo violáceo 330°). Es una deformación lineal por tramos del matiz Lab
     * medido, no HSV ni RYB: las anclas son el matiz Lab real de colores representativos de la rueda tradicional
     * (`HarmonyCalibrationTest` las recalcula con [ColorLab] y falla si se desvían). Con ella los pares tradicionales
     * (rojo–verde, azul–naranja, amarillo–violeta) quedan a ≈170°–180° y los vecinos a ≈30°–60°, que es donde el matiz Lab
     * crudo (azul–naranja a 133°, azul–azul verdoso a 92°) y el HSV (rojo–verde a 141°, amarillo–violeta a 140°) fallan.
     */
    fun wheelHue(labHue: Double): Double {
        val h = ((labHue - WHEEL_LAB[0]) % 360.0 + 360.0) % 360.0
        for (i in 0 until WHEEL_LAB.size) {
            val lo = ((WHEEL_LAB[i] - WHEEL_LAB[0]) % 360.0 + 360.0) % 360.0
            val hiRaw = if (i + 1 < WHEEL_LAB.size) WHEEL_LAB[i + 1] else WHEEL_LAB[0] + 360.0
            val hi = hiRaw - WHEEL_LAB[0]
            if (h <= hi || i == WHEEL_LAB.size - 1) {
                val posLo = WHEEL_POS[i]; val posHi = if (i + 1 < WHEEL_POS.size) WHEEL_POS[i + 1] else 360.0
                return (posLo + (h - lo) / (hi - lo) * (posHi - posLo)).coerceIn(0.0, 360.0).let { if (it >= 360.0) 0.0 else it }
            }
        }
        return 0.0
    }

    /**
     * Temperatura aparente. Para colores con matiz usa las franjas de C1 ([ColorMetrics.temperature]); para neutros y
     * casi neutros las mismas franjas de matiz Lab, pero con la puerta de croma en [ACHROMATIC_CHROMA] (no en 10):
     * así un beige o un gris azulado sí tienen temperatura, y un gris puro no.
     */
    fun apparentTemperature(m: ColorMetrics): ColorTemperature =
        if (m.chroma < ACHROMATIC_CHROMA) ColorTemperature.NEUTRAL
        else ColorMetrics.temperatureOf(ColorMetrics.NEUTRAL_CHROMA, m.labHue)

    // ---------- tipos internos ----------

    private class VColor(val rgb: Int, val shareMicro: Long, val conf: Float, val origin: ColorOrigin, val assumed: Boolean)
    private class VItem(val item: HarmonyItem, val colors: List<VColor>, val confidence: Float, val reason: ExclusionReason?)
    private class Sample(val itemId: String, val label: String, val rgb: Int, val units: Long, val m: ColorMetrics, val cls: ChromaClass, val multiColorItem: Boolean) {
        /** Posición en la rueda de moda (ver [wheelHue]). */
        val wheel: Double = wheelHue(m.labHue)
        fun part(units: Long, cls: ChromaClass) = Sample(itemId, label, rgb, units, m, cls, multiColorItem)
    }
    private class Group(val hue: Double, val units: Long, val samples: List<Sample>) {
        val intensity: Double get() = samples.sumOf { it.m.intensity * it.units } / units.toDouble()
    }

    /** 0 hasta 100° de distancia en la rueda, 1 desde [COMPLEMENT_MIN]; lineal entre ambos (45° de rampa: a ±10° de ruido de matiz la cifra se mueve poco). */
    private fun complementarity(d: Double) = ramp(d, COMPLEMENT_MIN - 45.0, COMPLEMENT_MIN)
    /** 1 hasta 60° de distancia, 0 desde 100°; lineal entre ambos (centrada en 80° = [ANALOGOUS_MAX] + 10°). */
    private fun neighbourliness(d: Double) = ramp(ANALOGOUS_MAX + 10.0 + NEIGHBOUR_FADE / 2.0 - d, 0.0, NEIGHBOUR_FADE)
    private fun hueDistance(a: Double, b: Double): Double { val d = abs(a - b) % 360.0; return if (d > 180.0) 360.0 - d else d }
    private fun near(x: Double, target: Double) = abs(x - target) <= TOLERANCE
    private fun name(rgb: Int) = NamedColors.nearestName(rgb).lowercase()
    private fun pct(v: Double) = "${Math.round(v * 100)} %"
    private fun ramp(x: Double, lo: Double, hi: Double) = ((x - lo) / (hi - lo)).coerceIn(0.0, 1.0)
    private fun deltaE(a: Int, b: Int) = ColorLab.deltaE76(ColorLab.rgbToLab(a), ColorLab.rgbToLab(b))
    private fun String.upperFirst() = replaceFirstChar { it.uppercase() }
    private fun String.lowerFirst() = replaceFirstChar { it.lowercase() }
    private fun milli(role: HarmonyRole) = Math.round(role.weight * 1000.0)

    // ---------- API ----------

    /** Armonía entre dos colores sueltos. */
    fun evaluatePair(a: Int, b: Int): HarmonyResult = evaluateColors(listOf(a, b))

    /** Armonía de un grupo de colores sueltos, todos con el mismo peso y confianza plena. */
    fun evaluateColors(rgbs: List<Int>): HarmonyResult =
        evaluate(rgbs.mapIndexed { i, rgb -> HarmonyItem.fromRgb("color$i", HarmonyRole.COLOR, rgb) })

    /** Armonía de una combinación de prendas, calzado y accesorios, con colores dominantes y secundarios. */
    fun evaluate(items: List<HarmonyItem>): HarmonyResult {
        val assumptions = mutableListOf<String>()
        val missing = mutableListOf<String>()

        // 1. Orden canónico y validación (B1/B4). Las entradas inválidas se excluyen y se declaran; nunca se corrigen en silencio.
        val canonical = items.sortedWith(compareBy({ it.id }, { it.role.ordinal }, { it.colors.joinToString("|") { c -> "${c.rgb}:${c.share}" } }))
        val dupIds = canonical.groupingBy { it.id }.eachCount().filterValues { it > 1 }.keys
        val vitems = canonical.map { validate(it, it.id in dupIds, assumptions) }
        canonical.forEach { it.notes.forEach { n -> assumptions += "${it.displayLabel.upperFirst()}: $n" } }

        // 2. Pesos enteros: rol (milésimas) × proporción (millonésimas), con tope conjunto de accesorios.
        val live = vitems.filter { it.reason == null }
        val accMilli = live.filter { it.item.role.isAccessory }.sumOf { milli(it.item.role) }
        fun units(v: VItem, c: VColor): Long {
            val raw = milli(v.item.role) * c.shareMicro
            return if (v.item.role.isAccessory && accMilli > ACCESSORY_CAP_MILLI) raw * ACCESSORY_CAP_MILLI / accMilli else raw
        }
        val total = live.sumOf { v -> v.colors.sumOf { units(v, it) } }
        // Elegibilidad estable (R5): el umbral del 4 % y el desvanecimiento hasta el 7 % se miden sobre el peso SIN tope (rol × proporción),
        // no sobre el peso ya repartido por el tope. Así, añadir un accesorio no hace que otro accesorio (o un color de otra prenda) pierda
        // o gane elegibilidad por el reparto del tope; con la suma de accesorios dentro del tope el resultado es idéntico al anterior.
        // El peso que entra al puntaje sigue siendo el del tope.
        val rawTotal = live.sumOf { v -> v.colors.sumOf { milli(v.item.role) * it.shareMicro } }
        val rawByRgb = live.flatMap { v -> v.colors.map { c -> c.rgb to milli(v.item.role) * c.shareMicro } }.groupBy({ it.first }, { it.second }).mapValues { e -> e.value.sum() }
        val gateShare: Map<Int, Double> = if (rawTotal > 0L) rawByRgb.mapValues { it.value.toDouble() / rawTotal.toDouble() } else emptyMap()
        fun enough(rgb: Int) = total > 0 && (gateShare[rgb] ?: 0.0) * 100.0 >= MIN_WEIGHT_PERCENT
        // El umbral del 4 % se aplica al peso total de cada COLOR (mismo RGB) en todos los artículos: varios accesorios del mismo color
        // (cinturón, bolsa y bufanda rojos) suman su presencia en vez de descartarse uno por uno.
        val keptByItem = live.associate { v -> v.item.id to v.colors.filter { enough(it.rgb) } }

        // 3. Muestras relevantes.
        val samples = live.flatMap { v ->
            keptByItem.getValue(v.item.id).map { c ->
                Sample(v.item.id, v.item.displayLabel, c.rgb, units(v, c), ColorMetrics.of(c.rgb), ColorMetrics.of(c.rgb).let(::chromaClass), v.colors.size >= 2)
            }
        }.sortedWith(compareBy({ it.rgb }, { it.itemId }, { it.units }))
        val usedItemIds = samples.map { it.itemId }.toSet()

        // 4. Datos faltantes (deficiencias reales; descartar por peso menor del 4 % no lo es).
        for (v in vitems) when (v.reason) {
            ExclusionReason.NO_COLOR -> missing += "${v.item.displayLabel.upperFirst()}: sin color medido"
            ExclusionReason.LOW_CONFIDENCE -> missing += "${v.item.displayLabel.upperFirst()}: confianza de color muy baja (${pct(v.confidence.toDouble())})"
            ExclusionReason.INVALID_SHARE -> missing += "${v.item.displayLabel.upperFirst()}: proporciones inválidas"
            ExclusionReason.INVALID_CONFIDENCE -> missing += "${v.item.displayLabel.upperFirst()}: confianza inválida"
            ExclusionReason.DUPLICATE_ID -> missing += "${v.item.displayLabel.upperFirst()}: identificador repetido (${v.item.id}); se excluyen todos los que lo comparten"
            else -> Unit
        }
        val usedItems = live.filter { it.item.id in usedItemIds }
        for (v in usedItems) if (v.confidence < LOW_ITEM_CONFIDENCE) missing += "${v.item.displayLabel.upperFirst()}: medición poco fiable (${pct(v.confidence.toDouble())}); el resultado es aproximado"

        val usedWeight = usedItems.sumOf { it.item.role.weight }
        val lostWeight = vitems.filter { it.reason != null }.sumOf { it.item.role.weight }
        val confidence = if (usedWeight <= 0.0) 0f else (usedItems.sumOf { it.confidence * it.item.role.weight } / usedWeight * (usedWeight / (usedWeight + lostWeight))).toFloat().coerceIn(0f, 1f)

        if (samples.size < 2) {
            if (samples.size == 1) missing += "Solo hay un color con peso suficiente: no hay armonía que evaluar"
            return finish(
                vitems, keptByItem, ::units, total, usedItemIds, missing, assumptions, confidence = 0f,
                eval = Evaluability.INSUFFICIENT,
                explanation = (if (usedItemIds.isEmpty()) "No hay colores con datos suficientes para evaluar." else "Con un solo color no hay armonía que evaluar.") +
                    (if (missing.isNotEmpty()) " Falta: ${missing.joinToString("; ")}." else ""),
                analysis = null,
            )
        }
        val a = analyze(
            samples, usedItems.size, usedItems.count { it.colors.size >= 2 },
            usedItems.filter { it.item.role == HarmonyRole.BELT }.map { it.item.id }, usedItems.filter { it.item.role == HarmonyRole.FOOTWEAR }.map { it.item.id },
            gateShare,
        )
        if (usedItems.size == 1) missing += "Solo hay un artículo con color: se evalúa su combinación interna"
        // Un solo criterio para los tres estados: INSUFFICIENT (nada que evaluar), PARTIAL (se evaluó, pero faltan datos o la confianza es
        // menor de 0.75) y FULL (datos completos y confianza ≥ 0.75). «Provisional» es exactamente «no FULL».
        val evaluability = if (missing.isEmpty() && usedItems.size >= 2 && confidence >= PROVISIONAL_BELOW) Evaluability.FULL else Evaluability.PARTIAL
        val provisional = evaluability != Evaluability.FULL
        // Política de presentación (continua en la confianza c): sin cifra si c < 0.5; con cifra a 0.05 si 0.5 ≤ c < 0.75 (provisional) y
        // a 0.01 si c ≥ 0.75. La banda es heurística (no un intervalo estadístico): ±(0.02 + 0.28·(1 − c)), acotada a [0, 1].
        val stepCents = if (confidence >= PROVISIONAL_BELOW) 1L else 5L
        val shown = if (confidence >= SCORE_MIN_CONFIDENCE) Math.round(a.score * 100.0 / stepCents) * stepCents / 100.0 else null
        val half = RANGE_FLOOR + RANGE_SLOPE * (1.0 - confidence)
        val range = shown?.let { (it - half).coerceAtLeast(0.0)..(it + half).coerceAtMost(1.0) }
        val explanation = explain(a, shown, confidence, evaluability, provisional, missing)
        return finish(vitems, keptByItem, ::units, total, usedItemIds, missing, assumptions, confidence, evaluability, explanation, a, shown, range, provisional)
    }

    // ---------- validación ----------

    private fun validate(item: HarmonyItem, duplicate: Boolean, assumptions: MutableList<String>): VItem {
        fun bad(r: ExclusionReason) = VItem(item, emptyList(), 0f, r)
        if (duplicate) return bad(ExclusionReason.DUPLICATE_ID)
        if (item.colors.isEmpty()) return bad(ExclusionReason.NO_COLOR)
        for (c in item.colors) {
            if (!c.share.isFinite() || c.share < 0.0) return bad(ExclusionReason.INVALID_SHARE)
            if (!c.confidence.isFinite() || c.confidence < 0f || c.confidence > 1f) return bad(ExclusionReason.INVALID_CONFIDENCE)
        }
        val ordered = item.colors.sortedWith(compareBy({ it.rgb and 0xFFFFFF }, { it.share }))
        val sum = ordered.sumOf { it.share }
        if (!sum.isFinite()) return bad(ExclusionReason.INVALID_SHARE)
        val n = ordered.size
        val label = item.displayLabel.upperFirst()
        val shares = ordered.map { if (sum <= 0.0) 1.0 / n else it.share / sum }
        if (sum <= 0.0) assumptions += if (n > 1) "$label: sin proporciones; se supone un reparto igual" else "$label: proporción 0; se supone el 100 %"
        else if (n > 1 && abs(sum - 1.0) > 0.05) assumptions += "$label: las proporciones sumaban ${pct(sum)}; se normalizaron al 100 %"
        val colors = ordered.mapIndexed { i, c -> VColor(c.rgb and 0xFFFFFF, Math.round(shares[i] * 1_000_000.0), c.confidence, c.origin, c.shareAssumed || sum <= 0.0) }
        val conf = ordered.indices.sumOf { ordered[it].confidence * shares[it] }.toFloat()
        if (conf < MIN_CONFIDENCE) return VItem(item, colors, conf, ExclusionReason.LOW_CONFIDENCE)
        return VItem(item, colors, conf, null)
    }

    // ---------- análisis cromático ----------

    private class Analysis(
        val score: Double, val type: HarmonyType, val contrast: ContrastLevel, val balance: ColorBalance, val temperature: ColorTemperature?,
        val mixedTemperature: Boolean, val strengths: List<HarmonyNote>, val conflicts: List<HarmonyNote>, val names: List<String>,
    )

    private fun analyze(samples: List<Sample>, usedItemCount: Int, patterned: Int, beltIds: List<String>, shoeIds: List<String>, gateShare: Map<Int, Double>): Analysis {
        val total = samples.sumOf { it.units }
        fun share(u: Long) = u.toDouble() / total.toDouble()
        // Partes que gobiernan matices, neutros y puntaje: (1) un color recién por encima del 4 % entra con influencia 0 y llega a la
        // plena en 7 % (sin salto al cruzar el umbral); (2) un color en la zona de transición de croma cuenta en parte como cromático y
        // en parte como casi neutro. Todo en enteros: el resultado no depende del orden. El contraste, los nombres y las parejas de
        // tonos siguen usando las muestras completas.
        val unitsByRgb = samples.groupBy { it.rgb }.mapValues { e -> e.value.sumOf { it.units } }
        val parts = samples.flatMap { s ->
            val agg = unitsByRgb.getValue(s.rgb)
            val gate = gateShare[s.rgb] ?: share(agg)  // elegibilidad estable: peso sin tope (R5)
            val fade = if (gate >= FADE_FULL_SHARE) 1000L else Math.round(ramp(gate, MIN_WEIGHT_PERCENT / 100.0, FADE_FULL_SHARE) * 1000.0)
            val u = s.units * fade / 1000L
            val quietClass = if (s.m.chroma < ACHROMATIC_CHROMA) ChromaClass.NEUTRAL else ChromaClass.NEAR_NEUTRAL
            val w = chromaticMilli(s.m)
            when {
                u <= 0L -> emptyList()
                w >= 1000L -> listOf(s.part(u, ChromaClass.CHROMATIC))
                w <= 0L -> listOf(s.part(u, quietClass))
                else -> { val c = u * w / 1000L; listOf(s.part(c, ChromaClass.CHROMATIC), s.part(u - c, quietClass)).filter { it.units > 0L } }
            }
        }
        val chromatic = parts.filter { it.cls == ChromaClass.CHROMATIC }
        val quiet = parts.filter { it.cls != ChromaClass.CHROMATIC }
        val neutralShare = share(quiet.sumOf { it.units })
        val groups = clusterHues(chromatic)
        val byWeight = groups.sortedWith(compareByDescending<Group> { it.units }.thenBy { it.hue })
        val structuralNeutral = neutralShare >= STRUCTURAL_SHARE
        fun schemeOf(sub: List<Group>, hasNeutral: Boolean = structuralNeutral): HarmonyType =
            classify(sub.sortedBy { it.hue }, sub.flatMap { g -> g.samples.map { it.itemId } }.toSet().size, hasNeutral, neutralShare)
        // Puntaje del esquema de los grupos dados. Con un solo grupo, la presencia de neutros entra de forma progresiva (4 % → 20 %).
        fun scoreOf(sub: List<Group>): Double =
            if (sub.size == 1) {
                // Un matiz sobre neutros no es mejor por sí mismo que los neutros solos (0.85): solo gana hasta +0.03 si el acento
                // está en la proporción clásica (15 %–40 % del conjunto); fuera de ella, nada. Heurística de proporción, no medida.
                val a = share(sub[0].units)
                val withNeutrals = baseScore(HarmonyType.NEUTRALS) + NEUTRAL_ACCENT_BONUS * ramp(a, 0.08, 0.15) * ramp(0.65 - a, 0.0, 0.25)
                val without = baseScore(HarmonyType.MONOCHROMATIC)
                without + ramp(neutralShare, 0.04, 0.20) * (withNeutrals - without)
            } else {
                // Los esquemas sin armonía clásica restan menos cuando los colores son suaves: dos pasteles o dos apagados compiten poco.
                // Se conserva el 35 % del recorte (0.85 − base) con colores de viveza ≤ 0.20 y todo el recorte desde 0.60.
                fun soft(b: Double): Double = if (b >= 0.85) b else {
                    // Para competir hacen falta al menos DOS colores vivos: la viveza que cuenta es la del segundo más intenso (en un par,
                    // el menos vivo). Un marrón o un salvia apagados junto a un verde vivo compiten poco; con el promedio, un color apagado
                    // cuya medición oscila entre «neutro» y «cromático» movía la cifra más de 0.2 con ±3 de ruido RGB (R4).
                    val vividness = sub.map { it.intensity }.sortedDescending()[1]
                    0.85 - (0.85 - b) * (SOFT_SHORTFALL_KEPT + (1.0 - SOFT_SHORTFALL_KEPT) * ramp(vividness, 0.20, 0.60))
                }
                if (sub.size == 2) {
                    // Dos matices: el ajuste al esquema es gradual con la distancia (no un salto en 70° ni en 145°). Vecinos pleno hasta 70° y
                    // nulo desde 90°; complementarios nulo hasta 100° y pleno desde 145°. La etiqueta sigue siendo discreta, la cifra no.
                    val d = hueDistance(sub[0].hue, sub[1].hue)
                    val open = soft(baseScore(HarmonyType.OPEN))
                    open + neighbourliness(d) * (baseScore(HarmonyType.ANALOGOUS) - open) + complementarity(d) * (baseScore(HarmonyType.COMPLEMENTARY) - open)
                } else soft(baseScore(schemeOf(sub)))
            }
        val structural = byWeight.filterIndexed { i, g -> i == 0 || share(g.units) >= STRUCTURAL_SHARE }
        val type = if (byWeight.isEmpty()) HarmonyType.NEUTRALS else schemeOf(structural)

        val strengths = mutableListOf<HarmonyNote>(); val conflicts = mutableListOf<HarmonyNote>()

        // Puntaje base continuo: parte de la base neutra (si la hay) y agrega un grupo a la vez, del más pesado al más
        // ligero, con peso de rampa 4 % → 30 %. Así un acento pequeño entra poco a poco, también sobre una base neutra.
        var score: Double
        val firstK: Int
        if (byWeight.isEmpty()) { score = baseScore(HarmonyType.NEUTRALS); firstK = 1 }
        else if (quiet.isNotEmpty()) { score = baseScore(HarmonyType.NEUTRALS); firstK = 1 }
        else { score = scoreOf(byWeight.take(1)); firstK = 2 }
        for (k in firstK..byWeight.size) {
            val g = byWeight[k - 1]; val s = scoreOf(byWeight.take(k))
            val t = ramp(share(g.units), 0.04, ACCENT_FULL_SHARE); val before = score
            score += t * (s - before)
            if (k >= 2 && share(g.units) < STRUCTURAL_SHARE) {
                val label = name(g.samples.maxBy { it.units }.rgb)
                if (t * (s - before) <= -0.03) conflicts += HarmonyNote("ACCENT_CLASH", "El acento $label (${pct(share(g.units))} del conjunto) no encaja con el esquema principal.")
                else if (share(g.units) >= 0.06 && s - before >= -0.005) strengths += HarmonyNote("ACCENT_FITS", "El acento $label (${pct(share(g.units))}) armoniza con el esquema principal.")
            }
        }

        val baseBlend = score
        when (type) {
            HarmonyType.NEUTRALS -> strengths += HarmonyNote("ALL_NEUTRAL", "Todo en neutros y tonos casi neutros: combina con casi todo y se ve limpio.")
            HarmonyType.NEUTRAL_ACCENT -> strengths += HarmonyNote("ONE_COLOR", "Una base neutra con un solo color: sencillo y equilibrado.")
            HarmonyType.ANALOGOUS -> strengths += HarmonyNote("NEIGHBOURS", "Colores vecinos en la rueda: transición suave.")
            HarmonyType.SPLIT_COMPLEMENTARY -> strengths += HarmonyNote("SPLIT", "Un color con los dos vecinos de su opuesto: contraste con más suavidad.")
            HarmonyType.TRIADIC -> strengths += HarmonyNote("TRIAD", "Tres colores equidistantes: alegre si uno domina.")
            HarmonyType.TETRADIC -> strengths += HarmonyNote("TETRAD", "Cuatro colores en dos pares opuestos: rico y difícil de equilibrar.")
            HarmonyType.OPEN -> conflicts += HarmonyNote("NO_SCHEME", "Los colores principales no forman un esquema clásico; no es un error, pero depende de las proporciones.")
            HarmonyType.MULTICOLOR -> conflicts += HarmonyNote("TOO_MANY_HUES", "Seis o más matices distintos: se ve recargado salvo que predomine uno.")
            else -> Unit
        }

        // Contraste de luminosidad entre los colores con peso relevante (≥ 5 %).
        val rel = samples.filter { it.units * 100 >= total * 5 }.ifEmpty { samples }
        val dl = rel.maxOf { it.m.lightness } - rel.minOf { it.m.lightness }
        var de = 0.0
        for (i in rel.indices) for (j in i + 1 until rel.size) de = maxOf(de, deltaE(rel[i].rgb, rel[j].rgb))
        val cv = maxOf(dl, 0.55 * de)
        val contrast = when { cv < 22.0 -> ContrastLevel.LOW; cv < 50.0 -> ContrastLevel.MEDIUM; else -> ContrastLevel.HIGH }

        // Complementaria: el texto depende del contraste real (M4).
        if (type == HarmonyType.COMPLEMENTARY) strengths += HarmonyNote("COMPLEMENT", if (contrast == ContrastLevel.HIGH) "Colores opuestos en la rueda con contraste marcado." else "Colores opuestos en la rueda, aunque de luminosidad parecida: el efecto es suave.")
        when (contrast) {
            ContrastLevel.HIGH -> strengths += HarmonyNote("HIGH_CONTRAST", "Contraste alto de luminosidad: define bien las prendas.")
            ContrastLevel.MEDIUM -> { score += 0.02; strengths += HarmonyNote("MID_CONTRAST", "Contraste medio: equilibrado.") }
            ContrastLevel.LOW -> if (usedItemCount >= 3) {
                val itemShares = samples.groupBy { it.itemId }.map { share(it.value.sumOf { x -> x.units }) }.sortedDescending()
                val t = ramp(itemShares[2], 0.04, 0.15); score -= 0.04 * t
                if (t >= 0.5) conflicts += HarmonyNote("FLAT", "Poco contraste de luminosidad: el conjunto puede verse plano.")
            }
        }

        // Penalizaciones que los neutros pueden calmar (los neutros solo atenúan una competencia que existe; no suman por sí solos).
        var calmable = 0.0

        // Colores vivos: los dos más pesados compiten salvo que sean opuestos (par complementario, intencional). No depende de la etiqueta del esquema.
        val vivid = byWeight.filter { it.intensity > VIVID_INTENSITY }
        // Viveza gradual (0 hasta intensidad 0.55, plena desde 0.75): el peso con el que un grupo compite es su proporción × la menor
        // viveza de los más vivos que él, así un matiz que apenas cruza el umbral no activa de golpe una penalización.
        fun vw(g: Group) = ramp(g.intensity, VIVID_LO, VIVID_HI)
        val vividG = byWeight.filter { vw(it) > 0.0 }
        val vividEff = vividG.indices.map { i -> share(vividG[i].units) * (0..i).minOf { vw(vividG[it]) } }
        // Nombres de los grupos vivos (el color de mayor peso de cada uno), para que la explicación diga CUÁLES compiten.
        fun vividNames(gs: List<Group>) = gs.take(3).map { g -> name(g.samples.maxBy { it.units }.rgb) }.distinct().joinToString(", ")
        var vividOpposites = false
        if (vividG.size >= 2) {
            // Opuestos intensos (par complementario intencional) y competencia de vivos se mezclan según cuán complementarios son.
            val dv = hueDistance(vividG[0].hue, vividG[1].hue); val c = complementarity(dv)
            vividOpposites = c >= 0.5
            val tIntense = ramp(vividEff[1], 0.15, 0.25); val tClash = ramp(vividEff[1], 0.04, 0.20)
            val intensePen = 0.04 * tIntense * c; val clashPen = 0.15 * tClash * (1.0 - c) * (1.0 - neighbourliness(dv))  // vecinos vivos no compiten como opuestos o terceros
            score -= intensePen + clashPen; calmable += clashPen
            if (c >= 0.5 && tIntense >= 0.5) conflicts += HarmonyNote("INTENSE_PAIR", "Los dos colores opuestos son muy intensos: el efecto es fuerte.")
            if (clashPen >= 0.02) conflicts += HarmonyNote("VIVID_CLASH", "Hay ${vividG.size} colores muy vivos compitiendo (${vividNames(vividG)}); conviene que solo uno destaque.")
            if (vividG.size >= 3) {
                val t3 = ramp(vividEff[2], 0.04, 0.20); score -= 0.10 * t3; calmable += 0.10 * t3
                if (0.10 * t3 >= 0.02 && conflicts.none { it.code == "VIVID_CLASH" }) conflicts += HarmonyNote("VIVID_CLASH", "Hay ${vividG.size} colores muy vivos compitiendo (${vividNames(vividG)}); conviene que solo uno destaque.")
            }
        }

        // Dominante.
        val groupShares = byWeight.map { share(it.units) }
        val dominantShare = maxOf(neutralShare, groupShares.maxOrNull() ?: 0.0)
        val noDominant = byWeight.size >= 3 && neutralShare < 0.2
        if (noDominant) {
            val t = ramp(0.45 - dominantShare, 0.0, 0.10) * ramp(share(byWeight[2].units), 0.04, ACCENT_FULL_SHARE)
            if (t > 0.0) { score -= 0.10 * t; calmable += 0.10 * t; if (0.10 * t >= 0.02) conflicts += HarmonyNote("NO_DOMINANT", "Ningún color predomina (el mayor tiene ${pct(dominantShare)}).") }
        }
        if (byWeight.size >= 2 && dominantShare in 0.5..0.8) strengths += HarmonyNote("PROPORTION", "Hay un color dominante (${pct(dominantShare)}) y otros de apoyo: buena proporción.")

        // Temperatura de los colores cromáticos.
        val temps = chromatic.groupBy { it.m.temperature }.filterKeys { it != ColorTemperature.NEUTRAL }.mapValues { e -> e.value.sumOf { it.units } }
        val domTemp = temps.entries.sortedWith(compareByDescending<Map.Entry<ColorTemperature, Long>> { it.value }.thenBy { it.key.ordinal }).firstOrNull()?.key
        val minority = if (temps.size >= 2) temps.values.min().toDouble() / temps.values.sum() else 0.0
        val mixedTemp = minority >= 0.2
        // Cuanto más «abierto» (sin esquema) es el puntaje base, más pesa la mezcla de cálidos y fríos; con un esquema que la justifica (complementaria) no pesa.
        val openness = ramp(0.80 - baseBlend, 0.0, 0.25)
        if (mixedTemp && openness > 0.0) { val pen = 0.05 * ramp(minority, 0.20, 0.30) * openness; score -= pen; calmable += pen; if (openness >= 0.5) conflicts += HarmonyNote("MIXED_TEMPERATURE", "Mezcla colores cálidos y fríos sin un esquema que lo justifique.") }

        // Neutros como puente: calman hasta la mitad de la competencia entre matices (20 % → 30 % de neutros, y un segundo matiz con peso).
        if (byWeight.size >= 2 && calmable > 0.0) {
            val t = ramp(neutralShare, 0.20, 0.30) * ramp(share(byWeight[1].units), 0.04, ACCENT_FULL_SHARE)
            val recovered = 0.5 * t * calmable
            score += recovered
            if (recovered >= 0.01) strengths += HarmonyNote("NEUTRAL_BRIDGE", "Los neutros (${pct(neutralShare)}) calman la competencia entre los colores.")
        }

        // Temperatura de neutros y casi neutros (A1): ambos con evidencia (croma ≥ 5) y separados ≥ 8 en el plano a*b*.
        fun ab(s: Sample) = (s.m.chroma * cos(Math.toRadians(s.m.labHue))) to (s.m.chroma * sin(Math.toRadians(s.m.labHue)))
        // Solo L* ≥ 35: en colores oscuros (marino, café oscuro) la temperatura casi no se percibe y marino + café es un clásico.
        val evidence = quiet.filter { it.m.lightness >= 35.0 }
        val warmQ = evidence.filter { apparentTemperature(it.m) == ColorTemperature.WARM }; val coolQ = evidence.filter { apparentTemperature(it.m) == ColorTemperature.COOL }
        var neutralTempConflict = false
        if (warmQ.isNotEmpty() && coolQ.isNotEmpty()) {
            val warmShare = share(warmQ.sumOf { it.units }); val coolShare = share(coolQ.sumOf { it.units })
            val far = warmQ.any { w -> coolQ.any { c -> val (wa, wb) = ab(w); val (ca, cb) = ab(c); Math.hypot(wa - ca, wb - cb) >= NEUTRAL_TEMP_MIN_AB } }
            if (far && minOf(warmShare, coolShare) >= 0.08) {
                neutralTempConflict = true
                score -= 0.04 * ramp(minOf(warmShare, coolShare), 0.08, 0.20)
                conflicts += HarmonyNote("NEUTRAL_TEMPERATURE", "Neutros de distinta temperatura: ${name(warmQ.maxBy { it.units }.rgb)} (cálido) y ${name(coolQ.maxBy { it.units }.rgb)} (frío).")
            }
        }
        // Solo se afirma «misma temperatura» si TODOS los colores cromáticos la tienen (un morado o un verde amarillento son de temperatura indefinida).
        val allSameTemp = chromatic.isNotEmpty() && chromatic.none { it.m.temperature == ColorTemperature.NEUTRAL } && temps.size == 1
        if (!mixedTemp && !neutralTempConflict && allSameTemp && domTemp != null && byWeight.size >= 2) strengths += HarmonyNote("SAME_TEMPERATURE", "Colores de temperatura ${if (domTemp == ColorTemperature.WARM) "cálida" else "fría"}: coherentes entre sí.")

        // Tonos: mismo color, tonos distintos o casi iguales (M4/NEAR_MATCH).
        val crossPairs = ArrayList<Triple<Double, Sample, Sample>>()
        fun pairWeight(x: Sample, y: Sample) = ramp(minOf(share(x.units), share(y.units)), 0.06, 0.15)
        for (i in samples.indices) for (j in i + 1 until samples.size) {
            val x = samples[i]; val y = samples[j]
            if (x.itemId == y.itemId || x.units * 100 <= total * 6 || y.units * 100 <= total * 6) continue
            val d = deltaE(x.rgb, y.rgb)
            if (d in 4.0..12.0 && abs(x.m.lightness - y.m.lightness) < 12.0) crossPairs += Triple(d, x, y)
        }
        val nearMiss = crossPairs.minWithOrNull(compareBy<Triple<Double, Sample, Sample>>({ it.first }, { minOf(it.second.itemId, it.third.itemId) }, { maxOf(it.second.itemId, it.third.itemId) }, { it.second.rgb }))
        if (nearMiss != null && pairWeight(nearMiss.second, nearMiss.third) > 0.0) { score -= 0.06 * pairWeight(nearMiss.second, nearMiss.third); conflicts += HarmonyNote("NEAR_MATCH", "${nearMiss.second.label.upperFirst()} y ${nearMiss.third.label.lowerFirst()} tienen tonos casi iguales pero no idénticos; se nota la diferencia.") }
        if (type == HarmonyType.MONOCHROMATIC) {
            val g0 = structural.first()
            var maxIn = 0.0
            for (i in g0.samples.indices) for (j in i + 1 until g0.samples.size) maxIn = maxOf(maxIn, deltaE(g0.samples[i].rgb, g0.samples[j].rgb))
            if (maxIn < 4.0 && nearMiss == null) strengths += HarmonyNote("SAME_COLOR", "Todo del mismo color, sin variación de tono.")
            else if (maxIn >= 12.0 && nearMiss == null) strengths += HarmonyNote("TONAL", "Un mismo color en distintos tonos: se ve armónico.")
        }

        // Prendas con varios colores junto a otros colores distintos.
        if (patterned >= 1 && byWeight.size >= 3) {
            val t = ramp(share(byWeight[2].units), 0.04, ACCENT_FULL_SHARE); score -= 0.08 * t
            if (t >= 0.5) conflicts += HarmonyNote("BUSY", "Una prenda con varios colores junto a otros colores distintos: se carga la vista.")
        }

        // Cinturón y calzado: todos contra todos; coordinados es una virtud, no una obligación (M2).
        val bySample = samples.groupBy { it.itemId }
        run {
            if (beltIds.isNotEmpty() && shoeIds.isNotEmpty()) {
                var pairs = 0; var coordinated = 0; var clash = 0
                for (bId in beltIds) for (sId in shoeIds) {
                    val b = bySample[bId]?.maxByOrNull { it.units } ?: continue; val s = bySample[sId]?.maxByOrNull { it.units } ?: continue
                    pairs++
                    if (deltaE(b.rgb, s.rgb) <= 25.0) coordinated++
                    else if (b.cls == ChromaClass.CHROMATIC && s.cls == ChromaClass.CHROMATIC && hueDistance(b.wheel, s.wheel) > 45.0) clash++
                }
                if (pairs > 0 && coordinated == pairs) strengths += HarmonyNote("BELT_SHOES", "Cinturón y calzado coordinados.")
                if (clash > 0) { score -= 0.03 * clash / pairs; conflicts += HarmonyNote("BELT_SHOES_CLASH", "Cinturón y calzado de colores distintos y sin relación.") }
            }
        }

        val accentShare = if (byWeight.size >= 2) share(byWeight.last().units) else 0.0
        val balance = ColorBalance(dominantShare, neutralShare, accentShare, vivid.size, balanceLabel(byWeight.size, neutralShare, dominantShare, vividEff, vividOpposites))
        val names = samples.sortedWith(compareByDescending<Sample> { it.units }.thenBy { it.rgb }).map { name(it.rgb) }.distinct().take(3)
        return Analysis(score.coerceIn(0.0, 1.0), type, contrast, balance, domTemp, mixedTemp, strengths, conflicts, names)
    }

    private fun baseScore(t: HarmonyType) = when (t) {
        HarmonyType.NEUTRAL_ACCENT -> 0.85; HarmonyType.MONOCHROMATIC -> 0.88; HarmonyType.ANALOGOUS -> 0.88
        HarmonyType.NEUTRALS -> 0.85; HarmonyType.COMPLEMENTARY -> 0.85; HarmonyType.SPLIT_COMPLEMENTARY -> 0.80
        HarmonyType.TRIADIC -> 0.72; HarmonyType.TETRADIC -> 0.66; HarmonyType.OPEN -> 0.55; HarmonyType.MULTICOLOR -> 0.45
    }

    /** Agrupa por posición en la rueda de moda (circular, encadenado): matices a menos de [MERGE_HUE] son un mismo grupo. */
    private fun clusterHues(samples: List<Sample>): List<Group> {
        if (samples.isEmpty()) return emptyList()
        val sorted = samples.sortedWith(compareBy({ it.wheel }, { it.rgb }, { it.itemId }, { it.units }))
        val groups = mutableListOf<MutableList<Sample>>(); var cur = mutableListOf(sorted[0])
        for (i in 1 until sorted.size) { if (sorted[i].wheel - sorted[i - 1].wheel <= MERGE_HUE) cur += sorted[i] else { groups += cur; cur = mutableListOf(sorted[i]) } }
        groups += cur
        if (groups.size > 1 && groups.first().first().wheel + 360.0 - groups.last().last().wheel <= MERGE_HUE) { groups.last() += groups.removeAt(0) }
        return groups.map { g ->
            val x = g.sumOf { cos(Math.toRadians(it.wheel)) * it.units }; val y = g.sumOf { sin(Math.toRadians(it.wheel)) * it.units }
            val h = Math.toDegrees(atan2(y, x)).let { if (it < 0) it + 360.0 else it }
            Group(h, g.sumOf { it.units }, g.sortedWith(compareBy({ it.rgb }, { it.itemId })))
        }.sortedBy { it.hue }
    }

    private fun classify(groups: List<Group>, chromaticItems: Int, hasNeutral: Boolean, neutralShare: Double = 0.0): HarmonyType {
        val k = groups.size
        if (k == 0) return HarmonyType.NEUTRALS
        val gaps = List(k) { i -> val next = groups[(i + 1) % k].hue; ((next - groups[i].hue) + 360.0) % 360.0 }
        return when (k) {
            // Un solo matiz: si los neutros son la base (≥ 50 %) es un acento sobre neutros aunque el acento venga de varias piezas.
            1 -> if (hasNeutral && (neutralShare >= 0.5 || chromaticItems < 2)) HarmonyType.NEUTRAL_ACCENT else HarmonyType.MONOCHROMATIC
            2 -> { val g = hueDistance(groups[0].hue, groups[1].hue); when { g <= ANALOGOUS_MAX -> HarmonyType.ANALOGOUS; g >= COMPLEMENT_MIN -> HarmonyType.COMPLEMENTARY; else -> HarmonyType.OPEN } }
            3 -> {
                val span = 360.0 - gaps.max(); val s = gaps.sorted()
                when {
                    span <= ANALOGOUS_MAX -> HarmonyType.ANALOGOUS
                    s.all { near(it, 120.0) } -> HarmonyType.TRIADIC
                    near(s[0], 60.0) && near(s[1], 150.0) && near(s[2], 150.0) -> HarmonyType.SPLIT_COMPLEMENTARY
                    else -> HarmonyType.OPEN
                }
            }
            4 -> when {
                gaps.all { near(it, 90.0) } -> HarmonyType.TETRADIC
                near(gaps[0], gaps[2]) && near(gaps[1], gaps[3]) && gaps.sorted().let { near(it[0], 60.0) && near(it[1], 60.0) && near(it[2], 120.0) && near(it[3], 120.0) } -> HarmonyType.TETRADIC
                360.0 - gaps.max() <= ANALOGOUS_MAX -> HarmonyType.ANALOGOUS
                else -> HarmonyType.OPEN
            }
            5 -> if (360.0 - gaps.max() <= ANALOGOUS_MAX) HarmonyType.ANALOGOUS else HarmonyType.OPEN
            else -> HarmonyType.MULTICOLOR
        }
    }

    private fun balanceLabel(groups: Int, neutralShare: Double, dominant: Double, vividShares: List<Double>, vividOpposites: Boolean) = when {
        groups == 0 -> "todo neutro"
        vividOpposites && vividShares[1] >= 0.20 -> "dos colores intensos opuestos"
        !vividOpposites && vividShares.size >= 2 && vividShares[1] >= 0.06 -> "varios colores vivos compitiendo"
        groups >= 2 && dominant in 0.5..0.8 -> "un color dominante con apoyo"
        dominant > 0.8 -> "casi todo de un mismo color"
        neutralShare >= 0.5 -> "base neutra con color de apoyo"
        else -> "repartido entre varios colores"
    }

    // ---------- explicación y resultado ----------

    private fun explain(a: Analysis, shown: Double?, conf: Float, ev: Evaluability, provisional: Boolean, missing: List<String>): String {
        val names = when (a.names.size) { 0 -> ""; 1 -> a.names[0]; else -> a.names.dropLast(1).joinToString(", ") + " y " + a.names.last() }
        val parts = mutableListOf("Combinación ${a.type.phraseEs}. Colores principales: $names. Contraste ${a.contrast.labelEs}; ${a.balance.labelEs}.")
        val skip = setOf("PROPORTION", "MID_CONTRAST", "HIGH_CONTRAST")
        a.strengths.filter { it.code !in skip }.take(2).forEach { parts += it.text }
        a.conflicts.take(2).forEach { parts += "Atención: ${it.text.lowerFirst()}" }
        if (shown == null) parts += "No se muestra una puntuación: la confianza de las mediciones (${pct(conf.toDouble())}) es demasiado baja."
        if (provisional) {
            val why = missing.firstOrNull()?.let { it.lowerFirst() } ?: "la confianza de las mediciones es de ${pct(conf.toDouble())}"
            parts += "Resultado provisional: $why."
        }
        return parts.joinToString(" ")
    }

    private fun finish(
        vitems: List<VItem>, kept: Map<String, List<VColor>>, units: (VItem, VColor) -> Long, total: Long, usedIds: Set<String>,
        missing: List<String>, assumptions: List<String>, confidence: Float, eval: Evaluability, explanation: String, analysis: Analysis?,
        shown: Double? = null, range: ClosedFloatingPointRange<Double>? = null, provisional: Boolean = true,
    ): HarmonyResult {
        val traces = vitems.map { v ->
            val used = v.item.id in usedIds
            val colors = v.colors.map { c ->
                val keep = used && kept[v.item.id]?.contains(c) == true
                val orig = milli(v.item.role) * c.shareMicro / 1e9
                ColorTrace(
                    v.item.id, c.rgb, c.origin, c.shareMicro / 1e6, orig, if (keep) units(v, c) / 1e9 else 0.0,
                    if (keep) ColorStatus.USED else ColorStatus.DISCARDED,
                    if (keep) null else (v.reason ?: ExclusionReason.BELOW_MIN_WEIGHT), c.assumed,
                )
            }
            ItemTrace(
                v.item.id, v.item.role, v.item.displayLabel, if (used) ItemStatus.USED else ItemStatus.EXCLUDED,
                if (used) null else (v.reason ?: ExclusionReason.BELOW_MIN_WEIGHT), v.confidence, colors,
            )
        }
        return HarmonyResult(
            shown, range, provisional, analysis?.type, analysis?.contrast, analysis?.balance, analysis?.temperature, analysis?.mixedTemperature ?: false,
            analysis?.strengths ?: emptyList(), analysis?.conflicts ?: emptyList(), explanation, confidence, eval, missing, assumptions, traces,
        )
    }
}
