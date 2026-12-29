package app.stylemate.core.model.mannequin3d

import java.awt.image.BufferedImage
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Rasterizador de software (solo para pruebas y evidencia): dibuja la MISMA malla que consume el visor, con luces parecidas a las del
 * visor (clave + relleno + ambiente) y material mate. No es Filament: sirve para revisar forma, pose y acabado sin dispositivo.
 */
object SoftRaster {
    private val base = floatArrayOf(0.847f, 0.827f, 0.796f)     // 0xD8D3CB, igual que el GLB del visor
    private fun norm(v: FloatArray): FloatArray { val l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return floatArrayOf(v[0] / l, v[1] / l, v[2] / l) }
    private val key = norm(floatArrayOf(-0.45f, 0.55f, 0.70f)); private val fill = norm(floatArrayOf(0.60f, 0.10f, 0.55f)); private val rim = norm(floatArrayOf(0.1f, 0.4f, -0.9f))

    /** [cy] y [half] definen la ventana vertical (metros); la horizontal se deduce del alto de la imagen. */
    fun render(m: Mesh, yaw: Float = 0f, w: Int = 400, h: Int = 800, cx: Float = 0f, cy: Float = 0.87f, half: Float = 0.95f, ss: Int = 2, shadow: Boolean = true): BufferedImage {
        val W = w * ss; val H = h * ss
        val zbuf = FloatArray(W * H) { -1e9f }; val px = IntArray(W * H) { 0xFFF7F3EC.toInt() }
        val c = cos(yaw); val s = sin(yaw)
        val n = m.vertexCount
        val sx = FloatArray(n); val sy = FloatArray(n); val sz = FloatArray(n)
        val nx = FloatArray(n); val ny = FloatArray(n); val nz = FloatArray(n)
        val scale = H / (2 * half)
        for (i in 0 until n) {
            val x = m.positions[i * 3]; val y = m.positions[i * 3 + 1]; val z = m.positions[i * 3 + 2]
            val xr = x * c + z * s; val zr = -x * s + z * c
            sx[i] = W / 2f + (xr - cx) * scale; sy[i] = H / 2f - (y - cy) * scale; sz[i] = zr
            val ax = m.normals[i * 3]; val ay = m.normals[i * 3 + 1]; val az = m.normals[i * 3 + 2]
            nx[i] = ax * c + az * s; ny[i] = ay; nz[i] = -ax * s + az * c
        }
        if (shadow) {   // sombra de contacto: elipse suave bajo los pies
            val fx = W / 2f - cx * scale; val fy = H / 2f + cy * scale
            for (yy in max(0, (fy - 0.06f * scale).toInt()) until min(H, (fy + 0.06f * scale).toInt()))
                for (xx in max(0, (fx - 0.5f * scale).toInt()) until min(W, (fx + 0.5f * scale).toInt())) {
                    val dx = (xx - fx) / (0.30f * scale); val dy = (yy - fy) / (0.035f * scale)
                    val a = exp(-(dx * dx + dy * dy) * 1.2f) * 0.35f
                    val b = (0xF7 * (1 - a)).toInt(); val g = (0xF3 * (1 - a)).toInt(); val r = (0xEC * (1 - a)).toInt()
                    px[yy * W + xx] = (0xFF shl 24) or (b shl 16) or (g shl 8) or r
                }
        }
        val idx = m.indices
        var t = 0
        while (t < idx.size) {
            val a = idx[t]; val b = idx[t + 1]; val d = idx[t + 2]; t += 3
            val area = (sx[b] - sx[a]) * (sy[d] - sy[a]) - (sx[d] - sx[a]) * (sy[b] - sy[a])
            if (area >= 0) continue                                  // cara trasera (sentido antihorario en pantalla = frente)
            val x0 = max(0, min(sx[a], min(sx[b], sx[d])).toInt()); val x1 = min(W - 1, max(sx[a], max(sx[b], sx[d])).toInt() + 1)
            val y0 = max(0, min(sy[a], min(sy[b], sy[d])).toInt()); val y1 = min(H - 1, max(sy[a], max(sy[b], sy[d])).toInt() + 1)
            for (yy in y0..y1) for (xx in x0..x1) {
                val pxl = xx + 0.5f; val pyl = yy + 0.5f
                val w0 = ((sx[b] - pxl) * (sy[d] - pyl) - (sx[d] - pxl) * (sy[b] - pyl)) / area
                val w1 = ((sx[d] - pxl) * (sy[a] - pyl) - (sx[a] - pxl) * (sy[d] - pyl)) / area
                val w2 = 1 - w0 - w1
                if (w0 < 0 || w1 < 0 || w2 < 0) continue
                val z = w0 * sz[a] + w1 * sz[b] + w2 * sz[d]
                if (z <= zbuf[yy * W + xx]) continue
                zbuf[yy * W + xx] = z
                var qx = w0 * nx[a] + w1 * nx[b] + w2 * nx[d]; var qy = w0 * ny[a] + w1 * ny[b] + w2 * ny[d]; var qz = w0 * nz[a] + w1 * nz[b] + w2 * nz[d]
                val l = sqrt(qx * qx + qy * qy + qz * qz).let { if (it < 1e-6f) 1f else it }; qx /= l; qy /= l; qz /= l
                val amb = 0.34f + 0.12f * qy
                val lum = amb + 0.62f * max(0f, qx * key[0] + qy * key[1] + qz * key[2]) + 0.22f * max(0f, qx * fill[0] + qy * fill[1] + qz * fill[2]) + 0.10f * max(0f, qx * rim[0] + qy * rim[1] + qz * rim[2])
                val r = (min(1f, base[0] * lum) * 255).toInt(); val g = (min(1f, base[1] * lum) * 255).toInt(); val bl = (min(1f, base[2] * lum) * 255).toInt()
                px[yy * W + xx] = (0xFF shl 24) or (r shl 16) or (g shl 8) or bl
            }
        }
        val out = BufferedImage(w, h, BufferedImage.TYPE_INT_RGB)
        for (y in 0 until h) for (x in 0 until w) {
            var r = 0; var g = 0; var b = 0
            for (j in 0 until ss) for (i in 0 until ss) { val p = px[(y * ss + j) * W + x * ss + i]; r += (p shr 16) and 255; g += (p shr 8) and 255; b += p and 255 }
            val k = ss * ss; out.setRGB(x, y, ((r / k) shl 16) or ((g / k) shl 8) or (b / k))
        }
        return out
    }

    fun sheet(images: List<BufferedImage>, cols: Int = images.size): BufferedImage {
        val w = images.maxOf { it.width }; val h = images.maxOf { it.height }; val rows = (images.size + cols - 1) / cols
        val out = BufferedImage(w * cols, h * rows, BufferedImage.TYPE_INT_RGB)
        val g = out.createGraphics(); g.color = java.awt.Color(0xF7F3EC); g.fillRect(0, 0, out.width, out.height)
        images.forEachIndexed { i, im -> g.drawImage(im, (i % cols) * w, (i / cols) * h, null) }
        g.dispose(); return out
    }
}
