package app.stylemate.core.model.engine

import app.stylemate.core.model.engine.HomeOutfits.Candidate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class HomeOutfitsTest {
    private fun c(id: String, fav: Boolean = false, total: Double = 0.7, at: Long = 1, items: Int = 4, avail: Int = items) = Candidate(id, fav, total, at, items, avail)

    @Test fun favoriteBeatsHigherScore() {
        assertEquals("fav", HomeOutfits.featured(listOf(c("a", total = 0.95), c("fav", fav = true, total = 0.6)))?.id)
    }

    @Test fun amongNonFavoritesBestScoreThenMostRecent() {
        assertEquals("b", HomeOutfits.featured(listOf(c("a", total = 0.7, at = 5), c("b", total = 0.9, at = 1)))?.id)
        assertEquals("new", HomeOutfits.featured(listOf(c("old", total = 0.8, at = 1), c("new", total = 0.8, at = 9)))?.id)
    }

    @Test fun incompleteOutfitsAreNeverFeatured() {
        assertNull(HomeOutfits.featured(listOf(c("x", fav = true, items = 4, avail = 3), c("y", items = 1))))
        assertNull(HomeOutfits.featured(emptyList()))
    }

    @Test fun recentIsNewestFirstWithoutTheFeaturedOne() {
        val l = listOf(c("a", at = 1), c("b", at = 5), c("c", at = 3), c("d", at = 4), c("e", at = 2), c("f", at = 6))
        assertEquals(listOf("f", "b", "d", "c"), HomeOutfits.recent(l, featuredId = null).map { it.id })
        assertEquals(listOf("b", "d", "c", "e"), HomeOutfits.recent(l, featuredId = "f").map { it.id })
    }

    @Test fun greetingByHour() {
        assertEquals("Buenos días", HomeOutfits.greeting(8)); assertEquals("Buenas tardes", HomeOutfits.greeting(15))
        assertEquals("Buenas noches", HomeOutfits.greeting(23)); assertEquals("Buenas noches", HomeOutfits.greeting(3))
    }
}
