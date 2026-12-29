package app.stylemate.ui.trends

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.engine.PieceFactory
import app.stylemate.core.model.engine.Trend
import app.stylemate.core.model.engine.TrendCatalog
import app.stylemate.core.model.engine.TrendMatcher
import app.stylemate.di.SettingsStore
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import javax.inject.Inject

data class TrendRow(val trend: Trend, val selected: Boolean, val myPieces: Int)
data class TrendsState(
    val url: String = "", val version: String = "", val updated: String = "", val downloaded: Boolean = false, val checking: Boolean = false, val message: String? = null,
    val note: String = "", val rows: List<TrendRow> = emptyList(), val loaded: Boolean = false, val totalPieces: Int = 0)

@HiltViewModel
class TrendsViewModel @Inject constructor(
    private val wardrobe: WardrobeRepository,
    private val accessories: AccessoryRepository,
    private val catalog: SubcategoryCatalog,
    private val settings: SettingsStore,
    private val store: app.stylemate.di.TrendStore,
) : ViewModel() {
    private var trends: TrendCatalog = store.current()
    private val _state = MutableStateFlow(TrendsState())
    val state: StateFlow<TrendsState> = _state
    private var pieces = emptyList<app.stylemate.core.model.engine.Piece>()
    private var selected = emptySet<String>()

    init {
        viewModelScope.launch {
            pieces = wardrobe.allActiveGarments().map { PieceFactory.fromGarment(it, catalog) } + accessories.allActive().map(PieceFactory::fromAccessory)
            _state.update { it.copy(url = settings.trendsUrl.first()) }
            settings.selectedTrends.collect { selected = it; publish() }
        }
    }

    private fun publish() {
        val rows = trends.active(LocalDate.now()).map { t ->
            TrendRow(t, t.id in selected, pieces.count { TrendMatcher.pieceScore(it, t) >= 0.5 })
        }.sortedWith(compareBy({ it.trend.isEvergreen }, { -it.myPieces }))
        _state.update { it.copy(version = trends.version, updated = trends.updated, downloaded = store.isDownloaded, note = trends.statusNote, rows = rows, loaded = true, totalPieces = pieces.size) }
    }

    fun setUrl(v: String) { _state.update { it.copy(url = v) }; viewModelScope.launch { settings.setTrendsUrl(v) } }

    fun checkUpdate() {
        val s = _state.value
        if (s.checking) return
        _state.update { it.copy(checking = true, message = null) }
        viewModelScope.launch {
            val msg = when (val r = store.check(s.url)) {
                is app.stylemate.di.TrendUpdate.Updated -> { trends = store.current(); publish(); "Catálogo actualizado: ${r.from} → ${r.to}." }
                is app.stylemate.di.TrendUpdate.UpToDate -> "Ya tienes la versión más reciente (${r.version})."
                is app.stylemate.di.TrendUpdate.Failed -> r.reason
            }
            _state.update { it.copy(checking = false, message = msg) }
        }
    }

    fun useBundled() { store.reset(); trends = store.current(); publish(); _state.update { it.copy(message = "Volviste al catálogo incluido en la app.") } }

    fun toggle(id: String) { viewModelScope.launch { settings.toggleTrend(id) } }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun TrendsScreen(onBack: () -> Unit, vm: TrendsViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    Scaffold(topBar = { TopAppBar(title = { Text("Tendencias") }, navigationIcon = { TextButton(onBack) { Text("‹ Atrás") } }) }) { pad ->
        LazyColumn(Modifier.padding(pad).padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(vertical = 12.dp)) {
            item {
                Text(
                    "Marca las que te gusten. Las usamos solo como un pequeño empujón: nunca reemplazan tus colores, tu estilo ni las reglas de combinación. Sin ninguna marcada, no cambia nada.",
                    style = MaterialTheme.typography.bodyMedium,
                )
                if (s.note.isNotBlank()) Text(s.note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 6.dp))
            }
            item { UpdateCard(s, vm) }
            items(s.rows, key = { it.trend.id }) { r -> TrendCard(r, onToggle = { vm.toggle(r.trend.id) }) }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TrendCard(r: TrendRow, onToggle: () -> Unit) {
    val t = r.trend
    val uri = LocalUriHandler.current
    Card(Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = if (r.selected) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surfaceVariant)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(t.nameEs, style = MaterialTheme.typography.titleMedium)
                    Text(
                        if (t.isEvergreen) "Siempre vigente" else "Vigente hasta ${t.validTo}",
                        style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                FilterChip(selected = r.selected, onClick = onToggle, label = { Text(if (r.selected) "Me gusta" else "Seguir") })
            }
            Text(t.summaryEs, style = MaterialTheme.typography.bodyMedium)
            if (t.colors.isNotEmpty()) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                t.colors.forEach { c ->
                    Box(Modifier.size(28.dp).clip(CircleShape).background(Color(0xFF000000.toInt() or c.value)).semantics { contentDescription = c.name })
                }
            }
            Text(
                if (r.myPieces == 0) "Ninguna de tus prendas encaja todavía." else "${r.myPieces} ${if (r.myPieces == 1) "prenda tuya encaja" else "prendas tuyas encajan"}.",
                style = MaterialTheme.typography.bodySmall,
            )
            Text(
                if (t.isReviewed) "Revisada por estilista" else "Borrador: sin revisión de estilista",
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            t.sources.forEach { src ->
                TextButton(onClick = { uri.openUri(src.url) }, contentPadding = PaddingValues(0.dp)) { Text("Fuente: ${src.title}", style = MaterialTheme.typography.labelSmall) }
            }
        }
    }
}

@Composable
private fun UpdateCard(s: TrendsState, vm: TrendsViewModel) {
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Catálogo de tendencias", style = MaterialTheme.typography.titleMedium)
            Text(
                "Versión ${s.version} · ${s.updated} · " + if (s.downloaded) "actualizado desde internet" else "incluido en la app",
                style = MaterialTheme.typography.bodySmall,
            )
            OutlinedTextField(
                s.url, vm::setUrl, label = { Text("Dirección del catálogo (https://…)") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                supportingText = { Text("Opcional. Solo se descarga cuando pulsas el botón, y no se envía ningún dato tuyo. Se rechaza el archivo completo si algo no cumple las reglas.") },
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = vm::checkUpdate, enabled = s.url.isNotBlank() && !s.checking) { Text(if (s.checking) "Buscando…" else "Buscar actualización") }
                if (s.downloaded) OutlinedButton(onClick = vm::useBundled) { Text("Usar el de la app") }
            }
            s.message?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary) }
        }
    }
}
