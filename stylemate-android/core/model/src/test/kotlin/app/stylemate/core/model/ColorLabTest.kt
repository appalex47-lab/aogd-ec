package app.stylemate.core.model

import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class ColorLabTest {
    private fun cls(rgb: Int, denim: Boolean = false) = ColorLab.classify(ColorLab.rgbToLab(rgb), denim)

    @Test fun `blanco y negro puros`() {
        val white = ColorLab.rgbToLab(0xFFFFFF)
        assertTrue(abs(white.l - 100.0) < 0.1 && white.chroma < 0.1)
        val black = ColorLab.rgbToLab(0x000000)
        assertTrue(black.l < 0.1)
    }

    @Test fun `clasificacion de neutros y cromaticos`() {
        assertEquals(ColorClass.BLACK, cls(0x111111))
        assertEquals(ColorClass.WHITE, cls(0xFFFFFF))
        assertEquals(ColorClass.GRAY, cls(0x8A8A8A))
        assertEquals(ColorClass.WARM_NEUTRAL, cls(0xD9C7A8))   // beige
        assertEquals(ColorClass.DEEP_NEUTRAL, cls(0x1F2A44))   // azul marino
        assertEquals(ColorClass.CHROMATIC, cls(0xC62828))      // rojo
        assertEquals(ColorClass.CHROMATIC, cls(0xE07B2E))      // naranja
    }

    @Test fun `mezclilla media se clasifica como denim solo si el material lo es`() {
        val denimBlue = 0x4F6D8F
        assertEquals(ColorClass.DENIM, cls(denimBlue, denim = true))
        assertEquals(ColorClass.CHROMATIC, cls(denimBlue, denim = false))
    }

    @Test fun `todos los colores de la paleta se pueden clasificar y tienen nombre`() {
        NamedColors.all.forEach { assertEquals(it.name, NamedColors.nameOf(it.rgb)) }
        assertEquals(NamedColors.all.size, NamedColors.all.map { it.name }.toSet().size, "nombres únicos")
        assertEquals(NamedColors.all.size, NamedColors.all.map { it.rgb }.toSet().size, "rgb únicos")
    }

    @Test fun `el nombre mas cercano de un color casi rojo es Rojo`() {
        assertEquals("Rojo", NamedColors.nearestName(0xC82A2A))
    }

    @Test fun `distancia nula consigo mismo`() {
        val lab = ColorLab.rgbToLab(0x2F5DA8)
        assertEquals(0.0, ColorLab.deltaE76(lab, lab), 1e-9)
    }
}
