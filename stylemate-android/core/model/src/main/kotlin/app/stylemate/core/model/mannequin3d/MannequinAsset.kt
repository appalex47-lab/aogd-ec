package app.stylemate.core.model.mannequin3d

import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Morph target disperso: [index] de vértice compacto y [delta] (x,y,z por entrada), en decímetros (unidad de MakeHuman). */
class MorphTarget(val index: ShortArray, val delta: FloatArray) {
    val size get() = index.size
}

class AssetBone(val name: String, val parent: Int, val head: IntArray, val tail: IntArray)

/**
 * Datos del maniquí base (MakeHuman, CC0 1.0): vértices en reposo, triángulos, normales ya suavizadas de la cabeza, morph targets,
 * esqueleto de brazos y pesos de skinning. Se generan con `tools/mannequin/build_asset.py`; aquí solo se leen.
 * Los primeros [bodyCount] vértices forman la malla visible; el resto son vértices auxiliares que solo sirven para ubicar articulaciones.
 */
class MannequinAsset(
    val positions: FloatArray, val bodyCount: Int, val triangles: IntArray,
    val headIndex: IntArray, val headNormals: FloatArray,
    val targets: List<MorphTarget>, val bones: List<AssetBone>,
    val weightVertex: IntArray, val weightBone: IntArray, val weight: FloatArray,
) {
    val vertexCount get() = positions.size / 3

    companion object {
        const val RESOURCE = "/mannequin3d/mannequin_v1.bin"
        // Orden de los targets en el archivo
        const val RACE_MALE = 0; const val RACE_FEMALE = 1; const val GRID_MALE = 2; const val GRID_FEMALE = 11

        fun loadFromResources(): MannequinAsset =
            (MannequinAsset::class.java.getResourceAsStream(RESOURCE) ?: error("Falta el recurso $RESOURCE")).use { parse(it) }

        fun parse(input: InputStream): MannequinAsset {
            val b = ByteBuffer.wrap(input.readBytes()).order(ByteOrder.LITTLE_ENDIAN)
            val magic = ByteArray(4).also { b.get(it) }
            require(String(magic) == "SMMQ") { "Formato de maniquí desconocido" }
            require(b.int == 1) { "Versión de maniquí no soportada" }
            val nv = b.int; val body = b.int; val nt = b.int; val ntg = b.int
            val pos = FloatArray(nv * 3).also { b.asFloatBuffer().get(it); b.position(b.position() + it.size * 4) }
            val tris = IntArray(nt * 3) { b.short.toInt() and 0xFFFF }
            val nh = b.int
            val hi = IntArray(nh) { b.short.toInt() and 0xFFFF }
            val hn = FloatArray(nh * 3).also { b.asFloatBuffer().get(it); b.position(b.position() + it.size * 4) }
            val targets = List(ntg) {
                val n = b.int
                val idx = ShortArray(n) { b.short }
                val d = FloatArray(n * 3).also { a -> b.asFloatBuffer().get(a); b.position(b.position() + a.size * 4) }
                MorphTarget(idx, d)
            }
            val nb = b.int
            val bones = List(nb) {
                val len = b.get().toInt() and 0xFF; val nm = ByteArray(len).also { a -> b.get(a) }
                val parent = b.short.toInt()
                val hn1 = b.get().toInt() and 0xFF; val h = IntArray(hn1) { b.short.toInt() and 0xFFFF }
                val tn1 = b.get().toInt() and 0xFF; val t = IntArray(tn1) { b.short.toInt() and 0xFFFF }
                AssetBone(String(nm), parent, h, t)
            }
            val nw = b.int
            val wv = IntArray(nw); val wb = IntArray(nw); val ww = FloatArray(nw)
            for (i in 0 until nw) { wv[i] = b.short.toInt() and 0xFFFF; wb[i] = b.get().toInt() and 0xFF; ww[i] = b.float }
            return MannequinAsset(pos, body, tris, hi, hn, targets, bones, wv, wb, ww)
        }
    }
}
