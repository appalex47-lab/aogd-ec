package app.stylemate.core.model.color

/** Esquema de armonía de un conjunto de colores. Las etiquetas están en español para la persona. */
enum class HarmonyType(val labelEs: String, val phraseEs: String) {
    MONOCHROMATIC("Monocromática", "monocromática"),
    ANALOGOUS("Análoga", "análoga"),
    COMPLEMENTARY("Complementaria", "complementaria"),
    SPLIT_COMPLEMENTARY("Complementaria dividida", "complementaria dividida"),
    TRIADIC("Triádica", "triádica"),
    TETRADIC("Tetrádica", "tetrádica"),
    NEUTRALS("Neutros", "de neutros"),
    NEUTRAL_ACCENT("Neutros con un color", "de neutros con un color"),
    /** Seis o más grupos de matiz distintos: no hay un esquema, y no por eso es un error. */
    MULTICOLOR("Multicolor", "multicolor"),
    /** Dos a cinco grupos de matiz que no forman ningún esquema clásico. */
    OPEN("Sin esquema clásico", "sin esquema clásico"),
}

/** Contraste de luminosidad entre los colores del conjunto. */
enum class ContrastLevel(val labelEs: String) { LOW("bajo"), MEDIUM("medio"), HIGH("alto") }

/**
 * Clase cromática de un color (A2). Se decide con el croma CIELAB y la luminosidad, no con la saturación HSV:
 * - NEUTRAL: croma < 5 (acromático: blanco, negro, gris neutro, plateado). Sin evidencia de matiz ni de temperatura.
 * - NEAR_NEUTRAL: poco croma pero con matiz medible (beige, marfil, gris cálido o azulado, marino, café oscuro).
 *   Se comporta como neutro en los esquemas, pero aporta temperatura.
 * - CHROMATIC: tiene identidad de color (camel, rosa o azul pastel, verde salvia, dorado…). Forma esquemas.
 */
enum class ChromaClass { NEUTRAL, NEAR_NEUTRAL, CHROMATIC }

/** Procedencia del color con el que se evalúa. Reutiliza `Attr`/`Source`; no es un segundo sistema de procedencia. */
enum class ColorOrigin(val labelEs: String) {
    /** El usuario lo escribió o confirmó (`Attr` con `Source.USER`). Manda sobre cualquier medición. */
    USER_CONFIRMED("confirmado por la persona"),
    /** Color secundario que la persona declaró a mano (`Garment.secondaryColors`), sin proporciones. */
    USER_DECLARED("declarado por la persona"),
    /** Sugerencia automática (`Source.AI`) aún sin confirmar. */
    AI_SUGGESTED("sugerido automáticamente"),
    /** Medición de C1 (`ColorDetection`). */
    MEASURED("medido en la foto"),
    UNKNOWN("sin procedencia indicada"),
}

/** Por qué un artículo o un color no participó en la evaluación. */
enum class ExclusionReason(val labelEs: String) {
    NO_COLOR("sin color"),
    LOW_CONFIDENCE("confianza muy baja"),
    INVALID_SHARE("proporción inválida"),
    INVALID_CONFIDENCE("confianza inválida"),
    DUPLICATE_ID("identificador repetido"),
    /** El color pesa menos del 4 % del conjunto: no define ni cambia la armonía. No es un dato faltante. */
    BELOW_MIN_WEIGHT("pesa menos del 4 % del conjunto"),
}

/** Qué parte del conjunto es el color. Determina su peso visual; los accesorios pesan poco y suman con tope. */
enum class HarmonyRole(val labelEs: String, val weight: Double, val isAccessory: Boolean = false) {
    TOP("parte superior", 1.0),
    BOTTOM("parte inferior", 1.0),
    FULL_BODY("prenda completa", 1.6),
    OUTERWEAR("capa exterior", 0.8),
    FOOTWEAR("calzado", 0.5),
    BAG("bolsa", 0.35, true),
    SCARF("bufanda", 0.3, true),
    HEADWEAR("gorra o sombrero", 0.25, true),
    BELT("cinturón", 0.2, true),
    WATCH("reloj", 0.1, true),
    JEWELRY("joyería", 0.1, true),
    GLASSES("lentes", 0.1, true),
    /** Un color suelto, sin prenda (grupos de colores). */
    COLOR("color", 1.0),
}

/**
 * Un color de un artículo: su proporción dentro del artículo (relativa; se normaliza), la confianza de su
 * medición (0..1) y su procedencia. `shareAssumed` marca proporciones que no se conocen y se supusieron.
 */
data class WeightedColor(
    val rgb: Int,
    val share: Double = 1.0,
    val confidence: Float = 1f,
    val origin: ColorOrigin = ColorOrigin.UNKNOWN,
    val shareAssumed: Boolean = false,
)

/** Un artículo (prenda o accesorio) tal como lo ve el motor: un rol y los colores que se le conocen, posiblemente ninguno. */
data class HarmonyItem(
    val id: String,
    val role: HarmonyRole,
    val colors: List<WeightedColor>,
    val label: String? = null,
    /** Avisos de la entrada (por ejemplo, que se ignoró una medición que contradice el color confirmado). */
    val notes: List<String> = emptyList(),
) {
    val displayLabel: String get() = label?.takeIf { it.isNotBlank() } ?: role.labelEs

    /** Confianza informativa del artículo (promedio de sus colores ponderado por proporción). El motor valida y calcula la suya. */
    val confidence: Float
        get() {
            if (colors.isEmpty()) return 0f
            val total = colors.sumOf { it.share }
            return if (total > 0 && total.isFinite()) (colors.sumOf { it.confidence * it.share } / total).toFloat() else colors.map { it.confidence }.average().toFloat()
        }

    companion object {
        /** Desde la MEDICIÓN de C1: color dominante y secundarios con sus proporciones. La confianza de los secundarios es algo menor. */
        fun fromDetection(id: String, role: HarmonyRole, d: ColorDetection, label: String? = null) = HarmonyItem(
            id, role,
            listOf(WeightedColor(d.primary.rgb, d.primary.share, d.confidence, ColorOrigin.MEASURED)) +
                d.secondary.map { WeightedColor(it.rgb, it.share, d.confidence * 0.85f, ColorOrigin.MEASURED) },
            label,
        )

        /** Un solo color conocido. `null` = sin color. */
        fun fromRgb(
            id: String, role: HarmonyRole, rgb: Int?, confidence: Float = 1f, label: String? = null,
            origin: ColorOrigin = ColorOrigin.UNKNOWN,
        ) = HarmonyItem(id, role, if (rgb == null) emptyList() else listOf(WeightedColor(rgb, 1.0, confidence, origin)), label)
    }
}

/** Un hallazgo explicable: un código estable (para pruebas y para C5) y su texto para la persona. */
data class HarmonyNote(val code: String, val text: String)

/** Cuánto se pudo evaluar. */
enum class Evaluability { FULL, PARTIAL, INSUFFICIENT }

enum class ItemStatus { USED, EXCLUDED }
enum class ColorStatus { USED, DISCARDED }

/**
 * Qué pasó con cada color de cada artículo (M3). Los pesos son fracciones del peso visual: `originalWeight` es
 * rol × proporción antes del tope de accesorios; `effectiveWeight` es el que entró en la evaluación (0 si se descartó).
 */
data class ColorTrace(
    val itemId: String,
    val rgb: Int,
    val origin: ColorOrigin,
    val originalShare: Double,
    val originalWeight: Double,
    val effectiveWeight: Double,
    val status: ColorStatus,
    val reason: ExclusionReason?,
    val shareAssumed: Boolean,
)

/** Qué pasó con cada artículo recibido. El estado del artículo es independiente del de cada uno de sus colores. */
data class ItemTrace(
    val id: String,
    val role: HarmonyRole,
    val label: String,
    val status: ItemStatus,
    val reason: ExclusionReason?,
    val confidence: Float,
    val colors: List<ColorTrace>,
)

/** Reparto de proporciones y de peso visual. Todas las cifras son 0..1. */
data class ColorBalance(
    /** Proporción del grupo más grande (un matiz o el conjunto de neutros). */
    val dominantShare: Double,
    /** Neutros y casi neutros. */
    val neutralShare: Double,
    /** Proporción del grupo cromático más pequeño cuando hay dos o más; 0 si no. */
    val accentShare: Double,
    /** Grupos de matiz muy vivos (croma alto). */
    val vividGroups: Int,
    val labelEs: String,
)

/**
 * Resultado explicable de una evaluación de armonía. No modifica nada: C5 decidirá cómo usarlo.
 *
 * La **compatibilidad** (calidad cromática) y la **confianza** (certeza de la evaluación) son cosas distintas:
 * una confianza baja nunca baja la compatibilidad; la hace menos precisa ([compatibilityRange]) o la oculta.
 */
data class HarmonyResult(
    /** Compatibilidad cromática 0..1, a 3 decimales; `null` si no hay datos suficientes o la confianza es menor de 0.5. */
    val compatibility: Double?,
    /** Margen honesto de la compatibilidad: más ancho cuanto menor la confianza. `null` si no hay cifra. */
    val compatibilityRange: ClosedFloatingPointRange<Double>?,
    /** `true` si la evaluación es parcial o de confianza menor de 0.75: la cifra es orientativa. */
    val provisional: Boolean,
    val type: HarmonyType?,
    val contrast: ContrastLevel?,
    val balance: ColorBalance?,
    /** Temperatura del conjunto cromático; `null` si no hay colores cromáticos. */
    val temperature: ColorTemperature?,
    val mixedTemperature: Boolean,
    val strengths: List<HarmonyNote>,
    val conflicts: List<HarmonyNote>,
    val explanation: String,
    /** Confianza de la evaluación 0..1 (calidad de las mediciones y cuánto del conjunto se pudo usar). */
    val confidence: Float,
    val evaluability: Evaluability,
    /** Datos que faltaron o no sirvieron (provocan evaluación parcial). */
    val missing: List<String>,
    /** Suposiciones y avisos de la entrada que no impiden evaluar (proporciones supuestas, medición ignorada…). */
    val assumptions: List<String>,
    /** Todos los artículos recibidos, con el estado de cada uno y de cada uno de sus colores. */
    val items: List<ItemTrace>,
) {
    val receivedItemIds: List<String> get() = items.map { it.id }
    val usedItemIds: List<String> get() = items.filter { it.status == ItemStatus.USED }.map { it.id }
    val excludedItemIds: List<String> get() = items.filter { it.status == ItemStatus.EXCLUDED }.map { it.id }
    val usedColors: List<ColorTrace> get() = items.flatMap { it.colors }.filter { it.status == ColorStatus.USED }
    val discardedColors: List<ColorTrace> get() = items.flatMap { it.colors }.filter { it.status == ColorStatus.DISCARDED }
}
