package app.stylemate.core.model.personalcolor

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** C3.4 — recorrido del flujo (estado puro, sin imagen) y textos que distinguen detectado / declarado / corregido. */
class PersonalColorFlowTest {
    private fun measured() = Syn.input(Syn.autumnLike())
    private fun toResult(): PersonalColorFlowState {
        var s = PersonalColorFlow.begin(null)
        s = PersonalColorFlow.toSource(s); s = PersonalColorFlow.imageReady(s)
        s = PersonalColorFlow.measured(s, measured(), LocatorSource.AUTO_ANDROID)
        return PersonalColorFlow.analyze(s)
    }

    @Test fun recorridoCompletoIntroFuenteLocalizarRasgosResultado() {
        var s = PersonalColorFlow.begin(null); assertEquals(PcStep.INTRO, s.step)
        s = PersonalColorFlow.toSource(s); assertEquals(PcStep.SOURCE, s.step)
        s = PersonalColorFlow.imageReady(s); assertEquals(PcStep.LOCATE, s.step); assertNull(s.measured)
        s = PersonalColorFlow.measured(s, measured(), LocatorSource.MANUAL); assertEquals(PcStep.TRAITS, s.step); assertNotNull(s.measured); assertNull(s.result)
        s = PersonalColorFlow.analyze(s); assertEquals(PcStep.RESULT, s.step); assertNotNull(s.result); assertTrue(s.canSave && s.canCorrect)
        assertEquals(Season.AUTUMN, s.result!!.season.season.value)
    }
    @Test fun elEstadoNoContienePixelesSoloEstadisticas() {
        val s = toResult()
        fun scan(c: Class<*>, seen: MutableSet<Class<*>> = mutableSetOf()) {
            if (!seen.add(c) || !c.name.startsWith("app.stylemate")) return
            c.declaredFields.forEach { f -> assertTrue(!(f.type.isArray && f.type.componentType.isPrimitive), "${c.simpleName}.${f.name}"); scan(f.type, seen)
                (f.genericType as? java.lang.reflect.ParameterizedType)?.actualTypeArguments?.forEach { a -> (a as? Class<*>)?.let { scan(it, seen) } } }
        }
        scan(PersonalColorFlowState::class.java); assertNotNull(s)
    }
    @Test fun declararRasgosEnElResultadoRecalculaSinImagen() {
        val s = toResult(); val before = s.result!!.indexes.warmth!!
        val n = PersonalColorFlow.setDeclared(s, DeclaredTraits(metalPreference = MetalPreference.SILVER))
        assertTrue(n.result!!.indexes.warmth!! < before); assertEquals(MetalPreference.SILVER, n.declared.metalPreference); assertEquals(PcStep.RESULT, n.step)
        // antes del resultado solo se guarda
        var t = PersonalColorFlow.measured(PersonalColorFlow.imageReady(PersonalColorFlow.toSource(PersonalColorFlow.begin(null))), measured(), LocatorSource.MANUAL)
        t = PersonalColorFlow.setDeclared(t, DeclaredTraits(eyeColor = DeclaredEyeColor.BLUE)); assertNull(t.result); assertEquals(DeclaredEyeColor.BLUE, t.declared.eyeColor)
    }
    @Test fun corregirPrevaleceSeAcumulaYSePuedeLimpiar() {
        var s = toResult()
        s = PersonalColorFlow.correct(s, UserCorrections(subtone = Subtone.COOL, confirmedAtMillis = 5))
        assertEquals(Provenance.CORRECTED, s.result!!.subtone.provenance); assertEquals(Subtone.COOL, s.result!!.subtone.value)
        s = PersonalColorFlow.correct(s, UserCorrections(depth = DepthLevel.LIGHT, confirmedAtMillis = 6))
        assertEquals(Subtone.COOL, s.corrections.subtone, "la corrección anterior se conserva"); assertEquals(DepthLevel.LIGHT, s.corrections.depth)
        s = PersonalColorFlow.correct(s, UserCorrections(season = Season.WINTER, confirmedAtMillis = 7))
        assertEquals(Season.WINTER, s.result!!.season.season.value); assertEquals(Provenance.CORRECTED, s.result!!.season.season.provenance)
        s = PersonalColorFlow.clearCorrections(s)
        assertTrue(s.corrections.isEmpty); assertEquals(Subtone.WARM, s.result!!.subtone.value); assertEquals(Provenance.DETECTED, s.result!!.subtone.provenance)
    }
    @Test fun corregirLaSubestacionDescartaUnaEstacionCorregidaIncompatible() {
        var s = toResult()
        s = PersonalColorFlow.correct(s, UserCorrections(season = Season.SPRING, confirmedAtMillis = 1))
        s = PersonalColorFlow.correct(s, UserCorrections(subSeason = SubSeason.DEEP_WINTER, confirmedAtMillis = 2))
        assertNull(s.corrections.season); assertEquals(SubSeason.DEEP_WINTER, s.result!!.season.subSeason.value); assertEquals(Season.WINTER, s.result!!.season.season.value)
    }
    @Test fun noSePuedeGuardarUnResultadoIndeterminadoSinCorrecciones() {
        var s = PersonalColorFlow.measured(PersonalColorFlow.imageReady(PersonalColorFlow.toSource(PersonalColorFlow.begin(null))), PersonalColorInput(emptyList()), LocatorSource.GUIDED_FRAME)
        s = PersonalColorFlow.analyze(s); assertFalse(s.canSave)
        assertTrue(PersonalColorFlow.correct(s, UserCorrections(subtone = Subtone.WARM, depth = DepthLevel.LIGHT, intensity = IntensityLevel.HIGH, confirmedAtMillis = 1)).canSave)
    }
    @Test fun volverAtrasNoRevivaLaImagenNiLoMedidoCuandoYaNoExiste() {
        var s = toResult()
        s = PersonalColorFlow.back(s); assertEquals(PcStep.TRAITS, s.step); assertNull(s.result); assertNotNull(s.measured)
        s = PersonalColorFlow.back(s); assertEquals(PcStep.SOURCE, s.step); assertNull(s.measured)
        s = PersonalColorFlow.back(s); assertEquals(PcStep.INTRO, s.step); assertEquals(s, PersonalColorFlow.back(s))
    }
    @Test fun descartarSueltaTodoLoMedidoPeroConservaLoGuardado() {
        val saved = toResult().result!!.toProfile(9)
        val s = PersonalColorFlow.discard(PersonalColorFlow.saved(toResult(), saved))
        assertNull(s.measured); assertNull(s.result); assertEquals(PcStep.INTRO, s.step); assertEquals(saved, s.saved)
    }
    @Test fun alReanalizarLasCorreccionesGuardadasSeConservan() {
        val saved = PersonalColorFlow.correct(toResult(), UserCorrections(subtone = Subtone.COOL, confirmedAtMillis = 3)).result!!.toProfile(10)
        var s = PersonalColorFlow.begin(saved); assertEquals(Subtone.COOL, s.corrections.subtone)
        s = PersonalColorFlow.analyze(PersonalColorFlow.measured(PersonalColorFlow.imageReady(PersonalColorFlow.toSource(s)), Syn.input(Syn.springLike()), LocatorSource.MANUAL))
        assertEquals(Subtone.COOL, s.result!!.subtone.value); assertEquals(Provenance.CORRECTED, s.result!!.subtone.provenance)
    }

    // ---------------------------------------------------------------------------------------------------- textos
    @Test fun lasLineasDistinguenDetectadoDeclaradoCorregidoYNoDisponible() {
        val det = PersonalColorTexts.fromResult(PersonalColorAnalyzer.analyze(Syn.input(Syn.autumnLike())))
        assertTrue(det.dimensionLines.all { it.contains("detectado automáticamente") && it.contains("confianza") }, det.dimensionLines.toString())
        val cor = PersonalColorTexts.fromResult(PersonalColorAnalyzer.analyze(Syn.input(Syn.autumnLike(), corr = UserCorrections(subtone = Subtone.COOL))))
        assertTrue(cor.dimensionLines[0].contains("corregido por ti") && cor.dimensionLines[0].contains("se había detectado: cálido"), cor.dimensionLines[0])
        val dec = PersonalColorTexts.fromResult(PersonalColorAnalyzer.analyze(Syn.input(emptyList(), declared = DeclaredTraits(subtone = Subtone.WARM))))
        assertTrue(dec.dimensionLines[0].contains("declarado por ti"), dec.dimensionLines[0])
        val none = PersonalColorTexts.fromResult(PersonalColorAnalyzer.analyze(Syn.input(emptyList())))
        assertTrue(none.dimensionLines.all { it.contains("no disponible") }); assertEquals(ConfidenceTier.INDETERMINATE, none.tier)
        assertTrue(none.headline.contains("indeterminada")); assertNull(none.palette)
    }
    @Test fun elResumenSiempreAvisaProvisionalYNoDiagnostico() {
        listOf(PersonalColorAnalyzer.analyze(Syn.input(Syn.springLike())), PersonalColorAnalyzer.analyze(Syn.input(emptyList()))).forEach { r ->
            val a = PersonalColorTexts.fromResult(r); val b = PersonalColorTexts.fromProfile(r.toProfile(1))
            listOf(a, b).forEach { s -> assertTrue(s.provisionalNote.contains("provisional")); assertTrue(s.limitations.any { it.contains("diagnóstico") }); assertTrue(s.limitations.any { it.contains("sin calibrar") }) }
        }
        assertTrue(PersonalColorTexts.PRIVACY_INTRO.contains("no se guarda") && PersonalColorTexts.PRIVACY_INTRO.contains("no se sube"))
    }
    @Test fun parcialYPrecaucionUsanLenguajeSinProhibiciones() {
        val partial = PersonalColorTexts.fromResult(PersonalColorAnalyzer.analyze(Syn.input(Syn.skin(70.0, 24.0, 52.0) + Syn.hair(40.0, 15.0, 55.0) + Syn.eyes(35.0, 12.0, 60.0))))
        assertTrue(partial.headline.startsWith("Clasificación parcial"), partial.headline)
        val full = PersonalColorTexts.fromResult(PersonalColorAnalyzer.analyze(Syn.input(Syn.springLike())))
        val all = (full.dimensionLines + full.headline + full.subSeasonLine + full.confidenceLine + full.limitations + (full.palette?.all?.map { it.reason } ?: emptyList())).joinToString(" ").lowercase()
        assertFalse(all.contains("prohibid") && !all.contains("no una prohibición")); assertFalse(Regex("\\bevita(r)?\\b").containsMatchIn(all))
        assertEquals("83 %", PersonalColorTexts.percent(0.83)); assertEquals("0 %", PersonalColorTexts.percent(0.0))
    }
    @Test fun elPerfilGuardadoNoMuestraConsejosDeCalidadDeUnaFotoQueYaNoExiste() {
        val p = PersonalColorAnalyzer.analyze(Syn.input(Syn.springLike())).toProfile(1)
        val s = PersonalColorTexts.fromProfile(p); assertTrue(s.qualityAdvice.isEmpty() && s.excludedLines.isEmpty()); assertNotNull(s.palette)
    }
}
