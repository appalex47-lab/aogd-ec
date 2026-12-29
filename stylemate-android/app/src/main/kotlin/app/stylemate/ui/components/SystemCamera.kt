package app.stylemate.ui.components

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.FileProvider
import java.io.File

/**
 * Abre la **cámara del teléfono** (con su HDR, enfoque y procesamiento) y entrega la foto en un archivo propio.
 * Da mejor calidad que la cámara integrada de la app. Devuelve la función que lanza la cámara; si no hay app de
 * cámara o el usuario cancela, no se entrega nada y se borra el archivo temporal.
 */
@Composable
fun rememberSystemCamera(newFile: () -> File, onPhoto: (Uri) -> Unit, onUnavailable: () -> Unit = {}): () -> Unit {
    val context = LocalContext.current
    // Se guarda la ruta por si Android cierra la app mientras la cámara está abierta.
    var pending by rememberSaveable { mutableStateOf<String?>(null) }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val file = pending?.let(::File)
        pending = null
        if (file != null && ok && file.length() > 0) onPhoto(Uri.fromFile(file)) else file?.delete()
    }
    return {
        val file = newFile()
        pending = file.path
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
        try { launcher.launch(uri) } catch (e: Exception) { pending = null; file.delete(); onUnavailable() }
    }
}
