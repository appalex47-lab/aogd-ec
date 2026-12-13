package app.stylemate.core.model.mannequin3d

import java.io.File
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertTrue

/**
 * Auditoría de cruces de superficie (P2.1). Cuenta TODOS los pares de triángulos no vecinos que se cruzan, sin excluir nada, y los
 * clasifica por región. Compara tres mallas: sin pose (A-pose original con morphs), con la pose pedida y con la pose a 40°.
 * Un cruce "entre cuerpo y brazo" (un triángulo del brazo/mano contra uno del torso/muslo) es el que produciría un defecto visible.
 */
class IntersectionAuditTest {
    private val builder = MannequinBuilder(MannequinAsset.loadFromResources())
    private fun region(m: Mesh, t: Int): String {
        var x = 0f; var y = 0f
        for (k in 0..2) { x += m.positions[m.indices[t * 3 + k] * 3]; y += m.positions[m.indices[t * 3 + k] * 3 + 1] }; x = abs(x / 3); y /= 3
        return when {
            y < 0.08f -> "pies: puntas de los dedos"
            y < 0.15f -> "pies: empeine"
            y < 0.9f && x > 0.2f -> "manos y dedos"
            y in 0.9f..1.2f && x in 0.12f..0.30f -> "ingle y cara interna del muslo"
            y in 1.2f..1.5f && x > 0.12f -> "axila y hombro"
            y < 0.9f && x <= 0.2f -> "piernas"
            y >= 1.5f -> "cuello y cabeza"
            else -> "torso"
        }
    }
    private fun audit(label: String, m: Mesh, out: StringBuilder): Int {
        val h = java.util.TreeMap<String, Int>()
        var cross = 0
        val n = TriIntersect.count(m, limit = 200000, onHit = { a, b ->
            val r = region(m, a); h[r] = (h[r] ?: 0) + 1
            // cruce arm/hand contra cuerpo: un triángulo lejos del eje (x>0.25) y el otro cerca (x<0.2)
            fun cx(t: Int): Float { var x = 0f; for (k in 0..2) x += abs(m.positions[m.indices[t * 3 + k] * 3]); return x / 3 }
            if ((cx(a) > 0.25f && cx(b) < 0.2f) || (cx(b) > 0.25f && cx(a) < 0.2f)) cross++
        })
        out.appendLine("$label: total=$n, brazo-contra-cuerpo=$cross"); h.forEach { (k, v) -> out.appendLine("    $k: $v") }
        return n
    }

    @Test fun `auditoria de cruces por region`() {
        val sb = StringBuilder()
        // malla base del recurso (sin morphs ni pose): los cruces que ya traía el modelo CC0 (cabeza y pecho ya modificados por el script)
        run {
            val asset = MannequinAsset.loadFromResources(); val p = asset.positions.copyOf()
            var minY = Float.MAX_VALUE; for (v in 0 until asset.bodyCount) minY = minOf(minY, p[v * 3 + 1])
            for (v in 0 until asset.vertexCount) { p[v * 3] *= 0.1f; p[v * 3 + 2] *= 0.1f; p[v * 3 + 1] = (p[v * 3 + 1] - minY) * 0.1f }
            audit("malla base del recurso (sin morphs ni pose)", Mesh(p, FloatArray(p.size), asset.triangles), sb)
        }
        val a = audit("sin pose", builder.build(MannequinSpec(posed = false)), sb)
        val b = audit("pose 19 grados (la de la app)", builder.build(MannequinSpec()), sb)
        val c = audit("pose 40 grados", builder.build(MannequinSpec(armAngleDeg = 40f)), sb)
        // detalle: dónde caen los cruces de cuello/cabeza y de torso (sin pose)
        run {
            val m = builder.build(MannequinSpec(posed = false)); val hh = java.util.TreeMap<String, Int>()
            TriIntersect.count(m, limit = 200000, onHit = { t, u ->
                val r = region(m, t); if (r == "cuello y cabeza" || r == "torso") {
                    var x = 0f; var y = 0f; var z = 0f; for (k in 0..2) { x += m.positions[m.indices[t * 3 + k] * 3]; y += m.positions[m.indices[t * 3 + k] * 3 + 1]; z += m.positions[m.indices[t * 3 + k] * 3 + 2] }
                    val key = "$r y=${Math.floor(y / 3 * 20.0) / 20} z${if (z > 0) "+" else "-"} x=${if (abs(x) < 0.05f) "c" else "l"} ; vs " + region(m, u)
                    hh[key] = (hh[key] ?: 0) + 1
                }
            })
            sb.appendLine("detalle sin pose:"); hh.forEach { (k, v) -> sb.appendLine("    $k: $v") }
        }
        // detalle de los cruces nuevos de la pose en axila y hombro, y de mano
        run {
            val m = builder.build(MannequinSpec()); val m0 = builder.build(MannequinSpec(posed = false)); val hh = java.util.TreeMap<String, Int>()
            TriIntersect.count(m, limit = 200000, onHit = { t, u ->
                val r = region(m, t)
                if (r == "axila y hombro" || r == "torso") {
                    fun c(mm: Mesh, q: Int, k: Int) = (0..2).sumOf { mm.positions[mm.indices[q * 3 + it] * 3 + k].toDouble() } / 3
                    val key = "$r y=${Math.floor(c(m, t, 1) * 50.0) / 50} |x|=${Math.floor(abs(c(m, t, 0)) * 50.0) / 50} contra |x|=${Math.floor(abs(c(m, u, 0)) * 50.0) / 50}"
                    hh[key] = (hh[key] ?: 0) + 1
                }
            })
            sb.appendLine("detalle con pose (axila/torso):"); hh.forEach { (k, v) -> sb.appendLine("    $k: $v") }
        }
        println("AUDITORIA\n$sb")
        System.getenv("MANNEQUIN_RENDER_DIR")?.let { File(it).mkdirs(); File(it, "auditoria_cruces.txt").writeText(sb.toString()) }
        assertTrue(a >= 0 && b >= 0 && c >= 0)
    }
}
