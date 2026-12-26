package app.stylemate.core.model.personalcolor

enum class PcStep { INTRO, SOURCE, LOCATE, TRAITS, RESULT }

/**
 * Estado del flujo de C3.4 (puro y sin imagen). La imagen vive solo en `FaceImageSession` (en memoria, en el ViewModel) mientras dura
 * `LOCATE`; al confirmar el rostro se miden las regiones, la sesión se cierra y de ahí en adelante solo existen **estadísticas** (`measured`).
 */
data class PersonalColorFlowState(
    val step: PcStep = PcStep.INTRO,
    val measured: PersonalColorInput? = null,
    val declared: DeclaredTraits = DeclaredTraits(),
    val corrections: UserCorrections = UserCorrections(),
    val result: PersonalColorResult? = null,
    val saved: PersonalColorProfile? = null,
    val locatorSource: LocatorSource? = null,
) {
    /** Se puede guardar un resultado que sirva (confianza ≥ 0.5) o uno que la persona corrigió; nunca uno indeterminado sin correcciones. */
    val canSave: Boolean get() = result != null && (ConfidenceTier.of(result.confidence) != ConfidenceTier.INDETERMINATE || !corrections.isEmpty)
    val canCorrect: Boolean get() = measured != null && result != null
}

object PersonalColorFlow {
    fun begin(saved: PersonalColorProfile?): PersonalColorFlowState =
        PersonalColorFlowState(saved = saved, declared = saved?.declared ?: DeclaredTraits(), corrections = saved?.corrections() ?: UserCorrections())

    fun toSource(s: PersonalColorFlowState) = s.copy(step = PcStep.SOURCE, measured = null, result = null, locatorSource = null)
    fun imageReady(s: PersonalColorFlowState) = s.copy(step = PcStep.LOCATE, measured = null, result = null)

    /** Rostro confirmado y regiones medidas: la imagen ya no se necesita. */
    fun measured(s: PersonalColorFlowState, input: PersonalColorInput, source: LocatorSource) =
        s.copy(step = PcStep.TRAITS, measured = input.copy(declared = s.declared, corrections = s.corrections), locatorSource = source, result = null)

    fun setDeclared(s: PersonalColorFlowState, d: DeclaredTraits): PersonalColorFlowState {
        val n = s.copy(declared = d)
        return if (n.step == PcStep.RESULT && n.measured != null) reanalyze(n) else n
    }

    fun analyze(s: PersonalColorFlowState): PersonalColorFlowState = reanalyze(s).copy(step = PcStep.RESULT)

    /** Las correcciones nuevas se suman a las vigentes (la persona manda); los campos no tocados se conservan. */
    fun correct(s: PersonalColorFlowState, c: UserCorrections): PersonalColorFlowState {
        val o = s.corrections
        val season = c.season ?: o.season.takeIf { c.subSeason == null }
        val merged = UserCorrections(
            subtone = c.subtone ?: o.subtone, depth = c.depth ?: o.depth, intensity = c.intensity ?: o.intensity, contrast = c.contrast ?: o.contrast,
            season = season, subSeason = c.subSeason ?: o.subSeason?.takeIf { season == null || it.season == season }, confirmedAtMillis = c.confirmedAtMillis ?: o.confirmedAtMillis,
        )
        return reanalyze(s.copy(corrections = merged))
    }

    /** Quita todas las correcciones y recalcula lo detectado (acto explícito de la persona). */
    fun clearCorrections(s: PersonalColorFlowState) = reanalyze(s.copy(corrections = UserCorrections()))

    fun saved(s: PersonalColorFlowState, p: PersonalColorProfile) = s.copy(saved = p, corrections = p.corrections(), declared = p.declared)

    fun back(s: PersonalColorFlowState): PersonalColorFlowState = when (s.step) {
        PcStep.INTRO -> s
        PcStep.SOURCE -> s.copy(step = PcStep.INTRO)
        PcStep.LOCATE -> s.copy(step = PcStep.SOURCE)
        PcStep.TRAITS -> s.copy(step = PcStep.SOURCE, measured = null, result = null)   // la imagen ya no existe: se vuelve a capturar
        PcStep.RESULT -> s.copy(step = PcStep.TRAITS, result = null)
    }

    /** Descartar: nada de lo medido queda en el estado; lo guardado (si lo hay) no se toca. */
    fun discard(s: PersonalColorFlowState) = begin(s.saved)

    private fun reanalyze(s: PersonalColorFlowState): PersonalColorFlowState {
        val m = s.measured ?: return s
        val input = m.copy(declared = s.declared, corrections = s.corrections)
        return s.copy(measured = input, result = PersonalColorAnalyzer.analyze(input))
    }
}
