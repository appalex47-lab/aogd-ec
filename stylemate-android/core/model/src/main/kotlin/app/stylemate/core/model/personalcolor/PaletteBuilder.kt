package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Lab
import app.stylemate.core.model.NamedColors
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin

data class PaletteInput(
    val warmth: Double?, val warmthConf: Double,
    val depth: Double?, val depthConf: Double,
    val intensity: Double?, val intensityConf: Double,
    val contrast: Double?, val contrastConf: Double,
    val season: Season?, val subSeason: SubSeason?,
    val scope: PaletteScope,
    val declaredMetal: MetalPreference?,
)

/**
 * Genera la paleta **a partir de las dimensiones** (no es una tabla fija por estación): el matiz sale de la calidez, la luminosidad de la
 * profundidad, el croma de la intensidad y la separación entre colores del contraste. La estación/subestación solo inclina ligeramente
 * (± luminosidad o croma). Los colores a evitar se llaman «precaución», nunca «prohibidos». Parámetros provisionales.
 */
object PaletteBuilder {
    private val WARM_PRINCIPAL = listOf(40.0, 80.0, 125.0)
    private val WARM_SECONDARY = listOf(60.0, 165.0, 190.0)
    private val WARM_ACCENT = listOf(25.0, 95.0)
    private val COOL_PRINCIPAL = listOf(255.0, 340.0, 300.0)
    private val COOL_SECONDARY = listOf(205.0, 280.0, 165.0)
    private val COOL_ACCENT = listOf(350.0, 320.0)

    fun build(p: PaletteInput): PersonalPalette? {
        val dims = listOf(p.warmth, p.depth, p.intensity, p.contrast)
        if (dims.all { it == null || !it.isFinite() }) return null
        val warmthKnown = p.warmth != null && p.warmth.isFinite() && abs(p.warmth) >= SeasonClassifier.WARMTH_RESOLVED
        val reduced = p.scope == PaletteScope.REDUCED || !warmthKnown
        val warm = (p.warmth ?: 0.0) > 0
        val d = (p.depth ?: 0.5).coerceIn(0.0, 1.0)
        val i = (p.intensity ?: 0.5).coerceIn(0.0, 1.0)
        val k = (p.contrast ?: 0.5).coerceIn(0.0, 1.0)
        val notes = mutableListOf<String>()
        if (p.depth == null) notes += "Sin luminosidad fiable: se usa un valor medio."
        if (p.intensity == null) notes += "Sin saturación fiable: se usa un valor medio."
        if (reduced) notes += if (warmthKnown) "Paleta reducida: la confianza global es intermedia."
        else "Paleta reducida: sin subtono fiable solo se proponen neutros de bajo croma, sin inclinar a cálido ni frío."

        // Inclinación por subestación (pequeña).
        var dL = 0.0; var dC = 0.0
        when (p.subSeason?.trait) {
            Trait.LIGHT -> { dL = 4.0; notes += "Subestación ${p.subSeason.labelEs}: tonos algo más claros." }
            Trait.DEEP -> { dL = -5.0; notes += "Subestación ${p.subSeason.labelEs}: tonos algo más profundos." }
            Trait.BRIGHT -> { dC = 8.0; notes += "Subestación ${p.subSeason.labelEs}: croma algo mayor." }
            Trait.SOFT -> { dC = -8.0; notes += "Subestación ${p.subSeason.labelEs}: croma algo menor." }
            Trait.WARM, Trait.COOL, null -> Unit
        }
        val lMain = (74.0 - 36.0 * d + dL).coerceIn(25.0, 90.0)
        val cMain = (22.0 + 48.0 * i + dC).coerceIn(12.0, 80.0)
        val spread = 6.0 + 14.0 * k
        val dimsMain = setOf(Dimension.SUBTONE, Dimension.DEPTH)
        val cBase = minOf(p.warmthConf, p.depthConf.takeIf { p.depth != null } ?: 1.0).let { if (warmthKnown) it else it * 0.6 }
        val cSat = if (p.intensity != null) minOf(cBase, p.intensityConf) else cBase * 0.8

        // Neutros: hue y croma bajo según calidez (casi acromáticos sin subtono resuelto).
        val nHue = if (!warmthKnown) 270.0 else if (warm) 75.0 else 270.0
        val nC = if (!warmthKnown) 3.0 else 6.0 + 8.0 * abs(p.warmth ?: 0.0)
        val neutrals = listOf(
            color(95.0 - 18.0 * d, nC * 0.5, nHue, PaletteCategory.NEUTRAL, "neutro muy claro: base luminosa para tu nivel de luminosidad", cBase * 0.95, dimsMain, setOf(ColorUsage.TOP, ColorUsage.BOTTOM)),
            color(70.0 - 30.0 * d, nC, nHue, PaletteCategory.NEUTRAL, "neutro medio de ${if (!warmthKnown) "croma neutro" else if (warm) "fondo cálido" else "fondo frío"}", cBase * 0.95, dimsMain, setOf(ColorUsage.TOP, ColorUsage.BOTTOM)),
            color(38.0 - 22.0 * d, nC, nHue, PaletteCategory.NEUTRAL, "neutro oscuro para prendas inferiores y estructura", cBase * 0.95, dimsMain, setOf(ColorUsage.BOTTOM, ColorUsage.TOP)),
            color(24.0 - 10.0 * d, nC * 0.7, nHue, PaletteCategory.NEUTRAL, "ancla oscura para prendas de abrigo o calzado", cBase * 0.9, dimsMain, setOf(ColorUsage.BOTTOM, ColorUsage.ACCESSORY)),
        )
        val metal = metalFor(p, warmthKnown, warm, notes)
        if (!warmthKnown) {
            val combos = listOf(SuggestedCombination(neutrals[0], neutrals[2], null, "Neutros de bajo croma: base segura sin inclinar a cálido o frío."))
            return PersonalPalette(PaletteScope.REDUCED, neutrals, emptyList(), emptyList(), emptyList(), emptyList(), combos, metal, notes)
        }

        val principalHues = if (warm) WARM_PRINCIPAL else COOL_PRINCIPAL
        val nPrin = if (reduced) 2 else 3
        val principals = principalHues.take(nPrin).mapIndexed { idx, h ->
            color(lMain + (idx - 1) * spread * 0.5, cMain, h, PaletteCategory.PRINCIPAL, "principal: matiz ${if (warm) "cálido" else "frío"} con la luminosidad y saturación de tu perfil", cSat * 0.95,
                setOf(Dimension.SUBTONE, Dimension.DEPTH, Dimension.INTENSITY), setOf(ColorUsage.TOP, ColorUsage.BOTTOM))
        }
        if (reduced) {
            val combos = principals.mapIndexed { idx, c -> SuggestedCombination(c, neutrals[if (idx == 0) 2 else 3], null, "Principal con un neutro oscuro de tu paleta.") }
            return PersonalPalette(PaletteScope.REDUCED, neutrals, principals, emptyList(), emptyList(), emptyList(), combos, metal, notes)
        }
        val secondaries = (if (warm) WARM_SECONDARY else COOL_SECONDARY).mapIndexed { idx, h ->
            val sign = if (idx % 2 == 0) 1.0 else -1.0
            color(lMain + sign * spread, cMain * 0.85, h, PaletteCategory.SECONDARY, "secundario: variación de matiz y luminosidad (separación según tu contraste)", cSat * 0.9,
                setOf(Dimension.SUBTONE, Dimension.DEPTH, Dimension.INTENSITY, Dimension.CONTRAST), setOf(ColorUsage.TOP, ColorUsage.BOTTOM))
        }
        val accents = (if (warm) WARM_ACCENT else COOL_ACCENT).mapIndexed { idx, h ->
            val sign = if (idx == 0) 1.0 else -1.0
            color(lMain + sign * (spread + 8.0), (cMain * 1.15 + 8.0).coerceAtMost(85.0), h, PaletteCategory.ACCENT, "acento: más croma y contraste, para accesorios o detalles", cSat * 0.8,
                setOf(Dimension.SUBTONE, Dimension.INTENSITY, Dimension.CONTRAST), setOf(ColorUsage.ACCESSORY, ColorUsage.TOP))
        }
        // Precaución: familia opuesta con luminosidad y croma contrarios a tu perfil (pueden apagar o endurecer; no se prohíbe nada).
        val cautionL = if (d <= 0.5) 28.0 else 88.0
        val cautionC = if (i < 0.5) 72.0 else 14.0
        val cautionHues = (if (warm) COOL_PRINCIPAL else WARM_PRINCIPAL).take(2)
        val cautionWhy = (if (d <= 0.5) "muy oscuro" else "muy claro/pálido") + (if (i < 0.5) " y muy saturado" else " y apagado") +
            ": puede ${if (i < 0.5) "endurecer" else "apagar"} tu aspecto natural; es una precaución, no una prohibición"
        val caution = cautionHues.map { h -> color(cautionL, cautionC, h, PaletteCategory.CAUTION, cautionWhy, cSat * 0.7, setOf(Dimension.SUBTONE, Dimension.DEPTH, Dimension.INTENSITY), emptySet()) }

        val combos = principals.mapIndexed { idx, c ->
            SuggestedCombination(c, neutrals[if (idx == 0) 2 else if (idx == 1) 1 else 3], accents[idx % accents.size], "Principal arriba, neutro abajo y un acento como accesorio.")
        } + SuggestedCombination(neutrals[0], secondaries[0], accents[0], "Neutro claro con un secundario y un acento.")
        return PersonalPalette(PaletteScope.FULL, neutrals, principals, secondaries, accents, caution, combos, metal, notes)
    }

    private fun metalFor(p: PaletteInput, warmthKnown: Boolean, warm: Boolean, notes: MutableList<String>): MetalPreference? {
        val suggested = if (!warmthKnown) null else if (abs(p.warmth ?: 0.0) < 0.4) MetalPreference.BOTH else if (warm) MetalPreference.GOLD else MetalPreference.SILVER
        val declared = p.declaredMetal?.takeIf { it != MetalPreference.NONE }
        if (declared != null) {
            if (suggested != null && suggested != declared && suggested != MetalPreference.BOTH) notes += "Preferencia de metal declarada (${declared.labelEs}) prevalece sobre la sugerencia por subtono (${suggested.labelEs})."
            return declared
        }
        return suggested
    }

    // --------------------------------------------------------------------------------------------------- color

    private fun color(l: Double, c: Double, h: Double, cat: PaletteCategory, reason: String, conf: Double, dims: Set<Dimension>, usages: Set<ColorUsage>): PaletteColor {
        val rgb = lchToRgb(l.coerceIn(5.0, 97.0), c.coerceAtLeast(0.0), h)
        val lab = ColorLab.rgbToLab(rgb)
        return PaletteColor(rgb, "#%06X".format(rgb), lab, cat, NamedColors.nearestName(rgb), reason, conf.coerceIn(0.0, 1.0), dims, usages)
    }

    /** LCh → sRGB reduciendo el croma hasta entrar en gamut (nunca recorta canales: conserva L y matiz). */
    internal fun lchToRgb(l: Double, c: Double, hDeg: Double): Int {
        val hr = Math.toRadians(hDeg)
        var lo = 0.0; var hi = c
        fun inGamut(cc: Double) = toLinear(Lab(l, cc * cos(hr), cc * sin(hr))).all { it in -0.0005..1.0005 }
        if (inGamut(hi)) lo = hi else repeat(24) { val mid = (lo + hi) / 2; if (inGamut(mid)) lo = mid else hi = mid }
        val lin = toLinear(Lab(l, lo * cos(hr), lo * sin(hr)))
        fun enc(v: Double): Int { val x = v.coerceIn(0.0, 1.0); val s = if (x <= 0.0031308) 12.92 * x else 1.055 * x.pow(1 / 2.4) - 0.055; return (s * 255.0).roundToInt().coerceIn(0, 255) }
        return (enc(lin[0]) shl 16) or (enc(lin[1]) shl 8) or enc(lin[2])
    }

    private fun toLinear(lab: Lab): DoubleArray {
        val fy = (lab.l + 16.0) / 116.0; val fx = fy + lab.a / 500.0; val fz = fy - lab.b / 200.0
        fun inv(t: Double) = if (t * t * t > 216.0 / 24389.0) t * t * t else (116.0 * t - 16.0) * 27.0 / 24389.0
        val x = inv(fx) * 0.95047; val y = inv(fy); val z = inv(fz) * 1.08883
        return doubleArrayOf(
            3.2404542 * x - 1.5371385 * y - 0.4985314 * z,
            -0.9692660 * x + 1.8760108 * y + 0.0415560 * z,
            0.0556434 * x - 0.2040259 * y + 1.0572252 * z,
        )
    }
}
