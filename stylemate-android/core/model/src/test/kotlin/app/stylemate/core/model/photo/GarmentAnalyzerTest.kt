package app.stylemate.core.model.photo

import app.stylemate.core.model.Pattern
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class GarmentAnalyzerTest {
    private val navy = 0x1F2A44; private val white = 0xFFFFFF; private val red = 0xC62828
    private fun opaque(rgb: Int) = rgb or (0xFF shl 24)

    /** Lienzo con fondo transparente y una "prenda" rectangular cuyo color lo define [f]. */
    private fun garment(w: Int = 120, h: Int = 120, f: (Int, Int) -> Int) =
        Pixels(w, h, IntArray(w * h) { i ->
            val x = i % w; val y = i / w
            if (x in 15 until w - 15 && y in 10 until h - 10) opaque(f(x, y)) else 0
        })

    @Test fun `liso azul marino`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { _, _ -> navy }, useAlpha = true))
        assertEquals("Azul marino", a.primaryName)
        assertEquals(Pattern.SOLID, a.pattern)
        assertTrue(a.primaryConfidence > 0.8f)
    }

    @Test fun `el fondo transparente no cuenta`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { _, _ -> red }, useAlpha = true))
        assertEquals("Rojo", a.primaryName)
    }

    @Test fun `sombra suave sigue siendo el mismo color liso`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ ->
            val k = 0.85 + 0.15 * x / 120.0
            (((navy shr 16) and 0xFF) * k).toInt().shl(16) or ((((navy shr 8) and 0xFF) * k).toInt().shl(8)) or (((navy and 0xFF) * k).toInt())
        }, useAlpha = true))
        assertEquals(Pattern.SOLID, a.pattern)
    }

    @Test fun `rayas verticales`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> if ((x / 6) % 2 == 0) navy else white }, useAlpha = true))
        assertEquals(Pattern.STRIPES, a.pattern)
        assertEquals(1, a.secondaryRgb.size)
    }

    @Test fun `rayas horizontales`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { _, y -> if ((y / 6) % 2 == 0) navy else white }, useAlpha = true))
        assertEquals(Pattern.STRIPES, a.pattern)
    }

    @Test fun `cuadros tipo vichy o escoces`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, y -> if ((x / 6) % 2 == 0 || (y / 6) % 2 == 0) navy else white }, useAlpha = true))
        assertEquals(Pattern.CHECK, a.pattern)
    }

    @Test fun `lunares`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, y ->
            val cx = x % 20 - 10; val cy = y % 20 - 10
            if (cx * cx + cy * cy < 25) white else navy
        }, useAlpha = true))
        assertEquals(Pattern.DOTS, a.pattern)
    }

    @Test fun `dos bloques grandes no se fuerzan como estampado`() {
        val a = assertNotNull(GarmentAnalyzer.analyze(garment { x, _ -> if (x < 60) navy else white }, useAlpha = true))
        assertNull(a.pattern)
    }

    @Test fun `foto completa mira solo el centro`() {
        val w = 100; val h = 100
        val px = Pixels(w, h, IntArray(w * h) { i ->
            val x = i % w; val y = i / w
            opaque(if (x in 30 until 70 && y in 30 until 70) red else white)
        })
        assertEquals("Rojo", assertNotNull(GarmentAnalyzer.analyze(px, useAlpha = false)).primaryName)
    }

    @Test fun `muy pocos pixeles no sugieren nada`() {
        val px = Pixels(10, 10, IntArray(100) { opaque(red) })
        assertNull(GarmentAnalyzer.analyze(px, useAlpha = true))
    }
}

class SuggestedAttributesTest {
    @Test fun `una prenda con color y estampado sugeridos es valida y el motor los usa`() {
        val g = app.stylemate.core.model.Garment(
            id = "x", category = app.stylemate.core.model.GarmentCategory.TOP, createdAt = 0, updatedAt = 0,
            primaryColor = app.stylemate.core.model.Attr.ai(0x1F2A44, 0.8f),
            pattern = app.stylemate.core.model.Attr.ai(Pattern.STRIPES, 0.6f),
        )
        val cat = app.stylemate.core.model.SubcategoryCatalog.fromResources()
        assertTrue(app.stylemate.core.model.GarmentValidator.validate(g, cat).isEmpty())
        val p = app.stylemate.core.model.engine.PieceFactory.fromGarment(g, cat)
        assertEquals(0x1F2A44, p.rgb); assertEquals(Pattern.STRIPES, p.pattern)
    }
}
