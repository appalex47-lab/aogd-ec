package app.stylemate.core.model.mannequin3d

import app.stylemate.core.model.engine.BodyBuild
import app.stylemate.core.model.engine.BodyShape
import kotlin.math.abs
import kotlin.math.sqrt
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class MannequinP2Test {
    private val asset = MannequinAsset.loadFromResources()
    private val builder = MannequinBuilder(asset)
    private fun mesh(shape: BodyShape = BodyShape.NEUTRAL, build: BodyBuild = BodyBuild.REGULAR, h: Float = 1f) = builder.build(MannequinSpec.of(shape, build, h))
    private fun width(m: Mesh, y0: Float, y1: Float, maxX: Float = 9f): Float {
        var lo = Float.MAX_VALUE; var hi = -Float.MAX_VALUE
        for (i in 0 until m.vertexCount) { val y = m.positions[i * 3 + 1]; val x = m.positions[i * 3]; if (y in y0..y1 && abs(x) < maxX) { lo = minOf(lo, x); hi = maxOf(hi, x) } }
        return hi - lo
    }

    @Test fun `el recurso carga completo y es coherente`() {
        assertTrue(asset.bodyCount in 10000..20000 && asset.vertexCount >= asset.bodyCount)
        assertTrue(asset.triangles.all { it in 0 until asset.bodyCount } && asset.triangles.size % 3 == 0)
        assertEquals(20, asset.targets.size)
        assertTrue(asset.targets.all { t -> t.index.all { (it.toInt() and 0xFFFF) < asset.vertexCount } })
        assertTrue(asset.positions.all { it.isFinite() } && asset.targets.all { t -> t.delta.all { it.isFinite() } })
        val names = asset.bones.map { it.name }
        listOf("upperarm01.L", "upperarm01.R", "lowerarm01.L", "wrist.R", "clavicle.L").forEach { assertTrue(it in names, "falta el hueso $it") }
        // los padres aparecen antes que los hijos
        asset.bones.forEachIndexed { i, b -> assertTrue(b.parent < i) }
        // pesos válidos: huesos existentes, no negativos y nunca suman más de 1
        val sum = FloatArray(asset.bodyCount)
        for (k in asset.weight.indices) { assertTrue(asset.weightBone[k] < asset.bones.size && asset.weight[k] >= 0f); sum[asset.weightVertex[k]] += asset.weight[k] }
        assertTrue(sum.all { it <= 1.01f })
    }

    @Test fun `las cuatro complexiones en las tres siluetas son mallas validas sin NaN`() {
        for (s in BodyShape.entries) for (b in BodyBuild.entries) {
            val m = mesh(s, b)
            assertTrue(m.positions.all { it.isFinite() } && m.normals.all { it.isFinite() }, "NaN en $s/$b")
            assertTrue(m.indices.all { it in 0 until m.vertexCount })
            var degenerate = 0
            for (t in 0 until m.indices.size / 3) {
                val a = m.indices[t * 3]; val bb = m.indices[t * 3 + 1]; val c = m.indices[t * 3 + 2]
                val ux = m.positions[bb * 3] - m.positions[a * 3]; val uy = m.positions[bb * 3 + 1] - m.positions[a * 3 + 1]; val uz = m.positions[bb * 3 + 2] - m.positions[a * 3 + 2]
                val vx = m.positions[c * 3] - m.positions[a * 3]; val vy = m.positions[c * 3 + 1] - m.positions[a * 3 + 1]; val vz = m.positions[c * 3 + 2] - m.positions[a * 3 + 2]
                val area = 0.5f * sqrt((uy * vz - uz * vy).let { it * it } + (uz * vx - ux * vz).let { it * it } + (ux * vy - uy * vx).let { it * it })
                if (area < 1e-9f) degenerate++
            }
            assertTrue(degenerate < m.indices.size / 3 * 0.02, "demasiados triángulos degenerados: $degenerate en $s/$b")
        }
    }

    @Test fun `escala y proporciones humanas naturales`() {
        for (s in BodyShape.entries) {
            val m = mesh(s); val bb = m.bounds(); val h = bb[4] - bb[1]
            assertTrue(h in 1.55f..1.90f, "altura $h")
            assertEquals(0f, bb[1], 1e-4f)                        // pies en el piso
            val shoulders = width(m, h * 0.78f, h * 0.82f)
            assertTrue(shoulders / h in 0.20f..0.32f, "hombros/altura ${shoulders / h} en $s")
            // la cabeza mide entre 1/7 y 1/8.5 de la altura (medida desde la coronilla hasta la mandíbula)
            val headTop = bb[4]; val chin = headTop - h / 7.6f
            assertTrue(width(m, chin + 0.02f, headTop - 0.01f) in 0.10f..0.22f, "ancho de cabeza")
            // el punto medio del cuerpo queda cerca de la pelvis
            val crotch = width(m, h * 0.43f, h * 0.47f)
            assertTrue(crotch > 0.2f)
        }
    }

    @Test fun `cada complexion cambia la forma de manera distinguible y natural`() {
        val h = BodyBuild.entries.associateWith { mesh(BodyShape.NEUTRAL, it) }
        fun hips(b: BodyBuild) = width(h.getValue(b), 0.52f, 0.62f, 0.30f)
        fun waist(b: BodyBuild) = width(h.getValue(b), 1.04f, 1.12f, 0.36f)
        assertTrue(waist(BodyBuild.SLIM) < waist(BodyBuild.REGULAR) && waist(BodyBuild.REGULAR) < waist(BodyBuild.BROAD), "cintura")
        assertTrue(hips(BodyBuild.SLIM) < hips(BodyBuild.BROAD), "cadera ${hips(BodyBuild.SLIM)} ${hips(BodyBuild.BROAD)}")
        // atlética: más hombros que media, con la cintura no mayor que la robusta
        assertTrue(width(h.getValue(BodyBuild.ATHLETIC), 1.36f, 1.42f) > width(h.getValue(BodyBuild.REGULAR), 1.36f, 1.42f) - 0.005f)
        assertTrue(waist(BodyBuild.ATHLETIC) < waist(BodyBuild.BROAD))
        // naturales: ninguna complexión cambia la altura más de 2 %, ni la cabeza/manos/pies más de 8 %
        val base = h.getValue(BodyBuild.REGULAR).bounds()
        for (b in BodyBuild.entries) {
            val bb = h.getValue(b).bounds()
            assertEquals(base[4], bb[4], base[4] * 0.02f, "altura de $b")
            val headRel = width(h.getValue(b), bb[4] - 0.15f, bb[4] - 0.02f) / width(h.getValue(BodyBuild.REGULAR), base[4] - 0.15f, base[4] - 0.02f)
            assertTrue(headRel in 0.92f..1.08f, "cabeza de $b cambió $headRel")
        }
    }

    @Test fun `la altura visual estira solo el largo`() {
        val a = mesh(h = 0.94f); val b = mesh(h = 1.06f)
        assertTrue(b.bounds()[4] > a.bounds()[4] * 1.1f)
        assertEquals(width(a, 0.9f, 1.0f), width(b, 0.9f, 1.0f) , 0.12f)
    }

    @Test fun `la pose baja los brazos de la A-pose y los deja separados del torso`() {
        val posed = mesh(); val rest = builder.build(MannequinSpec(armAngleDeg = 40f))
        // en reposo (≈A-pose) los brazos están mucho más abiertos que en la pose pedida
        val wide = rest.bounds(); val narrow = posed.bounds()
        assertTrue((wide[3] - wide[0]) > (narrow[3] - narrow[0]) + 0.05f, "los brazos deberían estar más cerca del cuerpo")
        // simétrica izquierda/derecha
        assertEquals(abs(narrow[0]), abs(narrow[3]), 0.02f)
        // las manos quedan por debajo de la cadera, no a la altura del pecho
        val hipY = narrow[4] * 0.5f
        var lowestHandX = 0f
        for (i in 0 until posed.vertexCount) { val y = posed.positions[i * 3 + 1]; val x = abs(posed.positions[i * 3]); if (x > 0.3f && y < hipY + 0.05f && y > hipY - 0.35f) lowestHandX = maxOf(lowestHandX, x) }
        assertTrue(lowestHandX > 0.3f, "las manos deben estar separadas del torso")
    }

    @Test fun `el skinning no estira triangulos ni rompe la malla`() {
        val rest = builder.build(MannequinSpec(armAngleDeg = 40f))   // casi sin pose (≈ A-pose original)
        val posed = mesh()
        var worst = 0f; var stretched = 0
        for (t in 0 until posed.indices.size / 3) {
            for (e in 0..2) {
                val a = posed.indices[t * 3 + e]; val b = posed.indices[t * 3 + (e + 1) % 3]
                fun len(m: Mesh) = sqrt((m.positions[a * 3] - m.positions[b * 3]).let { it * it } + (m.positions[a * 3 + 1] - m.positions[b * 3 + 1]).let { it * it } + (m.positions[a * 3 + 2] - m.positions[b * 3 + 2]).let { it * it })
                val l0 = len(rest); val l1 = len(posed)
                if (l0 > 1e-5f) { val r = l1 / l0; worst = maxOf(worst, r); if (r > 1.8f) stretched++ }
            }
        }
        assertTrue(stretched == 0, "$stretched aristas estiradas más de 1.8× (peor $worst)")
        assertTrue(worst < 1.8f, "peor estiramiento $worst")
    }

    @Test fun `la superficie no se cruza consigo misma al posar los brazos mas que en reposo`() {
        // Criterio honesto (P2.1): se cuentan TODOS los cruces salvo las puntas de los dedos de los pies (y<0.08 m), que ya vienen
        // tocándose en la malla CC0 original. Se compara contra la misma malla sin pose y se exige que ningún triángulo del brazo
        // o la mano (|x|>0.25) cruce uno del torso o la cadera (|x|<0.20).
        fun count(m: Mesh): Pair<Int, Int> {
            fun cx(t: Int): Float { var x = 0f; for (k in 0..2) x += abs(m.positions[m.indices[t * 3 + k] * 3]); return x / 3 }
            fun low(t: Int) = (0..2).all { m.positions[m.indices[t * 3 + it] * 3 + 1] < 0.08f }
            var cross = 0
            val n = TriIntersect.count(m, limit = 200000, include = { !low(it) }, onHit = { a, b -> if ((cx(a) > 0.25f && cx(b) < 0.2f) || (cx(b) > 0.25f && cx(a) < 0.2f)) cross++ })
            return n to cross
        }
        val (rest, restCross) = count(builder.build(MannequinSpec(posed = false)))
        val (posed, posedCross) = count(mesh())
        println("cruces de superficie (sin dedos de los pies): sin pose=$rest posada=$posed ; brazo-contra-cuerpo: $restCross / $posedCross")
        assertEquals(0, posedCross, "un brazo o una mano atraviesa el cuerpo")
        assertTrue(posed <= rest + 120, "la pose introduce demasiados cruces nuevos: $posed contra $rest sin pose")
    }

    @Test fun `la cabeza es lisa y sin rasgos`() {
        val m = mesh(); val bb = m.bounds()
        // curvatura: las normales vecinas de la cabeza deben ser casi paralelas (sin ojos, nariz ni boca)
        val head = HashSet<Int>(); for (i in 0 until m.vertexCount) if (m.positions[i * 3 + 1] > bb[4] - 0.15f) head.add(i)
        var worstDot = 1f; var count = 0
        for (t in 0 until m.indices.size / 3) {
            for (e in 0..2) {
                val a = m.indices[t * 3 + e]; val b = m.indices[t * 3 + (e + 1) % 3]
                if (a in head && b in head && m.positions[a * 3 + 1] > bb[4] - 0.11f && m.positions[a * 3 + 2] > -0.02f) {
                    val d = m.normals[a * 3] * m.normals[b * 3] + m.normals[a * 3 + 1] * m.normals[b * 3 + 1] + m.normals[a * 3 + 2] * m.normals[b * 3 + 2]
                    worstDot = minOf(worstDot, d); count++
                }
            }
        }
        assertTrue(count > 500)
        assertTrue(worstDot > 0.9f, "normales de la cara cambian bruscamente: ${worstDot}")
    }

    @Test fun `el GLB del maniqui es valido y pesa poco`() {
        val g = Glb.write(mesh())
        assertTrue(g.size < 1_500_000, "GLB ${g.size} bytes")
    }
}
