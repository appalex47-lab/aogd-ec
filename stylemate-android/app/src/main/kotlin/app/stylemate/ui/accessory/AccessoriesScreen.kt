package app.stylemate.ui.accessory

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
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.AccessorySummary
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.Availability
import app.stylemate.ui.components.EmptyState
import app.stylemate.ui.components.colorLabel
import coil.compose.AsyncImage
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.io.File
import javax.inject.Inject

@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class AccessoriesViewModel @Inject constructor(
    private val repo: AccessoryRepository,
    private val photos: PhotoStore,
) : ViewModel() {
    private val _category = MutableStateFlow<AccessoryCategory?>(null)
    val category: StateFlow<AccessoryCategory?> = _category
    val items: StateFlow<List<AccessorySummary>?> = _category.flatMapLatest { repo.observe(it) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val total: StateFlow<Int> = repo.observeCount().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)
    val trash: StateFlow<List<AccessorySummary>> = repo.observeTrash().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    fun setCategory(c: AccessoryCategory?) { _category.value = c }
    fun restore(id: String) = viewModelScope.launch { repo.restore(id, System.currentTimeMillis()) }
    fun deletePermanently(id: String) = viewModelScope.launch { repo.deletePermanently(id) }
    fun newCameraFile(): File = photos.newCameraFile()

    fun stage(source: Uri, onStaged: (Uri) -> Unit) {
        viewModelScope.launch { runCatching { photos.stageToCache(source) }.onSuccess(onStaged) }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalFoundationApi::class)
@Composable
fun AccessoriesScreen(
    onOpenCamera: () -> Unit,
    onNewFromPhoto: (Uri) -> Unit,
    onOpen: (String) -> Unit,
    modifier: Modifier = Modifier,
    vm: AccessoriesViewModel = hiltViewModel(),
) {
    val items by vm.items.collectAsStateWithLifecycle()
    val category by vm.category.collectAsStateWithLifecycle()
    val total by vm.total.collectAsStateWithLifecycle()
    val trash by vm.trash.collectAsStateWithLifecycle()
    var showAdd by remember { mutableStateOf(false) }
    val guide = rememberPhotoGuide()
    var showTrash by remember { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri -> if (uri != null) vm.stage(uri, onNewFromPhoto) }

    val phoneCamera = app.stylemate.ui.components.rememberSystemCamera(vm::newCameraFile, onNewFromPhoto, onUnavailable = onOpenCamera)

    Box(modifier) {
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.padding(start = 24.dp, end = 8.dp, top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Accesorios", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                Text("$total", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.outline)
                IconButton(onClick = { showTrash = true }) { Icon(Icons.Filled.Delete, contentDescription = "Papelera de accesorios (${trash.size})") }
            }
            LazyRow(contentPadding = PaddingValues(horizontal = 24.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item { FilterChip(selected = category == null, onClick = { vm.setCategory(null) }, label = { Text("Todo") }) }
                items(AccessoryCategory.entries.toList()) { c ->
                    FilterChip(selected = category == c, onClick = { vm.setCategory(if (category == c) null else c) }, label = { Text(c.labelEs) })
                }
            }
            val list = items
            when {
                list == null -> Box(Modifier.fillMaxSize())
                list.isEmpty() && total == 0 -> EmptyState(
                    "Aún no tienes accesorios",
                    "Relojes, cinturones, bolsas, lentes… Son opcionales; ayudan a completar tus outfits más adelante.",
                    action = { Button(onClick = { guide.firstTimeOr { showAdd = true } }) { Text("Agregar accesorio") } },
                )
                list.isEmpty() -> EmptyState("Ningún accesorio coincide", "Prueba con otro tipo.", action = { Button(onClick = { vm.setCategory(null) }) { Text("Ver todos") } })
                else -> LazyVerticalGrid(
                    columns = GridCells.Adaptive(110.dp),
                    contentPadding = PaddingValues(start = 24.dp, end = 24.dp, top = 12.dp, bottom = 96.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
                ) { items(list, key = { it.id }) { a -> Tile(a) { onOpen(a.id) } } }
            }
        }
        FloatingActionButton(onClick = { guide.firstTimeOr { showAdd = true } }, modifier = Modifier.align(Alignment.BottomEnd).padding(24.dp)) {
            Icon(Icons.Filled.Add, contentDescription = "Agregar accesorio")
        }
    }

    if (showAdd) ModalBottomSheet(onDismissRequest = { showAdd = false }) {
        Column(Modifier.padding(bottom = 24.dp)) {
            ListItem(
                    headlineContent = { Text("Cómo tomar buenas fotos") },
                    supportingContent = { Text("Consejos sin equipo especial: fondo, luz y postura.") },
                    modifier = Modifier.clickable { showAdd = false; guide.open() },
                )
                ListItem(
                headlineContent = { Text("Tomar foto") },
                supportingContent = { Text("Con la cámara de tu teléfono (mejor calidad)") },
                modifier = Modifier.clickable { showAdd = false; phoneCamera() },
            )
            ListItem(headlineContent = { Text("Cámara de la app") }, modifier = Modifier.clickable { showAdd = false; onOpenCamera() })
            ListItem(
                headlineContent = { Text("Elegir de la galería") },
                modifier = Modifier.clickable { showAdd = false; picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) },
            )
        }
    }

    if (showTrash) AlertDialog(
        onDismissRequest = { showTrash = false },
        title = { Text("Papelera de accesorios") },
        text = {
            if (trash.isEmpty()) Text("No hay accesorios en la papelera. Lo que muevas aquí se borra definitivamente a los 7 días.")
            else Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                trash.forEach { a ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(a.displayName, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        TextButton(onClick = { vm.restore(a.id) }) { Text("Restaurar") }
                        TextButton(onClick = { vm.deletePermanently(a.id) }) { Text("Borrar") }
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = { showTrash = false }) { Text("Cerrar") } },
    )
}

@Composable
private fun Tile(a: AccessorySummary, onClick: () -> Unit) {
    val description = buildString {
        append(a.displayName)
        if (a.primaryRgb != null) append(", ${colorLabel(a.primaryRgb)}")
        if (a.availability != Availability.AVAILABLE) append(", ${a.availability.labelEs}")
        if (a.isFavorite) append(", favorito")
    }
    Column(Modifier.clickable(onClick = onClick).semantics(mergeDescendants = true) { contentDescription = description }) {
        Box(Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surfaceVariant)) {
            if (a.thumbnailPath != null) AsyncImage(model = File(a.thumbnailPath), contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
            Row(Modifier.align(Alignment.TopEnd).padding(6.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                if (a.isFavorite) Text("★", Modifier.background(androidx.compose.ui.graphics.Color.White.copy(alpha = 0.85f), RoundedCornerShape(8.dp)).padding(horizontal = 6.dp, vertical = 2.dp))
                if (a.availability != Availability.AVAILABLE) Text("🧺", Modifier.background(androidx.compose.ui.graphics.Color.White.copy(alpha = 0.85f), RoundedCornerShape(8.dp)).padding(horizontal = 6.dp, vertical = 2.dp))
            }
        }
        Text(a.displayName, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
    }
}
