package app.stylemate.core.model.photo

import kotlin.math.min

/** Dónde dibujar el recorte de la prenda en el lienzo estándar. Nunca estira: una sola escala para ambos ejes. */
data class Placement(val scale: Double, val dx: Int, val dy: Int, val drawWidth: Int, val drawHeight: Int)

object CanvasLayout {
    const val CANVAS = 1536
    const val MARGIN = 0.08
    /** Tope de ampliación: ampliar más de 2× vuelve borrosa la prenda. */
    const val MAX_UPSCALE = 2.0

    fun fit(box: Box, canvas: Int = CANVAS, margin: Double = MARGIN): Placement {
        val inner = canvas * (1 - 2 * margin)
        val scale = min(MAX_UPSCALE, min(inner / box.width, inner / box.height))
        val dw = (box.width * scale).toInt().coerceIn(1, canvas)
        val dh = (box.height * scale).toInt().coerceIn(1, canvas)
        return Placement(scale, (canvas - dw) / 2, (canvas - dh) / 2, dw, dh)
    }

    /** Recorte con un pequeño relleno para no cortar el borde suavizado. */
    fun padded(box: Box, w: Int, h: Int, pad: Int = 3) =
        Box((box.left - pad).coerceAtLeast(0), (box.top - pad).coerceAtLeast(0), (box.right + pad).coerceAtMost(w - 1), (box.bottom + pad).coerceAtMost(h - 1))
}
