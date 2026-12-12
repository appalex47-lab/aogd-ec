package app.stylemate.core.model.photo

object Compositor {
    /**
     * Aplica el alfa a la imagen sin tocar el color de la prenda: los píxeles opacos conservan exactamente su RGB;
     * los de borde (semitransparentes) toman el color de los vecinos opacos para no arrastrar un halo del fondo.
     */
    fun applyAlpha(src: Pixels, alpha: Mask): IntArray {
        require(src.width == alpha.width && src.height == alpha.height) { "Tamaños distintos" }
        val w = src.width; val h = src.height
        val out = IntArray(w * h)
        for (y in 0 until h) for (x in 0 until w) {
            val i = y * w + x
            val a = alpha.alpha[i].toInt() and 0xFF
            when {
                a == 0 -> out[i] = 0
                a == 255 -> out[i] = src.argb[i] or (0xFF shl 24)
                else -> out[i] = (a shl 24) or (interiorColor(src, alpha, x, y) ?: (src.argb[i] and 0xFFFFFF))
            }
        }
        return out
    }

    private fun interiorColor(src: Pixels, alpha: Mask, x: Int, y: Int): Int? {
        for (r in 1..3) {
            var sr = 0; var sg = 0; var sb = 0; var n = 0
            for (dy in -r..r) for (dx in -r..r) {
                val xx = x + dx; val yy = y + dy
                if (xx < 0 || yy < 0 || xx >= src.width || yy >= src.height) continue
                if (alpha.a(xx, yy) == 255) { val c = src[xx, yy]; sr += (c shr 16) and 255; sg += (c shr 8) and 255; sb += c and 255; n++ }
            }
            if (n > 0) return ((sr / n) shl 16) or ((sg / n) shl 8) or (sb / n)
        }
        return null
    }
}
