package app.stylemate.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class GarmentEditorTest {
    private val catalog = SubcategoryCatalog.fromResources()

    @Test fun `una prenda nueva solo necesita categoria`() {
        val form = GarmentForm(category = GarmentCategory.TOP)
        assertTrue(form.canSave)
        val g = GarmentEditor.apply(null, form, "g1", now = 10)
        assertEquals(Source.UNKNOWN, g.material.source)
        assertTrue(GarmentValidator.validate(g, catalog).isEmpty())
        assertFalse(GarmentForm().canSave)
        assertFailsWith<IllegalArgumentException> { GarmentEditor.apply(null, GarmentForm(), "g1", 10) }
    }

    @Test fun `lo que el usuario llena queda como USER`() {
        val form = GarmentForm(
            category = GarmentCategory.TOP, subcategory = "OXFORD_SHIRT", primaryColor = 0x1F2A44,
            pattern = Pattern.SOLID, material = Material.COTTON, formality = 3, seasons = setOf(Season.MILD),
        )
        val g = GarmentEditor.apply(null, form, "g1", now = 10)
        assertEquals(Source.USER, g.primaryColor.source)
        assertEquals(Source.USER, g.material.source)
        assertEquals(setOf(Season.MILD), g.seasons.value)
        assertTrue(GarmentValidator.validate(g, catalog).isEmpty())
    }

    @Test fun `editar conserva la sugerencia de IA no tocada y la corrige si se cambia`() {
        val base = Garment(
            id = "g1", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1,
            pattern = Attr.ai(Pattern.STRIPES, 0.8f), fit = Attr.ai(Fit.SLIM, 0.6f),
        )
        val form = GarmentEditor.formOf(base).copy(fit = Fit.REGULAR) // solo cambia el ajuste
        val g = GarmentEditor.apply(base, form, "g1", now = 99)
        assertEquals(Source.AI, g.pattern.source)          // no tocado: sigue siendo sugerencia
        assertEquals(Source.USER, g.fit.source)            // corregido: manda el usuario
        assertEquals(Fit.REGULAR, g.fit.value)
        assertEquals(1L, g.createdAt)
        assertEquals(99L, g.updatedAt)
    }

    @Test fun `marcar No se bloquea el campo`() {
        val base = Garment(id = "g1", category = GarmentCategory.BOTTOM, createdAt = 1, updatedAt = 1, material = Attr.ai(Material.DENIM, 0.5f))
        val g = GarmentEditor.apply(base, GarmentEditor.formOf(base).copy(material = null), "g1", now = 5)
        assertEquals(Source.UNKNOWN, g.material.source)
        assertTrue(g.material.lockedByUser)
        assertNull(g.material.value)
    }

    @Test fun `la composicion se descarta si el material deja de ser del usuario`() {
        val base = Garment(
            id = "g1", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1,
            material = Attr.user(Material.BLEND, 1L), composition = mapOf(Material.COTTON to 60, Material.POLYESTER to 40),
        )
        val kept = GarmentEditor.apply(base, GarmentEditor.formOf(base), "g1", 2)
        assertEquals(base.composition, kept.composition)
        val dropped = GarmentEditor.apply(base, GarmentEditor.formOf(base).copy(material = null), "g1", 3)
        assertNull(dropped.composition)
        assertTrue(GarmentValidator.validate(dropped).isEmpty())
    }

    @Test fun `cambiar de categoria descarta la subcategoria incompatible`() {
        val base = Garment(id = "g1", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1, subcategory = Attr.user("OXFORD_SHIRT", 1L))
        // El formulario cambia la categoría pero conserva por error la subcategoría anterior.
        val form = GarmentEditor.formOf(base).copy(category = GarmentCategory.BOTTOM, subcategory = "OXFORD_SHIRT")
        val g = GarmentEditor.apply(base, form, "g1", 5)
        assertEquals(GarmentCategory.BOTTOM, g.category)
        assertTrue(GarmentValidator.validate(g, catalog).isEmpty(), "no debe quedar una subcategoría de otra categoría")
    }
}
