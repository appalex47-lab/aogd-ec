package app.stylemate.ui.onboarding

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.ProfileRepository
import app.stylemate.core.model.ClothingProfile
import app.stylemate.core.model.StyleCode
import app.stylemate.core.model.UserProfile
import app.stylemate.di.SettingsStore
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID
import javax.inject.Inject

data class OnboardingState(
    val name: String = "",
    val styles: Set<StyleCode> = emptySet(),
    val clothingProfile: ClothingProfile? = null,
    val saving: Boolean = false,
    val error: String? = null,
)

@HiltViewModel
class OnboardingViewModel @Inject constructor(
    private val profiles: ProfileRepository,
    private val settings: SettingsStore,
) : ViewModel() {
    private val _state = MutableStateFlow(OnboardingState())
    val state: StateFlow<OnboardingState> = _state

    fun setName(v: String) = _state.update { it.copy(name = v) }
    fun toggleStyle(s: StyleCode) = _state.update { it.copy(styles = if (s in it.styles) it.styles - s else it.styles + s) }
    fun setClothingProfile(p: ClothingProfile) = _state.update { it.copy(clothingProfile = p) }

    fun finish() {
        val s = _state.value
        val clothing = s.clothingProfile ?: return
        if (s.styles.isEmpty()) return
        _state.update { it.copy(saving = true, error = null) }
        viewModelScope.launch {
            val now = System.currentTimeMillis()
            runCatching {
                profiles.save(
                    UserProfile(
                        id = UUID.randomUUID().toString(),
                        displayName = s.name.trim().ifEmpty { null },
                        clothingProfile = clothing,
                        styles = s.styles,
                        createdAt = now,
                        updatedAt = now,
                    )
                )
                settings.setOnboardingCompleted(true)
            }.onFailure { e -> _state.update { it.copy(saving = false, error = "No pudimos guardar tu perfil. Inténtalo de nuevo.") } }
        }
    }
}

/**
 * Onboarding reducido de la Fase 1 (UX/UI F-01): bienvenida y alias, estilos (obligatorio ≥ 1) y perfil de
 * vestimenta (obligatorio). Las pantallas de explicación y permisos llegan con el prototipo validado.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingScreen(vm: OnboardingViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    var step by rememberSaveable { mutableIntStateOf(0) }

    Column(
        Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        when (step) {
            0 -> {
                Spacer(Modifier.height(48.dp))
                Text("StyleMate AI", style = MaterialTheme.typography.displaySmall)
                Text("Tu armario. Tu estilo. Tu asesor personal.", style = MaterialTheme.typography.titleLarge)
                Text(
                    "Fotografía tu ropa y guárdala en tu teléfono. Tus fotos se quedan aquí: no se envían a ningún servicio.",
                    style = MaterialTheme.typography.bodyLarge,
                )
                OutlinedTextField(
                    value = state.name, onValueChange = vm::setName, singleLine = true,
                    label = { Text("¿Cómo te llamamos? (opcional)") }, modifier = Modifier.fillMaxWidth(),
                )
                Button(onClick = { step = 1 }, modifier = Modifier.fillMaxWidth()) { Text("Comenzar") }
            }
            1 -> {
                Text("¿Qué estilos te gustan?", style = MaterialTheme.typography.headlineMedium)
                Text("Elige al menos uno. Puedes cambiarlos cuando quieras.", style = MaterialTheme.typography.bodyMedium)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    StyleCode.entries.forEach { style ->
                        FilterChip(selected = style in state.styles, onClick = { vm.toggleStyle(style) }, label = { Text(style.labelEs) })
                    }
                }
                if (state.styles.isEmpty()) Text("Elige al menos un estilo", color = MaterialTheme.colorScheme.outline)
                else Text("${state.styles.size} elegidos", color = MaterialTheme.colorScheme.outline)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    TextButton(onClick = { step = 0 }) { Text("Atrás") }
                    Button(onClick = { step = 2 }, enabled = state.styles.isNotEmpty(), modifier = Modifier.weight(1f)) { Text("Continuar") }
                }
            }
            else -> {
                Text("Tu perfil de vestimenta", style = MaterialTheme.typography.headlineMedium)
                Text(
                    "Define qué prendas te proponemos. Puedes registrar cualquier prenda y cambiarlo después en Perfil.",
                    style = MaterialTheme.typography.bodyMedium,
                )
                ClothingProfile.entries.forEach { option ->
                    Row(
                        Modifier.fillMaxWidth().selectable(state.clothingProfile == option, onClick = { vm.setClothingProfile(option) }, role = Role.RadioButton)
                            .padding(vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        RadioButton(selected = state.clothingProfile == option, onClick = null)
                        Text(option.labelEs, modifier = Modifier.padding(start = 12.dp))
                    }
                }
                state.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    TextButton(onClick = { step = 1 }) { Text("Atrás") }
                    Button(onClick = vm::finish, enabled = state.clothingProfile != null && !state.saving, modifier = Modifier.weight(1f)) {
                        Text(if (state.saving) "Guardando…" else "Entrar a mi armario")
                    }
                }
            }
        }
    }
}
