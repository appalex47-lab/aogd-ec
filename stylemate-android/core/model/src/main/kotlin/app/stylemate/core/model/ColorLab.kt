package app.stylemate.core.model

import kotlin.math.atan2
import kotlin.math.cbrt
import kotlin.math.pow
import kotlin.math.sqrt

/** Color en CIELAB D65 (Reglas de estilismo §2.1). */
data class Lab(val l: Double, val a: Double, val b: Double) {
    val chroma: Double get() = sqrt(a * a + b * b)

    /** Matiz LCh en grados [0, 360). */
    val hue: Double
        get() {
            val h = Math.toDegrees(atan2(b, a))
            return if (h < 0) h + 360.0 else h
        }
}

/** Clasificación de color de prenda (Reglas §2.2). */
enum class ColorClass { BLACK, WHITE, GRAY, WARM_NEUTRAL, DEEP_NEUTRAL, DENIM, CHROMATIC }

object ColorLab {
    fun rgbToLab(rgb: Int): Lab {
        val r = linear(((rgb shr 16) and 0xFF) / 255.0)
        val g = linear(((rgb shr 8) and 0xFF) / 255.0)
        val b = linear((rgb and 0xFF) / 255.0)
        val x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047
        val y = (0.2126729 * r + 0.7151522 * g + 0.0721750 * b) / 1.0
        val z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883
        val fx = f(x)
        val fy = f(y)
        val fz = f(z)
        return Lab(116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz))
    }

    /** Distancia CIE76 (suficiente para agrupar colores del catálogo; ΔE2000 llega en la Fase 2). */
    fun deltaE76(x: Lab, y: Lab): Double {
        val dl = x.l - y.l
        val da = x.a - y.a
        val db = x.b - y.b
        return sqrt(dl * dl + da * da + db * db)
    }

    /** Aplica en orden las reglas de Reglas §2.2; la primera que se cumple define la clase. */
    fun classify(lab: Lab, isDenimMaterial: Boolean = false): ColorClass {
        val c = lab.chroma
        val h = lab.hue
        return when {
            lab.l <= 18.0 && c <= 12.0 -> ColorClass.BLACK
            lab.l >= 92.0 && c <= 8.0 -> ColorClass.WHITE
            c <= 10.0 -> ColorClass.GRAY
            c <= 35.0 && h in 40.0..100.0 && lab.l >= 35.0 -> ColorClass.WARM_NEUTRAL
            lab.l <= 35.0 && c <= 40.0 -> ColorClass.DEEP_NEUTRAL
            isDenimMaterial && h in 250.0..290.0 -> ColorClass.DENIM
            else -> ColorClass.CHROMATIC
        }
    }

    private fun linear(c: Double) = if (c <= 0.04045) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
    private fun f(t: Double) = if (t > 216.0 / 24389.0) cbrt(t) else (24389.0 / 27.0 * t + 16.0) / 116.0
}
