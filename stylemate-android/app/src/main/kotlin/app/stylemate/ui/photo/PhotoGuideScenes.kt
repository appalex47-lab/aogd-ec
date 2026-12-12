package app.stylemate.ui.photo

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.withTransform
import kotlin.math.cos
import kotlin.math.sin

/** Ilustraciones de la guía, dibujadas con vectores (sin archivos de imagen): cada una es una escena de 160×120. */
enum class Scene {
    FLAT_CONTRAST, FLAT_SAME, NAIL, HANGER, PLAIN_WALL, BUSY_WALL, TOP_DOWN, TILTED, FRAME_FULL, FRAME_CROPPED, SMOOTH, WRINKLED,
    SHOE_SIDE, SHOE_ANGLE, PAIR_APART, PAIR_TOUCH, LACES_NEAT, LACES_MESSY, SOFT_SHADOW, HARD_SHADOW,
    ACC_SHEET, ACC_PATTERN, BELT_COIL, BELT_TANGLED, BAG_UP, BAG_MESSY, GLOW_SOFT, GLARE,
    WINDOW_LIGHT, FLASH, ONE_ITEM, MANY_ITEMS, LENS_CLEAN, LENS_SMUDGE, STEADY, SHAKY, WHITE_ON_WHITE,
}

private val Navy = Color(0xFF263B5E)
private val Paper = Color(0xFFF7F5F0)
private val Wall = Color(0xFFF1EDE4)
private val Wood = Color(0xFFD2B48C)
private val Ink = Color(0xFF55524C)
private val Sun = Color(0xFFF2B93B)

@Composable
fun SceneImage(scene: Scene, modifier: Modifier = Modifier) {
    Canvas(modifier.fillMaxSize()) {
        val k = size.width / 160f
        withTransform({ scale(k, k, pivot = Offset.Zero) }) { clipRect(0f, 0f, 160f, 120f) { draw(scene) } }
    }
}

private fun DrawScope.shirtPath(x: Float, y: Float, w: Float, h: Float) = Path().apply {
    val p = listOf(0.34f to 0f, 0.66f to 0f, 0.98f to 0.18f, 0.86f to 0.38f, 0.76f to 0.30f, 0.76f to 1f, 0.24f to 1f, 0.24f to 0.30f, 0.14f to 0.38f, 0.02f to 0.18f)
    moveTo(x + p[0].first * w, y + p[0].second * h)
    for (i in 1 until p.size) lineTo(x + p[i].first * w, y + p[i].second * h)
    close()
}

private fun DrawScope.shirt(x: Float, y: Float, w: Float, h: Float, c: Color = Navy, wrinkles: Boolean = false, outline: Color? = null) {
    val path = shirtPath(x, y, w, h)
    drawPath(path, c)
    outline?.let { drawPath(path, it, style = Stroke(1.2f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(4f, 3f)))) }
    drawArc(Color(0x33000000), 0f, 180f, true, Offset(x + w * 0.38f, y - h * 0.05f), Size(w * 0.24f, h * 0.12f))
    if (wrinkles) {
        val l = Color(0x55FFFFFF)
        for (i in 0..4) {
            val yy = y + h * (0.25f + 0.15f * i)
            val p = Path().apply { moveTo(x + w * 0.28f, yy); lineTo(x + w * 0.42f, yy + 4f); lineTo(x + w * 0.55f, yy - 3f); lineTo(x + w * 0.72f, yy + 3f) }
            drawPath(p, l, style = Stroke(1.5f, cap = StrokeCap.Round))
        }
    }
}

private fun DrawScope.shoe(x: Float, y: Float, w: Float, h: Float, c: Color = Navy) {
    val p = listOf(0f to 0.55f, 0.10f to 0.18f, 0.32f to 0.12f, 0.46f to 0.42f, 0.82f to 0.55f, 1f to 0.75f, 1f to 0.86f, 0f to 0.86f)
    val path = Path().apply { moveTo(x + p[0].first * w, y + p[0].second * h); for (i in 1 until p.size) lineTo(x + p[i].first * w, y + p[i].second * h); close() }
    drawPath(path, c)
    drawRect(Color(0xFFEDEDED), Offset(x, y + h * 0.84f), Size(w, h * 0.16f))
}

private fun DrawScope.phone(x: Float, y: Float, w: Float, h: Float) {
    drawRoundRect(Color(0xFF2B2B2B), Offset(x, y), Size(w, h), androidx.compose.ui.geometry.CornerRadius(3f))
    drawCircle(Color(0xFF777777), 1.6f, Offset(x + w / 2, y + 3f))
}

private fun DrawScope.dashed(a: Offset, b: Offset, c: Color = Ink) = drawLine(c, a, b, 1.2f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(4f, 3f)))

private fun DrawScope.burst(c: Offset, r: Float, col: Color = Color(0xFFFFE066)) {
    for (i in 0 until 8) { val a = i * Math.PI / 4; drawLine(col, c, Offset(c.x + (r * cos(a)).toFloat(), c.y + (r * sin(a)).toFloat()), 2.5f, cap = StrokeCap.Round) }
    drawCircle(col, r * 0.3f, c)
}

private fun DrawScope.draw(s: Scene) {
    when (s) {
        Scene.FLAT_CONTRAST -> { drawRect(Paper); drawRect(Color.White, Offset(10f, 6f), Size(140f, 108f)); shirt(48f, 14f, 64f, 92f) }
        Scene.FLAT_SAME -> { drawRect(Color(0xFFE9E4DA)); shirt(48f, 14f, 64f, 92f, Color(0xFFE2DCD0), outline = Color(0xFF9A948A)) }
        Scene.WHITE_ON_WHITE -> { drawRect(Color.White); shirt(48f, 14f, 64f, 92f, Color(0xFFF4F4F2), outline = Color(0xFFCFCFCF)) }
        Scene.NAIL -> { drawRect(Wall); shirt(48f, 20f, 64f, 92f); drawCircle(Color(0xFF8A8A8A), 3f, Offset(80f, 21f)) }
        Scene.HANGER -> {
            drawRect(Wall); shirt(48f, 26f, 64f, 88f)
            val p = Path().apply { moveTo(80f, 8f); lineTo(80f, 14f); moveTo(80f, 14f); lineTo(46f, 36f); lineTo(114f, 36f); close() }
            drawPath(p, Navy, style = Stroke(3f, cap = StrokeCap.Round)); drawArc(Navy, 200f, 260f, false, Offset(76f, 2f), Size(8f, 8f), style = Stroke(2.5f))
        }
        Scene.PLAIN_WALL -> { drawRect(Wall); shirt(48f, 14f, 64f, 92f) }
        Scene.BUSY_WALL -> {
            drawRect(Wall); drawRect(Color(0xFF8B6B4A), Offset(4f, 8f), Size(34f, 28f)); drawRect(Color(0xFFBFD8C8), Offset(8f, 12f), Size(26f, 20f))
            drawRect(Color(0xFF8B6B4A), Offset(118f, 70f), Size(40f, 5f)); drawCircle(Color(0xFF5E9C5E), 8f, Offset(138f, 62f)); drawRect(Wood, Offset(0f, 96f), Size(160f, 24f))
            shirt(48f, 14f, 64f, 92f)
        }
        Scene.TOP_DOWN -> {
            drawRect(Paper); drawRect(Color.White, Offset(20f, 38f), Size(120f, 78f)); shirt(52f, 44f, 56f, 66f)
            phone(68f, 4f, 24f, 18f); dashed(Offset(80f, 22f), Offset(80f, 56f)); drawLine(Ink, Offset(60f, 26f), Offset(100f, 26f), 1.5f)
        }
        Scene.TILTED -> {
            drawRect(Paper); drawRect(Color.White, Offset(20f, 38f), Size(120f, 78f))
            rotate(14f, Offset(80f, 78f)) { shirt(56f, 48f, 48f, 62f) }
            rotate(-35f, Offset(30f, 14f)) { phone(18f, 6f, 24f, 18f) }; dashed(Offset(38f, 24f), Offset(76f, 72f))
        }
        Scene.FRAME_FULL -> { drawRect(Paper); shirt(52f, 20f, 56f, 80f); frameMarks(Color(0xFF2E7D32)) }
        Scene.FRAME_CROPPED -> {
            drawRect(Paper); clipRect(8f, 6f, 152f, 114f) { shirt(20f, 4f, 120f, 130f) }; frameMarks(Color(0xFFC62828))
        }
        Scene.SMOOTH -> { drawRect(Paper); shirt(48f, 14f, 64f, 92f) }
        Scene.WRINKLED -> { drawRect(Paper); shirt(48f, 14f, 64f, 92f, wrinkles = true) }
        Scene.SHOE_SIDE -> { drawRect(Wall); drawRect(Wood, Offset(0f, 98f), Size(160f, 22f)); shoe(34f, 36f, 92f, 64f) }
        Scene.SHOE_ANGLE -> { drawRect(Wall); drawRect(Wood, Offset(0f, 98f), Size(160f, 22f)); drawOval(Navy, Offset(58f, 30f), Size(44f, 66f)); drawOval(Color(0x66FFFFFF), Offset(66f, 38f), Size(28f, 26f)) }
        Scene.PAIR_APART -> { drawRect(Wall); drawRect(Wood, Offset(0f, 98f), Size(160f, 22f)); shoe(6f, 42f, 66f, 56f); shoe(88f, 42f, 66f, 56f) }
        Scene.PAIR_TOUCH -> { drawRect(Wall); drawRect(Wood, Offset(0f, 98f), Size(160f, 22f)); shoe(30f, 38f, 78f, 60f); shoe(54f, 46f, 78f, 56f, Color(0xFF3A5A8C)) }
        Scene.LACES_NEAT -> { drawRect(Wall); shoe(34f, 36f, 92f, 64f); for (i in 0..3) drawLine(Color.White, Offset(52f + i * 9f, 50f + i * 2f), Offset(60f + i * 9f, 53f + i * 2f), 1.8f) }
        Scene.LACES_MESSY -> {
            drawRect(Wall); shoe(34f, 36f, 92f, 64f)
            val p = Path().apply { moveTo(56f, 52f); cubicTo(40f, 30f, 20f, 70f, 36f, 90f); moveTo(70f, 56f); cubicTo(90f, 20f, 130f, 40f, 110f, 80f) }
            drawPath(p, Color(0xFFB0B0B0), style = Stroke(2f, cap = StrokeCap.Round))
        }
        Scene.SOFT_SHADOW -> { drawRect(Wall); drawRect(Color.White, Offset(0f, 98f), Size(160f, 22f)); drawOval(Color(0x22000000), Offset(26f, 90f), Size(108f, 14f)); shoe(34f, 36f, 92f, 64f) }
        Scene.HARD_SHADOW -> {
            drawRect(Wall); drawRect(Color.White, Offset(0f, 98f), Size(160f, 22f)); drawRect(Color(0x99000000), Offset(46f, 44f), Size(100f, 56f)); shoe(34f, 36f, 92f, 64f); burst(Offset(20f, 22f), 12f)
        }
        Scene.ACC_SHEET -> { drawRect(Wood); drawRect(Color.White, Offset(14f, 10f), Size(132f, 100f)); watch(80f, 60f) }
        Scene.ACC_PATTERN -> { drawRect(Color(0xFFE8E0D0)); for (i in 0..10) for (j in 0..7) if ((i + j) % 2 == 0) drawRect(Color(0xFFB5453B), Offset(i * 16f, j * 16f), Size(16f, 16f)); watch(80f, 60f) }
        Scene.BELT_COIL -> { drawRect(Paper); for (i in 0..3) drawCircle(Color(0xFF5C3D24), 36f - i * 8.5f, Offset(80f, 60f), style = Stroke(7f)); drawRect(Color(0xFFC9B037), Offset(112f, 56f), Size(14f, 9f)) }
        Scene.BELT_TANGLED -> {
            drawRect(Paper)
            val p = Path().apply { moveTo(14f, 90f); cubicTo(40f, 10f, 70f, 120f, 90f, 30f); cubicTo(110f, 100f, 130f, 20f, 148f, 70f); cubicTo(100f, 110f, 60f, 60f, 30f, 40f) }
            drawPath(p, Color(0xFF5C3D24), style = Stroke(7f, cap = StrokeCap.Round))
        }
        Scene.BAG_UP -> { drawRect(Wall); drawRect(Wood, Offset(0f, 96f), Size(160f, 24f)); bag(80f, 96f, 0f) }
        Scene.BAG_MESSY -> {
            drawRect(Wall); drawRect(Wood, Offset(0f, 96f), Size(160f, 24f)); drawRect(Color(0xFF5E9C5E), Offset(8f, 70f), Size(28f, 26f)); drawRect(Color(0xFFB5453B), Offset(120f, 74f), Size(30f, 22f))
            bag(80f, 96f, 38f)
        }
        Scene.GLOW_SOFT -> { drawRect(Paper); ring(80f, 62f); drawOval(Color(0x22000000), Offset(50f, 84f), Size(60f, 8f)) }
        Scene.GLARE -> { drawRect(Paper); ring(80f, 62f); drawRect(Color(0xCCFFFFFF), Offset(98f, 36f), Size(26f, 34f)); burst(Offset(70f, 48f), 14f, Color.White) }
        Scene.WINDOW_LIGHT -> {
            drawRect(Wall); drawRect(Color(0xFFBFE0F5), Offset(6f, 12f), Size(34f, 46f)); drawLine(Color.White, Offset(23f, 12f), Offset(23f, 58f), 2f); drawCircle(Sun, 6f, Offset(30f, 22f))
            drawRect(Color(0x14F2B93B), Offset(40f, 14f), Size(120f, 100f)); shirt(64f, 18f, 56f, 84f)
        }
        Scene.FLASH -> { drawRect(Wall); drawRect(Color(0x66000000), Offset(112f, 22f), Size(40f, 84f)); shirt(64f, 18f, 56f, 84f); burst(Offset(26f, 20f), 16f); drawCircle(Color(0x99FFFFFF), 14f, Offset(88f, 50f)) }
        Scene.ONE_ITEM -> { drawRect(Paper); shirt(50f, 14f, 60f, 92f) }
        Scene.MANY_ITEMS -> { drawRect(Paper); shirt(4f, 20f, 60f, 80f, Color(0xFFB5453B)); shirt(50f, 10f, 60f, 90f); shirt(96f, 24f, 58f, 80f, Color(0xFF5E9C5E)) }
        Scene.LENS_CLEAN -> { drawRect(Paper); shirt(48f, 14f, 64f, 92f) }
        Scene.LENS_SMUDGE -> { drawRect(Paper); shirt(48f, 14f, 64f, 92f); drawCircle(Color(0x88FFFFFF), 38f, Offset(76f, 50f)); drawCircle(Color(0x66FFFFFF), 24f, Offset(104f, 80f)) }
        Scene.STEADY -> { drawRect(Paper); shirt(48f, 14f, 64f, 92f); drawLine(Color(0xFF2E7D32), Offset(8f, 6f), Offset(24f, 6f), 2f) }
        Scene.SHAKY -> {
            drawRect(Paper); shirt(40f, 14f, 64f, 92f, Color(0x88263B5E)); shirt(56f, 18f, 64f, 92f, Color(0x88263B5E))
        }
    }
}

private fun DrawScope.frameMarks(c: Color) {
    val l = 14f
    for ((x, y, dx, dy) in listOf(listOf(8f, 6f, 1f, 1f), listOf(152f, 6f, -1f, 1f), listOf(8f, 114f, 1f, -1f), listOf(152f, 114f, -1f, -1f))) {
        drawLine(c, Offset(x, y), Offset(x + dx * l, y), 2.5f); drawLine(c, Offset(x, y), Offset(x, y + dy * l), 2.5f)
    }
}

private fun DrawScope.watch(cx: Float, cy: Float) {
    drawRect(Color(0xFF3A3A3A), Offset(cx - 7f, cy - 38f), Size(14f, 76f)); drawCircle(Color(0xFFDDDDDD), 17f, Offset(cx, cy)); drawCircle(Color(0xFF222222), 14f, Offset(cx, cy))
    drawLine(Color.White, Offset(cx, cy), Offset(cx, cy - 9f), 1.5f); drawLine(Color.White, Offset(cx, cy), Offset(cx + 6f, cy + 2f), 1.5f)
}

private fun DrawScope.ring(cx: Float, cy: Float) {
    drawCircle(Color(0xFFC9B037), 20f, Offset(cx, cy), style = Stroke(6f)); drawCircle(Color(0xFF9EC9E8), 6f, Offset(cx, cy - 22f))
}

private fun DrawScope.bag(cx: Float, base: Float, tilt: Float) {
    rotate(tilt, Offset(cx, base)) {
        drawRoundRect(Color(0xFF7A4B2A), Offset(cx - 28f, base - 52f), Size(56f, 52f), androidx.compose.ui.geometry.CornerRadius(4f))
        drawArc(Color(0xFF7A4B2A), 180f, 180f, false, Offset(cx - 18f, base - 82f), Size(36f, 60f), style = Stroke(4f))
    }
}
