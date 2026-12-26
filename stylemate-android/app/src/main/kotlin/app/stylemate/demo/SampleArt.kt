package app.stylemate.demo

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.Pattern

/**
 * Siluetas dibujadas por código para las prendas de ejemplo: así el armario de prueba se ve como uno real
 * (colores, estampados, formas) sin necesidad de fotos. No son fotografías ni pretenden serlo.
 */
object SampleArt {
    private const val SIZE = 768
    private const val PAPER = 0xFFF1EDE6.toInt()

    private enum class Shape { TEE, SHIRT, SWEATER, PANTS, SHORTS, SKIRT, DRESS, JACKET, COAT, SHOE, BOOT, SANDAL }

    private val polys: Map<Shape, List<Pair<Float, Float>>> = mapOf(
        Shape.TEE to listOf(32f to 6f, 42f to 6f, 50f to 12f, 58f to 6f, 68f to 6f, 90f to 22f, 82f to 38f, 72f to 32f, 72f to 94f, 28f to 94f, 28f to 32f, 18f to 38f, 10f to 22f),
        Shape.SHIRT to listOf(32f to 6f, 42f to 6f, 50f to 12f, 58f to 6f, 68f to 6f, 90f to 22f, 82f to 38f, 72f to 32f, 72f to 94f, 28f to 94f, 28f to 32f, 18f to 38f, 10f to 22f),
        Shape.SWEATER to listOf(32f to 10f, 42f to 10f, 50f to 15f, 58f to 10f, 68f to 10f, 90f to 30f, 96f to 74f, 84f to 76f, 74f to 44f, 72f to 98f, 28f to 98f, 26f to 44f, 16f to 76f, 4f to 74f, 10f to 30f),
        Shape.PANTS to listOf(32f to 4f, 68f to 4f, 68f to 98f, 52f to 98f, 50f to 38f, 48f to 98f, 32f to 98f),
        Shape.SHORTS to listOf(28f to 20f, 72f to 20f, 78f to 66f, 54f to 66f, 50f to 42f, 46f to 66f, 22f to 66f),
        Shape.SKIRT to listOf(32f to 14f, 68f to 14f, 88f to 88f, 12f to 88f),
        Shape.DRESS to listOf(36f to 6f, 44f to 6f, 50f to 14f, 56f to 6f, 64f to 6f, 66f to 30f, 62f to 40f, 88f to 94f, 12f to 94f, 38f to 40f, 34f to 30f),
        Shape.JACKET to listOf(30f to 8f, 42f to 8f, 50f to 22f, 58f to 8f, 70f to 8f, 94f to 28f, 90f to 80f, 78f to 82f, 74f to 50f, 72f to 96f, 28f to 96f, 26f to 50f, 22f to 82f, 10f to 80f, 6f to 28f),
        Shape.COAT to listOf(30f to 6f, 42f to 6f, 50f to 20f, 58f to 6f, 70f to 6f, 94f to 26f, 90f to 84f, 78f to 86f, 74f to 46f, 74f to 98f, 26f to 98f, 26f to 46f, 22f to 86f, 10f to 84f, 6f to 26f),
        Shape.SHOE to listOf(4f to 70f, 12f to 50f, 30f to 44f, 40f to 58f, 76f to 62f, 98f to 74f, 98f to 86f, 4f to 86f),
        Shape.BOOT to listOf(30f to 10f, 58f to 10f, 60f to 56f, 88f to 66f, 96f to 78f, 96f to 90f, 26f to 90f, 26f to 40f),
        Shape.SANDAL to listOf(8f to 72f, 60f to 62f, 92f to 68f, 94f to 82f, 10f to 86f),
    )

    private fun shapeOf(g: Garment): Shape = when (g.subcategory.value) {
        "SHORTS", "BERMUDA", "SPORT_SHORTS" -> Shape.SHORTS
        "DRESS_SHIRT", "OXFORD_SHIRT", "CASUAL_SHIRT", "LINEN_SHIRT", "DENIM_SHIRT", "BLOUSE", "DRESSY_BLOUSE" -> Shape.SHIRT
        "SWEATER_CREW", "SWEATER_TURTLE", "SWEATER_THIN", "CARDIGAN", "HOODIE", "SWEATSHIRT" -> Shape.SWEATER
        "WOOL_COAT", "TRENCH", "RAINCOAT", "PARKA", "LONG_CARDIGAN" -> Shape.COAT
        "SUIT", "TUXEDO" -> Shape.JACKET
        "ANKLE_BOOTS", "CASUAL_BOOTS", "DRESS_BOOTS", "RAIN_BOOTS", "HIKING_BOOTS" -> Shape.BOOT
        "SANDALS_CASUAL", "SANDALS_DRESS", "MULES", "ESPADRILLES" -> Shape.SANDAL
        else -> when (g.category) {
            GarmentCategory.TOP -> Shape.TEE
            GarmentCategory.BOTTOM -> if (g.subcategory.value?.startsWith("SKIRT") == true) Shape.SKIRT else Shape.PANTS
            GarmentCategory.FULL_BODY -> Shape.DRESS
            GarmentCategory.OUTERWEAR -> Shape.JACKET
            GarmentCategory.FOOTWEAR -> Shape.SHOE
        }
    }

    private fun darker(c: Int, f: Float = 0.72f) = Color.rgb((Color.red(c) * f).toInt(), (Color.green(c) * f).toInt(), (Color.blue(c) * f).toInt())

    private fun path(points: List<Pair<Float, Float>>, k: Float, off: Float): Path = Path().apply {
        points.forEachIndexed { i, (x, y) -> if (i == 0) moveTo(off + x * k, off + y * k) else lineTo(off + x * k, off + y * k) }
        close()
    }

    /** `transparent = true` → recorte con fondo transparente; si no, la "foto original" sobre papel. */
    fun garment(g: Garment, transparent: Boolean): Bitmap {
        val bmp = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        if (!transparent) c.drawColor(PAPER)
        val color = (g.primaryColor.value ?: 0xB8B8B8) or (0xFF shl 24)
        val sec = (g.secondaryColors.firstOrNull() ?: 0xFFFFFF) or (0xFF shl 24)
        val shape = shapeOf(g)
        val k = SIZE * 0.84f / 100f; val off = SIZE * 0.08f
        val p = path(polys.getValue(shape), k, off)
        val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
        c.drawPath(p, fill)
        c.save(); c.clipPath(p)
        drawPattern(c, g.pattern.value, sec, color, k, off)
        // Sombra suave en la parte baja y brillo arriba para dar volumen sin parecer una foto.
        c.drawRect(0f, SIZE * 0.55f, SIZE.toFloat(), SIZE.toFloat(), Paint().apply { this.color = Color.argb(28, 0, 0, 0) })
        c.drawRect(0f, 0f, SIZE.toFloat(), SIZE * 0.25f, Paint().apply { this.color = Color.argb(22, 255, 255, 255) })
        details(c, shape, color, k, off)
        c.restore()
        c.drawPath(p, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 4f; this.color = darker(color) })
        if (shape == Shape.SHOE || shape == Shape.BOOT || shape == Shape.SANDAL) {
            val sole = Path().apply { addRect(off + 4 * k, off + 84 * k, off + 98 * k, off + 90 * k, Path.Direction.CW) }
            c.drawPath(sole, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.rgb(236, 236, 236) })
        }
        return bmp
    }

    private fun drawPattern(c: Canvas, pattern: Pattern?, sec: Int, base: Int, k: Float, off: Float) {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = sec }
        when (pattern) {
            Pattern.STRIPES -> { var y = off; while (y < SIZE) { c.drawRect(0f, y, SIZE.toFloat(), y + 11f * k / 3f, paint); y += 22f * k / 3f } }
            Pattern.CHECK, Pattern.PLAID -> {
                var y = off; while (y < SIZE) { c.drawRect(0f, y, SIZE.toFloat(), y + 6f, paint); y += 40f }
                var x = off; while (x < SIZE) { c.drawRect(x, 0f, x + 6f, SIZE.toFloat(), paint); x += 40f }
            }
            Pattern.DOTS -> { var y = off; var row = 0; while (y < SIZE) { var x = off + if (row % 2 == 0) 0f else 20f; while (x < SIZE) { c.drawCircle(x, y, 7f, paint); x += 40f }; y += 34f; row++ } }
            Pattern.FLORAL -> { var y = off; var row = 0; while (y < SIZE) { var x = off + if (row % 2 == 0) 0f else 30f; while (x < SIZE) { for (i in 0 until 5) { val a = i * 2 * Math.PI / 5; c.drawCircle(x + (9 * Math.cos(a)).toFloat(), y + (9 * Math.sin(a)).toFloat(), 6f, paint) }; c.drawCircle(x, y, 4f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(240, 200, 80) }); x += 60f }; y += 52f; row++ } }
            Pattern.GRAPHIC -> { val cx = SIZE / 2f; val cy = off + 52f * k; c.drawCircle(cx, cy, 70f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(230, 70, 70) }); c.drawRect(cx - 90f, cy + 90f, cx + 90f, cy + 104f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }) }
            else -> {}
        }
    }

    private fun details(c: Canvas, shape: Shape, color: Int, k: Float, off: Float) {
        val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 3f; this.color = Color.argb(70, 0, 0, 0) }
        fun ln(x1: Float, y1: Float, x2: Float, y2: Float) = c.drawLine(off + x1 * k, off + y1 * k, off + x2 * k, off + y2 * k, line)
        when (shape) {
            Shape.SHIRT -> { ln(50f, 12f, 50f, 94f); ln(42f, 10f, 50f, 24f); ln(58f, 10f, 50f, 24f) }
            Shape.JACKET, Shape.COAT -> { ln(50f, 22f, 50f, if (shape == Shape.COAT) 98f else 90f); ln(42f, 8f, 50f, 30f); ln(58f, 8f, 50f, 30f) }
            Shape.PANTS -> ln(50f, 4f, 50f, 38f)
            Shape.SWEATER -> { ln(28f, 92f, 72f, 92f) }
            Shape.SHOE -> { ln(26f, 48f, 42f, 60f); ln(32f, 45f, 48f, 60f) }
            else -> {}
        }
    }

    fun accessory(a: Accessory, transparent: Boolean = false): Bitmap {
        val bmp = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp); if (!transparent) c.drawColor(PAPER)
        val col = (a.primaryColor ?: 0x999999) or (0xFF shl 24)
        val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = col }
        val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 5f; color = darker(col) }
        val s = SIZE.toFloat()
        when (a.category) {
            AccessoryCategory.WATCH -> {
                c.drawRoundRect(s * 0.42f, s * 0.08f, s * 0.58f, s * 0.92f, 20f, 20f, fill)
                c.drawCircle(s / 2, s / 2, s * 0.22f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(210, 210, 214) })
                c.drawCircle(s / 2, s / 2, s * 0.18f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(34, 34, 38) })
                val hands = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; strokeWidth = 6f }
                c.drawLine(s / 2, s / 2, s / 2, s * 0.38f, hands); c.drawLine(s / 2, s / 2, s * 0.58f, s * 0.53f, hands)
            }
            AccessoryCategory.BELT -> {
                for (i in 0 until 3) c.drawCircle(s / 2, s / 2, s * (0.34f - i * 0.07f), Paint(edge).apply { color = col; strokeWidth = 30f })
                c.drawRect(s * 0.66f, s * 0.44f, s * 0.78f, s * 0.56f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(201, 176, 55) })
            }
            AccessoryCategory.BAG -> {
                c.drawArc(s * 0.3f, s * 0.12f, s * 0.7f, s * 0.6f, 180f, 180f, false, Paint(edge).apply { strokeWidth = 14f })
                val p = Path().apply { moveTo(s * 0.18f, s * 0.38f); lineTo(s * 0.82f, s * 0.38f); lineTo(s * 0.88f, s * 0.88f); lineTo(s * 0.12f, s * 0.88f); close() }
                c.drawPath(p, fill); c.drawPath(p, edge)
            }
            AccessoryCategory.BACKPACK -> {
                c.drawRoundRect(s * 0.22f, s * 0.14f, s * 0.78f, s * 0.9f, 70f, 70f, fill); c.drawRoundRect(s * 0.22f, s * 0.14f, s * 0.78f, s * 0.9f, 70f, 70f, edge)
                c.drawRoundRect(s * 0.32f, s * 0.5f, s * 0.68f, s * 0.78f, 30f, 30f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = darker(col, 0.85f) })
            }
            AccessoryCategory.GLASSES -> {
                val r = s * 0.17f
                c.drawCircle(s * 0.3f, s / 2, r, fill); c.drawCircle(s * 0.7f, s / 2, r, fill)
                c.drawCircle(s * 0.3f, s / 2, r, edge); c.drawCircle(s * 0.7f, s / 2, r, edge)
                c.drawLine(s * 0.47f, s / 2, s * 0.53f, s / 2, Paint(edge).apply { strokeWidth = 12f })
            }
            AccessoryCategory.JEWELRY -> {
                val n = a.name.orEmpty().lowercase()
                when {
                    "pulsera" in n -> {
                        c.drawCircle(s / 2, s / 2, s * 0.3f, Paint(edge).apply { color = col; strokeWidth = 46f })
                        c.drawCircle(s / 2, s * 0.2f, s * 0.05f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(215, 215, 220) })
                    }
                    "anillo" in n -> {
                        c.drawCircle(s / 2, s * 0.58f, s * 0.26f, Paint(edge).apply { color = col; strokeWidth = 24f })
                        val gem = Path().apply { moveTo(s / 2, s * 0.14f); lineTo(s * 0.6f, s * 0.26f); lineTo(s / 2, s * 0.36f); lineTo(s * 0.4f, s * 0.26f); close() }
                        c.drawPath(gem, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(90, 170, 210) })
                    }
                    "arete" in n -> {
                        for (x in listOf(0.34f, 0.66f)) {
                            c.drawCircle(s * x, s * 0.3f, s * 0.07f, fill)
                            c.drawLine(s * x, s * 0.37f, s * x, s * 0.6f, Paint(edge).apply { color = col; strokeWidth = 8f })
                            c.drawCircle(s * x, s * 0.7f, s * 0.09f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(236, 236, 240) })
                        }
                    }
                    else -> {
                        c.drawArc(s * 0.15f, s * 0.1f, s * 0.85f, s * 0.8f, 20f, 140f, false, Paint(edge).apply { color = col; strokeWidth = 10f })
                        c.drawCircle(s / 2, s * 0.72f, s * 0.07f, fill); c.drawCircle(s / 2, s * 0.72f, s * 0.07f, edge)
                    }
                }
            }
            AccessoryCategory.SCARF -> {
                val p = Path().apply { moveTo(s * 0.12f, s * 0.3f); cubicTo(s * 0.4f, s * 0.1f, s * 0.6f, s * 0.5f, s * 0.88f, s * 0.3f); lineTo(s * 0.88f, s * 0.46f); cubicTo(s * 0.6f, s * 0.66f, s * 0.4f, s * 0.26f, s * 0.12f, s * 0.46f); close() }
                c.drawPath(p, fill); c.drawPath(p, edge)
                c.drawRect(s * 0.62f, s * 0.42f, s * 0.74f, s * 0.84f, fill); c.drawRect(s * 0.62f, s * 0.42f, s * 0.74f, s * 0.84f, edge)
            }
            AccessoryCategory.CAP -> {
                c.drawArc(s * 0.2f, s * 0.2f, s * 0.8f, s * 0.9f, 180f, 180f, true, fill); c.drawArc(s * 0.2f, s * 0.2f, s * 0.8f, s * 0.9f, 180f, 180f, true, edge)
                c.drawRoundRect(s * 0.5f, s * 0.54f, s * 0.92f, s * 0.64f, 20f, 20f, Paint(fill).apply { color = darker(col, 0.85f) })
            }
            AccessoryCategory.HAT -> {
                c.drawOval(s * 0.1f, s * 0.5f, s * 0.9f, s * 0.78f, fill); c.drawOval(s * 0.1f, s * 0.5f, s * 0.9f, s * 0.78f, edge)
                c.drawRoundRect(s * 0.3f, s * 0.2f, s * 0.7f, s * 0.62f, 60f, 60f, fill); c.drawRoundRect(s * 0.3f, s * 0.2f, s * 0.7f, s * 0.62f, 60f, 60f, edge)
                c.drawRect(s * 0.3f, s * 0.5f, s * 0.7f, s * 0.57f, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(60, 60, 60) })
            }
        }
        return bmp
    }
}
