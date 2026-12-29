package app.stylemate.core.model.mannequin3d

import app.stylemate.core.model.engine.BodyBuild
import app.stylemate.core.model.engine.BodyShape
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class BodyMeshTest {
    private fun width(m: Mesh, y0: Float, y1: Float, maxX: Float = 9f): Float {
        var lo = Float.MAX_VALUE; var hi = -Float.MAX_VALUE
        for (i in 0 until m.vertexCount) { val y = m.positions[i * 3 + 1]; if (y in y0..y1 && abs(m.positions[i * 3]) < maxX) { val x = m.positions[i * 3]; lo = minOf(lo, x); hi = maxOf(hi, x) } }
        return hi - lo
    }

    @Test fun `la malla es valida y mide la altura pedida`() {
        val m = BodyMesh.build(BodyParams(heightM = 1.80f))
        assertTrue(m.positions.all { it.isFinite() } && m.normals.all { it.isFinite() })
        assertTrue(m.indices.all { it in 0 until m.vertexCount } && m.indices.size % 3 == 0)
        val b = m.bounds()
        assertEquals(1.80f, b[4] - b[1], 0.02f)
        assertEquals(0f, b[1], 0.02f)   // los pies tocan el piso
    }

    @Test fun `es simetrica izquierda y derecha`() {
        val b = BodyMesh.build().bounds()
        assertEquals(abs(b[0]), abs(b[3]), 0.01f)
    }

    @Test fun `la complexion cambia el ancho y no la altura`() {
        val ms = BodyBuild.entries.associateWith { BodyMesh.build(BodyParams(build = it)) }
        val hips = ms.mapValues { width(it.value, 0.85f, 1.0f) }
        assertTrue(hips.getValue(BodyBuild.SLIM) < hips.getValue(BodyBuild.REGULAR) && hips.getValue(BodyBuild.REGULAR) < hips.getValue(BodyBuild.BROAD))
        val sh = ms.mapValues { width(it.value, 1.36f, 1.42f) }
        assertTrue(sh.getValue(BodyBuild.ATHLETIC) > sh.getValue(BodyBuild.REGULAR))   // atlética: hombros más anchos
        assertTrue(width(ms.getValue(BodyBuild.ATHLETIC), 1.05f, 1.12f, 0.165f) < width(ms.getValue(BodyBuild.REGULAR), 1.05f, 1.12f, 0.165f))   // y cintura más marcada
        ms.values.forEach { assertEquals(1.75f, it.bounds()[4], 0.02f) }
    }

    @Test fun `la altura visual escala el largo y no el ancho`() {
        val a = BodyMesh.build(BodyParams(heightM = 1.60f)); val b = BodyMesh.build(BodyParams(heightM = 1.90f))
        assertTrue(b.bounds()[4] > a.bounds()[4] + 0.25f)
        assertEquals(a.bounds()[3], b.bounds()[3], 1e-3f)
    }

    @Test fun `proporciones humanas naturales`() {
        val m = BodyMesh.build(); val h = m.bounds()[4]
        val shoulders = width(m, 1.36f, 1.42f)
        assertTrue(shoulders / h in 0.22f..0.30f, "hombros/altura = ${shoulders / h}")
        val head = m.bounds()[4] - 1.52f
        assertTrue(h / head in 7f..8.5f, "cabezas = ${h / head}")
    }

    @Test fun `el GLB tiene encabezado y longitud correctos`() {
        val m = BodyMesh.build(); val g = Glb.write(m)
        val bb = ByteBuffer.wrap(g).order(ByteOrder.LITTLE_ENDIAN)
        assertEquals(0x46546C67, bb.getInt(0)); assertEquals(2, bb.getInt(4)); assertEquals(g.size, bb.getInt(8))
        assertEquals(0, g.size % 4)
        System.getenv("GLB_DIR")?.let { dir ->
            File(dir).mkdirs()
            for (bd in BodyBuild.entries) for (sp in BodyShape.entries) File(dir, "${sp.name}_${bd.name}.glb").writeBytes(Glb.write(BodyMesh.build(BodyParams(sp, bd))))
        }
    }
}
