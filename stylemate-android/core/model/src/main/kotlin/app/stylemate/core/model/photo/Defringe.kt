package app.stylemate.core.model.photo

import app.stylemate.core.model.ColorLab

/**
 * Limpia restos claros pegados al borde de un recorte oscuro o medio (esquinas de percha, pared, halos) al dibujar la
 * prenda. No toca la foto guardada: solo la imagen que se dibuja. Prudente:
 * - solo actúa si la prenda no es clara (mediana de luminosidad < 70);
 * - solo quita píxeles claros y grises conectados con la zona transparente, nunca los que están dentro de la prenda;
 * - si fuera a quitar más del 8 % de la prenda, no hace nada (podría ser una parte blanca real).
 */
object Defringe {
    private const val MAX_REMOVED = 0.08

    /** [argb] se modifica en el lugar; devuelve cuántos píxeles quitó (0 si no actuó). */
    fun apply(argb: IntArray, w: Int, h: Int): Int {
        require(argb.size == w * h)
        val opaque = BooleanArray(argb.size) { (argb[it] ushr 24) >= 128 }
        val opaqueCount = opaque.count { it }
        if (opaqueCount < 200) return 0

        val ls = ArrayList<Double>()
        var n = 0
        for (i in argb.indices) if (opaque[i] && (n++ % 7 == 0)) ls += ColorLab.rgbToLab(argb[i] and 0xFFFFFF).l
        ls.sort()
        if (ls[ls.size / 2] >= 70.0) return 0

        fun light(i: Int): Boolean { val c = ColorLab.rgbToLab(argb[i] and 0xFFFFFF); return c.l > 80.0 && c.chroma < 14.0 }
        val remove = BooleanArray(argb.size)
        val stack = IntArray(argb.size); var sp = 0
        fun touchesOutside(i: Int): Boolean {
            val x = i % w; val y = i / w
            if (x == 0 || y == 0 || x == w - 1 || y == h - 1) return true
            return !opaque[i - 1] || !opaque[i + 1] || !opaque[i - w] || !opaque[i + w]
        }
        for (i in argb.indices) if (opaque[i] && touchesOutside(i) && light(i)) { remove[i] = true; stack[sp++] = i }
        var removed = sp
        while (sp > 0) {
            val i = stack[--sp]; val x = i % w; val y = i / w
            for (j in intArrayOf(if (x > 0) i - 1 else -1, if (x < w - 1) i + 1 else -1, if (y > 0) i - w else -1, if (y < h - 1) i + w else -1)) {
                if (j < 0 || remove[j] || !opaque[j] || !light(j)) continue
                remove[j] = true; stack[sp++] = j; removed++
            }
        }
        if (removed == 0 || removed > opaqueCount * MAX_REMOVED) return 0
        for (i in argb.indices) if (remove[i]) argb[i] = 0
        return removed
    }
}
