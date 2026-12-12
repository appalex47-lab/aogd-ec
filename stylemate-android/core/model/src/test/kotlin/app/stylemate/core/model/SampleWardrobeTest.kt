package app.stylemate.core.model

import app.stylemate.core.model.engine.OutfitEngine
import app.stylemate.core.model.engine.Occasion
import app.stylemate.core.model.engine.PieceFactory
import app.stylemate.core.model.engine.StyleProfile
import app.stylemate.core.model.engine.StyleRequest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class SampleWardrobeTest {
    private val catalog = SubcategoryCatalog.fromResources()
    private val now = 1_700_000_000_000L
    private val garments = SampleWardrobe.garments(now)
    private val accessories = SampleWardrobe.accessories(now)

    @Test fun `todas las prendas de ejemplo son validas contra el catalogo`() {
        garments.forEach { assertEquals(emptyList(), GarmentValidator.validate(it, catalog), it.name) }
    }

    @Test fun `los ids son unicos y reconocibles como ejemplo`() {
        val ids = garments.map { it.id } + accessories.map { it.id }
        assertEquals(ids.size, ids.toSet().size)
        assertTrue(ids.all { SampleWardrobe.isSample(it) })
    }

    @Test fun `cubre las variables que usa el motor`() {
        assertEquals(GarmentCategory.entries.toSet(), garments.map { it.category }.toSet())
        assertEquals(setOf(1, 2, 3, 4, 5), garments.mapNotNull { it.formality.value }.toSet())
        assertTrue(garments.mapNotNull { it.pattern.value }.toSet().size >= 4)
        assertEquals(Season.entries.toSet(), garments.flatMap { it.seasons.value.orEmpty() }.toSet())
        assertTrue(garments.any { it.hasMissingData }); assertTrue(garments.any { it.availability != Availability.AVAILABLE })
        assertTrue(garments.any { it.isFavorite })
        assertEquals(AccessoryCategory.entries.toSet(), accessories.map { it.category }.toSet())
    }

    @Test fun `el motor arma propuestas para las ocasiones comunes con el armario de ejemplo`() {
        val pieces = garments.map { PieceFactory.fromGarment(it, catalog) } + accessories.map { PieceFactory.fromAccessory(it) }
        val engine = OutfitEngine()
        for (o in listOf(Occasion.OFFICE, Occasion.CASUAL_OUTING, Occasion.DATE, Occasion.EVERYDAY, Occasion.WEDDING, Occasion.SPORT)) {
            val r = engine.generate(pieces, StyleProfile(), StyleRequest(occasion = o))
            println("PROBE ${o.name}: ${r.proposals.size} propuestas")
            assertTrue(r.proposals.isNotEmpty() || o == Occasion.SPORT, "Sin propuestas para ${o.name}: ${r.limitations}")
        }
    }
}
