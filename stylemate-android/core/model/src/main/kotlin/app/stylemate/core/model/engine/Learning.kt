package app.stylemate.core.model.engine

import app.stylemate.core.model.NamedColors
import kotlin.math.exp
import kotlin.math.ln

/** Tipos de calificación de un outfit (Modelo de datos §3, `FeedbackType`). */
enum class FeedbackType(val value: Double, val labelEs: String) {
    LOVE(1.0, "Me encanta"), LIKE(0.5, "Me gusta"), WOULD_CHANGE(-0.3, "Cambiaría algo"), DISLIKE(-1.0, "No me gusta"),
    /** Usarlo es una señal positiva débil. */
    WORN(0.25, "Lo usé");
}

/** Motivo opcional de una calificación negativa; acota qué dimensiones se castigan. */
enum class FeedbackReason(val labelEs: String) {
    COLORS("Los colores"), PIECES("Las prendas"), FORMALITY("La formalidad"), OTHER("Otro motivo")
}

/** Una calificación con las piezas que seguían disponibles al calcular. */
data class FeedbackEntry(
    val daysAgo: Double,
    val type: FeedbackType,
    val reason: FeedbackReason?,
    val pieces: List<Piece>,
)

/**
 * Señal aprendida (Reglas §9.1, PRD §11.4). Agregados por dimensión con decaimiento temporal; nunca excluye
 * piezas ni crea reglas permanentes: solo mueve el criterio de preferencias hasta ±0.15 (±0.015 del total).
 */
class PreferenceSignals private constructor(private val scores: Map<String, Dim>) {
    private class Dim(val score: Double, val evidence: Double)

    val isEmpty: Boolean get() = scores.isEmpty()

    /** Promedio ponderado por evidencia de las dimensiones presentes; en [-1, 1]. */
    fun forPieces(pieces: List<Piece>): Double {
        if (scores.isEmpty()) return 0.0
        var num = 0.0; var den = 0.0
        keys(pieces).forEach { k -> scores[k]?.let { num += it.score * it.evidence; den += it.evidence } }
        return if (den == 0.0) 0.0 else (num / den).coerceIn(-1.0, 1.0)
    }

    companion object {
        val EMPTY = PreferenceSignals(emptyMap())
        const val HALF_LIFE_DAYS = 60.0
        /** Contracción hacia 0: con poca evidencia la señal es pequeña. */
        private const val PRIOR = 2.0

        private fun colorKey(p: Piece) = p.rgb?.let { "c:" + NamedColors.nearestName(it) }

        private fun keys(pieces: List<Piece>, reason: FeedbackReason? = null): List<String> {
            val colors = if (reason == FeedbackReason.PIECES) emptyList() else pieces.mapNotNull(::colorKey).distinct()
            if (reason == FeedbackReason.COLORS) return colors
            val ids = pieces.filter { it.role == Role.FOOTWEAR }.map { "s:" + it.id } +
                pieces.filter { it.role == Role.ACCESSORY }.map { "a:" + it.id }
            val main = pieces.filter { it.role == Role.TOP || it.role == Role.BOTTOM || it.role == Role.FULL_BODY }.map { it.id }.sorted()
            val pairs = if (main.size >= 2) listOf("p:" + main.joinToString("|")) else emptyList()
            return colors + ids + pairs
        }

        fun build(entries: List<FeedbackEntry>): PreferenceSignals {
            val sum = HashMap<String, Double>(); val weight = HashMap<String, Double>()
            for (e in entries) {
                if (e.reason == FeedbackReason.FORMALITY) continue // se cubre con la ocasión, no con gustos
                val decay = exp(-ln(2.0) * e.daysAgo.coerceAtLeast(0.0) / HALF_LIFE_DAYS)
                // Un positivo no se atribuye a un motivo; un negativo con motivo solo castiga lo señalado.
                val reason = if (e.type.value < 0) e.reason else null
                for (k in keys(e.pieces, reason)) {
                    sum.merge(k, e.type.value * decay, Double::plus)
                    weight.merge(k, decay, Double::plus)
                }
            }
            return PreferenceSignals(sum.mapValues { (k, s) -> Dim((s / (weight.getValue(k) + PRIOR)).coerceIn(-1.0, 1.0), weight.getValue(k)) })
        }
    }
}
