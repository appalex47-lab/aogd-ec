package app.stylemate.personalcolor

import android.graphics.Bitmap
import android.graphics.PointF
import android.media.FaceDetector
import app.stylemate.core.model.personalcolor.FaceBox
import app.stylemate.core.model.personalcolor.FaceLocation
import app.stylemate.core.model.personalcolor.FaceLocator
import app.stylemate.core.model.personalcolor.LocatorSource
import app.stylemate.core.model.personalcolor.PointD
import app.stylemate.core.model.photo.Pixels

/**
 * Localizador opcional con `android.media.FaceDetector` (framework de Android: sin dependencias nuevas, sin red, sin descargas de modelos).
 * Solo **localiza** (centro y distancia de los ojos): no segmenta piel, cabello ni iris. Limitaciones: espera un rostro vertical y frontal;
 * la caja se deduce de proporciones medias (provisionales) y debe confirmarse o corregirse a mano. Devuelve `null` si no hay rostro.
 */
class AndroidFaceDetectorLocator(private val minConfidence: Double = 0.3) : FaceLocator {
    override fun locate(image: Pixels): FaceLocation? {
        val w = image.width and 1.inv(); val h = image.height
        if (w < 32 || h < 32) return null
        var argb: Bitmap? = null; var rgb565: Bitmap? = null
        return try {
            argb = Bitmap.createBitmap(image.argb, 0, image.width, w, h, Bitmap.Config.ARGB_8888)
            rgb565 = argb.copy(Bitmap.Config.RGB_565, false)
            val faces = arrayOfNulls<FaceDetector.Face>(1)
            if (FaceDetector(w, h, 1).findFaces(rgb565, faces) < 1) return null
            val f = faces[0] ?: return null
            val conf = f.confidence().toDouble().coerceIn(0.0, 1.0)
            val d = f.eyesDistance().toDouble()
            if (conf < minConfidence || !(d > 4.0)) return null
            val mid = PointF().also { f.getMidPoint(it) }
            val cx = mid.x.toDouble(); val cy = mid.y.toDouble()
            // Proporciones de `FaceGeometry` (ojos a ~39 % de la altura de la caja; ancho ≈ 2.38 × distancia de ojos; alto ≈ 3.33 ×).
            val box = FaceBox(cx - 1.19 * d, cy - 1.30 * d, cx + 1.19 * d, cy - 1.30 * d + 3.33 * d)
            FaceLocation(box, PointD(cx - d / 2, cy), PointD(cx + d / 2, cy), LocatorSource.AUTO_ANDROID, conf)
        } catch (e: Exception) { null } finally { rgb565?.recycle(); argb?.recycle() }
    }
}
