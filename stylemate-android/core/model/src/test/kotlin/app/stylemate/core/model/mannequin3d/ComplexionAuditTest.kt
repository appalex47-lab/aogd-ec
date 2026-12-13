package app.stylemate.core.model.mannequin3d

import app.stylemate.core.model.engine.BodyBuild
import app.stylemate.core.model.engine.BodyShape
import java.io.File
import kotlin.math.abs
import kotlin.math.sqrt
import kotlin.test.Test
import kotlin.test.assertTrue

/**
 * Auditoría de complexiones (P2.1). Son 4 complexiones (Delgada, Media, Atlética, Robusta) × 3 siluetas (Neutra, Masculina, Femenina)
 * = 12 variantes. Se mide cada una y se exige que las 12 sean mallas distintas y que dentro de cada silueta las 4 complexiones se ordenen.
 */
class ComplexionAuditTest {
    private val builder = MannequinBuilder(MannequinAsset.loadFromResources())
    private fun width(m: Mesh, y0: Float, y1: Float, maxX: Float): Float {
        var lo = 9f; var hi = -9f
        for (i in 0 until m.vertexCount) { val y = m.positions[i * 3 + 1]; val x = m.positions[i * 3]; if (y in y0..y1 && abs(x) < maxX) { lo = minOf(lo, x); hi = maxOf(hi, x) } }
        return hi - lo
    }
    private fun depth(m: Mesh, y0: Float, y1: Float): Float {
        var lo = 9f; var hi = -9f
        for (i in 0 until m.vertexCount) { val y = m.positions[i * 3 + 1]; val x = abs(m.positions[i * 3]); if (y in y0..y1 && x < 0.2f) { lo = minOf(lo, m.positions[i * 3 + 2]); hi = maxOf(hi, m.positions[i * 3 + 2]) } }
        return hi - lo
    }
    private fun rms(a: Mesh, b: Mesh): Float { var s = 0.0; for (i in a.positions.indices) { val d = a.positions[i] - b.positions[i]; s += d * d }; return sqrt(s / a.vertexCount).toFloat() }

    @Test fun `las doce variantes (4 complexiones por 3 siluetas) son distintas y se ordenan`() {
        val sb = StringBuilder("silueta;complexion;altura_m;hombros_m;cintura_m;cadera_m;fondo_pecho_m\n")
        val all = LinkedHashMap<Pair<BodyShape, BodyBuild>, Mesh>()
        for (s in BodyShape.entries) for (b in BodyBuild.entries) {
            val m = builder.build(MannequinSpec.of(s, b)); all[s to b] = m; val bb = m.bounds()
            val u = builder.build(MannequinSpec.of(s, b).copy(posed = false))   // sin pose: los brazos quedan lejos y no contaminan la medida del torso
            sb.appendLine("${s.labelEs};${b.labelEs};%.3f;%.3f;%.3f;%.3f;%.3f".format(java.util.Locale.ROOT, bb[4] - bb[1], width(u, 1.30f, 1.36f, 0.30f), width(u, 1.04f, 1.12f, 0.25f), width(u, 0.90f, 0.96f, 0.25f), depth(u, 1.04f, 1.12f)))
        }
        val keys = all.keys.toList(); var minRms = 9f
        for (i in keys.indices) for (j in i + 1 until keys.size) minRms = minOf(minRms, rms(all.getValue(keys[i]), all.getValue(keys[j])))
        for (sh in BodyShape.entries) for (i in 0 until 4) for (j in i + 1 until 4) sb.appendLine("RMS ${sh.labelEs} ${BodyBuild.entries[i].labelEs}-${BodyBuild.entries[j].labelEs}: %.4f m".format(java.util.Locale.ROOT, rms(all.getValue(sh to BodyBuild.entries[i]), all.getValue(sh to BodyBuild.entries[j]))))
        sb.appendLine("menor diferencia RMS entre dos variantes cualesquiera: %.4f m".format(java.util.Locale.ROOT, minRms))
        println(sb); System.getenv("MANNEQUIN_RENDER_DIR")?.let { File(it).mkdirs(); File(it, "auditoria_complexiones.csv").writeText(sb.toString()) }
        assertTrue(all.size == 12 && minRms > 0.003f, "dos variantes son casi idénticas (RMS $minRms)")
        for (s in BodyShape.entries) {
            val w = BodyBuild.entries.associateWith { width(builder.build(MannequinSpec.of(s, it).copy(posed = false)), 1.04f, 1.12f, 0.25f) }
            assertTrue(w.getValue(BodyBuild.SLIM) < w.getValue(BodyBuild.REGULAR) && w.getValue(BodyBuild.REGULAR) < w.getValue(BodyBuild.BROAD), "cintura no ordenada en $s: $w")
        }
    }
}
