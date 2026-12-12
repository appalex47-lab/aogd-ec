package app.stylemate.core.model

/**
 * Valor de un atributo con su procedencia (PRD §6.4, Modelo de datos I-02/I-03).
 *
 * - USER: lo escribió o aceptó el usuario. Exige valor y `confirmedAt`.
 * - AI: lo sugirió un reconocimiento automático. Exige valor y confianza en [0, 1]; aún sin confirmar.
 * - UNKNOWN: sin valor. Si `confirmedAt` no es nulo, el usuario dijo explícitamente "no sé" y
 *   ninguna sugerencia automática posterior puede sobrescribirlo.
 */
data class Attr<out T : Any>(
    val value: T?,
    val source: Source,
    val confidence: Float? = null,
    val confirmedAt: Long? = null,
) {
    init {
        when (source) {
            Source.USER -> {
                require(value != null) { "USER exige valor" }
                require(confirmedAt != null) { "USER exige confirmedAt" }
                require(confidence == null) { "USER no lleva confianza" }
            }
            Source.AI -> {
                require(value != null) { "AI exige valor" }
                require(confidence != null && confidence in 0f..1f) { "AI exige confianza en [0,1]" }
                require(confirmedAt == null) { "AI sin confirmar no lleva confirmedAt" }
            }
            Source.UNKNOWN -> {
                require(value == null) { "UNKNOWN no lleva valor" }
                require(confidence == null) { "UNKNOWN no lleva confianza" }
            }
        }
    }

    /** El usuario ya decidió sobre este campo; la IA no debe tocarlo. */
    val lockedByUser: Boolean get() = confirmedAt != null

    val isKnown: Boolean get() = value != null

    companion object {
        fun unknown(): Attr<Nothing> = Attr(null, Source.UNKNOWN)
        fun <T : Any> user(value: T, now: Long): Attr<T> = Attr(value, Source.USER, null, now)
        fun <T : Any> ai(value: T, confidence: Float): Attr<T> = Attr(value, Source.AI, confidence, null)
        /** El usuario eligió "No sé": desconocido, pero bloqueado (I-03). */
        fun userUnknown(now: Long): Attr<Nothing> = Attr(null, Source.UNKNOWN, null, now)
    }
}

/**
 * El usuario edita el campo (I-03: la corrección manual siempre manda).
 * Si el valor no cambia, se conserva la procedencia actual (p. ej. una sugerencia de IA que el usuario
 * no tocó sigue siendo AI hasta que la confirme).
 */
fun <T : Any> Attr<T>.editedByUser(newValue: T?, now: Long): Attr<T> = when {
    newValue == value && (newValue != null || source == Source.UNKNOWN) -> this
    newValue == null -> Attr.userUnknown(now)
    else -> Attr.user(newValue, now)
}

/** El usuario confirma (acepta) la sugerencia actual sin cambiarla. */
fun <T : Any> Attr<T>.confirmedByUser(now: Long): Attr<T> =
    if (source == Source.AI && value != null) Attr.user(value, now) else this

/** Aplica una sugerencia automática sin pisar nada que el usuario haya decidido (I-03). */
fun <T : Any> Attr<T>.withAiSuggestion(suggestion: T?, confidence: Float): Attr<T> = when {
    lockedByUser || source == Source.USER -> this
    suggestion == null -> this
    else -> Attr.ai(suggestion, confidence.coerceIn(0f, 1f))
}
