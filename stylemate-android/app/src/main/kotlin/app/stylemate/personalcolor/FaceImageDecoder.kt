package app.stylemate.personalcolor

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import app.stylemate.core.model.personalcolor.FaceImageSession
import app.stylemate.core.model.photo.Pixels

/**
 * C3.2 — Entrada de imagen del rostro **solo en memoria**. La galería se lee por flujo (`openInputStream`, sin copiar a ningún archivo; el
 * URI no se conserva) y se decodifica con submuestreo a ≤ [MAX_SIDE] px. El `Bitmap` se recicla en cuanto sus píxeles pasan a la sesión.
 * No registra nada y no escribe en disco (cachés, `filesDir`, `PhotoStore`, galería).
 */
object FaceImageDecoder {
    const val MAX_SIDE = 1024

    fun fromUri(resolver: ContentResolver, uri: Uri, maxSide: Int = MAX_SIDE): FaceImageSession? = try {
        val (w0, h0) = resolver.openInputStream(uri)?.use { s ->
            val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeStream(s, null, o); o.outWidth to o.outHeight
        } ?: (0 to 0)
        if (w0 <= 0 || h0 <= 0) null else {
            val orientation = resolver.openInputStream(uri)?.use { ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL) } ?: ExifInterface.ORIENTATION_NORMAL
            var sample = 1
            while (maxOf(w0, h0) / (sample * 2) >= maxSide) sample *= 2
            val opts = BitmapFactory.Options().apply { inSampleSize = sample; inPreferredConfig = Bitmap.Config.ARGB_8888 }
            val bmp = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
            if (bmp == null) null else fromBitmap(bmp, rotationOf(orientation), maxSide, w0, h0)
        }
    } catch (e: Exception) { null } catch (e: OutOfMemoryError) { null }

    /** Toma posesión de [bitmap]: lo recicla siempre. `originalWidth/Height` son las dimensiones antes del submuestreo (para medir la resolución). */
    fun fromBitmap(bitmap: Bitmap, rotationDegrees: Int = 0, maxSide: Int = MAX_SIDE, originalWidth: Int = bitmap.width, originalHeight: Int = bitmap.height): FaceImageSession? {
        var work = bitmap
        return try {
            if (rotationDegrees % 360 != 0) { val r = Bitmap.createBitmap(work, 0, 0, work.width, work.height, Matrix().apply { postRotate(rotationDegrees.toFloat()) }, true); if (r !== work) { work.recycle(); work = r } }
            val big = maxOf(work.width, work.height)
            if (big > maxSide) { val k = maxSide.toDouble() / big; val s = Bitmap.createScaledBitmap(work, maxOf(1, (work.width * k).toInt()), maxOf(1, (work.height * k).toInt()), true); if (s !== work) { work.recycle(); work = s } }
            val px = IntArray(work.width * work.height)
            work.getPixels(px, 0, work.width, 0, 0, work.width, work.height)
            val swap = rotationDegrees % 180 != 0
            FaceImageSession(Pixels(work.width, work.height, px), if (swap) originalHeight else originalWidth, if (swap) originalWidth else originalHeight)
        } catch (e: Exception) { null } catch (e: OutOfMemoryError) { null } finally { work.recycle() }
    }

    private fun rotationOf(exif: Int) = when (exif) { ExifInterface.ORIENTATION_ROTATE_90 -> 90; ExifInterface.ORIENTATION_ROTATE_180 -> 180; ExifInterface.ORIENTATION_ROTATE_270 -> 270; else -> 0 }
}
