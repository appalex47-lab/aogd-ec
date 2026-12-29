package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.Attr
import app.stylemate.core.model.Lab
import app.stylemate.core.model.Source

/**
 * C3.1 — Motor cromático personal (Kotlin puro: sin Android, Room, red ni procesamiento de fotografías).
 *
 * El motor recibe **estadísticas** por región (no píxeles) y datos declarados, y devuelve dimensiones independientes con confianza y
 * procedencia, una estación probable (nunca forzada) y una paleta generada. Todos los umbrales son **provisionales y sin calibrar**
 * (no existe un conjunto de fotos etiquetadas): el resultado es orientación estética, no un diagnóstico ni una medición del color real.
 */
const val PERSONAL_COLOR_ALGORITHM_VERSION = "c3.1-provisional-1"

const val PERSONAL_COLOR_DISCLAIMER =
    "Orientación estética provisional: se estima a partir de una fotografía con iluminación desconocida y con umbrales sin calibrar. " +
        "No mide el color real de la piel ni es un diagnóstico."

// ---------------------------------------------------------------------------------------------------------------- entrada

enum class RegionKind(val labelEs: String, val isSkin: Boolean = false) {
    FOREHEAD("frente", true), CHEEK_LEFT("mejilla izquierda", true), CHEEK_RIGHT("mejilla derecha", true), JAW("mandíbula", true),
    HAIR("cabello"), IRIS_LEFT("iris izquierdo"), IRIS_RIGHT("iris derecho");
    val isIris: Boolean get() = this == IRIS_LEFT || this == IRIS_RIGHT
}

enum class RegionExclusionReason(val labelEs: String) {
    INVALID_VALUES("valores no válidos (NaN, infinito o fuera de rango)"),
    TOO_FEW_PIXELS("muy pocos píxeles"),
    LOW_USABLE_FRACTION("fracción utilizable insuficiente (brillos, sombras o fuera de rango de piel)"),
    LOW_RELIABILITY("fiabilidad de la región insuficiente"),
    DISCORDANT("discrepa del resto de la piel (sombra, reflejo o maquillaje)"),
    DUPLICATE_REGION("región repetida"),
    PROVIDED_AS_EXCLUDED("excluida por la extracción"),
}

/**
 * Estadística robusta de una región (la calcula la extracción de imagen de C3.2; aquí es solo el contrato).
 * `medianLab`: mediana en CIELAB D65; `spreadE`: dispersión robusta (MAD) en unidades ΔE; `usableFraction` 0..1; `reliability` 0..1.
 */
data class RegionMeasurement(
    val kind: RegionKind,
    val medianLab: Lab,
    val spreadE: Double = 0.0,
    val pixelCount: Int,
    val usableFraction: Double = 1.0,
    val reliability: Double = 1.0,
    /** Si la extracción ya la descartó (no se usa y se documenta). */
    val exclusion: RegionExclusionReason? = null,
)

data class ExcludedRegion(val kind: RegionKind, val reason: RegionExclusionReason, val detail: String = "")

/** Métricas de calidad de la imagen (las mide C3.2). `null` = no medida. Los valores no finitos se tratan como no medidos. */
data class ImageQualityMetrics(
    val shortSidePx: Int? = null,
    /** Nitidez normalizada 0..1 (1 = muy nítida). */
    val focus: Double? = null,
    val clippedHighFraction: Double? = null,
    val clippedLowFraction: Double? = null,
    /** Magnitud del sesgo de color de la iluminación en el plano a*b* (0 = neutra). */
    val castMagnitude: Double? = null,
    /** Diferencia de L* entre las dos mitades del rostro. */
    val lateralShadow: Double? = null,
    /** L* del fondo menos L* del rostro (contraluz si es alto). */
    val backlight: Double? = null,
    /** Fracción del rostro dentro del encuadre 0..1. */
    val faceInFrameFraction: Double? = null,
    /** Fracción de píxeles de piel utilizables en el rostro 0..1. */
    val skinPixelFraction: Double? = null,
)

enum class MetalPreference(val labelEs: String) { GOLD("oro"), SILVER("plata"), BOTH("ambos"), NONE("ninguno / no sé") }
enum class HairNature(val labelEs: String) { NATURAL("natural"), DYED("teñido"), PARTIALLY_DYED("parcialmente teñido") }
enum class DeclaredHairColor(val labelEs: String) {
    BLACK("negro"), DARK_BROWN("castaño oscuro"), BROWN("castaño"), LIGHT_BROWN("castaño claro"), BLONDE("rubio"), RED("pelirrojo"), GRAY_WHITE("canoso o blanco")
}
enum class DeclaredEyeColor(val labelEs: String) { DARK_BROWN("café oscuro"), BROWN("café"), HAZEL("avellana"), GREEN("verde"), BLUE("azul"), GRAY("gris") }

/**
 * Datos que la persona declara voluntariamente (nunca se miden ni se infieren). Sin preguntas médicas ni de origen o identidad.
 * Son **evidencia** adicional: no equivalen a una corrección confirmada.
 */
data class DeclaredTraits(
    val eyeColor: DeclaredEyeColor? = null,
    val hairColor: DeclaredHairColor? = null,
    val hairNature: HairNature? = null,
    val metalPreference: MetalPreference? = null,
    val subtone: Subtone? = null,
) {
    init { require(subtone != Subtone.INDETERMINATE) { "No se puede declarar un subtono indeterminado: omítelo" } }
}

/**
 * Correcciones **confirmadas** por la persona. Prevalecen sobre cualquier inferencia automática y un nuevo análisis nunca las sobrescribe:
 * se vuelven a pasar en cada análisis.
 */
data class UserCorrections(
    val subtone: Subtone? = null,
    val depth: DepthLevel? = null,
    val intensity: IntensityLevel? = null,
    val contrast: ContrastLevel? = null,
    val season: Season? = null,
    val subSeason: SubSeason? = null,
    val confirmedAtMillis: Long? = null,
) {
    init {
        require(subtone != Subtone.INDETERMINATE) { "Una corrección no puede ser «indeterminado»" }
        require(subSeason == null || season == null || subSeason.season == season) { "La subestación corregida no pertenece a la estación corregida" }
    }
    val isEmpty: Boolean get() = subtone == null && depth == null && intensity == null && contrast == null && season == null && subSeason == null
}

data class PersonalColorInput(
    val regions: List<RegionMeasurement>,
    val quality: ImageQualityMetrics = ImageQualityMetrics(),
    val declared: DeclaredTraits = DeclaredTraits(),
    val corrections: UserCorrections = UserCorrections(),
    val capturedAtMillis: Long? = null,
)

// ----------------------------------------------------------------------------------------------------------- dimensiones

enum class Subtone(val labelEs: String) {
    WARM("cálido"), NEUTRAL_WARM("neutro-cálido"), NEUTRAL("neutro"), NEUTRAL_COOL("neutro-frío"), COOL("frío"), INDETERMINATE("indeterminado");
    /** Valor central del índice de calidez (−1 frío … +1 cálido) para esa clase; `null` si es indeterminado. */
    val centerIndex: Double? get() = when (this) { WARM -> 0.8; NEUTRAL_WARM -> 0.4; NEUTRAL -> 0.0; NEUTRAL_COOL -> -0.4; COOL -> -0.8; INDETERMINATE -> null }
}
enum class DepthLevel(val labelEs: String, val centerIndex: Double) { LIGHT("clara", 0.15), MEDIUM("media", 0.5), DEEP("profunda", 0.85) }
enum class IntensityLevel(val labelEs: String, val centerIndex: Double) { LOW("baja", 0.17), MEDIUM("media", 0.5), HIGH("alta", 0.83) }
enum class ContrastLevel(val labelEs: String, val centerIndex: Double) { LOW("bajo", 0.17), MEDIUM("medio", 0.5), HIGH("alto", 0.83) }

enum class Dimension(val labelEs: String) { SUBTONE("subtono"), DEPTH("luminosidad"), INTENSITY("saturación"), CONTRAST("contraste") }

/**
 * Procedencia de un dato: detectado (automático), declarado por la persona, corregido por la persona sobre lo detectado, o no disponible.
 * Se mapea a `Attr`/`Source` del proyecto para la persistencia (C3.3): DETECTED→AI, DECLARED y CORRECTED→USER, UNAVAILABLE→UNKNOWN.
 * (`Source.AI` significa «automático»: C3 es visión clásica, no IA generativa.)
 */
enum class Provenance(val labelEs: String) {
    DETECTED("detectado"), DECLARED("declarado por la persona"), CORRECTED("corregido por la persona"), UNAVAILABLE("no disponible");
    val source: Source get() = when (this) { DETECTED -> Source.AI; DECLARED, CORRECTED -> Source.USER; UNAVAILABLE -> Source.UNKNOWN }
}

/**
 * Valor de una dimensión con confianza y procedencia. `detectedValue` conserva lo que detectó el motor cuando la persona lo corrigió.
 * `value == null` ⇒ no disponible (con `reason`).
 */
data class PersonalValue<T : Any>(
    val value: T?,
    val provenance: Provenance,
    val confidence: Double,
    val detectedValue: T? = null,
    val reason: String? = null,
) {
    /** Representación con el sistema de procedencia existente (`Attr`). `confirmedAt` es obligatorio para valores del usuario. */
    fun asAttr(confirmedAtMillis: Long): Attr<T> = when (provenance) {
        Provenance.DETECTED -> if (value != null) Attr.ai(value, confidence.toFloat().coerceIn(0f, 1f)) else Attr.unknown()
        Provenance.DECLARED, Provenance.CORRECTED -> if (value != null) Attr.user(value, confirmedAtMillis) else Attr.unknown()
        Provenance.UNAVAILABLE -> Attr.unknown()
    }
}

data class DimensionIndexes(
    /** −1 (frío) … +1 (cálido). */ val warmth: Double?,
    /** 0 (clara) … 1 (profunda). */ val depth: Double?,
    /** 0 (baja) … 1 (alta). */ val intensity: Double?,
    /** 0 (bajo) … 1 (alto). */ val contrast: Double?,
)

/** Lectura de un rasgo (piel, cabello u ojos): color medido o declarado y lo que se deriva de él. */
data class FeatureReading(
    val lab: Lab,
    val provenance: Provenance,
    val confidence: Double,
    val usedRegions: List<RegionKind>,
    /** Índice de calidez del propio rasgo (−1…+1) y su confianza; `null` si el croma es demasiado bajo para tener matiz fiable. */
    val warmth: Double?,
    val warmthConfidence: Double,
) {
    val lightness: Double get() = lab.l
    val chroma: Double get() = lab.chroma
    val hue: Double get() = lab.hue
}

// ----------------------------------------------------------------------------------------------------------- calidad

enum class QualityIssue(val message: String) {
    LOW_RESOLUTION("La resolución es baja: acércate o usa una foto de mayor tamaño."),
    BLURRY("La imagen está desenfocada."),
    OVEREXPOSED("Hay zonas sobreexpuestas: evita la luz directa o el flash."),
    UNDEREXPOSED("Hay zonas subexpuestas: busca más luz."),
    COLOR_CAST("La iluminación tiene una dominante de color: usa luz natural y sin filtros."),
    STRONG_SHADOWS("Hay sombras fuertes en el rostro: busca una luz más uniforme."),
    BACKLIGHT("El rostro está a contraluz: ponte de frente a la luz."),
    FACE_OUT_OF_FRAME("El rostro no cabe completo en el encuadre."),
    LITTLE_SKIN("Se ve muy poca piel utilizable."),
}
enum class Severity { WARNING, BLOCKING }
data class QualityFinding(val issue: QualityIssue, val severity: Severity, val detail: String = "")
enum class QualityLevel(val labelEs: String) { ADEQUATE("adecuada"), ACCEPTABLE("aceptable, con advertencias"), INSUFFICIENT("insuficiente") }

/**
 * `factor` (0.2..1) reduce la confianza general; **no** incluye la dominante de color, que se trata aparte en la calidez (`castMagnitude`).
 */
data class ImageQualityReport(
    val level: QualityLevel,
    val findings: List<QualityFinding>,
    val factor: Double,
    val castMagnitude: Double?,
    val unmeasured: List<String>,
) {
    val isBlocking: Boolean get() = level == QualityLevel.INSUFFICIENT
}

// ----------------------------------------------------------------------------------------------------------- estaciones

enum class Season(val labelEs: String, val isWarm: Boolean) {
    SPRING("Primavera", true), SUMMER("Verano", false), AUTUMN("Otoño", true), WINTER("Invierno", false)
}
/** Los seis rasgos (polos de las tres ejes: calidez, luminosidad, intensidad). */
enum class Trait(val labelEs: String) { WARM("cálida"), COOL("fría"), LIGHT("clara"), DEEP("profunda"), SOFT("suave"), BRIGHT("brillante") }

/** Doce subestaciones: tres por estación, cada una nombrada por el rasgo que domina. Ver `C3_PERSONAL_COLOR_ANALYSIS.md` §5.4. */
enum class SubSeason(val season: Season, val trait: Trait, val labelEs: String) {
    LIGHT_SPRING(Season.SPRING, Trait.LIGHT, "Primavera clara"), WARM_SPRING(Season.SPRING, Trait.WARM, "Primavera cálida"), BRIGHT_SPRING(Season.SPRING, Trait.BRIGHT, "Primavera brillante"),
    LIGHT_SUMMER(Season.SUMMER, Trait.LIGHT, "Verano claro"), COOL_SUMMER(Season.SUMMER, Trait.COOL, "Verano frío"), SOFT_SUMMER(Season.SUMMER, Trait.SOFT, "Verano suave"),
    SOFT_AUTUMN(Season.AUTUMN, Trait.SOFT, "Otoño suave"), WARM_AUTUMN(Season.AUTUMN, Trait.WARM, "Otoño cálido"), DEEP_AUTUMN(Season.AUTUMN, Trait.DEEP, "Otoño profundo"),
    COOL_WINTER(Season.WINTER, Trait.COOL, "Invierno frío"), DEEP_WINTER(Season.WINTER, Trait.DEEP, "Invierno profundo"), BRIGHT_WINTER(Season.WINTER, Trait.BRIGHT, "Invierno brillante");
    companion object {
        fun of(season: Season, trait: Trait): SubSeason? = values().firstOrNull { it.season == season && it.trait == trait }
    }
}

enum class SeasonKind(val labelEs: String) { PROBABLE("estación probable"), PARTIAL("clasificación parcial"), INDETERMINATE("indeterminada") }
enum class SeasonAxis { WARMTH, DEPTH, BRIGHTNESS }
data class SeasonCandidate(val season: Season, val probability: Double)

data class SeasonDetection(
    val kind: SeasonKind,
    val season: Season?,
    val subSeason: SubSeason?,
    val candidates: List<SeasonCandidate>,
    val resolvedAxes: Set<SeasonAxis>,
    val confidence: Double,
    /** Por qué no hay subestación (si la hay, `null`). */
    val subSeasonReason: String?,
    val explanation: List<String>,
)

/** Resultado de la estación: lo efectivo (con correcciones de la persona) y lo detectado por el motor. */
data class SeasonOutcome(
    val season: PersonalValue<Season>,
    val subSeason: PersonalValue<SubSeason>,
    val detection: SeasonDetection,
)

// ------------------------------------------------------------------------------------------------------------- paleta

enum class PaletteCategory(val labelEs: String) { NEUTRAL("neutro"), PRINCIPAL("principal"), SECONDARY("secundario"), ACCENT("acento"), CAUTION("precaución") }
enum class ColorUsage(val labelEs: String) { TOP("prenda superior"), BOTTOM("prenda inferior"), ACCESSORY("accesorio") }
enum class PaletteScope { FULL, REDUCED }

data class PaletteColor(
    val rgb: Int,
    val hex: String,
    val lab: Lab,
    val category: PaletteCategory,
    val name: String,
    val reason: String,
    val confidence: Double,
    val relatedDimensions: Set<Dimension>,
    val usages: Set<ColorUsage>,
) {
    val lightness: Double get() = lab.l
    val chroma: Double get() = lab.chroma
    val hue: Double get() = lab.hue
}

data class SuggestedCombination(val top: PaletteColor, val bottom: PaletteColor, val accessory: PaletteColor?, val reason: String)

data class PersonalPalette(
    val scope: PaletteScope,
    val neutrals: List<PaletteColor>,
    val principals: List<PaletteColor>,
    val secondaries: List<PaletteColor>,
    val accents: List<PaletteColor>,
    val caution: List<PaletteColor>,
    val combinations: List<SuggestedCombination>,
    val metal: MetalPreference?,
    val notes: List<String>,
) {
    val all: List<PaletteColor> get() = neutrals + principals + secondaries + accents + caution
}

// ------------------------------------------------------------------------------------------------------------ resultado

data class PersonalColorResult(
    val subtone: PersonalValue<Subtone>,
    val depth: PersonalValue<DepthLevel>,
    val intensity: PersonalValue<IntensityLevel>,
    val contrast: PersonalValue<ContrastLevel>,
    val indexes: DimensionIndexes,
    val skin: FeatureReading?,
    val hair: FeatureReading?,
    val eyes: FeatureReading?,
    val season: SeasonOutcome,
    val palette: PersonalPalette?,
    val confidence: Double,
    val confidenceByDimension: Map<Dimension, Double>,
    val usedRegions: List<RegionKind>,
    val excludedRegions: List<ExcludedRegion>,
    val quality: ImageQualityReport,
    val limitations: List<String>,
    val missing: List<String>,
    val algorithmVersion: String = PERSONAL_COLOR_ALGORITHM_VERSION,
    /** Siempre `true` en C3.1: umbrales sin calibrar. */
    val provisional: Boolean = true,
    val disclaimer: String = PERSONAL_COLOR_DISCLAIMER,
    /** Valores efectivos (con correcciones) con los que se generó la paleta; permite regenerarla al leer un perfil guardado. `null` si no hay paleta. */
    val paletteInput: PaletteInput? = null,
)

/**
 * Perfil derivado que la persona decide conservar (nunca incluye imagen ni estadísticas por píxel). La persistencia llega en C3.3;
 * aquí solo se define el modelo y cómo se convierte desde un resultado.
 */
data class PersonalColorProfile(
    val subtone: PersonalValue<Subtone>,
    val depth: PersonalValue<DepthLevel>,
    val intensity: PersonalValue<IntensityLevel>,
    val contrast: PersonalValue<ContrastLevel>,
    val season: PersonalValue<Season>,
    val subSeason: PersonalValue<SubSeason>,
    val palette: PersonalPalette?,
    val confidence: Double,
    val declared: DeclaredTraits,
    val analyzedAtMillis: Long,
    val algorithmVersion: String,
    val provisional: Boolean,
    val paletteInput: PaletteInput? = null,
) {
    /** Correcciones confirmadas que este perfil ya contiene: se vuelven a pasar al siguiente análisis para que nunca se sobrescriban. */
    fun corrections(): UserCorrections = UserCorrections(
        subtone = subtone.value.takeIf { subtone.provenance == Provenance.CORRECTED },
        depth = depth.value.takeIf { depth.provenance == Provenance.CORRECTED },
        intensity = intensity.value.takeIf { intensity.provenance == Provenance.CORRECTED },
        contrast = contrast.value.takeIf { contrast.provenance == Provenance.CORRECTED },
        season = season.value.takeIf { season.provenance == Provenance.CORRECTED },
        subSeason = subSeason.value.takeIf { subSeason.provenance == Provenance.CORRECTED },
        confirmedAtMillis = analyzedAtMillis,
    )
}

fun PersonalColorResult.toProfile(analyzedAtMillis: Long, declared: DeclaredTraits = DeclaredTraits()): PersonalColorProfile = PersonalColorProfile(
    subtone, depth, intensity, contrast, season.season, season.subSeason, palette, confidence, declared, analyzedAtMillis, algorithmVersion, provisional, paletteInput,
)
