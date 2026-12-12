package app.stylemate.core.model.engine

import app.stylemate.core.model.ColorClass
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Lab
import kotlin.math.abs

internal data class HarmonyResult(val score: Double, val scheme: ColorScheme, val notes: List<String>)

/** Armonía cromática (Reglas §3). Todos los umbrales son parámetros iniciales a calibrar. */
internal object Harmony {
    private data class Sample(val lab: Lab, val cls: ColorClass, val saturation: Double)

    /**
     * Tolerancia del esquema complementario en la rueda LCh. La especificación decía ±25°, pero en LCh el azul
     * (≈283°) y el naranja (≈59°) —el par complementario clásico— quedan a 136°: se amplía a ±45° y se deja
     * marcado para calibrar con datos reales (Reglas §17).
     */
    const val COMPLEMENT_TOLERANCE = 45.0

    private val COLOR_ROLES = setOf(Role.TOP, Role.BOTTOM, Role.FULL_BODY, Role.OUTERWEAR)

    fun hueDiff(a: Double, b: Double): Double {
        val d = abs(a - b) % 360.0
        return if (d > 180.0) 360.0 - d else d
    }

    private fun clusters(hues: List<Double>): List<Double> {
        val out = mutableListOf<Double>()
        hues.sorted().forEach { h -> if (out.none { hueDiff(it, h) < 15.0 }) out += h }
        return out
    }

    /** Arco mínimo que contiene todos los matices. */
    private fun span(hues: List<Double>): Double {
        val sorted = hues.sorted()
        var maxGap = 0.0
        for (i in sorted.indices) {
            val next = if (i == sorted.lastIndex) sorted[0] + 360.0 else sorted[i + 1]
            maxGap = maxOf(maxGap, next - sorted[i])
        }
        return 360.0 - maxGap
    }

    private fun detect(hues: List<Double>, lightnessVaries: Boolean): ColorScheme = when (hues.size) {
        0 -> ColorScheme.NEUTRALS
        1 -> if (lightnessVaries) ColorScheme.TONAL else ColorScheme.NEUTRALS_ACCENT
        2 -> when {
            span(hues) <= 60.0 -> ColorScheme.ANALOGOUS
            abs(hueDiff(hues[0], hues[1]) - 180.0) <= COMPLEMENT_TOLERANCE -> ColorScheme.COMPLEMENTARY
            else -> ColorScheme.NONE
        }
        3 -> {
            val pair = { i: Int, j: Int -> hueDiff(hues[i], hues[j]) }
            when {
                span(hues) <= 60.0 -> ColorScheme.ANALOGOUS
                (0..2).any { i -> val o = (0..2).filter { it != i }; o.all { pair(i, it) in 130.0..170.0 } } -> ColorScheme.SPLIT
                pair(0, 1) in 100.0..140.0 && pair(0, 2) in 100.0..140.0 && pair(1, 2) in 100.0..140.0 -> ColorScheme.TRIADIC
                else -> ColorScheme.NONE
            }
        }
        else -> ColorScheme.NONE
    }

    private fun isWarm(h: Double) = h <= 110.0 || h >= 330.0
    private fun isCool(h: Double) = h in 150.0..290.0

    fun evaluate(pieces: List<Piece>, req: StyleRequest): HarmonyResult {
        val notes = mutableListOf<String>()
        val colored = pieces.filter { it.role in COLOR_ROLES }
        val samples = buildList {
            colored.forEach { p ->
                p.lab?.let { add(Sample(it, p.colorClass!!, p.saturation ?: 0.0)) }
                p.secondaryRgb.forEach { rgb ->
                    val lab = ColorLab.rgbToLab(rgb)
                    add(Sample(lab, ColorLab.classify(lab), (lab.chroma / 80.0).coerceIn(0.0, 1.0)))
                }
            }
        }
        val chromatic = samples.filter { it.cls == ColorClass.CHROMATIC }
        val hues = clusters(chromatic.map { it.lab.hue })
        val lightnessVaries = chromatic.size >= 2 && (chromatic.maxOf { it.lab.l } - chromatic.minOf { it.lab.l }) >= 12.0
        val scheme = detect(hues, lightnessVaries && hues.size == 1)
        var score = scheme.base
        notes += "Esquema: ${scheme.labelEs}"

        val bridge = colored.any { it.isNeutral }
        if (hues.size >= 4) { score -= 0.30; notes += "4 o más matices distintos (−0.30)" }
        val highSat = chromatic.filter { it.saturation > 0.65 }
        if (clusters(highSat.map { it.lab.hue }).size >= 2 && scheme != ColorScheme.COMPLEMENTARY) { score -= 0.20; notes += "Dos colores muy saturados juntos (−0.20)" }
        if (scheme == ColorScheme.TRIADIC && chromatic.isNotEmpty() && chromatic.all { it.saturation > 0.65 }) { score -= 0.15; notes += "Triádico muy saturado (−0.15)" }
        if (hues.size == 1 && highSat.isNotEmpty() && bridge) { score += 0.05; notes += "Acento saturado sobre neutros (+0.05)" }
        if (hues.any(::isWarm) && hues.any(::isCool) && !bridge) { score -= 0.10; notes += "Cálidos y fríos sin neutro puente (−0.10)" }
        if (hues.size >= 2 && bridge) { score += 0.05; notes += "Neutro puente entre colores (+0.05)" }

        // Contraste superior–inferior (Reglas §3.4)
        val upper = pieces.firstOrNull { it.role == Role.TOP }?.lab
            ?: pieces.firstOrNull { it.role == Role.OUTERWEAR }?.lab.takeIf { pieces.any { it.role == Role.FULL_BODY } }
        val lower = pieces.firstOrNull { it.role == Role.BOTTOM }?.lab ?: pieces.firstOrNull { it.role == Role.FULL_BODY }?.lab
        if (upper != null && lower != null) {
            val dl = abs(upper.l - lower.l)
            val effective = Formality.effective(pieces)
            when {
                dl < 8.0 -> if (scheme != ColorScheme.TONAL) { score -= 0.05; notes += "Contraste muy bajo (−0.05)" }
                dl in 25.0..55.0 -> { score += 0.05; notes += "Buen contraste (+0.05)" }
                dl > 55.0 -> if (effective >= 4.0) { score -= 0.05; notes += "Contraste muy alto en formal (−0.05)" }
            }
            if (req.experimentation == Experimentation.BOLD && dl > 25.0) { score += 0.05; notes += "Contraste alto favorecido (+0.05)" }
        }

        // Calzado (Reglas §3.5)
        val shoe = pieces.firstOrNull { it.role == Role.FOOTWEAR }
        if (shoe?.lab != null && !shoe.isNeutral && hues.size >= 2) { score -= 0.15; notes += "Calzado cromático con varios colores (−0.15)" }
        val belt = pieces.firstOrNull { it.accessory == app.stylemate.core.model.AccessoryCategory.BELT }
        if (belt?.lab != null && shoe?.lab != null && Formality.effective(pieces) >= 3.0) {
            val de = ColorLab.deltaE76(belt.lab, shoe.lab)
            val blackWhiteOk = belt.colorClass == ColorClass.BLACK || shoe.colorClass == ColorClass.BLACK
            if (de > 20.0 && !(blackWhiteOk && (belt.isNeutral && shoe.isNeutral))) { score -= 0.20; notes += "Cinturón y calzado no coinciden (−0.20)" }
        }

        // Atrevimiento (Reglas §10.2)
        when (req.experimentation) {
            Experimentation.CONSERVATIVE -> if (scheme in setOf(ColorScheme.COMPLEMENTARY, ColorScheme.SPLIT, ColorScheme.TRIADIC)) { score -= 0.30; notes += "Esquema atrevido con perfil conservador (−0.30)" }
            Experimentation.BOLD -> {
                val bonus = when (scheme) { ColorScheme.COMPLEMENTARY, ColorScheme.SPLIT -> 0.10; ColorScheme.TRIADIC -> 0.15; else -> 0.0 }
                if (bonus > 0) { score += bonus; notes += "Esquema atrevido favorecido (+$bonus)" }
            }
            Experimentation.BALANCED -> Unit
        }
        return HarmonyResult(score.coerceIn(0.0, 1.0), scheme, notes)
    }
}

internal object Formality {
    private fun weight(p: Piece) = when (p.role) {
        Role.TOP, Role.FULL_BODY, Role.BOTTOM -> 1.0
        Role.FOOTWEAR -> 0.8
        Role.OUTERWEAR -> 0.7
        Role.ACCESSORY -> 0.3
    }

    /** Mediana ponderada de las formalidades de las piezas (Reglas §5.1). */
    fun effective(pieces: List<Piece>): Double {
        val items = pieces.filter { it.formality != null }.map { it.formality!! to weight(it) }.sortedBy { it.first }
        if (items.isEmpty()) return 2.0
        val half = items.sumOf { it.second } / 2.0
        var acc = 0.0
        for ((f, w) in items) { acc += w; if (acc >= half) return f.toDouble() }
        return items.last().first.toDouble()
    }

    fun rawSpread(pieces: List<Piece>): Int {
        val v = pieces.filter { it.isMain && it.formality != null }.map { it.formality!! }
        return if (v.isEmpty()) 0 else v.max() - v.min()
    }

    /** Diferencia entre la pieza más y menos formal; con la excepción smart casual vale 1 (Reglas §5.4). */
    fun spread(pieces: List<Piece>): Int {
        val main = pieces.filter { it.isMain && it.formality != null }
        if (main.isEmpty()) return 0
        val values = main.map { it.formality!! }
        val raw = values.max() - values.min()
        val shoe = pieces.firstOrNull { it.role == Role.FOOTWEAR }
        val exception = shoe?.has("minimal_sneaker") == true && values.count { it >= 4 } <= 1 && values.filter { it < 4 }.all { it >= 2 }
        return if (exception) minOf(raw, 1) else raw
    }
}
