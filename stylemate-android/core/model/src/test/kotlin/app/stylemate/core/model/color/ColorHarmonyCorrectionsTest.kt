package app.stylemate.core.model.color

import app.stylemate.core.model.*
import java.util.Random
import kotlin.test.*

/** Correcciones de la auditoría independiente de C2: cada hallazgo (A1–A3, M1–M4, M6–M8, B1–B4) tiene su prueba. */
class ColorHarmonyCorrectionsTest {
    private val E = ColorHarmonyEngine
    private fun it(id: String, r: HarmonyRole, rgb: Int?, c: Float = 1f) = HarmonyItem.fromRgb(id, r, rgb, c)
    private fun cls(rgb: Int) = E.chromaClass(ColorMetrics.of(rgb))
    private fun codes(r: HarmonyResult) = (r.strengths + r.conflicts).map { it.code }

    // ====================== A2: neutros, casi neutros y cromáticos ======================
    @Test fun a2_acromaticos() {
        for (c in listOf(0xF5F5F5, 0x1A1A1A, 0x808080, 0xC0C0C0, 0xB8BCC2, 0xFAF7F0)) assertEquals(ChromaClass.NEUTRAL, cls(c), "%06X".format(c))
    }
    @Test fun a2_casiNeutros() {
        val near = mapOf(
            "beige" to 0xD9C7A8, "beige arena" to 0xCDBFA8, "beige claro" to 0xE8DCC8, "marfil" to 0xFFFFF0, "marfil 2" to 0xF2EDDC, "blanco roto" to 0xF5F0E6,
            "gris cálido" to 0xB8B09F, "gris cálido 2" to 0x9A9488, "gris frío" to 0x8C949C, "gris frío 2" to 0xA0A8B0, "gris azulado" to 0x8A98A8, "gris azulado 2" to 0x708090,
            "marino" to 0x1F2A44, "marino 2" to 0x14213D, "café oscuro" to 0x3B2A20, "carbón" to 0x36454F, "azul pastel grisáceo" to 0xAEC6CF,
        )
        for ((n, c) in near) assertEquals(ChromaClass.NEAR_NEUTRAL, cls(c), n)
    }
    @Test fun a2_cromaticosIncluidosLosPasteles() {
        val chromatic = mapOf(
            "camel" to 0xC19A6B, "camel 2" to 0xC8A06E, "rosa pastel" to 0xF4C2C2, "rosa pastel 2" to 0xF8C8DC, "azul pastel" to 0xA7C7E7, "azul pastel 2" to 0xB5D0EE,
            "verde salvia" to 0x9CAF88, "verde salvia 2" to 0x87A96B, "menta" to 0xB8E0C8, "durazno" to 0xF6C9A8, "lila" to 0xB9A2D9, "denim claro" to 0x8FA8C8,
            "marino vivo" to 0x1F2A5C, "azul oscuro vivo" to 0x0A1F6B, "dorado" to 0xC9A227, "dorado 2" to 0xD4AF37, "caqui" to 0xA89B6B, "tostado" to 0xD2B48C, "vino" to 0x722F37,
            "denim" to 0x4A6FA5, "azul" to 0x2457B5, "naranja" to 0xE67E22, "rojo" to 0xC0392B,
        )
        for ((n, c) in chromatic) assertEquals(ChromaClass.CHROMATIC, cls(c), n)
    }
    @Test fun a2_baseSaturacionNoEsLaRegla() {
        // Un gris azulado y un azul pastel tienen saturación HSV parecida; el croma y la luminosidad los separan.
        assertEquals(ChromaClass.NEAR_NEUTRAL, cls(0x8A98A8)); assertEquals(ChromaClass.CHROMATIC, cls(0xA7C7E7))
        // Beige y rosa pastel: mismo croma y luminosidad parecida; la familia beige/arena es la que se tolera como casi neutra.
        assertEquals(ChromaClass.NEAR_NEUTRAL, cls(0xD9C7A8)); assertEquals(ChromaClass.CHROMATIC, cls(0xF4C2C2))
    }
    @Test fun a2_beigeYGrisAzuladoNoSonComplementarios() {
        val r = E.evaluateColors(listOf(0xCDBFA8, 0x8A98A8))
        assertNotEquals(HarmonyType.COMPLEMENTARY, r.type); assertEquals(HarmonyType.NEUTRALS, r.type)
        assertTrue(r.strengths.none { it.code == "COMPLEMENT" })
        assertEquals(HarmonyType.NEUTRALS, E.evaluateColors(listOf(0xE8DCC8, 0xB0B8C4)).type)
        assertEquals(HarmonyType.NEUTRALS, E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xC0C0C0), it("b", HarmonyRole.BOTTOM, 0xB8BCC2), it("c", HarmonyRole.FOOTWEAR, 0xD8DCE0))).type)
    }
    @Test fun a2_marinoBlancoNegroEsTodoNeutro() { assertEquals(HarmonyType.NEUTRALS, E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, 0x1F2A44), it("c", HarmonyRole.FOOTWEAR, 0x1A1A1A))).type) }
    @Test fun a2_camelYDenimSiSonComplementarios() { assertEquals(HarmonyType.COMPLEMENTARY, E.evaluateColors(listOf(0xC19A6B, 0x4A6FA5)).type) }
    @Test fun a2_pastelesTienenIdentidad() {
        assertNotEquals(HarmonyType.NEUTRALS, E.evaluateColors(listOf(0xF4C2C2, 0xA7C7E7)).type)
        assertEquals(HarmonyType.NEUTRAL_ACCENT, E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xF4C2C2), it("b", HarmonyRole.BOTTOM, 0xFFFFFF), it("c", HarmonyRole.FOOTWEAR, 0xC0C0C0))).type)
        assertEquals(HarmonyType.NEUTRAL_ACCENT, E.evaluate(listOf(it("a", HarmonyRole.TOP, 0x9CAF88), it("b", HarmonyRole.BOTTOM, 0xF2EDDC), it("c", HarmonyRole.FOOTWEAR, 0x1A1A1A))).type)
    }
    @Test fun a2_nombresNoSustituyenValores() {
        // El nombre más cercano de 0033FF es «morado»; la clase y la armonía salen del croma/Lab, no del nombre.
        assertEquals(ChromaClass.CHROMATIC, cls(0x0033FF)); assertEquals(HarmonyType.COMPLEMENTARY, E.evaluateColors(listOf(0x0033FF, 0xFF8800)).type)
    }

    // ====================== A1: temperatura de neutros ======================
    @Test fun a1_beigeCalidoMasGrisFrioActivaElConflicto() { assertTrue(codes(E.evaluateColors(listOf(0xD9C7A8, 0x8C949C))).contains("NEUTRAL_TEMPERATURE")) }
    @Test fun a1_grisCalidoMasGrisFrioActivaElConflicto() { assertTrue(codes(E.evaluateColors(listOf(0xB8B09F, 0x8C949C))).contains("NEUTRAL_TEMPERATURE")) }
    @Test fun a1_conflictoReal() {
        val r = E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xD9C7A8), it("b", HarmonyRole.BOTTOM, 0x8A98A8), it("c", HarmonyRole.FOOTWEAR, 0xF5F5F5)))
        assertTrue(r.conflicts.any { it.code == "NEUTRAL_TEMPERATURE" && it.text.contains("cálido") && it.text.contains("frío") })
        assertTrue(r.strengths.none { it.code == "SAME_TEMPERATURE" }) // no se afirma coherencia térmica y conflicto a la vez
    }
    @Test fun a1_noSeActivaIndebidamente() {
        fun no(vararg c: Int) = assertTrue(codes(E.evaluateColors(c.toList())).none { it == "NEUTRAL_TEMPERATURE" }, c.joinToString { "%06X".format(it) })
        no(0xF2EDDC, 0x808080)            // marfil + gris neutro: el gris no tiene temperatura
        no(0xF5F5F5, 0x1A1A1A)            // blanco + negro
        no(0xC19A6B, 0x5C3A21)            // camel + café
        no(0xB8B09F, 0x9A9488)            // dos grises cálidos
        no(0xA0A8B0, 0x8A98A8)            // dos grises fríos
        no(0x8A8A8E, 0x8C949C)            // casi acromático + gris frío: sin evidencia en uno
        no(0x1F2A44, 0x5C3A21)            // marino + café oscuro: en oscuros la temperatura casi no se percibe
        no(0xC0C0C0, 0xB8BCC2)            // plateados
    }
    @Test fun a1_temperaturaAparente() {
        assertEquals(ColorTemperature.WARM, E.apparentTemperature(ColorMetrics.of(0xD9C7A8)))
        assertEquals(ColorTemperature.WARM, E.apparentTemperature(ColorMetrics.of(0xB8B09F)))   // croma 9.7: C1 lo llamaba neutro
        assertEquals(ColorTemperature.COOL, E.apparentTemperature(ColorMetrics.of(0x8C949C)))   // croma 5.3
        assertEquals(ColorTemperature.COOL, E.apparentTemperature(ColorMetrics.of(0x8A98A8)))
        assertEquals(ColorTemperature.NEUTRAL, E.apparentTemperature(ColorMetrics.of(0x808080)))
        assertEquals(ColorTemperature.NEUTRAL, E.apparentTemperature(ColorMetrics.of(0xB8BCC2))) // croma 3.5: ruido
        assertEquals(ColorTemperature.NEUTRAL, E.apparentTemperature(ColorMetrics.of(0xFAF7F0)))
    }
    @Test fun a1_elUmbralDeEvidenciaSeSostieneEnElRuidoDeLaMedicion() {
        // Ruido típico de C1: ΔE ≈ 2–3. Un gris frío medido con ±3 de ruido en a*b* no cruza a «cálido» ni dispara el conflicto contra un gris cálido igual.
        val warm = 0xB8B09F
        for (d in listOf(-6, -3, 0, 3, 6)) {
            val noisy = ((0x9A9488 shr 16 and 0xFF) + d).coerceIn(0, 255) shl 16 or (0x94 shl 8) or 0x88
            assertTrue(codes(E.evaluateColors(listOf(warm, noisy))).none { it == "NEUTRAL_TEMPERATURE" }, "ruido $d")
        }
    }

    // ====================== A3: influencia progresiva de accesorios ======================
    private val blue = 0x2457B5; private val camel = 0xC8A06E; private val black = 0x1A1A1A; private val red = 0xC0392B
    private fun baseOutfit() = listOf(it("t", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, camel), it("z", HarmonyRole.FOOTWEAR, black))
    private fun score(vararg extra: HarmonyItem) = E.evaluate(baseOutfit() + extra).compatibility!!

    @Test fun a3_resultadosDelOutfitComplementario() {
        val base = score(); assertEquals(HarmonyType.COMPLEMENTARY, E.evaluate(baseOutfit()).type)
        val watch = score(it("x", HarmonyRole.WATCH, red)); val belt = score(it("x", HarmonyRole.BELT, red)); val head = score(it("x", HarmonyRole.HEADWEAR, red))
        val scarf = score(it("x", HarmonyRole.SCARF, red)); val bag = score(it("x", HarmonyRole.BAG, red))
        val neutral = score(it("x", HarmonyRole.BELT, 0x808080))
        println("A3 base=$base reloj=$watch cinturón=$belt gorra=$head bufanda=$scarf bolsa=$bag neutro=$neutral")
        assertTrue(abs(base - watch) <= 0.02, "reloj rojo de bajo peso casi no cambia")
        // Un acento rojo (vivo, sin relación con azul/camel) sí resta, pero de forma acotada y creciente con su peso; el esquema principal se conserva.
        assertTrue(base - belt in 0.0..0.10, "cinturón: caída pequeña ($base → $belt)")
        for (v in listOf(head, scarf, bag)) assertTrue(base - v in 0.0..0.22, "acento rojo: caída acotada ($base → $v)")
        for (r in listOf(HarmonyRole.BELT, HarmonyRole.HEADWEAR, HarmonyRole.SCARF)) assertEquals(HarmonyType.COMPLEMENTARY, E.evaluate(baseOutfit() + it("x", r, red)).type, "el esquema principal sobrevive a $r")
        assertTrue(watch >= belt && belt >= head && head >= scarf && scarf >= bag, "más peso, más influencia: sin saltos desordenados")
        // Un accesorio neutro no puede restar; puede sumar un poco por el puente de neutros (progresivo de 20 % a 30 % de neutros).
        assertTrue(neutral - base in 0.0..0.05, "accesorio neutro ($base → $neutral)")
        assertTrue(E.evaluate(baseOutfit() + it("x", HarmonyRole.BELT, 0x808080)).conflicts.isEmpty())
    }
    private fun abs(x: Double) = kotlin.math.abs(x)
    @Test fun a3_variosAccesoriosCoordinados() {
        val base = score()
        val r = E.evaluate(baseOutfit() + listOf(it("w", HarmonyRole.WATCH, 0xC9A227), it("b", HarmonyRole.BELT, camel), it("g", HarmonyRole.GLASSES, black), it("bag", HarmonyRole.BAG, 0xB8946A)))
        assertTrue(base - r.compatibility!! <= 0.03, "coordinados: ${r.compatibility}"); assertTrue(r.conflicts.none { it.code == "ACCENT_CLASH" })
    }
    @Test fun a3_unaContradiccionRelevanteSiEsConflicto() {
        val r = E.evaluate(baseOutfit() + listOf(it("bag", HarmonyRole.BAG, 0xFF7F00), it("s", HarmonyRole.SCARF, 0xFF1493)))
        assertTrue(codes(r).any { it == "ACCENT_CLASH" || it == "VIVID_CLASH" }); assertTrue(r.compatibility!! < score())
    }
    @Test fun a3_continuidadAlVariarElPesoDelAcento() {
        // Una prenda negra con una proporción s de rojo, de 0 a 45 %: sin saltos entre pasos de 1 punto.
        var prev: Double? = null; var worst = 0.0
        for (i in 0..45) {
            val s = i / 100.0
            val jacket = HarmonyItem("o", HarmonyRole.OUTERWEAR, listOf(WeightedColor(black, 1 - s), WeightedColor(red, maxOf(s, 1e-9))))
            val sc = E.evaluate(baseOutfit() + jacket).compatibility!!
            prev?.let { worst = maxOf(worst, abs(sc - it)) }; prev = sc
        }
        println("A3 salto máximo entre pasos de 1 %: $worst")
        assertTrue(worst <= 0.05, "salto máximo $worst")
    }
    @Test fun a3_topeConjuntoDeAccesorios() {
        val many = baseOutfit() + HarmonyRole.values().filter { it.isAccessory }.mapIndexed { i, r -> it("a$i", r, 0x8B5A2B) }
        val res = E.evaluate(many)
        val accIds = many.filter { it.role.isAccessory }.map { it.id }.toSet()
        val eff = res.items.filter { it.id in accIds }.flatMap { it.colors }.sumOf { it.effectiveWeight }
        val orig = res.items.filter { it.id in accIds }.flatMap { it.colors }.sumOf { it.originalWeight }
        assertTrue(eff <= 0.6 + 1e-6, "efectivo $eff"); assertTrue(orig > 0.6)
    }

    // ====================== M1: umbral del 4 % y orden de entrada ======================
    private fun perms(l: List<HarmonyItem>): Sequence<List<HarmonyItem>> = if (l.size <= 1) sequenceOf(l) else l.indices.asSequence().flatMap { i -> perms(l.filterIndexed { j, _ -> j != i }).map { listOf(l[i]) + it } }

    @Test fun m1_inclusivoExactoEnElLimite() {
        // top 1.0 + calzado 0.5 + capa 0.8 + reloj 0.1 + lentes 0.1 = 2.5: el reloj pesa EXACTAMENTE 4 %: entra.
        val set = listOf(it("t", HarmonyRole.TOP, 0xF5F5F5), it("f", HarmonyRole.FOOTWEAR, 0x1A1A1A), it("o", HarmonyRole.OUTERWEAR, 0x808080), it("w", HarmonyRole.WATCH, red), it("g", HarmonyRole.GLASSES, 0xC9A227))
        val base = E.evaluate(set)
        assertEquals(ItemStatus.USED, base.items.first { it.id == "w" }.status)
        for (p in perms(set)) assertEquals(base, E.evaluate(p))                                 // 120 permutaciones idénticas
        // 3.85 % (un artículo más de 0.1): queda fuera, también de forma estable.
        val under = set + it("j", HarmonyRole.JEWELRY, 0xC9A227)
        val b2 = E.evaluate(under); assertEquals(ItemStatus.EXCLUDED, b2.items.first { it.id == "w" }.status)
        for (p in perms(under).take(200)) assertEquals(b2, E.evaluate(p))
    }
    @Test fun m1_permutacionesAleatoriasDanElMismoResultado() {
        val rnd = Random(11); val roles = HarmonyRole.values().filter { it != HarmonyRole.COLOR }
        repeat(400) {
            val l = List(2 + rnd.nextInt(8)) { i -> HarmonyItem("i$i", roles[rnd.nextInt(roles.size)], List(1 + rnd.nextInt(3)) { WeightedColor(rnd.nextInt(0x1000000), 0.1 + rnd.nextDouble(), 0.5f + rnd.nextFloat() / 2) }) }
            val base = E.evaluate(l)
            repeat(3) { assertEquals(base, E.evaluate(l.shuffled(Random(rnd.nextLong())))) }
        }
    }

    // ====================== M2: artículos repetidos por rol ======================
    @Test fun m2_dosCinturones() {
        val a = listOf(it("t", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, blue), it("z", HarmonyRole.FOOTWEAR, 0x2457B5), it("c1", HarmonyRole.BELT, 0x2457B5), it("c2", HarmonyRole.BELT, 0xD62828))
        val r = E.evaluate(a); assertTrue(r.conflicts.any { it.code == "BELT_SHOES_CLASH" })
        assertTrue(r.strengths.none { it.code == "BELT_SHOES" }, "no todos los pares coordinan")
        assertEquals(r, E.evaluate(a.reversed()))
        assertEquals(setOf("t", "b", "z", "c1", "c2"), r.receivedItemIds.toSet())
    }
    @Test fun m2_dosParesDeZapatos() {
        val a = listOf(it("t", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, 0x4A6FA5), it("z1", HarmonyRole.FOOTWEAR, 0x1A1A1A), it("z2", HarmonyRole.FOOTWEAR, 0xD62828), it("c", HarmonyRole.BELT, 0x1A1A1A))
        val r = E.evaluate(a); assertTrue(r.strengths.none { it.code == "BELT_SHOES" }); assertEquals(r, E.evaluate(a.reversed()))
        val ok = E.evaluate(a.map { if (it.id == "z2") it("z2", HarmonyRole.FOOTWEAR, 0x222222) else it }); assertTrue(ok.strengths.any { it.code == "BELT_SHOES" })
    }
    @Test fun m2_variasBolsasYBufandasTodasCuentan() {
        val a = baseOutfit() + listOf(it("b1", HarmonyRole.BAG, red), it("b2", HarmonyRole.BAG, 0xFF7F00), it("s1", HarmonyRole.SCARF, 0xFF1493), it("s2", HarmonyRole.SCARF, 0x39FF14))
        val r = E.evaluate(a)
        assertEquals(a.map { it.id }.sorted(), r.receivedItemIds.sorted())
        assertEquals(r, E.evaluate(a.reversed())); assertEquals(r, E.evaluate(a.shuffled(Random(3))))
        assertTrue(r.items.filter { it.id in setOf("b1", "b2", "s1", "s2") }.all { it.status == ItemStatus.USED || it.reason == ExclusionReason.BELOW_MIN_WEIGHT })
    }
    @Test fun m2_nadaSeEliminaEnSilencio() {
        val a = listOf(it("a", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, null), it("c", HarmonyRole.FOOTWEAR, black, 0.1f), it("d", HarmonyRole.WATCH, red))
        val r = E.evaluate(a)
        assertEquals(4, r.items.size); assertTrue(r.items.all { it.status == ItemStatus.USED || it.reason != null })
    }

    // ====================== M3: trazabilidad ======================
    @Test fun m3_estadoDelArticuloSeparadoDelDeSusColores() {
        val shirt = HarmonyItem("s", HarmonyRole.TOP, listOf(WeightedColor(0xF5F5F5, 0.97, 1f, ColorOrigin.MEASURED), WeightedColor(red, 0.03, 1f, ColorOrigin.MEASURED)))
        val r = E.evaluate(listOf(shirt, it("b", HarmonyRole.BOTTOM, 0x1F2A44), it("f", HarmonyRole.FOOTWEAR, 0x1A1A1A), it("o", HarmonyRole.OUTERWEAR, 0x808080), it("w", HarmonyRole.WATCH, 0xC9A227)))
        val s = r.items.first { it.id == "s" }
        assertEquals(ItemStatus.USED, s.status)
        val redTrace = s.colors.first { it.rgb == red }; assertEquals(ColorStatus.DISCARDED, redTrace.status); assertEquals(ExclusionReason.BELOW_MIN_WEIGHT, redTrace.reason)
        assertEquals(0.0, redTrace.effectiveWeight); assertTrue(redTrace.originalWeight > 0.0); assertEquals(0.03, redTrace.originalShare, 1e-6)
        assertEquals(ColorStatus.USED, s.colors.first { it.rgb == 0xF5F5F5 }.status)
        val w = r.items.first { it.id == "w" }; assertEquals(ItemStatus.EXCLUDED, w.status); assertEquals(ExclusionReason.BELOW_MIN_WEIGHT, w.reason)
        assertTrue(r.discardedColors.any { it.itemId == "w" }); assertTrue(r.usedColors.none { it.itemId == "w" })
        assertTrue(r.usedItemIds.contains("s") && !r.usedItemIds.contains("w") && r.excludedItemIds.contains("w"))
    }
    @Test fun m3_pesoOriginalYEfectivoConTopeDeAccesorios() {
        val many = baseOutfit() + (0 until 6).map { i -> it("b$i", HarmonyRole.BAG, 0x8B5A2B) }
        val r = E.evaluate(many)
        val bag = r.items.first { it.id == "b0" }.colors.single()
        assertEquals(0.35, bag.originalWeight, 1e-9); assertTrue(bag.effectiveWeight < bag.originalWeight, "el tope reduce el peso efectivo")
        assertEquals(1.0, r.usedColors.sumOf { it.originalShare } / r.usedItemIds.size, 1e-6)
    }
    @Test fun m3_motivosDeExclusionDeArticulos() {
        val r = E.evaluate(listOf(it("a", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, camel), it("n", HarmonyRole.FOOTWEAR, null), it("l", HarmonyRole.BAG, red, 0.1f)))
        assertEquals(ExclusionReason.NO_COLOR, r.items.first { it.id == "n" }.reason); assertEquals(ExclusionReason.LOW_CONFIDENCE, r.items.first { it.id == "l" }.reason)
        assertTrue(r.missing.size >= 2)
    }

    // ====================== I-03 y procedencia ======================
    private val garment = Garment(id = "g", category = GarmentCategory.TOP, primaryColor = Attr.user(blue, 1L), createdAt = 1L, updatedAt = 1L)
    private fun det(p: Int, shareP: Double = 1.0, sec: List<ColorShare> = emptyList(), conf: Float = 0.95f, multi: Boolean = sec.isNotEmpty()) = ColorDetection(ColorShare(p, shareP), sec, conf, 1f, multi, 3)
    private fun cols(i: HarmonyItem) = i.colors.map { it.rgb to it.origin }

    @Test fun i03_1_usuarioAzulMedicionAzul() { val i = HarmonyInputs.of(garment, det(blue)); assertEquals(listOf(blue to ColorOrigin.USER_CONFIRMED), cols(i)); assertTrue(i.notes.isEmpty()) }
    @Test fun i03_2_usuarioAzulMedicionRoja() {
        val i = HarmonyInputs.of(garment, det(red)); assertEquals(listOf(blue to ColorOrigin.USER_CONFIRMED), cols(i)); assertTrue(i.notes.single().contains("difiere"))
        val r = E.evaluate(listOf(i, it("b", HarmonyRole.BOTTOM, camel))); assertTrue(r.assumptions.any { it.contains("difiere") }); assertTrue(r.usedColors.none { it.rgb == red })
    }
    @Test fun i03_3_usuarioAzulMedicionMulticolor_sinHibridos() {
        val i = HarmonyInputs.of(garment, det(0xF5F5F5, 0.6, listOf(ColorShare(0x1F2A44, 0.4))))
        assertEquals(listOf(blue to ColorOrigin.USER_CONFIRMED), cols(i)); assertEquals(1.0, i.colors.single().share)
        val r = E.evaluate(listOf(i, it("b", HarmonyRole.BOTTOM, camel))); assertEquals(1, r.items.first { it.id == "g" }.colors.size)
    }
    @Test fun i03_4_usuarioAzulConSecundariosDeclarados() {
        val i = HarmonyInputs.of(garment.copy(secondaryColors = listOf(0xFFFFFF)), det(red))
        assertEquals(listOf(blue to ColorOrigin.USER_CONFIRMED, 0xFFFFFF to ColorOrigin.USER_DECLARED), cols(i))
        assertEquals(0.7, i.colors[0].share, 1e-9); assertTrue(i.colors.all { it.shareAssumed })
        val r = E.evaluate(listOf(i, it("b", HarmonyRole.BOTTOM, camel)))
        assertTrue(r.assumptions.any { it.contains("sin proporciones") }); assertTrue(r.usedColors.any { it.origin == ColorOrigin.USER_DECLARED && it.shareAssumed })
        assertTrue(r.usedColors.none { it.rgb == red })
    }
    @Test fun i03_5_iaVerdeConMedicionRoja() {
        val g = garment.copy(primaryColor = Attr.ai(0x27AE60, 0.7f)); val i = HarmonyInputs.of(g, det(red))
        assertEquals(listOf(red to ColorOrigin.MEASURED), cols(i))
    }
    @Test fun i03_6_iaVerdeSinMedicion() {
        val i = HarmonyInputs.of(garment.copy(primaryColor = Attr.ai(0x27AE60, 0.7f)))
        assertEquals(listOf(0x27AE60 to ColorOrigin.AI_SUGGESTED), cols(i)); assertEquals(0.7f, i.colors.single().confidence)
    }
    @Test fun i03_7_colorDesconocido() {
        val i = HarmonyInputs.of(garment.copy(primaryColor = Attr.unknown())); assertTrue(i.colors.isEmpty())
        val r = E.evaluate(listOf(i, it("b", HarmonyRole.BOTTOM, camel), it("c", HarmonyRole.FOOTWEAR, black)))
        assertEquals(ExclusionReason.NO_COLOR, r.items.first { it.id == "g" }.reason); assertEquals(Evaluability.PARTIAL, r.evaluability)
    }
    @Test fun i03_7b_laPersonaDijoNoSe_noSeUsaLaMedicion() {
        val i = HarmonyInputs.of(garment.copy(primaryColor = Attr.userUnknown(1L)), det(red)); assertTrue(i.colors.isEmpty()); assertTrue(i.notes.single().contains("no sabe"))
    }
    @Test fun i03_8_accesoriosConColorConfirmado() {
        val a = Accessory(id = "a", category = AccessoryCategory.BELT, primaryColor = black, createdAt = 1L, updatedAt = 1L)
        assertEquals(listOf(black to ColorOrigin.USER_CONFIRMED), cols(HarmonyInputs.of(a, det(red))))
        assertTrue(HarmonyInputs.of(a, det(red)).notes.single().contains("difiere"))
        assertEquals(listOf(red to ColorOrigin.MEASURED), cols(HarmonyInputs.of(a.copy(colorSource = Source.AI, colorConfidence = 0.6f), det(red))))
        assertEquals(listOf(black to ColorOrigin.AI_SUGGESTED), cols(HarmonyInputs.of(a.copy(colorSource = Source.AI, colorConfidence = 0.6f))))
        assertEquals(black, E.evaluate(listOf(HarmonyInputs.of(a, det(red)), it("t", HarmonyRole.TOP, 0xF5F5F5))).usedColors.first { it.itemId == "a" }.rgb)
    }
    @Test fun i03_laProcedenciaLlegaALaSalida() {
        val r = E.evaluate(listOf(HarmonyInputs.of(garment, det(red)), HarmonyInputs.of(garment.copy(id = "h", primaryColor = Attr.unknown()), det(camel, 0.7, listOf(ColorShare(black, 0.3))))))
        assertEquals(setOf(ColorOrigin.USER_CONFIRMED, ColorOrigin.MEASURED), r.usedColors.map { it.origin }.toSet())
    }
    @Test fun i03_origenYAttrNoCambian() { assertEquals(Source.USER, garment.primaryColor.source); HarmonyInputs.of(garment, det(red)); assertEquals(blue, garment.primaryColor.value) }

    // ====================== M7: confianza ≠ compatibilidad ======================
    private fun pair(c: Float) = E.evaluate(listOf(it("a", HarmonyRole.TOP, blue, c), it("b", HarmonyRole.BOTTOM, camel, c)))
    @Test fun m7_laConfianzaNoCambiaLaCompatibilidadCentral() {
        val hi = pair(1f); val mid = pair(0.55f)
        assertEquals(hi.compatibility, mid.compatibility); assertEquals(hi.type, mid.type)
    }
    @Test fun m7_margenYProvisional() {
        val hi = pair(1f); assertFalse(hi.provisional); val hw = hi.compatibilityRange!!.let { it.endInclusive - it.start }; assertTrue(hw in 0.03..0.041, "a confianza plena queda una banda mínima de ±0.02 (la cifra es heurística): $hw")
        val mid = pair(0.55f); assertTrue(mid.provisional); val w = mid.compatibilityRange!!.endInclusive - mid.compatibilityRange!!.start
        assertTrue(w > 0.2 && w < 0.3, "ancho $w"); assertTrue(mid.compatibility!! in mid.compatibilityRange!!)
        assertTrue(pair(0.8f).compatibilityRange!!.let { it.endInclusive - it.start } < w)
    }
    @Test fun m7_bajoElUmbralNoSeMuestraCifraPeroSiElTipo() {
        val low = pair(0.4f); assertNull(low.compatibility); assertNull(low.compatibilityRange); assertNotNull(low.type); assertTrue(low.provisional)
        assertTrue(low.explanation.contains("No se muestra una puntuación")); assertTrue(low.explanation.contains("provisional"))
        assertEquals(Evaluability.INSUFFICIENT, pair(0.34f).evaluability); assertNull(pair(0.34f).compatibility)
    }
    @Test fun m7_criteriosDeEstado() {
        // R3: FULL = datos completos y confianza ≥ 0.75; por debajo es PARTIAL (y provisional). Un solo criterio, sin umbrales sueltos.
        assertEquals(Evaluability.FULL, pair(0.75f).evaluability); assertEquals(Evaluability.PARTIAL, pair(0.74f).evaluability); assertEquals(Evaluability.PARTIAL, pair(0.6f).evaluability)
        assertEquals(Evaluability.PARTIAL, E.evaluate(listOf(HarmonyItem("a", HarmonyRole.TOP, listOf(WeightedColor(blue, 0.5), WeightedColor(camel, 0.5))))).evaluability)
        assertEquals(Evaluability.INSUFFICIENT, E.evaluate(listOf(it("a", HarmonyRole.TOP, blue))).evaluability)
        assertEquals(Evaluability.INSUFFICIENT, E.evaluate(emptyList()).evaluability)
    }
    @Test fun m7_sinPenalizarPorDatosIncompletos() {
        val full = E.evaluate(listOf(it("a", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, camel), it("c", HarmonyRole.FOOTWEAR, black)))
        val missing = E.evaluate(listOf(it("a", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, camel), it("c", HarmonyRole.FOOTWEAR, black), it("d", HarmonyRole.BAG, null)))
        assertEquals(full.compatibility, missing.compatibility); assertTrue(missing.confidence < full.confidence)
    }

    // ====================== M4/B2/B3: explicaciones y coherencia ======================
    @Test fun m4_complementariaIntensaNoSeLlamaVivoYCompetidoraAlMismoTiempo() {
        val r = E.evaluateColors(listOf(0x0033FF, 0xFF8800))
        assertEquals(HarmonyType.COMPLEMENTARY, r.type); assertTrue(r.conflicts.any { it.code == "INTENSE_PAIR" })
        assertFalse(r.explanation.contains("compitiendo")); assertTrue(r.balance!!.labelEs.contains("intensos opuestos"))
    }
    @Test fun m4_complementariaSuaveNoDiceContrasteMarcado() {
        val r = E.evaluateColors(listOf(0x4A6FA5, 0xC8A06E)); assertEquals(HarmonyType.COMPLEMENTARY, r.type)
        if (r.contrast != ContrastLevel.HIGH) assertFalse(r.explanation.contains("marcado")) else assertTrue(r.explanation.contains("marcado"))
    }
    @Test fun b2_colorIdenticoNoDiceTonosDistintos() {
        val r = E.evaluate(listOf(it("a", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, blue), it("c", HarmonyRole.FOOTWEAR, blue)))
        assertTrue(r.strengths.any { it.code == "SAME_COLOR" }); assertTrue(r.strengths.none { it.code == "TONAL" }); assertFalse(r.explanation.contains("distintos tonos"))
    }
    @Test fun b3_nearMatchSeComprueba() {
        fun near(a: Int, b: Int) = E.evaluate(listOf(it("a", HarmonyRole.TOP, a), it("b", HarmonyRole.BOTTOM, b)))
        val x = near(0x1F2A5C, 0x26356B)   // ΔE ≈ 8: casi iguales
        assertTrue(x.conflicts.any { it.code == "NEAR_MATCH" && it.text.contains("casi iguales") }); assertTrue(x.strengths.none { it.code == "TONAL" })
        assertTrue(near(0x2A4F9A, 0x2A4F9A).conflicts.none { it.code == "NEAR_MATCH" })           // idénticos
        assertTrue(near(0x2A4F9A, 0x2B509B).conflicts.none { it.code == "NEAR_MATCH" })           // ΔE < 4: es el mismo color
        assertTrue(near(0x1F3A8A, 0x9DB5F0).conflicts.none { it.code == "NEAR_MATCH" })           // tonos claramente distintos
        assertTrue(near(0x1F3A8A, 0x9DB5F0).strengths.any { it.code == "TONAL" })
    }
    @Test fun b2_evaluacionParcialExplicaLaCausaSinConfianzaDel100() {
        val r = E.evaluate(listOf(HarmonyItem("a", HarmonyRole.TOP, listOf(WeightedColor(blue, 0.5), WeightedColor(camel, 0.5)))))
        assertEquals(Evaluability.PARTIAL, r.evaluability); assertTrue(r.explanation.contains("provisional")); assertTrue(r.explanation.contains("un artículo")); assertFalse(r.explanation.contains("100 %"))
    }
    @Test fun b2_gramaticaYNombres() {
        val r = E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, 0x1F2A44), it("c", HarmonyRole.FOOTWEAR, 0x1A1A1A)))
        assertTrue(r.explanation.startsWith("Combinación de neutros.")); assertFalse(r.explanation.contains("Armonía")); assertFalse(r.explanation.contains("con un color con"))
        val miss = E.evaluate(listOf(it("a", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, camel), it("z", HarmonyRole.FOOTWEAR, null)))
        assertTrue(miss.explanation.contains("calzado: sin color medido")); assertFalse(miss.explanation.contains("Parte superior y Parte"))
    }
    @Test fun m4_ningunaParejaContradictoria() {
        val forbidden = listOf("SAME_COLOR" to "TONAL", "TONAL" to "NEAR_MATCH", "HIGH_CONTRAST" to "FLAT", "PROPORTION" to "NO_DOMINANT", "SAME_TEMPERATURE" to "MIXED_TEMPERATURE",
            "SAME_TEMPERATURE" to "NEUTRAL_TEMPERATURE", "COMPLEMENT" to "NO_SCHEME", "ONE_COLOR" to "NO_SCHEME", "ALL_NEUTRAL" to "NO_SCHEME")   // ACCENT_FITS/ACCENT_CLASH describen acentos distintos: pueden convivir
        val rnd = Random(5); val roles = HarmonyRole.values().filter { it != HarmonyRole.COLOR }
        repeat(1500) {
            val items = List(2 + rnd.nextInt(6)) { i -> HarmonyItem("i$i", roles[rnd.nextInt(roles.size)], List(1 + rnd.nextInt(2)) { WeightedColor(rnd.nextInt(0x1000000), 0.2 + rnd.nextDouble(), 1f) }) }
            val c = codes(E.evaluate(items)).toSet()
            for ((x, y) in forbidden) assertFalse(x in c && y in c, "$x y $y a la vez en $items")
            val r = E.evaluate(items)
            // Las notas ACCENT_* son una por acento (con su propio texto); el resto de códigos no se repite.
            assertEquals(r.strengths.map { it.code }.filterNot { it.startsWith("ACCENT_") }.let { c -> c.toSet().size }, r.strengths.count { !it.code.startsWith("ACCENT_") })
            assertEquals(r.conflicts.map { it.code }.filterNot { it.startsWith("ACCENT_") }.let { c -> c.toSet().size }, r.conflicts.count { !it.code.startsWith("ACCENT_") })
        }
    }
    @Test fun m4_cadaFortalezaYConflictoCorrespondeAUnaCondicionReal() {
        val r = E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xFF1493), it("b", HarmonyRole.BOTTOM, 0x00E5A0), it("c", HarmonyRole.OUTERWEAR, 0x2D4FD6), it("z", HarmonyRole.FOOTWEAR, 0xFFFFFF)))
        assertTrue(r.conflicts.any { it.code == "VIVID_CLASH" }); assertTrue(r.balance!!.vividGroups >= 2)
        assertTrue(r.strengths.none { it.code == "ONE_COLOR" || it.code == "TONAL" || it.code == "COMPLEMENT" })
        assertEquals(HarmonyType.NEUTRALS, E.evaluateColors(listOf(0x111111, 0xF5F5F5)).type); assertEquals(ContrastLevel.HIGH, E.evaluateColors(listOf(0x111111, 0xF5F5F5)).contrast)
    }

    // ====================== B1/B4: validación de entradas ======================
    private fun ok(r: HarmonyResult) {
        r.compatibility?.let { assertTrue(it.isFinite() && it in 0.0..1.0) }; assertTrue(r.confidence.isFinite() && r.confidence in 0f..1f)
        r.compatibilityRange?.let { assertTrue(it.start.isFinite() && it.endInclusive.isFinite()) }
        assertFalse(r.explanation.contains("NaN")); assertFalse(r.explanation.contains("Infinity"))
        r.items.flatMap { it.colors }.forEach { assertTrue(it.effectiveWeight.isFinite() && it.originalWeight.isFinite() && it.originalShare.isFinite()) }
    }
    private fun bad(colors: List<WeightedColor>) = E.evaluate(listOf(HarmonyItem("x", HarmonyRole.TOP, colors), it("b", HarmonyRole.BOTTOM, camel), it("c", HarmonyRole.FOOTWEAR, black)))
    @Test fun b1_proporcionesInvalidas() {
        for (v in listOf(Double.NaN, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY, -0.5, -1e-12)) {
            val r = bad(listOf(WeightedColor(blue, v), WeightedColor(red, 0.5))); ok(r)
            assertEquals(ExclusionReason.INVALID_SHARE, r.items.first { it.id == "x" }.reason, "share=$v"); assertEquals(ItemStatus.EXCLUDED, r.items.first { it.id == "x" }.status)
            assertTrue(r.missing.any { it.contains("proporciones inválidas") }); assertEquals(Evaluability.PARTIAL, r.evaluability)
        }
        val huge = bad(listOf(WeightedColor(blue, Double.MAX_VALUE), WeightedColor(red, Double.MAX_VALUE))); ok(huge); assertEquals(ExclusionReason.INVALID_SHARE, huge.items.first { it.id == "x" }.reason)
    }
    @Test fun b1_confianzaInvalida() {
        for (v in listOf(Float.NaN, Float.POSITIVE_INFINITY, Float.NEGATIVE_INFINITY, -0.1f, 1.0001f, 7f)) {
            val r = bad(listOf(WeightedColor(blue, 1.0, v))); ok(r); assertEquals(ExclusionReason.INVALID_CONFIDENCE, r.items.first { it.id == "x" }.reason, "conf=$v")
        }
    }
    @Test fun b1_proporcionesSinSumaUnoSeNormalizanYSeAvisa() {
        val r = bad(listOf(WeightedColor(blue, 0.7), WeightedColor(red, 0.7))); ok(r)
        assertTrue(r.assumptions.any { it.contains("normalizaron") }); assertEquals(0.5, r.items.first { it.id == "x" }.colors.first { it.rgb == blue }.originalShare, 1e-6)
        val ok95 = bad(listOf(WeightedColor(blue, 0.52), WeightedColor(red, 0.48))); assertTrue(ok95.assumptions.none { it.contains("normalizaron") })
    }
    @Test fun b1_sinProporcionesSeSuponeRepartoIgual() {
        val r = bad(listOf(WeightedColor(blue, 0.0), WeightedColor(red, 0.0))); ok(r)
        assertTrue(r.assumptions.any { it.contains("sin proporciones") }); assertTrue(r.items.first { it.id == "x" }.colors.all { it.shareAssumed && it.originalShare == 0.5 })
    }
    @Test fun b4_idsRepetidosSeExcluyenTodosYSinDependerDelOrden() {
        val a = listOf(it("d", HarmonyRole.TOP, blue), it("d", HarmonyRole.BOTTOM, camel), it("e", HarmonyRole.FOOTWEAR, black), it("f", HarmonyRole.BAG, 0x808080))
        val r = E.evaluate(a); ok(r)
        assertEquals(2, r.items.count { it.reason == ExclusionReason.DUPLICATE_ID }); assertTrue(r.missing.any { it.contains("identificador repetido") })
        assertEquals(r, E.evaluate(a.reversed()))
    }
    @Test fun b1_rgbConCanalAlfaYValoresLimite() {
        assertEquals(E.evaluateColors(listOf(blue, camel)).type, E.evaluateColors(listOf(0xFF000000.toInt() or blue, 0x80000000.toInt() or camel)).type)
        for (c in listOf(0, 0xFFFFFF, -1, Int.MIN_VALUE, Int.MAX_VALUE)) ok(E.evaluateColors(listOf(c, blue)))
    }
    @Test fun b1_pesosDeRolValidos() { for (r in HarmonyRole.values()) assertTrue(r.weight.isFinite() && r.weight > 0.0, r.name) }
    @Test fun b1_listasExtremas() {
        ok(E.evaluate(emptyList())); ok(E.evaluate(List(300) { i -> it("i$i", HarmonyRole.values()[i % 13], i * 7919 and 0xFFFFFF) }))
        ok(E.evaluate(listOf(HarmonyItem("a", HarmonyRole.TOP, emptyList()), HarmonyItem("b", HarmonyRole.BOTTOM, emptyList()))))
    }

    // ====================== determinismo ======================
    @Test fun determinismo() {
        val l = baseOutfit() + it("x", HarmonyRole.SCARF, red); val first = E.evaluate(l)
        repeat(200) { assertEquals(first, E.evaluate(l)) }
        assertEquals(first.hashCode(), E.evaluate(l).hashCode())
    }
}
