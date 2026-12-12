package app.stylemate.core.model

/** Perfil mínimo de la Fase 1 (PRD §5). El perfil de vestimenta nunca restringe categorías de prendas. */
data class UserProfile(
    val id: String,
    val displayName: String? = null,
    val clothingProfile: ClothingProfile,
    val styles: Set<StyleCode>,
    val favoriteColors: Set<Int> = emptySet(),
    val avoidedColors: Set<Int> = emptySet(),
    val createdAt: Long,
    val updatedAt: Long,
) {
    init {
        // Un color no puede estar en ambas listas (Modelo de datos §4.1).
        require(favoriteColors.intersect(avoidedColors).isEmpty()) { "Color en favoritos y evitados a la vez" }
    }

    /** El onboarding exige al menos un estilo (Modelo de datos I-12). */
    val isComplete: Boolean get() = styles.isNotEmpty()
}
