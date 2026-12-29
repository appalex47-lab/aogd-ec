package app.stylemate.core.model.color

import kotlin.math.abs
import kotlin.test.*

/**
 * Ronda R5 de C2: la elegibilidad de un color (umbral del 4 % y desvanecimiento hasta el 7 %) se mide sobre el peso SIN tope, de modo
 * que añadir accesorios no expulsa ni «rescata» a otros por el reparto del tope. El peso que entra al puntaje sigue siendo el del tope.
 *
 * Lo que R5 NO promete (y aquí se mide, no se oculta): por encima del tope el presupuesto de masa es fijo, así que un accesorio nuevo
 * reparte la masa existente y, si el color nuevo penaliza menos que la masa que cede, la cifra puede subir. Ver C2_COLOR_HARMONY.md §18.
 */
class HarmonyCapEligibilityTest {
    private val E = ColorHarmonyEngine
    private fun it(id: String, r: HarmonyRole, rgb: Int) = HarmonyItem.fromRgb(id, r, rgb, 1f)
    private fun sc(items: List<HarmonyItem>) = E.evaluate(items).compatibility!!
    private val RED = 0xC0392B; private val GREEN = 0x27AE60; private val VIOLET = 0x8E44AD; private val YELLOW = 0xF1C40F
    private val base = listOf(it("t", HarmonyRole.TOP, 0x2457B5), it("b", HarmonyRole.BOTTOM, 0xC8A06E), it("z", HarmonyRole.FOOTWEAR, 0x1A1A1A))
    private val bases = listOf(
        base,
        listOf(it("t", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, 0x1F2A44), it("z", HarmonyRole.FOOTWEAR, 0x5C3A21)),
        listOf(it("t", HarmonyRole.TOP, 0x6F9BD6), it("b", HarmonyRole.BOTTOM, 0x1F2A5C), it("z", HarmonyRole.FOOTWEAR, 0xF5F5F5)),
        listOf(it("t", HarmonyRole.TOP, 0xD9C7A8), it("b", HarmonyRole.BOTTOM, 0x6F4E37), it("z", HarmonyRole.FOOTWEAR, 0x3B2418)),
    )
    private fun colorsOf(r: HarmonyResult, id: String) = r.items.first { t -> t.id == id }.colors
    private fun used(r: HarmonyResult, id: String) = colorsOf(r, id).all { c -> c.status == ColorStatus.USED }
    private fun accEffective(r: HarmonyResult) = r.items.filter { t -> t.role.isAccessory }.sumOf { t -> t.colors.sumOf { c -> c.effectiveWeight } }

    // ------------------------------------------------ 1. Uno a cuatro accesorios conflictivos
    @Test fun uno_a_cuatro_conflictivos_ningunoSaleDelCalculo() {
        val acc = listOf(it("x1", HarmonyRole.BELT, RED), it("x2", HarmonyRole.BAG, GREEN), it("x3", HarmonyRole.SCARF, VIOLET), it("x4", HarmonyRole.HEADWEAR, YELLOW))
        val series = (0..4).map { n -> E.evaluate(base + acc.take(n)) }
        for (n in 1..4) for (a in acc.take(n)) assertTrue(used(series[n], a.id), "con $n accesorios, ${a.id} debe seguir en el cálculo")
        val expected = listOf(0.85, 0.79, 0.71, 0.75, 0.80)
        series.forEachIndexed { i, r -> assertEquals(expected[i], r.compatibility!!, 0.011, "cifra con $i conflictivos") }
        println("R5 conflictivos 0..4: " + series.joinToString(" ") { "%.2f".format(it.compatibility) })
    }

    @Test fun elCuartoAccesorioConflictivoYaNoExpulsaAlCinturonRojo() {
        // Antes de R5 (tope reparte 0.6 entre 4 accesorios) el cinturón caía a 3.5 % y se descartaba: la cifra subía a 0.83.
        val r = E.evaluate(base + listOf(it("x1", HarmonyRole.BELT, RED), it("x2", HarmonyRole.BAG, GREEN), it("x3", HarmonyRole.SCARF, VIOLET), it("x4", HarmonyRole.HEADWEAR, YELLOW)))
        assertTrue(used(r, "x1"))
        assertTrue(r.compatibility!! < 0.83 - 0.02, "el 4.º accesorio no puede volver a «curar» el conjunto por expulsar al cinturón: ${r.compatibility}")
    }

    // ------------------------------------------------ 2. Elegibilidad por zonas de peso (sin tope)
    @Test fun umbrales_pesoPorDebajoDel4_entre4y7_porEncimaDel7() {
        // Peso sin tope: reloj 0.10/2.6 = 3.8 %; cinturón 0.20/2.7 = 7.4 %; cinturón con una bolsa negra 0.20/3.05 = 6.6 %.
        val watch = E.evaluate(base + it("w", HarmonyRole.WATCH, RED))
        assertEquals(ColorStatus.DISCARDED, colorsOf(watch, "w").single().status)
        assertEquals(ExclusionReason.BELOW_MIN_WEIGHT, colorsOf(watch, "w").single().reason)
        assertEquals(0.85, watch.compatibility!!, 0.011)
        val belt = E.evaluate(base + it("x", HarmonyRole.BELT, RED))
        assertTrue(used(belt, "x")); assertEquals(0.79, belt.compatibility!!, 0.011)
        val mid = E.evaluate(base + listOf(it("x", HarmonyRole.BELT, RED), it("n", HarmonyRole.BAG, 0x1A1A1A)))
        assertTrue(used(mid, "x")); assertTrue(mid.compatibility!! in 0.79..0.85, "entre 4 % y 7 % la influencia es parcial: ${mid.compatibility}")
    }

    @Test fun laElegibilidadDeUnColorNoDependeDeLosDemasAccesorios() {
        // El cinturón rojo (7.4 % sin tope) debe seguir USED con 0..3 accesorios más de cualquier color y en cualquier cantidad.
        val extras = listOf(it("e1", HarmonyRole.BAG, 0x1A1A1A), it("e2", HarmonyRole.SCARF, GREEN), it("e3", HarmonyRole.HEADWEAR, YELLOW))
        for (n in 0..3) for (shuffled in 0 until 3) {
            val items = base + it("x", HarmonyRole.BELT, RED) + extras.take(n).shuffled(java.util.Random(shuffled.toLong()))
            assertTrue(used(E.evaluate(items), "x"), "n=$n")
        }
        // Un color por debajo del 4 % sin tope (reloj) sigue descartado aunque se quite el resto de accesorios.
        assertEquals(ColorStatus.DISCARDED, colorsOf(E.evaluate(base + it("w", HarmonyRole.WATCH, RED)), "w").single().status)
    }

    // ------------------------------------------------ 3. El tope: debajo, igual y encima
    @Test fun tope_sumaDeRolesInferior_igual_y_superior() {
        val below = E.evaluate(base + listOf(it("k1", HarmonyRole.BELT, RED), it("k2", HarmonyRole.HEADWEAR, GREEN)))                         // 0.45
        below.items.filter { t -> t.role.isAccessory }.forEach { t -> t.colors.forEach { c -> assertEquals(c.originalWeight, c.effectiveWeight, 1e-9) } }
        val equal = E.evaluate(base + listOf(it("k1", HarmonyRole.BAG, RED), it("k2", HarmonyRole.HEADWEAR, GREEN)))                           // 0.35 + 0.25 = 0.60
        equal.items.filter { t -> t.role.isAccessory }.forEach { t -> t.colors.forEach { c -> assertEquals(c.originalWeight, c.effectiveWeight, 1e-9) } }
        val over = E.evaluate(base + listOf(it("k1", HarmonyRole.BAG, RED), it("k2", HarmonyRole.HEADWEAR, GREEN), it("k3", HarmonyRole.SCARF, VIOLET))) // 0.90
        assertEquals(0.60, accEffective(over), 0.002)
        over.items.filter { t -> t.role.isAccessory }.forEach { t -> t.colors.forEach { c -> assertEquals(c.originalWeight * 0.6 / 0.9, c.effectiveWeight, 0.002) } }
    }

    @Test fun elTopeSeConservaConSeisAccesorios() {
        val six = listOf(HarmonyRole.BELT, HarmonyRole.BAG, HarmonyRole.SCARF, HarmonyRole.HEADWEAR, HarmonyRole.WATCH, HarmonyRole.JEWELRY)
            .mapIndexed { i, r -> it("s$i", r, listOf(RED, GREEN, VIOLET, YELLOW, 0xE67E22, 0x16A0A0)[i]) }
        val r = E.evaluate(base + six)
        // Reloj y joyería (0.10 cada uno, ≈ 2.6 % sin tope) quedan bajo el 4 % y se descartan con motivo; el resto reparte el tope (0.60 · 1.1/1.3).
        assertEquals(setOf("s4", "s5"), r.items.filter { t -> t.colors.all { c -> c.reason == ExclusionReason.BELOW_MIN_WEIGHT } }.map { t -> t.id }.toSet())
        assertEquals(0.60 * 1.1 / 1.3, accEffective(r), 0.003)
    }

    // ------------------------------------------------ 4. Repetidos, coordinados, neutros, pesos distintos, mismo rol
    @Test fun coloresRepetidos_sonMasaConjunta_yNoSeAgravanConMasArticulos() {
        val reds = listOf(it("r1", HarmonyRole.BELT, RED), it("r2", HarmonyRole.BAG, RED), it("r3", HarmonyRole.SCARF, RED), it("r4", HarmonyRole.HEADWEAR, RED))
        val s = (1..4).map { sc(base + reds.take(it)) }
        for (i in 1 until 4) assertTrue(s[i] <= s[i - 1] + 0.005, "más rojo repetido no puede mejorar: $s")
        assertEquals(0.79, s[0], 0.011); assertEquals(0.55, s[1], 0.011)
    }

    @Test fun accesoriosCoordinados_noPenalizan() {
        val co = listOf(it("c1", HarmonyRole.BELT, 0xC8A06E), it("c2", HarmonyRole.BAG, 0x2457B5), it("c3", HarmonyRole.SCARF, 0x2457B5), it("c4", HarmonyRole.HEADWEAR, 0xC8A06E))
        for (n in 1..4) assertEquals(0.85, sc(base + co.take(n)), 0.011, "n=$n")
    }

    @Test fun accesoriosNeutros_noPenalizanEnNingunaBase() {
        val neu = listOf(it("n1", HarmonyRole.BAG, 0x1A1A1A), it("n2", HarmonyRole.SCARF, 0x808080), it("n3", HarmonyRole.HEADWEAR, 0xF5F5F5), it("n4", HarmonyRole.BELT, 0x1A1A1A))
        for (b in bases) { val ref = sc(b); for (n in 1..4) assertTrue(sc(b + neu.take(n)) >= ref - 0.011, "n=$n base=${b.first().id}") }
    }

    @Test fun pesosVisualesDistintos_ordenCoherenteConElPesoDelRol() {
        val role = listOf(HarmonyRole.WATCH, HarmonyRole.BELT, HarmonyRole.HEADWEAR, HarmonyRole.SCARF, HarmonyRole.BAG)
        val s = role.map { sc(base + it("p", it, RED)) }
        for (i in 1 until s.size) assertTrue(s[i] <= s[i - 1] + 1e-9, "a mayor peso de rol, no menor penalización: $s")
        assertEquals(0.85, s[0], 0.011)
    }

    @Test fun variosAccesoriosDelMismoRol() {
        val twoBags = base + listOf(it("g1", HarmonyRole.BAG, RED), it("g2", HarmonyRole.BAG, GREEN))
        val rev = base + listOf(it("g2", HarmonyRole.BAG, GREEN), it("g1", HarmonyRole.BAG, RED))
        assertEquals(sc(twoBags), sc(rev), 0.0)
        assertTrue(sc(base + listOf(it("g1", HarmonyRole.BAG, RED), it("g2", HarmonyRole.BAG, RED))) <= sc(base + it("g1", HarmonyRole.BAG, RED)) + 0.005)
        val threeBelts = base + listOf(it("b1", HarmonyRole.BELT, RED), it("b2", HarmonyRole.BELT, GREEN), it("b3", HarmonyRole.BELT, VIOLET))
        val r = E.evaluate(threeBelts); assertEquals(0.60, accEffective(r), 0.003); assertTrue(r.items.filter { t -> t.role == HarmonyRole.BELT }.all { t -> used(r, t.id) })
    }

    // ------------------------------------------------ 5. Exclusión trazable, independencia del orden y determinismo
    @Test fun exclusionesTrazables() {
        val r = E.evaluate(base + listOf(it("w", HarmonyRole.WATCH, RED), it("j", HarmonyRole.JEWELRY, GREEN), it("x", HarmonyRole.BELT, VIOLET)))
        for (t in r.items) {
            for (c in t.colors) if (c.status == ColorStatus.DISCARDED) { assertNotNull(c.reason, t.id); assertEquals(0.0, c.effectiveWeight, 0.0) } else assertNull(c.reason)
            if (t.status == ItemStatus.EXCLUDED) assertTrue(t.colors.all { c -> c.status == ColorStatus.DISCARDED } && t.reason != null) else assertNull(t.reason)
        }
        assertEquals(ItemStatus.EXCLUDED, r.items.first { t -> t.id == "w" }.status)
    }

    @Test fun independienteDelOrden_conSeisAccesoriosSobreElTope() {
        val six = listOf(HarmonyRole.BELT, HarmonyRole.BAG, HarmonyRole.SCARF, HarmonyRole.HEADWEAR, HarmonyRole.WATCH, HarmonyRole.JEWELRY)
            .mapIndexed { i, r -> it("s$i", r, listOf(RED, GREEN, VIOLET, YELLOW, 0xE67E22, 0x16A0A0)[i]) }
        val ref = E.evaluate(base + six)
        val rnd = java.util.Random(5)
        repeat(100) { val r = E.evaluate((base + six).shuffled(rnd)); assertEquals(ref.compatibility, r.compatibility); assertEquals(ref.type, r.type); assertEquals(ref.explanation, r.explanation)
            assertEquals(ref.items.sortedBy { t -> t.id }.map { t -> t.colors.map { c -> c.status to c.effectiveWeight } }, r.items.sortedBy { t -> t.id }.map { t -> t.colors.map { c -> c.status to c.effectiveWeight } }) }
    }

    @Test fun deterministaEnRepeticiones() {
        val items = base + listOf(it("x1", HarmonyRole.BELT, RED), it("x2", HarmonyRole.BAG, GREEN), it("x3", HarmonyRole.SCARF, VIOLET), it("x4", HarmonyRole.HEADWEAR, YELLOW))
        val ref = E.evaluate(items); repeat(50) { assertEquals(ref, E.evaluate(items)) }
    }

    // ------------------------------------------------ 6. Muestra reproducible de 6 400 pasos
    @Test fun muestra6400Pasos_sinExclusionesInducidas_ycifrasAcotadas() {
        val pool = listOf(RED, GREEN, VIOLET, YELLOW, 0xE67E22, 0xE84393, 0x16A0A0)
        val roles = listOf(HarmonyRole.BELT, HarmonyRole.BAG, HarmonyRole.SCARF, HarmonyRole.HEADWEAR, HarmonyRole.WATCH, HarmonyRole.JEWELRY, HarmonyRole.GLASSES)
        val rnd = java.util.Random(77)
        var steps = 0; var up = 0; var down = 0; var maxUp = 0.0; var maxDown = 0.0; var newExcl = 0; var subUp = 0; var subMax = 0.0; var subSteps = 0
        for (b in bases) repeat(400) {
            val rs = roles.shuffled(rnd).take(4); val cs = (0 until 4).map { pool[rnd.nextInt(pool.size)] }
            var prev = E.evaluate(b)
            for (n in 1..4) {
                val items = (0 until n).map { i -> it("a$i", rs[i], cs[i]) }
                val r = E.evaluate(b + items); val d = (r.compatibility ?: continue) - (prev.compatibility ?: continue)
                steps++
                val discPrev = prev.items.filter { t -> t.role.isAccessory }.flatMap { t -> t.colors }.count { c -> c.status == ColorStatus.DISCARDED }
                val discNow = r.items.filter { t -> t.role.isAccessory && items.dropLast(1).any { a -> a.id == t.id } }.flatMap { t -> t.colors }.count { c -> c.status == ColorStatus.DISCARDED }
                if (discNow > discPrev) newExcl++
                if (items.sumOf { a -> a.role.weight } <= 0.6001) { subSteps++; if (d > 0.02) { subUp++; subMax = maxOf(subMax, d) } }
                if (d > 0.02) up++; if (d < -0.02) down++
                maxUp = maxOf(maxUp, d); maxDown = minOf(maxDown, d); prev = r
            }
        }
        println("R5 muestra: pasos=$steps subidas>0.02=$up (%.1f %%) bajadas>0.02=$down mayor +%.3f mayor %.3f | nuevas exclusiones=$newExcl | bajo el tope: pasos=$subSteps subidas=$subUp mayor +%.3f".format(100.0 * up / steps, maxUp, maxDown, subMax))
        assertEquals(6400, steps)
        assertEquals(0, newExcl, "añadir un accesorio no puede sacar del cálculo a otro")
        assertTrue(subMax <= 0.0201, "bajo el tope no hay redistribución: $subMax")
        assertTrue(100.0 * up / steps <= 7.5 && maxUp <= 0.135 && maxDown >= -0.27, "alcance medido: up=$up maxUp=$maxUp maxDown=$maxDown")
    }
}
