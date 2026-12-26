package app.stylemate.core.model

/**
 * Accesorio del armario (reloj, cinturón, bolsa…). Más simple que una prenda: sin procedencia por atributo
 * hasta que la IA proponga datos (Fase 4); todo lo que se guarda aquí lo indicó el usuario.
 */
data class Accessory(
    val id: String,
    val category: AccessoryCategory,
    val name: String? = null,
    val primaryColor: Int? = null,
    /**
     * Procedencia del color (I-03). Sin fila guardada: un color existente es del usuario (así se capturaba antes
     * de C1) y sin color es UNKNOWN. AI = sugerido por el análisis local de la foto, aún sin confirmar.
     */
    val colorSource: Source = if (primaryColor != null) Source.USER else Source.UNKNOWN,
    val colorConfidence: Float? = null,
    val formality: Int? = null,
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
    val thumbnail: ItemPhoto?
        get() = photos.firstOrNull { it.kind == PhotoKind.THUMBNAIL && it.isPrimary }
            ?: photos.firstOrNull { it.kind == PhotoKind.THUMBNAIL }
    val catalogPhoto: ItemPhoto? get() = photos.firstOrNull { it.kind == PhotoKind.CATALOG }
    val displayName: String get() = name?.takeIf { it.isNotBlank() } ?: category.labelEs
}

/** Formulario editable de un accesorio. Solo la categoría es obligatoria. */
data class AccessoryForm(
    val category: AccessoryCategory? = null,
    val name: String = "",
    val primaryColor: Int? = null,
    val formality: Int? = null,
    val notes: String = "",
    val availability: Availability = Availability.AVAILABLE,
    val isFavorite: Boolean = false,
) {
    val canSave: Boolean get() = category != null

    companion object {
        fun of(a: Accessory) = AccessoryForm(a.category, a.name.orEmpty(), a.primaryColor, a.formality, a.notes.orEmpty(), a.availability, a.isFavorite)
    }

    fun applyTo(base: Accessory?, id: String, now: Long): Accessory {
        val category = requireNotNull(category) { "La categoría es obligatoria" }
        val start = base ?: Accessory(id = id, category = category, createdAt = now, updatedAt = now)
        return start.copy(
            category = category, name = name.trim().ifEmpty { null }, primaryColor = primaryColor,
            // Cambiar o quitar el color es decisión de la persona (I-03); si no lo tocó, conserva su procedencia.
            colorSource = if (primaryColor == start.primaryColor) start.colorSource else if (primaryColor == null) Source.UNKNOWN else Source.USER,
            colorConfidence = if (primaryColor == start.primaryColor) start.colorConfidence else null,
            formality = formality,
            notes = notes.trim().ifEmpty { null }, availability = availability, isFavorite = isFavorite, updatedAt = now,
        )
    }
}
