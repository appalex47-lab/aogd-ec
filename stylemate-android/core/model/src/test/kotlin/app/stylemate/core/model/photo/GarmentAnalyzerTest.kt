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

class DefringeTest {
    private val navy = 0xFF1F2A44.toInt(); private val lightGray = 0xFFE6E6E6.toInt(); private val white = 0xFFFFFFFF.toInt()

    /** Prenda azul marino de 60×60 sobre fondo transparente. */
    private fun base(w: Int = 80, h: Int = 80, f: (Int, Int) -> Int?): IntArray = IntArray(w * h) { i ->
        val x = i % w; val y = i / w
        if (x in 10 until 70 && y in 10 until 70) (f(x, y) ?: navy) else 0
    }

    @Test fun `quita un resto claro pegado al borde`() {
        val px = base { x, y -> if (y < 14 && x < 20) lightGray else null }   // esquina clara en el borde superior izquierdo
        val removed = Defringe.apply(px, 80, 80)
        assertTrue(removed > 0)
        assertEquals(0, px[11 * 80 + 11] ushr 24)             // la esquina ya es transparente
        assertEquals(0xFF, px[40 * 80 + 40] ushr 24)          // el centro de la prenda sigue
    }

    @Test fun `quita un resto claro separado del fondo por un contorno oscuro fino`() {
        val ring = 0xFF555555.toInt()
        val px = base { x, y -> if (y < 12) ring else if (y < 17 && x < 30) white else null }
        val removed = Defringe.apply(px, 80, 80)
        assertTrue(removed > 0)
        assertEquals(0, px[14 * 80 + 15] ushr 24)             // el resto claro ya no está
        assertEquals(0xFF, px[40 * 80 + 40] ushr 24)
    }

    @Test fun `no toca una franja clara interior ni prendas claras`() {
        val inner = base { x, y -> if (x in 30..40 && y in 30..40) white else null }
        assertEquals(0, Defringe.apply(inner, 80, 80))
        assertEquals(0xFF, inner[35 * 80 + 35] ushr 24)
        val lightGarment = IntArray(80 * 80) { i -> val x = i % 80; val y = i / 80; if (x in 10 until 70 && y in 10 until 70) white else 0 }
        assertEquals(0, Defringe.apply(lightGarment, 80, 80))
    }

    @Test fun `si fuera a quitar demasiado, no hace nada`() {
        val px = base { x, _ -> if (x < 30) lightGray else null }              // casi la mitad es clara y toca el borde
        assertEquals(0, Defringe.apply(px, 80, 80))
        assertEquals(0xFF, px[40 * 80 + 12] ushr 24)
    }
}

class DefringeSoftEdgeTest {
    @Test fun `quita un halo claro semitransparente de una prenda oscura`() {
        val navy = 0xFF1F2A44.toInt()
        val px = IntArray(80 * 80) { i ->
            val x = i % 80; val y = i / 80
            when {
                x in 10 until 70 && y in 14 until 70 -> navy
                x in 10 until 70 && y in 10 until 14 -> 0x80FFFFFF.toInt()      // halo blanco semitransparente arriba
                else -> 0
            }
        }
        val removed = Defringe.apply(px, 80, 80)
        assertTrue(removed > 0)
        assertEquals(0, px[12 * 80 + 40] ushr 24)
        assertEquals(0xFF, px[40 * 80 + 40] ushr 24)
    }
}

class DefringeCornerTest {
    private val navy = 0xFF1F2A44.toInt(); private val gray = 0xFF666666.toInt(); private val white = 0xFFFFFFFF.toInt()

    @Test fun `quita una mancha clara en la esquina aunque un contorno la separe del vacio`() {
        // Prenda 60×60 en (10..69). Esquina superior izquierda: contorno gris de 6 px y dentro una cuña blanca.
        val px = IntArray(80 * 80) { i ->
            val x = i % 80; val y = i / 80
            when {
                x !in 10 until 70 || y !in 10 until 70 -> 0
                x < 26 && y < 14 -> if (x < 16 || y < 16) gray else white
                x < 22 && y < 20 && x >= 16 && y >= 16 -> white
                else -> navy
            }
        }
        assertTrue(Defringe.apply(px, 80, 80) > 0)
        assertEquals(0, px[17 * 80 + 19] ushr 24)
        assertEquals(0xFF, px[40 * 80 + 40] ushr 24)
    }

    @Test fun `no toca un cuello blanco en el centro de la prenda`() {
        val px = IntArray(80 * 80) { i ->
            val x = i % 80; val y = i / 80
            when {
                x !in 10 until 70 || y !in 10 until 70 -> 0
                x in 34..45 && y in 14..24 -> white
                else -> navy
            }
        }
        Defringe.apply(px, 80, 80)
        assertEquals(0xFF, px[18 * 80 + 40] ushr 24)
    }
}
