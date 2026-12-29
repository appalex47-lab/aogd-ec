package app.stylemate.core.model.photo

import app.stylemate.core.model.engine.WeatherAdvice
import app.stylemate.core.model.engine.DayOutlook
import app.stylemate.core.model.engine.HourPoint
import app.stylemate.core.model.engine.Weather
import java.util.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/** Imágenes sintéticas: sirven para verificar la lógica, NO sustituyen las pruebas con fotos reales (§15). */
private object Synth {
    fun rgb(r: Int, g: Int, b: Int) = (0xFF shl 24) or (r shl 16) or (g shl 8) or b

    fun canvas(w: Int, h: Int, bg: Int) = IntArray(w * h) { bg }

    fun noisyBg(w: Int, h: Int, base: Int, amp: Int, seed: Long = 1): IntArray {
        val rnd = Random(seed)
        return IntArray(w * h) {
            fun ch(c: Int) = (c + rnd.nextInt(2 * amp + 1) - amp).coerceIn(0, 255)
            rgb(ch((base shr 16) and 255), ch((base shr 8) and 255), ch(base and 255))
        }
    }

    /** "Camiseta": torso + mangas, con rayas para dar textura (y enfoque medible). */
    fun shirt(px: IntArray, w: Int, h: Int, cx: Int, top: Int, size: Int, a: Int = rgb(30, 60, 140), b: Int = rgb(200, 60, 50)) {
        fun fill(l: Int, t: Int, r: Int, bt: Int) { for (y in t..bt) for (x in l..r) if (x in 0 until w && y in 0 until h) px[y * w + x] = if ((x / 6) % 2 == 0) a else b }
        fill(cx - size / 3, top, cx + size / 3, top + size)            // torso
        fill(cx - size / 2, top, cx + size / 2, top + size / 4)        // mangas
    }

    fun rect(px: IntArray, w: Int, h: Int, l: Int, t: Int, r: Int, b: Int, c: Int) { for (y in t..b) for (x in l..r) if (x in 0 until w && y in 0 until h) px[y * w + x] = c }

    fun blur(px: IntArray, w: Int, h: Int, r: Int, times: Int = 3): IntArray {
        var cur = px
        repeat(times) {
            val out = IntArray(px.size)
            for (y in 0 until h) for (x in 0 until w) {
                var sr = 0; var sg = 0; var sb = 0; var n = 0
                for (dy in -r..r) for (dx in -r..r) { val xx = (x + dx).coerceIn(0, w - 1); val yy = (y + dy).coerceIn(0, h - 1); val c = cur[yy * w + xx]; sr += (c shr 16) and 255; sg += (c shr 8) and 255; sb += c and 255; n++ }
                out[y * w + x] = rgb(sr / n, sg / n, sb / n)
            }
            cur = out
        }
        return cur
    }

    fun truth(w: Int, h: Int, cx: Int, top: Int, size: Int): BooleanArray {
        val t = BooleanArray(w * h)
        for (y in top..top + size) for (x in cx - size / 3..cx + size / 3) t[y * w + x] = true
        for (y in top..top + size / 4) for (x in cx - size / 2..cx + size / 2) t[y * w + x] = true
        return t
    }

    fun iou(a: BooleanArray, b: BooleanArray): Double {
        var i = 0; var u = 0
        for (k in a.indices) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++ }
        return i.toDouble() / u
    }
}

class SegmentationTest {
    private val w = 320; private val h = 400

    @Test fun fondoLisoSeparaLaPrenda() {
        val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225)); Synth.shirt(px, w, h, 160, 90, 220)
        val r = BackgroundSegmenter.segment(Pixels(w, h, px))
        assertTrue(r.confidence >= 0.8, "conf=${r.confidence}")
        assertTrue(Synth.iou(MaskOps.binarize(r.mask), Synth.truth(w, h, 160, 90, 220)) >= 0.95)
    }

    @Test fun fondoConRuidoLeveTambienFunciona() {
        val px = Synth.noisyBg(w, h, Synth.rgb(120, 110, 100), 6); Synth.shirt(px, w, h, 160, 90, 220)
        val r = BackgroundSegmenter.segment(Pixels(w, h, px))
        assertTrue(Synth.iou(MaskOps.binarize(r.mask), Synth.truth(w, h, 160, 90, 220)) >= 0.9, "conf=${r.confidence}")
    }

    @Test fun fondoMuyRuidosoBajaLaConfianza() {
        val px = Synth.noisyBg(w, h, Synth.rgb(120, 110, 100), 90); Synth.shirt(px, w, h, 160, 90, 220)
        val r = BackgroundSegmenter.segment(Pixels(w, h, px))
        assertTrue(r.confidence < 0.6, "no debe fingir seguridad: ${r.confidence}")
    }

    @Test fun blancoSobreBlancoNoSeDaPorBueno() {
        val px = Synth.canvas(w, h, Synth.rgb(240, 240, 240))
        Synth.rect(px, w, h, 100, 100, 220, 300, Synth.rgb(244, 244, 244))
        val r = BackgroundSegmenter.segment(Pixels(w, h, px))
        val refined = MaskRefiner.refine(r.mask, Pixels(w, h, px), r.confidence)
        val level = refined?.let { QualityReport.of(it.findings).level }
        assertTrue(refined == null || level != QualityLevel.ADEQUATE, "no debe aprobar blanco sobre blanco ($level)")
    }
}

class QualityTest {
    private val w = 320; private val h = 400
    private fun good(): IntArray { val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225)); Synth.shirt(px, w, h, 160, 90, 220); return px }
    private fun report(px: IntArray): QualityReport {
        val p = Pixels(w, h, px); val r = BackgroundSegmenter.segment(p)
        val refined = MaskRefiner.refine(r.mask, p, r.confidence)
        return QualityReport.of(PhotoQuality.assessImage(p, 1600, 2000) + (refined?.findings ?: listOf(Finding(QualityIssue.NO_SUBJECT, Severity.BLOCKING))))
    }
    private fun issues(r: QualityReport) = r.findings.map { it.issue }.toSet()

    @Test fun fotoBuenaEsAdecuada() { val r = report(good()); assertEquals(QualityLevel.ADEQUATE, r.level, r.findings.toString()) }

    @Test fun detectaBorrosa() {
        val r = report(Synth.blur(good(), w, h, 4))
        assertTrue(QualityIssue.BLURRY in issues(r), r.findings.toString())
    }

    @Test fun prendaLisaNitidaNoSeMarcaBorrosa() {
        val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225)); Synth.rect(px, w, h, 90, 90, 230, 320, Synth.rgb(30, 60, 140))
        assertFalse(QualityIssue.BLURRY in issues(report(px)))
    }

    @Test fun detectaPocaLuz() {
        val dark = good().map { c -> Synth.rgb(((c shr 16) and 255) / 6, ((c shr 8) and 255) / 6, (c and 255) / 6) }.toIntArray()
        assertTrue(QualityIssue.TOO_DARK in issues(report(dark)))
    }

    @Test fun resolucionBajaBloquea() {
        val p = Pixels(w, h, good())
        val f = PhotoQuality.assessImage(p, 300, 380)
        assertTrue(f.any { it.issue == QualityIssue.LOW_RESOLUTION && it.severity == Severity.BLOCKING })
    }

    @Test fun detectaVariasPrendas() {
        val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225))
        Synth.shirt(px, w, h, 90, 60, 120); Synth.shirt(px, w, h, 235, 220, 120, Synth.rgb(20, 120, 60), Synth.rgb(240, 200, 40))
        assertTrue(QualityIssue.MULTIPLE_ITEMS in issues(report(px)), report(px).findings.toString())
    }

    @Test fun detectaPrendaCortada() {
        val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225)); Synth.shirt(px, w, h, 60, 100, 330)
        assertTrue(QualityIssue.CUT_OFF in issues(report(px)), report(px).findings.toString())
    }

    @Test fun detectaPrendaMuyPequena() {
        val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225)); Synth.shirt(px, w, h, 160, 180, 40)
        assertTrue(QualityIssue.SUBJECT_TOO_SMALL in issues(report(px)), report(px).findings.toString())
    }

    @Test fun losMensajesNoUsanTerminosTecnicos() {
        val banned = listOf("máscara", "segmentación", "inferencia", "algoritmo", "píxel")
        QualityIssue.entries.forEach { i -> banned.forEach { assertFalse(i.message.contains(it, true), "${i.name}: ${i.message}") } }
    }
}

class MaskOpsTest {
    @Test fun rellenaHuecoPequenoPeroRespetaElGrande() {
        val w = 120; val h = 120
        val on = BooleanArray(w * h); for (y in 10..110) for (x in 10..110) on[y * w + x] = true
        for (y in 30..31) for (x in 30..31) on[y * w + x] = false        // hueco pequeño: artefacto
        for (y in 60..90) for (x in 60..90) on[y * w + x] = false        // hueco grande: encaje / espacio real
        val out = MaskOps.fillSmallHoles(on, w, h)
        assertTrue(out[30 * w + 30]); assertFalse(out[70 * w + 70])
    }

    @Test fun conservaUnCordonDelgadoConectado() {
        val w = 200; val h = 200
        val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225)); Synth.rect(px, w, h, 60, 40, 140, 120, Synth.rgb(30, 60, 140))
        Synth.rect(px, w, h, 99, 120, 100, 175, Synth.rgb(30, 60, 140))   // cordón de 2 px
        val p = Pixels(w, h, px); val r = BackgroundSegmenter.segment(p)
        val ref = assertNotNull(MaskRefiner.refine(r.mask, p, r.confidence))
        assertTrue(ref.alpha.a(99, 160) > 0 || ref.alpha.a(100, 160) > 0, "el cordón se perdió")
        assertTrue(ref.box.bottom >= 170, "el recorte lo cortaría")
    }

    @Test fun quitaMotasAisladas() {
        val w = 100; val h = 100
        val on = BooleanArray(w * h); for (y in 20..80) for (x in 20..80) on[y * w + x] = true
        on[5 * w + 5] = true; on[5 * w + 6] = true
        val out = MaskOps.removeSpecks(on, w, h)
        assertFalse(out[5 * w + 5]); assertTrue(out[50 * w + 50])
    }

    @Test fun alfaFinalInteriorOpacoYExteriorTransparente() {
        val w = 60; val h = 60
        val on = BooleanArray(w * h); for (y in 15..45) for (x in 15..45) on[y * w + x] = true
        val a = MaskOps.edgeAlpha(on, w, h)
        assertEquals(255, a.a(30, 30)); assertEquals(0, a.a(2, 2)); assertTrue(a.a(15, 30) in 1..254)
    }

    @Test fun redimensionarConservaLaForma() {
        val m = Mask.fromBooleans(10, 10, BooleanArray(100) { (it % 10) in 3..6 && (it / 10) in 3..6 })
        val big = MaskOps.resize(m, 40, 40)
        assertTrue(big.a(20, 20) > 200); assertEquals(0, big.a(2, 2))
    }
}

class LayoutTest {
    @Test fun noEstiraYCentra() {
        val box = Box(100, 50, 299, 449)      // 200 x 400
        val p = CanvasLayout.fit(box)
        assertEquals(box.width.toDouble() / box.height, p.drawWidth.toDouble() / p.drawHeight, 0.01)
        assertTrue(p.dx >= (CanvasLayout.CANVAS * CanvasLayout.MARGIN).toInt() - 1)
        assertTrue(kotlin.math.abs(p.dx - (CanvasLayout.CANVAS - p.drawWidth - p.dx)) <= 1)
        assertTrue(kotlin.math.abs(p.dy - (CanvasLayout.CANVAS - p.drawHeight - p.dy)) <= 1)
    }

    @Test fun noAmpliaMasDeLoPermitido() {
        val p = CanvasLayout.fit(Box(0, 0, 19, 19))
        assertTrue(p.scale <= CanvasLayout.MAX_UPSCALE)
    }

    @Test fun recorteConRellenoNoSaleDeLaImagen() {
        val b = CanvasLayout.padded(Box(0, 0, 49, 49), 50, 50)
        assertEquals(0, b.left); assertEquals(49, b.right)
    }
}

class CompositorTest {
    @Test fun elInteriorConservaExactamenteSuColorYElBordeNoTraeHalo() {
        val w = 40; val h = 40
        val px = IntArray(w * h) { Synth.rgb(240, 240, 240) }            // fondo claro
        Synth.rect(px, w, h, 10, 10, 29, 29, Synth.rgb(30, 60, 140))     // prenda azul
        val on = BooleanArray(w * h) { (it % w) in 10..29 && (it / w) in 10..29 }
        val alpha = MaskOps.edgeAlpha(on, w, h)
        val out = Compositor.applyAlpha(Pixels(w, h, px), alpha)
        assertEquals(Synth.rgb(30, 60, 140), out[20 * w + 20])           // interior idéntico
        assertEquals(0, out[2 * w + 2])                                  // fuera: transparente
        val edge = out[20 * w + 10]; val a = (edge ushr 24) and 255
        assertTrue(a in 1..254)
        // El borde toma el azul de la prenda, no el gris claro del fondo.
        assertEquals(30, (edge shr 16) and 255)
    }
}

class PerformanceTest {
    @Test fun segmentaYRefinaEnTiempoRazonableEnJvm() {
        val w = 576; val h = 768
        val px = Synth.canvas(w, h, Synth.rgb(235, 232, 225)); Synth.shirt(px, w, h, 288, 150, 400)
        val t0 = System.nanoTime()
        val p = Pixels(w, h, px); val r = BackgroundSegmenter.segment(p); MaskRefiner.refine(r.mask, p, r.confidence)
        val ms = (System.nanoTime() - t0) / 1_000_000
        println("segmentación clásica + refinado a ${w}x$h: $ms ms (JVM de escritorio)")
        assertTrue(ms < 5_000, "tardó $ms ms")
    }
}

class HangerTrimmerTest {
    private val w = 400; private val h = 500

    private fun shirt(): BooleanArray {
        val on = BooleanArray(w * h)
        for (y in 150..450) for (x in 120..280) on[y * w + x] = true      // torso
        for (y in 150..230) for (x in 60..340) on[y * w + x] = true       // mangas
        return on
    }

    @Test fun quitaElGanchoDelgadoCentral() {
        val on = shirt()
        for (y in 90..149) for (x in 198..201) on[y * w + x] = true       // cuello del gancho (4 px)
        for (y in 90..94) for (x in 198..215) on[y * w + x] = true        // curva del gancho
        val out = HangerTrimmer.trim(on, w, h)
        assertFalse(out[100 * w + 199], "el gancho debería desaparecer")
        assertTrue(out[300 * w + 200] && out[160 * w + 70], "la prenda debe quedar intacta")
        val lost = on.indices.count { on[it] && !out[it] }
        assertTrue(lost < 600, "solo debe perder el gancho, perdió $lost px")
    }

    @Test fun noTocaTirantesNiPrendasSinGancho() {
        val on = BooleanArray(w * h)
        for (y in 200..450) for (x in 100..300) on[y * w + x] = true      // cuerpo
        for (y in 100..199) { for (x in 130..135) on[y * w + x] = true; for (x in 265..270) on[y * w + x] = true }  // tirantes
        val out = HangerTrimmer.trim(on, w, h)
        assertTrue(out[150 * w + 132] && out[150 * w + 267], "los tirantes deben conservarse")
        val plain = shirt()
        assertEquals(plain.count { it }, HangerTrimmer.trim(plain, w, h).count { it })
    }
}

class ColorCleanupTest {
    private val w = 400; private val h = 500
    private val wood = Synth.rgb(200, 140, 70); private val navy = Synth.rgb(25, 35, 70); private val gray = Synth.rgb(125, 125, 130)

    private class Scene(val px: IntArray, val on: BooleanArray)

    /** Playera azul marino sobre madera; opcionalmente cuerpo de gancho gris arriba y un trozo de madera atrapado. */
    private fun scene(hanger: Boolean, pocket: Boolean, whiteCollar: Boolean = false): Scene {
        val px = Synth.canvas(w, h, wood); val on = BooleanArray(w * h)
        fun fill(l: Int, t: Int, r: Int, b: Int, c: Int, mask: Boolean = true) { for (y in t..b) for (x in l..r) { px[y * w + x] = c; if (mask) on[y * w + x] = true } }
        fill(120, 160, 280, 450, navy); fill(60, 160, 340, 240, navy)           // prenda
        if (whiteCollar) fill(160, 150, 240, 175, Synth.rgb(200, 40, 50))        // cuello de color contrastante (≈3 % del área)
        if (hanger) { fill(150, 142, 250, 158, gray); fill(198, 90, 202, 141, gray) } // barra del gancho + cuello del gancho
        if (pocket) fill(170, 142, 185, 158, wood)                               // madera atrapada (cuenta como prenda en la máscara)
        return Scene(px, on)
    }

    private fun clean(s: Scene) = ColorCleanup.clean(s.on, Pixels(w, h, s.px), removeHangerBody = true)

    @Test fun quitaLaMaderaColadaYLaBarraDelGancho() {
        val s = scene(hanger = true, pocket = true)
        val out = clean(s)
        assertFalse(out[150 * w + 177], "la madera atrapada debe quitarse")
        assertFalse(out[145 * w + 200], "la barra del gancho debe quitarse")
        assertTrue(out[300 * w + 200] && out[200 * w + 70], "la prenda queda intacta")
        val lost = s.on.indices.count { s.on[it] && !out[it] }
        assertTrue(lost < 4500, "perdió $lost px de más")
    }

    @Test fun noTocaUnaPrendaSinGancho() {
        val s = scene(hanger = false, pocket = false)
        assertEquals(s.on.count { it }, clean(s).count { it })
    }

    @Test fun conservaUnCuelloDeColor() {
        val s = scene(hanger = false, pocket = false, whiteCollar = true)
        assertTrue(clean(s)[160 * w + 200], "un cuello de color no debe quitarse")
    }

    @Test fun prendaDeColoresVariadosNoSeRecorta() {
        val s = scene(hanger = false, pocket = false)
        for (y in 300..440) for (x in 125..275) { s.px[y * w + x] = Synth.rgb(220, 40, 40) }   // gran estampado rojo
        val before = s.on.count { it }
        assertEquals(before, clean(s).count { it })
    }
}

class WandTest {
    private val W = 40; private val H = 40
    private fun img(f: (Int, Int) -> Int) = IntArray(W * H) { f(it % W, it / W) }
    private val navy = 0xFF1B2A49.toInt(); private val grey = 0xFF8A8A8A.toInt(); private val none = 0

    @Test fun `la varita toma solo la región conectada y parecida`() {
        val px = img { x, y -> if (x in 5..30 && y in 15..35) navy else if (x in 15..18 && y in 2..8) grey else none }
        val sel = Wand.select(px, W, H, 16, 4, 20)!!
        assertTrue(sel[4 * W + 16]); assertTrue(!sel[25 * W + 10])
        assertTrue(sel.count { it } == 4 * 7)
    }

    @Test fun `la varita no se escurre a la prenda de otro color ni al vacío`() {
        val px = img { x, y -> if (y >= 10) navy else if (x in 15..18 && y in 2..9) grey else none }
        val sel = Wand.select(px, W, H, 16, 5, 20)!!
        assertTrue(sel.count { it } == 4 * 8)
        assertTrue(Wand.select(px, W, H, 0, 0, 20) == null)
    }

    @Test fun `una tolerancia mayor suma tonos cercanos`() {
        val px = img { x, y -> if (y < 20) 0xFF202020.toInt() else 0xFF2A2A2A.toInt() }
        assertTrue(Wand.select(px, W, H, 0, 0, 3)!!.count { it } == W * 20)
        assertTrue(Wand.select(px, W, H, 0, 0, 20)!!.count { it } == W * H)
    }

    @Test fun `quita las piezas sueltas pero conserva la principal`() {
        val px = img { x, y -> if (x in 5..30 && y in 15..35) navy else if (x in 15..17 && y in 2..4) grey else none }
        val drop = Wand.islands(px, W, H, 0.10)
        assertTrue(drop[3 * W + 16]); assertTrue(!drop[25 * W + 10])
        assertTrue(drop.count { it } == 9)
    }
}

class WeatherAdviceTest {
    @Test fun `calor sin lluvia no sugiere paraguas`() {
        val s = WeatherAdvice.summarize(app.stylemate.core.model.engine.Weather(feelsLikeC = 32.0, rainProbability = 0.1))!!
        assertTrue(s.headline.contains("32") && s.headline.contains("mucho calor"))
        assertTrue(s.tips.none { it.contains("paraguas") })
    }
    @Test fun `lluvia alta y gran variacion generan avisos`() {
        val w = app.stylemate.core.model.engine.Weather(feelsLikeC = 12.0, minC = 6.0, maxC = 20.0, rainProbability = 0.7, windKmh = 35.0)
        val s = WeatherAdvice.summarize(w, maxTips = 6)!!
        assertTrue(s.tips.any { it.contains("llover") }); assertTrue(s.tips.any { it.contains("capas que puedas quitar") }); assertTrue(s.tips.any { it.contains("Viento") })
    }
    @Test fun `sin temperatura no hay resumen`() {
        assertEquals(null, WeatherAdvice.summarize(app.stylemate.core.model.engine.Weather()))
    }
}

class DayOutlookTest {
    private fun day(f: (Int) -> HourPoint) = Weather(feelsLikeC = 22.0, hourly = (0..23).map(f))
    private val calm = { h: Int -> HourPoint(h, 22.0, 0.0, 8.0) }

    @Test fun `dia estable no pide llevar nada`() {
        val r = DayOutlook.of(day(calm), 9)!!
        assertTrue(r.story.contains("estable")); assertTrue(r.bring.isEmpty())
    }
    @Test fun `lluvia por la tarde dice la hora y pide paraguas`() {
        val r = DayOutlook.of(day { h -> if (h >= 18) HourPoint(h, 19.0, 0.7, 8.0) else calm(h) }, 9)!!
        assertTrue(r.story.contains("Hasta las 6 p. m. sin cambios")); assertTrue(r.story.contains("Desde las 6 p. m. hay 70 % de lluvia"))
        assertTrue(r.bring.any { it.contains("Paraguas") })
    }
    @Test fun `baja de temperatura en la noche pide chamarra`() {
        val r = DayOutlook.of(day { h -> if (h >= 19) HourPoint(h, 13.0, 0.0, 8.0) else calm(h) }, 10)!!
        assertTrue(r.story.contains("A partir de las 7 p. m. baja a 13 °C")); assertTrue(r.bring.any { it.contains("Chamarra") })
    }
    @Test fun `viento fuerte se avisa con hora y cortavientos`() {
        val r = DayOutlook.of(day { h -> if (h in 15..17) HourPoint(h, 22.0, 0.0, 38.0) else calm(h) }, 9)!!
        assertTrue(r.story.contains("3 p. m.") && r.story.contains("viento fuerte")); assertTrue(r.bring.contains("Cortavientos"))
    }
    @Test fun `sin pronostico por hora no hay resultado`() {
        assertEquals(null, DayOutlook.of(Weather(feelsLikeC = 20.0), 9))
    }
    @Test fun `etiquetas de hora`() {
        assertEquals("12 a. m.", DayOutlook.hourLabel(0)); assertEquals("12 p. m.", DayOutlook.hourLabel(12)); assertEquals("6 p. m.", DayOutlook.hourLabel(18))
    }
}
