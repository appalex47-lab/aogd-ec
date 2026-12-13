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
    private const val MAX_REMOVED = 0.12
    /** Distancia (en píxeles) al borde transparente desde la que se considera "pegado": cubre un contorno oscuro fino entre el resto claro y el fondo. */
    private const val EDGE_BAND = 3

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

        // Bordes semitransparentes y claros (halo del recorte): se descartan, aunque no toquen el vacío.
        var soft = 0
        for (i in argb.indices) {
            val a = argb[i] ushr 24
            if (a in 1..254) {
                val c = ColorLab.rgbToLab(argb[i] and 0xFFFFFF)
                if (c.l > 72.0 && c.chroma < 20.0) { argb[i] = 0; opaque[i] = false; soft++ }
            }
        }
        fun light(i: Int): Boolean { val c = ColorLab.rgbToLab(argb[i] and 0xFFFFFF); return c.l > 78.0 && c.chroma < 16.0 }
        val remove = BooleanArray(argb.size)
        val stack = IntArray(argb.size); var sp = 0
        fun touchesOutside(i: Int): Boolean {
            val x = i % w; val y = i / w
            if (x == 0 || y == 0 || x == w - 1 || y == h - 1) return true
            return !opaque[i - 1] || !opaque[i + 1] || !opaque[i - w] || !opaque[i + w]
        }
        // Franja pegada al exterior: píxeles a ≤ EDGE_BAND del vacío (se ensancha el vacío paso a paso).
        var outside = BooleanArray(argb.size) { !opaque[it] }
        repeat(EDGE_BAND) {
            val next = outside.copyOf()
            for (i in argb.indices) if (!outside[i]) {
                val x = i % w; val y = i / w
                if ((x > 0 && outside[i - 1]) || (x < w - 1 && outside[i + 1]) || (y > 0 && outside[i - w]) || (y < h - 1 && outside[i + w])) next[i] = true
            }
            outside = next
        }
        for (i in argb.indices) if (opaque[i] && (touchesOutside(i) || outside[i]) && light(i)) { remove[i] = true; stack[sp++] = i }
        var removed = sp
        while (sp > 0) {
            val i = stack[--sp]; val x = i % w; val y = i / w
            for (j in intArrayOf(if (x > 0) i - 1 else -1, if (x < w - 1) i + 1 else -1, if (y > 0) i - w else -1, if (y < h - 1) i + w else -1)) {
                if (j < 0 || remove[j] || !opaque[j] || !light(j)) continue
                remove[j] = true; stack[sp++] = j; removed++
            }
        }
        if (removed > opaqueCount * MAX_REMOVED) removed = 0 else for (i in argb.indices) if (remove[i]) { argb[i] = 0; opaque[i] = false }
        return removed + soft + cornerPatches(argb, opaque, w, h, opaqueCount)
    }

    /**
     * Quita manchas claras pequeñas en las esquinas de la prenda (típico de los hombros de una chamarra recortada sobre pared
     * blanca) aunque un contorno oscuro las separe del vacío. Solo en prendas oscuras, solo si caben en una esquina y son chicas.
     */
    private fun cornerPatches(argb: IntArray, opaque: BooleanArray, w: Int, h: Int, opaqueCount: Int): Int {
        var minX = w; var maxX = -1; var minY = h; var maxY = -1
        for (i in argb.indices) if (opaque[i]) { val x = i % w; val y = i / w; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y }
        if (maxX < minX) return 0
        val bw = maxX - minX + 1; val bh = maxY - minY + 1
        val cornerW = (bw * 0.25).toInt(); val cornerH = (bh * 0.20).toInt()
        fun inCorner(i: Int): Boolean {
            val x = i % w; val y = i / w
            val nearSide = x < minX + cornerW || x > maxX - cornerW
            val nearEnd = y < minY + cornerH || y > maxY - cornerH
            return nearSide && nearEnd
        }
        fun light(i: Int): Boolean { val c = ColorLab.rgbToLab(argb[i] and 0xFFFFFF); return c.l > 78.0 && c.chroma < 20.0 }
        val seen = BooleanArray(argb.size)
        val toClear = ArrayList<Int>()
        var total = 0
        val stack = IntArray(argb.size)
        for (start in argb.indices) {
            if (!opaque[start] || seen[start] || !light(start)) continue
            var sp = 0; stack[sp++] = start; seen[start] = true
            val comp = ArrayList<Int>(); var allInCorner = true
            while (sp > 0) {
                val i = stack[--sp]; comp += i
                if (!inCorner(i)) allInCorner = false
                val x = i % w; val y = i / w
                for (j in intArrayOf(if (x > 0) i - 1 else -1, if (x < w - 1) i + 1 else -1, if (y > 0) i - w else -1, if (y < h - 1) i + w else -1)) {
                    if (j < 0 || seen[j] || !opaque[j] || !light(j)) continue
                    seen[j] = true; stack[sp++] = j
                }
            }
            if (allInCorner && comp.size >= 12 && comp.size <= opaqueCount * 0.05) { toClear += comp; total += comp.size }
        }
        if (total > opaqueCount * MAX_REMOVED) return 0
        toClear.forEach { argb[it] = 0 }
        return total
    }
}
