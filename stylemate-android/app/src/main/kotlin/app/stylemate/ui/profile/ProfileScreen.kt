package app.stylemate.ui.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import app.stylemate.ui.components.ColorPalette
import app.stylemate.ui.components.SectionTitle
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class ProfileUiState(
    val loaded: Boolean = false,
    val original: UserProfile? = null,
    val name: String = "",
    val clothingProfile: ClothingProfile = ClothingProfile.NO_PREFERENCE,
    val styles: Set<StyleCode> = emptySet(),
    val favorites: Set<Int> = emptySet(),
    val avoided: Set<Int> = emptySet(),
    val saved: Boolean = false,
    val error: String? = null,
) {
    val canSave: Boolean get() = loaded && styles.isNotEmpty()
}

@HiltViewModel
class ProfileViewModel @Inject constructor(private val repo: ProfileRepository) : ViewModel() {
    private val _state = MutableStateFlow(ProfileUiState())
    val state: StateFlow<ProfileUiState> = _state

    init {
        viewModelScope.launch {
            val p = repo.getProfile()
            _state.value = if (p == null) ProfileUiState(loaded = false) else ProfileUiState(
                loaded = true, original = p, name = p.displayName.orEmpty(), clothingProfile = p.clothingProfile,
                styles = p.styles, favorites = p.favoriteColors, avoided = p.avoidedColors,
            )
        }
    }

    fun setName(v: String) = edit { it.copy(name = v) }
    fun setClothing(v: ClothingProfile) = edit { it.copy(clothingProfile = v) }
    fun toggleStyle(s: StyleCode) = edit { it.copy(styles = if (s in it.styles) it.styles - s else it.styles + s) }

    /** Un color no puede estar a la vez en favoritos y evitados: elegirlo en una lista lo quita de la otra. */
    fun toggleFavorite(rgb: Int) = edit {
        if (rgb in it.favorites) it.copy(favorites = it.favorites - rgb) else it.copy(favorites = it.favorites + rgb, avoided = it.avoided - rgb)
    }
    fun toggleAvoided(rgb: Int) = edit {
        if (rgb in it.avoided) it.copy(avoided = it.avoided - rgb) else it.copy(avoided = it.avoided + rgb, favorites = it.favorites - rgb)
    }

    private fun edit(change: (ProfileUiState) -> ProfileUiState) = _state.update { change(it).copy(saved = false, error = null) }

    fun save() {
        val s = _state.value
        val original = s.original ?: return
        if (!s.canSave) return
        viewModelScope.launch {
            runCatching {
                repo.save(
                    original.copy(
                        displayName = s.name.trim().ifEmpty { null }, clothingProfile = s.clothingProfile, styles = s.styles,
                        favoriteColors = s.favorites, avoidedColors = s.avoided, updatedAt = System.currentTimeMillis(),
                    )
                )
            }.onSuccess { _state.update { it.copy(saved = true) } }
                .onFailure { _state.update { it.copy(error = "No pudimos guardar los cambios.") } }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileScreen(modifier: Modifier = Modifier, vm: ProfileViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    Column(modifier.verticalScroll(rememberScrollState()).padding(24.dp)) {
        Text("Mi perfil", style = MaterialTheme.typography.headlineMedium)
        OutlinedTextField(s.name, vm::setName, label = { Text("Nombre o alias (opcional)") }, singleLine = true, modifier = Modifier.fillMaxWidth().padding(top = 12.dp))

        SectionTitle("Estilos")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            StyleCode.entries.forEach { st -> FilterChip(selected = st in s.styles, onClick = { vm.toggleStyle(st) }, label = { Text(st.labelEs) }) }
        }
        if (s.styles.isEmpty()) Text("Elige al menos un estilo.", color = MaterialTheme.colorScheme.error)

        SectionTitle("Perfil de vestimenta")
        Text("Solo ajusta qué te sugerimos primero; nunca limita las prendas que puedes registrar.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
        ClothingProfile.entries.forEach { option ->
            Row(
                Modifier.fillMaxWidth().selectable(s.clothingProfile == option, onClick = { vm.setClothing(option) }, role = Role.RadioButton).padding(vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                RadioButton(selected = s.clothingProfile == option, onClick = null)
                Text(option.labelEs, modifier = Modifier.padding(start = 12.dp))
            }
        }

        SectionTitle("Colores que me gustan")
        ColorPalette(selected = s.favorites, onToggle = vm::toggleFavorite)
        SectionTitle("Colores que prefiero evitar")
        Text("Las propuestas respetarán siempre esta lista.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
        ColorPalette(selected = s.avoided, onToggle = vm::toggleAvoided, modifier = Modifier.padding(top = 8.dp))

        SectionTitle("Privacidad")
        Text(
            "Tus fotos, prendas y perfil se guardan solo en este teléfono. En esta versión la app no envía fotografías a ningún servicio externo.",
            style = MaterialTheme.typography.bodyMedium,
        )

        DataSection()

        s.error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 12.dp)) }
        Button(onClick = vm::save, enabled = s.canSave, modifier = Modifier.fillMaxWidth().padding(top = 20.dp)) {
            Text(if (s.saved) "Guardado ✓" else "Guardar cambios")
        }
    }
}
