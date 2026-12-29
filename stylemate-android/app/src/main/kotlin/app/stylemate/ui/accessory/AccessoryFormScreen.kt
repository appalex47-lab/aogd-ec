package app.stylemate.ui.accessory

import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.AccessoryForm
import app.stylemate.core.model.Availability
import app.stylemate.ui.components.ColorPalette
import app.stylemate.ui.components.DropdownField
import app.stylemate.ui.components.SectionTitle
import app.stylemate.ui.components.colorLabel
import app.stylemate.ui.garment.photoUriOf
import coil.compose.AsyncImage
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File
import java.util.UUID
import javax.inject.Inject

data class AccessoryUiState(
    val loading: Boolean = true,
    val form: AccessoryForm = AccessoryForm(),
    val base: Accessory? = null,
    val newPhoto: Uri? = null,
    val processedPhoto: Uri? = null,
    val currentPhotoPath: String? = null,
    val saving: Boolean = false,
    val saved: Boolean = false,
    val dirty: Boolean = false,
    val error: String? = null,
) { val isNew: Boolean get() = base == null }

@HiltViewModel
class AccessoryFormViewModel @Inject constructor(
    savedState: SavedStateHandle,
    private val repo: AccessoryRepository,
) : ViewModel() {
    private val editId: String? = savedState["id"]
    private val id = editId ?: UUID.randomUUID().toString()
    private val _state = MutableStateFlow(AccessoryUiState(newPhoto = savedState.get<String>("photo")?.let(::photoUriOf), processedPhoto = savedState.get<String>("processed")?.takeIf { it.isNotBlank() }?.let(::photoUriOf), loading = editId != null))
    val state: StateFlow<AccessoryUiState> = _state

    init {
        if (editId != null) viewModelScope.launch {
            val a = repo.get(editId)
            _state.update {
                if (a == null) it.copy(loading = false, error = "No encontramos este accesorio.")
                else it.copy(loading = false, base = a, form = AccessoryForm.of(a), currentPhotoPath = a.thumbnail?.let { p -> repo.absolutePath(p.relativePath) })
            }
        }
    }

    fun update(change: (AccessoryForm) -> AccessoryForm) = _state.update { it.copy(form = change(it.form), dirty = true, error = null) }

    fun save() {
        val s = _state.value
        if (!s.form.canSave || s.saving) return
        if (s.isNew && s.newPhoto == null) { _state.update { it.copy(error = "Falta la fotografía del accesorio.") }; return }
        _state.update { it.copy(saving = true, error = null) }
        viewModelScope.launch {
            runCatching { repo.save(s.form.applyTo(s.base, id, System.currentTimeMillis()), s.newPhoto, s.processedPhoto) }
                .onSuccess { _state.update { it.copy(saving = false, saved = true) } }
                .onFailure { e ->
                    android.util.Log.e("StyleMate", "Fallo al guardar el accesorio", e)
                    _state.update { it.copy(saving = false, error = "No pudimos guardar el accesorio. Inténtalo de nuevo.\n\nDetalle técnico: ${e::class.java.simpleName}: ${e.message?.take(200)}") }
                }
        }
    }

    fun moveToTrash() {
        val base = _state.value.base ?: return
        viewModelScope.launch { repo.moveToTrash(base.id, System.currentTimeMillis()); _state.update { it.copy(saved = true) } }
    }
}

private val FORMALITY = listOf("Deportivo", "Casual", "Smart casual", "Formal", "Etiqueta")

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AccessoryFormScreen(onClose: () -> Unit, vm: AccessoryFormViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    var confirmDiscard by remember { mutableStateOf(false) }
    var confirmTrash by remember { mutableStateOf(false) }
    val form = state.form

    LaunchedEffect(state.saved) { if (state.saved) onClose() }
    if (state.loading) { Box(Modifier.fillMaxSize()); return }

    Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 16.dp)) {
        TextButton(onClick = { if (state.dirty || state.isNew) confirmDiscard = true else onClose() }) { Text("✕ Cancelar") }
        Text(if (state.isNew) "Nuevo accesorio" else "Editar accesorio", style = MaterialTheme.typography.headlineMedium)

        val photoModel: Any? = state.processedPhoto ?: state.newPhoto ?: state.currentPhotoPath?.let(::File)
        if (photoModel != null) {
            AsyncImage(
                model = photoModel, contentDescription = "Fotografía del accesorio", contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxWidth().height(240.dp).padding(vertical = 12.dp).clip(MaterialTheme.shapes.medium),
            )
        }

        SectionTitle("Tipo (obligatorio)")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            AccessoryCategory.entries.forEach { c ->
                FilterChip(selected = form.category == c, onClick = { vm.update { it.copy(category = c) } }, label = { Text(c.labelEs) })
            }
        }

        SectionTitle("Color principal")
        ColorPalette(selected = form.primaryColor?.let(::setOf).orEmpty(), onToggle = { rgb -> vm.update { it.copy(primaryColor = if (it.primaryColor == rgb) null else rgb) } })
        Text(colorLabel(form.primaryColor), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)

        SectionTitle("Formalidad")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FORMALITY.forEachIndexed { i, label ->
                val level = i + 1
                FilterChip(selected = form.formality == level, onClick = { vm.update { it.copy(formality = if (it.formality == level) null else level) } }, label = { Text("$level · $label") })
            }
        }

        SectionTitle("Estado")
        DropdownField("Estado", Availability.entries, form.availability, { it.labelEs }, { a -> vm.update { it.copy(availability = a ?: Availability.AVAILABLE) } }, noneLabel = Availability.AVAILABLE.labelEs)

        SectionTitle("Detalles")
        OutlinedTextField(form.name, { v -> vm.update { it.copy(name = v) } }, label = { Text("Nombre (opcional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(form.notes, { v -> vm.update { it.copy(notes = v) } }, label = { Text("Notas (opcional)") }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
        Row(Modifier.fillMaxWidth().padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Favorito", modifier = Modifier.weight(1f))
            Switch(checked = form.isFavorite, onCheckedChange = { v -> vm.update { it.copy(isFavorite = v) } })
        }

        state.error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 12.dp)) }
        Button(onClick = vm::save, enabled = form.canSave && !state.saving, modifier = Modifier.fillMaxWidth().padding(top = 20.dp)) {
            Text(if (state.saving) "Guardando…" else "Guardar accesorio")
        }
        if (!state.isNew) OutlinedButton(onClick = { confirmTrash = true }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Mover a la papelera") }
    }

    if (confirmDiscard) AlertDialog(
        onDismissRequest = { confirmDiscard = false },
        title = { Text(if (state.isNew) "¿Descartar este accesorio?" else "¿Descartar los cambios?") },
        confirmButton = { TextButton(onClick = { confirmDiscard = false; onClose() }) { Text("Descartar") } },
        dismissButton = { TextButton(onClick = { confirmDiscard = false }) { Text("Seguir editando") } },
    )
    if (confirmTrash) AlertDialog(
        onDismissRequest = { confirmTrash = false },
        title = { Text("¿Mover a la papelera?") },
        text = { Text("Puedes restaurarlo durante 7 días; después se borra definitivamente.") },
        confirmButton = { TextButton(onClick = { confirmTrash = false; vm.moveToTrash() }) { Text("Mover") } },
        dismissButton = { TextButton(onClick = { confirmTrash = false }) { Text("Cancelar") } },
    )
}
