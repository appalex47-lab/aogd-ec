package app.stylemate.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertSame
import kotlin.test.assertTrue

class AttrTest {
    @Test fun `USER exige valor y confirmedAt`() {
        assertFailsWith<IllegalArgumentException> { Attr(null, Source.USER, null, 1L) }
        assertFailsWith<IllegalArgumentException> { Attr("x", Source.USER, null, null) }
    }

    @Test fun `AI exige confianza y no lleva confirmedAt`() {
        assertFailsWith<IllegalArgumentException> { Attr("x", Source.AI, null, null) }
        assertFailsWith<IllegalArgumentException> { Attr("x", Source.AI, 1.5f, null) }
        assertFailsWith<IllegalArgumentException> { Attr("x", Source.AI, 0.5f, 10L) }
    }

    @Test fun `UNKNOWN no lleva valor`() {
        assertFailsWith<IllegalArgumentException> { Attr("x", Source.UNKNOWN) }
    }

    @Test fun `la edicion del usuario manda sobre la IA`() {
        val ai = Attr.ai(Material.COTTON, 0.4f)
        val edited = ai.editedByUser(Material.LINEN, now = 100L)
        assertEquals(Source.USER, edited.source)
        assertEquals(Material.LINEN, edited.value)
        // Una sugerencia posterior no la pisa (I-03).
        assertSame(edited, edited.withAiSuggestion(Material.WOOL, 0.99f))
    }

    @Test fun `editar sin cambiar el valor conserva la procedencia`() {
        val ai = Attr.ai(Pattern.STRIPES, 0.8f)
        assertSame(ai, ai.editedByUser(Pattern.STRIPES, 5L))
        val unknown: Attr<Pattern> = Attr.unknown()
        assertSame(unknown, unknown.editedByUser(null, 5L))
    }

    @Test fun `marcar No se bloquea las sugerencias automaticas`() {
        val ai = Attr.ai(Material.COTTON, 0.6f)
        val unknownByUser = ai.editedByUser(null, now = 7L)
        assertEquals(Source.UNKNOWN, unknownByUser.source)
        assertTrue(unknownByUser.lockedByUser)
        assertFalse(unknownByUser.isKnown)
        assertSame(unknownByUser, unknownByUser.withAiSuggestion(Material.WOOL, 0.9f))
    }

    @Test fun `aceptar una sugerencia la convierte en USER`() {
        val confirmed = Attr.ai(Fit.SLIM, 0.7f).confirmedByUser(50L)
        assertEquals(Source.USER, confirmed.source)
        assertEquals(50L, confirmed.confirmedAt)
    }

    @Test fun `una sugerencia nueva reemplaza a otra IA no confirmada`() {
        val first = Attr.ai(Fit.SLIM, 0.5f)
        val second = first.withAiSuggestion(Fit.REGULAR, 0.9f)
        assertEquals(Fit.REGULAR, second.value)
        assertEquals(Source.AI, second.source)
    }
}
