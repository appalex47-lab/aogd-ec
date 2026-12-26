package app.stylemate.core.model.color

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.photo.GarmentAnalyzer
import app.stylemate.core.model.photo.Pixels
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.test.*

/**
 * Ronda R4 de C2: estabilidad ante variaciones RGB pequeñas, acumulación de accesorios y robustez con las mediciones de C1.
 *
 * Las perturbaciones son reproducibles (semilla fija, sin muestras fuera de 0–255). Las «mediciones de C1» salen de imágenes
 * SINTÉTICAS generadas aquí y procesadas por `GarmentAnalyzer`; no son fotografías reales. Los umbrales de aceptación son los
 * medidos más un margen pequeño (no se afinaron para ocultar casos).
 */
class HarmonyStabilityTest {
    private val E = ColorHarmonyEngine
    private fun it(id: String, r: HarmonyRole, rgb: Int, c: Float = 1f) = HarmonyItem.fromRgb(id, r, rgb, c)
    private fun sc(items: List<HarmonyItem>) = E.evaluate(items).compatibility!!
    private fun cdiff(a: Double, b: Double): Double { val d = abs(a - b) % 360.0; return if (d > 180) 360 - d else d }

    // ---------------------------------------------------------------- 1. Perturbación RGB
    private val colors = mapOf(
        "Café" to 0x6F4E37, "Chocolate" to 0x3B2418, "Camel" to 0xC19A6B, "Beige" to 0xD9C7A8, "Arena" to 0xE6D2B5, "Caqui" to 0xC3B091,
        "Marino" to 0x1F2A44, "Azul eléctrico" to 0x0000FF, "Azul grisáceo" to 0x7A8CA3, "Azul pastel" to 0xA7C7E7, "Azul verdoso" to 0x1F8A8A,
        "Gris cálido" to 0xB8B09F, "Gris frío" to 0x8C949C, "Gris azulado" to 0x8A98A8, "Blanco roto" to 0xF5F0E6, "Negro azulado" to 0x0B0F1A,
        "Rojo" to 0xC0392B, "Vino" to 0x722F37, "Verde salvia" to 0x9CAF88, "Verde oliva" to 0x6B6B3A, "Rosa empolvado" to 0xD9A6A6, "Amarillo mostaza" to 0xE1AD01, "Terracota" to 0xE2725B)
    private val partners = listOf(listOf(0x2457B5), listOf(0xE67E22), listOf(0x27AE60), listOf(0xC8A06E, 0x000000))

    /** Rejilla completa {−m,0,+m}³ (canales independientes) más 40 muestras aleatorias con semilla fija; nada fuera de 0–255. */
    private fun perturb(rgb: Int, m: Int): List<Int> {
        val r = (rgb shr 16) and 255; val g = (rgb shr 8) and 255; val b = rgb and 255
        val d = LinkedHashSet<Triple<Int, Int, Int>>()
        for (a in listOf(-m, 0, m)) for (c in listOf(-m, 0, m)) for (e in listOf(-m, 0, m)) if (a != 0 || c != 0 || e != 0) d += Triple(a, c, e)
        val rnd = java.util.Random(4242L + rgb.toLong() * 31L + m)
        repeat(40) { d += Triple(rnd.nextInt(2 * m + 1) - m, rnd.nextInt(2 * m + 1) - m, rnd.nextInt(2 * m + 1) - m) }
        return d.filter { (a, c, e) -> (a != 0 || c != 0 || e != 0) && r + a in 0..255 && g + c in 0..255 && b + e in 0..255 }
            .map { (a, c, e) -> ((r + a) shl 16) or ((g + c) shl 8) or (b + e) }
    }
    private fun ctxScore(c: Int, p: List<Int>) = E.evaluateColors(listOf(c) + p).compatibility!!

    private class Stats(val n: Int, val over05: Double, val over10: Double, val p95: Double, val max: Double, val typeChanges: Double)
    private fun stats(mag: Int, only: Set<String>? = null): Stats {
        val d = ArrayList<Double>(); var types = 0; var n = 0
        for ((name, rgb) in colors) if (only == null || name in only) for (p in partners) {
            val base = E.evaluateColors(listOf(rgb) + p)
            for (q in perturb(rgb, mag)) { val r = E.evaluateColors(listOf(q) + p); d += abs(r.compatibility!! - base.compatibility!!); if (r.type != base.type) types++; n++ }
        }
        d.sort()
        return Stats(d.size, d.count { it > 0.05 }.toDouble() / d.size, d.count { it > 0.10 }.toDouble() / d.size, d[(0.95 * (d.size - 1)).roundToInt()], d.last(), types.toDouble() / n)
    }

    @Test fun pert_lasMuestrasSonReproduciblesYValidas() {
        for ((_, rgb) in colors) for (m in listOf(1, 2, 3, 5)) {
            val a = perturb(rgb, m); assertEquals(a, perturb(rgb, m))
            assertTrue(a.all { it in 0..0xFFFFFF } && a.none { it == rgb })
            val r = (rgb shr 16) and 255
            assertTrue(a.all { abs(((it shr 16) and 255) - r) <= m })
        }
        // canales independientes: existen muestras donde solo cambia uno y donde los tres cambian en sentidos distintos
        val v = perturb(0x808080, 2).map { Triple(((it shr 16) and 255) - 128, ((it shr 8) and 255) - 128, (it and 255) - 128) }
        assertTrue(v.any { it.first != 0 && it.second == 0 && it.third == 0 } && v.any { it.first > 0 && it.second < 0 && it.third != 0 })
    }

    @Test fun pert_lasDecisionesNoDependenDelRuidoPequeno() {
        val s1 = stats(1); val s2 = stats(2); val s3 = stats(3); val s5 = stats(5)
        println("R4 pert ±1: n=${s1.n} Δ>0.05 %.1f %% Δ>0.10 %.1f %% p95 %.3f máx %.3f | cambia esquema %.1f %%".format(100 * s1.over05, 100 * s1.over10, s1.p95, s1.max, 100 * s1.typeChanges))
        println("R4 pert ±2: n=${s2.n} Δ>0.05 %.1f %% Δ>0.10 %.1f %% p95 %.3f máx %.3f | cambia esquema %.1f %%".format(100 * s2.over05, 100 * s2.over10, s2.p95, s2.max, 100 * s2.typeChanges))
        println("R4 pert ±3: n=${s3.n} Δ>0.05 %.1f %% Δ>0.10 %.1f %% p95 %.3f máx %.3f | cambia esquema %.1f %%".format(100 * s3.over05, 100 * s3.over10, s3.p95, s3.max, 100 * s3.typeChanges))
        println("R4 pert ±5: n=${s5.n} Δ>0.05 %.1f %% Δ>0.10 %.1f %% p95 %.3f máx %.3f | cambia esquema %.1f %%".format(100 * s5.over05, 100 * s5.over10, s5.p95, s5.max, 100 * s5.typeChanges))
        // medido tras R4: ±1 máx 0.03, ±2 0.07, ±3 0.12 (0 % > 0.10), ±5 0.17 (0.4 % > 0.10)
        assertTrue(s1.max <= 0.04, "±1: ${s1.max}"); assertTrue(s2.max <= 0.08, "±2: ${s2.max}")
        assertTrue(s3.max <= 0.13 && s3.over10 <= 0.005 && s3.over05 <= 0.015, "±3: máx ${s3.max} >0.10: ${s3.over10} >0.05: ${s3.over05}")
        assertTrue(s5.max <= 0.18 && s5.p95 <= 0.05 && s5.over10 <= 0.01, "±5: máx ${s5.max} p95 ${s5.p95} >0.10: ${s5.over10}")
        // más ruido nunca mueve menos (monótono en la magnitud, en los máximos)
        assertTrue(s1.max <= s2.max && s2.max <= s3.max && s3.max <= s5.max)
    }

    @Test fun pert_losColoresDeCroaBajoSonLosMasSensiblesPeroAcotados() {
        // Cafés, camel, caqui, oliva, salvia, rosa empolvado, vino, mostaza, terracota: los de matiz menos fiable.
        val sensibles = setOf("Café", "Camel", "Caqui", "Verde oliva", "Verde salvia", "Rosa empolvado", "Vino", "Amarillo mostaza", "Terracota", "Beige")
        val s3 = stats(3, sensibles); val s5 = stats(5, sensibles)
        println("R4 sensibles ±3: máx %.3f p95 %.3f | ±5: máx %.3f p95 %.3f".format(s3.max, s3.p95, s5.max, s5.p95))
        assertTrue(s3.max <= 0.13, "±3 sensibles: ${s3.max}"); assertTrue(s5.max <= 0.18, "±5 sensibles: ${s5.max}")
        val estables = colors.keys - sensibles - setOf("Gris cálido", "Gris frío", "Gris azulado", "Blanco roto", "Negro azulado", "Chocolate", "Arena")
        val e5 = stats(5, estables)
        assertTrue(e5.max <= 0.04, "±5 estables: ${e5.max}")
    }

    @Test fun pert_losNeutrosNoCambianDeDecisionPorRuido() {
        // Para neutros y casi neutros la posición en la rueda no entra a la decisión: el matiz puede girar 90° y el resultado no cambia.
        val neutros = setOf("Gris cálido", "Gris frío", "Gris azulado", "Blanco roto", "Negro azulado", "Chocolate", "Arena")
        val s5 = stats(5, neutros); val s3 = stats(3, neutros)
        println("R4 neutros ±3: máx %.3f | ±5: máx %.3f".format(s3.max, s5.max))
        assertTrue(s3.max <= 0.0101 && s5.max <= 0.08, "neutros: ±3 ${s3.max} ±5 ${s5.max}")
        // y se comprueba que el ángulo sí gira mucho (la inestabilidad angular es real y no se esconde): blanco roto ±5
        val w0 = E.wheelHue(ColorMetrics.of(0xF5F0E6).labHue)
        val giro = perturb(0xF5F0E6, 5).maxOf { cdiff(E.wheelHue(ColorMetrics.of(it).labHue), w0) }
        assertTrue(giro > 60.0, "el matiz de un casi neutro gira $giro° y aun así no decide nada")
    }

    @Test fun pert_laAmplificacionAngularEstaMedidaYAcotada() {
        // wheelHue amplifica el matiz Lab como mucho 3.3 veces (tramo rojo→naranja); se mide sobre los 23 colores.
        var worst = 0.0
        for ((_, rgb) in colors) for (q in perturb(rgb, 2)) {
            val a = ColorMetrics.of(rgb); val b = ColorMetrics.of(q)
            val dl = cdiff(a.labHue, b.labHue); if (dl in 0.5..30.0 && a.chroma > 15) worst = maxOf(worst, cdiff(E.wheelHue(a.labHue), E.wheelHue(b.labHue)) / dl)
        }
        println("R4 amplificación angular observada (croma > 15): %.2f".format(worst))
        assertTrue(worst <= 3.3, "amplificación $worst")
    }

    @Test fun pert_laPendienteDelAjusteDeParejaEsAcotada() {
        // Peor pendiente de la cifra de una pareja respecto de la distancia en la rueda (por grado): tras R4 la transición vecinos → abierto es de 40°.
        val a = 0x2457B5; var worst = 0.0; var prev: Double? = null
        var h = 0.0
        while (h < 360.0) { val c = hsvRgb(h, 0.75, 0.80); val s = E.evaluateColors(listOf(a, c)).compatibility!!; if (prev != null) worst = maxOf(worst, abs(s - prev)); prev = s; h += 2.0 }
        println("R4 pareja: paso máximo por 2° de matiz HSV = %.3f".format(worst))
        assertTrue(worst <= 0.085, "paso máximo $worst")
    }
    private fun hsvRgb(h: Double, s: Double, v: Double): Int {
        val c = v * s; val x = c * (1 - abs((h / 60.0) % 2 - 1)); val mm = v - c
        val (r, g, b) = when ((h / 60.0).toInt() % 6) { 0 -> Triple(c, x, 0.0); 1 -> Triple(x, c, 0.0); 2 -> Triple(0.0, c, x); 3 -> Triple(0.0, x, c); 4 -> Triple(x, 0.0, c); else -> Triple(c, 0.0, x) }
        return ((Math.round((r + mm) * 255) shl 16) or (Math.round((g + mm) * 255) shl 8) or Math.round((b + mm) * 255)).toInt()
    }

    @Test fun pert_unColorApagadoNoCompiteComoUnoVivo() {
        // Cambio R4: la viveza que modula el recorte de un esquema sin armonía clásica es la del SEGUNDO color más intenso.
        // Un café o un salvia junto a un verde vivo compite menos que dos colores vivos a la misma distancia.
        val vivos = E.evaluateColors(listOf(0xE67E22, 0x27AE60)).compatibility!!       // naranja vivo + verde vivo (≈ 120°)
        val apagado = E.evaluateColors(listOf(0x9CAF88, 0xC8A06E)).compatibility!!    // salvia + camel (apagados)
        val mixto = E.evaluateColors(listOf(0x6F4E37, 0x27AE60)).compatibility!!       // café (apagado) + verde vivo
        println("R4 competencia: vivos %.2f | mixto %.2f | apagados %.2f".format(vivos, mixto, apagado))
        assertTrue(mixto >= vivos - 0.005, "un apagado compite como mínimo igual que un vivo: $mixto vs $vivos")
    }

    // ---------------------------------------------------------------- 2. Acumulación de accesorios
    private val blue = 0x2457B5; private val camel = 0xC8A06E; private val black = 0x1A1A1A; private val red = 0xC0392B
    private fun base() = listOf(it("t", HarmonyRole.TOP, blue), it("b", HarmonyRole.BOTTOM, camel), it("z", HarmonyRole.FOOTWEAR, black))
    private fun neutralBase() = listOf(it("t", HarmonyRole.TOP, 0xF5F5F5), it("b", HarmonyRole.BOTTOM, 0x1F2A44), it("z", HarmonyRole.FOOTWEAR, 0x5C3A21))
    private fun a(id: String, r: HarmonyRole, rgb: Int) = it(id, r, rgb)
    private fun scenarios(): Map<String, List<HarmonyItem>> = linkedMapOf(
        "A" to listOf(),
        "B" to listOf(a("x1", HarmonyRole.BELT, red)),
        "C" to listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, red)),
        "D" to listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, 0x7A1F18)),
        "E" to listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, 0x27AE60)),
        "F" to listOf(a("x1", HarmonyRole.BELT, camel), a("x2", HarmonyRole.BAG, blue)),
        "G" to listOf(a("x1", HarmonyRole.BELT, black), a("x2", HarmonyRole.BAG, 0x808080)),
        "H" to listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, black)),
        "I" to listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, camel)),
        "J" to listOf(a("x1", HarmonyRole.BELT, camel), a("x2", HarmonyRole.BAG, blue), a("x3", HarmonyRole.SCARF, camel)),
        "K" to listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, 0x27AE60), a("x3", HarmonyRole.SCARF, 0x8E44AD)),
        "L" to listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, 0x27AE60), a("x3", HarmonyRole.SCARF, 0x8E44AD), a("x4", HarmonyRole.HEADWEAR, 0xF1C40F)))

    @Test fun acum_matrizDeEscenariosSobreLaMismaBase() {
        val ref = sc(base()); val s = scenarios().mapValues { (_, v) -> sc(base() + v) }
        println("R4 acumulación (base ${"%.2f".format(ref)}): " + s.entries.joinToString(" ") { "${it.key}=%.2f".format(it.value) })
        assertEquals(0.85, s.getValue("A"), 0.0051)
        // coordinados y neutros: sin penalización alguna (F, G, J); un neutro calma, no suma (H, I ≤ 0.03 de penalización)
        for (k in listOf("F", "G", "J")) assertTrue(s.getValue(k) >= ref - 0.005, "$k = ${s[k]}")
        for (k in listOf("H", "I")) assertTrue(s.getValue(k) in (ref - 0.03)..(ref + 0.005), "$k = ${s[k]}")
        // un acento rojo pequeño: penalización leve; dos rojos idénticos: más, pero la misma que la masa equivalente (ver abajo)
        assertTrue(s.getValue("B") in 0.74..0.82, "B = ${s["B"]}")
        assertTrue(s.getValue("C") in 0.50..0.60, "C = ${s["C"]}")
        assertTrue(s.getValue("C") < s.getValue("B"))
        // dos rojos de luminosidad distinta no puntúan peor que dos idénticos (el segundo tono suma menos conflicto, no más)
        assertTrue(s.getValue("D") >= s.getValue("C") - 0.005, "D=${s["D"]} C=${s["C"]}")
        // dos conflictivos distintos y tres conflictivos penalizan
        assertTrue(s.getValue("E") <= ref - 0.05 && s.getValue("K") <= ref - 0.05, "E=${s["E"]} K=${s["K"]}")
    }

    @Test fun acum_repetirUnAcentoNoEsUnSegundoConflicto() {
        // El conflicto es del COLOR, no del artículo: la misma masa roja repartida en dos artículos puntúa igual (±0.01) que en otros dos
        // con el mismo peso total, sea cual sea el rol (cinturón .2 + gorra .25 = bolsa .35 + reloj .1).
        val x = sc(base() + listOf(a("p", HarmonyRole.BELT, red), a("q", HarmonyRole.HEADWEAR, red)))
        val y = sc(base() + listOf(a("p", HarmonyRole.BAG, red), a("q", HarmonyRole.WATCH, red)))
        assertEquals(x, y, 0.0101)
        // y se suma masa, no penalizaciones: dos cinturones (0.2 + 0.2) pesan igual que cuatro relojes (4 × 0.1)
        val relojes = sc(base() + (0 until 4).map { a("w$it", HarmonyRole.WATCH, red) })
        val cinturones = sc(base() + listOf(a("p", HarmonyRole.BELT, red), a("q", HarmonyRole.BELT, red)))
        assertEquals(cinturones, relojes, 0.0101)
    }

    @Test fun acum_repetirUnColorQueYaEstaEnLaRopaNoPenaliza() {
        val ref = sc(base())
        // bolsa y cinturón camel (el pantalón es camel) y bufanda azul (la camisa es azul): refuerzo, ninguna penalización
        for (extra in listOf(listOf(a("x", HarmonyRole.BAG, camel), a("y", HarmonyRole.BELT, camel)), listOf(a("x", HarmonyRole.SCARF, blue)),
            listOf(a("x", HarmonyRole.BAG, camel), a("y", HarmonyRole.SCARF, blue), a("z", HarmonyRole.HEADWEAR, blue)))) {
            assertTrue(sc(base() + extra) >= ref - 0.01, "${sc(base() + extra)}")
        }
        // sobre una base neutra, repetir un mismo acento rojo en dos accesorios nunca resta
        val n = sc(neutralBase())
        assertTrue(sc(neutralBase() + listOf(a("x", HarmonyRole.BELT, red), a("y", HarmonyRole.BAG, red))) >= n - 0.005)
    }

    @Test fun acum_bajoElTopeNingunAccesorioConflictivoSubeLaCifra() {
        // Sin dilución (suma de pesos de rol ≤ 0.6) añadir un accesorio de color conflictivo no mejora el resultado más allá del redondeo.
        val w = mapOf(HarmonyRole.WATCH to 0.1, HarmonyRole.JEWELRY to 0.1, HarmonyRole.GLASSES to 0.1, HarmonyRole.BELT to 0.2, HarmonyRole.BAG to 0.35, HarmonyRole.SCARF to 0.3, HarmonyRole.HEADWEAR to 0.25)
        val pool = listOf(0xC0392B, 0x27AE60, 0x8E44AD, 0xF1C40F, 0xE67E22, 0xE84393, 0x16A0A0)
        val rnd = java.util.Random(77); var steps = 0; var worstUp = 0.0
        for (b in listOf(base(), neutralBase())) repeat(300) {
            val roles = w.keys.toList().shuffled(rnd).take(4); val cols = List(4) { pool[rnd.nextInt(pool.size)] }
            var prev = sc(b)
            for (n in 1..4) {
                if ((0 until n).sumOf { w.getValue(roles[it]) } > 0.6001) break
                val cur = sc(b + (0 until n).map { i -> a("a$i", roles[i], cols[i]) }); steps++; worstUp = maxOf(worstUp, cur - prev); prev = cur
            }
        }
        println("R4 bajo el tope: $steps pasos, mayor subida %.3f".format(worstUp))
        assertTrue(steps > 500); assertTrue(worstUp <= 0.03, "mayor subida $worstUp")
    }

    @Test fun acum_sobreElTopeElReparto_esUnaLimitacionAcotada() {
        // Por encima del tope conjunto (0.6) los accesorios se reparten un presupuesto fijo de masa: añadir uno diluye a los demás.
        // Es el diseño del tope, no un error de conteo; se fija su alcance medido (hasta +0.15) para que no crezca sin aviso.
        val w = mapOf(HarmonyRole.WATCH to 0.1, HarmonyRole.JEWELRY to 0.1, HarmonyRole.GLASSES to 0.1, HarmonyRole.BELT to 0.2, HarmonyRole.BAG to 0.35, HarmonyRole.SCARF to 0.3, HarmonyRole.HEADWEAR to 0.25)
        val pool = listOf(0xC0392B, 0x27AE60, 0x8E44AD, 0xF1C40F, 0xE67E22, 0xE84393, 0x16A0A0)
        val rnd = java.util.Random(77); var worstUp = 0.0; var worstDown = 0.0
        repeat(400) {
            val roles = w.keys.toList().shuffled(rnd).take(4); val cols = List(4) { pool[rnd.nextInt(pool.size)] }
            var prev = sc(base())
            for (n in 1..4) { val cur = sc(base() + (0 until n).map { i -> a("a$i", roles[i], cols[i]) }); worstUp = maxOf(worstUp, cur - prev); worstDown = minOf(worstDown, cur - prev); prev = cur }
        }
        println("R4 sobre el tope (incluye el reparto): mayor subida %.3f mayor bajada %.3f".format(worstUp, worstDown))
        assertTrue(worstUp <= 0.15, "subida $worstUp"); assertTrue(worstDown >= -0.30, "bajada $worstDown")
    }

    @Test fun acum_elTopeSeMantiene() {
        // 3, 4 y 6 accesorios idénticos pesan igual una vez superado el tope (la masa total de accesorios no crece)
        val roles = listOf(HarmonyRole.BELT, HarmonyRole.BAG, HarmonyRole.SCARF, HarmonyRole.HEADWEAR, HarmonyRole.WATCH, HarmonyRole.JEWELRY)
        val shares = (3..6).map { n ->
            val r = E.evaluate(base() + (0 until n).map { a("x$it", roles[it], red) })
            r.usedColors.filter { it.itemId.startsWith("x") }.sumOf { it.effectiveWeight } / r.usedColors.sumOf { it.effectiveWeight }
        }
        println("R4 masa de accesorios con 3..6: " + shares.joinToString { "%.3f".format(it) })
        assertTrue(shares.max() - shares.min() < 0.03, "$shares")
        assertTrue(shares.max() < 0.20)
    }

    @Test fun acum_unAccesorioPequenoNoInvalidaElConjunto() {
        for (role in listOf(HarmonyRole.WATCH, HarmonyRole.JEWELRY, HarmonyRole.GLASSES))
            for (c in listOf(red, 0x27AE60, 0xF1C40F, 0x8E44AD)) assertEquals(0.85, sc(base() + a("x", role, c)), 0.0051, "$role %06X".format(c))
    }

    @Test fun acum_sinBonosPorEtiqueta() {
        // Ningún accesorio ni conjunto de accesorios sube un conjunto complementario sin conflicto por encima de su cifra, ni un neutro por encima de +0.03
        val pool = listOf(red, 0x27AE60, 0x8E44AD, 0xF1C40F, black, 0x808080, camel, blue, 0xF5F5F5)
        val rnd = java.util.Random(5); val rb = sc(base()); val nb = sc(neutralBase())
        repeat(300) {
            val items = List(1 + rnd.nextInt(3)) { i -> a("a$i", listOf(HarmonyRole.BELT, HarmonyRole.BAG, HarmonyRole.SCARF, HarmonyRole.WATCH).shuffled(rnd)[0], pool[rnd.nextInt(pool.size)]) }
            assertTrue(sc(base() + items) <= rb + 0.0051, "base complementaria subió: ${sc(base() + items)}")
            assertTrue(sc(neutralBase() + items) <= nb + 0.0301, "base neutra subió más de +0.03: ${sc(neutralBase() + items)}")
        }
    }

    @Test fun acum_curvaPorProporcionYPorDistanciaCromatica() {
        // por proporción: sin saltos (≤ 0.045 por paso del 5 % de rojo en la bolsa) y no creciente
        var prev: Double? = null; var worst = 0.0
        for (p in 0..20) {
            val red5 = p / 20.0
            val bag = HarmonyItem("x", HarmonyRole.BAG, if (red5 <= 0.0) listOf(WeightedColor(black, 1.0)) else if (red5 >= 1.0) listOf(WeightedColor(red, 1.0)) else listOf(WeightedColor(red, red5), WeightedColor(black, 1 - red5)))
            val s = sc(base() + bag); if (prev != null) { worst = maxOf(worst, prev - s); assertTrue(s <= prev + 0.0101, "no creciente en p=$p") }; prev = s
        }
        assertTrue(worst <= 0.045, "paso máximo $worst")
        // por distancia cromática: un cinturón rojo + bolsa que repite el rojo (0°) o su vecino cálido; el matiz que cae en el camel se absorbe sin conflicto
        val absorbido = sc(base() + listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, hsvRgb(30.0, 0.75, 0.8))))
        assertTrue(absorbido >= sc(base() + a("x1", HarmonyRole.BELT, red)) - 0.03, "naranja-camel junto al rojo: $absorbido")
    }

    @Test fun acum_lasExplicacionesCoincidenConElResultado() {
        val b = E.evaluate(base() + a("x1", HarmonyRole.BELT, red)); val c = E.evaluate(base() + listOf(a("x1", HarmonyRole.BELT, red), a("x2", HarmonyRole.BAG, red)))
        assertTrue(b.conflicts.any { it.code == "ACCENT_CLASH" } && b.explanation.contains("acento", true), b.explanation)
        assertTrue(c.conflicts.isNotEmpty() && c.compatibility!! < b.compatibility!!)
        assertTrue(c.explanation.contains("rojo", true), c.explanation)
        val f = E.evaluate(base() + listOf(a("x1", HarmonyRole.BELT, camel), a("x2", HarmonyRole.BAG, blue)))
        assertTrue(f.conflicts.isEmpty(), "coordinados sin hallazgos de conflicto: ${f.conflicts}")
    }

    // ---------------------------------------------------------------- 3. Robustez con datos de C1 (imágenes sintéticas)
    private fun opaque(rgb: Int) = rgb or (0xFF shl 24)
    private fun garment(f: (Int, Int) -> Int) = Pixels(120, 120, IntArray(120 * 120) { i -> val x = i % 120; val y = i / 120; if (x in 15 until 105 && y in 10 until 110) opaque(f(x, y)) else 0 })
    private fun scale(rgb: Int, k: Double): Int {
        fun c(v: Int): Int = (v * k).roundToInt().coerceIn(0, 255)
        return (c((rgb shr 16) and 255) shl 16) or (c((rgb shr 8) and 255) shl 8) or c(rgb and 255)
    }
    private fun noisy(rgb: Int, s: Double, r: java.util.Random): Int {
        fun c(v: Int): Int = (v + r.nextGaussian() * s).roundToInt().coerceIn(0, 255)
        return (c((rgb shr 16) and 255) shl 16) or (c((rgb shr 8) and 255) shl 8) or c(rgb and 255)
    }

    @Test fun c1_laMedicionSinteticaNoMueveDeFormaDesproporcionadaLaArmonia() {
        val tops = listOf(0x6F4E37, 0xC19A6B, 0xD9C7A8, 0x1F2A44, 0x7A8CA3, 0xC0392B, 0x722F37, 0x9CAF88, 0x6B6B3A, 0xD9A6A6, 0xE1AD01, 0xE2725B)
        val bottoms = listOf(0x4A6FA5 to 0xF5F5F5, 0xC8A06E to 0x1A1A1A, 0x8C949C to 0x1F2A44)
        var n = 0; var worst = 0.0; val d = ArrayList<Double>()
        for (rgb in tops) {
            val r = java.util.Random(rgb.toLong() * 7)
            val conds = listOf<(Int, Int) -> Int>({ _, _ -> noisy(rgb, 3.0, r) }, { _, _ -> noisy(rgb, 6.0, r) }, { _, _ -> scale(rgb, 0.85) }, { _, _ -> scale(rgb, 1.12) },
                { x, _ -> scale(rgb, 0.8 + 0.35 * (x - 15) / 90.0) }, { x, _ -> if (x < 40) scale(rgb, 0.7) else rgb })
            for (f in conds) {
                val an = assertNotNull(GarmentAnalyzer.analyze(garment(f), useAlpha = true)); val det = an.toDetection()
                for ((b, z) in bottoms) {
                    val ref = sc(listOf(it("t", HarmonyRole.TOP, rgb), it("b", HarmonyRole.BOTTOM, b), it("z", HarmonyRole.FOOTWEAR, z)))
                    val got = E.evaluate(listOf(HarmonyItem.fromDetection("t", HarmonyRole.TOP, det, "x"), it("b", HarmonyRole.BOTTOM, b), it("z", HarmonyRole.FOOTWEAR, z)))
                    val diff = abs(got.compatibility!! - ref); d += diff; worst = maxOf(worst, diff); n++
                }
            }
        }
        d.sort(); println("R4 C1 (imágenes SINTÉTICAS): n=$n Δ media %.3f p95 %.3f máx %.3f".format(d.average(), d[(0.95 * (d.size - 1)).roundToInt()], worst))
        assertTrue(n >= 200); assertTrue(worst <= 0.13, "máx $worst"); assertTrue(d[(0.95 * (d.size - 1)).roundToInt()] <= 0.07)
    }

    @Test fun c1_laConfianzaDelArticuloNoCambiaLaCifraSoloSuPresentacion() {
        val b = listOf(it("b", HarmonyRole.BOTTOM, camel), it("z", HarmonyRole.FOOTWEAR, black))
        val ref = sc(listOf(it("t", HarmonyRole.TOP, blue, 1f)) + b)
        var prevWidth = -1.0
        for (c in listOf(1.0f, 0.9f, 0.75f, 0.6f, 0.5f, 0.4f, 0.36f, 0.35f)) {
            val r = E.evaluate(listOf(it("t", HarmonyRole.TOP, blue, c)) + b)
            assertEquals(ref, r.compatibility!!, 0.0501, "conf=$c")
            val w = r.compatibilityRange!!.let { x -> x.endInclusive - x.start }
            assertTrue(w >= prevWidth - 1e-6, "el rango no se estrecha al bajar la confianza: $c"); prevWidth = w
        }
    }

    @Test fun c1_losSecundariosEntranPorProporcionYNoPorSuMera_existencia() {
        // Una prenda de rayas 75/25 con un segundo color neutro puntúa casi igual que la lisa; con un segundo color vivo, menos, pero acotado.
        val lisa = sc(listOf(it("t", HarmonyRole.TOP, 0x6F4E37), it("b", HarmonyRole.BOTTOM, 0x4A6FA5), it("z", HarmonyRole.FOOTWEAR, 0xF5F5F5)))
        val raya = HarmonyItem("t", HarmonyRole.TOP, listOf(WeightedColor(0x6F4E37, 0.75), WeightedColor(0xE8E8E8, 0.25)))
        assertTrue(abs(sc(listOf(raya, it("b", HarmonyRole.BOTTOM, 0x4A6FA5), it("z", HarmonyRole.FOOTWEAR, 0xF5F5F5))) - lisa) <= 0.06)
        val vivo = HarmonyItem("t", HarmonyRole.TOP, listOf(WeightedColor(0x6F4E37, 0.75), WeightedColor(0xC0392B, 0.25)))
        assertTrue(sc(listOf(vivo, it("b", HarmonyRole.BOTTOM, 0x4A6FA5), it("z", HarmonyRole.FOOTWEAR, 0xF5F5F5))) >= lisa - 0.30)
    }

    // ---------------------------------------------------------------- 4. Determinismo
    @Test fun det_laMismaEntradaDaElMismoResultadoYSePermutaSinCambio() {
        val items = base() + scenarios().getValue("K")
        val ref = E.evaluate(items); val rnd = java.util.Random(3)
        repeat(100) { val r = E.evaluate(items.shuffled(rnd)); assertEquals(ref.compatibility, r.compatibility); assertEquals(ref.type, r.type); assertEquals(ref.explanation, r.explanation) }
        for ((_, rgb) in colors.entries.take(6)) for (q in perturb(rgb, 3).take(10)) assertEquals(E.evaluateColors(listOf(q, blue)).compatibility, E.evaluateColors(listOf(q, blue)).compatibility)
    }
}
