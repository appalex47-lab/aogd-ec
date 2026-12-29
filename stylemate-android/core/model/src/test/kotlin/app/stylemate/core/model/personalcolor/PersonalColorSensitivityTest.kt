package app.stylemate.core.model.personalcolor

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * C3.5 — Sensibilidad medida sobre rostros SINTÉTICOS (no fotografías reales): cuánto cambia la estación al variar exposición y dominante de color.
 * Es una medición de robustez del motor, no una validación de precisión. Escribe la tabla en build/c3_sensitivity.txt.
 */
class PersonalColorSensitivityTest {
    private val profiles = mapOf(
        "primavera" to Triple(Triple(72.0, 26.0, 66.0), Triple(52.0, 22.0, 70.0), Triple(45.0, 24.0, 80.0)),
        "verano" to Triple(Triple(72.0, 14.0, 38.0), Triple(55.0, 6.0, 40.0), Triple(52.0, 8.0, 250.0)),
        "otoño" to Triple(Triple(52.0, 18.0, 66.0), Triple(25.0, 10.0, 62.0), Triple(26.0, 12.0, 64.0)),
        "invierno" to Triple(Triple(58.0, 26.0, 38.0), Triple(10.0, 2.0, 270.0), Triple(14.0, 8.0, 250.0)),
    )
    private fun run(f: SyntheticFace): PersonalColorResult =
        FaceImageSession(f.render(), f.w, f.h).use { PersonalColorAnalyzer.analyze(it.measure(f.location())) }

    @Test fun sensibilidadAExposicionYDominante() {
        val out = StringBuilder("perfil | variación | estación | confianza | nivel | calidad\n")
        var total = 0; var stable = 0; var bad = 0; var forcedUnderBlock = 0; val gains = listOf(0.8, 0.9, 1.0, 1.1, 1.2)
        for ((name, p) in profiles) {
            val base = run(SyntheticFace(skin = p.first, hair = p.second, iris = p.third)).season.season.value
            val variants = gains.map { "gain=$it" to SyntheticFace(skin = p.first, hair = p.second, iris = p.third, gain = it) } +
                listOf(-6.0, 6.0).flatMap { c -> listOf("castA=$c" to SyntheticFace(skin = p.first, hair = p.second, iris = p.third, castA = c), "castB=$c" to SyntheticFace(skin = p.first, hair = p.second, iris = p.third, castB = c)) }
            for ((label, f) in variants) {
                val r = run(f); total++
                val blocked = r.quality.level == QualityLevel.INSUFFICIENT
                if (r.season.season.value == base) stable++ else if (!blocked && r.season.season.value != null && ConfidenceTier.of(r.confidence) == ConfidenceTier.FULL) bad++
                if (blocked && ConfidenceTier.of(r.confidence) == ConfidenceTier.FULL) forcedUnderBlock++
                out.append("$name | $label | ${r.season.season.value ?: "indeterminada"} (base ${base ?: "—"}) | ${"%.2f".format(r.confidence)} | ${ConfidenceTier.of(r.confidence)} | ${r.quality.level}\n")
            }
        }
        out.append("\nestables=$stable/$total, cambio de estación con confianza alta y calidad no bloqueada=$bad, confianza alta con calidad bloqueante=$forcedUnderBlock\n")
        java.io.File("build/c3_sensitivity.txt").writeText(out.toString())
        assertEquals(0, forcedUnderBlock, "nunca confianza alta con calidad bloqueante")
        assertTrue(total == 36)
    }
    @Test fun elMismoInsumoDaElMismoResultado() {
        val f = SyntheticFace(); assertEquals(run(f), run(f))
    }
}
