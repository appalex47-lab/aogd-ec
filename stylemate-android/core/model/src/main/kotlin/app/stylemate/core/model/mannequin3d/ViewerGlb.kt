package app.stylemate.core.model.mannequin3d

import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.zip.CRC32
import java.util.zip.Deflater

/**
 * Escena que consume el visor Filament: el cuerpo (material mate PBR) más un plano en el piso con una sombra de contacto
 * horneada (PNG con alfa radial, material sin luz y mezcla alfa). Todo se genera en el dispositivo; no hay archivos externos.
 */
object ViewerGlb {
    const val BODY_COLOR = 0xD8D3CB

    /** PNG RGBA 8 bits, negro con alfa radial suave (sombra de contacto). Solo java.util.zip. */
    fun shadowPng(size: Int = 128, maxAlpha: Float = 0.55f): ByteArray {
        val raw = ByteArray(size * (1 + size * 4))
        var p = 0
        for (y in 0 until size) {
            raw[p++] = 0
            for (x in 0 until size) {
                val dx = (x + 0.5f) / size * 2 - 1; val dy = (y + 0.5f) / size * 2 - 1
                val r = kotlin.math.sqrt(dx * dx + dy * dy).coerceIn(0f, 1f)
                val s = 1f - r; val a = (maxAlpha * s * s * (3 - 2 * s) * s).coerceIn(0f, 1f)   // caída suave, más densa al centro
                raw[p++] = 0; raw[p++] = 0; raw[p++] = 0; raw[p++] = (a * 255f + 0.5f).toInt().toByte()
            }
        }
        val d = Deflater(9); d.setInput(raw); d.finish()
        val z = ByteArrayOutputStream(); val buf = ByteArray(4096)
        while (!d.finished()) z.write(buf, 0, d.deflate(buf)); d.end()
        val out = ByteArrayOutputStream()
        out.write(byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A))
        fun chunk(type: String, data: ByteArray) {
            out.write(ByteBuffer.allocate(4).putInt(data.size).array())
            val td = type.toByteArray(Charsets.US_ASCII) + data
            out.write(td); val c = CRC32(); c.update(td); out.write(ByteBuffer.allocate(4).putInt(c.value.toInt()).array())
        }
        chunk("IHDR", ByteBuffer.allocate(13).putInt(size).putInt(size).put(8).put(6).put(0).put(0).put(0).array())
        chunk("IDAT", z.toByteArray()); chunk("IEND", ByteArray(0))
        return out.toByteArray()
    }

    fun write(m: Mesh, shadowPng: ByteArray = shadowPng(), shadowHalfX: Float = 0.62f, shadowHalfZ: Float = 0.42f): ByteArray {
        val nv = m.vertexCount
        val bin = ByteArrayOutputStream()
        val views = ArrayList<IntArray>()          // offset, length, target
        fun view(bytes: ByteArray, target: Int): Int {
            while (bin.size() % 4 != 0) bin.write(0)
            views += intArrayOf(bin.size(), bytes.size, target); bin.write(bytes); return views.size - 1
        }
        fun floats(a: FloatArray): ByteArray { val b = ByteBuffer.allocate(a.size * 4).order(ByteOrder.LITTLE_ENDIAN); a.forEach { b.putFloat(it) }; return b.array() }
        fun ints(a: IntArray): ByteArray { val b = ByteBuffer.allocate(a.size * 4).order(ByteOrder.LITTLE_ENDIAN); a.forEach { b.putInt(it) }; return b.array() }
        val vPos = view(floats(m.positions), 34962); val vNrm = view(floats(m.normals), 34962); val vIdx = view(ints(m.indices), 34963)
        val y = 0.002f
        val qPos = floats(floatArrayOf(-shadowHalfX, y, -shadowHalfZ, shadowHalfX, y, -shadowHalfZ, shadowHalfX, y, shadowHalfZ, -shadowHalfX, y, shadowHalfZ))
        val vQPos = view(qPos, 34962)
        val vQUv = view(floats(floatArrayOf(0f, 0f, 1f, 0f, 1f, 1f, 0f, 1f)), 34962)
        val vQIdx = view(ints(intArrayOf(0, 2, 1, 0, 3, 2)), 34963)   // normal hacia +Y
        val vImg = view(shadowPng, 0)
        val b = m.bounds()
        fun vw(i: Int) = """{"buffer":0,"byteOffset":${views[i][0]},"byteLength":${views[i][1]}${if (views[i][2] != 0) ""","target":${views[i][2]}""" else ""}}"""
        fun c(shift: Int) = "%.4f".format(java.util.Locale.ROOT, ((BODY_COLOR shr shift) and 0xFF) / 255f)
        val json = """{"asset":{"version":"2.0","generator":"StyleMate"},"extensionsUsed":["KHR_materials_unlit"],"scene":0,"scenes":[{"nodes":[0,1]}],""" +
            """"nodes":[{"mesh":0,"name":"maniqui"},{"mesh":1,"name":"sombra"}],""" +
            """"meshes":[{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":0}]},""" +
            """{"primitives":[{"attributes":{"POSITION":3,"TEXCOORD_0":4},"indices":5,"material":1}]}],""" +
            """"materials":[{"pbrMetallicRoughness":{"baseColorFactor":[${c(16)},${c(8)},${c(0)},1],"metallicFactor":0,"roughnessFactor":0.85}},""" +
            """{"pbrMetallicRoughness":{"baseColorTexture":{"index":0},"baseColorFactor":[1,1,1,1],"metallicFactor":0,"roughnessFactor":1},"alphaMode":"BLEND","doubleSided":true,"extensions":{"KHR_materials_unlit":{}}}],""" +
            """"textures":[{"source":0,"sampler":0}],"samplers":[{"magFilter":9729,"minFilter":9729,"wrapS":33071,"wrapT":33071}],"images":[{"bufferView":$vImg,"mimeType":"image/png"}],""" +
            """"accessors":[{"bufferView":$vPos,"componentType":5126,"count":$nv,"type":"VEC3","min":[${b[0]},${b[1]},${b[2]}],"max":[${b[3]},${b[4]},${b[5]}]},""" +
            """{"bufferView":$vNrm,"componentType":5126,"count":$nv,"type":"VEC3"},{"bufferView":$vIdx,"componentType":5125,"count":${m.indices.size},"type":"SCALAR"},""" +
            """{"bufferView":$vQPos,"componentType":5126,"count":4,"type":"VEC3","min":[-$shadowHalfX,$y,-$shadowHalfZ],"max":[$shadowHalfX,$y,$shadowHalfZ]},""" +
            """{"bufferView":$vQUv,"componentType":5126,"count":4,"type":"VEC2"},{"bufferView":$vQIdx,"componentType":5125,"count":6,"type":"SCALAR"}],""" +
            """"bufferViews":[${views.indices.joinToString(",") { vw(it) }}],"buffers":[{"byteLength":${bin.size()}}]}"""
        var jb = json.toByteArray(Charsets.UTF_8)
        jb += ByteArray((4 - jb.size % 4) % 4) { ' '.code.toByte() }
        while (bin.size() % 4 != 0) bin.write(0)
        val binBytes = bin.toByteArray()
        val total = 12 + 8 + jb.size + 8 + binBytes.size
        val out = ByteBuffer.allocate(total).order(ByteOrder.LITTLE_ENDIAN)
        out.putInt(0x46546C67).putInt(2).putInt(total)
        out.putInt(jb.size).putInt(0x4E4F534A).put(jb)
        out.putInt(binBytes.size).putInt(0x004E4942).put(binBytes)
        return out.array()
    }
}
