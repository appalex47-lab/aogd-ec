package app.stylemate.core.model.color

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.photo.GarmentAnalyzer
import app.stylemate.core.model.photo.Pixels
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class ColorDetectionTest {
    private fun opaque(rgb: Int) = rgb or (0xFF shl 24)
    private fun garment(w: Int = 120, h: Int = 120, f: (Int, Int) -> Int) =
        Pixels(w, h, IntArray(w * h) { i ->
            val x = i % w; val y = i / w
            if (x in 15 until w - 15 && y in 10 until h - 10) opaque(f(x, y)) else 0
        })
    private fun dist(a: Int, b: Int) = ColorLab.deltaE76(ColorLab.rgbToLab(a), ColorLab.rgbToLab(b))
    private fun scale(rgb: Int, k: Double) =
        ((((rgb shr 16) and 0xFF) * k).toInt().coerceIn(0, 255) shl 16) or ((((rgb shr 8) and 0xFF) * k).toInt().coerceIn(0, 255) shl 8) or (((rgb and 0xFF) * k).toInt().coerceIn(0, 255))

    // --- precisión ---
    @Test fun `el color medido se conserva sin redondear a la paleta nombrada`() {
        val custom = 0x6B8E4A // un verde que no está en la paleta
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { _, _ -> custom }, useAlpha = true))
        assertTrue(dist(a.measuredRgb, custom) < 1.0, "primario ${a.measuredRgb.toString(16)} ≠ ${custom.toString(16)}")
        assertTrue(a.primaryName.isNotBlank()) // el nombre es solo etiqueta
    }

    // --- separación medición / compatibilidad ---
    @Test fun `el color de compatibilidad es un color nombrado y la medicion no se pierde`() {
        val custom = 0x6B8E4A
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { _, _ -> custom }, useAlpha = true))
        assertTrue(app.stylemate.core.model.NamedColors.all.any { it.rgb == a.primaryRgb }, "compat=${a.primaryRgb.toString(16)} no es de la paleta")
        assertEquals(app.stylemate.core.model.NamedColors.all.minBy { dist(it.rgb, a.measuredRgb) }.rgb, a.primaryRgb)
        assertTrue(dist(a.measuredRgb, custom) < 1.0) // la medición conserva la precisión
        assertTrue(a.primaryRgb != a.measuredRgb)
        // El análisis guardado lleva la MEDICIÓN, no el color de compatibilidad.
        assertEquals(a.measuredRgb, a.toDetection().primary.rgb)
    }

    @Test fun `secundarios de compatibilidad son nombrados y distintos del primario`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> if (x < 15 + 70) 0x1F2A44 else 0xF4F1EA }, useAlpha = true))
        assertTrue(a.secondaryRgb.all { c -> app.stylemate.core.model.NamedColors.all.any { it.rgb == c } })
        assertTrue(a.primaryRgb !in a.secondaryRgb)
        assertEquals(a.measuredSecondaryRgb.size, a.toDetection().secondary.size)
    }

    // --- proporciones y secundarios ---
    @Test fun `proporciones aproximadas de dos colores`() {
        val navy = 0x1F2A44; val white = 0xFFFFFF
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> if (x < 15 + 70) navy else white }, useAlpha = true))
        // 70 de 90 columnas navy ≈ 0.78; el resto blanco ≈ 0.22
        assertTrue(abs(a.primaryShare - 0.78) < 0.08, "share=${a.primaryShare}")
        assertEquals(1, a.measuredSecondaryRgb.size)
        assertTrue(abs(a.secondaryShares[0] - 0.22) < 0.08)
        assertTrue(dist(a.measuredSecondaryRgb[0], white) < 3.0)
        assertTrue(abs(a.primaryShare + a.secondaryShares.sum() - 1.0) < 0.05)
    }

    @Test fun `prenda lisa no es multicolor`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { _, _ -> 0xC62828 }, useAlpha = true))
        assertFalse(a.multicolor)
        assertTrue(a.primaryShare > 0.95)
    }

    @Test fun `rayas son multicolor con dos colores`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> if ((x / 6) % 2 == 0) 0x1F2A44 else 0xFFFFFF }, useAlpha = true))
        assertEquals(Pattern.STRIPES, a.pattern)
        assertTrue(a.multicolor)
    }

    // --- sombras y reflejos ---
    @Test fun `un degradado de sombra del mismo color no genera secundarios`() {
        val base = 0xC62828
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> scale(base, 0.55 + 0.45 * x / 120.0) }, useAlpha = true))
        assertEquals(Pattern.SOLID, a.pattern)
        assertTrue(a.measuredSecondaryRgb.isEmpty(), "secundarios=${a.measuredSecondaryRgb}")
        // El primario es el color de la zona bien iluminada, no un promedio oscurecido por la sombra.
        assertEquals(ColorMetrics.of(a.measuredRgb).temperature, ColorTemperature.WARM)
    }

    @Test fun `con sombra suave el color medido es el de la zona iluminada y no un promedio oscurecido`() {
        val base = 0x2E7D5B
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> scale(base, 0.80 + 0.20 * x / 120.0) }, useAlpha = true))
        assertTrue(dist(a.measuredRgb, base) < 7.0, "ΔE=${dist(a.measuredRgb, base)}")
        assertTrue(a.measuredSecondaryRgb.isEmpty())
    }

    @Test fun `un reflejo pequeno no se cuenta como color`() {
        val navy = 0x1F2A44
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, y -> if (x in 50..56 && y in 40..46) 0xFFFFFF else navy }, useAlpha = true))
        assertTrue(a.measuredSecondaryRgb.isEmpty(), "secundarios=${a.measuredSecondaryRgb}")
        assertTrue(dist(a.measuredRgb, navy) < 3.0)
    }

    @Test fun `negro y gris oscuro siguen siendo colores distintos`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> if (x < 15 + 45) 0x000000 else 0x808080 }, useAlpha = true))
        assertEquals(1, a.measuredSecondaryRgb.size)
    }

    @Test fun `el fondo transparente no influye en las proporciones`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { _, _ -> 0x2E7D32 }, useAlpha = true))
        assertTrue(a.primaryShare > 0.95)
    }

    // --- calidad ---
    @Test fun `una imagen sin contraste y pequena baja la calidad`() {
        val small = Pixels(20, 20, IntArray(400) { opaque(0x777777) })
        val bad = assertNotNull(GarmentAnalyzer.analyze(small, useAlpha = true))
        val good = assertNotNull(GarmentAnalyzer.analyze(garment(w = 220, h = 220) { x, _ -> if ((x / 9) % 2 == 0) 0x1F2A44 else 0xFFFFFF }, useAlpha = true))
        assertTrue(bad.quality < good.quality, "bad=${bad.quality} good=${good.quality}")
        assertTrue(bad.primaryConfidence <= good.primaryConfidence + 0.2f)
    }

    // --- métricas ---
    @Test fun `metricas de un rojo vivo`() {
        val m = ColorMetrics.of(0xE53935)
        assertTrue(m.hue < 10.0 || m.hue > 350.0)
        assertTrue(m.saturation > 0.7)
        assertEquals(ColorTemperature.WARM, m.temperature)
        assertTrue(m.intensity > 0.5)
        assertFalse(m.isNeutral)
    }

    @Test fun `metricas de azul gris y blanco`() {
        assertEquals(ColorTemperature.COOL, ColorMetrics.of(0x1E4FA3).temperature)
        val gray = ColorMetrics.of(0x808080)
        assertTrue(gray.isNeutral); assertEquals(ColorTemperature.NEUTRAL, gray.temperature); assertEquals(0.0, gray.saturation, 1e-9)
        val white = ColorMetrics.of(0xFFFFFF)
        assertTrue(white.lightness > 99.0); assertEquals(1.0, white.value, 1e-9)
    }

    @Test fun `intensidad distingue vivo de apagado`() {
        assertTrue(ColorMetrics.of(0xE53935).intensity > ColorMetrics.of(0x7B4B4B).intensity)
    }

    @Test fun `toDetection conserva los valores medidos`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> if (x < 85) 0x1F2A44 else 0xFFFFFF }, useAlpha = true))
        val d = a.toDetection()
        assertEquals(a.measuredRgb, d.primary.rgb)
        assertEquals(a.measuredSecondaryRgb, d.secondary.map { it.rgb })
        assertEquals(GarmentAnalyzer.VERSION, d.analyzerVersion)
    }
}
