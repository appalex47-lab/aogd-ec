package app.stylemate.ui.profile

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.analysis.WardrobeAnalyzer
import app.stylemate.analysis.WardrobeStats
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class ToolsState(val stats: WardrobeStats? = null, val running: Boolean = false, val done: Int = 0, val total: Int = 0, val message: String? = null)

@HiltViewModel
class WardrobeToolsViewModel @Inject constructor(private val analyzer: WardrobeAnalyzer) : ViewModel() {
    private val _state = MutableStateFlow(ToolsState())
    val state: StateFlow<ToolsState> = _state
    init { refresh() }

    private fun refresh() { viewModelScope.launch { _state.update { it.copy(stats = analyzer.stats()) } } }

    fun analyze() {
        if (_state.value.running) return
        _state.update { it.copy(running = true, done = 0, total = 0, message = null) }
        viewModelScope.launch {
            val summary = runCatching { analyzer.run { d, t -> _state.update { it.copy(done = d, total = t) } } }
            _state.update {
                it.copy(
                    running = false,
                    message = summary.fold(
                        onSuccess = { s ->
                            if (s.analyzed == 0) "Todas tus prendas ya tienen color y estampado."
                            else "Listo: se completaron ${s.updated} de ${s.analyzed} prendas." +
                                if (s.nothingFound > 0) " En ${s.nothingFound} no hubo una sugerencia confiable; puedes llenarlas a mano." else ""
                        },
                        onFailure = { "No se pudo terminar el análisis. Inténtalo de nuevo." },
                    ),
                )
            }
            refresh()
        }
    }
}

@Composable
fun WardrobeToolsSection(vm: WardrobeToolsViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    val st = s.stats
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
            "Detecta en este teléfono el color y el estampado de las prendas que no los tienen. Solo llena campos vacíos, lo marca como sugerido y no envía nada a internet.",
            style = MaterialTheme.typography.bodyMedium,
        )
        if (st != null) {
            Text(
                "${st.withoutColorOrPattern} de ${st.total} prendas sin color o estampado · ${st.withoutType} sin tipo.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Button(onClick = vm::analyze, enabled = !s.running && (st?.withoutColorOrPattern ?: 0) > 0) { Text(if (s.running) "Analizando…" else "Analizar mi armario") }
        if (s.running && s.total > 0) {
            LinearProgressIndicator(progress = { s.done.toFloat() / s.total }, modifier = Modifier.fillMaxWidth())
            Text("${s.done} de ${s.total}", style = MaterialTheme.typography.bodySmall)
        }
        s.message?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary) }
        if ((st?.withoutType ?: 0) > 0) {
            Text(
                "El tipo, el material y el corte se completan prenda por prenda con «Reconocer con IA». Encuentra las que faltan en Armario, con el filtro «Sin tipo».",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
