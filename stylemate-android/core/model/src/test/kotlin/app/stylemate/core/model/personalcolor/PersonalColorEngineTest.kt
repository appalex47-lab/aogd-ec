package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Source
import app.stylemate.core.model.personalcolor.Syn.eyes
import app.stylemate.core.model.personalcolor.Syn.hair
import app.stylemate.core.model.personalcolor.Syn.input
import app.stylemate.core.model.personalcolor.Syn.skin
import kotlin.math.abs
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** C3.1 — dimensiones, reglas, confianza y clasificación con datos sintéticos (sin fotografías). Todos los umbrales son provisionales. */
class PersonalColorEngineTest {
    private fun run(r: List<RegionMeasurement>, q: ImageQualityMetrics = Syn.goodQuality, d: DeclaredTraits = DeclaredTraits(), c: UserCorrections = UserCorrections()) =
        PersonalColorAnalyzer.analyze(input(r, q, d, c))

    // ------------------------------------------------------------------------------------------------ subtono
    @Test fun subtonoCalido() { val x = run(skin(70.0, 24.0, 68.0)); assertEquals(Subtone.WARM, x.subtone.value); assertEquals(Provenance.DETECTED, x.subtone.provenance) }
    @Test fun subtonoFrio() { val x = run(skin(70.0, 24.0, 36.0)); assertEquals(Subtone.COOL, x.subtone.value) }
    @Test fun subtonoNeutro() { val x = run(skin(70.0, 24.0, 52.0)); assertEquals(Subtone.NEUTRAL, x.subtone.value) }
    @Test fun subtonosIntermedios() {
        assertEquals(Subtone.NEUTRAL_WARM, run(skin(70.0, 24.0, 58.0)).subtone.value)
        assertEquals(Subtone.NEUTRAL_COOL, run(skin(70.0, 24.0, 46.0)).subtone.value)
    }
    @Test fun calidezMonotonaConElMatiz() {
        val ws = (36..68 step 4).map { run(skin(70.0, 24.0, it.toDouble())).indexes.warmth!! }
        assertTrue(ws.zipWithNext().all { (a, b) -> b >= a }, "$ws")
    }
    @Test fun evidenciaContradictoriaBajaLaConfianza() {
        val coherente = run(skin(70.0, 24.0, 66.0) + hair(40.0, 20.0, 70.0))
        val contradictoria = run(skin(70.0, 24.0, 66.0) + hair(40.0, 20.0, 30.0) + eyes(50.0, 20.0, 240.0))
        assertTrue(contradictoria.confidenceByDimension.getValue(Dimension.SUBTONE) < coherente.confidenceByDimension.getValue(Dimension.SUBTONE))
    }
    @Test fun oroYPlataSonEvidenciaDeclaradaDePesoMenor() {
        val base = skin(70.0, 24.0, 52.0)
        val gold = run(base, d = DeclaredTraits(metalPreference = MetalPreference.GOLD)).indexes.warmth!!
        val silver = run(base, d = DeclaredTraits(metalPreference = MetalPreference.SILVER)).indexes.warmth!!
        val none = run(base).indexes.warmth!!
        assertTrue(gold > none && silver < none)
        // la piel medida pesa más que el metal declarado
        val skinCool = run(skin(70.0, 24.0, 38.0), d = DeclaredTraits(metalPreference = MetalPreference.GOLD))
        assertTrue(skinCool.indexes.warmth!! < 0)
    }
    @Test fun subtonoDeclaradoSinPielMedida() {
        val x = run(emptyList(), d = DeclaredTraits(subtone = Subtone.COOL))
        assertEquals(Subtone.COOL, x.subtone.value); assertEquals(Provenance.DECLARED, x.subtone.provenance)
        assertFailsWith<IllegalArgumentException> { DeclaredTraits(subtone = Subtone.INDETERMINATE) }
    }

    // ---------------------------------------------------------------------------------- luminosidad, saturación, contraste
    @Test fun luminosidad() {
        assertEquals(DepthLevel.LIGHT, run(skin(80.0, 20.0, 60.0) + hair(70.0, 20.0, 60.0)).depth.value)
        assertEquals(DepthLevel.MEDIUM, run(skin(60.0, 20.0, 60.0) + hair(40.0, 20.0, 60.0)).depth.value)
        assertEquals(DepthLevel.DEEP, run(skin(38.0, 20.0, 60.0) + hair(10.0, 4.0, 60.0)).depth.value)
    }
    @Test fun saturacion() {
        assertEquals(IntensityLevel.LOW, run(skin(65.0, 10.0, 60.0) + hair(30.0, 4.0, 60.0)).intensity.value)
        assertEquals(IntensityLevel.MEDIUM, run(skin(65.0, 20.0, 60.0) + hair(30.0, 14.0, 60.0)).intensity.value)
        assertEquals(IntensityLevel.HIGH, run(skin(65.0, 30.0, 60.0) + hair(30.0, 25.0, 60.0)).intensity.value)
    }
    @Test fun contraste() {
        assertEquals(ContrastLevel.LOW, run(skin(60.0, 20.0, 60.0) + hair(55.0, 10.0, 60.0)).contrast.value)
        assertEquals(ContrastLevel.MEDIUM, run(skin(65.0, 20.0, 60.0) + hair(45.0, 10.0, 60.0)).contrast.value)
        assertEquals(ContrastLevel.HIGH, run(skin(75.0, 20.0, 60.0) + hair(10.0, 4.0, 60.0)).contrast.value)
    }
    @Test fun lasDimensionesSonIndependientes() {
        // Cambiar solo el croma no cambia luminosidad ni contraste; cambiar solo L del cabello no cambia calidez ni saturación de la piel.
        val a = run(skin(65.0, 12.0, 60.0) + hair(30.0, 10.0, 60.0)); val b = run(skin(65.0, 30.0, 60.0) + hair(30.0, 10.0, 60.0))
        assertEquals(a.indexes.contrast!!, b.indexes.contrast!!, 1e-9); assertEquals(a.indexes.depth!!, b.indexes.depth!!, 1e-9)
        assertTrue(b.indexes.intensity!! > a.indexes.intensity!!)
        val c = run(skin(65.0, 20.0, 60.0) + hair(20.0, 10.0, 60.0)); val d = run(skin(65.0, 20.0, 60.0) + hair(50.0, 10.0, 60.0))
        assertEquals(c.indexes.warmth!!, d.indexes.warmth!!, 0.25); assertTrue(c.indexes.contrast!! > d.indexes.contrast!!)
    }

    // ----------------------------------------------------------------------------------------------- cabello y ojos
    @Test fun cabelloTeñidoNoSeAsumeNatural() {
        val regs = skin(70.0, 24.0, 66.0) + hair(40.0, 20.0, 20.0)
        val natural = run(regs, d = DeclaredTraits(hairNature = HairNature.NATURAL))
        val teñido = run(regs, d = DeclaredTraits(hairNature = HairNature.DYED))
        assertTrue(teñido.indexes.warmth!! > natural.indexes.warmth!!, "el cabello teñido no debe arrastrar el subtono")
        assertTrue(teñido.limitations.any { it.contains("teñido") })
        assertEquals(40.0, teñido.hair!!.lightness, 1e-9, "se lee el color actual")
    }
    @Test fun ojosNoDisponibles() {
        val x = run(skin(65.0, 20.0, 60.0) + hair(30.0, 10.0, 60.0))
        assertNull(x.eyes); assertTrue(x.missing.any { it.startsWith("ojos") })
        assertNotNull(x.contrast.value, "el contraste se calcula con piel y cabello")
    }
    @Test fun ojosDeclaradosConConfianzaLimitada() {
        val x = run(skin(65.0, 20.0, 60.0) + hair(30.0, 10.0, 60.0), d = DeclaredTraits(eyeColor = DeclaredEyeColor.GREEN))
        assertEquals(Provenance.DECLARED, x.eyes!!.provenance); assertTrue(x.eyes!!.confidence <= 0.45)
    }
    @Test fun irisConPocosPixelesSeExcluye() {
        val x = run(skin(65.0, 20.0, 60.0) + listOf(Syn.region(RegionKind.IRIS_LEFT, 30.0, 10.0, 60.0, px = 5)))
        assertTrue(x.excludedRegions.any { it.kind == RegionKind.IRIS_LEFT && it.reason == RegionExclusionReason.TOO_FEW_PIXELS })
        assertNull(x.eyes)
    }

    // ------------------------------------------------------------------------------------------------- calidad / confianza
    @Test fun pielInsuficiente() {
        val x = run(listOf(Syn.region(RegionKind.CHEEK_LEFT, 65.0, 20.0, 60.0, usable = 0.1)) + hair(30.0, 10.0, 60.0))
        assertNull(x.skin); assertEquals(Subtone.INDETERMINATE, x.subtone.value); assertEquals(Provenance.UNAVAILABLE, x.subtone.provenance)
        assertTrue(x.excludedRegions.any { it.reason == RegionExclusionReason.LOW_USABLE_FRACTION })
        assertTrue(x.missing.any { it.startsWith("piel") })
    }
    @Test fun dominanteDeColorBajaLaConfianzaDeLaCalidez() {
        val sin = run(skin(70.0, 24.0, 66.0), q = Syn.goodQuality.copy(castMagnitude = 0.5)).confidenceByDimension.getValue(Dimension.SUBTONE)
        val con = run(skin(70.0, 24.0, 66.0), q = Syn.goodQuality.copy(castMagnitude = 7.0))
        assertTrue(QualityIssue.COLOR_CAST in con.quality.findings.map { it.issue })
        assertEquals(QualityLevel.ACCEPTABLE, con.quality.level)
        assertTrue(con.confidenceByDimension.getValue(Dimension.SUBTONE) < sin)
        // la dominante NO cambia el valor medido
        assertEquals(run(skin(70.0, 24.0, 66.0)).indexes.warmth!!, con.indexes.warmth!!, 1e-9)
    }
    @Test fun dominanteFuerteBloqueaYDejaIndeterminado() {
        val x = run(skin(70.0, 24.0, 66.0) + hair(30.0, 10.0, 60.0), q = Syn.goodQuality.copy(castMagnitude = 14.0))
        assertEquals(QualityLevel.INSUFFICIENT, x.quality.level); assertTrue(x.quality.isBlocking)
        assertEquals(Subtone.INDETERMINATE, x.subtone.value); assertNotNull(x.indexes.warmth, "el valor medido se conserva")
        assertNull(x.palette); assertEquals(SeasonKind.INDETERMINATE, x.season.detection.kind)
        assertNull(x.season.season.value)
    }
    @Test fun sobreYSubexposicion() {
        val over = run(skin(70.0, 24.0, 66.0), q = Syn.goodQuality.copy(clippedHighFraction = 0.25))
        assertEquals(QualityLevel.INSUFFICIENT, over.quality.level); assertTrue(over.quality.findings.any { it.issue == QualityIssue.OVEREXPOSED && it.severity == Severity.BLOCKING })
        val under = run(skin(70.0, 24.0, 66.0), q = Syn.goodQuality.copy(clippedLowFraction = 0.12))
        assertEquals(QualityLevel.ACCEPTABLE, under.quality.level); assertTrue(under.quality.findings.any { it.issue == QualityIssue.UNDEREXPOSED && it.severity == Severity.WARNING })
    }
    @Test fun otrosControlesDeCalidad() {
        fun lvl(q: ImageQualityMetrics) = PersonalQualityPolicy.assess(q).level
        assertEquals(QualityLevel.ADEQUATE, lvl(Syn.goodQuality))
        assertEquals(QualityLevel.INSUFFICIENT, lvl(Syn.goodQuality.copy(shortSidePx = 120)))
        assertEquals(QualityLevel.ACCEPTABLE, lvl(Syn.goodQuality.copy(shortSidePx = 400)))
        assertEquals(QualityLevel.INSUFFICIENT, lvl(Syn.goodQuality.copy(focus = 0.05)))
        assertEquals(QualityLevel.INSUFFICIENT, lvl(Syn.goodQuality.copy(lateralShadow = 25.0)))
        assertEquals(QualityLevel.INSUFFICIENT, lvl(Syn.goodQuality.copy(backlight = 50.0)))
        assertEquals(QualityLevel.INSUFFICIENT, lvl(Syn.goodQuality.copy(faceInFrameFraction = 0.6)))
        assertEquals(QualityLevel.INSUFFICIENT, lvl(Syn.goodQuality.copy(skinPixelFraction = 0.02)))
    }
    @Test fun metricasNoMedidasONoFinitasNoSeInventan() {
        val q = PersonalQualityPolicy.assess(ImageQualityMetrics(focus = Double.NaN, shortSidePx = null))
        assertTrue("nitidez" in q.unmeasured && "resolución" in q.unmeasured); assertTrue(q.factor < 1.0); assertTrue(q.findings.isEmpty())
    }
    @Test fun ruidoUnaRegionDiscordanteSeExcluye() {
        val regs = listOf(
            Syn.region(RegionKind.FOREHEAD, 70.0, 24.0, 66.0), Syn.region(RegionKind.CHEEK_LEFT, 70.0, 24.0, 66.0),
            Syn.region(RegionKind.CHEEK_RIGHT, 45.0, 30.0, 20.0, spread = 12.0), Syn.region(RegionKind.JAW, 70.0, 24.0, 66.0),
        )
        val x = run(regs)
        assertTrue(x.excludedRegions.any { it.kind == RegionKind.CHEEK_RIGHT && it.reason == RegionExclusionReason.DISCORDANT })
        assertEquals(Subtone.WARM, x.subtone.value); assertFalse(RegionKind.CHEEK_RIGHT in x.usedRegions)
    }
    @Test fun regionesInvalidasYDuplicadas() {
        val regs = skin(70.0, 24.0, 66.0) + Syn.region(RegionKind.FOREHEAD, 70.0, 24.0, 66.0) + listOf(
            RegionMeasurement(RegionKind.HAIR, app.stylemate.core.model.Lab(Double.NaN, 0.0, 0.0), 1.0, 1000, 1.0, 1.0),
            RegionMeasurement(RegionKind.IRIS_LEFT, app.stylemate.core.model.Lab(30.0, 5.0, 5.0), 1.0, -4, 1.0, 1.0),
        )
        val x = run(regs)
        assertTrue(x.excludedRegions.any { it.reason == RegionExclusionReason.DUPLICATE_REGION })
        assertTrue(x.excludedRegions.any { it.kind == RegionKind.HAIR && it.reason == RegionExclusionReason.INVALID_VALUES })
        assertTrue(x.excludedRegions.any { it.kind == RegionKind.IRIS_LEFT && it.reason == RegionExclusionReason.INVALID_VALUES })
    }
    @Test fun confianzaInsuficienteNoFuerzaClases() {
        val x = run(listOf(Syn.region(RegionKind.CHEEK_LEFT, 65.0, 20.0, 60.0, px = 250, usable = 0.35, rel = 0.35)), q = Syn.goodQuality.copy(focus = 0.3, shortSidePx = 500))
        assertTrue(x.confidence < 0.5); assertEquals(ConfidenceTier.INDETERMINATE, ConfidenceTier.of(x.confidence))
        assertNull(x.palette)
        assertEquals(Provenance.UNAVAILABLE, x.depth.provenance); assertNull(x.depth.value); assertNotNull(x.indexes.depth, "el valor medido se conserva")
    }
    @Test fun politicaDeConfianza() {
        assertEquals(ConfidenceTier.INDETERMINATE, ConfidenceTier.of(0.49)); assertEquals(ConfidenceTier.PROVISIONAL, ConfidenceTier.of(0.5))
        assertEquals(ConfidenceTier.PROVISIONAL, ConfidenceTier.of(0.74)); assertEquals(ConfidenceTier.FULL, ConfidenceTier.of(0.75))
        assertEquals(ConfidenceTier.INDETERMINATE, ConfidenceTier.of(Double.NaN))
    }
    @Test fun sinNingunDatoTodoEsIndeterminado() {
        val x = run(emptyList())
        assertEquals(0.0, x.confidence); assertEquals(SeasonKind.INDETERMINATE, x.season.detection.kind); assertNull(x.palette)
        assertEquals(Provenance.UNAVAILABLE, x.depth.provenance); assertNull(x.skin); assertTrue(x.provisional); assertEquals(PERSONAL_COLOR_ALGORITHM_VERSION, x.algorithmVersion)
    }
    @Test fun elResultadoSiempreSeDeclaraProvisional() {
        val x = run(Syn.springLike())
        assertTrue(x.provisional); assertTrue(x.disclaimer.contains("provisional", ignoreCase = true))
        assertTrue(x.limitations.any { it.contains("sin calibrar") })
    }

    // ----------------------------------------------------------------------------------------------------- estaciones
    @Test fun cuatroEstacionesDePerfilesSinteticos() {
        assertEquals(Season.SPRING, run(Syn.springLike()).season.season.value)
        assertEquals(Season.SUMMER, run(Syn.summerLike()).season.season.value)
        assertEquals(Season.AUTUMN, run(Syn.autumnLike()).season.season.value)
        assertEquals(Season.WINTER, run(Syn.winterLike()).season.season.value)
    }
    @Test fun subtonoNeutroDaClasificacionParcialSinForzar() {
        val x = run(skin(70.0, 24.0, 52.0) + hair(40.0, 15.0, 55.0) + eyes(35.0, 12.0, 60.0))
        assertEquals(SeasonKind.PARTIAL, x.season.detection.kind); assertNull(x.season.season.value); assertNull(x.season.subSeason.value)
        assertEquals(4, x.season.detection.candidates.size); assertEquals(1.0, x.season.detection.candidates.sumOf { it.probability }, 1e-9)
        assertEquals(Provenance.UNAVAILABLE, x.season.season.provenance)
    }
    @Test fun familiaConocidaPeroSegundoEjeAmbiguoEsParcial() {
        // cálido, luminosidad media y brillo medio: ni Primavera ni Otoño
        val x = run(skin(60.0, 20.0, 66.0) + hair(40.0, 12.0, 66.0) + eyes(35.0, 14.0, 70.0))
        assertEquals(SeasonKind.PARTIAL, x.season.detection.kind)
        assertEquals(setOf(Season.SPRING, Season.AUTUMN), x.season.detection.candidates.map { it.season }.toSet())
    }
    @Test fun probabilidadesOrdenadasYNormalizadas() {
        val c = run(Syn.winterLike()).season.detection.candidates
        assertEquals(1.0, c.sumOf { it.probability }, 1e-9); assertEquals(Season.WINTER, c.first().season); assertTrue(c.zipWithNext().all { (a, b) -> a.probability >= b.probability })
    }

    private fun sc(w: Double?, d: Double?, i: Double?, k: Double?, conf: Double = 0.9) = SeasonClassifier.classify(SeasonInput(w, conf, d, conf, i, conf, k, conf))

    @Test fun lasDoceSubestacionesSonAlcanzables() {
        val cases: List<Pair<SubSeason, SeasonDetection>> = listOf(
            SubSeason.LIGHT_SPRING to sc(0.30, 0.10, 0.55, 0.50), SubSeason.WARM_SPRING to sc(0.95, 0.35, 0.50, 0.50), SubSeason.BRIGHT_SPRING to sc(0.40, 0.40, 0.90, 0.90),
            SubSeason.LIGHT_SUMMER to sc(-0.30, 0.10, 0.45, 0.45), SubSeason.COOL_SUMMER to sc(-0.95, 0.35, 0.50, 0.50), SubSeason.SOFT_SUMMER to sc(-0.40, 0.40, 0.10, 0.10),
            SubSeason.SOFT_AUTUMN to sc(0.40, 0.60, 0.10, 0.10), SubSeason.WARM_AUTUMN to sc(0.95, 0.65, 0.50, 0.50), SubSeason.DEEP_AUTUMN to sc(0.40, 0.95, 0.50, 0.50),
            SubSeason.COOL_WINTER to sc(-0.95, 0.65, 0.50, 0.50), SubSeason.DEEP_WINTER to sc(-0.40, 0.95, 0.50, 0.50), SubSeason.BRIGHT_WINTER to sc(-0.40, 0.60, 0.90, 0.90),
        )
        assertEquals(12, cases.map { it.first }.toSet().size); assertEquals(12, SubSeason.values().size)
        cases.forEach { (expected, det) -> assertEquals(expected, det.subSeason, "$expected: ${det.subSeasonReason} ${det.explanation}"); assertEquals(expected.season, det.season) }
        // tres por estación
        Season.values().forEach { s -> assertEquals(3, SubSeason.values().count { it.season == s }) }
    }
    @Test fun noSeFuerzaSubestacionConEmpate() {
        val det = sc(0.60, 0.20, 0.50, 0.50)    // claro (0.6) y cálido (0.6) empatan
        assertEquals(Season.SPRING, det.season); assertNull(det.subSeason); assertNotNull(det.subSeasonReason)
    }
    @Test fun noSeFuerzaSubestacionConConfianzaBaja() {
        val det = SeasonClassifier.classify(SeasonInput(0.9, 0.62, 0.1, 0.62, 0.5, 0.62, 0.5, 0.62))
        assertNull(det.subSeason, "confianza ${det.confidence}")
    }
    @Test fun noHaySubestacionSinLosTresEjes() {
        val det = sc(0.9, 0.2, null, null)
        assertEquals(SeasonKind.PROBABLE, det.kind); assertNull(det.subSeason)
    }
    @Test fun sinCalidezNoHayEstacion() {
        assertEquals(SeasonKind.INDETERMINATE, sc(null, null, null, null).kind)
        assertEquals(SeasonKind.PARTIAL, sc(null, 0.1, 0.5, 0.5).kind)
        assertEquals(SeasonKind.PARTIAL, sc(0.1, 0.1, 0.5, 0.5).kind)
        assertEquals(SeasonKind.INDETERMINATE, SeasonClassifier.classify(SeasonInput(0.9, 0.3, 0.1, 0.3, 0.5, 0.3, 0.5, 0.3)).kind)
    }
    @Test fun lasExplicacionesNoEstanVacias() {
        assertTrue(sc(0.9, 0.1, 0.8, 0.8).explanation.size >= 3)
        assertTrue(run(Syn.springLike()).season.detection.explanation.any { it.contains("Estación probable") })
    }
    @Test fun lasDimensionesNoDisponiblesNoSeUsanEnLaEstacion() {
        // luminosidad con confianza baja: no entra al eje secundario y no se inventa
        val det = SeasonClassifier.classify(SeasonInput(0.9, 0.9, 0.1, 0.2, 0.5, 0.9, 0.5, 0.9))
        assertFalse(SeasonAxis.DEPTH in det.resolvedAxes)
    }

    // ------------------------------------------------------------------------------------------------ correcciones
    @Test fun lasCorreccionesPrevalecen() {
        val regs = Syn.autumnLike()
        val auto = run(regs)
        assertEquals(Subtone.WARM, auto.subtone.value)
        val x = run(regs, c = UserCorrections(subtone = Subtone.COOL, confirmedAtMillis = 5))
        assertEquals(Subtone.COOL, x.subtone.value); assertEquals(Provenance.CORRECTED, x.subtone.provenance)
        assertEquals(Subtone.WARM, x.subtone.detectedValue, "se conserva lo detectado"); assertEquals(1.0, x.subtone.confidence)
        assertEquals(Season.WINTER, x.season.season.value, "la estación se recalcula con el subtono corregido")
    }
    @Test fun correccionDeEstacionYSubestacion() {
        val x = run(Syn.autumnLike(), c = UserCorrections(season = Season.SPRING))
        assertEquals(Season.SPRING, x.season.season.value); assertEquals(Provenance.CORRECTED, x.season.season.provenance); assertEquals(Season.AUTUMN, x.season.season.detectedValue)
        assertNull(x.season.subSeason.value, "la subestación detectada ya no corresponde"); assertNotNull(x.season.subSeason.detectedValue)
        val y = run(Syn.autumnLike(), c = UserCorrections(subSeason = SubSeason.DEEP_WINTER))
        assertEquals(Season.WINTER, y.season.season.value); assertEquals(SubSeason.DEEP_WINTER, y.season.subSeason.value)
        assertFailsWith<IllegalArgumentException> { UserCorrections(season = Season.SPRING, subSeason = SubSeason.DEEP_WINTER) }
        assertFailsWith<IllegalArgumentException> { UserCorrections(subtone = Subtone.INDETERMINATE) }
    }
    @Test fun unNuevoAnalisisNuncaSobrescribeUnaCorreccion() {
        val first = run(Syn.springLike(), c = UserCorrections(subtone = Subtone.COOL, depth = DepthLevel.DEEP, confirmedAtMillis = 9))
        val profile = first.toProfile(analyzedAtMillis = 100)
        val again = run(Syn.summerLike() + Syn.eyes(10.0, 5.0, 240.0), c = profile.corrections())
        assertEquals(Subtone.COOL, again.subtone.value); assertEquals(DepthLevel.DEEP, again.depth.value)
        assertEquals(Provenance.CORRECTED, again.depth.provenance)
        assertTrue(again.intensity.provenance != Provenance.CORRECTED, "lo no corregido sí se recalcula")
        assertTrue(profile.corrections().let { it.subtone == Subtone.COOL && it.depth == DepthLevel.DEEP && it.intensity == null })
    }
    @Test fun correccionRecuperaUnaDimensionIndeterminada() {
        val x = run(emptyList(), c = UserCorrections(subtone = Subtone.WARM, depth = DepthLevel.LIGHT, intensity = IntensityLevel.HIGH))
        assertEquals(Season.SPRING, x.season.season.value); assertEquals(1.0, x.confidence); assertNotNull(x.palette)
        assertEquals(Provenance.CORRECTED, x.subtone.provenance)
    }

    // ------------------------------------------------------------------------------------------ procedencia (Attr)
    @Test fun procedenciaSeMapeaAAttr() {
        val a = run(Syn.springLike()).subtone.asAttr(7); assertEquals(Source.AI, a.source); assertNotNull(a.confidence); assertNull(a.confirmedAt)
        val u = run(Syn.springLike(), c = UserCorrections(subtone = Subtone.COOL)).subtone.asAttr(7); assertEquals(Source.USER, u.source); assertEquals(7L, u.confirmedAt)
        assertEquals(Source.UNKNOWN, run(emptyList()).subtone.asAttr(7).source)
        assertEquals(Source.USER, PersonalValue(Subtone.WARM, Provenance.DECLARED, 0.7).asAttr(3).source)
    }

    // --------------------------------------------------------------------------------------------------------- equidad
    @Test fun equidadMismaConfiguracionRelativaEnDistintasLuminosidades() {
        val results = listOf(78.0, 62.0, 48.0, 36.0).map { l ->
            run(skin(l, 22.0, 62.0) + hair(l - 25, 12.0, 60.0) + eyes(maxOf(l - 30, 8.0), 12.0, 62.0))
        }
        val confs = results.map { it.confidence }
        assertTrue(confs.max() - confs.min() <= 0.05, "confianza $confs")
        assertTrue(results.all { it.subtone.value == Subtone.WARM })
        // la profundidad SÍ cambia (es lo que se mide); lo que no debe cambiar es la capacidad de resolver y la calidad de la lectura
        assertTrue(results.all { SeasonAxis.WARMTH in it.season.detection.resolvedAxes })
        assertTrue(results.all { it.subtone.confidence >= 0.75 && it.palette != null })
        assertTrue(results.map { it.quality.factor }.toSet().size == 1)
        assertTrue(results.map { it.indexes.warmth!! }.let { it.max() - it.min() } < 1e-9, "la calidez no depende de la luminosidad")
    }

    // ----------------------------------------------------------------------------------- determinismo y robustez
    @Test fun deterministaYSinDependenciaDelOrden() {
        val regs = Syn.springLike() + Syn.region(RegionKind.CHEEK_RIGHT, 40.0, 30.0, 10.0)   // incluye una duplicada
        val base = run(regs)
        assertEquals(base, run(regs))
        val rnd = Random(2024)
        repeat(100) { assertEquals(base, run(regs.shuffled(rnd)), "el orden no debe cambiar el resultado") }
    }
    @Test fun valoresExtremosNaNEInfinitosNoRompen() {
        val bad = listOf(Double.NaN, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY, 1e300, -1e300)
        for (v in bad) {
            val regs = listOf(
                RegionMeasurement(RegionKind.FOREHEAD, app.stylemate.core.model.Lab(v, v, v), v, 1000, v, v),
                RegionMeasurement(RegionKind.HAIR, app.stylemate.core.model.Lab(50.0, 5.0, 5.0), 1.0, Int.MAX_VALUE, 1.0, 1.0),
            )
            val q = ImageQualityMetrics(shortSidePx = Int.MIN_VALUE, focus = v, clippedHighFraction = v, castMagnitude = v, backlight = v)
            val x = run(regs, q)
            assertTrue(x.confidence.isFinite() && x.confidence in 0.0..1.0)
            assertTrue(x.excludedRegions.any { it.kind == RegionKind.FOREHEAD && it.reason == RegionExclusionReason.INVALID_VALUES })
        }
        run(listOf(Syn.region(RegionKind.JAW, 0.0, 0.0, 0.0), Syn.region(RegionKind.HAIR, 100.0, 0.0, 0.0), Syn.region(RegionKind.IRIS_LEFT, 0.0, 149.0, 0.0)))
    }
    @Test fun fuzzNoRompeNiProduceValoresInvalidos() {
        val rnd = Random(99)
        repeat(600) {
            val kinds = RegionKind.values().toList().shuffled(rnd).take(rnd.nextInt(0, 8))
            val regs = kinds.map { Syn.region(it, rnd.nextDouble(-5.0, 105.0), rnd.nextDouble(0.0, 60.0), rnd.nextDouble(0.0, 360.0), rnd.nextInt(-5, 6000), rnd.nextDouble(-0.1, 1.1), rnd.nextDouble(-0.1, 1.1)) }
            val q = ImageQualityMetrics(rnd.nextInt(0, 2000), rnd.nextDouble(-0.2, 1.2), rnd.nextDouble(0.0, 0.5), rnd.nextDouble(0.0, 0.5), rnd.nextDouble(0.0, 20.0), rnd.nextDouble(0.0, 30.0), rnd.nextDouble(0.0, 60.0), rnd.nextDouble(0.0, 1.0), rnd.nextDouble(0.0, 1.0))
            val x = run(regs, q)
            assertTrue(x.confidence.isFinite() && x.confidence in 0.0..1.0)
            x.confidenceByDimension.values.forEach { assertTrue(it.isFinite() && it in 0.0..1.0) }
            listOfNotNull(x.indexes.warmth, x.indexes.depth, x.indexes.intensity, x.indexes.contrast).forEach { assertTrue(it.isFinite()) }
            x.indexes.warmth?.let { assertTrue(it in -1.0..1.0) }
            x.palette?.all?.forEach { assertTrue(Regex("#[0-9A-F]{6}").matches(it.hex), it.hex); assertTrue(it.confidence in 0.0..1.0) }
            if (x.confidence < 0.5) assertNull(x.palette)
            if (x.palette?.scope == PaletteScope.FULL) assertTrue(x.confidence >= 0.75)
        }
    }
    @Test fun regionesDeEntradaNoSeMutan() {
        val regs = Syn.springLike(); val copy = regs.toList(); run(regs); assertEquals(copy, regs)
    }
}
