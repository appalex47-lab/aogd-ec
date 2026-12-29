package app.stylemate.core.model.engine

import app.stylemate.core.model.ColorClass
import app.stylemate.core.model.Fit
import app.stylemate.core.model.Material
import app.stylemate.core.model.StyleCode
import app.stylemate.core.model.Texture

internal data class StyleResult(val score: Double, val affinity: Double, val notes: List<String>)

/** Coherencia de estilo (Reglas §5.4–§5.5): banda de formalidad + rasgos favorecidos/penalizados. */
internal object StyleRules {
    private class Spec(val min: Int, val max: Int, val favored: ((Piece) -> Boolean)? = null, val penalized: ((Piece) -> Boolean)? = null)

    private fun sneaker(p: Piece) = p.subcategory?.startsWith("SNEAKERS") == true
    private val specs: Map<StyleCode, Spec> = mapOf(
        StyleCode.CASUAL to Spec(1, 3, { it.has("denim") || it.has("knit") || sneaker(it) }, { it.has("tailored") }),
        StyleCode.SMART_CASUAL to Spec(2, 4, { it.has("tailored") || it.has("dark_denim") || it.subcategory == "LOAFERS" || it.has("minimal_sneaker") }, { it.has("sporty") }),
        StyleCode.BUSINESS_CASUAL to Spec(3, 4, { it.subcategory in setOf("OXFORD_SHIRT", "DRESS_SHIRT", "CHINOS", "LOAFERS", "BLOUSE") }, { it.has("shorts") || it.has("graphic") }),
        StyleCode.EXECUTIVE to Spec(4, 4, { it.has("tailored") || it.has("dress_shoe") || it.has("suit") }, { it.has("denim") || it.isPatterned }),
        StyleCode.FORMAL to Spec(4, 5, { it.has("suit") || it.has("dress_shoe") || it.has("tailored") || it.has("dress") }, { it.has("sporty") || (it.formality ?: 3) <= 2 }),
        StyleCode.ELEGANT to Spec(3, 5, { it.has("tailored") || it.has("dress") || it.has("dress_shoe") || it.texture == Texture.SMOOTH }, { it.has("sporty") || it.has("graphic") }),
        StyleCode.MINIMALIST to Spec(2, 4, { !it.isPatterned && (it.colorClass == null || it.isNeutral) }, { it.isPatterned }),
        StyleCode.STREETWEAR to Spec(1, 2, { it.has("sporty_casual") || sneaker(it) || it.fit == Fit.OVERSIZE }, { it.has("tailored") || it.has("dress_shoe") }),
        StyleCode.SPORTY to Spec(1, 1, { it.has("sporty") || it.has("sporty_casual") }, { it.has("tailored") || it.material == Material.LEATHER }),
        StyleCode.CLASSIC to Spec(3, 4, { it.has("tailored") || it.subcategory in setOf("CHINOS", "LOAFERS") || it.has("dress_shoe") }, { it.has("graphic") }),
        StyleCode.CREATIVE to Spec(1, 4, { it.isPatterned || it.colorClass == ColorClass.CHROMATIC }, null),
        StyleCode.ROMANTIC to Spec(2, 4, { it.pattern == app.stylemate.core.model.Pattern.FLORAL || it.has("dress") || it.has("skirt") || it.material == Material.SILK || it.material == Material.VISCOSE }, { it.has("tailored") }),
        StyleCode.URBAN to Spec(1, 3, { it.has("boot") || it.has("layer_light") || it.colorClass == ColorClass.BLACK }, null),
        StyleCode.BOHEMIAN to Spec(1, 3, { it.pattern == app.stylemate.core.model.Pattern.FLORAL || it.texture == Texture.ROUGH || it.texture == Texture.TEXTURED || it.colorClass == ColorClass.WARM_NEUTRAL }, { it.has("tailored") }),
        StyleCode.CONTEMPORARY to Spec(2, 4, null, null),
    )

    /** Estilo implícito de la ocasión cuando el perfil no declara estilos (Reglas §5.5). */
    fun implicit(o: Occasion): StyleCode = when (o) {
        Occasion.WORK, Occasion.OFFICE, Occasion.MEETING -> StyleCode.BUSINESS_CASUAL
        Occasion.INTERVIEW -> StyleCode.EXECUTIVE
        Occasion.DATE, Occasion.DINNER -> StyleCode.SMART_CASUAL
        Occasion.WEDDING, Occasion.FORMAL_EVENT -> StyleCode.FORMAL
        Occasion.PARTY -> StyleCode.CONTEMPORARY
        Occasion.SPORT -> StyleCode.SPORTY
        else -> StyleCode.CASUAL
    }

    fun score(pieces: List<Piece>, styles: Set<StyleCode>, @Suppress("UNUSED_PARAMETER") band: IntRange, eff: Double): StyleResult {
        val main = pieces.filter { it.isMain }
        val notes = mutableListOf<String>()
        var best = 0.0
        var bestStyle: StyleCode? = null
        styles.forEach { s ->
            val spec = specs[s] ?: return@forEach
            val inBand = main.count { (it.formality ?: 2) in spec.min..spec.max }.toDouble() / main.size.coerceAtLeast(1)
            val fav = spec.favored?.let { f -> main.count(f).toDouble() / main.size.coerceAtLeast(1) } ?: 0.5
            val pen = spec.penalized?.let { f -> main.count(f).toDouble() / main.size.coerceAtLeast(1) } ?: 0.0
            val affinity = (0.6 * inBand + 0.4 * fav - 0.4 * pen).coerceIn(0.0, 1.0)
            if (affinity >= best) { best = affinity; bestStyle = s }
        }
        bestStyle?.let { notes += "Afinidad con ${it.labelEs}: ${"%.2f".format(best)}" }
        val spread = Formality.spread(pieces)
        val penalty = when { spread >= 3 -> 0.50; spread == 2 -> 0.20; else -> 0.0 }
        if (penalty > 0) notes += "Formalidad dispareja entre piezas (−${"%.2f".format(penalty)})"
        else if (spread < Formality.rawSpread(pieces)) notes += "Excepción smart casual aplicada"
        return StyleResult((best - penalty).coerceIn(0.0, 1.0), best, notes)
    }
}

/** Estado de ánimo e imagen deseada como modulador acotado ±0.10 (Reglas §10.1). */
internal object MoodRules {
    /** saturación, contraste, formalidad objetivo (1–5), comodidad, estampado, nº de colores; `null` = sin sesgo. */
    private class Vec(val sat: Double? = null, val contrast: Double? = null, val formality: Double? = null,
                      val comfort: Double? = null, val pattern: Double? = null, val colors: Double? = null)

    private fun vec(m: Mood) = when (m) {
        Mood.CONFIDENT -> Vec(sat = 0.6, contrast = 0.6)
        Mood.RELAXED -> Vec(comfort = 1.0, formality = 2.0)
        Mood.ELEGANT -> Vec(formality = 4.0, sat = 0.3, pattern = 0.0, colors = 0.3)
        Mood.ENERGETIC -> Vec(sat = 0.8, contrast = 0.8, formality = 2.0)
        Mood.CREATIVE -> Vec(pattern = 0.5, colors = 0.8, sat = 0.6)
        Mood.BOLD -> Vec(sat = 0.9, contrast = 0.9, colors = 0.7)
        Mood.PROFESSIONAL -> Vec(formality = 4.0, contrast = 0.5, pattern = 0.0, sat = 0.3)
        Mood.ROMANTIC -> Vec(sat = 0.4, pattern = 0.3, comfort = 0.8)
        Mood.MINIMALIST -> Vec(colors = 0.2, pattern = 0.0, sat = 0.2)
    }

    private fun mix(a: Double?, b: Double?, wa: Double, wb: Double): Double? = when {
        a != null && b != null -> wa * a + wb * b
        else -> a ?: b
    }

    fun modulation(pieces: List<Piece>, mood: Mood?, image: Mood?, eff: Double, harmony: HarmonyResult): Double {
        if (mood == null && image == null) return 0.0
        val m = mood?.let(::vec)
        val i = image?.let(::vec)
        fun target(get: (Vec) -> Double?): Double? = when {
            m != null && i != null -> mix(m.let(get), i.let(get), 0.4, 0.6)
            m != null -> get(m)
            else -> get(i!!)
        }
        val main = pieces.filter { it.isMain }
        val chromatic = main.filter { it.colorClass == ColorClass.CHROMATIC }
        val sat = if (chromatic.isEmpty()) 0.15 else chromatic.mapNotNull { it.saturation }.average().takeIf { !it.isNaN() } ?: 0.3
        val upper = pieces.firstOrNull { it.role == Role.TOP }?.lab?.l
        val lower = pieces.firstOrNull { it.role == Role.BOTTOM }?.lab?.l
        val contrast = if (upper != null && lower != null) (kotlin.math.abs(upper - lower) / 60.0).coerceIn(0.0, 1.0) else 0.4
        val comfort = main.map { when (it.fit) { Fit.SLIM -> 0.3; Fit.REGULAR -> 0.7; Fit.RELAXED, Fit.OVERSIZE -> 1.0; null -> 0.6 } }.average()
        val pattern = main.count { it.isPatterned }.toDouble() / main.size.coerceAtLeast(1)
        val colors = (main.mapNotNull { it.colorClass }.toSet().size / 5.0).coerceIn(0.0, 1.0)
        val diffs = buildList {
            target { it.sat }?.let { add(kotlin.math.abs(it - sat)) }
            target { it.contrast }?.let { add(kotlin.math.abs(it - contrast)) }
            target { it.formality }?.let { add(kotlin.math.abs(it - eff) / 4.0) }
            target { it.comfort }?.let { add(kotlin.math.abs(it - comfort)) }
            target { it.pattern }?.let { add(kotlin.math.abs(it - pattern)) }
            target { it.colors }?.let { add(kotlin.math.abs(it - colors)) }
        }
        if (diffs.isEmpty()) return 0.0
        val fit = 1.0 - diffs.average().coerceIn(0.0, 1.0)
        return ((fit - 0.5) * 0.20).coerceIn(-0.10, 0.10)
    }
}
