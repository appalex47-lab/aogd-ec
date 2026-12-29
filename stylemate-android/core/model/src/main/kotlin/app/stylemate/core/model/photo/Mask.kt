package app.stylemate.core.model.photo

import kotlin.math.max
import kotlin.math.min

/** Imagen RGB lineal por filas: `argb[y * width + x]`. Pura (sin Android) para poder probarla en la JVM. */
class Pixels(val width: Int, val height: Int, val argb: IntArray) {
    init { require(argb.size == width * height) { "Tamaño de píxeles inconsistente" } }
    operator fun get(x: Int, y: Int) = argb[y * width + x]
}

/** Máscara de opacidad 0..255 (255 = prenda). */
class Mask(val width: Int, val height: Int, val alpha: ByteArray) {
    init { require(alpha.size == width * height) { "Tamaño de máscara inconsistente" } }
    fun a(x: Int, y: Int) = alpha[y * width + x].toInt() and 0xFF
    fun isOn(x: Int, y: Int, threshold: Int = 128) = a(x, y) >= threshold
    fun count(threshold: Int = 128): Int { var n = 0; for (b in alpha) if ((b.toInt() and 0xFF) >= threshold) n++; return n }
    fun fraction(threshold: Int = 128) = count(threshold).toDouble() / (width * height)

    companion object {
        fun empty(w: Int, h: Int) = Mask(w, h, ByteArray(w * h))
        fun fromBooleans(w: Int, h: Int, on: BooleanArray) = Mask(w, h, ByteArray(w * h) { if (on[it]) 255.toByte() else 0 })
        /** Desde confianza de primer plano [0,1] (p. ej. ML Kit). */
        fun fromConfidence(w: Int, h: Int, conf: FloatArray) =
            Mask(w, h, ByteArray(w * h) { (conf[it].coerceIn(0f, 1f) * 255f + 0.5f).toInt().toByte() })
    }
}

data class Box(val left: Int, val top: Int, val right: Int, val bottom: Int) {
    val width get() = right - left + 1
    val height get() = bottom - top + 1
}

/** Componente conexa de la máscara binaria. */
data class Component(val area: Int, val box: Box, val touchesBorder: Boolean)

/**
 * Operaciones de máscara cuidadosas con el detalle (Módulo fotográfico §5.3): nada de suavizado global; el alfa
 * solo se suaviza en el borde y los huecos grandes (encaje, calados) se respetan.
 */
object MaskOps {
    fun binarize(m: Mask, threshold: Int = 128) = BooleanArray(m.width * m.height) { (m.alpha[it].toInt() and 0xFF) >= threshold }

    /** Etiqueta componentes de 4 vecinos. Devuelve etiquetas (0 = fondo) y la lista de componentes (índice = etiqueta − 1). */
    fun components(on: BooleanArray, w: Int, h: Int): Pair<IntArray, List<Component>> {
        val label = IntArray(w * h)
        val list = ArrayList<Component>()
        val stack = IntArray(w * h)
        for (start in on.indices) {
            if (!on[start] || label[start] != 0) continue
            val id = list.size + 1
            var sp = 0; stack[sp++] = start; label[start] = id
            var area = 0; var l = w; var t = h; var r = 0; var b = 0; var border = false
            while (sp > 0) {
                val p = stack[--sp]; val x = p % w; val y = p / w
                area++; l = min(l, x); r = max(r, x); t = min(t, y); b = max(b, y)
                if (x == 0 || y == 0 || x == w - 1 || y == h - 1) border = true
                if (x > 0 && on[p - 1] && label[p - 1] == 0) { label[p - 1] = id; stack[sp++] = p - 1 }
                if (x < w - 1 && on[p + 1] && label[p + 1] == 0) { label[p + 1] = id; stack[sp++] = p + 1 }
                if (y > 0 && on[p - w] && label[p - w] == 0) { label[p - w] = id; stack[sp++] = p - w }
                if (y < h - 1 && on[p + w] && label[p + w] == 0) { label[p + w] = id; stack[sp++] = p + w }
            }
            list += Component(area, Box(l, t, r, b), border)
        }
        return label to list
    }

    /**
     * Quita componentes diminutos (ruido) pero conserva los pequeños que podrían ser parte de la prenda (cordones,
     * botones sueltos): el umbral es relativo al componente principal y bajo.
     */
    fun removeSpecks(on: BooleanArray, w: Int, h: Int, minFractionOfLargest: Double = 0.002): BooleanArray {
        val (label, comps) = components(on, w, h)
        if (comps.isEmpty()) return on
        val largest = comps.maxOf { it.area }
        val keep = comps.map { it.area >= largest * minFractionOfLargest && it.area >= 4 }
        return BooleanArray(on.size) { label[it] != 0 && keep[label[it] - 1] }
    }

    /**
     * Quita fragmentos pequeños pegados al borde de la foto (una esquina de pared, un mueble) que no son la prenda:
     * componentes que tocan el borde de la imagen y son menores que `maxFraction` del componente principal.
     */
    fun dropBorderFragments(on: BooleanArray, w: Int, h: Int, maxFraction: Double = 0.10): BooleanArray {
        // Se separa con una apertura para romper puentes delgados (p. ej. la punta del gancho tocando la pared).
        val r = max(2, (min(w, h) * 0.012).toInt())
        val core = dilate(erode(on, w, h, r), w, h, r)
        val (label, comps) = components(core, w, h)
        if (comps.size < 2) return on
        val largest = comps.maxOf { it.area }
        val dropIdx = comps.indices.filter { comps[it].touchesBorder && comps[it].area < largest * maxFraction }
        if (dropIdx.isEmpty()) return on
        val drop = BooleanArray(on.size) { label[it] != 0 && (label[it] - 1) in dropIdx }
        val keepZone = dilate(BooleanArray(on.size) { label[it] != 0 && (label[it] - 1) !in dropIdx }, w, h, r + 1)
        val dropZone = dilate(drop, w, h, r + 1)
        return BooleanArray(on.size) { on[it] && !(dropZone[it] && !keepZone[it]) }
    }

    /**
     * Rellena agujeros pequeños dentro de la prenda (artefactos). Un hueco que toca el borde de la imagen o es
     * grande (> `maxHoleFraction` de la prenda) se respeta: puede ser encaje, calado o el espacio de un gancho.
     */
    fun fillSmallHoles(on: BooleanArray, w: Int, h: Int, maxHoleFraction: Double = 0.002): BooleanArray {
        val inv = BooleanArray(on.size) { !on[it] }
        val (label, comps) = components(inv, w, h)
        val subject = on.count { it }.coerceAtLeast(1)
        val out = on.copyOf()
        comps.forEachIndexed { i, c ->
            if (!c.touchesBorder && c.area <= subject * maxHoleFraction) for (p in on.indices) if (label[p] == i + 1) out[p] = true
        }
        return out
    }

    /** Cierre morfológico con radio pequeño (une grietas de 1–2 px sin fusionar detalles lejanos). */
    fun close(on: BooleanArray, w: Int, h: Int, radius: Int = 1): BooleanArray = erode(dilate(on, w, h, radius), w, h, radius)

    fun dilate(on: BooleanArray, w: Int, h: Int, r: Int): BooleanArray = morph(on, w, h, r, true)
    fun erode(on: BooleanArray, w: Int, h: Int, r: Int): BooleanArray = morph(on, w, h, r, false)

    private fun morph(on: BooleanArray, w: Int, h: Int, r: Int, dilate: Boolean): BooleanArray {
        // Separable (cuadrado): primero filas, luego columnas.
        val tmp = BooleanArray(on.size); val out = BooleanArray(on.size)
        for (y in 0 until h) for (x in 0 until w) {
            var v = !dilate
            for (k in -r..r) {
                val xx = x + k
                val s = if (xx in 0 until w) on[y * w + xx] else !dilate // fuera de imagen: neutro
                if (dilate && s) { v = true; break }
                if (!dilate && !s) { v = false; break }
            }
            tmp[y * w + x] = v
        }
        for (y in 0 until h) for (x in 0 until w) {
            var v = !dilate
            for (k in -r..r) {
                val yy = y + k
                val s = if (yy in 0 until h) tmp[yy * w + x] else !dilate
                if (dilate && s) { v = true; break }
                if (!dilate && !s) { v = false; break }
            }
            out[y * w + x] = v
        }
        return out
    }

    /**
     * Alfa final: interior opaco (255), exterior transparente y una transición de ~2 px solo en el borde. No toca
     * el interior, así que no se pierde textura. Si la máscara original trae confianza suave, se respeta en el borde.
     */
    fun edgeAlpha(on: BooleanArray, w: Int, h: Int, soft: Mask? = null): Mask {
        val inner = erode(on, w, h, 1)
        val outer = dilate(on, w, h, 1)
        val a = ByteArray(on.size)
        for (i in on.indices) {
            a[i] = when {
                inner[i] -> 255.toByte()
                !outer[i] -> 0
                else -> {
                    val s = soft?.alpha?.get(i)?.toInt()?.and(0xFF)
                    (if (s != null) s.coerceIn(60, 220) else if (on[i]) 190 else 70).toByte()
                }
            }
        }
        return Mask(w, h, a)
    }

    fun boundingBox(on: BooleanArray, w: Int, h: Int): Box? {
        var l = w; var t = h; var r = -1; var b = -1
        for (y in 0 until h) for (x in 0 until w) if (on[y * w + x]) { l = min(l, x); r = max(r, x); t = min(t, y); b = max(b, y) }
        return if (r < 0) null else Box(l, t, r, b)
    }

    /** Escala una máscara con interpolación bilineal (para llevar la máscara de trabajo a la resolución completa). */
    fun resize(m: Mask, nw: Int, nh: Int): Mask {
        if (m.width == nw && m.height == nh) return m
        val out = ByteArray(nw * nh)
        val sx = m.width.toDouble() / nw; val sy = m.height.toDouble() / nh
        for (y in 0 until nh) {
            val fy = ((y + 0.5) * sy - 0.5).coerceIn(0.0, (m.height - 1).toDouble()); val y0 = fy.toInt(); val y1 = min(y0 + 1, m.height - 1); val wy = fy - y0
            for (x in 0 until nw) {
                val fx = ((x + 0.5) * sx - 0.5).coerceIn(0.0, (m.width - 1).toDouble()); val x0 = fx.toInt(); val x1 = min(x0 + 1, m.width - 1); val wx = fx - x0
                val v = (m.a(x0, y0) * (1 - wx) + m.a(x1, y0) * wx) * (1 - wy) + (m.a(x0, y1) * (1 - wx) + m.a(x1, y1) * wx) * wy
                out[y * nw + x] = (v + 0.5).toInt().toByte()
            }
        }
        return Mask(nw, nh, out)
    }
}
