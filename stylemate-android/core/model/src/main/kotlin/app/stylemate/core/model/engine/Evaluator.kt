package app.stylemate.core.model.engine

import app.stylemate.core.model.ColorClass
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Material
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Season
import app.stylemate.core.model.StyleCode
import app.stylemate.core.model.Texture
import kotlin.math.abs
import kotlin.math.ceil

/**
 * Filtros duros y puntuación de un outfit (Reglas §4–§11). Sin Android ni IA: determinista y verificable.
 * Los filtros duros nunca se compensan con puntuación (§1).
 */
class Evaluator(
    private val profile: StyleProfile,
    private val req: StyleRequest,
    private val usage: List<UsageEntry> = emptyList(),
) {
    private val band = req.band
    private val weatherRef = req.weather?.referenceC
    val weatherBand: WeatherBand? = weatherRef?.let(WeatherBand::of)
    private val rain = req.weather?.rainProbability ?: 0.0
    private val avoidedNames = profile.avoidedColors.map(NamedColors::nearestName).toSet()
    private val favoriteNames = profile.favoriteColors.map(NamedColors::nearestName).toSet()
    private val season: Season? = weatherRef?.let { if (it >= 24) Season.WARM else if (it >= 14) Season.MILD else Season.COLD }
    private val styles: Set<StyleCode> = profile.styles.ifEmpty { setOf(StyleRules.implicit(req.occasion)) }

    // ---------------------------------------------------------------- filtros por pieza (Reglas §6)

    fun pieceExclusion(p: Piece): Exclusion? {
        fun ex(code: String, msg: String) = Exclusion(code, p.id, "${p.name}: $msg")
        if (!p.available) return ex("AC-07", "no está disponible")
        if (profile.clothing == app.stylemate.core.model.ClothingProfile.TRADITIONAL_MASCULINE && p.has("feminine_coded")) {
            return ex("PROFILE-CLOTHING", "no entra en tu perfil de vestimenta (cámbialo en Perfil si quieres incluirla)")
        }
        if (p.rgb != null && NamedColors.nearestName(p.rgb) in avoidedNames) return ex("C-06", "su color está en tus colores a evitar")
        if (p.isMain) {
            val f = p.formality ?: 2
            if (f < band.first - 1 || f > band.last + 1) return ex("OCC-FORMALITY", "su formalidad ($f) no encaja con ${req.occasion.labelEs}")
        }
        occasionHard(p)?.let { return ex("OCC-RESTRICTION", it) }
        weatherHard(p)?.let { return ex(it.first, it.second) }
        if (season != null && p.seasons != null && season !in p.seasons) return ex("SEASON", "no es de esta temporada")
        return null
    }

    private fun occasionHard(p: Piece): String? = when (req.occasion) {
        Occasion.WORK, Occasion.OFFICE, Occasion.MEETING ->
            if (p.has("shorts")) "no se usan shorts en ${req.occasion.labelEs}"
            else if (p.role == Role.FOOTWEAR && p.has("sporty")) "el calzado deportivo no va en ${req.occasion.labelEs}" else null
        Occasion.INTERVIEW -> if (p.role == Role.FOOTWEAR && p.has("sporty")) "calzado deportivo en entrevista" else null
        Occasion.WEDDING, Occasion.FORMAL_EVENT ->
            if (p.has("shorts")) "shorts en un evento formal"
            else if (p.role == Role.FOOTWEAR && p.has("sporty")) "calzado deportivo en un evento formal"
            else if (req.occasion == Occasion.FORMAL_EVENT && p.role == Role.FOOTWEAR && p.has("open")) "se pide calzado cerrado" else null
        Occasion.SPORT -> if (p.isMain && !(p.has("sporty") || p.has("sporty_casual"))) "no es ropa deportiva" else null
        Occasion.OUTDOOR -> if (p.role == Role.FOOTWEAR && p.has("open")) "se pide calzado cerrado o botas" else null
        else -> null
    }

    private fun weatherHard(p: Piece): Pair<String, String>? {
        val band = weatherBand ?: return null
        if (band == WeatherBand.VERY_HOT) {
            val officeLayer = req.occasion == Occasion.OFFICE && p.has("layer_light")
            if (p.role == Role.OUTERWEAR && !officeLayer) return "WX-HEAT" to "demasiado abrigo para ${weatherRef!!.toInt()} °C"
            if (p.isMain && (p.warmth >= 2 || p.material == Material.WOOL)) return "WX-HEAT" to "demasiado abrigo para ${weatherRef!!.toInt()} °C"
        }
        if ((band == WeatherBand.COLD || band == WeatherBand.VERY_COLD) && (p.has("shorts") || (p.role == Role.FOOTWEAR && p.has("open")))) {
            return "WX-COLD" to "no es adecuado para ${weatherRef!!.toInt()} °C"
        }
        if (band == WeatherBand.VERY_COLD && p.role == Role.FOOTWEAR && !p.has("closed")) return "WX-COLD" to "se pide calzado cerrado"
        if (rain >= 0.5 && p.role == Role.FOOTWEAR &&
            (p.has("open") || p.has("light_fabric") || p.texture == Texture.ROUGH || p.material == Material.COTTON || p.material == Material.LINEN)
        ) return "WX-RAIN" to "no es adecuado para lluvia"
        return null
    }

    // ---------------------------------------------------------------- filtros por outfit (Reglas §4.2, §6)

    fun hardViolation(pieces: List<Piece>): Exclusion? {
        fun ex(code: String, msg: String) = Exclusion(code, null, msg)
        pieces.firstNotNullOfOrNull { pieceExclusion(it) }?.let { return it }
        val count = { r: Role -> pieces.count { it.role == r } }
        if (count(Role.FOOTWEAR) != 1) return ex("C-01", "Se necesita exactamente un calzado")
        val tops = pieces.filter { it.role == Role.TOP }
        val hasFull = count(Role.FULL_BODY) > 0
        if (hasFull && (tops.isNotEmpty() || count(Role.BOTTOM) > 0)) return ex("C-02", "Una prenda completa no se combina con superior o inferior")
        if (!hasFull && (tops.isEmpty() || count(Role.BOTTOM) == 0)) return ex("C-00", "Falta una prenda superior o inferior")
        if (count(Role.FULL_BODY) > 1 || count(Role.BOTTOM) > 1 || count(Role.OUTERWEAR) > 1) return ex("C-03", "Hay más de una pieza por rol")
        if (tops.size > 2 || (tops.size == 2 && tops.count { it.has("layer_light") } < 1)) return ex("C-03", "Doble capa superior inválida")
        val accessories = pieces.filter { it.role == Role.ACCESSORY }
        if (accessories.size > 5 || accessories.groupBy { it.accessory }.any { it.value.size > 1 }) return ex("C-04", "Más de un accesorio por categoría")
        if (pieces.count { it.isPatterned } > 2) return ex("C-09", "Más de dos estampados")
        req.anchorId?.let { id -> if (pieces.none { it.id == id }) return ex("C-05", "Falta la prenda ancla") }

        val eff = Formality.effective(pieces)
        if (eff < band.first - 1 || eff > band.last + 1) return ex("OCC-FORMALITY", "La formalidad del outfit no encaja con ${req.occasion.labelEs}")
        pieces.firstOrNull { it.role == Role.FOOTWEAR }?.formality?.let { f ->
            if (abs(f - eff) >= 2.0) return ex("C-SHOE", "El calzado difiere demasiado en formalidad del resto")
        }
        if (req.occasion == Occasion.SPORT) return null
        if (pieces.any { it.role == Role.FOOTWEAR && it.has("open") } && (eff >= 4.0 || rain >= 0.5)) return ex("C-10", "Sandalias en ocasión formal o con lluvia")

        weatherBand?.let { wb ->
            val hasOuter = count(Role.OUTERWEAR) > 0
            if ((wb == WeatherBand.COLD || wb == WeatherBand.VERY_COLD) && !hasOuter) return ex("WX-NEEDS-OUTER", "Con este frío se necesita una capa exterior")
            if (wb == WeatherBand.VERY_COLD) {
                val outer = pieces.firstOrNull { it.role == Role.OUTERWEAR }
                val inner = tops.any { it.warmth >= 1 } || tops.size == 2
                if (outer == null || outer.warmth < 2 || !inner) return ex("WX-NEEDS-LAYER", "Con frío intenso se necesita abrigo pesado y capa intermedia")
            }
        }
        return null
    }

    // ---------------------------------------------------------------- puntuación

    /** `null` si incumple un filtro duro o queda por debajo de [minScore]. */
    fun evaluate(pieces: List<Piece>, minScore: Double = Quality.MIN_SCORE): Proposal? {
        if (hardViolation(pieces) != null) return null
        val eff = Formality.effective(pieces)
        val harmony = Harmony.evaluate(pieces, req)
        val style = StyleRules.score(pieces, styles, band, eff)
        val occasion = occasionScore(pieces, eff) ?: return null
        val materials = materialsScore(pieces)
        val proportions = if (req.useProportionRules) proportionsScore(pieces, eff) else null
        val weather = weatherScore(pieces)
        val preferences = preferencesScore(pieces, style.affinity)
        val variety = varietyScore(pieces)

        val raw = listOf(
            Criterion.COLOR to (harmony.score to harmony.notes),
            Criterion.OCCASION to (occasion.first to occasion.second),
            Criterion.STYLE to (style.score to style.notes),
            Criterion.MATERIALS to (materials.first to materials.second),
            Criterion.PROPORTIONS to (proportions?.first to (proportions?.second ?: listOf("Reglas de proporción desactivadas o sin datos"))),
            Criterion.WEATHER to (weather?.first to (weather?.second ?: listOf("Sin datos de clima"))),
            Criterion.PREFERENCES to (preferences.first to preferences.second),
            Criterion.VARIETY to (variety.first to variety.second),
        )
        val evaluableWeight = raw.filter { it.second.first != null }.sumOf { it.first.weight }
        val breakdown = raw.map { (c, v) ->
            CriterionScore(c, v.first, if (v.first == null) 0.0 else c.weight / evaluableWeight, v.second)
        }
        val base = breakdown.sumOf { (it.score ?: 0.0) * it.effectiveWeight }
        val mood = MoodRules.modulation(pieces, req.mood, req.desiredImage, eff, harmony)
        val total = (base + mood).coerceIn(0.0, 1.0)
        if (total < minScore) return null
        return Proposal(
            pieces = pieces, total = total, quality = Quality.of(total), breakdown = breakdown, moodModulation = mood,
            scheme = harmony.scheme, effectiveFormality = eff, warnings = warnings(pieces), explanation = "",
        )
    }

    /** Puntuación parcial barata para la búsqueda con poda (color + ocasión). */
    fun partial(pieces: List<Piece>): Double {
        val eff = Formality.effective(pieces)
        val occ = occasionScore(pieces, eff)?.first ?: return -1.0
        return 0.5 * Harmony.evaluate(pieces, req).score + 0.5 * occ
    }

    private fun occasionScore(pieces: List<Piece>, eff: Double): Pair<Double, List<String>>? {
        val notes = mutableListOf<String>()
        val dist = when { eff < band.first -> band.first - eff; eff > band.last -> eff - band.last; else -> 0.0 }
        if (dist > 1.0) return null
        var score = 1.0 - 0.35 * dist
        if (dist > 0) notes += "Formalidad ${eff.toInt()} fuera de la banda ideal (−${"%.2f".format(0.35 * dist)})"
        var softMisses = 0
        when (req.occasion) {
            Occasion.INTERVIEW -> {
                if (pieces.any { it.has("graphic") || it.pattern == Pattern.GRAPHIC }) softMisses++
                if (pieces.any { it.role == Role.FOOTWEAR && !it.has("closed") }) softMisses++
            }
            Occasion.FORMAL_EVENT -> {
                if (pieces.any { it.has("denim") } && styles.none { it == StyleCode.CREATIVE || it == StyleCode.STREETWEAR }) softMisses++
            }
            else -> Unit
        }
        repeat(softMisses) { score *= 0.6 }
        if (softMisses > 0) notes += "Incumple $softMisses recomendación(es) de la ocasión (×0.6)"
        return score to notes
    }

    private fun materialsScore(pieces: List<Piece>): Pair<Double, List<String>> {
        var s = 0.6
        val notes = mutableListOf<String>()
        val patterned = pieces.filter { it.isPatterned }
        if (patterned.size == 2) {
            if (patterned[0].pattern == patterned[1].pattern) { s -= 0.25; notes += "Dos estampados iguales (−0.25)" }
            else { s -= 0.10; notes += "Dos estampados distintos (−0.10)" }
        }
        val textures = pieces.mapNotNull { it.texture }.toSet()
        val contrasts = if (textures.size >= 2 && Texture.SMOOTH in textures) textures.size - 1 else 0
        if (contrasts in 1..2) { s += 0.05 * contrasts; notes += "Texturas que contrastan (+${0.05 * contrasts})" }
        if (textures.size > 3) { s -= 0.10; notes += "Demasiadas texturas (−0.10)" }
        val materials = pieces.mapNotNull { it.material }
        if (Material.LINEN in materials && (Material.WOOL in materials || pieces.any { it.has("heavy") })) { s -= 0.10; notes += "Lino con lana pesada (−0.10)" }
        if (pieces.count { it.texture == Texture.SHINY } >= 2 && req.occasion != Occasion.PARTY && req.occasion != Occasion.FORMAL_EVENT) { s -= 0.10; notes += "Dos piezas brillantes (−0.10)" }
        if (materials.isEmpty() && textures.isEmpty() && patterned.isEmpty()) notes += "Sin datos de material: neutral"
        return s.coerceIn(0.0, 1.0) to notes
    }

    private fun proportionsScore(pieces: List<Piece>, eff: Double): Pair<Double, List<String>>? {
        val top = pieces.firstOrNull { it.role == Role.TOP } ?: pieces.firstOrNull { it.role == Role.FULL_BODY }
        val bottom = pieces.firstOrNull { it.role == Role.BOTTOM }
        val outer = pieces.firstOrNull { it.role == Role.OUTERWEAR }
        if (listOfNotNull(top?.volume, bottom?.volume, outer?.volume).isEmpty()) return null
        var s = 0.6
        val notes = mutableListOf<String>()
        val tv = top?.volume
        val bv = bottom?.volume
        if (tv != null && bv != null) {
            when {
                (tv == Volume.WIDE && bv == Volume.SLIM) || (tv == Volume.SLIM && bv == Volume.WIDE) -> { s += 0.10; notes += "Equilibrio de volumen (+0.10)" }
                tv == Volume.REGULAR && bv == Volume.REGULAR -> { s += 0.05; notes += "Volumen regular (+0.05)" }
                tv == Volume.WIDE && bv == Volume.WIDE ->
                    if (styles.any { it == StyleCode.STREETWEAR || it == StyleCode.CREATIVE || it == StyleCode.BOHEMIAN }) notes += "Volumen amplio, propio del estilo (0)"
                    else { s -= 0.15; notes += "Superior e inferior amplios (−0.15)" }
            }
        }
        if (outer?.volume == Volume.WIDE && tv == Volume.WIDE && bv == Volume.SLIM) { s += 0.05; notes += "Capa amplia sobre superior amplio e inferior ajustado (+0.05)" }
        if (outer != null && top != null && outer.length == "CORTA" && top.length == "LARGA" && !outer.has("layer_light")) { s -= 0.05; notes += "Capa más corta que el superior (−0.05)" }
        if (outer != null && (top?.length == "LARGA" || bottom?.length == "LARGA") && outer.length == "LARGA" && outer.volume == Volume.WIDE) { s -= 0.10; notes += "Prenda larga con capa larga y amplia (−0.10)" }
        if (top?.length == "LARGA" && bottom?.has("shorts") == true && eff >= 3.0) { s -= 0.10; notes += "Superior largo sobre shorts en formal (−0.10)" }
        return s.coerceIn(0.0, 1.0) to notes
    }

    private fun weatherScore(pieces: List<Piece>): Pair<Double, List<String>>? {
        val wx = req.weather ?: return null
        val ref = wx.referenceC ?: return null
        val band = WeatherBand.of(ref)
        val notes = mutableListOf<String>()
        var s = 1.0
        val warmth = pieces.filter { it.isMain }.sumOf { it.warmth }
        val target = when (band) {
            WeatherBand.VERY_HOT -> 0..1; WeatherBand.HOT -> 0..2; WeatherBand.MILD -> 1..3
            WeatherBand.COOL -> 2..4; WeatherBand.COLD -> 4..6; WeatherBand.VERY_COLD -> 6..9
        }
        val gap = when { warmth < target.first -> target.first - warmth; warmth > target.last -> warmth - target.last; else -> 0 }
        val tolerance = if (wx.ageHours > 6.0) 1 else 0
        val effectiveGap = (gap - tolerance).coerceAtLeast(0)
        if (effectiveGap > 0) { val pen = (0.15 * effectiveGap).coerceAtMost(0.75); s -= pen; notes += "Abrigo ${if (warmth < target.first) "insuficiente" else "excesivo"} para ${ref.toInt()} °C (−${"%.2f".format(pen)})" }
        if (band == WeatherBand.HOT && pieces.any { it.isMain && (it.material == Material.WOOL || it.material == Material.KNIT) }) { s -= 0.10; notes += "Lana o punto con calor (−0.10)" }
        val rainFactor = when { rain >= 0.5 -> 1.0; rain >= 0.3 -> 0.5; else -> 0.0 }
        if (rainFactor > 0) {
            val shoe = pieces.firstOrNull { it.role == Role.FOOTWEAR }
            if (shoe != null && (shoe.colorClass == ColorClass.WARM_NEUTRAL || shoe.texture == Texture.ROUGH) && !shoe.has("rain_ok")) { s -= 0.20 * rainFactor; notes += "Calzado delicado con lluvia" }
            if (pieces.any { it.has("rain_ok") }) { s += 0.05; notes += "Prenda apta para lluvia (+0.05)" }
        }
        if (wx.windKmh >= 30.0) {
            if (pieces.any { it.has("wind_sensitive") }) { s -= 0.10; notes += "Prenda sensible al viento (−0.10)" }
            if (ref < 20.0 && pieces.none { it.role == Role.OUTERWEAR }) { s -= 0.05; notes += "Con viento conviene una capa exterior (−0.05)" }
        }
        val l = pieces.filter { it.isMain }.mapNotNull { it.lab?.l }
        if (ref >= 27.0 && l.isNotEmpty() && l.average() > 70.0) { s += 0.05; notes += "Colores claros con calor (+0.05)" }
        val range = (wx.maxC ?: ref) - (wx.minC ?: ref)
        if (range >= 10.0 && pieces.any { it.role == Role.OUTERWEAR || it.has("layer_light") }) { s += 0.10; notes += "Capa removible para el cambio de temperatura (+0.10)" }
        return s.coerceIn(0.0, 1.0) to notes
    }

    private fun preferencesScore(pieces: List<Piece>, styleAffinity: Double): Pair<Double, List<String>> {
        val conservative = req.experimentation == Experimentation.CONSERVATIVE
        val notes = mutableListOf<String>()
        var s = 0.5
        val favs = pieces.count { it.isFavorite }.coerceAtMost(3)
        val favPieceBonus = 0.04 * favs * (if (conservative) 1.5 else 1.0)
        if (favs > 0) notes += "Prendas favoritas: $favs"
        val colorMatches = pieces.count { it.rgb != null && NamedColors.nearestName(it.rgb) in favoriteNames }.coerceAtMost(3)
        val favColorBonus = 0.04 * colorMatches * (if (conservative) 1.3 else 1.0)
        if (colorMatches > 0) notes += "Colores favoritos: $colorMatches"
        s += favPieceBonus + favColorBonus + 0.10 * styleAffinity * (if (conservative) 1.3 else 1.0)
        // La señal aprendida solo ajusta (±0.15 de este criterio); nunca excluye (Reglas §9.1).
        s += 0.15 * (req.learnedSignal + req.signals.forPieces(pieces)).coerceIn(-1.0, 1.0)
        if (req.trends.isNotEmpty()) {
            val a = TrendMatcher.outfit(pieces, req.trends)
            if (a.trend != null && a.matchedPieces > 0) {
                s += 0.15 * a.score
                notes += "Tendencia «${a.trend.nameEs}»: ${a.matchedPieces} ${if (a.matchedPieces == 1) "prenda" else "prendas"} (+${"%.3f".format(0.15 * a.score)})"
            }
        }
        return s.coerceIn(0.0, 1.0) to notes
    }

    private fun varietyScore(pieces: List<Piece>): Pair<Double, List<String>> {
        var s = 1.0
        val notes = mutableListOf<String>()
        val ids = pieces.map { it.id }.toSet()
        usage.filter { it.daysAgo < 14 }.forEach { u ->
            val shared = ids.intersect(u.pieceIds).size.toDouble() / maxOf(ids.size, 1)
            if (shared >= 0.7) { s -= 0.5 * (1.0 - u.daysAgo / 14.0); notes += "Outfit muy parecido a uno usado hace ${u.daysAgo} días" }
        }
        var repeatPenalty = 0.0
        pieces.filter { it.role in setOf(Role.TOP, Role.BOTTOM, Role.FULL_BODY, Role.OUTERWEAR, Role.FOOTWEAR) }.forEach { p ->
            val last = usage.filter { p.id in it.pieceIds }.minOfOrNull { it.daysAgo } ?: return@forEach
            if (last < 3) repeatPenalty += 0.25 * (1.0 - last / 3.0) * (if (p.isFavorite) 0.5 else 1.0)
        }
        if (repeatPenalty > 0) { s -= repeatPenalty.coerceAtMost(0.5); notes += "Piezas usadas hace poco" }
        val forgotten = pieces.any { p ->
            val last = usage.filter { p.id in it.pieceIds }.minOfOrNull { it.daysAgo }
            val lastWorn = p.lastWornAt?.let { ((req.nowMillis - it) / 86_400_000L).toInt() }
            val daysSince = last ?: lastWorn
            val oldEnough = req.nowMillis == 0L || (req.nowMillis - p.createdAt) / 86_400_000L >= 30
            p.isMain && oldEnough && (daysSince == null || daysSince >= 30)
        }
        if (forgotten) { s += 0.10; notes += "Incluye una prenda que no usas hace tiempo (+0.10)" }
        return s.coerceIn(0.0, 1.0) to notes
    }

    private fun warnings(pieces: List<Piece>): List<String> = buildList {
        if (rain >= 0.5) add("Hay probabilidad alta de lluvia: lleva paraguas.")
        else if (rain >= 0.3) add("Puede llover: considera llevar paraguas.")
        val wx = req.weather
        if (wx != null && (wx.maxC ?: 0.0) - (wx.minC ?: 0.0) >= 10.0) add("La temperatura cambia durante el día: lleva una capa removible.")
        if (wx != null && wx.ageHours > 6.0) add("El clima tiene más de 6 horas; confírmalo antes de salir.")
        if (req.occasion == Occasion.WEDDING && pieces.filter { it.isMain }.all { it.colorClass == ColorClass.WHITE }) add("Convención: evita vestir todo de blanco en una boda.")
        if (pieces.any { it.formalityInferred }) add("Algunas formalidades se infirieron del tipo de prenda.")
    }

    internal fun styleSet(): Set<StyleCode> = styles

    internal fun distinctFromShown(pieces: List<Piece>) = req.alreadyShown.none { it == pieces.map { p -> p.id }.toSet() }

    internal companion object {
        fun avoidsColor(rgb: Int, avoided: Set<Int>) = avoided.any { ColorLab.deltaE76(ColorLab.rgbToLab(rgb), ColorLab.rgbToLab(it)) < 8.0 }
        fun ceilDiv(a: Int, b: Int) = ceil(a.toDouble() / b).toInt()
    }
}
