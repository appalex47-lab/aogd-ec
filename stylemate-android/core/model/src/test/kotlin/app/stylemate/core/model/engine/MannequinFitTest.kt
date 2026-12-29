package app.stylemate.core.model.engine

import app.stylemate.core.model.Fit
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class MannequinFitTest {
    private fun fitted(p: Piece, f: Fit?) = p.copy(fit = f)
    private fun slotOf(p: Piece, build: Float = 1f) = MannequinLayout.plan(listOf(p), { true }, build = build).placed.single().slot

    @Test fun `una prenda oversize ocupa mas ancho que una slim y las dos siguen centradas`() {
        val tee = top("t", "TSHIRT", C.BLUE)
        val slim = slotOf(fitted(tee, Fit.SLIM)); val reg = slotOf(fitted(tee, Fit.REGULAR)); val over = slotOf(fitted(tee, Fit.OVERSIZE))
        assertTrue(slim.w < reg.w && reg.w < over.w)
        listOf(slim, reg, over).forEach { assertEquals(0.5f, it.x + it.w / 2, 1e-4f); assertTrue(it.x >= 0f && it.right <= 1f) }
        assertEquals(reg.h, over.h, 1e-4f)   // el corte cambia el ancho, nunca el largo
    }

    @Test fun `un pantalon recto es mas ancho que uno ajustado`() {
        val jeans = bottom("b", "JEANS", C.DENIM)
        assertTrue(slotOf(fitted(jeans, Fit.SLIM)).w < slotOf(fitted(jeans, Fit.RELAXED)).w)
    }

    @Test fun `el calzado va detras del pantalon para que el dobladillo cubra la caña`() {
        val plan = MannequinLayout.plan(listOf(bottom("b", "JEANS", C.DENIM), shoes("s", "SNEAKERS_CASUAL", C.WHITE)), { true })
        assertEquals(listOf("s", "b"), plan.placed.map { it.piece.id })
        val shoe = plan.placed.first().slot; val pants = plan.placed.last().slot
        assertTrue(pants.bottom > shoe.y && pants.bottom < shoe.bottom, "el pantalon debe traslapar solo la parte alta del zapato")
    }

    @Test fun `la complexion ensancha el cuerpo y las prendas, sin cambiar el largo`() {
        val g1 = FigureGeometry.of(BodyShape.NEUTRAL, BodyBuild.SLIM); val g2 = FigureGeometry.of(BodyShape.NEUTRAL, BodyBuild.BROAD)
        assertTrue(g1.hipHalf < g2.hipHalf && g1.shoulderHalf < g2.shoulderHalf)
        val tee = top("t", "TSHIRT", C.BLUE)
        val a = slotOf(tee, BodyBuild.SLIM.widthFactor); val b = slotOf(tee, BodyBuild.BROAD.widthFactor)
        assertTrue(a.w < b.w); assertEquals(a.h, b.h, 1e-4f)
        // el cuerpo más ancho sigue cabiendo dentro de la zona de la prenda (no asoma por los lados)
        assertTrue(g2.shoulderHalf * 2 <= b.w)
    }

    @Test fun `la figura guardada sin complexion se sigue leyendo`() {
        assertEquals(BodyBuild.REGULAR, FigureCodec.decode("FEMININE|2|LONG|3").build)
        val s = FigureSpec(BodyShape.MASCULINE, 1, HairStyle.SHORT, 2, BodyBuild.BROAD)
        assertEquals(s, FigureCodec.decode(FigureCodec.encode(s)))
    }

    @Test fun `la zona del pantalon cubre el ancho de la cadera de cualquier complexion`() {
        for (body in BodyShape.entries) for (b in BodyBuild.entries) {
            val hip = FigureGeometry.of(body, b).hipHalf * 2
            val w = slotOf(fitted(bottom("b", "JEANS", C.DENIM), Fit.SLIM), b.widthFactor).w
            assertTrue(w >= hip - 0.03f, "pantalon slim demasiado angosto para $body/$b: $w < $hip")
        }
    }
}
