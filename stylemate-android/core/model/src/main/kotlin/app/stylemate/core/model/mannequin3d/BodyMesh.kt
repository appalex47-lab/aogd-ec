package app.stylemate.core.model.mannequin3d

import app.stylemate.core.model.engine.BodyBuild
import app.stylemate.core.model.engine.BodyShape
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/** Malla triangulada simple: posiciones y normales (x,y,z por vértice, metros, +y arriba, +z hacia el frente) e índices. */
class Mesh(val positions: FloatArray, val normals: FloatArray, val indices: IntArray) {
    val vertexCount get() = positions.size / 3
    fun bounds(): FloatArray {
        val b = floatArrayOf(Float.MAX_VALUE, Float.MAX_VALUE, Float.MAX_VALUE, -Float.MAX_VALUE, -Float.MAX_VALUE, -Float.MAX_VALUE)
        for (i in 0 until vertexCount) for (k in 0..2) { val v = positions[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v }
        return b
    }
}

/** Medidas de la figura: [heightM] es la altura visual total en metros; el ancho depende de silueta y complexión, no de la altura. */
data class BodyParams(val shape: BodyShape = BodyShape.NEUTRAL, val build: BodyBuild = BodyBuild.REGULAR, val heightM: Float = 1.75f)

/**
 * Maniquí 3D paramétrico, sin rostro ni cabello: cuerpo hecho con secciones elípticas (torso, cuello, cabeza, piernas, brazos) y
 * elipsoides (manos, pies). Es una forma limpia de exhibición, NO un escaneo realista. Se genera por código: sin recursos externos.
 */
object BodyMesh {
    private const val SEG = 28
    private class Key(val y: Float, val rx: Float, val rz: Float, val cz: Float = 0f)

    /** Interpola las llaves con Catmull-Rom (suave) y devuelve [rings] anillos. */
    private fun sample(keys: List<Key>, rings: Int): List<Key> {
        fun cr(p0: Float, p1: Float, p2: Float, p3: Float, t: Float) =
            0.5f * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)
        val out = ArrayList<Key>()
        for (r in 0 until rings) {
            val f = r.toFloat() / (rings - 1) * (keys.size - 1)
            val i = f.toInt().coerceAtMost(keys.size - 2); val t = f - i
            val k0 = keys[(i - 1).coerceAtLeast(0)]; val k1 = keys[i]; val k2 = keys[i + 1]; val k3 = keys[(i + 2).coerceAtMost(keys.size - 1)]
            out += Key(cr(k0.y, k1.y, k2.y, k3.y, t), cr(k0.rx, k1.rx, k2.rx, k3.rx, t).coerceAtLeast(0.004f), cr(k0.rz, k1.rz, k2.rz, k3.rz, t).coerceAtLeast(0.004f), cr(k0.cz, k1.cz, k2.cz, k3.cz, t))
        }
        return out
    }

    private class Builder {
        val pos = ArrayList<Float>(); val idx = ArrayList<Int>()
        fun add(x: Float, y: Float, z: Float): Int { pos += x; pos += y; pos += z; return pos.size / 3 - 1 }
        /** Tubo de anillos elípticos con tapas (polos) arriba y abajo. [tx] mueve en x; [rotZ]/[pivot] gira todo alrededor de z. */
        fun loft(keys: List<Key>, cx: Float, rings: Int = 22, rotZ: Float = 0f, pivotX: Float = 0f, pivotY: Float = 0f) {
            val rs = sample(keys, rings)
            val c = cos(rotZ); val s = sin(rotZ)
            fun put(x: Float, y: Float, z: Float): Int {
                val dx = x - pivotX; val dy = y - pivotY
                return add(pivotX + dx * c - dy * s, pivotY + dx * s + dy * c, z)
            }
            val base = pos.size / 3
            val top = put(cx, rs.first().y, rs.first().cz)
            for (r in rs) for (a in 0 until SEG) { val t = (2 * PI * a / SEG).toFloat(); put(cx + r.rx * cos(t), r.y, r.cz + r.rz * sin(t)) }
            val bot = put(cx, rs.last().y, rs.last().cz)
            for (a in 0 until SEG) { val a2 = (a + 1) % SEG; idx += top; idx += base + 1 + a2; idx += base + 1 + a }
            for (r in 0 until rings - 1) for (a in 0 until SEG) {
                val a2 = (a + 1) % SEG
                val p = base + 1 + r * SEG; val q = base + 1 + (r + 1) * SEG
                idx += p + a; idx += p + a2; idx += q + a
                idx += p + a2; idx += q + a2; idx += q + a
            }
            val last = base + 1 + (rings - 1) * SEG
            for (a in 0 until SEG) { val a2 = (a + 1) % SEG; idx += bot; idx += last + a; idx += last + a2 }
        }
        fun ellipsoid(cx: Float, cy: Float, cz: Float, rx: Float, ry: Float, rz: Float, rotZ: Float = 0f, pivotX: Float = 0f, pivotY: Float = 0f) {
            val n = 14
            val keys = (0..n).map { i -> val t = (PI * i / n).toFloat(); Key(cy + ry * cos(t), rx * sin(t), rz * sin(t), cz) }
            loft(keys, cx, rings = n + 1, rotZ = rotZ, pivotX = pivotX, pivotY = pivotY)
        }
    }

    fun build(p: BodyParams = BodyParams()): Mesh {
        val k = p.build.widthFactor
        val sh = when (p.shape) { BodyShape.MASCULINE -> 1.12f; BodyShape.FEMININE -> 0.92f; else -> 1f } * (if (p.build == BodyBuild.ATHLETIC) 1.06f else 1f)
        val wa = when (p.shape) { BodyShape.MASCULINE -> 1.0f; BodyShape.FEMININE -> 0.92f; else -> 1f } * (if (p.build == BodyBuild.ATHLETIC) 0.90f else 1f)
        val hp = when (p.shape) { BodyShape.MASCULINE -> 0.95f; BodyShape.FEMININE -> 1.08f; else -> 1f }
        val ch = if (p.build == BodyBuild.ATHLETIC) 1.08f else 1f           // pecho más profundo
        val b = Builder()
        // Torso: cuello-hombros-pecho-cintura-cadera-entrepierna. Anchos × complexión; la altura no depende de ella.
        b.loft(listOf(
            Key(1.46f, 0.070f, 0.062f), Key(1.42f, 0.150f * sh * k, 0.085f * k), Key(1.38f, 0.190f * sh * k, 0.100f * k * ch),
            Key(1.30f, 0.170f * sh * k, 0.110f * k * ch), Key(1.18f, 0.145f * wa * k, 0.095f * k), Key(1.08f, 0.140f * wa * k, 0.090f * k),
            Key(0.98f, 0.165f * hp * k, 0.100f * k), Key(0.88f, 0.172f * hp * k, 0.106f * k), Key(0.80f, 0.135f * hp * k, 0.092f * k),
        ), 0f, rings = 30)
        // Cuello y cabeza lisa (óvalo sin rasgos, sin cabello).
        b.loft(listOf(Key(1.40f, 0.058f, 0.060f), Key(1.50f, 0.050f, 0.054f), Key(1.58f, 0.052f, 0.056f)), 0f, rings = 8)
        b.ellipsoid(0f, 1.635f, 0.004f, 0.078f, 0.115f, 0.098f)
        // Piernas (ambas) y pies.
        for (side in listOf(-1f, 1f)) {
            val lx = side * 0.088f * (0.9f + 0.1f * k)
            b.loft(listOf(
                Key(0.88f, 0.092f * hp * k, 0.100f * k), Key(0.70f, 0.086f * k, 0.094f * k), Key(0.55f, 0.070f * k, 0.076f * k),
                Key(0.46f, 0.058f * k, 0.068f * k), Key(0.32f, 0.058f * k, 0.066f * k, cz = -0.008f), Key(0.16f, 0.040f * k, 0.046f * k), Key(0.07f, 0.034f * k, 0.040f * k),
            ), lx, rings = 28)
            b.ellipsoid(lx + side * 0.006f, 0.040f, 0.050f, 0.042f, 0.042f, 0.125f, rotZ = 0f)
            // Brazos: cuelgan con ~7° hacia afuera; las manos son elipsoides alargados.
            val sx = side * 0.185f * sh * k
            b.ellipsoid(sx, 1.375f, 0f, 0.064f * k, 0.070f, 0.062f * k)   // hombro redondeado: une brazo y torso
            val ang = side * 0.12f
            b.loft(listOf(
                Key(1.385f, 0.058f * k, 0.058f * k), Key(1.30f, 0.046f * k, 0.048f * k), Key(1.13f, 0.041f * k, 0.043f * k),
                Key(1.00f, 0.037f * k, 0.040f * k), Key(0.84f, 0.031f * k, 0.033f * k), Key(0.80f, 0.028f * k, 0.030f * k),
            ), sx, rings = 24, rotZ = ang, pivotX = sx, pivotY = 1.39f)
            val dy = (0.73f - 1.39f)
            val c = cos(ang); val s = sin(ang)
            b.ellipsoid(sx + (0f * c - dy * s), 1.39f + (0f * s + dy * c), 0.004f, 0.032f * k, 0.082f, 0.020f, rotZ = ang, pivotX = sx + (0f * c - dy * s), pivotY = 1.39f + (0f * s + dy * c))
        }
        // Escala vertical a la altura pedida (solo largo).
        val ys = p.heightM / 1.75f
        val pos = FloatArray(b.pos.size) { i -> if (i % 3 == 1) b.pos[i] * ys else b.pos[i] }
        val idx = b.idx.toIntArray()
        return Mesh(pos, normals(pos, idx), idx)
    }

    /** Normales suaves: promedio de las normales de las caras que tocan cada vértice. */
    fun normals(pos: FloatArray, idx: IntArray): FloatArray {
        val n = FloatArray(pos.size)
        var t = 0
        while (t < idx.size) {
            val a = idx[t] * 3; val b = idx[t + 1] * 3; val c = idx[t + 2] * 3
            val ux = pos[b] - pos[a]; val uy = pos[b + 1] - pos[a + 1]; val uz = pos[b + 2] - pos[a + 2]
            val vx = pos[c] - pos[a]; val vy = pos[c + 1] - pos[a + 1]; val vz = pos[c + 2] - pos[a + 2]
            val nx = uy * vz - uz * vy; val ny = uz * vx - ux * vz; val nz = ux * vy - uy * vx
            for (o in intArrayOf(a, b, c)) { n[o] += nx; n[o + 1] += ny; n[o + 2] += nz }
            t += 3
        }
        for (i in 0 until n.size / 3) {
            val l = sqrt(n[i * 3] * n[i * 3] + n[i * 3 + 1] * n[i * 3 + 1] + n[i * 3 + 2] * n[i * 3 + 2]).let { if (it < 1e-9f) 1f else it }
            n[i * 3] /= l; n[i * 3 + 1] /= l; n[i * 3 + 2] /= l
        }
        return n
    }
}
