package app.stylemate.ui.profile

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.ai.AiKeyStore
import app.stylemate.core.model.engine.CohereProtocol
import app.stylemate.di.SettingsStore
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class AiUiState(val enabled: Boolean = false, val hasKey: Boolean = false, val model: String = "", val message: String? = null)

@HiltViewModel
class AiSettingsViewModel @Inject constructor(private val settings: SettingsStore, private val keys: AiKeyStore) : ViewModel() {
    private val _state = MutableStateFlow(AiUiState())
    val state: StateFlow<AiUiState> = _state
    init { viewModelScope.launch { _state.update { it.copy(enabled = settings.aiEnabled.first(), hasKey = keys.has(), model = settings.aiModel.first()) } } }

    fun setEnabled(v: Boolean) { _state.update { it.copy(enabled = v) }; viewModelScope.launch { settings.setAiEnabled(v) } }
    fun setModel(v: String) { _state.update { it.copy(model = v) }; viewModelScope.launch { settings.setAiModel(v) } }
    fun saveKey(k: String) {
        val clean = k.trim()
        if (clean.length < 20 || clean.any { it.isWhitespace() }) { _state.update { it.copy(message = "Esa clave no parece válida. Cópiala completa, sin espacios.") }; return }
        runCatching { keys.save(clean) }
            .onSuccess { _state.update { it.copy(hasKey = true, message = "Clave guardada cifrada en este teléfono.") } }
            .onFailure { _state.update { it.copy(message = "No se pudo guardar la clave en este teléfono.") } }
    }
    fun deleteKey() { keys.clear(); _state.update { it.copy(hasKey = false, enabled = false, message = "Clave borrada.") }; viewModelScope.launch { settings.setAiEnabled(false) } }
}

@Composable
fun AiSection(vm: AiSettingsViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    var key by remember { mutableStateOf("") }
    var consent by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
            "Con una clave de Cohere (tuya), la app puede explicarte con palabras por qué un outfit funciona. Es opcional y está apagado.",
            style = MaterialTheme.typography.bodyMedium,
        )
        Text(
            "Cuando pulses «Explicar con IA» se envía solo texto: tipo, color, estampado y material de las prendas, la ocasión y el clima. Nunca fotos, nombres que tú escribiste, notas, ubicación ni tu perfil. La clave gratuita de prueba de Cohere es para uso no comercial y tiene límites.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (!s.hasKey) {
            OutlinedTextField(
                key, { key = it }, label = { Text("Clave de Cohere") }, singleLine = true, visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier.fillMaxWidth(),
                supportingText = { Text("Se guarda cifrada en este teléfono. No se muestra de nuevo ni se incluye en respaldos.") },
            )
            Button(onClick = { vm.saveKey(key); key = "" }, enabled = key.isNotBlank()) { Text("Guardar clave") }
        } else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Clave guardada ✓", Modifier.weight(1f))
                OutlinedButton(onClick = vm::deleteKey) { Text("Borrar clave") }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Usar IA al armar outfits", Modifier.weight(1f))
                Switch(checked = s.enabled, onCheckedChange = { if (it) consent = true else vm.setEnabled(false) })
            }
            OutlinedTextField(
                s.model, vm::setModel, label = { Text("Modelo (opcional)") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                supportingText = { Text("Vacío = ${CohereProtocol.DEFAULT_MODEL}. Cámbialo si Cohere retira ese modelo.") },
            )
        }
        s.message?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary) }
    }
    if (consent) AlertDialog(
        onDismissRequest = { consent = false },
        title = { Text("¿Activar la IA?") },
        text = { Text("Solo cuando pulses «Explicar con IA» se enviará a Cohere un texto con el tipo, color, estampado y material de las prendas de ese outfit, la ocasión y el clima. No se envían fotos ni datos personales. Puedes apagarla cuando quieras.") },
        confirmButton = { TextButton(onClick = { consent = false; vm.setEnabled(true) }) { Text("Activar") } },
        dismissButton = { TextButton(onClick = { consent = false }) { Text("Ahora no") } },
    )
}
