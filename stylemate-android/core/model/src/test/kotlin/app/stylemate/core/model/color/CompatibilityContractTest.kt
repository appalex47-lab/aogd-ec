package app.stylemate.core.model.color

import app.stylemate.core.model.Attr
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.SampleWardrobe
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.engine.Occasion
import app.stylemate.core.model.engine.OutfitEngine
import app.stylemate.core.model.engine.PieceFactory
import app.stylemate.core.model.engine.StyleProfile
import app.stylemate.core.model.engine.StyleRequest
import app.stylemate.core.model.engine.Weather
import app.stylemate.core.model.photo.GarmentAnalysis
import app.stylemate.core.model.photo.GarmentAnalyzer
import app.stylemate.core.model.photo.Pixels
import java.util.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

/**
 * Contrato de compatibilidad con el generador (C1): el atributo que consume `Piece`/`Harmony` sigue siendo un color
 * de la paleta (como antes de C1) y la medición precisa vive aparte, en `ColorDetection`.
 */
class CompatibilityContractTest {
    private fun image(rgb: Int, seed: Long): Pixels {
        val r = Random(seed); val w = 120; val h = 120
        return Pixels(w, h, IntArray(w * h) { i ->
            val x = i % w; val y = i / w
            if (x !in 15 until w - 15 || y !in 10 until h - 10) 0 else {
                val k = 0.9 + 0.1 * x / w
                fun ch(s: Int) = ((((rgb shr s) and 0xFF) * k) + r.nextInt(5) - 2).toInt().coerceIn(0, 255)
                (0xFF shl 24) or (ch(16) shl 16) or (ch(8) shl 8) or ch(0)
            }
        })
    }

    @Test fun `una foto con un color de la paleta devuelve ese color de compatibilidad`() {
        var ok = 0
        for (c in NamedColors.all) if (GarmentAnalyzer.analyze(image(c.rgb, c.rgb.toLong()), true)!!.primaryRgb == c.rgb) ok++
        // Gris claro y Plateado son casi idénticos: se tolera una confusión entre vecinos.
        assertTrue(ok >= NamedColors.all.size - 1, "$ok/${NamedColors.all.size}")
    }

    @Test fun `con el mismo RGB de entrada la asignacion de compatibilidad es la regla historica`() {
        // Regla histórica (oráculo independiente): color nombrado más cercano por ΔE76 en CIELAB D65, primero gana en empate.
        fun oracle(rgb: Int) = NamedColors.all.minBy { app.stylemate.core.model.ColorLab.deltaE76(app.stylemate.core.model.ColorLab.rgbToLab(rgb), app.stylemate.core.model.ColorLab.rgbToLab(it.rgb)) }.rgb
        fun uniform(rgb: Int) = Pixels(100, 100, IntArray(10000) { i -> val x = i % 100; val y = i / 100; if (x in 10 until 90 && y in 10 until 90) (0xFF shl 24) or rgb else 0 })
        val rnd = Random(42)
        val inputs = List(600) { rnd.nextInt(0x1000000) } + NamedColors.all.map { it.rgb }
        for (rgb in inputs) {
            val a = GarmentAnalyzer.analyze(uniform(rgb), true)!!
            assertEquals(oracle(rgb), a.primaryRgb, "entrada=${rgb.toString(16)}")
            assertEquals(rgb, a.measuredRgb) // imagen uniforme: la medición es exacta
        }
    }

    @Test fun `el atributo propuesto es de la paleta y la medicion guardada es distinta y precisa`() {
        val custom = 0x6B8E4A
        val found = GarmentAnalyzer.analyze(image(custom, 7), true)!!
        val g = ColorDetectionRules.apply(Garment(id = "g", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1), found, 5)
        val attr = g.primaryColor.value!!
        assertTrue(NamedColors.all.any { it.rgb == attr }, "el atributo ${attr.toString(16)} debe ser un color de la paleta")
        assertEquals(found.primaryRgb, attr)
        assertNotEquals(attr, found.toDetection().primary.rgb) // la medición no es el color de paleta
        assertTrue(app.stylemate.core.model.ColorLab.deltaE76(app.stylemate.core.model.ColorLab.rgbToLab(found.toDetection().primary.rgb), app.stylemate.core.model.ColorLab.rgbToLab(custom)) < 6.0)
    }

    @Test fun `el generador produce exactamente lo mismo con colores de compatibilidad que con la paleta directa`() {
        val catalog = SubcategoryCatalog.fromResources()
        val garments = SampleWardrobe.garments(1L)
        // Armario A: color de cada prenda = su color de compatibilidad tras detectarlo en una foto.
        val viaDetection = garments.map { g ->
            val rgb = g.primaryColor.value ?: return@map g
            val a = GarmentAnalyzer.analyze(image(rgb, g.id.hashCode().toLong()), true)!!
            g.copy(primaryColor = Attr.user(a.primaryRgb, 1L), secondaryColors = emptyList())
        }
        // Armario B: lo mismo, pero con ese mismo color de paleta escrito directamente.
        val direct = viaDetection.map { it.copy() }
        val accs = SampleWardrobe.accessories(1L)
        fun pieces(gs: List<Garment>) = gs.map { PieceFactory.fromGarment(it, catalog) } + accs.map { PieceFactory.fromAccessory(it) }
        for (occ in listOf(Occasion.WORK, Occasion.DATE, Occasion.PARTY)) {
            val req = StyleRequest(occ, weather = Weather(feelsLikeC = 22.0))
            val a = OutfitEngine().generate(pieces(viaDetection), StyleProfile(), req).proposals
            val b = OutfitEngine().generate(pieces(direct), StyleProfile(), req).proposals
            assertEquals(a.map { it.pieceIds to it.total }, b.map { it.pieceIds to it.total })
            assertTrue(a.isNotEmpty())
        }
    }

    @Test fun `una prenda con color confirmado por el usuario no recibe el de compatibilidad`() {
        val found = GarmentAnalysis(NamedColors.all[0].rgb, "x", 0.9f, emptyList(), null, 0f, measuredRgb = 0x123456)
        val g = Garment(id = "g", category = GarmentCategory.TOP, primaryColor = Attr.user(0xABCDEF, 3), createdAt = 1, updatedAt = 1)
        assertTrue(ColorDetectionRules.apply(g, found, 9) === g)
    }
}
