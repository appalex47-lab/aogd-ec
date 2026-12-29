package app.stylemate.core.model.mannequin3d

import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** Detección de autointersecciones de una malla (triángulo contra triángulo, Möller 1997) con rejilla espacial. Solo para pruebas. */
object TriIntersect {
    private fun sub(a: DoubleArray, b: DoubleArray) = doubleArrayOf(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    private fun cross(a: DoubleArray, b: DoubleArray) = doubleArrayOf(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    private fun dot(a: DoubleArray, b: DoubleArray) = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

    /** ¿Se cruzan los triángulos (a0,a1,a2) y (b0,b1,b2)? Los coplanares se ignoran (no son cruces de superficie). */
    fun intersects(t1: Array<DoubleArray>, t2: Array<DoubleArray>): Boolean {
        val n2 = cross(sub(t2[1], t2[0]), sub(t2[2], t2[0])); val d2 = -dot(n2, t2[0])
        val dv = DoubleArray(3) { dot(n2, t1[it]) + d2 }
        val eps = 1e-9
        for (i in 0..2) if (abs(dv[i]) < eps) dv[i] = 0.0
        if ((dv[0] > 0 && dv[1] > 0 && dv[2] > 0) || (dv[0] < 0 && dv[1] < 0 && dv[2] < 0)) return false
        val n1 = cross(sub(t1[1], t1[0]), sub(t1[2], t1[0])); val d1 = -dot(n1, t1[0])
        val du = DoubleArray(3) { dot(n1, t2[it]) + d1 }
        for (i in 0..2) if (abs(du[i]) < eps) du[i] = 0.0
        if ((du[0] > 0 && du[1] > 0 && du[2] > 0) || (du[0] < 0 && du[1] < 0 && du[2] < 0)) return false
        if (dv.all { it == 0.0 }) return false
        val dir = cross(n1, n2)
        var axis = 0; var mx = abs(dir[0]); if (abs(dir[1]) > mx) { axis = 1; mx = abs(dir[1]) }; if (abs(dir[2]) > mx) axis = 2
        if (mx < 1e-18) return false
        fun span(t: Array<DoubleArray>, d: DoubleArray): DoubleArray? {
            val pr = DoubleArray(3) { t[it][axis] }
            // vértice aislado
            val k = when { d[0] * d[1] > 0 -> 2; d[0] * d[2] > 0 -> 1; d[1] * d[2] > 0 || d[0] != 0.0 -> 0; d[1] != 0.0 -> 1; else -> 2 }
            val a = (k + 1) % 3; val b = (k + 2) % 3
            val t1v = pr[a] + (pr[k] - pr[a]) * d[a] / (d[a] - d[k]); val t2v = pr[b] + (pr[k] - pr[b]) * d[b] / (d[b] - d[k])
            if (d[a] == d[k] || d[b] == d[k]) return null
            return doubleArrayOf(min(t1v, t2v), max(t1v, t2v))
        }
        val s1 = span(t1, dv) ?: return false; val s2 = span(t2, du) ?: return false
        return s1[0] < s2[1] - 1e-9 && s2[0] < s1[1] - 1e-9
    }

    /** Cuenta los pares de triángulos no vecinos (sin vértices en común) que se cruzan. [limit] corta la búsqueda. */
    fun count(m: Mesh, limit: Int = 100000, include: (Int) -> Boolean = { true }, onHit: (Int, Int) -> Unit = { _, _ -> }): Int {
        val tri = m.indices.size / 3
        val p = m.positions
        val cell = 0.02
        val grid = HashMap<Long, MutableList<Int>>()
        fun key(x: Int, y: Int, z: Int) = (x.toLong() and 0x1FFFFF) or ((y.toLong() and 0x1FFFFF) shl 21) or ((z.toLong() and 0x1FFFFF) shl 42)
        for (t in 0 until tri) {
            if (!include(t)) continue
            val a = m.indices[t * 3]; val b = m.indices[t * 3 + 1]; val c = m.indices[t * 3 + 2]
            val lo = IntArray(3); val hi = IntArray(3)
            for (k in 0..2) {
                val v = floatArrayOf(p[a * 3 + k], p[b * 3 + k], p[c * 3 + k])
                lo[k] = floor(v.min() / cell).toInt(); hi[k] = floor(v.max() / cell).toInt()
            }
            for (x in lo[0]..hi[0]) for (y in lo[1]..hi[1]) for (z in lo[2]..hi[2]) grid.getOrPut(key(x, y, z)) { ArrayList() }.add(t)
        }
        fun tri(t: Int) = Array(3) { k -> val v = m.indices[t * 3 + k]; doubleArrayOf(p[v * 3].toDouble(), p[v * 3 + 1].toDouble(), p[v * 3 + 2].toDouble()) }
        val seen = HashSet<Long>(); var found = 0
        for (list in grid.values) for (i in list.indices) for (j in i + 1 until list.size) {
            val a = list[i]; val b = list[j]
            val id = a.toLong() * tri + b
            if (!seen.add(id)) continue
            val ia = intArrayOf(m.indices[a * 3], m.indices[a * 3 + 1], m.indices[a * 3 + 2]); val ib = intArrayOf(m.indices[b * 3], m.indices[b * 3 + 1], m.indices[b * 3 + 2])
            if (ia.any { it in ib }) continue
            if (intersects(tri(a), tri(b))) { found++; onHit(a, b); if (found >= limit) return found }
        }
        return found
    }
}
