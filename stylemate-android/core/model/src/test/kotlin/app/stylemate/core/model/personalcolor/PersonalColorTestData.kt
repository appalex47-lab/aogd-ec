package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.Lab
import kotlin.math.cos
import kotlin.math.sin

/** Datos sintéticos reproducibles (sin fotografías): construyen estadísticas por región a partir de L*, croma y matiz. */
internal object Syn {
    fun lab(l: Double, c: Double, h: Double) = Lab(l, c * cos(Math.toRadians(h)), c * sin(Math.toRadians(h)))

    fun region(kind: RegionKind, l: Double, c: Double, h: Double, px: Int = 4000, usable: Double = 0.9, rel: Double = 0.9, spread: Double = 2.0) =
        RegionMeasurement(kind, lab(l, c, h), spread, px, usable, rel)

    fun skin(l: Double, c: Double, h: Double, jitter: Double = 0.0): List<RegionMeasurement> = listOf(
        region(RegionKind.FOREHEAD, l + jitter, c, h), region(RegionKind.CHEEK_LEFT, l, c, h),
        region(RegionKind.CHEEK_RIGHT, l - jitter, c, h), region(RegionKind.JAW, l, c, h),
    )
    fun hair(l: Double, c: Double, h: Double) = region(RegionKind.HAIR, l, c, h)
    fun eyes(l: Double, c: Double, h: Double) = listOf(region(RegionKind.IRIS_LEFT, l, c, h, px = 300), region(RegionKind.IRIS_RIGHT, l, c, h, px = 300))

    val goodQuality = ImageQualityMetrics(
        shortSidePx = 1080, focus = 0.8, clippedHighFraction = 0.01, clippedLowFraction = 0.01, castMagnitude = 0.5,
        lateralShadow = 2.0, backlight = 5.0, faceInFrameFraction = 1.0, skinPixelFraction = 0.5,
    )

    fun input(regions: List<RegionMeasurement>, q: ImageQualityMetrics = goodQuality, declared: DeclaredTraits = DeclaredTraits(), corr: UserCorrections = UserCorrections()) =
        PersonalColorInput(regions, q, declared, corr)

    // Perfiles de referencia (matiz de piel: 66 cálido, 52 neutro, 38 frío).
    fun springLike() = skin(72.0, 26.0, 66.0) + hair(52.0, 22.0, 70.0) + eyes(45.0, 24.0, 80.0)      // cálido, claro, croma alto
    fun summerLike() = skin(72.0, 14.0, 38.0) + hair(55.0, 6.0, 40.0) + eyes(52.0, 8.0, 250.0)       // frío, claro, suave
    fun autumnLike() = skin(52.0, 18.0, 66.0) + hair(25.0, 10.0, 62.0) + eyes(26.0, 12.0, 64.0)      // cálido, profundo, suave
    fun winterLike() = skin(58.0, 26.0, 38.0) + hair(10.0, 2.0, 270.0) + eyes(14.0, 8.0, 250.0)      // frío, profundo, alto contraste
}
