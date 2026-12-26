package app.stylemate.core.model.personalcolor

import app.stylemate.core.model.photo.Pixels
import kotlin.random.Random

/** Rostro sintético reproducible (óvalos con color Lab conocido). No es una fotografía de nadie. */
internal class SyntheticFace(
    val w: Int = 520, val h: Int = 650,
    val skin: Triple<Double, Double, Double> = Triple(72.0, 24.0, 66.0),   // L, C, h
    val hair: Triple<Double, Double, Double> = Triple(30.0, 12.0, 62.0),
    val iris: Triple<Double, Double, Double> = Triple(35.0, 14.0, 64.0),
    val background: Triple<Double, Double, Double> = Triple(62.0, 0.0, 0.0),
    val noise: Double = 1.5, val seed: Int = 7,
    val castA: Double = 0.0, val castB: Double = 0.0,          // desplaza el fondo neutro (iluminación con dominante)
    val shadowDelta: Double = 0.0,                             // oscurece la mitad derecha de la piel
    val gain: Double = 1.0,                                    // exposición
) {
    val box = FaceBox(0.24 * w, 0.14 * h, 0.76 * w, 0.86 * h)
    val leftEye = PointD(0.39 * w, 0.42 * h); val rightEye = PointD(0.61 * w, 0.42 * h)
    fun location(withEyes: Boolean = true) = if (withEyes) FaceLocation(box, leftEye, rightEye, LocatorSource.MANUAL) else FaceLocation(box, source = LocatorSource.GUIDED_FRAME)

    private fun rgb(l: Double, c: Double, hue: Double, dl: Double = 0.0, da: Double = 0.0, db: Double = 0.0): Int {
        // LCh → Lab → ajuste → LCh → sRGB
        val a = c * Math.cos(Math.toRadians(hue)) + da; val b = c * Math.sin(Math.toRadians(hue)) + db
        val cc = Math.hypot(a, b); var hh = Math.toDegrees(Math.atan2(b, a)); if (hh < 0) hh += 360.0
        return PaletteBuilder.lchToRgb((l + dl).coerceIn(0.0, 100.0), cc, hh)
    }
    private fun e(x: Double, y: Double, cx: Double, cy: Double, rx: Double, ry: Double) = ((x - cx) / rx).let { it * it } + ((y - cy) / ry).let { it * it } <= 1.0

    fun render(): Pixels {
        val rnd = Random(seed)
        val out = IntArray(w * h)
        val bg = rgb(background.first, background.second, background.third, 0.0, castA, castB)
        for (y in 0 until h) for (x in 0 until w) {
            val xx = x + 0.5; val yy = y + 0.5
            var c = bg
            if (e(xx, yy, 0.5 * w, 0.46 * h, 0.32 * w, 0.46 * h) && yy < 0.45 * h) c = rgb(hair.first, hair.second, hair.third)
            if (e(xx, yy, 0.5 * w, 0.5 * h, 0.26 * w, 0.36 * h)) {
                c = rgb(skin.first, skin.second, skin.third, if (xx > 0.5 * w) -shadowDelta else 0.0)
                val di = Math.hypot(xx - leftEye.x, yy - leftEye.y); val dj = Math.hypot(xx - rightEye.x, yy - rightEye.y)
                for (d in listOf(di, dj)) {
                    if (d <= 0.055 * w) c = rgb(90.0, 2.0, 80.0)         // esclerótica
                    if (d <= 0.035 * w) c = rgb(iris.first, iris.second, iris.third)
                    if (d <= 0.006 * w) c = rgb(5.0, 0.0, 0.0)           // pupila
                }
            }
            val r = (((c shr 16) and 255) * gain + rnd.nextDouble(-1.0, 1.0) * noise * 1.7).toInt().coerceIn(0, 255)
            val g = (((c shr 8) and 255) * gain + rnd.nextDouble(-1.0, 1.0) * noise * 1.7).toInt().coerceIn(0, 255)
            val b = ((c and 255) * gain + rnd.nextDouble(-1.0, 1.0) * noise * 1.7).toInt().coerceIn(0, 255)
            out[y * w + x] = (0xFF shl 24) or (r shl 16) or (g shl 8) or b
        }
        return Pixels(w, h, out)
    }
}
