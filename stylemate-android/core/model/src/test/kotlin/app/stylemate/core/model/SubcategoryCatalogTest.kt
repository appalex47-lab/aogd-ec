package app.stylemate.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class SubcategoryCatalogTest {
    private val catalog = SubcategoryCatalog.fromResources()

    @Test fun `carga las 113 subcategorias de la version 1_0_0`() {
        assertEquals("1.0.0", catalog.version)
        assertEquals(113, catalog.items.size)
    }

    @Test fun `todas las categorias de prenda tienen subcategorias`() {
        GarmentCategory.entries.forEach { assertTrue(catalog.forCategory(it).isNotEmpty(), it.name) }
        AccessoryCategory.entries.forEach { assertTrue(catalog.forAccessory(it).isNotEmpty(), it.name) }
    }

    @Test fun `rangos validos`() {
        catalog.items.forEach {
            assertTrue(it.defaultFormality in 1..5, "${it.code} formalidad")
            assertTrue(it.warmth in 0..3, "${it.code} abrigo")
        }
    }

    @Test fun `categorias del catalogo existen en los enums`() {
        val garmentCats = GarmentCategory.entries.map { it.name }.toSet()
        val accCats = AccessoryCategory.entries.map { it.name }.toSet()
        catalog.items.forEach {
            when (it.kind) {
                "GARMENT" -> assertTrue(it.category in garmentCats, it.code)
                "ACCESSORY" -> assertTrue(it.category in accCats, it.code)
                else -> error("kind inválido en ${it.code}")
            }
        }
    }

    @Test fun `los tenis minimalistas habilitan la excepcion smart casual`() {
        val sub = assertNotNull(catalog["SNEAKERS_MINIMAL"])
        assertTrue("minimal_sneaker" in sub.tags)
        assertEquals(3, catalog.inferredFormality("SNEAKERS_MINIMAL"))
    }

    @Test fun `jeans oscuros son formalidad 3 y jeans normales 2`() {
        assertEquals(3, catalog.inferredFormality("JEANS_DARK"))
        assertEquals(2, catalog.inferredFormality("JEANS"))
        assertEquals(null, catalog.inferredFormality("NO_EXISTE"))
        assertEquals(null, catalog.inferredFormality(null))
    }
}
