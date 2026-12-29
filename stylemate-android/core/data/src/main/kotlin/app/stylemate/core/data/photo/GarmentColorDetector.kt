package app.stylemate.core.data.photo

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import app.stylemate.core.model.photo.GarmentAnalysis
import app.stylemate.core.model.photo.GarmentAnalyzer
import app.stylemate.core.model.photo.Pixels

/** Lee una imagen (reducida) y sugiere color y estampado en el teléfono. Nunca lanza: si falla, no hay sugerencia. */
object GarmentColorDetector {
    private const val SIDE = 160

    fun detect(context: Context, uri: Uri, isCutout: Boolean): GarmentAnalysis? = runCatching {
        val resolver = context.contentResolver
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return@runCatching null
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= SIDE) sample *= 2
        val opts = BitmapFactory.Options().apply { inSampleSize = sample; inPreferredConfig = Bitmap.Config.ARGB_8888 }
        val bmp = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) } ?: return@runCatching null
        try {
            val scale = SIDE.toFloat() / maxOf(bmp.width, bmp.height)
            val small = if (scale < 1f) Bitmap.createScaledBitmap(bmp, (bmp.width * scale).toInt().coerceAtLeast(1), (bmp.height * scale).toInt().coerceAtLeast(1), true) else bmp
            val argb = IntArray(small.width * small.height).also { small.getPixels(it, 0, small.width, 0, 0, small.width, small.height) }
            val result = GarmentAnalyzer.analyze(Pixels(small.width, small.height, argb), useAlpha = isCutout)
            if (small !== bmp) small.recycle()
            result
        } finally { bmp.recycle() }
    }.getOrNull()
}
