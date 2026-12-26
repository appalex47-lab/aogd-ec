package app.stylemate.core.model.engine

/**
 * Lógica de la pantalla Inicio (PRD §13.2): qué outfit guardado se destaca y cuáles son los últimos.
 * Solo usa lo que el usuario ya guardó; no llama al motor ni a la red.
 */
object HomeOutfits {
    data class Candidate(
        val id: String,
        val isFavorite: Boolean,
        /** Puntuación del motor al guardarlo (0–1). */
        val total: Double,
        val createdAt: Long,
        val totalItems: Int,
        val availableItems: Int,
    ) {
        /** Un outfit se puede mostrar completo solo si todas sus piezas siguen en el armario. */
        val isComplete: Boolean get() = totalItems >= 2 && availableItems == totalItems
    }

    /**
     * Destacado: entre los outfits completos, primero los favoritos, luego la mejor puntuación y, a igualdad, el más reciente.
     * `null` si no hay ninguno completo (la pantalla muestra una invitación a crear uno).
     */
    fun featured(all: List<Candidate>): Candidate? =
        all.filter { it.isComplete }.maxWithOrNull(compareBy<Candidate>({ it.isFavorite }, { it.total }, { it.createdAt }))

    /** Los últimos guardados (más reciente primero), sin repetir el destacado. */
    fun recent(all: List<Candidate>, featuredId: String?, max: Int = 4): List<Candidate> =
        all.filter { it.id != featuredId }.sortedByDescending { it.createdAt }.take(max)

    fun greeting(hourOfDay: Int): String = when (hourOfDay) {
        in 5..11 -> "Buenos días"
        in 12..19 -> "Buenas tardes"
        else -> "Buenas noches"
    }
}
