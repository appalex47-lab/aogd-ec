package app.stylemate.core.model.color

import app.stylemate.core.model.*
import kotlin.math.abs
import kotlin.test.*

/**
 * Ronda R3 de C2: calibración. Rueda de moda derivada de CIELAB, clasificación cromática continua, influencia progresiva de los
 * accesorios y política de confianza. Cada prueba fija un criterio de aceptación; las expectativas se escribieron antes de medir.
 */
class HarmonyCalibrationTest {
    private val E = ColorHarmonyEngine
    private fun it(id: String, r: HarmonyRole, rgb: Int?, c: Float = 1f) = HarmonyItem.fromRgb(id, r, rgb, c)
    private fun m(rgb: Int) = ColorMetrics.of(rgb)
    private fun pos(rgb: Int) = E.wheelHue(m(rgb).labHue)
    private fun dist(a: Double, b: Double): Double { val d = abs(a - b) % 360.0; return if (d > 180.0) 360.0 - d else d }
    private fun codes(r: HarmonyResult) = (r.strengths + r.conflicts).map { it.code }
    private fun hsv(h: Double, s: Double, v: Double): Int {
        val c = v * s; val x = c * (1 - abs((h / 60.0) % 2 - 1)); val mm = v - c
        val (r, g, b) = when ((h / 60.0).toInt() % 6) { 0 -> Triple(c, x, 0.0); 1 -> Triple(x, c, 0.0); 2 -> Triple(0.0, c, x); 3 -> Triple(0.0, x, c); 4 -> Triple(x, 0.0, c); else -> Triple(c, 0.0, x) }
        return ((Math.round((r + mm) * 255) shl 16) or (Math.round((g + mm) * 255) shl 8) or Math.round((b + mm) * 255)).toInt()
    }

    private val blue = 0x2457B5; private val camel = 0xC8A06E; private val black = 0x1A1A1A; private val red = 0xC0392B
    private fun base() = listOf(it("t", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, camel), it("z", HarmonyRole.FOOTWEAR, black))
    private fun neutralBase() = listOf(it("t", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, 0x1F2A44), it("z", HarmonyRole.FOOTWEAR, 0x5C3A21))
    private fun sc(items: List<HarmonyItem>) = E.evaluate(items).compatibility!!
    private fun acc(role: HarmonyRole, redShare: Double, other: Int = black) =
        HarmonyItem("x", role, if (redShare >= 0.999) listOf(WeightedColor(red, 1.0)) else if (redShare <= 0.0) listOf(WeightedColor(other, 1.0)) else listOf(WeightedColor(red, redShare), WeightedColor(other, 1 - redShare)))

    // ====================== 5. Rueda cromática ======================
    @Test fun rueda_lasAnclasSeRecalculanConLabYNoSeDesvian() {
        val anchors = listOf(0xFF0000, 0xFF8000, 0xFFE000, 0x00A000, 0x00A0A0, 0x1F4FBF, 0x8000FF, 0xC71585)
        anchors.forEachIndexed { i, rgb -> assertEquals(E.WHEEL_LAB[i], m(rgb).labHue, 0.06, "ancla %06X".format(rgb)) }
        assertEquals(listOf(0.0, 60.0, 120.0, 180.0, 210.0, 240.0, 300.0, 330.0), E.WHEEL_POS.toList())
        anchors.forEachIndexed { i, rgb -> assertTrue(dist(E.WHEEL_POS[i], pos(rgb)) < 0.5, "posición de %06X: ${pos(rgb)}".format(rgb)) }
    }
    @Test fun rueda_esMonotonaContinuaYCierraEnElCero() {
        var prev = E.wheelHue(E.WHEEL_LAB[0]); var worst = 0.0; var total = 0.0
        var h = E.WHEEL_LAB[0] + 0.25
        while (h <= E.WHEEL_LAB[0] + 360.0 + 1e-9) {
            val p = E.wheelHue(h % 360.0); var d = p - prev; if (d < -180.0) d += 360.0
            assertTrue(d >= -1e-9, "no decrece en Lab ${h % 360.0}: $prev → $p"); worst = maxOf(worst, d / 0.25); total += d; prev = p; h += 0.25
        }
        assertEquals(360.0, total, 1e-6, "da una vuelta completa")
        println("R3 rueda: pendiente máxima ${"%.2f".format(worst)} grados de rueda por grado Lab")
        assertTrue(worst <= 3.3, "la deformación no multiplica el ruido de matiz más de 3.3 veces: $worst")
    }
    @Test fun rueda_todoMatizTieneUnaPosicionValida() { for (h in 0 until 3600) assertTrue(E.wheelHue(h / 10.0) in 0.0..360.0) }

    private data class Case(val name: String, val a: Int, val b: Int, val type: HarmonyType, val minD: Double, val maxD: Double)
    private val cases = listOf(
        Case("rojo + verde", 0xC0392B, 0x2E8B57, HarmonyType.COMPLEMENTARY, 145.0, 180.0), Case("morado + amarillo", 0x7B2D8E, 0xF4D03F, HarmonyType.COMPLEMENTARY, 145.0, 180.0),
        Case("azul + naranja", 0x2457B5, 0xE67E22, HarmonyType.COMPLEMENTARY, 145.0, 180.0), Case("amarillo + violeta", 0xFFD400, 0x7F3FBF, HarmonyType.COMPLEMENTARY, 145.0, 180.0),
        Case("rojo + rosa", 0xC0392B, 0xFFB6C1, HarmonyType.MONOCHROMATIC, 0.0, 40.0), Case("azul + azul verdoso", 0x2457B5, 0x1F8A8A, HarmonyType.ANALOGOUS, 0.0, 70.0),
        Case("verde + azul", 0x2E8B57, 0x2457B5, HarmonyType.ANALOGOUS, 0.0, 70.0), Case("rosa pastel + azul pastel", 0xF4C2C2, 0xA7C7E7, HarmonyType.OPEN, 90.0, 145.0),
        Case("salvia + rosa empolvado", 0x9CAF88, 0xD9A6A6, HarmonyType.COMPLEMENTARY, 145.0, 180.0), Case("marino + camel", 0x1F2A44, 0xC19A6B, HarmonyType.NEUTRAL_ACCENT, 0.0, 0.0),
        Case("beige + gris frío", 0xD9C7A8, 0x8C949C, HarmonyType.NEUTRALS, 0.0, 0.0), Case("negro + blanco", 0x1A1A1A, 0xF5F5F5, HarmonyType.NEUTRALS, 0.0, 0.0),
    )
    @Test fun rueda_losDoceCasosObligatorios() {
        for (c in cases) {
            val r = E.evaluateColors(listOf(c.a, c.b)); assertEquals(c.type, r.type, c.name)
            if (c.maxD > 0) { val d = dist(pos(c.a), pos(c.b)); assertTrue(d in c.minD..c.maxD, "${c.name}: distancia $d fuera de ${c.minD}..${c.maxD}") }
            assertTrue(r.explanation.contains(c.type.phraseEs), "${c.name}: la explicación nombra el esquema detectado")
        }
    }
    @Test fun rueda_esquemasCanonicosDeTresYCuatroColores() {
        assertEquals(HarmonyType.TRIADIC, E.evaluateColors(listOf(red, 0xF1C40F, blue)).type)                                  // tríada primaria de artista
        assertEquals(HarmonyType.TRIADIC, E.evaluateColors(listOf(0xE67E22, 0x2E8B57, 0x7B2D8E)).type)                         // tríada secundaria
        assertEquals(HarmonyType.SPLIT_COMPLEMENTARY, E.evaluateColors(listOf(blue, 0xE8A33D, 0xD9532B)).type)
        assertEquals(HarmonyType.TETRADIC, E.evaluateColors(listOf(red, 0xE67E22, 0x27AE60, blue)).type)
        assertEquals(HarmonyType.ANALOGOUS, E.evaluateColors(listOf(0xF1C40F, 0xA8C93A, 0x5FB84A)).type)
    }
    @Test fun rueda_laTriadaRgbNoEsUnaTriadaDeModa() { assertNotEquals(HarmonyType.TRIADIC, E.evaluateColors(listOf(0xFF0000, 0x00C000, 0x0000FF)).type) }
    @Test fun rueda_lchCrudoYHsvNoSeMezclanConLaRueda() {
        // Antes (HSV): rojo–verde 141°, amarillo–violeta 140°. En Lab crudo: azul–naranja 133°. Con la rueda de moda, las tres a ≥ 167°.
        for ((a, b) in listOf(0xC0392B to 0x2E8B57, 0xFFD400 to 0x7F3FBF, 0x2457B5 to 0xE67E22)) assertTrue(dist(pos(a), pos(b)) >= 167.0)
    }

    // El esquema es geométrico; la compatibilidad también depende de contraste, intensidad y proporción.
    @Test fun esquemaClasicoNoGarantizaPuntuacionAlta() {
        val bufandaRoja = sc(base() + it("x", HarmonyRole.SCARF, red))
        assertEquals(HarmonyType.COMPLEMENTARY, E.evaluate(base() + it("x", HarmonyRole.SCARF, red)).type)
        assertTrue(bufandaRoja < 0.75, "complementaria con un acento en conflicto: $bufandaRoja")
        assertTrue(sc(listOf(it("a", HarmonyRole.TOP, 0xFF0000), it("b", HarmonyRole.BOTTOM, 0x00A000))) < 0.85, "rojo–verde vivos: complementaria, pero intensa")
        assertTrue(E.evaluateColors(listOf(0x0000FF, 0xFF8000)).compatibility!! < 0.75)
    }
    @Test fun sinEsquemaClasicoNoSignificaMala() {
        val pastel = E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xF4C2C2), it("b", HarmonyRole.BOTTOM, 0xA7C7E7), it("c", HarmonyRole.OUTERWEAR, 0xFFFFFF), it("d", HarmonyRole.FOOTWEAR, 0xC0C0C0)))
        assertEquals(HarmonyType.OPEN, pastel.type); assertTrue(pastel.compatibility!! >= 0.70, "pasteles + neutros: ${pastel.compatibility}")
        val vivo = E.evaluate(listOf(it("a", HarmonyRole.TOP, 0xFF0000), it("b", HarmonyRole.BOTTOM, 0x00A000), it("c", HarmonyRole.OUTERWEAR, 0x0000FF)))
        assertEquals(HarmonyType.OPEN, vivo.type); assertTrue(vivo.compatibility!! < pastel.compatibility!! - 0.25, "los vivos sin esquema compiten mucho más que los pasteles")
        assertTrue(pastel.compatibility!! > sc(base() + it("x", HarmonyRole.SCARF, red)), "un OPEN suave supera a una complementaria con un conflicto")
    }
    @Test fun elAjusteAlEsquemaDeDosMatticesEsGradual() {
        // Segundo matiz que recorre toda la rueda frente a un azul: ninguna etiqueta (70°, 145°) produce un salto de la cifra.
        var prev: Double? = null; var worst = 0.0
        var h = 0.0
        while (h < 360.0) { val c = hsv(h, 0.75, 0.80); val s = E.evaluateColors(listOf(blue, c)).compatibility!!; prev?.let { worst = maxOf(worst, abs(s - it)) }; prev = s; h += 2.0 }
        println("R3 pareja: salto máximo entre matices HSV contiguos (2°) = ${"%.3f".format(worst)}")
        assertTrue(worst <= 0.10, "salto máximo $worst (la rueda amplifica hasta 3.2 veces el matiz Lab en los rojos y violetas)")
    }

    // ====================== 6. Clasificación cromática ======================
    private data class Sw(val name: String, val rgb: Int, val expected: ChromaClass)
    private val N = ChromaClass.NEUTRAL; private val C = ChromaClass.NEAR_NEUTRAL; private val X = ChromaClass.CHROMATIC
    private val matrix = listOf(
        Sw("negro", 0x000000, N), Sw("blanco", 0xFFFFFF, N), Sw("blanco roto", 0xF5F0E6, C), Sw("marfil", 0xFFFFF0, C), Sw("gris cálido", 0xB8B09F, C), Sw("gris frío", 0x8C949C, C),
        Sw("gris azulado", 0x8A98A8, C), Sw("plateado", 0xC0C0C0, N), Sw("beige", 0xD9C7A8, C), Sw("camel", 0xC19A6B, X), Sw("arena", 0xE6D2B5, C), Sw("caqui", 0xC3B091, C),
        Sw("café", 0x6F4E37, C), Sw("chocolate", 0x3B2418, C), Sw("terracota", 0xE2725B, X), Sw("rosa pastel", 0xF4C2C2, X), Sw("rosa empolvado", 0xD9A6A6, X), Sw("azul pastel", 0xA7C7E7, X),
        Sw("verde pastel", 0xB5EAD7, X), Sw("lavanda", 0xB8A9D9, X), Sw("verde salvia", 0x9CAF88, X), Sw("azul grisáceo", 0x7A8CA3, C), Sw("vino", 0x722F37, X), Sw("mostaza", 0xE1AD01, X),
        Sw("verde oliva", 0x6B6B3A, X), Sw("rojo", 0xFF0000, X), Sw("azul", 0x0000FF, X), Sw("verde", 0x00A000, X), Sw("amarillo", 0xFFFF00, X), Sw("naranja", 0xFF8000, X), Sw("morado", 0x8000FF, X),
        Sw("marino", 0x1F2A44, C), Sw("marino vivo", 0x1F2A5C, X), Sw("denim", 0x4A6FA5, X), Sw("lavanda muy pálida", 0xE6E6FA, C), Sw("azul 2457B5", 0x2457B5, X),
    )
    @Test fun matriz_clasificacionEsperada() { for (s in matrix) assertEquals(s.expected, E.chromaClass(m(s.rgb)), "${s.name} %06X".format(s.rgb)) }
    @Test fun matriz_losPastelesYLasTierrasNoSonTodosNeutros() {
        val pastels = listOf("rosa pastel", "rosa empolvado", "azul pastel", "verde pastel", "lavanda")
        assertTrue(pastels.all { n -> matrix.first { it.name == n }.let { E.chromaClass(m(it.rgb)) == X } })
        assertTrue(listOf(0xC19A6B, 0xE2725B).all { E.chromaClass(m(it)) == X }); assertTrue(listOf(0xD9C7A8, 0x6F4E37, 0x3B2418).all { E.chromaClass(m(it)) == C })
    }
    @Test fun matriz_elNombreNoGobiernaLaClasificacion() {
        for (s in matrix) assertEquals(s.expected, E.chromaClass(m(s.rgb)), s.name) // clasificación solo por valores
        assertEquals(E.chromaClass(m(0xD9C7A8)), E.chromaClass(m(0xD9C7A9)))
    }
    @Test fun umbralDeCromaContinuoEnLuminosidadYMatiz() {
        // Antes: saltos de 6–13 puntos de C* al cruzar L* = 35 o el matiz Lab 60° / 110°.
        var prev = Double.NaN; var worst = 0.0
        for (i in 0..1000) { val l = 20.0 + i * 0.03; val t = E.chromaThreshold(ColorMetrics(0, 0.0, 0.0, 0.0, l, 30.0, 280.0, ColorTemperature.COOL, 0.4)); if (!prev.isNaN()) worst = maxOf(worst, abs(t - prev)); prev = t }
        assertTrue(worst < 0.5, "paso máximo por 0.03 de L*: $worst")
        prev = Double.NaN; worst = 0.0
        for (i in 0..3600) { val h = i * 0.1; val t = E.chromaThreshold(ColorMetrics(0, 0.0, 0.0, 0.0, 60.0, 30.0, h, ColorTemperature.COOL, 0.4)); if (!prev.isNaN()) worst = maxOf(worst, abs(t - prev)); prev = t }
        assertTrue(worst < 1.0, "paso máximo por 0.1° de matiz: $worst")
    }
    @Test fun pesoCromaticoCreceConElCromaSinSaltos() {
        for (target in listOf(0xE6D2B5, 0x6F4E37, 0x7A8CA3, 0xA7C7E7, 0x1F2A5C, 0x722F37)) {
            val gray = m(target).lightness; var prev = -1L
            // De un gris de la misma luminosidad (aprox.) al color: mezcla lineal en RGB.
            val g = ((target shr 16) and 255) * 0.2126 + ((target shr 8) and 255) * 0.7152 + (target and 255) * 0.0722
            for (i in 0..20) {
                val t = i / 20.0; fun ch(x: Int) = Math.round(g + (x - g) * t).toInt()
                val rgb = (ch((target shr 16) and 255) shl 16) or (ch((target shr 8) and 255) shl 8) or ch(target and 255)
                val w = E.chromaticMilli(m(rgb)); assertTrue(w >= prev - 60, "%06X t=%.2f: $prev → $w".format(target, t)); assertTrue(w - maxOf(prev, 0) <= 450, "salto de peso cromático: $prev → $w"); prev = maxOf(prev, w)
            }
            assertTrue(gray > 0)
        }
    }
    @Test fun elColorDeFronteraNoCambiaDeEsquemaPorUnRuidoDeTres() {
        // Café 6F4E37 está sobre el umbral (C* 22.0 de 24.3): con ±3 por canal el resultado de un conjunto apenas se mueve.
        val scores = ArrayList<Double>(); val types = HashSet<HarmonyType?>()
        for (dr in -3..3 step 3) for (dg in -3..3 step 3) for (db in -3..3 step 3) {
            val v = (((0x6F + dr) shl 16) or ((0x4E + dg) shl 8) or (0x37 + db))
            val r = E.evaluate(listOf(it("t", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, 0x2457B5), it("z", HarmonyRole.FOOTWEAR, v)))
            scores += r.compatibility!!; types += r.type
        }
        println("R3 café ±3: puntuaciones ${scores.min()}..${scores.max()} tipos $types")
        assertTrue(scores.max() - scores.min() <= 0.06, "rango ${scores.min()}..${scores.max()}")
    }

    // ====================== 4. Accesorios ======================
    @Test fun acc_curvaDeSensibilidadDelMismoAcentoCreceConElPeso() {
        for ((name, b) in listOf("complementaria" to base(), "monocromática" to listOf(it("t", HarmonyRole.TOP, 0x6F9BD6), it("b", HarmonyRole.BOTTOM, 0x1F2A5C), it("z", HarmonyRole.FOOTWEAR, 0xF5F5F5)))) {
            var prev = sc(b); var worst = 0.0; val row = StringBuilder()
            for (p in 0..100 step 5) {
                val s = sc(b + acc(HarmonyRole.BAG, p / 100.0)); row.append("$p%=${"%.2f".format(s)} ")
                assertTrue(s <= prev + 0.0101, "$name: más rojo en la bolsa no sube la cifra (tolerancia: el redondeo a 0.01) ($p %): $prev → $s"); worst = maxOf(worst, prev - s); prev = s
            }
            println("R3 curva bolsa roja sobre $name: $row  (paso máximo ${"%.3f".format(worst)})")
            assertTrue(worst <= 0.09, "$name: paso máximo por 5 % de proporción $worst")
        }
    }
    @Test fun acc_cadaRolPesaSegunSuPeso() {
        val roles = listOf(HarmonyRole.WATCH, HarmonyRole.BELT, HarmonyRole.HEADWEAR, HarmonyRole.SCARF, HarmonyRole.BAG)
        val s = roles.map { sc(base() + it("x", it, red)) }; println("R3 roles: " + roles.zip(s).joinToString { "${it.first}=${"%.2f".format(it.second)}" })
        for (i in 0 until s.size - 1) assertTrue(s[i] >= s[i + 1], "más peso visual, no menos influencia: ${roles[i]} ${s[i]} / ${roles[i + 1]} ${s[i + 1]}")
        assertEquals(sc(base()), sc(base() + it("x", HarmonyRole.WATCH, red)), 1e-9); assertEquals(sc(base()), sc(base() + it("x", HarmonyRole.JEWELRY, red)), 1e-9); assertEquals(sc(base()), sc(base() + it("x", HarmonyRole.GLASSES, red)), 1e-9)
        assertTrue(sc(base()) - s[1] in 0.03..0.12, "un cinturón rojo resta poco pero algo: ${s[1]}")
        assertTrue(s[1] > 0.7 && s[4] < s[1] - 0.05)
    }
    @Test fun acc_unAccesorioPequenoNoInvalidaElConjuntoYUnoImportanteSi() {
        val chico = E.evaluate(base() + acc(HarmonyRole.BAG, 0.5)); assertEquals(HarmonyType.COMPLEMENTARY, chico.type); assertTrue(chico.compatibility!! >= 0.80)
        val grande = E.evaluate(base() + HarmonyItem("x", HarmonyRole.OUTERWEAR, listOf(WeightedColor(red, 1.0)))); assertTrue(grande.compatibility!! < 0.5, "un abrigo rojo sí cambia mucho: ${grande.compatibility}")
    }
    @Test fun acc_elConflictoSeExplica() {
        val r = E.evaluate(base() + it("x", HarmonyRole.SCARF, red)); assertTrue(r.conflicts.any { it.code == "ACCENT_CLASH" && it.text.contains("acento") })
        assertTrue(r.explanation.contains("Atención")); assertEquals(HarmonyType.COMPLEMENTARY, r.type)
    }
    @Test fun acc_masAccesoriosDelMismoColorNuncaSubenLaCifraYRespetanElTope() {
        val lst = listOf(it("a1", HarmonyRole.BELT, red), it("a2", HarmonyRole.BAG, red), it("a3", HarmonyRole.SCARF, red), it("a4", HarmonyRole.HEADWEAR, red))
        for (b in listOf(base(), neutralBase())) println("R3 n accesorios rojos (0..4): ${(0..4).map { n -> sc(b + lst.take(n)) }}")
        val s = (0..4).map { n -> sc(base() + lst.take(n)) }
        for (i in 0 until 4) assertTrue(s[i + 1] <= s[i] + 1e-9, "base 1: $s")
        assertEquals(s[3], s[4], 1e-9, "el tope conjunto de accesorios (0.6) hace que el cuarto no sume peso")
        val r = E.evaluate(base() + lst); val accW = r.usedColors.filter { it.itemId.startsWith("a") }.sumOf { it.effectiveWeight }; val totW = r.usedColors.sumOf { it.effectiveWeight }
        assertEquals(0.6 / 3.1, accW / totW, 1e-6)
        assertTrue(r.discardedColors.none { it.itemId.startsWith("a") }, "varios accesorios del mismo color suman su presencia: ninguno se descarta uno por uno")
    }
    @Test fun acc_unAccesorioNeutroNoSumaNiRestaYNoGeneraPuente() {
        for (n in listOf(black, 0x808080, 0xF5F5F5, 0xC0C0C0)) for (role in listOf(HarmonyRole.BAG, HarmonyRole.BELT, HarmonyRole.SCARF)) {
            val r = E.evaluate(base() + it("x", role, n)); assertEquals(sc(base()), r.compatibility!!, 1e-9, "%06X en $role".format(n)); assertTrue(r.conflicts.isEmpty() && "NEUTRAL_BRIDGE" !in codes(r))
        }
    }
    @Test fun acc_losAccesoriosCoordinadosNoGeneranConflicto() {
        for (extra in listOf(listOf(it("x", HarmonyRole.BAG, camel)), listOf(it("x", HarmonyRole.SCARF, blue)), listOf(it("x", HarmonyRole.BELT, camel), it("y", HarmonyRole.BAG, camel)), listOf(it("w", HarmonyRole.WATCH, 0xC9A227), it("g", HarmonyRole.GLASSES, black))))
            assertTrue(E.evaluate(base() + extra).conflicts.isEmpty())
    }
    @Test fun acc_unaCoordinacionNoSeBonificaSinEvidencia() { assertEquals(sc(base()), sc(base() + it("x", HarmonyRole.BAG, camel)), 1e-9); assertEquals(sc(base()), sc(base() + it("x", HarmonyRole.SCARF, blue)), 1e-9) }
    @Test fun acc_neutralAccentNoBonificaAutomaticamente() {
        val b = sc(neutralBase()); assertEquals(0.85, b, 1e-9)
        // Acentos pequeños (< 8 %): ningún bono. Acento en la proporción clásica: hasta +0.03. Acento dominante: ninguno.
        for (role in listOf(HarmonyRole.WATCH, HarmonyRole.BELT, HarmonyRole.HEADWEAR, HarmonyRole.SCARF)) assertTrue(sc(neutralBase() + it("x", role, red)) - b <= 0.005, "$role")
        var best = 0.0
        for (p in 0..100 step 5) {
            val s = sc(neutralBase() + HarmonyItem("x", HarmonyRole.OUTERWEAR, listOf(WeightedColor(red, maxOf(p / 100.0, 1e-9)), WeightedColor(0x808080, 1 - p / 100.0))))
            assertTrue(s - b <= 0.031, "bono acotado a +0.03 ($p %): $s"); assertTrue(s >= b - 1e-9, "un acento sobre neutros no resta por sí solo"); best = maxOf(best, s - b)
        }
        assertTrue(best in 0.02..0.031, "el bono máximo se alcanza y está acotado: $best")
        val casiTodoRojo = E.evaluate(listOf(HarmonyItem("t", HarmonyRole.FULL_BODY, listOf(WeightedColor(red, 1.0))), it("z", HarmonyRole.FOOTWEAR, black)))
        assertTrue(casiTodoRojo.compatibility!! <= 0.88, "casi todo de un color no es un «acento»")
    }
    @Test fun acc_dosAccesoriosDelMismoColorSobreNeutrosSonUnAcentoNoUnMonocromo() {
        val r = E.evaluate(neutralBase() + listOf(it("a", HarmonyRole.BELT, red), it("b", HarmonyRole.BAG, red)))
        assertEquals(HarmonyType.NEUTRAL_ACCENT, r.type)
    }
    @Test fun acc_elPuenteDeNeutrosSoloApareceSiHabiaCompetenciaQueCalmar() {
        val rnd = java.util.Random(11); val pool = listOf(0xFF0000, 0x00A000, 0x0000FF, 0xFF8000, 0x8000FF, 0xFFD400, 0xC0392B, 0x2457B5, 0x1A1A1A, 0xF5F5F5, 0x808080, 0xD9C7A8)
        val roles = listOf(HarmonyRole.TOP, HarmonyRole.BOTTOM, HarmonyRole.OUTERWEAR, HarmonyRole.FOOTWEAR, HarmonyRole.BAG, HarmonyRole.SCARF)
        var bridges = 0
        repeat(600) {
            val items = roles.shuffled(rnd).take(3 + rnd.nextInt(3)).mapIndexed { i, r -> it("i$i", r, pool[rnd.nextInt(pool.size)]) }
            val r = E.evaluate(items)
            if ("NEUTRAL_BRIDGE" in codes(r)) { bridges++; assertTrue(r.conflicts.any { it.code in setOf("VIVID_CLASH", "NO_DOMINANT", "MIXED_TEMPERATURE") } || r.compatibility!! < 0.85, "puente sin competencia: ${items.map { "%06X".format(it.colors[0].rgb) }}") }
        }
        println("R3 puente de neutros: $bridges de 600 combinaciones aleatorias")
        // Directamente: un conjunto de tres vivos mejora (sin llegar al valor sin conflicto) al sumarle neutros; no mejora si no había conflicto.
        val vivos = listOf(it("t", HarmonyRole.TOP, 0xFF0000), it("b", HarmonyRole.BOTTOM, 0x00A000), it("c", HarmonyRole.OUTERWEAR, 0x0000FF))
        val conNeutros = vivos + listOf(it("z", HarmonyRole.FOOTWEAR, black), it("p", HarmonyRole.BAG, 0xF5F5F5), it("s", HarmonyRole.SCARF, 0x808080))
        assertTrue(E.evaluate(conNeutros).conflicts.isNotEmpty() && sc(conNeutros) < 0.7, "los vivos siguen compitiendo: ${sc(conNeutros)}")
    }
    @Test fun acc_permutacionesDelConjuntoDanElMismoResultado() {
        val items = base() + listOf(it("a1", HarmonyRole.BELT, red), it("a2", HarmonyRole.BAG, camel), it("a3", HarmonyRole.SCARF, 0xC9A227), it("a4", HarmonyRole.WATCH, red))
        val ref = E.evaluate(items); val rnd = java.util.Random(7)
        repeat(200) {
            val r = E.evaluate(items.shuffled(rnd))
            assertEquals(ref.compatibility, r.compatibility); assertEquals(ref.type, r.type); assertEquals(codes(ref), codes(r)); assertEquals(ref.explanation, r.explanation)
        }
    }

    // ====================== temperatura: la explicación debe corresponder al resultado ======================
    @Test fun explicacion_noAfirmaMismaTemperaturaConUnColorDeTemperaturaIndefinida() {
        assertTrue(codes(E.evaluateColors(listOf(0x0000FF, 0xFF8000))).none { it == "SAME_TEMPERATURE" })     // azul violáceo (indefinido) + naranja
        assertTrue(codes(E.evaluateColors(listOf(0x7B2D8E, 0xE67E22))).none { it == "SAME_TEMPERATURE" })
        assertTrue(codes(E.evaluateColors(listOf(0xC0392B, 0xE67E22))).any { it == "SAME_TEMPERATURE" })      // dos cálidos
    }

    // ====================== 7. Confianza y evaluabilidad ======================
    private fun conf(c: Float) = E.evaluate(listOf(it("t", HarmonyRole.TOP, blue, c), it("b", HarmonyRole.BOTTOM, camel, c), it("z", HarmonyRole.FOOTWEAR, black, c)))
    private val grid = (0..100).map { it / 100f }
    @Test fun conf_fronteras() {
        for (c in listOf(0.0f, 0.34f)) assertEquals(Evaluability.INSUFFICIENT, conf(c).evaluability, "$c")
        for (c in listOf(0.36f, 0.45f, 0.49f)) { val r = conf(c); assertNull(r.compatibility); assertNull(r.compatibilityRange); assertEquals(Evaluability.PARTIAL, r.evaluability); assertTrue(r.provisional); assertNotNull(r.type) }
        for (c in listOf(0.50f, 0.55f, 0.59f, 0.60f, 0.74f)) { val r = conf(c); assertNotNull(r.compatibility, "$c"); assertEquals(Evaluability.PARTIAL, r.evaluability); assertTrue(r.provisional) }
        for (c in listOf(0.75f, 0.90f, 1.0f)) { val r = conf(c); assertEquals(Evaluability.FULL, r.evaluability, "$c"); assertFalse(r.provisional) }
    }
    @Test fun conf_laCifraEsVisibleExactamenteDesdeMedio() { for (c in grid.filter { it >= 0.36f }) assertEquals(c >= 0.5f, conf(c).compatibility != null, "$c") }
    @Test fun conf_provisionalEsExactamenteNoFull() { for (c in grid) { val r = conf(c); assertEquals(r.evaluability != Evaluability.FULL, r.provisional, "$c") } }
    @Test fun conf_elEstadoDependeDeUnSoloCriterio() { for (c in grid.filter { it >= 0.36f }) assertEquals(if (c >= 0.75f) Evaluability.FULL else Evaluability.PARTIAL, conf(c).evaluability, "$c") }
    @Test fun conf_elAnchoDelRangoNoAumentaConLaConfianza() {
        var prev = Double.MAX_VALUE
        for (c in grid.filter { it >= 0.5f }) { val rg = conf(c).compatibilityRange!!; val w = rg.endInclusive - rg.start; assertTrue(w <= prev + 1e-9, "$c: $prev → $w"); prev = w }
    }
    @Test fun conf_elRangoEsValidoYContieneLaCifra() {
        for (c in grid.filter { it >= 0.5f }) { val r = conf(c); val rg = r.compatibilityRange!!; assertTrue(rg.start >= 0.0 && rg.endInclusive <= 1.0 && rg.start <= rg.endInclusive, "$c"); assertTrue(r.compatibility!! in rg, "$c") }
        // banda heurística: ±(0.02 + 0.28·(1−c)); a confianza plena queda ±0.02
        val r = conf(1f); assertEquals(0.04, r.compatibilityRange!!.let { it.endInclusive - it.start }, 1e-9)
    }
    @Test fun conf_laCifraSeRedondeaSegunLaIncertidumbre() {
        for (c in grid.filter { it >= 0.75f }) { val v = conf(c).compatibility!!; assertEquals(Math.round(v * 100.0) / 100.0, v, 1e-9, "$c") }
        for (c in grid.filter { it in 0.5f..0.7499f }) { val v = conf(c).compatibility!!; assertEquals(0.0, (v * 20.0) - Math.round(v * 20.0), 1e-9, "$c: $v no está a 0.05") }
    }
    @Test fun conf_laConfianzaNoCambiaLaCifraCentralMasQueElRedondeo() {
        val ref = conf(1f).compatibility!!; for (c in grid.filter { it >= 0.5f }) assertTrue(abs(conf(c).compatibility!! - ref) <= 0.025 + 1e-9, "$c")
    }
    @Test fun conf_noSePenalizaPorDatosIncompletos() {
        val b = sc(base()); val conFaltante = E.evaluate(base() + it("x", HarmonyRole.BAG, null)); assertEquals(b, conFaltante.compatibility!!, 1e-9)
        assertEquals(Evaluability.PARTIAL, conFaltante.evaluability); assertTrue(conFaltante.provisional)
    }
    @Test fun conf_laCompuertaDeValidezDeUnArticuloEsExplicita() {
        // Un artículo con confianza < 0.35 no es una medición utilizable: se excluye y se declara (no es una penalización estética).
        fun t(c: Float) = E.evaluate(listOf(it("a", HarmonyRole.TOP, blue, c), it("b", HarmonyRole.BOTTOM, camel), it("z", HarmonyRole.FOOTWEAR, black)))
        assertEquals(ExclusionReason.LOW_CONFIDENCE, t(0.34f).items.first { it.id == "a" }.reason); assertEquals(ItemStatus.USED, t(0.35f).items.first { it.id == "a" }.status)
        assertTrue(t(0.34f).missing.any { it.contains("confianza de color muy baja") })
    }
    @Test fun conf_sinFalsaPrecisionEnLaExplicacion() {
        val r = conf(0.55f); assertTrue(r.explanation.contains("provisional")); assertFalse(Regex("\\d\\.\\d{2,}").containsMatchIn(r.explanation), "la explicación no cita decimales de la cifra")
        assertTrue(conf(0.4f).explanation.contains("No se muestra una puntuación"))
    }
}
