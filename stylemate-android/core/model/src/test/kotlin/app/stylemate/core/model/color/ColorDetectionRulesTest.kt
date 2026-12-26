package app.stylemate.core.model.color

import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.AccessoryForm
import app.stylemate.core.model.Attr
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.GarmentEditor
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Source
import app.stylemate.core.model.photo.GarmentAnalysis
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertSame
import kotlin.test.assertTrue

/** I-03 aplicada a la detección cromática: la IA solo sugiere y nunca pisa lo que decidió la persona. */
class ColorDetectionRulesTest {
    private fun found(rgb: Int, conf: Float = 0.9f, pattern: Pattern? = Pattern.SOLID, pconf: Float = 0.8f) =
        GarmentAnalysis(rgb, "x", conf, emptyList(), pattern, pconf)
    private fun blank() = Garment(id = "g", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1)

    @Test fun `prenda vacia recibe sugerencia con procedencia IA y color sin redondear`() {
        val g = ColorDetectionRules.apply(blank(), found(0x6B8E4A), 5)
        assertEquals(0x6B8E4A, g.primaryColor.value)
        assertEquals(Source.AI, g.primaryColor.source)
        assertEquals(0.9f, g.primaryColor.confidence)
        assertEquals(Pattern.SOLID, g.pattern.value)
    }

    @Test fun `confianza baja no sugiere`() {
        val g = ColorDetectionRules.apply(blank(), found(0x6B8E4A, conf = 0.3f, pattern = Pattern.STRIPES, pconf = 0.3f), 5)
        assertNull(g.primaryColor.value); assertNull(g.pattern.value)
    }

    @Test fun `color confirmado por el usuario no se sobrescribe`() {
        val g = blank().copy(primaryColor = Attr.user(0x1F2A44, 3), pattern = Attr.user(Pattern.STRIPES, 3))
        val after = ColorDetectionRules.apply(g, found(0xC62828), 9)
        assertSame(g, after)
    }

    @Test fun `quitar el color tambien es una decision del usuario`() {
        val g = blank().copy(primaryColor = Attr.userUnknown(3))
        assertSame(g, ColorDetectionRules.apply(g, found(0xC62828, pattern = null), 9).let { if (it.primaryColor == g.primaryColor) g else it })
    }

    @Test fun `la correccion manual de una sugerencia de IA pasa a USER y gana a la siguiente deteccion`() {
        val ai = ColorDetectionRules.apply(blank(), found(0x6B8E4A), 5)
        val edited = GarmentEditor.apply(ai, GarmentEditor.formOf(ai).copy(primaryColor = 0x123456), "g", 20)
        assertEquals(Source.USER, edited.primaryColor.source)
        val again = ColorDetectionRules.apply(edited, found(0xC62828), 30)
        assertEquals(0x123456, again.primaryColor.value)
    }

    @Test fun `una sugerencia de IA no tocada sigue siendo IA y puede refinarse`() {
        val ai = ColorDetectionRules.apply(blank(), found(0x6B8E4A), 5)
        val saved = GarmentEditor.apply(ai, GarmentEditor.formOf(ai), "g", 20) // el usuario guarda sin tocar el color
        assertEquals(Source.AI, saved.primaryColor.source)
    }

    // --- accesorios ---
    @Test fun `accesorio sin color recibe IA con confianza`() {
        val a = ColorDetectionRules.apply(Accessory("a", AccessoryCategory.WATCH, createdAt = 1, updatedAt = 1), found(0xB08D57), 5)
        assertEquals(0xB08D57, a.primaryColor); assertEquals(Source.AI, a.colorSource); assertEquals(0.9f, a.colorConfidence)
    }

    @Test fun `accesorio con color del usuario no se toca`() {
        val a = Accessory("a", AccessoryCategory.BELT, primaryColor = 0x333333, createdAt = 1, updatedAt = 1)
        assertEquals(Source.USER, a.colorSource) // un color existente sin procedencia es del usuario
        assertSame(a, ColorDetectionRules.apply(a, found(0xC62828), 9))
    }

    @Test fun `corregir el color de un accesorio sugerido lo vuelve del usuario`() {
        val ai = ColorDetectionRules.apply(Accessory("a", AccessoryCategory.BAG, createdAt = 1, updatedAt = 1), found(0xB08D57), 5)
        val fixed = AccessoryForm.of(ai).copy(primaryColor = 0x222222).applyTo(ai, "a", 20)
        assertEquals(Source.USER, fixed.colorSource); assertNull(fixed.colorConfidence)
        assertSame(fixed, ColorDetectionRules.apply(fixed, found(0xC62828), 30))
    }

    @Test fun `guardar el formulario sin tocar el color conserva la procedencia IA`() {
        val ai = ColorDetectionRules.apply(Accessory("a", AccessoryCategory.BAG, createdAt = 1, updatedAt = 1), found(0xB08D57), 5)
        val saved = AccessoryForm.of(ai).applyTo(ai, "a", 20)
        assertEquals(Source.AI, saved.colorSource)
    }

    @Test fun `quitar el color de un accesorio lo deja desconocido`() {
        val a = Accessory("a", AccessoryCategory.BELT, primaryColor = 0x333333, createdAt = 1, updatedAt = 1)
        val cleared = AccessoryForm.of(a).copy(primaryColor = null).applyTo(a, "a", 20)
        assertEquals(Source.UNKNOWN, cleared.colorSource)
    }

    // --- códec ---
    @Test fun `codec de secundarios ida y vuelta`() {
        val list = listOf(ColorShare(0x6B8E4A, 0.4), ColorShare(0xF2EDE0, 0.2))
        val back = ColorDetectionCodec.decode(ColorDetectionCodec.encode(list))
        assertEquals(list.map { it.rgb }, back.map { it.rgb })
        assertTrue(back.zip(list).all { (a, b) -> kotlin.math.abs(a.share - b.share) < 1e-4 })
        assertTrue(ColorDetectionCodec.decode("").isEmpty()); assertTrue(ColorDetectionCodec.decode(null).isEmpty())
        assertTrue(ColorDetectionCodec.decode("basura;1:x").isEmpty())
    }
}
