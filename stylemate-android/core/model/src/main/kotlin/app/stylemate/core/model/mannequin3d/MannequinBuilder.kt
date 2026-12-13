package app.stylemate.core.model.mannequin3d

import app.stylemate.core.model.engine.BodyBuild
import app.stylemate.core.model.engine.BodyShape
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/** Cuerpo pedido: [gender] 0 = femenino, 1 = masculino; [muscle] y [weight] 0..1 (0.5 = promedio); [heightScale] estira solo el largo. */
data class MannequinSpec(
    val gender: Float = 0.5f, val muscle: Float = 0.5f, val weight: Float = 0.5f, val heightScale: Float = 1f,
    /** Ángulo de cada brazo respecto a la vertical, en grados (0 = pegado al cuerpo). */
    val armAngleDeg: Float = 19f,
    /** false = sin pose (la A-pose original de MakeHuman con los morphs aplicados); sirve para auditar qué defectos introduce el skinning. */
    val posed: Boolean = true,
) {
    companion object {
        /** Silueta × complexión de la app → ejes de MakeHuman. Atlética = más músculo; Delgada/Robusta = menos/más peso. */
        fun of(shape: BodyShape, build: BodyBuild, heightScale: Float = 1f) = MannequinSpec(
            gender = when (shape) { BodyShape.FEMININE -> 0f; BodyShape.MASCULINE -> 1f; BodyShape.NEUTRAL -> 0.5f },
            muscle = when (build) { BodyBuild.SLIM -> 0.30f; BodyBuild.REGULAR -> 0.5f; BodyBuild.ATHLETIC -> 1.0f; BodyBuild.BROAD -> 0.5f },
            weight = when (build) { BodyBuild.SLIM -> 0.04f; BodyBuild.REGULAR -> 0.5f; BodyBuild.ATHLETIC -> 0.45f; BodyBuild.BROAD -> 1.0f },
            heightScale = heightScale,
        )
    }
}

/**
 * Construye la malla en metros (+y arriba, +z al frente, pies en y = 0): morph targets de MakeHuman (CPU) → articulaciones →
 * skinning de los brazos para bajarlos de la A-pose → normales. La cabeza solo recibe la parte suave de los morphs (sin rasgos).
 */
class MannequinBuilder(private val asset: MannequinAsset) {
    private val bodyCount = asset.bodyCount
    private val boneIndex = asset.bones.withIndex().associate { it.value.name to it.index }
    // pesos por vértice del cuerpo → lista (hueso, peso)
    private val skinStart = IntArray(bodyCount + 1)
    private val skinBone: IntArray; private val skinW: FloatArray
    init {
        val counts = IntArray(bodyCount)
        for (v in asset.weightVertex) counts[v]++
        for (i in 0 until bodyCount) skinStart[i + 1] = skinStart[i] + counts[i]
        val fill = skinStart.copyOf(); skinBone = IntArray(asset.weight.size); skinW = FloatArray(asset.weight.size)
        for (k in asset.weight.indices) { val v = asset.weightVertex[k]; val p = fill[v]++; skinBone[p] = asset.weightBone[k]; skinW[p] = asset.weight[k] }
    }

    private fun axis(x: Float) = floatArrayOf(maxOf(0f, 1 - 2 * x), 1 - abs(2 * x - 1), maxOf(0f, 2 * x - 1))

    /** Posiciones tras aplicar los morph targets (decímetros, incluyen vértices auxiliares). */
    fun morph(spec: MannequinSpec): FloatArray {
        val p = asset.positions.copyOf()
        fun add(t: MorphTarget, k: Float) {
            if (k == 0f) return
            for (i in 0 until t.size) { val v = t.index[i].toInt() and 0xFFFF; p[v * 3] += k * t.delta[i * 3]; p[v * 3 + 1] += k * t.delta[i * 3 + 1]; p[v * 3 + 2] += k * t.delta[i * 3 + 2] }
        }
        val g = spec.gender.coerceIn(0f, 1f); val wm = axis(spec.muscle.coerceIn(0f, 1f)); val ww = axis(spec.weight.coerceIn(0f, 1f))
        add(asset.targets[MannequinAsset.RACE_MALE], g); add(asset.targets[MannequinAsset.RACE_FEMALE], 1 - g)
        for (m in 0..2) for (w in 0..2) {
            val k = wm[m] * ww[w]
            add(asset.targets[MannequinAsset.GRID_MALE + m * 3 + w], g * k); add(asset.targets[MannequinAsset.GRID_FEMALE + m * 3 + w], (1 - g) * k)
        }
        return p
    }

    private fun joint(p: FloatArray, ids: IntArray): FloatArray {
        val o = FloatArray(3); for (i in ids) { o[0] += p[i * 3]; o[1] += p[i * 3 + 1]; o[2] += p[i * 3 + 2] }
        return floatArrayOf(o[0] / ids.size, o[1] / ids.size, o[2] / ids.size)
    }

    private class Xf(val r: FloatArray, val t: FloatArray)   // r: 3x3 por filas
    private fun rotZ(a: Float) = floatArrayOf(cos(a), -sin(a), 0f, sin(a), cos(a), 0f, 0f, 0f, 1f)
    private fun rotX(a: Float) = floatArrayOf(1f, 0f, 0f, 0f, cos(a), -sin(a), 0f, sin(a), cos(a))
    private fun mul(a: FloatArray, b: FloatArray) = FloatArray(9) { i -> val r = i / 3; val c = i % 3; a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c] }
    private fun apply(r: FloatArray, v: FloatArray) = floatArrayOf(r[0] * v[0] + r[1] * v[1] + r[2] * v[2], r[3] * v[0] + r[4] * v[1] + r[5] * v[2], r[6] * v[0] + r[7] * v[1] + r[8] * v[2])

    /** Transformaciones por hueso (rotación alrededor de la cabeza del hueso en reposo, heredando la del padre). */
    private fun pose(p: FloatArray, spec: MannequinSpec): Array<Xf> {
        val n = asset.bones.size
        val heads = Array(n) { joint(p, asset.bones[it].head) }
        val local = Array(n) { floatArrayOf(1f, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 1f) }
        val target = Math.toRadians(spec.armAngleDeg.toDouble()).toFloat()
        for (side in listOf("L", "R")) {
            val up = boneIndex["upperarm01.$side"]; val low = boneIndex["lowerarm01.$side"]; val cl = boneIndex["clavicle.$side"]
            if (up == null || low == null) continue
            val sx = if (heads[up][0] >= 0) 1f else -1f
            val d = floatArrayOf(heads[low]!![0] - heads[up][0], heads[low][1] - heads[up][1])
            val theta0 = atan2(sx * d[0], -d[1])               // ángulo actual respecto a la vertical hacia abajo
            val psi = sx * (target - theta0)                    // giro alrededor de z que lleva el brazo al ángulo pedido
            if (cl != null) local[cl] = rotZ(psi * 0.15f)       // la clavícula acompaña un poco: el hombro baja natural
            local[up] = rotZ(psi * 0.85f)
            local[low] = rotX(0.12f)                            // antebrazo ligeramente hacia atrás: la mano queda a un lado del muslo, no delante
        }
        val xf = arrayOfNulls<Xf>(n)
        for (i in 0 until n) {                                   // los padres aparecen antes que los hijos en el recurso
            val b = asset.bones[i]; val h = heads[i]
            val pr = if (b.parent >= 0) xf[b.parent]!! else Xf(floatArrayOf(1f, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 1f), floatArrayOf(0f, 0f, 0f))
            val r = mul(pr.r, local[i])
            val ph = apply(pr.r, h); val rh = apply(r, h)
            xf[i] = Xf(r, floatArrayOf(ph[0] + pr.t[0] - rh[0], ph[1] + pr.t[1] - rh[1], ph[2] + pr.t[2] - rh[2]))
        }
        return Array(n) { xf[it]!! }
    }

    fun build(spec: MannequinSpec = MannequinSpec()): Mesh {
        val rest = morph(spec)
        val xf = if (spec.posed) pose(rest, spec) else Array(asset.bones.size) { Xf(floatArrayOf(1f, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 1f), floatArrayOf(0f, 0f, 0f)) }
        val pos = FloatArray(bodyCount * 3)
        for (v in 0 until bodyCount) {
            val x = rest[v * 3]; val y = rest[v * 3 + 1]; val z = rest[v * 3 + 2]
            var ox = 0f; var oy = 0f; var oz = 0f; var wsum = 0f
            for (k in skinStart[v] until skinStart[v + 1]) {
                val m = xf[skinBone[k]]; val w = skinW[k]; wsum += w
                ox += w * (m.r[0] * x + m.r[1] * y + m.r[2] * z + m.t[0]); oy += w * (m.r[3] * x + m.r[4] * y + m.r[5] * z + m.t[1]); oz += w * (m.r[6] * x + m.r[7] * y + m.r[8] * z + m.t[2])
            }
            val rest1 = (1f - wsum).coerceIn(0f, 1f)             // lo que no pesa en huesos de los brazos se queda en su lugar
            pos[v * 3] = ox + rest1 * x; pos[v * 3 + 1] = oy + rest1 * y; pos[v * 3 + 2] = oz + rest1 * z
        }
        var minY = Float.MAX_VALUE
        for (v in 0 until bodyCount) minY = minOf(minY, pos[v * 3 + 1])
        for (v in 0 until bodyCount) {                           // decímetros → metros, pies en el piso, estirar solo el largo
            pos[v * 3] *= 0.1f; pos[v * 3 + 2] *= 0.1f; pos[v * 3 + 1] = (pos[v * 3 + 1] - minY) * 0.1f * spec.heightScale
        }
        val nrm = BodyMesh.normals(pos, asset.triangles)
        for (i in asset.headIndex.indices) { val v = asset.headIndex[i]; for (k in 0..2) nrm[v * 3 + k] = asset.headNormals[i * 3 + k] }
        return Mesh(pos, nrm, asset.triangles)
    }
}
