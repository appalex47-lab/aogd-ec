package app.stylemate.ui.photo

import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.photo.PhotoProcessor
import app.stylemate.core.data.photo.ProcessedPhoto
import app.stylemate.core.data.photo.ProcessingStage
import app.stylemate.core.data.photo.ProcessingStatus
import app.stylemate.core.model.photo.QualityLevel
import app.stylemate.ui.garment.photoUriOf
import app.stylemate.ui.theme.Ivory
import coil.compose.AsyncImage
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class PhotoReviewState(
    val stage: ProcessingStage? = ProcessingStage.PREPARING,
    val result: ProcessedPhoto? = null,
    val error: String? = null,
    val edited: Boolean = false,
)

@HiltViewModel
class PhotoReviewViewModel @Inject constructor(saved: SavedStateHandle, private val processor: PhotoProcessor) : ViewModel() {
    val source: Uri? = saved.get<String>("photo")?.let(::photoUriOf)
    private val _state = MutableStateFlow(PhotoReviewState())
    val state: StateFlow<PhotoReviewState> = _state
    private var job: Job? = null
    var removeHanger: Boolean = true
        private set
    fun setRemoveHanger(v: Boolean) { removeHanger = v; run() }

    /** Aplica el recorte corregido a mano; la foto original no se toca. */
    fun applyEdited(uri: Uri) {
        _state.update { st -> st.result?.let { r -> st.copy(result = r.copy(processed = uri, status = if (r.status == ProcessingStatus.ORIGINAL_ONLY) ProcessingStatus.PROCESSED_WITH_WARNINGS else r.status), edited = true) } ?: st }
    }

    init { run() }

    /** Reprocesa la misma foto. La foto original no se toca. */
    fun run() {
        val uri = source ?: run { _state.value = PhotoReviewState(stage = null, error = "No encontramos la fotografía."); return }
        job?.cancel()
        _state.value = PhotoReviewState()
        job = viewModelScope.launch {
            try {
                val r = processor.process(uri, removeHanger) { s -> _state.update { it.copy(stage = s) } }
                _state.value = PhotoReviewState(stage = null, result = r)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                // La foto sigue ahí: se puede continuar con ella sin recorte o repetir.
                _state.value = PhotoReviewState(stage = null, error = "No pudimos preparar la fotografía. Puedes continuar con la foto tal cual o tomarla de nuevo.")
            }
        }
    }
}

@Composable
fun PhotoReviewScreen(editedUri: Uri?, onEditedConsumed: () -> Unit, onEdit: (processed: Uri, base: Uri?) -> Unit, onUse: (photo: Uri, processed: Uri?) -> Unit, onRetake: () -> Unit, onClose: () -> Unit, vm: PhotoReviewViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    val source = vm.source
    val guide = rememberPhotoGuide()
    androidx.compose.runtime.LaunchedEffect(editedUri) { if (editedUri != null) { vm.applyEdited(editedUri); onEditedConsumed() } }
    Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp)) {
        TextButton(onClose) { Text("✕ Cancelar") }
        Text("Tu fotografía", style = MaterialTheme.typography.headlineMedium)
        TextButton({ guide.open() }) { Text("Consejos para una mejor foto") }

        when {
            s.stage != null -> Column(Modifier.fillMaxWidth().padding(vertical = 48.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                CircularProgressIndicator()
                Text(s.stage!!.message + "…", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 16.dp))
                Text("Esto se hace en tu teléfono; la foto no sale de él.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
            }
            s.error != null -> {
                Text(s.error!!, modifier = Modifier.padding(vertical = 16.dp), color = MaterialTheme.colorScheme.error)
                ActionRow(
                    primary = "Continuar con la foto" to { source?.let { onUse(it, null) } },
                    secondary = "Tomar otra" to onRetake, tertiary = "Reintentar" to vm::run,
                )
            }
            s.result != null -> Result(s.result!!, s.edited, onEdit, source, vm.removeHanger, vm::setRemoveHanger, onUse, onRetake, vm::run)
        }
    }
}

@Composable
private fun Result(r: ProcessedPhoto, edited: Boolean, onEdit: (Uri, Uri?) -> Unit, source: Uri?, removeHanger: Boolean, onRemoveHanger: (Boolean) -> Unit, onUse: (Uri, Uri?) -> Unit, onRetake: () -> Unit, onRetry: () -> Unit) {
    val processed = r.processed
    Row(Modifier.fillMaxWidth().padding(vertical = 12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Column(Modifier.weight(1f)) {
            Text("Original", style = MaterialTheme.typography.labelLarge)
            AsyncImage(model = source, contentDescription = "Fotografía original", contentScale = ContentScale.Fit, modifier = Modifier.fillMaxWidth().height(220.dp).clip(MaterialTheme.shapes.medium).background(MaterialTheme.colorScheme.surfaceVariant))
        }
        Column(Modifier.weight(1f)) {
            Text(if (processed != null) "Preparada" else "Sin recorte", style = MaterialTheme.typography.labelLarge)
            Box(Modifier.fillMaxWidth().height(220.dp).clip(MaterialTheme.shapes.medium).background(Ivory)) {
                if (processed != null) AsyncImage(model = processed, contentDescription = "Prenda recortada", contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
                else Text("No pudimos separar la prenda del fondo.", modifier = Modifier.padding(12.dp), style = MaterialTheme.typography.bodySmall)
            }
        }
    }
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Quitar el gancho si se ve", modifier = Modifier.weight(1f))
        androidx.compose.material3.Switch(checked = removeHanger, onCheckedChange = onRemoveHanger)
    }
    if (edited) Text("Corregida a mano. Si cambias el interruptor, se vuelve a recortar y se pierde la corrección.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
    if (processed != null) OutlinedButton({ onEdit(processed, r.restoreBase) }, Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Corregir imagen") }
    Text(
        when (r.quality.level) {
            QualityLevel.ADEQUATE -> if (processed != null) "Se ve bien." else "Calidad adecuada."
            QualityLevel.ACCEPTABLE -> "Se puede usar, pero revisa esto:"
            QualityLevel.INSUFFICIENT -> "Mejor repetir la fotografía:"
        },
        style = MaterialTheme.typography.titleMedium,
    )
    r.quality.messages.forEach { Text("• $it", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp)) }
    if (r.status == ProcessingStatus.ORIGINAL_ONLY) {
        Text("Conservaremos tu foto tal cual: la prenda se guarda igual, solo sin recorte.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 8.dp))
    }
    Spacer8()
    val good = r.quality.level != QualityLevel.INSUFFICIENT && processed != null
    ActionRow(
        primary = (if (good) "Guardar esta" else if (processed != null) "Usar de todos modos" else "Continuar con la foto") to { source?.let { onUse(it, processed) } },
        secondary = "Repetir fotografía" to onRetake,
        tertiary = if (processed != null) "Usar la original" to { source?.let { onUse(it, null) } } else "Reintentar" to onRetry,
    )
}

@Composable private fun Spacer8() = Box(Modifier.height(8.dp))

@Composable
private fun ActionRow(primary: Pair<String, () -> Unit>, secondary: Pair<String, () -> Unit>, tertiary: Pair<String, () -> Unit>) {
    Column(Modifier.fillMaxWidth().padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(primary.second, Modifier.fillMaxWidth()) { Text(primary.first) }
        OutlinedButton(secondary.second, Modifier.fillMaxWidth()) { Text(secondary.first) }
        TextButton(tertiary.second, Modifier.fillMaxWidth()) { Text(tertiary.first) }
    }
}
