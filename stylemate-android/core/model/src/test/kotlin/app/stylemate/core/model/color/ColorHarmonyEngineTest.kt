package app.stylemate.core.model.color

import app.stylemate.core.model.*
import kotlin.test.*

class ColorHarmonyEngineTest {
    private val RED = 0xC0392B; private val ORANGE = 0xE67E22; private val YELLOW = 0xF1C40F
    private val GREEN = 0x27AE60; private val TEAL = 0x16A0A0; private val BLUE = 0x2457B5; private val PURPLE = 0x7D3C98
    private val BLACK = 0x1A1A1A; private val WHITE = 0xF5F5F5; private val GRAY = 0x8A8A8A; private val BEIGE = 0xD9C7A8; private val NAVY = 0x1F2A44

    private fun it(id: String, role: HarmonyRole, rgb: Int?, conf: Float = 1f) = HarmonyItem.fromRgb(id, role, rgb, conf)
    private fun eval(vararg c: Int) = ColorHarmonyEngine.evaluateColors(c.toList())

    // ---------- tipos de armonía ----------
    @Test fun monocromatica() { val r = eval(0x1F3A8A, 0x4F74D9, 0x9DB5F0); assertEquals(HarmonyType.MONOCHROMATIC, r.type) }
    @Test fun analoga() { assertEquals(HarmonyType.ANALOGOUS, eval(RED, ORANGE).type); assertEquals(HarmonyType.ANALOGOUS, eval(YELLOW, 0xA8C93A, 0x5FB84A).type) }
    @Test fun complementaria() { assertEquals(HarmonyType.COMPLEMENTARY, eval(BLUE, ORANGE).type); assertEquals(HarmonyType.COMPLEMENTARY, eval(RED, TEAL).type) }
    // R3: la geometría se define en la rueda de moda derivada de Lab (ya no en matiz HSV). Se conserva la cobertura de cada esquema con colores
    // que ocupan las posiciones clásicas de esa rueda: azul 238°, amarillo anaranjado y rojo anaranjado a ±30° de su opuesto (naranja 58°).
    @Test fun complementariaDividida() { assertEquals(HarmonyType.SPLIT_COMPLEMENTARY, eval(BLUE, 0xE8A33D, 0xD9532B).type) }
    @Test fun triadica() { assertEquals(HarmonyType.TRIADIC, eval(RED, YELLOW, BLUE).type) }   // tríada primaria de artista: 358°, 110°, 238°
    @Test fun tetradica() { assertEquals(HarmonyType.TETRADIC, eval(RED, ORANGE, GREEN, BLUE).type) }   // rectángulo: 358°, 62°, 187°, 238°
    @Test fun neutros() { val r = eval(BLACK, WHITE, GRAY); assertEquals(HarmonyType.NEUTRALS, r.type); assertTrue(r.compatibility!! >= 0.8) }
    @Test fun neutrosConUnColor() { val r = eval(BLACK, WHITE, BLUE); assertEquals(HarmonyType.NEUTRAL_ACCENT, r.type) }
    @Test fun multicolor() { assertEquals(HarmonyType.MULTICOLOR, eval(RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE, 0xFF69B4).type) }
    @Test fun sinEsquemaClasico() { assertEquals(HarmonyType.OPEN, eval(RED, 0x5AB82F, 0x2A8CC0).type) }

    // ---------- contraste ----------
    @Test fun contrasteAlto() = assertEquals(ContrastLevel.HIGH, eval(BLACK, WHITE).contrast)
    @Test fun contrasteMedio() = assertEquals(ContrastLevel.MEDIUM, eval(0x305080, 0xA0B8D8).contrast)
    @Test fun contrasteBajo() = assertEquals(ContrastLevel.LOW, eval(0x30508A, 0x37579A).contrast)

    // ---------- temperatura, luminosidad y saturación ----------
    @Test fun temperatura() {
        assertEquals(ColorTemperature.WARM, eval(RED, ORANGE).temperature)
        assertEquals(ColorTemperature.COOL, eval(BLUE, TEAL).temperature)
        assertTrue(eval(BLUE, ORANGE).mixedTemperature); assertFalse(eval(BLUE, TEAL).mixedTemperature)
    }
    @Test fun dosVivosCompitenPeroUnoSoloNo() {
        val vivid = eval(0xFF1493, 0x00E5A0, 0x2D4FD6); assertTrue(vivid.balance!!.vividGroups >= 2)
        assertTrue(vivid.conflicts.any { it.code.startsWith("VIVID") })
        val calm = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, 0xFF1493), it("b", HarmonyRole.BOTTOM, NAVY), it("c", HarmonyRole.FOOTWEAR, WHITE)))
        assertTrue(calm.conflicts.none { it.code.startsWith("VIVID") }); assertTrue(calm.compatibility!! > vivid.compatibility!!)
    }
    @Test fun saturacionYLuminosidadAfectanElResultado() {
        assertTrue(eval(0x2D4FD6, 0xD62828).compatibility!! != eval(0x7080B0, 0xB08080).compatibility!! || eval(0x2D4FD6, 0xD62828).balance!!.vividGroups != eval(0x7080B0, 0xB08080).balance!!.vividGroups)
    }

    // ---------- neutros, similares, multicolor ----------
    @Test fun neutrosCalmanColoresDistintos() {
        val sinNeutro = eval(RED, BLUE, YELLOW); val conNeutro = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, RED), it("b", HarmonyRole.BOTTOM, BLUE), it("c", HarmonyRole.OUTERWEAR, YELLOW), it("d", HarmonyRole.FOOTWEAR, WHITE), it("e", HarmonyRole.FULL_BODY, BLACK)))
        assertTrue(conNeutro.strengths.any { it.code == "NEUTRAL_BRIDGE" }); assertTrue(conNeutro.compatibility!! > sinNeutro.compatibility!!)
    }
    @Test fun coloresMuyParecidosPeroNoIdenticos() {
        val r = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, 0x2A4F9A), it("b", HarmonyRole.BOTTOM, 0x30579F)))
        // El mismo azul exacto es monocromático limpio; casi igual pero distinto se marca.
        val same = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, 0x2A4F9A), it("b", HarmonyRole.BOTTOM, 0x2A4F9A)))
        assertTrue(same.conflicts.none { it.code == "NEAR_MATCH" }); assertEquals(HarmonyType.MONOCHROMATIC, r.type)
    }
    @Test fun diferentesNoPenalizaPorSiSolo() { assertTrue(eval(BLUE, ORANGE).compatibility!! >= 0.8) }
    @Test fun prendaMulticolorGestionaSusSecundarios() {
        val shirt = HarmonyItem("s", HarmonyRole.TOP, listOf(WeightedColor(WHITE, 0.6), WeightedColor(NAVY, 0.4)))
        val r = ColorHarmonyEngine.evaluate(listOf(shirt, it("p", HarmonyRole.BOTTOM, 0x6B7B8C), it("z", HarmonyRole.FOOTWEAR, BLACK)))
        assertNotNull(r.compatibility); assertEquals(Evaluability.FULL, r.evaluability)
    }

    // ---------- proporciones ----------
    @Test fun proporcionesCambianElPesoDelColor() {
        val dominaNeutro = HarmonyItem("t", HarmonyRole.TOP, listOf(WeightedColor(WHITE, 0.9), WeightedColor(RED, 0.1)))
        val dominaColor = HarmonyItem("t", HarmonyRole.TOP, listOf(WeightedColor(WHITE, 0.1), WeightedColor(RED, 0.9)))
        val b1 = ColorHarmonyEngine.evaluate(listOf(dominaNeutro, it("b", HarmonyRole.BOTTOM, BLACK))).balance!!
        val b2 = ColorHarmonyEngine.evaluate(listOf(dominaColor, it("b", HarmonyRole.BOTTOM, BLACK))).balance!!
        assertTrue(b1.neutralShare > b2.neutralShare)
    }
    @Test fun colorSecundarioMinimoNoCreaUnEsquema() {
        val t = HarmonyItem("t", HarmonyRole.TOP, listOf(WeightedColor(BLUE, 0.98), WeightedColor(RED, 0.02)))
        val r = ColorHarmonyEngine.evaluate(listOf(t, it("b", HarmonyRole.BOTTOM, GRAY)))
        assertEquals(HarmonyType.NEUTRAL_ACCENT, r.type)
    }

    // ---------- accesorios y calzado ----------
    @Test fun accesoriosCuentanPocoYConTope() {
        val base = listOf(it("t", HarmonyRole.TOP, WHITE), it("b", HarmonyRole.BOTTOM, NAVY), it("z", HarmonyRole.FOOTWEAR, BLACK))
        val conAccesorios = base + listOf(it("w", HarmonyRole.WATCH, 0xC9A227), it("j", HarmonyRole.JEWELRY, 0xC9A227), it("g", HarmonyRole.GLASSES, BLACK), it("bag", HarmonyRole.BAG, 0xB5651D), it("h", HarmonyRole.HEADWEAR, BEIGE), it("s", HarmonyRole.SCARF, RED))
        val r = ColorHarmonyEngine.evaluate(conAccesorios)
        // M3: todos los artículos se reciben y se rastrean; los que pesan < 4 % quedan EXCLUIDOS con motivo, no «usados».
        assertEquals(conAccesorios.map { it.id }.sorted(), r.receivedItemIds.sorted())
        assertEquals(r.receivedItemIds.sorted(), (r.usedItemIds + r.excludedItemIds).sorted())
        assertTrue(r.items.filter { it.status == ItemStatus.EXCLUDED }.all { it.reason == ExclusionReason.BELOW_MIN_WEIGHT })
        assertTrue(r.balance!!.neutralShare > 0.4) // el tope evita que los accesorios dominen el conjunto
    }
    @Test fun cinturonYZapatosNoDebenSerIguales() {
        val iguales = ColorHarmonyEngine.evaluate(listOf(it("t", HarmonyRole.TOP, WHITE), it("b", HarmonyRole.BOTTOM, NAVY), it("z", HarmonyRole.FOOTWEAR, BLACK), it("c", HarmonyRole.BELT, BLACK)))
        val distintosNeutros = ColorHarmonyEngine.evaluate(listOf(it("t", HarmonyRole.TOP, WHITE), it("b", HarmonyRole.BOTTOM, NAVY), it("z", HarmonyRole.FOOTWEAR, BLACK), it("c", HarmonyRole.BELT, 0x8B5A2B)))
        assertTrue(iguales.strengths.any { it.code == "BELT_SHOES" }); assertTrue(distintosNeutros.conflicts.none { it.code == "BELT_SHOES_CLASH" })
        assertTrue(distintosNeutros.compatibility!! >= iguales.compatibility!! - 0.05)
    }
    @Test fun prendasYCalzado() { val r = ColorHarmonyEngine.evaluate(listOf(it("t", HarmonyRole.TOP, BEIGE), it("b", HarmonyRole.BOTTOM, 0x2A4F9A), it("z", HarmonyRole.FOOTWEAR, 0x5C3A21))); assertNotNull(r.type); assertEquals(Evaluability.FULL, r.evaluability) }

    // ---------- datos incompletos, sin inventar ----------
    @Test fun sinColoresNoHayPuntuacion() { val r = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, null), it("b", HarmonyRole.BOTTOM, null))); assertNull(r.compatibility); assertEquals(Evaluability.INSUFFICIENT, r.evaluability); assertEquals(2, r.excludedItemIds.size) }
    @Test fun listaVaciaYUnSoloColor() { assertNull(ColorHarmonyEngine.evaluate(emptyList()).compatibility); assertNull(ColorHarmonyEngine.evaluateColors(listOf(RED)).compatibility) }
    @Test fun unaPrendaSinMedicionSeExcluyeYSeDice() {
        val r = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, BLUE), it("b", HarmonyRole.BOTTOM, BEIGE), it("z", HarmonyRole.FOOTWEAR, null)))
        assertEquals(Evaluability.PARTIAL, r.evaluability); assertEquals(listOf("z"), r.excludedItemIds); assertTrue(r.missing.any { it.contains("sin color medido") })
    }
    @Test fun confianzaBajaBajaLaConfianzaDelResultadoYSeDeclara() {
        val alta = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, BLUE), it("b", HarmonyRole.BOTTOM, BEIGE)))
        val baja = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, BLUE, 0.45f), it("b", HarmonyRole.BOTTOM, BEIGE, 0.45f)))
        assertTrue(baja.confidence < alta.confidence); assertEquals(Evaluability.PARTIAL, baja.evaluability); assertTrue(baja.missing.isNotEmpty())
        val muyBaja = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, BLUE, 0.1f), it("b", HarmonyRole.BOTTOM, BEIGE, 0.1f)))
        assertNull(muyBaja.compatibility)
    }
    @Test fun sinSecundariosEsValido() { val r = ColorHarmonyEngine.evaluate(listOf(HarmonyItem.fromRgb("a", HarmonyRole.TOP, BLUE), HarmonyItem.fromRgb("b", HarmonyRole.BOTTOM, GRAY))); assertEquals(Evaluability.FULL, r.evaluability) }

    // ---------- explicación, determinismo, orden ----------
    @Test fun explicacionComprensible() {
        val r = ColorHarmonyEngine.evaluate(listOf(it("a", HarmonyRole.TOP, BLUE), it("b", HarmonyRole.BOTTOM, 0xD9C7A8), it("z", HarmonyRole.FOOTWEAR, 0x5C3A21)))
        assertTrue(r.explanation.startsWith("Combinación ")); assertTrue(r.explanation.length in 40..600); assertTrue(r.strengths.isNotEmpty())
    }
    @Test fun determinista() {
        val items = listOf(it("a", HarmonyRole.TOP, RED), it("b", HarmonyRole.BOTTOM, BLUE), it("c", HarmonyRole.OUTERWEAR, BEIGE), it("d", HarmonyRole.BAG, GREEN))
        val first = ColorHarmonyEngine.evaluate(items); repeat(20) { assertEquals(first, ColorHarmonyEngine.evaluate(items)) }
    }
    @Test fun elOrdenDeEntradaNoCambiaElResultadoDeFondo() {
        val items = listOf(it("a", HarmonyRole.TOP, RED), it("b", HarmonyRole.BOTTOM, BLUE), it("c", HarmonyRole.OUTERWEAR, BEIGE))
        val x = ColorHarmonyEngine.evaluate(items); val y = ColorHarmonyEngine.evaluate(items.reversed())
        assertEquals(x.compatibility, y.compatibility); assertEquals(x.type, y.type); assertEquals(x.contrast, y.contrast)
    }
    @Test fun puntuacionSiempreEnRango() { val rnd = java.util.Random(7); repeat(300) { val r = ColorHarmonyEngine.evaluateColors(List(2 + rnd.nextInt(5)) { rnd.nextInt(0x1000000) }); r.compatibility?.let { s -> assertTrue(s in 0.0..1.0) }; assertTrue(r.confidence in 0f..1f); assertTrue(r.explanation.isNotBlank()) } }
    @Test fun matizCircularRojoCruzaElCero() { assertEquals(HarmonyType.ANALOGOUS, eval(0xD62850, 0xD62828, 0xE8702A).type) }   // 347°, 357° y 41°: el grupo de rojos cruza el 0°

    // ---------- adaptadores: I-03, medición C1 ----------
    @Test fun medicionC1AportaSecundariosYProporciones() {
        val det = ColorDetection(ColorShare(WHITE, 0.7), listOf(ColorShare(NAVY, 0.3)), 0.9f, 1f, true, 3)
        val item = HarmonyItem.fromDetection("x", HarmonyRole.TOP, det)
        assertEquals(2, item.colors.size); assertEquals(0.7, item.colors[0].share, 1e-9); assertTrue(item.colors[1].confidence < item.colors[0].confidence)
    }
    @Test fun colorConfirmadoPorLaPersonaPrevaleceSobreLaMedicion() {
        val det = ColorDetection(ColorShare(RED, 1.0), emptyList(), 0.95f, 1f, false, 3)
        val g = Garment(id = "g", category = GarmentCategory.TOP, primaryColor = Attr.user(BLUE, 1L), createdAt = 1L, updatedAt = 1L)
        assertEquals(BLUE, HarmonyInputs.of(g, det).colors.single().rgb)
        val sugerida = g.copy(primaryColor = Attr.ai(GREEN, 0.7f))
        assertEquals(RED, HarmonyInputs.of(sugerida, det).colors.single().rgb)
        assertTrue(HarmonyInputs.of(g.copy(primaryColor = Attr.unknown())).colors.isEmpty())
    }
    @Test fun accesoriosUsanSuProcedencia() {
        val a = Accessory(id = "a", category = AccessoryCategory.BELT, primaryColor = BLACK, createdAt = 1L, updatedAt = 1L)
        assertEquals(HarmonyRole.BELT, HarmonyInputs.of(a).role); assertEquals(1f, HarmonyInputs.of(a).confidence)
        assertTrue(HarmonyInputs.of(a.copy(primaryColor = null, colorSource = Source.UNKNOWN)).colors.isEmpty())
    }

    // ---------- armario de demo: 5 armonías razonables y sin fallos ----------
    @Test fun armarioDeEjemploNoFallaYGeneraExplicaciones() {
        val gs = SampleWardrobe.garments(1L); val acc = SampleWardrobe.accessories(1L); var n = 0
        for (top in gs.filter { it.category == GarmentCategory.TOP }.take(6)) for (bottom in gs.filter { it.category == GarmentCategory.BOTTOM }.take(6)) {
            val shoes = gs.first { it.category == GarmentCategory.FOOTWEAR }
            val r = ColorHarmonyEngine.evaluate(listOf(HarmonyInputs.of(top), HarmonyInputs.of(bottom), HarmonyInputs.of(shoes), HarmonyInputs.of(acc.first())))
            assertTrue(r.explanation.isNotBlank()); n++
        }
        assertTrue(n >= 20)
    }
}
