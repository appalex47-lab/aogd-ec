package app.stylemate.core.model.mannequin3d

import java.nio.ByteBuffer
import java.nio.ByteOrder
import javax.imageio.ImageIO
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class ViewerGlbTest {
    @Test fun `el PNG de sombra es valido y es radial`() {
        val png = ViewerGlb.shadowPng(64)
        val img = ImageIO.read(png.inputStream())
        assertEquals(64, img.width)
        val centre = (img.getRGB(32, 32) ushr 24) and 0xFF; val edge = (img.getRGB(0, 0) ushr 24) and 0xFF
        assertTrue(centre > 60 && edge == 0, "alfa centro $centre borde $edge")
    }

    @Test fun `la escena GLB del visor es coherente`() {
        val m = MannequinBuilder(MannequinAsset.loadFromResources()).build(MannequinSpec())
        val g = ViewerGlb.write(m)
        val bb = ByteBuffer.wrap(g).order(ByteOrder.LITTLE_ENDIAN)
        assertEquals(0x46546C67, bb.getInt(0)); assertEquals(2, bb.getInt(4)); assertEquals(g.size, bb.getInt(8))
        val jsonLen = bb.getInt(12); assertEquals(0x4E4F534A, bb.getInt(16))
        val json = String(g, 20, jsonLen, Charsets.UTF_8)
        assertEquals(0x004E4942, bb.getInt(20 + jsonLen + 4))
        val binLen = bb.getInt(20 + jsonLen)
        assertEquals(g.size, 20 + jsonLen + 8 + binLen)
        assertTrue(json.contains("KHR_materials_unlit") && json.contains("\"alphaMode\":\"BLEND\""))
        // los bufferViews caben dentro del buffer y están alineados a 4
        Regex("\"byteOffset\":(\\d+),\"byteLength\":(\\d+)").findAll(json).forEach {
            val o = it.groupValues[1].toInt(); val l = it.groupValues[2].toInt()
            assertTrue(o % 4 == 0 && o + l <= binLen, "bufferView fuera de rango")
        }
        assertTrue(g.size < 1_700_000, "${g.size}")
    }
}
