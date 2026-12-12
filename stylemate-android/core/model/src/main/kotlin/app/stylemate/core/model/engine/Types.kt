package app.stylemate.core.model.engine

import app.stylemate.core.model.StyleCode

/** Versión de las reglas; se guarda con cada outfit (Reglas de estilismo §15). */
const val RULES_VERSION = "1.0.0"

enum class Role { TOP, BOTTOM, FULL_BODY, OUTERWEAR, FOOTWEAR, ACCESSORY }

/** Banda de formalidad aceptable por ocasión (Reglas §5.2). */
enum class Occasion(val labelEs: String, val min: Int, val max: Int) {
    WORK("Trabajo", 3, 4), OFFICE("Oficina", 3, 4), MEETING("Reunión", 3, 4), INTERVIEW("Entrevista", 4, 4),
    DATE("Cita", 3, 4), CASUAL_OUTING("Salida casual", 1, 3), DINNER("Cena", 3, 4), PARTY("Fiesta", 2, 4),
    WEDDING("Boda", 4, 5), FORMAL_EVENT("Evento formal", 4, 5), TRAVEL("Viaje", 1, 3), SPORT("Deporte", 1, 1),
    OUTDOOR("Aire libre", 1, 2), EVERYDAY("Día a día", 1, 3), CUSTOM("Personalizada", 1, 5),
}

enum class Mood(val labelEs: String) {
    CONFIDENT("Seguro"), RELAXED("Relajado"), ELEGANT("Elegante"), ENERGETIC("Energético"), CREATIVE("Creativo"),
    BOLD("Atrevido"), PROFESSIONAL("Profesional"), ROMANTIC("Romántico"), MINIMALIST("Minimalista"),
}

enum class Experimentation { CONSERVATIVE, BALANCED, BOLD }

/** Pronóstico de una hora del día (hora local del lugar, 0–23). `rain` es probabilidad 0–1. */
data class HourPoint(val hour: Int, val feelsC: Double, val rain: Double, val windKmh: Double)

/** Clima de entrada. Si `feelsLikeC` y `tempC` faltan, el criterio de clima se omite (Reglas §7.1). */
data class Weather(
    val feelsLikeC: Double? = null,
    val tempC: Double? = null,
    val minC: Double? = null,
    val maxC: Double? = null,
    val rainProbability: Double = 0.0,
    val windKmh: Double = 0.0,
    /** Antigüedad de la lectura; más de 6 h relaja la tolerancia (§7.4). */
    val ageHours: Double = 0.0,
    /** Pronóstico por hora del día de hoy; vacío si el servicio no lo trajo. */
    val hourly: List<HourPoint> = emptyList(),
) {
    val referenceC: Double? get() = feelsLikeC ?: tempC
}

enum class WeatherBand { VERY_HOT, HOT, MILD, COOL, COLD, VERY_COLD;
    companion object {
        fun of(c: Double) = when {
            c >= 30 -> VERY_HOT; c >= 24 -> HOT; c >= 17 -> MILD; c >= 10 -> COOL; c >= 3 -> COLD; else -> VERY_COLD
        }
    }
}

data class StyleProfile(
    val styles: Set<StyleCode> = emptySet(),
    val favoriteColors: Set<Int> = emptySet(),
    val avoidedColors: Set<Int> = emptySet(),
    /** Perfil de vestimenta elegido por la persona. Con prendas tradicionalmente masculinas se dejan fuera las de código femenino. */
    val clothing: app.stylemate.core.model.ClothingProfile = app.stylemate.core.model.ClothingProfile.NO_PREFERENCE,
)

/** Un uso pasado: qué piezas se usaron y hace cuántos días (Reglas §9.2). */
data class UsageEntry(val daysAgo: Int, val pieceIds: Set<String>)

data class StyleRequest(
    val occasion: Occasion,
    /** Si el usuario mueve el control de formalidad, la banda se centra en este valor ±1 (§5.2). */
    val requestedFormality: Int? = null,
    val mood: Mood? = null,
    val desiredImage: Mood? = null,
    val weather: Weather? = null,
    val experimentation: Experimentation = Experimentation.BALANCED,
    val anchorId: String? = null,
    val seed: Long = 0,
    val count: Int = 5,
    val useProportionRules: Boolean = true,
    /** Conjuntos de piezas ya mostrados; "Regenerar" no los repite. */
    val alreadyShown: List<Set<String>> = emptyList(),
    val nowMillis: Long = 0,
    /** Señal aprendida en [-1, 1]; contribuye como máximo ±0.015 al total (§9.1). */
    val learnedSignal: Double = 0.0,
    /** Señales aprendidas por dimensión (colores, calzado, accesorios, pares); se evalúan por candidato (§9.1). */
    val signals: PreferenceSignals = PreferenceSignals.EMPTY,
    /** Tendencias vigentes que la persona eligió; vacío = no influyen. Suman como máximo +0.15 al criterio Preferencias. */
    val trends: List<Trend> = emptyList(),
) {
    val band: IntRange
        get() = requestedFormality?.let { (it - 1).coerceAtLeast(1)..(it + 1).coerceAtMost(5) } ?: occasion.min..occasion.max
}

enum class Criterion(val weight: Double, val labelEs: String) {
    COLOR(0.20, "Color"), OCCASION(0.20, "Ocasión"), STYLE(0.15, "Estilo"), MATERIALS(0.10, "Materiales y texturas"),
    PROPORTIONS(0.10, "Proporciones"), WEATHER(0.10, "Clima"), PREFERENCES(0.10, "Preferencias"), VARIETY(0.05, "Variedad"),
}

data class CriterionScore(
    val criterion: Criterion,
    /** `null` = no evaluable (sin datos); su peso se reparte entre los demás. */
    val score: Double?,
    val effectiveWeight: Double,
    val notes: List<String> = emptyList(),
)

enum class Quality(val labelEs: String) {
    VERY_GOOD("Muy buena"), GOOD("Buena"), ACCEPTABLE("Aceptable"),
    /** Solo se muestra con "Mostrar no recomendadas" al sustituir una pieza (Reglas §12.4). */
    LOW("Poco recomendada");
    companion object {
        const val MIN_SCORE = 0.50
        fun of(total: Double): Quality = when {
            total >= 0.80 -> VERY_GOOD; total >= 0.65 -> GOOD; total >= MIN_SCORE -> ACCEPTABLE; else -> LOW
        }
    }
}

enum class ColorScheme(val labelEs: String, val base: Double) {
    NEUTRALS("neutros", 0.85), NEUTRALS_ACCENT("neutros con un acento", 0.95), TONAL("tonal", 0.90),
    ANALOGOUS("análogo", 0.88), COMPLEMENTARY("complementario", 0.85), SPLIT("complementario dividido", 0.80),
    TRIADIC("triádico", 0.70), NONE("sin esquema reconocible", 0.35),
}

data class Proposal(
    val pieces: List<Piece>,
    val total: Double,
    val quality: Quality,
    val breakdown: List<CriterionScore>,
    val moodModulation: Double,
    val scheme: ColorScheme,
    val effectiveFormality: Double,
    val warnings: List<String>,
    val explanation: String,
    val rulesVersion: String = RULES_VERSION,
) {
    val pieceIds: Set<String> get() = pieces.map { it.id }.toSet()
}

/** Motivo con código de una exclusión o de un resultado vacío (Reglas §1: verificabilidad). */
data class Exclusion(val code: String, val pieceId: String?, val message: String)

data class GenerationResult(
    val proposals: List<Proposal>,
    val exclusions: List<Exclusion>,
    /** Explica por qué hay menos de 3 propuestas o ninguna (PRD §7.8). */
    val limitations: List<String>,
)
