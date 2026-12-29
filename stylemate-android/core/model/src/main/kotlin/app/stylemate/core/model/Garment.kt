package app.stylemate.core.model

data class ItemPhoto(
    val id: String,
    val kind: PhotoKind,
    /** Ruta relativa a `files/photos/` (Modelo de datos §9). */
    val relativePath: String,
    val width: Int? = null,
    val height: Int? = null,
    val isPrimary: Boolean = false,
)

data class Garment(
    val id: String,
    val name: String? = null,
    /** Única obligatoria (UX/UI S-25). */
    val category: GarmentCategory,
    val subcategory: Attr<String> = Attr.unknown(),
    val primaryColor: Attr<Int> = Attr.unknown(),
    val secondaryColors: List<Int> = emptyList(),
    val pattern: Attr<Pattern> = Attr.unknown(),
    val material: Attr<Material> = Attr.unknown(),
    /** Porcentajes por fibra; solo con procedencia de usuario (I-04). */
    val composition: Map<Material, Int>? = null,
    val texture: Attr<Texture> = Attr.unknown(),
    val fit: Attr<Fit> = Attr.unknown(),
    val formality: Attr<Int> = Attr.unknown(),
    /** Vacío = cualquier temporada. */
    val seasons: Attr<Set<Season>> = Attr.unknown(),
    val availability: Availability = Availability.AVAILABLE,
    val isFavorite: Boolean = false,
    val notes: String? = null,
    val timesWorn: Int = 0,
    val lastWornAt: Long? = null,
    val photos: List<ItemPhoto> = emptyList(),
    val deletedAt: Long? = null,
    val createdAt: Long,
    val updatedAt: Long,
) {
    val primaryPhoto: ItemPhoto?
        get() = photos.firstOrNull { it.kind == PhotoKind.ORIGINAL && it.isPrimary }
            ?: photos.firstOrNull { it.kind == PhotoKind.ORIGINAL }

    /** Imagen procesada (recorte con transparencia) si el módulo fotográfico la generó. */
    val catalogPhoto: ItemPhoto? get() = photos.firstOrNull { it.kind == PhotoKind.CATALOG }

    val thumbnail: ItemPhoto?
        get() = photos.firstOrNull { it.kind == PhotoKind.THUMBNAIL && it.isPrimary }
            ?: photos.firstOrNull { it.kind == PhotoKind.THUMBNAIL }

    /** Hay campos útiles para el motor sin completar (UX/UI S-20, insignia ⚠). */
    val hasMissingData: Boolean
        get() = !primaryColor.isKnown || (!formality.isKnown && !subcategory.isKnown)
}

/** Reglas de validación del dominio (Modelo de datos §6.1). Devuelve códigos de error; vacío = válido. */
object GarmentValidator {
    const val FORMALITY_OUT_OF_RANGE = "formality_out_of_range"
    const val COMPOSITION_NOT_USER = "composition_requires_user_source"
    const val COMPOSITION_BAD_SUM = "composition_must_sum_100"
    const val SUBCATEGORY_WRONG_CATEGORY = "subcategory_not_in_category"

    fun validate(garment: Garment, catalog: SubcategoryCatalog? = null): List<String> = buildList {
        garment.formality.value?.let { if (it !in 1..5) add(FORMALITY_OUT_OF_RANGE) }

        garment.composition?.let { composition ->
            // I-04: una composición textil nunca proviene de IA ni de una estimación visual.
            if (garment.material.source != Source.USER) add(COMPOSITION_NOT_USER)
            if (composition.values.sum() != 100 || composition.values.any { it <= 0 }) add(COMPOSITION_BAD_SUM)
        }

        val code = garment.subcategory.value
        if (catalog != null && code != null) {
            val sub = catalog[code]
            if (sub == null || sub.kind != "GARMENT" || sub.category != garment.category.name) add(SUBCATEGORY_WRONG_CATEGORY)
        }
    }
}
