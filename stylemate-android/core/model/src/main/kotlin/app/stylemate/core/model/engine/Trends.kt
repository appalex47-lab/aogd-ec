package app.stylemate.core.model.engine

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Fit
import app.stylemate.core.model.Material
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.StyleCode
import app.stylemate.core.model.Texture
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.Transient
import kotlinx.serialization.json.Json
import java.time.LocalDate

@Serializable data class TrendColor(val name: String, val rgb: String) { val value: Int get() = rgb.toInt(16) }
@Serializable data class TrendSource(val title: String, val url: String)

/**
 * Una tendencia es un conjunto de atributos que se favorecen (colores, estampados, materiales, cortes, subcategorías).
 * Es un dato, no una opinión del motor: viene del catálogo versionado, con fuente y estado de revisión.
 */
@Serializable
data class Trend(
    val id: String,
    @SerialName("name_es") val nameEs: String,
    @SerialName("summary_es") val summaryEs: String,
    /** SEASONAL (con vigencia) o EVERGREEN (sin fecha). */
    val kind: String,
    @SerialName("valid_from") val validFrom: String? = null,
    @SerialName("valid_to") val validTo: String? = null,
    val colors: List<TrendColor> = emptyList(),
    val patterns: List<String> = emptyList(),
    val materials: List<String> = emptyList(),
    val textures: List<String> = emptyList(),
    val fits: List<String> = emptyList(),
    val subcategories: List<String> = emptyList(),
    val styles: List<String> = emptyList(),
    val sources: List<TrendSource> = emptyList(),
    /** DRAFT = sin revisión de una estilista; REVIEWED = revisada. */
    val review: String = "DRAFT",
) {
    val isEvergreen: Boolean get() = kind == "EVERGREEN"
    val isReviewed: Boolean get() = review == "REVIEWED"
    fun isActive(today: LocalDate): Boolean {
        if (isEvergreen) return true
        val from = validFrom?.let(LocalDate::parse); val to = validTo?.let(LocalDate::parse)
        return (from == null || !today.isBefore(from)) && (to == null || !today.isAfter(to))
    }
    @Transient internal val patternSet by lazy { patterns.mapNotNull { runCatching { Pattern.valueOf(it) }.getOrNull() }.toSet() }
    @Transient internal val materialSet by lazy { materials.mapNotNull { runCatching { Material.valueOf(it) }.getOrNull() }.toSet() }
    @Transient internal val textureSet by lazy { textures.mapNotNull { runCatching { Texture.valueOf(it) }.getOrNull() }.toSet() }
    @Transient internal val fitSet by lazy { fits.mapNotNull { runCatching { Fit.valueOf(it) }.getOrNull() }.toSet() }
    @Transient internal val styleSet by lazy { styles.mapNotNull { runCatching { StyleCode.valueOf(it) }.getOrNull() }.toSet() }
    @Transient internal val labs by lazy { colors.map { ColorLab.rgbToLab(it.value) } }
}

@Serializable
private data class TrendFile(
    val catalog: String,
    @SerialName("catalog_version") val catalogVersion: String,
    val updated: String = "",
    val region: String = "",
    @SerialName("status_note") val statusNote: String = "",
    val items: List<Trend>,
)

class TrendCatalog(val version: String, val updated: String, val region: String, val statusNote: String, val items: List<Trend>) {
    private val byId = items.associateBy { it.id }
    operator fun get(id: String): Trend? = byId[id]
    fun active(today: LocalDate): List<Trend> = items.filter { it.isActive(today) }
    fun resolve(ids: Collection<String>, today: LocalDate): List<Trend> = ids.mapNotNull(byId::get).filter { it.isActive(today) }

    companion object {
        private val json = Json { ignoreUnknownKeys = true }
        fun parse(text: String): TrendCatalog {
            val f = json.decodeFromString<TrendFile>(text)
            require(f.catalog == "trends") { "Catálogo inesperado: ${f.catalog}" }
            require(f.items.map { it.id }.toSet().size == f.items.size) { "Ids de tendencia repetidos" }
            return TrendCatalog(f.catalogVersion, f.updated, f.region, f.statusNote, f.items)
        }
        const val MAX_REMOTE_BYTES = 200_000
        private val ID = Regex("[a-z0-9][a-z0-9-]{0,63}")
        private val HEX = Regex("[0-9A-Fa-f]{6}")

        /** Compara versiones "1.2.3"; lo que no sea numérico cuenta como 0. */
        fun compareVersions(a: String, b: String): Int {
            val x = a.split('.').map { it.toIntOrNull() ?: 0 }; val y = b.split('.').map { it.toIntOrNull() ?: 0 }
            for (i in 0 until maxOf(x.size, y.size)) { val c = (x.getOrElse(i) { 0 }).compareTo(y.getOrElse(i) { 0 }); if (c != 0) return c }
            return 0
        }

        class Invalid(message: String) : Exception(message)

        /**
         * Un catálogo bajado de internet es texto de terceros: se acepta solo si cumple todo. Un solo defecto lo rechaza entero;
         * nunca se acepta a medias. Los enlaces de fuente deben ser https.
         */
        fun parseRemote(text: String): TrendCatalog {
            if (text.toByteArray(Charsets.UTF_8).size > MAX_REMOTE_BYTES) throw Invalid("El archivo es demasiado grande.")
            val c = try { parse(text) } catch (e: Invalid) { throw e } catch (e: Exception) { throw Invalid("El archivo no tiene el formato esperado.") }
            if (c.items.isEmpty() || c.items.size > 200) throw Invalid("Cantidad de tendencias no válida.")
            if (!c.version.matches(Regex("\\d+(\\.\\d+){0,2}"))) throw Invalid("Versión no válida.")
            c.items.forEach { t ->
                fun bad(m: String): Nothing = throw Invalid("${t.id}: $m")
                if (!t.id.matches(ID)) bad("id no válido")
                if (t.nameEs.isBlank() || t.nameEs.length > 80 || t.summaryEs.length > 400) bad("texto no válido")
                if (t.kind != "SEASONAL" && t.kind != "EVERGREEN") bad("tipo no válido")
                if (t.kind == "SEASONAL") {
                    val f = runCatching { LocalDate.parse(t.validFrom!!) }.getOrNull() ?: bad("fecha de inicio no válida")
                    val e = runCatching { LocalDate.parse(t.validTo!!) }.getOrNull() ?: bad("fecha de fin no válida")
                    if (e.isBefore(f)) bad("vigencia invertida")
                }
                fun names(vals: List<String>, ok: (String) -> Boolean, what: String) { vals.forEach { if (!ok(it)) bad("$what desconocido: $it") } }
                names(t.patterns, { runCatching { Pattern.valueOf(it) }.isSuccess }, "estampado")
                names(t.materials, { runCatching { Material.valueOf(it) }.isSuccess }, "material")
                names(t.textures, { runCatching { Texture.valueOf(it) }.isSuccess }, "textura")
                names(t.fits, { runCatching { Fit.valueOf(it) }.isSuccess }, "corte")
                names(t.styles, { runCatching { StyleCode.valueOf(it) }.isSuccess }, "estilo")
                if (t.colors.size > 8 || t.colors.any { !it.rgb.matches(HEX) || it.name.length > 40 }) bad("colores no válidos")
                if (t.subcategories.size > 40 || t.subcategories.any { !it.matches(Regex("[A-Z0-9_]{1,40}")) }) bad("subcategorías no válidas")
                if (t.sources.size > 6 || t.sources.any { !it.url.startsWith("https://") || it.url.length > 300 || it.title.length > 120 }) bad("fuentes no válidas")
                if (t.review != "DRAFT" && t.review != "REVIEWED") bad("estado de revisión no válido")
            }
            return c
        }

        fun fromResources(): TrendCatalog {
            val s = TrendCatalog::class.java.getResourceAsStream("/catalogs/tendencias.json") ?: error("Falta catalogs/tendencias.json")
            return parse(s.bufferedReader(Charsets.UTF_8).use { it.readText() })
        }
    }
}

/** Qué tanto encaja una prenda con una tendencia, y qué tanto un outfit con las tendencias elegidas. Puro y explicable. */
object TrendMatcher {
    /** Promedio de las dimensiones que la tendencia define y la prenda tiene (color, estampado, material, textura, corte, subcategoría). 0..1. */
    fun pieceScore(p: Piece, t: Trend): Double {
        val dims = mutableListOf<Double>()
        if (t.labs.isNotEmpty() && p.lab != null) {
            val d = t.labs.minOf { ColorLab.deltaE76(p.lab, it) }
            dims += when { d <= 18.0 -> 1.0; d <= 30.0 -> 0.5; else -> 0.0 }
        }
        if (t.patternSet.isNotEmpty() && p.pattern != null) dims += if (p.pattern in t.patternSet) 1.0 else 0.0
        if (t.materialSet.isNotEmpty() && p.material != null) dims += if (p.material in t.materialSet) 1.0 else 0.0
        if (t.textureSet.isNotEmpty() && p.texture != null) dims += if (p.texture in t.textureSet) 1.0 else 0.0
        if (t.fitSet.isNotEmpty() && p.fit != null) dims += if (p.fit in t.fitSet) 1.0 else 0.0
        if (t.subcategories.isNotEmpty() && p.subcategory != null) dims += if (p.subcategory in t.subcategories) 1.0 else 0.0
        return if (dims.isEmpty()) 0.0 else dims.average()
    }

    class Affinity(val score: Double, val trend: Trend?, val matchedPieces: Int)

    /** Mejor tendencia elegida para este outfit. Tres prendas que encajan llenan la escala; menos, proporcional. */
    fun outfit(pieces: List<Piece>, trends: List<Trend>): Affinity {
        if (trends.isEmpty()) return Affinity(0.0, null, 0)
        var best = Affinity(0.0, null, 0)
        for (t in trends) {
            val scores = pieces.map { pieceScore(it, t) }
            val s = (scores.sum() / 3.0).coerceIn(0.0, 1.0)
            if (s > best.score) best = Affinity(s, t, scores.count { it >= 0.5 })
        }
        return best
    }
}
