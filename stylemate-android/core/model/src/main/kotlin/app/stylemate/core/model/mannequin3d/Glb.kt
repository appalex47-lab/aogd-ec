package app.stylemate.core.model.mannequin3d

import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Exporta una malla como GLB (glTF 2.0 binario) con un material mate liso. Es el formato que lee el visor 3D (Filament/gltfio). */
object Glb {
    fun write(m: Mesh, baseColor: Int = 0xD8D3CB, roughness: Float = 0.85f): ByteArray {
        val nv = m.vertexCount
        val posBytes = nv * 12; val nrmBytes = nv * 12; val idxBytes = m.indices.size * 4
        val bin = ByteBuffer.allocate(posBytes + nrmBytes + idxBytes).order(ByteOrder.LITTLE_ENDIAN)
        m.positions.forEach { bin.putFloat(it) }; m.normals.forEach { bin.putFloat(it) }; m.indices.forEach { bin.putInt(it) }
        val b = m.bounds()
        fun c(shift: Int) = "%.4f".format(java.util.Locale.ROOT, ((baseColor shr shift) and 0xFF) / 255f)
        val json = """{"asset":{"version":"2.0","generator":"StyleMate"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0,"name":"maniqui"}],""" +
            """"meshes":[{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":0}]}],""" +
            """"materials":[{"pbrMetallicRoughness":{"baseColorFactor":[${c(16)},${c(8)},${c(0)},1],"metallicFactor":0,"roughnessFactor":$roughness}}],""" +
            """"accessors":[{"bufferView":0,"componentType":5126,"count":$nv,"type":"VEC3","min":[${b[0]},${b[1]},${b[2]}],"max":[${b[3]},${b[4]},${b[5]}]},""" +
            """{"bufferView":1,"componentType":5126,"count":$nv,"type":"VEC3"},{"bufferView":2,"componentType":5125,"count":${m.indices.size},"type":"SCALAR"}],""" +
            """"bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":$posBytes,"target":34962},{"buffer":0,"byteOffset":$posBytes,"byteLength":$nrmBytes,"target":34962},""" +
            """{"buffer":0,"byteOffset":${posBytes + nrmBytes},"byteLength":$idxBytes,"target":34963}],"buffers":[{"byteLength":${bin.capacity()}}]}"""
        var jb = json.toByteArray(Charsets.UTF_8)
        val jpad = (4 - jb.size % 4) % 4; jb += ByteArray(jpad) { ' '.code.toByte() }
        val total = 12 + 8 + jb.size + 8 + bin.capacity()
        val out = ByteBuffer.allocate(total).order(ByteOrder.LITTLE_ENDIAN)
        out.putInt(0x46546C67).putInt(2).putInt(total)
        out.putInt(jb.size).putInt(0x4E4F534A).put(jb)
        out.putInt(bin.capacity()).putInt(0x004E4942).put(bin.array())
        return out.array()
    }
}
