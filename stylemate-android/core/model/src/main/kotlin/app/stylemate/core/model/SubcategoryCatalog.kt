package app.stylemate.core.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class Subcategory(
    val code: String,
    @SerialName("name_es") val nameEs: String,
    val kind: String,
    val category: String,
    @SerialName("default_formality") val defaultFormality: Int,
    val warmth: Int,
    val volume: String? = null,
    val length: String? = null,
    val tags: List<String> = emptyList(),
)

@Serializable
private data class CatalogFile(
    val catalog: String,
    @SerialName("catalog_version") val catalogVersion: String,
    val items: List<Subcategory>,
)

/** Catálogo estático de subcategorías (docs/stylemate-ai/catalogos). Solo aporta valores por defecto. */
class SubcategoryCatalog(val version: String, val items: List<Subcategory>) {
    private val byCode = items.associateBy { it.code }

    operator fun get(code: String?): Subcategory? = code?.let(byCode::get)

    fun forCategory(category: GarmentCategory): List<Subcategory> =
        items.filter { it.kind == "GARMENT" && it.category == category.name }

    fun forAccessory(category: AccessoryCategory): List<Subcategory> =
        items.filter { it.kind == "ACCESSORY" && it.category == category.name }

    /** Formalidad inferida de la subcategoría; se marca como inferida en la UI cuando la prenda no tiene dato propio. */
    fun inferredFormality(subcategoryCode: String?): Int? = get(subcategoryCode)?.defaultFormality

    companion object {
        private val json = Json { ignoreUnknownKeys = true }

        fun parse(text: String): SubcategoryCatalog {
            val file = json.decodeFromString<CatalogFile>(text)
            require(file.catalog == "subcategories") { "Catálogo inesperado: ${file.catalog}" }
            require(file.items.map { it.code }.toSet().size == file.items.size) { "Códigos de subcategoría repetidos" }
            return SubcategoryCatalog(file.catalogVersion, file.items)
        }

        fun fromResources(): SubcategoryCatalog {
            val stream = SubcategoryCatalog::class.java.getResourceAsStream("/catalogs/subcategorias.json")
                ?: error("Falta el recurso catalogs/subcategorias.json")
            return parse(stream.bufferedReader(Charsets.UTF_8).use { it.readText() })
        }
    }
}
