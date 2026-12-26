package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.photo.Pixels
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** C3.2 — imagen sintética → extracción → calidad → análisis. JVM, sin cámara ni dispositivo, sin fotografías reales. */
class FaceImagePipelineTest {
    private fun input(f: SyntheticFace, eyes: Boolean = true, px: Pixels = f.render(), declared: DeclaredTraits = DeclaredTraits()): PersonalColorInput =
        FaceImageSession(px, f.w, f.h).use { it.measure(f.location(eyes), declared) }
    private fun analyze(f: SyntheticFace, eyes: Boolean = true) = PersonalColorAnalyzer.analyze(input(f, eyes))
    private fun reg(i: PersonalColorInput, k: RegionKind) = i.regions.first { it.kind == k }

    // --------------------------------------------------------------------------------------------- extracción
    @Test fun recuperaElColorConocidoDeCadaRegion() {
        val f = SyntheticFace(); val i = input(f)
        for (k in listOf(RegionKind.FOREHEAD, RegionKind.CHEEK_LEFT, RegionKind.CHEEK_RIGHT, RegionKind.JAW)) {
            val r = reg(i, k); assertEquals(72.0, r.medianLab.l, 1.5, "$k"); assertEquals(24.0, r.medianLab.chroma, 1.5, "$k"); assertEquals(66.0, r.medianLab.hue, 3.0, "$k")
            assertTrue(r.reliability > 0.9 && r.usableFraction > 0.9, "$k")
        }
        assertEquals(30.0, reg(i, RegionKind.HAIR).medianLab.l, 2.0); assertEquals(35.0, reg(i, RegionKind.IRIS_LEFT).medianLab.l, 2.5)
        assertEquals(35.0, reg(i, RegionKind.IRIS_RIGHT).medianLab.l, 2.5)
    }
    @Test fun cuatroPerfilesSinteticosLlegaranALaEstacionEsperada() {
        fun s(f: SyntheticFace) = analyze(f).season
        val spring = s(SyntheticFace(skin = Triple(72.0, 26.0, 66.0), hair = Triple(52.0, 22.0, 70.0), iris = Triple(45.0, 24.0, 80.0)))
        val summer = s(SyntheticFace(skin = Triple(72.0, 14.0, 38.0), hair = Triple(55.0, 6.0, 40.0), iris = Triple(52.0, 8.0, 250.0)))
        val autumn = s(SyntheticFace(skin = Triple(52.0, 18.0, 66.0), hair = Triple(25.0, 10.0, 62.0), iris = Triple(26.0, 12.0, 64.0)))
        val winter = s(SyntheticFace(skin = Triple(58.0, 26.0, 38.0), hair = Triple(10.0, 2.0, 270.0), iris = Triple(14.0, 8.0, 250.0)))
        assertEquals(listOf(Season.SPRING, Season.SUMMER, Season.AUTUMN, Season.WINTER), listOf(spring, summer, autumn, winter).map { it.season.value })
    }
    @Test fun calidoYFrioSeDistinguenDesdeLosPixeles() {
        assertEquals(Subtone.WARM, analyze(SyntheticFace(skin = Triple(70.0, 24.0, 68.0))).subtone.value)
        assertEquals(Subtone.COOL, analyze(SyntheticFace(skin = Triple(70.0, 24.0, 36.0))).subtone.value)
    }
    @Test fun equidadMismaConfiguracionRelativaEnDistintasLuminosidades() {
        val rs = listOf(78.0, 62.0, 48.0, 36.0).map { l -> analyze(SyntheticFace(skin = Triple(l, 22.0, 62.0), hair = Triple(l - 25, 12.0, 60.0), iris = Triple(maxOf(l - 30, 8.0), 12.0, 62.0))) }
        assertTrue(rs.all { it.subtone.value == Subtone.WARM }, rs.map { it.subtone.value }.toString())
        val cs = rs.map { it.confidence }; assertTrue(cs.max() - cs.min() <= 0.06, "confianza $cs")
        assertTrue(rs.all { it.quality.level != QualityLevel.INSUFFICIENT }, "la calidad no debe depender del tono de piel: ${rs.map { it.quality.findings }}")
    }
    @Test fun sinOjosNoSeMideElIrisYSePuedeDeclarar() {
        val i = input(SyntheticFace(), eyes = false)
        assertTrue(i.regions.none { it.kind.isIris })
        val r = PersonalColorAnalyzer.analyze(input(SyntheticFace(), eyes = false, declared = DeclaredTraits(eyeColor = DeclaredEyeColor.GREEN)))
        assertEquals(Provenance.DECLARED, r.eyes!!.provenance)
        assertNull(PersonalColorAnalyzer.analyze(i).eyes)
    }
    @Test fun elCabelloIgualALaPielNoEsUnaLecturaDeCabello() {
        val f = SyntheticFace(hair = Triple(72.0, 24.0, 66.0)); val i = input(f)
        assertTrue(reg(i, RegionKind.HAIR).reliability <= 0.2)
        assertTrue(PersonalColorAnalyzer.analyze(i).excludedRegions.any { it.kind == RegionKind.HAIR && it.reason == RegionExclusionReason.LOW_RELIABILITY })
    }
    @Test fun elCabelloCastanoNoSeConfundeConPiel() {
        // el castaño cae en el rango YCbCr de piel, pero difiere en Lab de la piel medida
        val r = reg(input(SyntheticFace(hair = Triple(30.0, 12.0, 62.0))), RegionKind.HAIR)
        assertTrue(r.reliability >= 0.6, "fiabilidad ${r.reliability}")
    }
    @Test fun robustoARuidoReflejosYManchas() {
        val f = SyntheticFace(); val base = analyze(f)
        val noisy = analyze(SyntheticFace(noise = 6.0, seed = 3)); assertEquals(base.subtone.value, noisy.subtone.value)
        // reflejo especular (blanco) y manchas rojas en la frente y la mejilla
        val px = f.render(); val rnd = Random(5)
        for (y in (0.24 * f.h).toInt() until (0.27 * f.h).toInt()) for (x in (0.45 * f.w).toInt() until (0.50 * f.w).toInt()) px.argb[y * f.w + x] = 0xFFFFFFFF.toInt()
        repeat(900) { val x = (0.31 * f.w + rnd.nextInt((0.1 * f.w).toInt())).toInt(); val y = (0.57 * f.h + rnd.nextInt((0.06 * f.h).toInt())).toInt(); px.argb[y * f.w + x] = 0xFFB02020.toInt() }
        val i = input(f, px = px)
        assertEquals(72.0, reg(i, RegionKind.FOREHEAD).medianLab.l, 1.5); assertEquals(24.0, reg(i, RegionKind.CHEEK_LEFT).medianLab.chroma, 2.0)
        assertTrue(reg(i, RegionKind.FOREHEAD).usableFraction < 1.0)
    }
    @Test fun regionesFueraDeLaImagenSeExcluyenSinRomper() {
        val f = SyntheticFace()
        val out = FaceLocation(FaceBox(-1000.0, -1000.0, -500.0, -500.0), source = LocatorSource.MANUAL)
        val px = f.render()
        val i = FaceImageSession(px, f.w, f.h).use { it.measure(out) }
        assertTrue(i.regions.all { it.exclusion != null || it.pixelCount == 0 }); assertEquals(0.0, i.quality.faceInFrameFraction)
        val r = PersonalColorAnalyzer.analyze(i); assertNull(r.palette); assertEquals(SeasonKind.INDETERMINATE, r.season.detection.kind)
        // imagen minúscula
        FaceImageSession(Pixels(10, 10, IntArray(100) { 0xFF808080.toInt() }), 10, 10).use { s -> PersonalColorAnalyzer.analyze(s.measure(GuidedFrameLocator().locate(Pixels(10, 10, IntArray(100))))) }
    }
    @Test fun elRostroParcialmenteFueraBajaElEncuadre() {
        val f = SyntheticFace(); val shifted = FaceLocation(FaceBox(f.box.left + 0.4 * f.w, f.box.top, f.box.right + 0.4 * f.w, f.box.bottom), source = LocatorSource.MANUAL)
        val q = FaceImageSession(f.render(), f.w, f.h).use { it.measure(shifted).quality }
        assertTrue(q.faceInFrameFraction!! < 0.85); assertTrue(PersonalQualityPolicy.assess(q).findings.any { it.issue == QualityIssue.FACE_OUT_OF_FRAME })
    }

    // ----------------------------------------------------------------------------------------------- calidad
    private fun q(f: SyntheticFace, px: Pixels = f.render()) = ImageQualityAssessor.assess(px, f.location(), f.w, f.h)
    @Test fun imagenBuenaEsAdecuadaOAceptable() {
        val m = q(SyntheticFace()); assertTrue(PersonalQualityPolicy.assess(m).level != QualityLevel.INSUFFICIENT); assertEquals(520, m.shortSidePx)
        assertEquals(1.0, m.focus!!, 0.2); assertTrue(m.clippedHighFraction!! < 0.01); assertTrue(m.skinPixelFraction!! > 0.4)
    }
    @Test fun desenfoqueBajaLaNitidez() {
        val f = SyntheticFace(); val sharp = q(f).focus!!
        val blurred = q(f, boxBlur(f.render(), 6)).focus!!
        assertTrue(blurred < sharp - 0.3, "nítida $sharp borrosa $blurred")
        assertTrue(PersonalQualityPolicy.assess(q(f, boxBlur(f.render(), 12))).findings.any { it.issue == QualityIssue.BLURRY })
    }
    @Test fun sobreexposicionYSubexposicion() {
        val over = q(SyntheticFace(gain = 1.55)); assertTrue(over.clippedHighFraction!! > 0.15, "${over.clippedHighFraction}")
        assertEquals(QualityLevel.INSUFFICIENT, PersonalQualityPolicy.assess(over).level)
        val under = q(SyntheticFace(skin = Triple(30.0, 14.0, 60.0), hair = Triple(3.0, 0.0, 0.0), iris = Triple(3.0, 0.0, 0.0), background = Triple(2.0, 0.0, 0.0), gain = 0.5))
        assertTrue(under.clippedLowFraction!! > 0.05, "${under.clippedLowFraction}")
    }
    @Test fun sombraLateralSeMideYBloquea() {
        assertTrue(q(SyntheticFace()).lateralShadow!! < 2.0)
        val m = q(SyntheticFace(shadowDelta = 16.0)); assertEquals(16.0, m.lateralShadow!!, 3.0)
        assertTrue(PersonalQualityPolicy.assess(m).findings.any { it.issue == QualityIssue.STRONG_SHADOWS })
    }
    @Test fun dominanteDeColorSeMideConFondoNeutroYNoSeInventaSinEl() {
        assertTrue(q(SyntheticFace()).castMagnitude!! < 1.5)
        val tinted = q(SyntheticFace(castA = 7.0, castB = 8.0)).castMagnitude!!; assertEquals(Math.hypot(7.0, 8.0), tinted, 2.5)
        assertEquals(QualityLevel.ACCEPTABLE, PersonalQualityPolicy.assess(q(SyntheticFace(castA = 3.0, castB = 4.5))).level)
        // fondo muy cromático: no hay referencia neutra ⇒ no medido (null), no un valor inventado
        assertNull(q(SyntheticFace(background = Triple(60.0, 45.0, 140.0), hair = Triple(30.0, 40.0, 300.0))).castMagnitude)
    }
    @Test fun contraluzPorFondoMuchoMasClaroQueElRostro() {
        val m = q(SyntheticFace(background = Triple(97.0, 0.0, 0.0), skin = Triple(52.0, 20.0, 62.0)))
        assertTrue(m.backlight!! > 35.0, "${m.backlight}"); assertTrue(PersonalQualityPolicy.assess(m).findings.any { it.issue == QualityIssue.BACKLIGHT })
    }
    @Test fun lasMetricasSonDeterministas() { val f = SyntheticFace(); assertEquals(q(f), q(f)); assertEquals(input(f), input(f)) }

    // ---------------------------------------------------------------------------------------------- localizador
    @Test fun marcoGuiadoYAjusteManual() {
        val px = Pixels(400, 600, IntArray(400 * 600)); val loc = GuidedFrameLocator().locate(px)
        assertEquals(LocatorSource.GUIDED_FRAME, loc.source); assertEquals(1.0, loc.box.insideFraction(400, 600), 1e-9); assertNull(loc.leftEye)
        val adj = loc.adjusted(10.0, -5.0, 1.2); assertEquals(LocatorSource.MANUAL, adj.source); assertTrue(adj.box.width > loc.box.width)
        assertEquals(loc.box.centerX + 10.0, adj.box.centerX, 1e-9)
        assertFailsWith<IllegalArgumentException> { loc.adjusted(0.0, 0.0, 0.0) }; assertFailsWith<IllegalArgumentException> { loc.adjusted(Double.NaN, 0.0) }
    }
    @Test fun validacionDeLocalizacion() {
        assertFailsWith<IllegalArgumentException> { FaceBox(5.0, 5.0, 5.0, 9.0) }; assertFailsWith<IllegalArgumentException> { FaceBox(Double.NaN, 0.0, 1.0, 1.0) }
        val b = FaceBox(0.0, 0.0, 10.0, 10.0)
        assertFailsWith<IllegalArgumentException> { FaceLocation(b, leftEye = PointD(5.0, 5.0), source = LocatorSource.MANUAL) }
        assertFailsWith<IllegalArgumentException> { FaceLocation(b, PointD(6.0, 5.0), PointD(4.0, 5.0), LocatorSource.MANUAL) }
        assertFailsWith<IllegalArgumentException> { FaceLocation(b, source = LocatorSource.MANUAL, confidence = 1.5) }
    }

    // -------------------------------------------------------------------------------------------- privacidad
    @Test fun cerrarLaSesionPoneLosPixelesACero() {
        val f = SyntheticFace(); val px = f.render(); assertTrue(px.argb.any { it != 0 })
        val s = FaceImageSession(px, f.w, f.h); s.measure(f.location()); assertFalse(s.isClosed)
        s.close(); assertTrue(s.isClosed); assertTrue(px.argb.all { it == 0 }, "los píxeles deben quedar en cero")
        assertFailsWith<IllegalStateException> { s.measure(f.location()) }; assertFailsWith<IllegalStateException> { s.locate(GuidedFrameLocator()) }
        assertFailsWith<IllegalStateException> { s.withPixels { it.width } }
        s.close() // idempotente
    }
    @Test fun unErrorDentroDeUseTambienLibera() {
        val f = SyntheticFace(); val px = f.render()
        assertFailsWith<IllegalStateException> { FaceImageSession(px, f.w, f.h).use { error("falla simulada") } }
        assertTrue(px.argb.all { it == 0 })
    }
    @Test fun lasSalidasNoContienenPixelesNiLaSesionEsSerializable() {
        val f = SyntheticFace(); val s = FaceImageSession(f.render(), f.w, f.h)
        assertFalse(s is java.io.Serializable); assertFalse(s.toString().contains("[I")); assertEquals("FaceImageSession(closed=false)", s.toString())
        val r = s.analyze(f.location()); s.close()
        fun scan(c: Class<*>, seen: MutableSet<Class<*>> = mutableSetOf()) {
            if (!seen.add(c) || !c.name.startsWith("app.stylemate")) return
            c.declaredFields.forEach { fl -> val t = fl.type; assertTrue(!(t.isArray && t.componentType.isPrimitive), "${c.simpleName}.${fl.name} guarda un arreglo primitivo"); scan(t, seen)
                (fl.genericType as? java.lang.reflect.ParameterizedType)?.actualTypeArguments?.forEach { a -> (a as? Class<*>)?.let { scan(it, seen) } } }
        }
        scan(PersonalColorInput::class.java); scan(PersonalColorResult::class.java); scan(PersonalColorProfile::class.java); scan(RegionMeasurement::class.java)
        assertNotNull(r.provenanceOk())
    }
    private fun PersonalColorResult.provenanceOk() = this.subtone

    @Test fun analizarNoModificaLaImagenOriginalHastaCerrar() {
        val f = SyntheticFace(); val px = f.render(); val copy = px.argb.copyOf(); val s = FaceImageSession(px, f.w, f.h)
        s.analyze(f.location()); assertTrue(copy.contentEquals(px.argb)); s.close()
    }

    private fun boxBlur(px: Pixels, r: Int): Pixels {
        val w = px.width; val h = px.height; var src = px.argb.copyOf()
        repeat(2) {
            val dst = IntArray(w * h)
            for (y in 0 until h) for (x in 0 until w) {
                var sr = 0; var sg = 0; var sb = 0; var n = 0
                for (dy in -r..r step 2) for (dx in -r..r step 2) { val xx = (x + dx).coerceIn(0, w - 1); val yy = (y + dy).coerceIn(0, h - 1); val c = src[yy * w + xx]; sr += (c shr 16) and 255; sg += (c shr 8) and 255; sb += c and 255; n++ }
                dst[y * w + x] = (0xFF shl 24) or ((sr / n) shl 16) or ((sg / n) shl 8) or (sb / n)
            }
            src = dst
        }
        return Pixels(w, h, src)
    }
}
