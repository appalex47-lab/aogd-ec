package app.stylemate.ui.batch

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.batch.BatchItem
import app.stylemate.batch.BatchQueue
import app.stylemate.batch.BatchStatus
import app.stylemate.core.model.GarmentCategory
import app.stylemate.ui.theme.Ivory
import coil.compose.AsyncImage
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class BatchViewModel @Inject constructor(private val queue: BatchQueue) : ViewModel() {
    val items: StateFlow<List<BatchItem>> = queue.items
    private val _message = MutableStateFlow<String?>(null)
    val message: StateFlow<String?> = _message
    private val _saving = MutableStateFlow(false)
    val saving: StateFlow<Boolean> = _saving

    fun add(uris: List<android.net.Uri>) = queue.add(uris)
    fun setCategory(id: String, c: GarmentCategory?) = queue.setCategory(id, c)
    fun setAccessory(id: String, c: app.stylemate.core.model.AccessoryCategory?) = queue.setAccessory(id, c)
    fun setCategoryForMissing(c: GarmentCategory) = queue.setCategoryForMissing(c)
    fun setUseCutout(id: String, v: Boolean) = queue.setUseCutout(id, v)
    fun remove(id: String) = queue.remove(id)
    fun clear() = queue.clear()
    fun saveReady() {
        if (_saving.value) return
        _saving.value = true
        viewModelScope.launch {
            val (ok, bad) = queue.saveReady()
            _message.update { buildString { append("Se guardaron $ok ${if (ok == 1) "pieza" else "piezas"}."); if (bad > 0) append(" $bad no se pudieron guardar.") } }
            _saving.value = false
        }
    }
    fun messageShown() { _message.value = null }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BatchScreen(onBack: () -> Unit, vm: BatchViewModel = hiltViewModel()) {
    val items by vm.items.collectAsStateWithLifecycle()
    val saving by vm.saving.collectAsStateWithLifecycle()
    val message by vm.message.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(message) { message?.let { snackbar.showSnackbar(it); vm.messageShown() } }

    val processing = items.count { it.status == BatchStatus.QUEUED || it.status == BatchStatus.PROCESSING }
    val saveable = items.count { it.saveable }
    val missingCategory = items.count { it.category == null && it.accessory == null && it.status != BatchStatus.FAILED }
    var confirmClear by remember { mutableStateOf(false) }

    Scaffold(
        topBar = { TopAppBar(title = { Text("Agregar varias") }, navigationIcon = { TextButton(onBack) { Text("‹ Atrás") } }) },
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            if (items.isNotEmpty()) Surface(tonalElevation = 3.dp) {
                Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (missingCategory > 0) Text("A $missingCategory ${if (missingCategory == 1) "foto le falta" else "fotos les falta"} la categoría. Es lo único obligatorio.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                    Button(onClick = vm::saveReady, enabled = saveable > 0 && !saving, modifier = Modifier.fillMaxWidth()) {
                        Text(if (saving) "Guardando…" else "Guardar $saveable ${if (saveable == 1) "pieza" else "piezas"}")
                    }
                }
            }
        },
    ) { pad ->
        if (items.isEmpty()) {
            Box(Modifier.padding(pad).fillMaxSize().padding(32.dp), contentAlignment = Alignment.Center) {
                Text("No hay fotos en la bandeja. En Armario elige \"Agregar varias de la galería\".", style = MaterialTheme.typography.bodyLarge)
            }
        } else LazyColumn(Modifier.padding(pad).fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (processing > 0) Row(verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(Modifier.height(18.dp), strokeWidth = 2.dp)
                        Text("  Procesando… faltan $processing. Se hace en tu teléfono; puedes ir poniendo categorías.", style = MaterialTheme.typography.bodySmall)
                    } else Text("Listo. Elige la categoría de cada foto y guarda. El resto de los datos lo completas después.", style = MaterialTheme.typography.bodyMedium)
                    if (missingCategory > 1) {
                        Text("Poner la misma categoría a las que faltan:", style = MaterialTheme.typography.labelLarge)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(GarmentCategory.entries.toList()) { c -> AssistChip(onClick = { vm.setCategoryForMissing(c) }, label = { Text(c.labelEs) }) }
                        }
                    }
                    TextButton(onClick = { confirmClear = true }) { Text("Vaciar la bandeja") }
                }
            }
            items(items, key = { it.id }) { item -> BatchRow(item, vm) }
        }
    }
    if (confirmClear) AlertDialog(
        onDismissRequest = { confirmClear = false },
        title = { Text("¿Vaciar la bandeja?") },
        text = { Text("Se descartan las fotos que no hayas guardado. Tus prendas guardadas no se tocan.") },
        confirmButton = { TextButton({ vm.clear(); confirmClear = false }) { Text("Vaciar") } },
        dismissButton = { TextButton({ confirmClear = false }) { Text("Cancelar") } },
    )
}

@Composable
private fun BatchRow(item: BatchItem, vm: BatchViewModel) {
    Card(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.size(88.dp).clip(RoundedCornerShape(12.dp)).background(Ivory), contentAlignment = Alignment.Center) {
                if (item.status == BatchStatus.QUEUED || item.status == BatchStatus.PROCESSING) CircularProgressIndicator(Modifier.size(28.dp), strokeWidth = 2.dp)
                else AsyncImage(model = item.preview, contentDescription = "Foto", contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(item.status.label, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f),
                        color = when (item.status) { BatchStatus.FAILED -> MaterialTheme.colorScheme.error; BatchStatus.CHECK, BatchStatus.NO_CUTOUT -> MaterialTheme.colorScheme.tertiary; else -> MaterialTheme.colorScheme.onSurface })
                    TextButton(onClick = { vm.remove(item.id) }) { Text("Quitar") }
                }
                if (item.note != null && item.status != BatchStatus.READY) Text(item.note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                if (item.status != BatchStatus.FAILED && item.status != BatchStatus.QUEUED && item.status != BatchStatus.PROCESSING) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(GarmentCategory.entries.toList()) { c ->
                            FilterChip(selected = item.category == c, onClick = { vm.setCategory(item.id, if (item.category == c) null else c) }, label = { Text(c.labelEs) })
                        }
                    }
                    Text("O es un accesorio:", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.outline)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(app.stylemate.core.model.AccessoryCategory.entries.toList()) { c ->
                            FilterChip(selected = item.accessory == c, onClick = { vm.setAccessory(item.id, if (item.accessory == c) null else c) }, label = { Text(c.labelEs) })
                        }
                    }
                    if (item.hasCutout) TextButton(onClick = { vm.setUseCutout(item.id, !item.useCutout) }) { Text(if (item.useCutout) "Usar la foto original" else "Usar el recorte") }
                }
            }
        }
    }
}
