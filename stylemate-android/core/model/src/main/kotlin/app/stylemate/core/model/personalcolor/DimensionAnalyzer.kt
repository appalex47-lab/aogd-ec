package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.Lab
import kotlin.math.abs
import kotlin.math.cos

/** Una evidencia para un índice: valor, confianza propia y peso base. */
internal data class Evidence(val value: Double, val conf: Double, val base: Double)

internal class ScreenedRegions(val used: List<RegionMeasurement>, val excluded: List<ExcludedRegion>)

internal class Features(
    val skin: FeatureReading?, val hair: FeatureReading?, val eyes: FeatureReading?,
    val excluded: List<ExcludedRegion>, val used: List<RegionKind>,
    /** Cobertura (0..1) y concordancia (0..1) de la piel, para explicar la confianza. */
    val skinCoverage: Double, val skinConcordance: Double,
    val notes: List<String>,
)

internal class DimResult(val index: Double?, val confidence: Double)

/**
 * Lectura robusta de rasgos y cálculo de los cuatro índices independientes. Todos los parámetros son provisionales (sin calibrar).
 * No usa píxeles: trabaja con las estadísticas por región.
 */
internal object DimensionAnalyzer {
    const val MIN_PIXELS = 200
    const val MIN_PIXELS_IRIS = 30
    const val MIN_USABLE = 0.30
    const val MIN_RELIABILITY = 0.30
    const val DISCORDANT_DELTA_E = 12.0

    // Calidez: centro y semiancho del matiz LCh (grados) que corresponden a índice 0 y ±1.
    const val SKIN_HUE_CENTER = 52.0; const val SKIN_HUE_SPAN = 14.0
    const val HAIR_HUE_CENTER = 58.0; const val HAIR_HUE_SPAN = 20.0
    const val EYE_HUE_REFERENCE = 60.0
    // Escalas de luminosidad, saturación y contraste.
    const val DEPTH_L_LIGHT = 72.0; const val DEPTH_L_RANGE = 44.0
    const val CHROMA_SKIN = 30.0; const val CHROMA_HAIR = 25.0; const val CHROMA_EYES = 35.0
    const val CONTRAST_RANGE = 40.0
    // Clases.
    const val WARM_STRONG = 0.55; const val WARM_WEAK = 0.20
    const val LEVEL_LOW = 0.33; const val LEVEL_HIGH = 0.66
    const val INTENSITY_LOW = 0.35; const val INTENSITY_HIGH = 0.65
    /** Debajo de esta confianza la clase se retiene («indeterminado» / no disponible). */
    const val MIN_CONFIDENCE = 0.5

    private const val DECLARED_CONFIDENCE = 0.45

    // ------------------------------------------------------------------------------------------------ validación de regiones

    private fun validLab(l: Lab) = l.l.isFinite() && l.a.isFinite() && l.b.isFinite() && l.l in -0.5..100.5 && abs(l.a) <= 150.0 && abs(l.b) <= 150.0

    fun screen(regions: List<RegionMeasurement>): ScreenedRegions {
        val used = mutableListOf<RegionMeasurement>(); val excluded = mutableListOf<ExcludedRegion>()
        // Orden canónico: el resultado no depende del orden de entrada.
        val sorted = regions.sortedWith(compareBy<RegionMeasurement>({ it.kind.ordinal }, { -it.reliability.let { r -> if (r.isFinite()) r else -1.0 } }, { it.medianLab.l }, { it.medianLab.a }, { it.medianLab.b }, { it.pixelCount }))
        val seen = mutableSetOf<RegionKind>()
        for (r in sorted) {
            val reason: RegionExclusionReason? = when {
                r.exclusion != null -> r.exclusion
                !validLab(r.medianLab) || !r.spreadE.isFinite() || r.spreadE < 0.0 || !r.usableFraction.isFinite() || r.usableFraction !in 0.0..1.0 ||
                    !r.reliability.isFinite() || r.reliability !in 0.0..1.0 || r.pixelCount < 0 -> RegionExclusionReason.INVALID_VALUES
                !seen.add(r.kind) -> RegionExclusionReason.DUPLICATE_REGION
                r.pixelCount < (if (r.kind.isIris) MIN_PIXELS_IRIS else MIN_PIXELS) -> RegionExclusionReason.TOO_FEW_PIXELS
                r.usableFraction < MIN_USABLE -> RegionExclusionReason.LOW_USABLE_FRACTION
                r.reliability < MIN_RELIABILITY -> RegionExclusionReason.LOW_RELIABILITY
                else -> null
            }
            if (reason == null) used += r else excluded += ExcludedRegion(r.kind, reason, reason.labelEs)
        }
        return ScreenedRegions(used, excluded)
    }

    // ------------------------------------------------------------------------------------------------------- rasgos

    private fun weight(r: RegionMeasurement) = r.reliability * r.usableFraction

    private fun meanLab(rs: List<RegionMeasurement>): Lab {
        val w = rs.sumOf(::weight)
        return Lab(rs.sumOf { it.medianLab.l * weight(it) } / w, rs.sumOf { it.medianLab.a * weight(it) } / w, rs.sumOf { it.medianLab.b * weight(it) } / w)
    }

    private fun skinWarmth(lab: Lab): Pair<Double?, Double> {
        val hf = ramp(lab.chroma, 4.0, 10.0)
        return if (hf <= 0.0) null to 0.0 else clamp(angleDiff(lab.hue, SKIN_HUE_CENTER) / SKIN_HUE_SPAN, -1.0, 1.0) to hf
    }
    private fun hairWarmth(lab: Lab): Pair<Double?, Double> {
        val hf = ramp(lab.chroma, 3.0, 12.0)
        return if (hf <= 0.0) null to 0.0 else clamp(angleDiff(lab.hue, HAIR_HUE_CENTER) / HAIR_HUE_SPAN, -1.0, 1.0) to hf
    }
    private fun eyeWarmth(lab: Lab): Pair<Double?, Double> {
        val hf = ramp(lab.chroma, 6.0, 15.0)
        return if (hf <= 0.0) null to 0.0 else cos(Math.toRadians(angleDiff(lab.hue, EYE_HUE_REFERENCE))) to hf
    }

    // Valores de referencia APROXIMADOS de colores declarados (sin origen medido). Solo se usan cuando no hay medición, con confianza ≤ 0.45.
    private fun refLab(c: DeclaredHairColor) = when (c) {
        DeclaredHairColor.BLACK -> Lab(10.0, 1.0, 2.0); DeclaredHairColor.DARK_BROWN -> Lab(20.0, 5.0, 10.0); DeclaredHairColor.BROWN -> Lab(32.0, 8.0, 16.0)
        DeclaredHairColor.LIGHT_BROWN -> Lab(48.0, 8.0, 22.0); DeclaredHairColor.BLONDE -> Lab(72.0, 3.0, 30.0); DeclaredHairColor.RED -> Lab(42.0, 22.0, 30.0)
        DeclaredHairColor.GRAY_WHITE -> Lab(72.0, 0.0, 3.0)
    }
    private fun refLab(c: DeclaredEyeColor) = when (c) {
        DeclaredEyeColor.DARK_BROWN -> Lab(18.0, 8.0, 12.0); DeclaredEyeColor.BROWN -> Lab(28.0, 10.0, 20.0); DeclaredEyeColor.HAZEL -> Lab(40.0, 5.0, 24.0)
        DeclaredEyeColor.GREEN -> Lab(45.0, -12.0, 18.0); DeclaredEyeColor.BLUE -> Lab(50.0, -2.0, -22.0); DeclaredEyeColor.GRAY -> Lab(55.0, -1.0, -6.0)
    }

    fun readFeatures(screened: ScreenedRegions, declared: DeclaredTraits, quality: Double): Features {
        val excluded = screened.excluded.toMutableList(); val notes = mutableListOf<String>()
        val skinRs = screened.used.filter { it.kind.isSkin }.toMutableList()

        // Piel: se descartan las regiones que discrepan del conjunto (sombra, reflejo, maquillaje). Con una o dos regiones no se puede saber cuál.
        while (skinRs.size >= 3) {
            val mean = meanLab(skinRs)
            val worst = skinRs.maxBy { ColorLab.deltaE76(it.medianLab, mean) }
            if (ColorLab.deltaE76(worst.medianLab, mean) <= DISCORDANT_DELTA_E) break
            skinRs -= worst; excluded += ExcludedRegion(worst.kind, RegionExclusionReason.DISCORDANT, RegionExclusionReason.DISCORDANT.labelEs)
        }
        var coverage = 0.0; var concordance = 0.0
        val skin = if (skinRs.isEmpty()) null else {
            val lab = meanLab(skinRs)
            coverage = clamp(skinRs.sumOf(::weight) / 2.4, 0.0, 1.0)
            var maxPair = 0.0
            for (i in skinRs.indices) for (j in i + 1 until skinRs.size) maxPair = maxOf(maxPair, ColorLab.deltaE76(skinRs[i].medianLab, skinRs[j].medianLab))
            concordance = if (skinRs.size == 1) 0.7 else 1.0 - ramp(maxPair, 4.0, 14.0)
            if (skinRs.size == 1) notes += "Solo una región de piel utilizable: la lectura es menos fiable."
            val conf = quality * (0.4 + 0.6 * coverage) * (0.5 + 0.5 * concordance)
            val (wv, wc) = skinWarmth(lab)
            FeatureReading(lab, Provenance.DETECTED, conf.coerceIn(0.0, 1.0), skinRs.map { it.kind }, wv, wc * conf)
        }

        // Cabello.
        val hairRs = screened.used.filter { it.kind == RegionKind.HAIR }
        val dyedFactor = when (declared.hairNature) { HairNature.DYED -> 0.7; HairNature.PARTIALLY_DYED -> 0.85; else -> 1.0 }
        if (declared.hairNature == HairNature.DYED || declared.hairNature == HairNature.PARTIALLY_DYED)
            notes += "Cabello teñido: se lee el color actual, no se asume el natural; pesa menos en el subtono."
        val hair = if (hairRs.isNotEmpty()) {
            val lab = meanLab(hairRs); val conf = (quality * (0.4 + 0.6 * hairRs.sumOf(::weight) / hairRs.size) * 0.95 * dyedFactor).coerceIn(0.0, 1.0)
            val (wv, wc) = hairWarmth(lab)
            val hairWarmthPass = when (declared.hairNature) { HairNature.DYED -> 0.0; HairNature.PARTIALLY_DYED -> 0.5; else -> 1.0 }
            FeatureReading(lab, Provenance.DETECTED, conf, listOf(RegionKind.HAIR), wv, wc * conf * hairWarmthPass)
        } else declared.hairColor?.let { c ->
            val lab = refLab(c); val (wv, wc) = hairWarmth(lab)
            notes += "Cabello: sin medición utilizable; se usa el color declarado (${c.labelEs}) con confianza limitada."
            FeatureReading(lab, Provenance.DECLARED, DECLARED_CONFIDENCE, emptyList(), wv, wc * DECLARED_CONFIDENCE * (if (declared.hairNature == HairNature.DYED) 0.0 else 0.8))
        }

        // Ojos.
        val irisRs = screened.used.filter { it.kind.isIris }
        val eyes = if (irisRs.isNotEmpty()) {
            val lab = meanLab(irisRs); val conf = (quality * (0.4 + 0.6 * irisRs.sumOf(::weight) / irisRs.size) * 0.9).coerceIn(0.0, 1.0)
            val (wv, wc) = eyeWarmth(lab)
            FeatureReading(lab, Provenance.DETECTED, conf, irisRs.map { it.kind }, wv, wc * conf)
        } else declared.eyeColor?.let { c ->
            val lab = refLab(c); val (wv, wc) = eyeWarmth(lab)
            notes += "Ojos: sin resolución suficiente; se usa el color declarado (${c.labelEs}) con confianza limitada."
            FeatureReading(lab, Provenance.DECLARED, DECLARED_CONFIDENCE, emptyList(), wv, wc * DECLARED_CONFIDENCE * 0.8)
        }
        val used = (skin?.usedRegions.orEmpty() + hair?.usedRegions.orEmpty() + eyes?.usedRegions.orEmpty())
        return Features(skin, hair, eyes, excluded.sortedBy { it.kind.ordinal }, used, coverage, concordance, notes)
    }

    // ------------------------------------------------------------------------------------------------------ índices

    private fun combine(items: List<Evidence>): Pair<Double, Double>? {
        val s = items.sumOf { it.base * it.conf }
        return if (s <= 0.0) null else items.sumOf { it.base * it.conf * it.value } / s to s
    }

    /** Calidez −1…+1 con la dominante de iluminación como incertidumbre del matiz de la piel. */
    fun warmth(f: Features, declared: DeclaredTraits, castMagnitude: Double?): DimResult {
        val ev = mutableListOf<Evidence>()
        var skinEv: Evidence? = null
        f.skin?.let { s ->
            val v = s.warmth
            if (v != null) {
                val castFactor = if (castMagnitude == null) 0.9 else {
                    val u = (castMagnitude / maxOf(s.chroma, 5.0)) * 57.3 / SKIN_HUE_SPAN
                    1.0 - 0.6 * ramp(u, 0.25, 1.0)
                }
                skinEv = Evidence(v, s.warmthConfidence * castFactor, 0.60); ev += skinEv!!
            }
        }
        f.hair?.let { h -> h.warmth?.let { v -> if (h.warmthConfidence > 0.0) ev += Evidence(v, h.warmthConfidence, 0.15) } }
        f.eyes?.let { e -> e.warmth?.let { v -> if (e.warmthConfidence > 0.0) ev += Evidence(v, e.warmthConfidence, 0.10) } }
        when (declared.metalPreference) { MetalPreference.GOLD -> ev += Evidence(0.8, 0.6, 0.15); MetalPreference.SILVER -> ev += Evidence(-0.8, 0.6, 0.15); else -> Unit }
        declared.subtone?.centerIndex?.let { ev += Evidence(it, 0.7, 0.20) }
        val (value, mass) = combine(ev) ?: return DimResult(null, 0.0)
        var conf = minOf(1.0, mass / 0.60)
        val sk = skinEv
        if (sk != null && abs(sk.value) >= 0.3) {
            var adj = 0.0
            for (e in ev) if (e !== sk && e.base * e.conf >= 0.06 && abs(e.value) >= 0.3) adj += if ((e.value > 0) == (sk.value > 0)) 0.05 else -0.15
            conf += clamp(adj, -0.30, 0.10)
        }
        return DimResult(clamp(value, -1.0, 1.0), clamp(conf, 0.0, 1.0))
    }

    private fun featureIndex(f: Features, pick: (FeatureReading) -> Double, base: Triple<Double, Double, Double>): DimResult {
        val parts = listOf(f.skin to base.first, f.hair to base.second, f.eyes to base.third).mapNotNull { (r, b) -> r?.let { Evidence(pick(it), it.confidence, b) } }
        if (parts.isEmpty()) return DimResult(null, 0.0)
        val (value, mass) = combine(parts) ?: return DimResult(null, 0.0)
        val presentBase = parts.sumOf { it.base }
        return DimResult(value, clamp(mass / presentBase * (0.6 + 0.4 * presentBase), 0.0, 1.0))
    }

    /** Profundidad 0 (clara) … 1 (profunda) a partir de L* ponderada: piel 0.5, cabello 0.35, ojos 0.15. */
    fun depth(f: Features): DimResult {
        val r = featureIndex(f, { it.lightness }, Triple(0.50, 0.35, 0.15))
        return DimResult(r.index?.let { clamp((DEPTH_L_LIGHT - it) / DEPTH_L_RANGE, 0.0, 1.0) }, r.confidence)
    }

    /** Intensidad 0 (suave) … 1 (alta) a partir del croma relativo a una escala por rasgo. */
    fun intensity(f: Features): DimResult {
        fun scaled(r: FeatureReading, scale: Double) = clamp(r.chroma / scale, 0.0, 1.0)
        val parts = listOfNotNull(
            f.skin?.let { Evidence(scaled(it, CHROMA_SKIN), it.confidence, 0.40) },
            f.hair?.let { Evidence(scaled(it, CHROMA_HAIR), it.confidence, 0.25) },
            f.eyes?.let { Evidence(scaled(it, CHROMA_EYES), it.confidence, 0.35) },
        )
        if (parts.isEmpty()) return DimResult(null, 0.0)
        val (value, mass) = combine(parts) ?: return DimResult(null, 0.0)
        val present = parts.sumOf { it.base }
        return DimResult(clamp(value, 0.0, 1.0), clamp(mass / present * (0.6 + 0.4 * present), 0.0, 1.0))
    }

    /** Contraste 0 (bajo) … 1 (alto) a partir de las diferencias de L* entre piel, cabello y ojos disponibles. */
    fun contrast(f: Features): DimResult {
        data class Pair3(val a: FeatureReading?, val b: FeatureReading?, val w: Double)
        val pairs = listOf(Pair3(f.skin, f.hair, 0.5), Pair3(f.skin, f.eyes, 0.3), Pair3(f.hair, f.eyes, 0.2)).filter { it.a != null && it.b != null }
        if (pairs.isEmpty()) return DimResult(null, 0.0)
        val wSum = pairs.sumOf { it.w }
        val k = pairs.sumOf { it.w * abs(it.a!!.lightness - it.b!!.lightness) } / wSum
        val minConf = pairs.minOf { minOf(it.a!!.confidence, it.b!!.confidence) }
        return DimResult(clamp(k / CONTRAST_RANGE, 0.0, 1.0), clamp(minConf * (0.6 + 0.4 * wSum), 0.0, 1.0))
    }

    // ------------------------------------------------------------------------------------------------------ clases

    fun subtoneOf(w: Double, conf: Double): Subtone = when {
        conf < MIN_CONFIDENCE -> Subtone.INDETERMINATE
        w >= WARM_STRONG -> Subtone.WARM; w >= WARM_WEAK -> Subtone.NEUTRAL_WARM
        w > -WARM_WEAK -> Subtone.NEUTRAL; w > -WARM_STRONG -> Subtone.NEUTRAL_COOL
        else -> Subtone.COOL
    }
    fun depthOf(d: Double) = when { d < LEVEL_LOW -> DepthLevel.LIGHT; d > LEVEL_HIGH -> DepthLevel.DEEP; else -> DepthLevel.MEDIUM }
    fun intensityOf(i: Double) = when { i < INTENSITY_LOW -> IntensityLevel.LOW; i > INTENSITY_HIGH -> IntensityLevel.HIGH; else -> IntensityLevel.MEDIUM }
    fun contrastOf(k: Double) = when { k < LEVEL_LOW -> ContrastLevel.LOW; k > LEVEL_HIGH -> ContrastLevel.HIGH; else -> ContrastLevel.MEDIUM }
}
