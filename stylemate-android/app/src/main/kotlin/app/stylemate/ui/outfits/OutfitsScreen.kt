package app.stylemate.ui.outfits

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.FeedbackRepository
import app.stylemate.core.data.repo.OutfitRepository
import app.stylemate.core.data.repo.SavedOutfit
import app.stylemate.core.model.engine.FeedbackReason
import app.stylemate.core.model.engine.FeedbackType
import app.stylemate.core.model.engine.Occasion
import app.stylemate.ui.components.EmptyState
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.text.DateFormat
import java.util.Date
import javax.inject.Inject

@HiltViewModel
class OutfitsViewModel @Inject constructor(
    private val repo: OutfitRepository,
    private val feedback: FeedbackRepository,
    private val wardrobe: app.stylemate.core.data.repo.WardrobeRepository,
    private val accessories: app.stylemate.core.data.repo.AccessoryRepository,
    private val catalog: app.stylemate.core.model.SubcategoryCatalog,
) : ViewModel() {
    /** Datos para dibujar un outfit guardado en el maniquí: solo con las prendas que siguen disponibles. */
    data class MannequinData(val pieces: List<app.stylemate.core.model.engine.Piece>, val thumbs: Map<String, String>, val cutouts: Set<String>)
    var mannequin by mutableStateOf<MannequinData?>(null)
        private set
    fun showMannequin(o: SavedOutfit) = viewModelScope.launch { mannequin = loadMannequinData(o, wardrobe, accessories, catalog) }
    fun closeMannequin() { mannequin = null }

    val ratings: StateFlow<Map<String, FeedbackType>> = feedback.observeByOutfit().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyMap())
    fun rate(o: SavedOutfit, type: FeedbackType, reason: FeedbackReason?) = viewModelScope.launch { feedback.rate(o.id, type, reason, System.currentTimeMillis()) }
    fun clearRating(o: SavedOutfit) = viewModelScope.launch { feedback.clear(o.id) }
    val outfits: StateFlow<List<SavedOutfit>?> = repo.observeAll().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    fun favorite(o: SavedOutfit) = viewModelScope.launch { repo.setFavorite(o.id, !o.isFavorite) }
    fun worn(o: SavedOutfit) = viewModelScope.launch { repo.markWorn(o.id, System.currentTimeMillis()) }
    fun delete(o: SavedOutfit) = viewModelScope.launch { repo.delete(o.id) }
}

/** Reúne lo que necesita el diálogo del flat lay para un outfit guardado: solo con las prendas que siguen disponibles. */
suspend fun loadMannequinData(
    o: SavedOutfit,
    wardrobe: app.stylemate.core.data.repo.WardrobeRepository,
    accessories: app.stylemate.core.data.repo.AccessoryRepository,
    catalog: app.stylemate.core.model.SubcategoryCatalog,
): OutfitsViewModel.MannequinData {
    val ids = o.items.filter { it.available }.map { it.itemId }.toSet()
    val gs = wardrobe.allActiveGarments().filter { it.id in ids }
    val accs = accessories.allActive().filter { it.id in ids }
    val order = o.items.map { it.itemId }
    val pieces = (gs.map { app.stylemate.core.model.engine.PieceFactory.fromGarment(it, catalog) } + accs.map(app.stylemate.core.model.engine.PieceFactory::fromAccessory))
        .sortedBy { order.indexOf(it.id) }
    val thumbs = buildMap {
        gs.forEach { g -> g.thumbnail?.let { put(g.id, wardrobe.absolutePath(it.relativePath)) } }
        accs.forEach { a -> a.thumbnail?.let { put(a.id, accessories.absolutePath(it.relativePath)) } }
    }
    return OutfitsViewModel.MannequinData(pieces, thumbs, gs.filter { it.catalogPhoto != null }.map { it.id }.toSet() + accs.filter { it.catalogPhoto != null }.map { it.id })
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OutfitsScreen(modifier: Modifier = Modifier, vm: OutfitsViewModel = hiltViewModel()) {
    val list by vm.outfits.collectAsStateWithLifecycle()
    val ratings by vm.ratings.collectAsStateWithLifecycle()
    var toDelete by remember { mutableStateOf<SavedOutfit?>(null) }
    var askReason by remember { mutableStateOf<Pair<SavedOutfit, FeedbackType>?>(null) }
    val date = remember { DateFormat.getDateInstance(DateFormat.MEDIUM) }
    when {
        list == null -> Column(modifier.fillMaxSize()) {}
        list!!.isEmpty() -> EmptyState("Aún no tienes outfits guardados", "Genera propuestas en la pestaña Crear y guarda las que te gusten.", modifier)
        else -> LazyColumn(modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item { Text("Mis outfits", style = MaterialTheme.typography.headlineMedium) }
            items(list!!, key = { it.id }) { o ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            val occasion = runCatching { Occasion.valueOf(o.occasion).labelEs }.getOrDefault(o.occasion)
                            Text("$occasion · ${qualityLabel(o.quality)}${if (o.isFavorite) " ★" else ""}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                            Text(date.format(Date(o.createdAt)), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                        }
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 8.dp)) {
                            o.items.forEach { PieceThumb(it.thumbnailPath, null, it.label, dimmed = !it.available) }
                        }
                        o.explanation?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                        o.wornAt?.let { Text("Usado el ${date.format(Date(it))}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline) }
                        Text("¿Qué te pareció?", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf(FeedbackType.LOVE, FeedbackType.LIKE, FeedbackType.WOULD_CHANGE, FeedbackType.DISLIKE).forEach { t ->
                                FilterChip(
                                    selected = ratings[o.id] == t,
                                    onClick = {
                                        when {
                                            ratings[o.id] == t -> vm.clearRating(o)
                                            t.value < 0 -> askReason = o to t
                                            else -> vm.rate(o, t, null)
                                        }
                                    },
                                    label = { Text(t.labelEs) },
                                )
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                            OutlinedButton(onClick = { vm.favorite(o) }) { Text(if (o.isFavorite) "Quitar ★" else "★ Favorito") }
                            OutlinedButton(onClick = { vm.worn(o) }) { Text("Lo usé hoy") }
                            TextButton(onClick = { toDelete = o }) { Text("Borrar") }
                        }
                        if (o.items.any { it.available }) OutlinedButton(onClick = { vm.showMannequin(o) }, modifier = Modifier.padding(top = 4.dp)) { Text("Ver en maniquí") }
                    }
                }
            }
        }
    }
    vm.mannequin?.let { m -> MannequinDialog(m.pieces, m.thumbs, m.cutouts, onClose = vm::closeMannequin) }
    askReason?.let { (o, t) ->
        AlertDialog(
            onDismissRequest = { askReason = null },
            title = { Text("¿Qué fue lo que no te convenció?") },
            text = {
                Column {
                    Text("Así aprendo solo lo que importa. Puedes saltarlo.", style = MaterialTheme.typography.bodyMedium)
                    FeedbackReason.entries.forEach { r ->
                        TextButton(onClick = { vm.rate(o, t, r); askReason = null }) { Text(r.labelEs) }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { vm.rate(o, t, null); askReason = null }) { Text("Saltar") } },
            dismissButton = { TextButton(onClick = { askReason = null }) { Text("Cancelar") } },
        )
    }
    toDelete?.let { o ->
        AlertDialog(
            onDismissRequest = { toDelete = null },
            title = { Text("¿Borrar este outfit?") },
            text = { Text("Tus prendas no se borran.") },
            confirmButton = { TextButton(onClick = { vm.delete(o); toDelete = null }) { Text("Borrar") } },
            dismissButton = { TextButton(onClick = { toDelete = null }) { Text("Cancelar") } },
        )
    }
}
