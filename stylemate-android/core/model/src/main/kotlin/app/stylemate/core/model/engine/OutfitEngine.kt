package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.NamedColors

/**
 * Motor de outfits local y determinista (Reglas de estilismo §12). Mismas entradas + misma semilla ⇒ mismo resultado.
 * Nunca inventa prendas: solo combina las que recibe y revalida cada propuesta con los filtros duros.
 */
class OutfitEngine {

    fun generate(
        wardrobe: List<Piece>,
        profile: StyleProfile,
        request: StyleRequest,
        usage: List<UsageEntry> = emptyList(),
    ): GenerationResult {
        val ev = Evaluator(profile, request, usage)
        val exclusions = mutableListOf<Exclusion>()
        val eligible = wardrobe.filter { p -> ev.pieceExclusion(p).also { if (it != null) exclusions += it } == null }
        val limitations = mutableListOf<String>()

        val anchor = request.anchorId?.let { id -> eligible.firstOrNull { it.id == id } }
        if (request.anchorId != null && anchor == null) {
            val why = exclusions.firstOrNull { it.pieceId == request.anchorId }?.message ?: "no está en tu armario"
            return GenerationResult(emptyList(), exclusions, listOf("No pude usar la prenda elegida como base: $why"))
        }
        fun pool(role: Role): List<Piece> =
            if (anchor != null && anchor.role == role && role != Role.ACCESSORY) listOf(anchor) else eligible.filter { it.role == role }
        val tops = pool(Role.TOP); val bottoms = pool(Role.BOTTOM); val fulls = pool(Role.FULL_BODY)
        val outers = pool(Role.OUTERWEAR); val shoes = pool(Role.FOOTWEAR)
        val accessories = eligible.filter { it.role == Role.ACCESSORY }

        if (shoes.isEmpty()) {
            val msg = if (wardrobe.none { it.role == Role.FOOTWEAR }) "No tienes calzado registrado." else "No tienes calzado disponible para esta ocasión y clima."
            exclusions += Exclusion("C-01", null, msg)
            return GenerationResult(emptyList(), exclusions, listOf(msg, emptyExplanation(exclusions, request)).filter { it.isNotBlank() })
        }
        if (fulls.isEmpty() && (tops.isEmpty() || bottoms.isEmpty())) {
            val msg = "Faltan prendas disponibles para armar la base del outfit (superior e inferior, o una prenda completa)."
            exclusions += Exclusion("C-00", null, msg)
            return GenerationResult(emptyList(), exclusions, listOf(emptyExplanation(exclusions, request), msg).distinct())
        }

        // ② Candidatos con poda (beam search).
        val topKey = { c: List<Piece> -> c[0].id } to 4
        val secondKey = { c: List<Piece> -> c.getOrNull(1)?.id ?: c[0].id } to 4
        var bases: List<List<Piece>> = buildList {
            tops.forEach { t -> bottoms.forEach { b -> add(listOf(t, b)) } }
            fulls.forEach { add(listOf(it)) }
        }.diverseTop(BEAM, { ev.partial(it + shoes.first()) }, topKey, secondKey)
        val layers = tops.filter { it.has("layer_light") }
        if (layers.isNotEmpty()) {
            val withLayer = bases.filter { it.size == 2 }.take(20).flatMap { base -> layers.filter { l -> l.id != base[0].id }.map { l -> listOf(base[0], l, base[1]) } }
            bases = (bases + withLayer).diverseTop(BEAM, { ev.partial(it + shoes.first()) }, topKey, secondKey)
        }
        val withShoes = bases.flatMap { b -> shoes.map { b + it } }
            .diverseTop(BEAM, { ev.partial(it) }, { c: List<Piece> -> c[0].id } to 3, { c: List<Piece> -> c.last().id } to BEAM)

        val proposals = mutableListOf<Proposal>()
        withShoes.forEach { base ->
            val variants = listOf(base) + outers.map { base + it }
            variants.forEach { v -> ev.evaluate(v)?.let { proposals += it } }
        }
        if (proposals.isEmpty()) {
            val (reasons, summary) = diagnose(ev, withShoes, outers, exclusions, request)
            exclusions += reasons
            return GenerationResult(emptyList(), exclusions, summary)
        }

        // Accesorios: greedy sobre los mejores candidatos, solo del inventario disponible (AC-13).
        val ranked = proposals.sortedByDescending { it.total }
        val completed = ranked.take(ACCESSORY_POOL).map { addAccessories(it, accessories, anchor, ev, request) } + ranked.drop(ACCESSORY_POOL)
        val candidates = completed
            .filter { ev.distinctFromShown(it.pieces) }
            .distinctBy { it.pieceIds }

        val chosen = select(candidates, request)
        if (chosen.size < 3) {
            limitations += if (chosen.isEmpty()) "No encontré combinaciones nuevas distintas a las que ya viste."
            else "Con tu armario actual solo pude armar ${chosen.size} propuesta${if (chosen.size == 1) "" else "s"} válida${if (chosen.size == 1) "" else "s"}: hay poca variedad. Agregar más prendas amplía las opciones."
        }
        return GenerationResult(chosen.map { it.copy(explanation = explain(it, request)) }, exclusions, limitations)
    }

    /** Sustitución de una pieza manteniendo el resto (Reglas §12.4). */
    fun substitute(
        current: Proposal,
        replaceId: String,
        wardrobe: List<Piece>,
        profile: StyleProfile,
        request: StyleRequest,
        usage: List<UsageEntry> = emptyList(),
        showNotRecommended: Boolean = false,
    ): List<Proposal> {
        val old = current.pieces.firstOrNull { it.id == replaceId } ?: return emptyList()
        val ev = Evaluator(profile, request.copy(anchorId = request.anchorId?.takeIf { it != replaceId }), usage)
        val min = if (showNotRecommended) 0.0 else Quality.MIN_SCORE
        return wardrobe.asSequence()
            .filter { it.role == old.role && it.id != old.id && (old.role != Role.ACCESSORY || it.accessory == old.accessory) }
            .filter { ev.pieceExclusion(it) == null }
            .mapNotNull { cand -> ev.evaluate(current.pieces.map { if (it.id == old.id) cand else it }, min) }
            .sortedByDescending { it.total }
            .map { it.copy(explanation = explain(it, request)) }
            .toList()
    }

    // ------------------------------------------------------------------ internos

    /** Los mejores `n` candidatos por puntuación parcial, sin repetir una misma pieza más de su tope por clave (diversidad del beam). */
    private fun List<List<Piece>>.diverseTop(n: Int, score: (List<Piece>) -> Double, vararg keys: Pair<(List<Piece>) -> String, Int>): List<List<Piece>> {
        val counts = keys.map { HashMap<String, Int>() }
        val out = ArrayList<List<Piece>>()
        for ((candidate, _) in map { it to score(it) }.filter { it.second >= 0.0 }.sortedByDescending { it.second }) {
            if (out.size >= n) break
            val ks = keys.map { it.first(candidate) }
            if (ks.indices.any { (counts[it][ks[it]] ?: 0) >= keys[it].second }) continue
            ks.indices.forEach { counts[it].merge(ks[it], 1, Int::plus) }
            out += candidate
        }
        return out
    }

    private fun addAccessories(p: Proposal, pool: List<Piece>, anchor: Piece?, ev: Evaluator, req: StyleRequest): Proposal {
        if (pool.isEmpty()) return p
        var current = p
        val eff = p.effectiveFormality
        var limit = when { eff >= 4.0 -> 4; eff >= 3.0 -> 3; else -> 2 }
        if (ev.styleSet().contains(app.stylemate.core.model.StyleCode.MINIMALIST)) limit = minOf(limit, 2)
        if (anchor?.role == Role.ACCESSORY && current.pieces.none { it.id == anchor.id }) {
            ev.evaluate(current.pieces + anchor, 0.0)?.let { current = it }
        }
        val dress = current.pieces.any { it.has("dress") || it.has("skirt") }
        val band = ev.weatherBand
        val warm = band == WeatherBand.HOT || band == WeatherBand.VERY_HOT
        val cool = band == WeatherBand.COOL || band == WeatherBand.COLD || band == WeatherBand.VERY_COLD
        val order = listOf(AccessoryCategory.WATCH, AccessoryCategory.BELT, AccessoryCategory.BAG, AccessoryCategory.BACKPACK,
            AccessoryCategory.GLASSES, AccessoryCategory.JEWELRY, AccessoryCategory.SCARF, AccessoryCategory.CAP, AccessoryCategory.HAT)
        for (cat in order) {
            if (current.pieces.count { it.role == Role.ACCESSORY } >= limit) break
            if (current.pieces.any { it.accessory == cat }) continue
            if (cat == AccessoryCategory.BELT && dress) continue
            if (cat == AccessoryCategory.BACKPACK && (eff > 2.0 || current.pieces.any { it.accessory == AccessoryCategory.BAG })) continue
            if (cat == AccessoryCategory.BAG && current.pieces.any { it.accessory == AccessoryCategory.BACKPACK }) continue
            if (cat == AccessoryCategory.SCARF && !cool) continue
            if ((cat == AccessoryCategory.CAP || cat == AccessoryCategory.HAT) && !warm) continue
            val best = pool.filter { it.accessory == cat && (it.formality == null || kotlin.math.abs(it.formality!! - eff) <= 1.0) }
                .mapNotNull { a -> ev.evaluate(current.pieces + a, 0.0) }
                .maxByOrNull { it.total } ?: continue
            if (best.total >= current.total - 0.01) current = best
        }
        return current
    }

    /** Selección diversa 3–5 (Reglas §12.3). */
    private fun select(candidates: List<Proposal>, req: StyleRequest): List<Proposal> {
        if (candidates.isEmpty()) return emptyList()
        val keyed = candidates.map { it to it.total + jitter(req.seed, it.pieceIds) * JITTER }
            .sortedWith(compareByDescending<Pair<Proposal, Double>> { it.second }.thenBy { it.first.pieceIds.sorted().joinToString() })
        val chosen = mutableListOf<Proposal>()
        val remaining = keyed.toMutableList()
        fun mainId(p: Proposal) = (p.pieces.firstOrNull { it.role == Role.FULL_BODY } ?: p.pieces.firstOrNull { it.role == Role.TOP })?.id
        while (chosen.size < req.count && remaining.isNotEmpty()) {
            val pick = remaining
                .filter { (p, _) -> chosen.count { mainId(it) == mainId(p) } < 2 }
                .maxByOrNull { (p, score) -> score - LAMBDA * (chosen.maxOfOrNull { similarity(it, p) } ?: 0.0) }
                ?: break
            chosen += pick.first
            remaining.remove(pick)
        }
        if (chosen.size >= 2 && chosen.map { it.scheme }.toSet().size == 1) {
            remaining.firstOrNull { it.first.scheme != chosen[0].scheme && mainId(it.first).let { id -> chosen.dropLast(1).count { c -> mainId(c) == id } < 2 } }
                ?.let { chosen[chosen.lastIndex] = it.first }
        }
        return chosen
    }

    private fun similarity(a: Proposal, b: Proposal): Double {
        val x = a.pieceIds; val y = b.pieceIds
        val jaccard = x.intersect(y).size.toDouble() / x.union(y).size.coerceAtLeast(1)
        return jaccard + if (a.scheme == b.scheme) 0.25 else 0.0
    }

    private fun jitter(seed: Long, ids: Set<String>): Double {
        val h = (ids.sorted().joinToString("|").hashCode().toLong() * 31 + seed) * -7046029254386353131L
        return ((h ushr 11) % 10_000L) / 10_000.0
    }

    private fun diagnose(ev: Evaluator, bases: List<List<Piece>>, outers: List<Piece>, ex: List<Exclusion>, req: StyleRequest): Pair<List<Exclusion>, List<String>> {
        val found = mutableListOf<Exclusion>()
        (bases.take(30)).forEach { b -> (listOf(b) + outers.take(5).map { b + it }).forEach { v -> ev.hardViolation(v)?.let { found += it } } }
        val top = found.groupingBy { it.code }.eachCount().entries.sortedByDescending { it.value }.take(2)
        val lines = mutableListOf(emptyExplanation(ex, req))
        top.forEach { lines += it.key.let { code -> found.first { f -> f.code == code }.message } }
        if (found.isEmpty()) lines += "Las combinaciones posibles no alcanzan la calidad mínima para ${req.occasion.labelEs}."
        return found.distinctBy { it.code } to lines.filter { it.isNotBlank() }.distinct()
    }

    private fun emptyExplanation(ex: List<Exclusion>, req: StyleRequest): String {
        val byCode = ex.groupingBy { it.code }.eachCount()
        return when {
            (byCode["OCC-FORMALITY"] ?: 0) >= (byCode["AC-07"] ?: 0) && byCode.containsKey("OCC-FORMALITY") ->
                "Varias de tus prendas no alcanzan la formalidad que pide ${req.occasion.labelEs}."
            byCode.containsKey("WX-HEAT") || byCode.containsKey("WX-COLD") || byCode.containsKey("WX-RAIN") -> "El clima descarta varias de tus prendas."
            byCode.containsKey("AC-07") -> "Algunas prendas no están disponibles."
            else -> ""
        }
    }

    /** Explicación local por plantilla, solo con hechos del desglose (Reglas §13). */
    internal fun explain(p: Proposal, req: StyleRequest): String {
        val names = p.pieces.filter { it.isMain && it.role != Role.FOOTWEAR && it.rgb != null }
            .map { NamedColors.nearestName(it.rgb!!).lowercase() }.distinct().take(3)
        val colors = when (names.size) { 0 -> ""; 1 -> "Juega con ${names[0]}"; else -> "Combina ${names.dropLast(1).joinToString(", ")} con ${names.last()}" }
        val scheme = if (names.isNotEmpty()) " (${p.scheme.labelEs})." else ""
        val occasion = "Adecuado para ${req.occasion.labelEs.lowercase()}"
        val weather = req.weather?.referenceC?.let { t ->
            val layers = p.pieces.count { it.role == Role.OUTERWEAR }
            ", pensado para ${t.toInt()} °C${if (layers > 0) " con capa exterior" else ""}"
        }.orEmpty()
        return listOf(colors + scheme, "$occasion$weather.").filter { it.isNotBlank() }.joinToString(" ")
    }

    private companion object {
        const val BEAM = 60
        const val ACCESSORY_POOL = 40
        const val LAMBDA = 0.35
        const val JITTER = 0.01
    }
}
