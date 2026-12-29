package app.stylemate.core.model.personalcolor

/** Resumen listo para mostrar (texto, sin imagen). Distingue siempre detectado / declarado / corregido / no disponible. */
data class PersonalColorSummary(
    val headline: String,
    val provisionalNote: String,
    val dimensionLines: List<String>,
    val seasonLine: String,
    val subSeasonLine: String,
    val confidenceLine: String,
    val tier: ConfidenceTier,
    val qualityAdvice: List<String>,
    val limitations: List<String>,
    val palette: PersonalPalette?,
    val metalLine: String?,
    val excludedLines: List<String>,
)

object PersonalColorTexts {
    const val PRIVACY_INTRO = "Tu foto se usa solo en la memoria del teléfono mientras la analizamos: no se guarda, no se sube a internet, no entra a tu armario ni a los respaldos. " +
        "Al terminar se descarta y solo puedes conservar el resultado (colores y valores, sin imagen), que puedes borrar cuando quieras."
    const val NOT_A_DIAGNOSIS = "Es una orientación estética: no es un diagnóstico ni una medición exacta del color de tu piel. Depende de la luz de la foto."
    const val PROVISIONAL = "Resultado provisional: los criterios aún no están calibrados con fotografías reales."

    fun percent(c: Double): String = "${Math.round(c.coerceIn(0.0, 1.0) * 100)} %"

    fun provenance(p: Provenance): String = when (p) {
        Provenance.DETECTED -> "detectado automáticamente"
        Provenance.DECLARED -> "declarado por ti"
        Provenance.CORRECTED -> "corregido por ti"
        Provenance.UNAVAILABLE -> "no disponible"
    }

    private fun <T : Enum<T>> line(name: String, v: PersonalValue<T>, label: (T) -> String): String = when {
        v.provenance == Provenance.UNAVAILABLE || v.value == null ->
            "$name: no disponible" + (v.reason?.let { " ($it)" } ?: " (evidencia insuficiente: no se fuerza un valor)")
        v.provenance == Provenance.CORRECTED ->
            "$name: ${label(v.value)} — corregido por ti" + (v.detectedValue?.let { " (se había detectado: ${label(it)})" } ?: "")
        v.provenance == Provenance.DECLARED -> "$name: ${label(v.value)} — declarado por ti"
        else -> "$name: ${label(v.value)} — detectado automáticamente (confianza ${percent(v.confidence)})"
    }

    fun tierLabel(t: ConfidenceTier): String = when (t) {
        ConfidenceTier.FULL -> "Confianza alta (aun así, provisional)"
        ConfidenceTier.PROVISIONAL -> "Confianza intermedia: paleta reducida"
        ConfidenceTier.INDETERMINATE -> "Confianza insuficiente: no se emite un resultado definitivo"
    }

    fun seasonHeadline(o: SeasonOutcome): String = when {
        o.season.provenance == Provenance.CORRECTED -> "Estación: ${o.season.value!!.labelEs} — corregida por ti"
        o.detection.kind == SeasonKind.PROBABLE && o.season.value != null -> "Estación probable: ${o.season.value.labelEs}"
        o.detection.kind == SeasonKind.PARTIAL -> "Clasificación parcial" + o.detection.candidates.takeIf { it.size == 2 }?.let { ": ${it.joinToString(" o ") { c -> c.season.labelEs }}" }.orEmpty()
        else -> "Estación indeterminada: faltan datos para no equivocarnos"
    }

    fun subSeasonLine(o: SeasonOutcome): String = when {
        o.subSeason.provenance == Provenance.CORRECTED -> "Subestación: ${o.subSeason.value!!.labelEs} — corregida por ti"
        o.subSeason.value != null -> "Subestación probable: ${o.subSeason.value.labelEs}"
        else -> "Sin subestación" + (o.detection.subSeasonReason?.let { ": $it" } ?: "")
    }

    private fun lines(subtone: PersonalValue<Subtone>, depth: PersonalValue<DepthLevel>, intensity: PersonalValue<IntensityLevel>, contrast: PersonalValue<ContrastLevel>) = listOf(
        line("Subtono", subtone) { it.labelEs }, line("Luminosidad", depth) { it.labelEs },
        line("Saturación", intensity) { it.labelEs }, line("Contraste", contrast) { it.labelEs },
    )

    private val GENERIC_LIMITS = listOf(
        "Umbrales provisionales y sin calibrar: no hay un conjunto de fotografías etiquetadas que los valide.",
        "La iluminación de la fotografía es desconocida y no se corrige: el color medido no es el color real de la piel.",
        NOT_A_DIAGNOSIS,
    )

    private fun metal(p: PersonalPalette?) = p?.metal?.let { "Metales: ${it.labelEs}" }

    fun fromResult(r: PersonalColorResult): PersonalColorSummary = PersonalColorSummary(
        headline = seasonHeadline(r.season), provisionalNote = PROVISIONAL,
        dimensionLines = lines(r.subtone, r.depth, r.intensity, r.contrast), seasonLine = seasonHeadline(r.season), subSeasonLine = subSeasonLine(r.season),
        confidenceLine = "${tierLabel(ConfidenceTier.of(r.confidence))} (${percent(r.confidence)})", tier = ConfidenceTier.of(r.confidence),
        qualityAdvice = r.quality.findings.map { it.issue.message }, limitations = r.limitations, palette = r.palette, metalLine = metal(r.palette),
        excludedLines = r.excludedRegions.map { "${it.kind.labelEs}: ${it.reason.labelEs}" },
    )

    /** Perfil guardado: sin foto ni calidad (no existen); las limitaciones generales se muestran siempre. */
    fun fromProfile(p: PersonalColorProfile): PersonalColorSummary {
        val seasonOutcomeLine = when {
            p.season.provenance == Provenance.CORRECTED -> "Estación: ${p.season.value!!.labelEs} — corregida por ti"
            p.season.value != null -> "Estación probable: ${p.season.value.labelEs}"
            else -> "Estación no determinada"
        }
        val sub = when {
            p.subSeason.provenance == Provenance.CORRECTED -> "Subestación: ${p.subSeason.value!!.labelEs} — corregida por ti"
            p.subSeason.value != null -> "Subestación probable: ${p.subSeason.value.labelEs}"
            else -> "Sin subestación"
        }
        return PersonalColorSummary(
            headline = seasonOutcomeLine, provisionalNote = PROVISIONAL, dimensionLines = lines(p.subtone, p.depth, p.intensity, p.contrast),
            seasonLine = seasonOutcomeLine, subSeasonLine = sub,
            confidenceLine = "${tierLabel(ConfidenceTier.of(p.confidence))} (${percent(p.confidence)})", tier = ConfidenceTier.of(p.confidence),
            qualityAdvice = emptyList(), limitations = GENERIC_LIMITS, palette = p.palette, metalLine = metal(p.palette), excludedLines = emptyList(),
        )
    }
}
