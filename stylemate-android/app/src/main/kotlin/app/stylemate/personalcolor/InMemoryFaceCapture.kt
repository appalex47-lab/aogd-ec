package app.stylemate.personalcolor

import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import app.stylemate.core.model.personalcolor.FaceImageSession
import java.util.concurrent.Executor

/**
 * Captura con CameraX **sin archivo**: `takePicture(executor, OnImageCapturedCallback)` entrega el fotograma en memoria
 * (no `OutputFileOptions`), se convierte a píxeles y el `ImageProxy` se cierra siempre. Nada se escribe en `cacheDir`, `filesDir`,
 * `PhotoStore` ni la galería. La vista previa y los permisos de cámara los gestiona la pantalla (C3.4); esta clase no los toca.
 */
object InMemoryFaceCapture {
    fun capture(imageCapture: ImageCapture, executor: Executor, onResult: (Result<FaceImageSession>) -> Unit) {
        imageCapture.takePicture(executor, object : ImageCapture.OnImageCapturedCallback() {
            override fun onCaptureSuccess(image: ImageProxy) {
                val result = try {
                    val rotation = image.imageInfo.rotationDegrees
                    val bmp = image.toBitmap()
                    FaceImageDecoder.fromBitmap(bmp, rotation)?.let { Result.success(it) } ?: Result.failure(IllegalStateException("No se pudo procesar la captura"))
                } catch (e: Exception) { Result.failure(e) } finally { image.close() }
                onResult(result)
            }
            override fun onError(exception: ImageCaptureException) { onResult(Result.failure(exception)) }
        })
    }
}
