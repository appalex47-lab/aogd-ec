package app.stylemate.core.model.color

import app.stylemate.core.model.ColorLab
import kotlin.math.max
import kotlin.math.min

/** Temperatura cromática percibida de un color. */
enum class ColorTemperature(val labelEs: String) { WARM("Cálido"), COOL("Frío"), NEUTRAL("Neutro") }

/** Un color medido con su peso aproximado dentro de la prenda (0..1). El RGB es el medido, no un color nombrado. */
data class ColorShare(val rgb: Int, val share: Double)

/**
 * Magnitudes derivadas de un color sRGB (0xRRGGBB). Se calculan siempre a partir del RGB medido, así que no
 * hace falta guardarlas: nunca pueden quedar desfasadas respecto del color. Los nombres de color son solo
 * etiquetas para la persona; los cálculos usan estos valores.
 */
data class ColorMetrics(
    val rgb: Int,
    /** Matiz HSV en grados [0, 360). 0 para grises. */
    val hue: Double,
    /** Saturación HSV 0..1. */
    val saturation: Double,
    /** Valor (brillo) HSV 0..1. */
    val value: Double,
    /** Luminosidad CIE L* 0..100. */
    val lightness: Double,
    /** Croma CIE C* (0 gris … ~100 muy vivo). */
    val chroma: Double,
    /** Matiz LCh en grados [0, 360). */
    val labHue: Double,
    val temperature: ColorTemperature,
    /** Viveza 0..1 (croma normalizado): distingue un rojo vivo de un burdeos apagado. */
    val intensity: Double,
) {
    val isNeutral: Boolean get() = chroma < NEUTRAL_CHROMA

    companion object {
        const val NEUTRAL_CHROMA = 10.0

        fun of(rgb: Int): ColorMetrics {
            val r = (rgb shr 16) and 0xFF; val g = (rgb shr 8) and 0xFF; val b = rgb and 0xFF
            val mx = max(r, max(g, b)); val mn = min(r, min(g, b))
            val d = (mx - mn).toDouble()
            val v = mx / 255.0
            val s = if (mx == 0) 0.0 else d / mx
            val h = when {
                d == 0.0 -> 0.0
                mx == r -> 60.0 * (((g - b) / d) % 6.0)
                mx == g -> 60.0 * (((b - r) / d) + 2.0)
                else -> 60.0 * (((r - g) / d) + 4.0)
            }.let { if (it < 0) it + 360.0 else it }
            val lab = ColorLab.rgbToLab(rgb)
            return ColorMetrics(
                rgb = rgb and 0xFFFFFF, hue = h, saturation = s, value = v,
                lightness = lab.l, chroma = lab.chroma, labHue = lab.hue,
                temperature = temperatureOf(lab.chroma, lab.hue),
                intensity = (lab.chroma / 80.0).coerceIn(0.0, 1.0),
            )
        }

        /**
         * Rojos, naranjas y amarillos son cálidos; verdes azulados, azules y violetas azulados, fríos.
         * La franja verde amarillento y la magenta quedan como neutras: dependen del contexto.
         */
        internal fun temperatureOf(chroma: Double, labHue: Double): ColorTemperature = when {
            chroma < NEUTRAL_CHROMA -> ColorTemperature.NEUTRAL
            labHue < 110.0 || labHue >= 345.0 -> ColorTemperature.WARM
            labHue in 150.0..300.0 -> ColorTemperature.COOL
            else -> ColorTemperature.NEUTRAL
        }
    }
}

/** Resultado completo de la detección cromática de un artículo (prenda o accesorio). */
data class ColorDetection(
    val primary: ColorShare,
    /** Colores secundarios medidos (≥ 15 % del artículo), de mayor a menor. */
    val secondary: List<ColorShare>,
    val confidence: Float,
    /** Calidad de la foto para este análisis 0..1 (resolución útil, contraste, brillos quemados). */
    val quality: Float,
    val multicolor: Boolean,
    val analyzerVersion: Int,
) {
    val primaryMetrics: ColorMetrics get() = ColorMetrics.of(primary.rgb)
    val secondaryMetrics: List<ColorMetrics> get() = secondary.map { ColorMetrics.of(it.rgb) }
}
