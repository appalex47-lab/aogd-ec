package app.stylemate.core.model.engine

import app.stylemate.core.model.AccessoryCategory
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class FlatLayLayoutTest {
    private fun p(id: String, role: Role, acc: AccessoryCategory? = null) = Piece(id = id, role = role, accessory = acc, name = id)

    private val outfit = listOf(
        p("top", Role.TOP), p("out", Role.OUTERWEAR), p("bot", Role.BOTTOM), p("shoe", Role.FOOTWEAR),
        p("bag", Role.ACCESSORY, AccessoryCategory.BAG), p("watch", Role.ACCESSORY, AccessoryCategory.WATCH),
    )

    @Test fun noPieceEverLeavesTheCanvasEvenRotatedAndInAnyCombination() {
        val accs = listOf(AccessoryCategory.BAG, AccessoryCategory.BACKPACK, AccessoryCategory.WATCH, AccessoryCategory.BELT, AccessoryCategory.SCARF,
            AccessoryCategory.GLASSES, AccessoryCategory.CAP, AccessoryCategory.HAT, AccessoryCategory.JEWELRY)
        val base = listOf(p("shoe", Role.FOOTWEAR))
        val sets = listOf(listOf(p("t", Role.TOP), p("b", Role.BOTTOM)), listOf(p("t", Role.TOP), p("o", Role.OUTERWEAR), p("b", Role.BOTTOM)), listOf(p("f", Role.FULL_BODY)), listOf(p("f", Role.FULL_BODY), p("o", Role.OUTERWEAR)))
        for (main in sets) for (outerOn in listOf(true, false)) {
            val all = main + base + accs.mapIndexed { i, a -> p("a$i", Role.ACCESSORY, a) } + p("j2", Role.ACCESSORY, null)
            for (pl in FlatLayLayout.plan(all, outerOn).placed) {
                val (l, t, r, b) = pl.slot.rotatedBounds
                val e = 0.0001f
                assertTrue(l >= -e && t >= -e && r <= 1f + e && b <= FlatLayLayout.HEIGHT + e, "${pl.piece.id} fuera: $l,$t,$r,$b")
            }
        }
    }

    @Test fun everyPieceStaysInsideTheCanvas() {
        for (pl in FlatLayLayout.plan(outfit).placed) {
            assertTrue(pl.slot.x >= 0f && pl.slot.right <= 1f, "${pl.piece.id} x")
            assertTrue(pl.slot.y >= 0f && pl.slot.bottom <= FlatLayLayout.HEIGHT, "${pl.piece.id} y")
        }
    }

    @Test fun deterministicAndAllPlaced() {
        val a = FlatLayLayout.plan(outfit).placed.map { it.piece.id to it.slot }
        assertEquals(a, FlatLayLayout.plan(outfit.reversed()).placed.map { it.piece.id to it.slot }.sortedBy { (id, _) -> a.indexOfFirst { it.first == id } })
        assertEquals(outfit.size, a.size)
    }

    @Test fun outerwearOnTopOfTopAndBottomOnTheLeftTopOnTheRight() {
        val m = FlatLayLayout.plan(outfit).placed.associateBy { it.piece.id }
        assertTrue(m.getValue("out").slot.bottom <= m.getValue("top").slot.y + 0.05f)
        assertTrue(m.getValue("bot").slot.x < m.getValue("top").slot.x)
        assertTrue(m.getValue("shoe").slot.y > m.getValue("bot").slot.y)
    }

    @Test fun withOuterwearNoPieceOverlapsAnother() {
        val l = FlatLayLayout.plan(outfit).placed
        fun overlap(a: FlatSlot, b: FlatSlot) = a.x < b.right - 0.001f && b.x < a.right - 0.001f && a.y < b.bottom - 0.001f && b.y < a.bottom - 0.001f
        for (i in l.indices) for (j in i + 1 until l.size) assertTrue(!overlap(l[i].slot, l[j].slot), "${l[i].piece.id} vs ${l[j].piece.id}")
    }

    @Test fun hidingOuterwearOmitsIt() {
        assertTrue(FlatLayLayout.plan(outfit, showOuterwear = false).placed.none { it.piece.id == "out" })
    }

    @Test fun mainPiecesDoNotOverlapAccessories() {
        val ids = setOf("bot", "shoe", "bag")
        val s = FlatLayLayout.plan(outfit).placed.filter { it.piece.id in ids }.associate { it.piece.id to it.slot }
        fun overlap(a: FlatSlot, b: FlatSlot) = a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom
        assertTrue(!overlap(s.getValue("bot"), s.getValue("bag")))
        assertTrue(!overlap(s.getValue("shoe"), s.getValue("bag")))
    }

    private val allAcc = listOf(AccessoryCategory.BAG, AccessoryCategory.BACKPACK, AccessoryCategory.WATCH, AccessoryCategory.BELT, AccessoryCategory.SCARF,
        AccessoryCategory.GLASSES, AccessoryCategory.CAP, AccessoryCategory.HAT, AccessoryCategory.JEWELRY, AccessoryCategory.JEWELRY, AccessoryCategory.JEWELRY)

    @Test fun neverMoreThanSixAccessoriesAndOmittedAreReported() {
        val accs = allAcc.mapIndexed { i, a -> p("a$i", Role.ACCESSORY, a) }
        for (withOuter in listOf(false, true)) {
            val main = listOf(p("t", Role.TOP), p("b", Role.BOTTOM), p("s", Role.FOOTWEAR)) + if (withOuter) listOf(p("o", Role.OUTERWEAR)) else emptyList()
            val plan = FlatLayLayout.plan(main + accs)
            assertEquals(FlatLayLayout.MAX_ACCESSORIES, plan.placed.count { it.piece.role == Role.ACCESSORY })
            assertEquals(accs.size - FlatLayLayout.MAX_ACCESSORIES, plan.omitted.size)
            // lo más importante se conserva: bolsa, reloj, cinturón, lentes
            val ids = plan.placed.map { it.piece.id }
            assertTrue("a0" in ids && "a2" in ids && "a3" in ids && "a5" in ids)
            fun overlap(a: FlatSlot, b: FlatSlot) = a.x < b.right - 0.001f && b.x < a.right - 0.001f && a.y < b.bottom - 0.001f && b.y < a.bottom - 0.001f
            for (i in plan.placed.indices) for (j in i + 1 until plan.placed.size) assertTrue(!overlap(plan.placed[i].slot, plan.placed[j].slot), "${plan.placed[i].piece.id} vs ${plan.placed[j].piece.id}")
        }
    }

    @Test fun bagAndBackpackDoNotShareTheCanvas() {
        val plan = FlatLayLayout.plan(listOf(p("t", Role.TOP), p("b", Role.BOTTOM), p("s", Role.FOOTWEAR), p("bag", Role.ACCESSORY, AccessoryCategory.BAG), p("bp", Role.ACCESSORY, AccessoryCategory.BACKPACK)))
        assertEquals(1, plan.placed.count { it.piece.role == Role.ACCESSORY })
        assertEquals(1, plan.omitted.size)
    }

    @Test fun fewAccessoriesGoInOneCenteredRowBelowTheClothes() {
        for (withOuter in listOf(false, true)) for (n in 1..FlatLayLayout.CENTERED_MAX) {
            val main = listOf(p("t", Role.TOP), p("b", Role.BOTTOM), p("s", Role.FOOTWEAR)) + if (withOuter) listOf(p("o", Role.OUTERWEAR)) else emptyList()
            val cats = listOf(AccessoryCategory.WATCH, AccessoryCategory.BELT, AccessoryCategory.GLASSES).take(n)
            val plan = FlatLayLayout.plan(main + cats.mapIndexed { i, c -> p("a$i", Role.ACCESSORY, c) })
            val acc = plan.placed.filter { it.piece.role == Role.ACCESSORY }.map { it.slot }
            assertEquals(n, acc.size)
            assertEquals(1, acc.map { it.y }.distinct().size, "misma fila")
            val left = acc.minOf { it.x }; val right = acc.maxOf { it.right }
            assertTrue(kotlin.math.abs(left - (1f - right)) < 0.002f, "centrada")
            val clothesBottom = plan.placed.filter { it.piece.role != Role.ACCESSORY }.maxOf { it.slot.bottom }
            assertTrue(acc.all { it.y >= clothesBottom - 0.001f }, "debajo de las prendas")
        }
    }
}
