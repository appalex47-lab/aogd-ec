package app.stylemate.core.model.personalcolor

/** Política de confianza global (provisional): <0.5 indeterminado, 0.5–0.75 provisional (paleta reducida), ≥0.75 completo. */
enum class ConfidenceTier(val labelEs: String) {
    INDETERMINATE("indeterminado"), PROVISIONAL("provisional"), FULL("completo");
    companion object {
        const val PROVISIONAL_MIN = 0.50
        const val FULL_MIN = 0.75
        fun of(confidence: Double): ConfidenceTier = when { !confidence.isFinite() || confidence < PROVISIONAL_MIN -> INDETERMINATE; confidence < FULL_MIN -> PROVISIONAL; else -> FULL }
    }
}

/**
 * Orquestador puro: estadísticas por región + datos declarados + correcciones → dimensiones, estación y paleta.
 * Determinista (misma entrada ⇒ mismo resultado, sin importar el orden de las regiones), sin E/S, sin registro de datos y sin aleatoriedad.
 * La confianza nunca modifica un valor medido: solo decide si se emite una clase. Las correcciones confirmadas siempre prevalecen.
 */
object PersonalColorAnalyzer {
    private const val MIN = DimensionAnalyzer.MIN_CONFIDENCE
    private const val BLOCKED_CAP = 0.45

    fun analyze(input: PersonalColorInput): PersonalColorResult {
        val quality = PersonalQualityPolicy.assess(input.quality)
        val screened = DimensionAnalyzer.screen(input.regions)
        val f = DimensionAnalyzer.readFeatures(screened, input.declared, quality.factor)
        val corr = input.corrections
        val blocked = quality.isBlocking

        fun cap(c: Double) = if (blocked) minOf(c, BLOCKED_CAP) else c
        val wR = DimensionAnalyzer.warmth(f, input.declared, quality.castMagnitude).let { DimResult(it.index, cap(it.confidence)) }
        val dR = DimensionAnalyzer.depth(f).let { DimResult(it.index, cap(it.confidence)) }
        val iR = DimensionAnalyzer.intensity(f).let { DimResult(it.index, cap(it.confidence)) }
        val kR = DimensionAnalyzer.contrast(f).let { DimResult(it.index, cap(it.confidence)) }
        val missing = mutableListOf<String>()
        if (f.skin == null) missing += "piel: sin región utilizable"
        if (f.hair == null) missing += "cabello: sin región utilizable ni color declarado"
        if (f.eyes == null) missing += "ojos: sin región utilizable ni color declarado"

        // ---- subtono
        val detectedSubtone = if (wR.index == null) Subtone.INDETERMINATE else DimensionAnalyzer.subtoneOf(wR.index, wR.confidence)
        val declaredOnly = f.skin == null && input.declared.subtone != null
        val subtone: PersonalValue<Subtone>; var effWarmth: Double?; var effWarmthConf: Double
        when {
            corr.subtone != null -> {
                subtone = PersonalValue(corr.subtone, Provenance.CORRECTED, 1.0, detectedSubtone.takeIf { it != Subtone.INDETERMINATE }); effWarmth = corr.subtone.centerIndex; effWarmthConf = 1.0
            }
            declaredOnly && detectedSubtone == Subtone.INDETERMINATE -> {
                subtone = PersonalValue(input.declared.subtone, Provenance.DECLARED, 0.7); effWarmth = input.declared.subtone!!.centerIndex; effWarmthConf = 0.7
            }
            detectedSubtone == Subtone.INDETERMINATE -> {
                subtone = PersonalValue(Subtone.INDETERMINATE, Provenance.UNAVAILABLE, wR.confidence, null,
                    if (wR.index == null) "sin evidencia de color de piel utilizable" else "confianza insuficiente (${"%.2f".format(wR.confidence)} < $MIN)")
                effWarmth = null; effWarmthConf = wR.confidence
            }
            else -> { subtone = PersonalValue(detectedSubtone, Provenance.DETECTED, wR.confidence); effWarmth = wR.index; effWarmthConf = wR.confidence }
        }

        fun <T : Any> level(r: DimResult, name: String, corrected: T?, classOf: (Double) -> T): Triple<PersonalValue<T>, Double?, Double> {
            val detected = if (r.index != null && r.confidence >= MIN) classOf(r.index) else null
            return when {
                corrected != null -> Triple(PersonalValue(corrected, Provenance.CORRECTED, 1.0, detected), null, 1.0)
                detected != null -> Triple(PersonalValue(detected, Provenance.DETECTED, r.confidence), r.index, r.confidence)
                else -> Triple(PersonalValue<T>(null, Provenance.UNAVAILABLE, r.confidence, null,
                    if (r.index == null) "sin datos para $name" else "confianza insuficiente (${"%.2f".format(r.confidence)} < $MIN)"), null, r.confidence)
            }
        }
        val (depth, dIdx, dConf) = level(dR, "luminosidad", corr.depth, DimensionAnalyzer::depthOf)
        val (intensity, iIdx, iConf) = level(iR, "saturación", corr.intensity, DimensionAnalyzer::intensityOf)
        val (contrast, kIdx, kConf) = level(kR, "contraste", corr.contrast, DimensionAnalyzer::contrastOf)
        val effDepth = corr.depth?.centerIndex ?: dIdx
        val effIntensity = corr.intensity?.centerIndex ?: iIdx
        val effContrast = corr.contrast?.centerIndex ?: kIdx

        // ---- estación
        val detection = SeasonClassifier.classify(SeasonInput(effWarmth, effWarmthConf, effDepth, dConf, effIntensity, iConf, effContrast, kConf))
        val season = seasonOutcome(detection, corr)

        // ---- confianza global: mínimo de las dimensiones usadas (con clase disponible); la corrección confirmada aporta 1.0
        val used = buildList {
            if (subtone.provenance != Provenance.UNAVAILABLE) add(Dimension.SUBTONE to effWarmthConf)
            if (depth.value != null) add(Dimension.DEPTH to dConf)
            if (intensity.value != null) add(Dimension.INTENSITY to iConf)
            if (contrast.value != null) add(Dimension.CONTRAST to kConf)
        }
        val global = used.minOfOrNull { it.second } ?: 0.0
        val tier = ConfidenceTier.of(global)

        // ---- paleta
        val seasonReliable = season.season.value != null && (season.season.provenance == Provenance.CORRECTED || detection.confidence >= 0.6)
        val scope = if (tier == ConfidenceTier.FULL && seasonReliable && effWarmth != null) PaletteScope.FULL else PaletteScope.REDUCED
        val paletteInput = if (tier == ConfidenceTier.INDETERMINATE) null else PaletteInput(
            effWarmth, effWarmthConf, effDepth, dConf, effIntensity, iConf, effContrast, kConf,
            season.season.value, season.subSeason.value, scope, input.declared.metalPreference,
        )
        val palette = paletteInput?.let(PaletteBuilder::build)

        // ---- limitaciones (siempre las generales) y datos faltantes
        val limits = mutableListOf(
            "Umbrales provisionales y sin calibrar: no hay un conjunto de fotografías etiquetadas que los valide.",
            "La iluminación de la fotografía es desconocida y no se corrige: el color medido no es el color real de la piel.",
            "Orientación estética, no diagnóstico: no se infiere origen, salud ni identidad.",
        )
        quality.findings.forEach { limits += it.issue.message }
        if (quality.unmeasured.isNotEmpty()) limits += "Métricas de calidad no medidas: ${quality.unmeasured.joinToString(", ")}."
        limits += f.notes
        if (tier == ConfidenceTier.INDETERMINATE) limits += "Confianza global insuficiente: no se emite un resultado definitivo."
        if (blocked) limits += "La calidad de la imagen es insuficiente: se recomienda repetir la captura."

        val byDim = buildMap {
            wR.index?.let { put(Dimension.SUBTONE, if (corr.subtone != null) 1.0 else wR.confidence) }
            dR.index?.let { put(Dimension.DEPTH, if (corr.depth != null) 1.0 else dR.confidence) }
            iR.index?.let { put(Dimension.INTENSITY, if (corr.intensity != null) 1.0 else iR.confidence) }
            kR.index?.let { put(Dimension.CONTRAST, if (corr.contrast != null) 1.0 else kR.confidence) }
            if (corr.subtone != null) put(Dimension.SUBTONE, 1.0)
            if (corr.depth != null) put(Dimension.DEPTH, 1.0)
            if (corr.intensity != null) put(Dimension.INTENSITY, 1.0)
            if (corr.contrast != null) put(Dimension.CONTRAST, 1.0)
        }
        return PersonalColorResult(
            subtone, depth, intensity, contrast,
            DimensionIndexes(wR.index, dR.index, iR.index, kR.index),
            f.skin, f.hair, f.eyes, season, palette, global, byDim,
            f.used.distinct().sortedBy { it.ordinal }, f.excluded, quality, limits, missing,
            paletteInput = palette?.let { paletteInput },
        )
    }

    private fun seasonOutcome(d: SeasonDetection, c: UserCorrections): SeasonOutcome {
        val seasonValue: PersonalValue<Season> = when {
            c.season != null -> PersonalValue(c.season, Provenance.CORRECTED, 1.0, d.season)
            c.subSeason != null -> PersonalValue(c.subSeason.season, Provenance.CORRECTED, 1.0, d.season)
            d.kind == SeasonKind.PROBABLE && d.season != null -> PersonalValue(d.season, Provenance.DETECTED, d.confidence)
            else -> PersonalValue(null, Provenance.UNAVAILABLE, d.confidence, null, d.explanation.lastOrNull() ?: "sin estación")
        }
        val sub: PersonalValue<SubSeason> = when {
            c.subSeason != null -> PersonalValue(c.subSeason, Provenance.CORRECTED, 1.0, d.subSeason)
            c.season != null && d.subSeason != null && d.subSeason.season != c.season ->
                PersonalValue(null, Provenance.UNAVAILABLE, 0.0, d.subSeason, "la subestación detectada no corresponde a la estación que corregiste")
            d.subSeason != null -> PersonalValue(d.subSeason, Provenance.DETECTED, d.confidence)
            else -> PersonalValue(null, Provenance.UNAVAILABLE, d.confidence, null, d.subSeasonReason ?: "sin subestación")
        }
        return SeasonOutcome(seasonValue, sub, d)
    }
}
