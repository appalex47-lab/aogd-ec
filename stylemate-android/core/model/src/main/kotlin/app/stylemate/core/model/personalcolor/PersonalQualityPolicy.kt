package app.stylemate.core.model.personalcolor

import kotlin.math.abs

internal fun ramp(x: Double, lo: Double, hi: Double): Double = if (hi == lo) (if (x >= hi) 1.0 else 0.0) else ((x - lo) / (hi - lo)).coerceIn(0.0, 1.0)
internal fun clamp(x: Double, lo: Double, hi: Double): Double = x.coerceIn(lo, hi)
internal fun Double.isUsable(): Boolean = this.isFinite()
/** Diferencia angular con signo en (−180, 180]. */
internal fun angleDiff(a: Double, b: Double): Double { var d = (a - b) % 360.0; if (d > 180.0) d -= 360.0; if (d <= -180.0) d += 360.0; return d }

/**
 * Reglas de calidad de la fotografía sobre MÉTRICAS ya medidas (la medición sobre píxeles es de C3.2). Todos los umbrales son provisionales.
 *
 * Cada métrica produce una advertencia (entre `warn` y `block`) o un bloqueo (más allá de `block`) y un factor continuo (1.0 … 0.5).
 * Una métrica no medida o no finita se declara como «no medida» y resta un poco de confianza: no se inventa un valor.
 */
object PersonalQualityPolicy {
    private class Rule(val name: String, val issue: QualityIssue, val warn: Double, val block: Double, val highIsBad: Boolean, val inFactor: Boolean = true)

    private val rules = listOf(
        Rule("resolución", QualityIssue.LOW_RESOLUTION, 480.0, 240.0, highIsBad = false),
        Rule("nitidez", QualityIssue.BLURRY, 0.30, 0.15, highIsBad = false),
        Rule("sobreexposición", QualityIssue.OVEREXPOSED, 0.05, 0.15, highIsBad = true),
        Rule("subexposición", QualityIssue.UNDEREXPOSED, 0.08, 0.20, highIsBad = true),
        Rule("dominante de color", QualityIssue.COLOR_CAST, 4.0, 10.0, highIsBad = true, inFactor = false),
        Rule("sombras laterales", QualityIssue.STRONG_SHADOWS, 8.0, 18.0, highIsBad = true),
        Rule("contraluz", QualityIssue.BACKLIGHT, 20.0, 35.0, highIsBad = true),
        Rule("encuadre", QualityIssue.FACE_OUT_OF_FRAME, 0.97, 0.85, highIsBad = false),
        Rule("piel utilizable", QualityIssue.LITTLE_SKIN, 0.12, 0.05, highIsBad = false),
    )

    private const val UNMEASURED_PENALTY = 0.97
    private const val MIN_FACTOR = 0.2
    private const val BLOCKING_FACTOR_CAP = 0.4

    fun assess(m: ImageQualityMetrics): ImageQualityReport {
        val values: List<Double?> = listOf(
            m.shortSidePx?.toDouble(), m.focus, m.clippedHighFraction, m.clippedLowFraction, m.castMagnitude,
            m.lateralShadow, m.backlight, m.faceInFrameFraction, m.skinPixelFraction,
        )
        val findings = mutableListOf<QualityFinding>()
        val unmeasured = mutableListOf<String>()
        var factor = 1.0
        for ((rule, v) in rules.zip(values)) {
            if (v == null || !v.isUsable()) { unmeasured += rule.name; if (rule.inFactor) factor *= UNMEASURED_PENALTY; continue }
            // «Maldad» 0 (bien) … 1 (en el umbral de bloqueo o peor).
            val bad = if (rule.highIsBad) ramp(v, rule.warn, rule.block) else ramp(-v, -rule.warn, -rule.block)
            val beyondBlock = if (rule.highIsBad) v > rule.block else v < rule.block
            val beyondWarn = if (rule.highIsBad) v > rule.warn else v < rule.warn
            when {
                beyondBlock -> findings += QualityFinding(rule.issue, Severity.BLOCKING, "${rule.name}: %.2f".format(v))
                beyondWarn -> findings += QualityFinding(rule.issue, Severity.WARNING, "${rule.name}: %.2f".format(v))
            }
            if (rule.inFactor) factor *= 1.0 - 0.5 * bad
        }
        val level = when {
            findings.any { it.severity == Severity.BLOCKING } -> QualityLevel.INSUFFICIENT
            findings.isNotEmpty() -> QualityLevel.ACCEPTABLE
            else -> QualityLevel.ADEQUATE
        }
        factor = factor.coerceIn(MIN_FACTOR, 1.0)
        if (level == QualityLevel.INSUFFICIENT) factor = minOf(factor, BLOCKING_FACTOR_CAP)
        val cast = m.castMagnitude?.takeIf { it.isUsable() }?.let { abs(it) }
        return ImageQualityReport(level, findings, factor, cast, unmeasured)
    }
}
