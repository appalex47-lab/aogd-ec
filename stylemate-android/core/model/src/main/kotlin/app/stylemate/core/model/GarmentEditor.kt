package app.stylemate.core.model

/** Estado editable del formulario de prenda (UX/UI S-25/S-23). `null` = sin indicar / "No sé". */
data class GarmentForm(
    val category: GarmentCategory? = null,
    val subcategory: String? = null,
    val primaryColor: Int? = null,
    val pattern: Pattern? = null,
    val material: Material? = null,
    val texture: Texture? = null,
    val fit: Fit? = null,
    val formality: Int? = null,
    val seasons: Set<Season> = emptySet(),
    val name: String = "",
    val notes: String = "",
    val availability: Availability = Availability.AVAILABLE,
    val isFavorite: Boolean = false,
) {
    /** Solo la categoría es obligatoria (PRD §6.8, AC-05). */
    val canSave: Boolean get() = category != null
}

object GarmentEditor {
    fun formOf(garment: Garment) = GarmentForm(
        category = garment.category,
        subcategory = garment.subcategory.value,
        primaryColor = garment.primaryColor.value,
        pattern = garment.pattern.value,
        material = garment.material.value,
        texture = garment.texture.value,
        fit = garment.fit.value,
        formality = garment.formality.value,
        seasons = garment.seasons.value.orEmpty(),
        name = garment.name.orEmpty(),
        notes = garment.notes.orEmpty(),
        availability = garment.availability,
        isFavorite = garment.isFavorite,
    )

    /**
     * Aplica el formulario sobre la prenda base (o crea una nueva). Lo que el usuario toca pasa a USER
     * (I-03); lo que no cambia conserva su procedencia, incluida una sugerencia automática sin confirmar.
     */
    fun apply(base: Garment?, form: GarmentForm, id: String, now: Long): Garment {
        val category = requireNotNull(form.category) { "La categoría es obligatoria" }
        val start = base ?: Garment(id = id, category = category, createdAt = now, updatedAt = now)

        // Cambiar de categoría invalida una subcategoría que ya no corresponde.
        val subcategoryValue = if (category != start.category && form.subcategory == start.subcategory.value) null else form.subcategory

        val material = start.material.editedByUser(form.material, now)
        return start.copy(
            category = category,
            name = form.name.trim().ifEmpty { null },
            subcategory = start.subcategory.editedByUser(subcategoryValue, now),
            primaryColor = start.primaryColor.editedByUser(form.primaryColor, now),
            pattern = start.pattern.editedByUser(form.pattern, now),
            material = material,
            // Una composición solo es válida con material confirmado por el usuario (I-04).
            composition = start.composition.takeIf { material.source == Source.USER },
            texture = start.texture.editedByUser(form.texture, now),
            fit = start.fit.editedByUser(form.fit, now),
            formality = start.formality.editedByUser(form.formality, now),
            seasons = start.seasons.editedByUser(form.seasons.takeIf { it.isNotEmpty() }, now),
            availability = form.availability,
            isFavorite = form.isFavorite,
            notes = form.notes.trim().ifEmpty { null },
            updatedAt = now,
        )
    }
}
