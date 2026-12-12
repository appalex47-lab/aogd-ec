package app.stylemate.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class GarmentValidatorTest {
    private val catalog = SubcategoryCatalog.fromResources()
    private fun base() = Garment(id = "g1", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1)

    @Test fun `solo la categoria es obligatoria`() {
        assertTrue(GarmentValidator.validate(base(), catalog).isEmpty())
        assertTrue(base().hasMissingData)
    }

    @Test fun `composicion exige procedencia de usuario en el material`() {
        val g = base().copy(
            material = Attr.ai(Material.COTTON, 0.6f),
            composition = mapOf(Material.COTTON to 100),
        )
        assertEquals(listOf(GarmentValidator.COMPOSITION_NOT_USER), GarmentValidator.validate(g))
        val ok = g.copy(material = Attr.user(Material.COTTON, 1L))
        assertTrue(GarmentValidator.validate(ok).isEmpty())
    }

    @Test fun `composicion debe sumar 100`() {
        val g = base().copy(
            material = Attr.user(Material.BLEND, 1L),
            composition = mapOf(Material.COTTON to 60, Material.POLYESTER to 30),
        )
        assertEquals(listOf(GarmentValidator.COMPOSITION_BAD_SUM), GarmentValidator.validate(g))
    }

    @Test fun `formalidad fuera de rango se rechaza`() {
        val g = base().copy(formality = Attr.user(6, 1L))
        assertTrue(GarmentValidator.FORMALITY_OUT_OF_RANGE in GarmentValidator.validate(g))
    }

    @Test fun `la subcategoria debe pertenecer a la categoria`() {
        val ok = base().copy(subcategory = Attr.user("OXFORD_SHIRT", 1L))
        assertTrue(GarmentValidator.validate(ok, catalog).isEmpty())
        val bad = base().copy(subcategory = Attr.user("JEANS", 1L))
        assertEquals(listOf(GarmentValidator.SUBCATEGORY_WRONG_CATEGORY), GarmentValidator.validate(bad, catalog))
        val unknown = base().copy(subcategory = Attr.user("NOPE", 1L))
        assertEquals(listOf(GarmentValidator.SUBCATEGORY_WRONG_CATEGORY), GarmentValidator.validate(unknown, catalog))
    }

    @Test fun `miniatura y foto principal`() {
        val g = base().copy(photos = listOf(
            ItemPhoto("p1", PhotoKind.THUMBNAIL, "t.webp", isPrimary = true),
            ItemPhoto("p2", PhotoKind.ORIGINAL, "o.jpg", isPrimary = true),
        ))
        assertEquals("o.jpg", g.primaryPhoto?.relativePath)
        assertEquals("t.webp", g.thumbnail?.relativePath)
    }
}
