package app.stylemate.core.model.photo

import kotlin.math.abs

/**
 * Correcciones asistidas sobre un recorte ya hecho (píxeles ARGB). Solo miran píxeles opacos.
 * Son puras para poder probarlas sin Android.
 */
object Wand {
    private const val OPAQUE = 128

    /**
     * Varita: región conectada (4 vecinos) de píxeles opacos cuyo color se parece al del punto tocado.
     * [tolerance] es la diferencia máxima por canal (0–255) contra el color del punto, no contra el vecino,
     * para que la región no se "escurra" por degradados. Devuelve `null` si el punto ya es transparente.
     */
    fun select(argb: IntArray, w: Int, h: Int, sx: Int, sy: Int, tolerance: Int): BooleanArray? {
        if (sx !in 0 until w || sy !in 0 until h) return null
        val seed = argb[sy * w + sx]
        if ((seed ushr 24) < OPAQUE) return null
        val sr = (seed shr 16) and 255; val sg = (seed shr 8) and 255; val sb = seed and 255
        val out = BooleanArray(w * h)
        val stack = IntArray(w * h); var sp = 0
        fun similar(c: Int): Boolean =
            (c ushr 24) >= OPAQUE && abs(((c shr 16) and 255) - sr) <= tolerance && abs(((c shr 8) and 255) - sg) <= tolerance && abs((c and 255) - sb) <= tolerance
        out[sy * w + sx] = true; stack[sp++] = sy * w + sx
        while (sp > 0) {
            val i = stack[--sp]; val x = i % w; val y = i / w
            if (x > 0 && !out[i - 1] && similar(argb[i - 1])) { out[i - 1] = true; stack[sp++] = i - 1 }
            if (x < w - 1 && !out[i + 1] && similar(argb[i + 1])) { out[i + 1] = true; stack[sp++] = i + 1 }
            if (y > 0 && !out[i - w] && similar(argb[i - w])) { out[i - w] = true; stack[sp++] = i - w }
            if (y < h - 1 && !out[i + w] && similar(argb[i + w])) { out[i + w] = true; stack[sp++] = i + w }
        }
        return out
    }

    /** Piezas sueltas: componentes opacos menores a [maxFraction] del más grande. Devuelve los píxeles a quitar. */
    fun islands(argb: IntArray, w: Int, h: Int, maxFraction: Double = 0.10): BooleanArray {
        val label = IntArray(w * h)
        val sizes = ArrayList<Int>()
        val stack = IntArray(w * h)
        for (start in argb.indices) {
            if (label[start] != 0 || (argb[start] ushr 24) < OPAQUE) continue
            val id = sizes.size + 1; var n = 0; var sp = 0
            label[start] = id; stack[sp++] = start
            while (sp > 0) {
                val i = stack[--sp]; n++; val x = i % w; val y = i / w
                if (x > 0 && label[i - 1] == 0 && (argb[i - 1] ushr 24) >= OPAQUE) { label[i - 1] = id; stack[sp++] = i - 1 }
                if (x < w - 1 && label[i + 1] == 0 && (argb[i + 1] ushr 24) >= OPAQUE) { label[i + 1] = id; stack[sp++] = i + 1 }
                if (y > 0 && label[i - w] == 0 && (argb[i - w] ushr 24) >= OPAQUE) { label[i - w] = id; stack[sp++] = i - w }
                if (y < h - 1 && label[i + w] == 0 && (argb[i + w] ushr 24) >= OPAQUE) { label[i + w] = id; stack[sp++] = i + w }
            }
            sizes += n
        }
        val out = BooleanArray(w * h)
        val biggest = sizes.maxOrNull() ?: return out
        val limit = biggest * maxFraction
        for (i in label.indices) { val l = label[i]; if (l != 0 && sizes[l - 1] < limit) out[i] = true }
        // También se quitan los semitransparentes pegados a una pieza quitada (su borde suave).
        for (y in 0 until h) for (x in 0 until w) {
            val i = y * w + x
            if (label[i] == 0 && (argb[i] ushr 24) in 1 until OPAQUE) {
                val near = (x > 0 && out[i - 1]) || (x < w - 1 && out[i + 1]) || (y > 0 && out[i - w]) || (y < h - 1 && out[i + w])
                if (near) out[i] = true
            }
        }
        return out
    }
}
