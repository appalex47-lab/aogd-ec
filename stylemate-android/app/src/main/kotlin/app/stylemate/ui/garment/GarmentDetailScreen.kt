package app.stylemate.ui.garment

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
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.material3.FilterChip
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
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
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.model.Attr
import app.stylemate.core.model.Availability
import app.stylemate.core.model.Garment
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.ui.components.DropdownField
import app.stylemate.ui.components.ProvenanceBadge
import app.stylemate.ui.components.SectionTitle
import app.stylemate.ui.components.colorLabel
import coil.compose.AsyncImage
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File
import javax.inject.Inject

data class DetailState(
    val loading: Boolean = true,
    val garment: Garment? = null,
    /** Imagen a mostrar: la recortada si existe, si no la original. */
    val photoPath: String? = null,
    val originalPath: String? = null,
    val trashed: Boolean = false,
)

@HiltViewModel
class GarmentDetailViewModel @Inject constructor(
    savedState: SavedStateHandle,
    private val repo: WardrobeRepository,
    val catalog: SubcategoryCatalog,
) : ViewModel() {
    private val id: String = checkNotNull(savedState["id"])
    private val _state = MutableStateFlow(DetailState())
    val state: StateFlow<DetailState> = _state

    fun refresh() {
        viewModelScope.launch {
            val g = repo.getGarment(id)
            _state.update {
                DetailState(loading = false, garment = g, photoPath = (g?.catalogPhoto ?: g?.primaryPhoto)?.let { p -> repo.absolutePath(p.relativePath) },
                    originalPath = g?.primaryPhoto?.let { p -> repo.absolutePath(p.relativePath) }, trashed = it.trashed)
            }
        }
    }

    fun toggleFavorite() = act { repo.setFavorite(id, !(state.value.garment?.isFavorite ?: false), now()) }
    fun setAvailability(a: Availability) = act { repo.setAvailability(id, a, now()) }
    fun moveToTrash() {
        viewModelScope.launch {
            repo.moveToTrash(id, now())
            _state.update { it.copy(trashed = true) }
        }
    }

    private fun act(block: suspend () -> Unit) {
        viewModelScope.launch { block(); refresh() }
    }

    private fun now() = System.currentTimeMillis()
}

@Composable
fun GarmentDetailScreen(onBack: () -> Unit, onEdit: () -> Unit, vm: GarmentDetailViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    var confirmTrash by remember { mutableStateOf(false) }

    // Se refresca al volver de editar.
    val owner = LocalLifecycleOwner.current
    DisposableEffect(owner) {
        val observer = LifecycleEventObserver { _, event -> if (event == Lifecycle.Event.ON_RESUME) vm.refresh() }
        owner.lifecycle.addObserver(observer)
        onDispose { owner.lifecycle.removeObserver(observer) }
    }
    LaunchedEffect(state.trashed) { if (state.trashed) onBack() }

    val g = state.garment
    if (state.loading) { Box(Modifier.fillMaxSize()); return }
    if (g == null) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp), verticalArrangement = Arrangement.Center) {
            Text("No encontramos esta prenda.", style = MaterialTheme.typography.titleLarge)
            TextButton(onClick = onBack) { Text("Volver") }
        }
        return
    }

    val subName = vm.catalog[g.subcategory.value]?.nameEs
    val title = g.name ?: subName ?: g.category.labelEs

    Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 16.dp)) {
        TextButton(onClick = onBack) { Text("← Volver") }
        Text(title, style = MaterialTheme.typography.headlineMedium)
        if (state.photoPath != null) {
            val hasCutout = state.originalPath != null && state.originalPath != state.photoPath
            var showOriginal by remember { mutableStateOf(false) }
            var zoom by remember { mutableStateOf(false) }
            val shown = if (showOriginal && hasCutout) state.originalPath!! else state.photoPath!!
            AsyncImage(
                model = File(shown), contentDescription = "$title, ${colorLabel(g.primaryColor.value)}. Toca para ampliar", contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxWidth().height(320.dp).padding(vertical = 12.dp).clip(MaterialTheme.shapes.medium)
                    .background(app.stylemate.ui.theme.Ivory).clickable { zoom = true },
            )
            if (hasCutout) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(selected = !showOriginal, onClick = { showOriginal = false }, label = { Text("Recortada") })
                    FilterChip(selected = showOriginal, onClick = { showOriginal = true }, label = { Text("Original") })
                }
            }
            Text("Toca la foto para ampliarla", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 4.dp, bottom = 8.dp))
            if (zoom) app.stylemate.ui.components.ZoomableImageDialog(File(shown), onDismiss = { zoom = false })
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onEdit) { Text("Editar") }
            OutlinedButton(onClick = vm::toggleFavorite) { Text(if (g.isFavorite) "★ Quitar de favoritas" else "☆ Marcar favorita") }
        }

        SectionTitle("Estado")
        DropdownField("Estado", Availability.entries, g.availability, { it.labelEs }, { a -> vm.setAvailability(a ?: Availability.AVAILABLE) }, noneLabel = Availability.AVAILABLE.labelEs)
        if (g.availability != Availability.AVAILABLE) {
            Text("Esta prenda no se usará en tus propuestas mientras no esté disponible.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
        }

        SectionTitle("Características")
        AttributeRow("Categoría", g.category.labelEs, null)
        AttributeRow("Tipo", subName, g.subcategory)
        AttributeRow("Color", g.primaryColor.value?.let(::colorLabel), g.primaryColor)
        AttributeRow("Patrón", g.pattern.value?.labelEs, g.pattern)
        AttributeRow("Material", g.material.value?.labelEs, g.material)
        AttributeRow("Textura", g.texture.value?.labelEs, g.texture)
        AttributeRow("Corte", g.fit.value?.labelEs, g.fit)
        val inferred = vm.catalog.inferredFormality(g.subcategory.value)
        AttributeRow(
            "Formalidad",
            g.formality.value?.toString() ?: inferred?.let { "$it (inferida del tipo)" },
            g.formality,
        )
        AttributeRow("Temporada", g.seasons.value?.takeIf { it.isNotEmpty() }?.joinToString { it.labelEs }, g.seasons)
        if (g.timesWorn > 0) AttributeRow("Veces usada", g.timesWorn.toString(), null)
        g.notes?.let { AttributeRow("Notas", it, null) }

        OutlinedButton(onClick = { confirmTrash = true }, modifier = Modifier.fillMaxWidth().padding(top = 24.dp)) { Text("Mover a la papelera") }
    }

    if (confirmTrash) {
        AlertDialog(
            onDismissRequest = { confirmTrash = false },
            title = { Text("¿Mover a la papelera?") },
            text = { Text("Podrás restaurarla desde el armario durante 7 días; después se borra definitivamente junto con sus fotos.") },
            confirmButton = { TextButton(onClick = { confirmTrash = false; vm.moveToTrash() }) { Text("Mover") } },
            dismissButton = { TextButton(onClick = { confirmTrash = false }) { Text("Cancelar") } },
        )
    }
}

@Composable
private fun AttributeRow(label: String, value: String?, attr: Attr<*>?) {
    Column(Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline, modifier = Modifier.weight(1f))
            Text(value ?: "Sin dato", style = MaterialTheme.typography.bodyLarge)
        }
        if (attr != null) ProvenanceBadge(attr.source)
    }
}
