package app.stylemate.ui.wardrobe

import android.net.Uri
import app.stylemate.ui.photo.rememberPhotoGuide
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.GarmentFilter
import app.stylemate.core.data.repo.GarmentSummary
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.Availability
import app.stylemate.core.model.GarmentCategory
import app.stylemate.ui.components.EmptyState
import app.stylemate.ui.components.colorLabel
import coil.compose.AsyncImage
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import app.stylemate.ui.components.rememberSystemCamera
import java.io.File
import javax.inject.Inject

@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class WardrobeViewModel @Inject constructor(
    private val repo: WardrobeRepository,
    private val photos: PhotoStore,
    private val drafts: app.stylemate.di.DraftStore,
) : ViewModel() {
    private val _filter = MutableStateFlow(GarmentFilter())
    val filter: StateFlow<GarmentFilter> = _filter

    /** `null` mientras carga la primera vez (esqueleto), lista (posiblemente vacía) después. */
    val garments: StateFlow<List<GarmentSummary>?> = _filter.flatMapLatest { repo.observeGarments(it) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val totalCount: StateFlow<Int> = repo.observeCount().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)
    val trash: StateFlow<List<GarmentSummary>> = repo.observeTrash().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val messages: SharedFlow<String> = _messages

    fun setCategory(category: GarmentCategory?) = _filter.update { it.copy(category = category) }
    fun setQuery(query: String) = _filter.update { it.copy(query = query) }
    fun setOnlyWithoutType(value: Boolean) = _filter.update { it.copy(onlyWithoutType = value) }
    fun setOnlyFavorites(value: Boolean) = _filter.update { it.copy(onlyFavorites = value) }
    fun setAvailability(value: Availability?) = _filter.update { it.copy(availability = value) }
    fun clearFilters() { _filter.value = GarmentFilter() }

    /** Copia la imagen elegida a caché para no depender del permiso temporal del selector. */
    fun stage(source: Uri, onStaged: (Uri) -> Unit) {
        viewModelScope.launch {
            runCatching { photos.stageToCache(source) }
                .onSuccess(onStaged)
                .onFailure { _messages.tryEmit("No pudimos abrir esa imagen. Elige otra.") }
        }
    }

    fun newCameraFile(): File = photos.newCameraFile()

    fun restore(id: String) = viewModelScope.launch { repo.restore(id, System.currentTimeMillis()) }
    fun deletePermanently(id: String) = viewModelScope.launch { repo.deletePermanently(id) }

    private val _hasDraft = MutableStateFlow(drafts.exists())
    val hasDraft: StateFlow<Boolean> = _hasDraft
    val draftPhoto: Uri get() = drafts.photoUri
    fun refreshDraft() { _hasDraft.value = drafts.exists() }
    fun discardDraft() { drafts.clear(); refreshDraft() }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WardrobeScreen(
    onOpenCamera: () -> Unit,
    onNewGarmentFromPhoto: (Uri) -> Unit,
    onOpenGarment: (String) -> Unit,
    onOpenBatch: () -> Unit,
    modifier: Modifier = Modifier,
    vm: WardrobeViewModel = hiltViewModel(),
) {
    val batch: app.stylemate.ui.batch.BatchViewModel = hiltViewModel()
    val batchItems by batch.items.collectAsStateWithLifecycle()
    val multiPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(30)) { uris ->
        if (uris.isNotEmpty()) { batch.add(uris); onOpenBatch() }
    }
    val garments by vm.garments.collectAsStateWithLifecycle()
    val filter by vm.filter.collectAsStateWithLifecycle()
    val total by vm.totalCount.collectAsStateWithLifecycle()
    val trash by vm.trash.collectAsStateWithLifecycle()
    var showAddSheet by remember { mutableStateOf(false) }
    val guide = rememberPhotoGuide()
    var showTrash by remember { mutableStateOf(false) }
    val snackbar = remember { SnackbarHostState() }

    LaunchedEffect(Unit) { vm.messages.collect { snackbar.showSnackbar(it) } }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) vm.stage(uri, onNewGarmentFromPhoto)
    }

    val phoneCamera = rememberSystemCamera(vm::newCameraFile, onNewGarmentFromPhoto, onUnavailable = onOpenCamera)

    Box(modifier) {
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.padding(start = 24.dp, end = 8.dp, top = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Armario", style = MaterialTheme.typography.headlineMedium, modifier = Modifier.weight(1f))
                Text("$total", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.outline)
                IconButton(onClick = { showTrash = true }) {
                    Icon(Icons.Filled.Delete, contentDescription = "Papelera (${trash.size})")
                }
            }
            val hasDraft by vm.hasDraft.collectAsStateWithLifecycle()
            val lifecycle = androidx.lifecycle.compose.LocalLifecycleOwner.current.lifecycle
            androidx.compose.runtime.DisposableEffect(lifecycle) {
                val obs = androidx.lifecycle.LifecycleEventObserver { _, e -> if (e == androidx.lifecycle.Lifecycle.Event.ON_RESUME) vm.refreshDraft() }
                lifecycle.addObserver(obs); onDispose { lifecycle.removeObserver(obs) }
            }
            if (batchItems.isNotEmpty()) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Tienes ${batchItems.size} ${if (batchItems.size == 1) "foto" else "fotos"} en la bandeja.", modifier = Modifier.weight(1f))
                    Button(onClick = onOpenBatch) { Text("Revisar") }
                }
            }
            if (hasDraft) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Tienes una prenda sin terminar.", modifier = Modifier.weight(1f))
                    TextButton(onClick = vm::discardDraft) { Text("Descartar") }
                    Button(onClick = { onNewGarmentFromPhoto(vm.draftPhoto) }) { Text("Continuar") }
                }
            }
            OutlinedTextField(
                value = filter.query, onValueChange = vm::setQuery, singleLine = true,
                placeholder = { Text("Buscar prenda") },
                modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 4.dp),
            )
            LazyRow(contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 24.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item { FilterChip(selected = filter.category == null && !filter.onlyFavorites && !filter.onlyWithoutType, onClick = vm::clearFilters, label = { Text("Todo") }) }
                items(GarmentCategory.entries.toList()) { c ->
                    FilterChip(selected = filter.category == c, onClick = { vm.setCategory(if (filter.category == c) null else c) }, label = { Text(c.labelEs) })
                }
                item { FilterChip(selected = filter.onlyFavorites, onClick = { vm.setOnlyFavorites(!filter.onlyFavorites) }, label = { Text("★ Favoritas") }) }
                item { FilterChip(selected = filter.onlyWithoutType, onClick = { vm.setOnlyWithoutType(!filter.onlyWithoutType) }, label = { Text("Sin tipo") }) }
                items(Availability.entries.filter { it != Availability.AVAILABLE }) { a ->
                    FilterChip(selected = filter.availability == a, onClick = { vm.setAvailability(if (filter.availability == a) null else a) }, label = { Text(a.labelEs) })
                }
            }

            val list = garments
            when {
                list == null -> Box(Modifier.fillMaxSize()) // primera carga: sin parpadeo de "vacío"
                list.isEmpty() && total == 0 -> EmptyState(
                    "Tu armario está vacío",
                    "Fotografía una prenda para empezar. Solo necesitas indicar su categoría; lo demás es opcional.",
                    action = { Button(onClick = { guide.firstTimeOr { showAddSheet = true } }) { Text("Agregar prenda") } },
                )
                list.isEmpty() -> EmptyState(
                    "Ninguna prenda coincide",
                    "Prueba con otros filtros o borra la búsqueda.",
                    action = { Button(onClick = vm::clearFilters) { Text("Limpiar filtros") } },
                )
                else -> LazyVerticalGrid(
                    columns = GridCells.Adaptive(110.dp),
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(start = 24.dp, end = 24.dp, top = 12.dp, bottom = 96.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    items(list, key = { it.id }) { g -> GarmentTile(g) { onOpenGarment(g.id) } }
                }
            }
        }

        FloatingActionButton(
            onClick = { guide.firstTimeOr { showAddSheet = true } },
            modifier = Modifier.align(Alignment.BottomEnd).padding(24.dp),
        ) { Icon(Icons.Filled.Add, contentDescription = "Agregar prenda") }

        SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter).padding(bottom = 8.dp))
    }

    if (showAddSheet) {
        ModalBottomSheet(onDismissRequest = { showAddSheet = false }) {
            Column(Modifier.padding(bottom = 24.dp)) {
                ListItem(
                    headlineContent = { Text("Cómo tomar buenas fotos") },
                    supportingContent = { Text("Consejos sin equipo especial: fondo, luz y postura.") },
                    modifier = Modifier.clickable { showAddSheet = false; guide.open() },
                )
                ListItem(
                    headlineContent = { Text("Tomar foto") },
                    supportingContent = { Text("Con la cámara de tu teléfono (mejor calidad). Puede estar colgada o extendida.") },
                    modifier = Modifier.clickable { showAddSheet = false; phoneCamera() },
                )
                ListItem(
                    headlineContent = { Text("Cámara de la app") },
                    modifier = Modifier.clickable { showAddSheet = false; onOpenCamera() },
                )
                ListItem(
                    headlineContent = { Text("Agregar varias de la galería") },
                    supportingContent = { Text("Elige hasta 30 fotos; se recortan solas y tú pones la categoría.") },
                    modifier = Modifier.clickable {
                        showAddSheet = false
                        multiPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                    },
                )
                ListItem(
                    headlineContent = { Text("Elegir de la galería") },
                    modifier = Modifier.clickable {
                        showAddSheet = false
                        picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                    },
                )
            }
        }
    }

    if (showTrash) {
        AlertDialog(
            onDismissRequest = { showTrash = false },
            title = { Text("Papelera") },
            text = {
                if (trash.isEmpty()) Text("No hay prendas en la papelera. Lo que muevas aquí se borra definitivamente a los 7 días.")
                else Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Se borran definitivamente a los 7 días.", style = MaterialTheme.typography.bodyMedium)
                    trash.forEach { g ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(g.displayName, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            TextButton(onClick = { vm.restore(g.id) }) { Text("Restaurar") }
                            TextButton(onClick = { vm.deletePermanently(g.id) }) { Text("Borrar") }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showTrash = false }) { Text("Cerrar") } },
        )
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun GarmentTile(g: GarmentSummary, onClick: () -> Unit) {
    val description = buildString {
        append(g.displayName)
        if (g.primaryRgb != null) append(", ${colorLabel(g.primaryRgb)}")
        if (g.availability != Availability.AVAILABLE) append(", ${g.availability.labelEs}")
        if (g.isFavorite) append(", favorita")
    }
    Column(Modifier.clickable(onClick = onClick).semantics(mergeDescendants = true) { contentDescription = description }) {
        Box(
            Modifier.fillMaxWidth().aspectRatio(0.8f).clip(RoundedCornerShape(12.dp)).background(app.stylemate.ui.theme.Ivory),
        ) {
            if (g.thumbnailPath != null) {
                // Fit: nunca recorta la prenda (las procesadas ya traen su margen).
                AsyncImage(model = File(g.thumbnailPath), contentDescription = null, contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
            }
            // Insignias con texto/símbolo, no solo color.
            Row(Modifier.align(Alignment.TopEnd).padding(6.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                if (g.isFavorite) Badge("★")
                if (g.availability != Availability.AVAILABLE) Badge("🧺")
                if (g.hasMissingData) Badge("⚠")
            }
        }
        Text(g.displayName, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
private fun Badge(symbol: String) {
    Box(Modifier.clip(RoundedCornerShape(8.dp)).background(Color.White.copy(alpha = 0.85f)).padding(horizontal = 6.dp, vertical = 2.dp)) {
        Text(symbol, style = MaterialTheme.typography.labelMedium)
    }
}
