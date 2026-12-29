package app.stylemate.ui.personalcolor

import android.Manifest
import android.content.pm.PackageManager
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import app.stylemate.core.model.personalcolor.FaceImageSession
import app.stylemate.personalcolor.InMemoryFaceCapture

/** Cámara para el rostro: la captura llega **en memoria** (sin archivo). Cámara frontal por defecto; se puede cambiar. */
@Composable
fun FaceCaptureCamera(onCaptured: (Result<FaceImageSession>) -> Unit, onClose: () -> Unit) {
    val context = LocalContext.current
    var granted by remember { mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) }
    var asked by remember { mutableStateOf(false) }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted = it; asked = true }
    LaunchedEffect(Unit) { if (!granted) launcher.launch(Manifest.permission.CAMERA) }
    if (!granted) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
            Text(if (asked) "Sin acceso a la cámara. Puedes elegir una foto de tu galería o permitir la cámara en los ajustes del teléfono." else "Necesitamos la cámara para tomar tu foto.", textAlign = TextAlign.Center)
            TextButton(onClick = onClose) { Text("Volver") }
        }
        return
    }
    val lifecycleOwner = LocalLifecycleOwner.current
    var front by remember { mutableStateOf(true) }
    var capturing by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val imageCapture = remember { ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).build() }
    // La conversión a píxeles es pesada: se hace fuera del hilo principal y el resultado vuelve a él.
    val worker = remember { java.util.concurrent.Executors.newSingleThreadExecutor() }
    androidx.compose.runtime.DisposableEffect(Unit) { onDispose { worker.shutdown() } }
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        androidx.compose.runtime.key(front) {
            AndroidView(modifier = Modifier.fillMaxSize(), factory = { ctx ->
                PreviewView(ctx).also { pv ->
                    val f = ProcessCameraProvider.getInstance(ctx)
                    f.addListener({
                        val provider = f.get()
                        val preview = Preview.Builder().build().also { it.surfaceProvider = pv.surfaceProvider }
                        runCatching {
                            provider.unbindAll()
                            provider.bindToLifecycle(lifecycleOwner, if (front) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA, preview, imageCapture)
                        }.onFailure { error = "No pudimos iniciar la cámara." }
                    }, ContextCompat.getMainExecutor(ctx))
                }
            })
        }
        Text("Rostro de frente, sin filtros, con luz natural y sin sombras fuertes. La foto no se guarda.", color = Color.White, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center,
            modifier = Modifier.align(Alignment.TopCenter).safeDrawingPadding().padding(16.dp))
        Column(Modifier.align(Alignment.BottomCenter).safeDrawingPadding().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
            error?.let { Text(it, color = Color.White) }
            Button(enabled = !capturing, onClick = {
                capturing = true; error = null
                val main = ContextCompat.getMainExecutor(context)
                InMemoryFaceCapture.capture(imageCapture, worker) { r -> main.execute { capturing = false; onCaptured(r) } }
            }) { Text(if (capturing) "Procesando…" else "Tomar foto") }
            TextButton(onClick = { front = !front }) { Text(if (front) "Usar cámara trasera" else "Usar cámara frontal", color = Color.White) }
            TextButton(onClick = onClose) { Text("Cancelar", color = Color.White) }
        }
    }
}
