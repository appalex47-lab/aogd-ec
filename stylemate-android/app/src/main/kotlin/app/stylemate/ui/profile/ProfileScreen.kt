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
import app.stylemate.core.model.HairHabit
import app.stylemate.core.model.HairLength
import app.stylemate.core.model.HairTexture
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
    val hairLength: HairLength? = null,
    val hairTexture: HairTexture? = null,
    val hairHabit: HairHabit? = null,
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
                hairLength = p.hairLength, hairTexture = p.hairTexture, hairHabit = p.hairHabit,
            )
        }
    }

    fun setHairLength(v: HairLength?) = edit { it.copy(hairLength = v) }
    fun setHairTexture(v: HairTexture?) = edit { it.copy(hairTexture = v) }
    fun setHairHabit(v: HairHabit?) = edit { it.copy(hairHabit = v) }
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
                        favoriteColors = s.favorites, avoidedColors = s.avoided,
                        hairLength = s.hairLength, hairTexture = s.hairTexture, hairHabit = s.hairHabit, updatedAt = System.currentTimeMillis(),
                    )
                )
            }.onSuccess { _state.update { it.copy(saved = true) } }
                .onFailure { _state.update { it.copy(error = "No pudimos guardar los cambios.") } }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileScreen(modifier: Modifier = Modifier, onOpenReview: () -> Unit = {}, onOpenTrends: () -> Unit = {}, onOpenPersonalColor: () -> Unit = {}, vm: ProfileViewModel = hiltViewModel()) {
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
        Text("Define qué prendas te proponemos. Con \"tradicionalmente masculinas\" no se sugieren faldas, vestidos, blusas ni tacones, aunque los tengas registrados. Puedes registrar cualquier prenda, y cambiar esto cuando quieras.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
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

        SectionTitle("Mi cabello (opcional)")
        Text("Sirve solo para sugerirte peinados que sean viables. Nunca se deduce de tus fotos.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
        Text("Largo", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            HairLength.entries.forEach { o -> FilterChip(selected = s.hairLength == o, onClick = { vm.setHairLength(if (s.hairLength == o) null else o) }, label = { Text(o.labelEs) }) }
        }
        Text("Textura", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            HairTexture.entries.forEach { o -> FilterChip(selected = s.hairTexture == o, onClick = { vm.setHairTexture(if (s.hairTexture == o) null else o) }, label = { Text(o.labelEs) }) }
        }
        Text("Cómo lo llevas normalmente", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            HairHabit.entries.forEach { o -> FilterChip(selected = s.hairHabit == o, onClick = { vm.setHairHabit(if (s.hairHabit == o) null else o) }, label = { Text(o.labelEs) }) }
        }

        SectionTitle("Mi armario")
        WardrobeToolsSection()

        SectionTitle("Tendencias")
        Text("Elige las tendencias que te gustan y las usaremos como un pequeño empujón al armar tus outfits con la ropa que ya tienes.", style = MaterialTheme.typography.bodyMedium)
        androidx.compose.material3.OutlinedButton(onClick = onOpenTrends, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Ver tendencias") }

        SectionTitle("Mi color personal (opcional)")
        Text("Analiza tu foto en el teléfono para sugerirte una paleta. La foto no se guarda ni se envía; es una orientación estética provisional, no un diagnóstico.", style = MaterialTheme.typography.bodyMedium)
        androidx.compose.material3.OutlinedButton(onClick = onOpenPersonalColor, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Abrir mi color personal") }

        SectionTitle("IA opcional (Cohere)")
        AiSection()

        SectionTitle("Privacidad")
        Text(
            "Tus fotos, prendas y perfil se guardan solo en este teléfono. La app no envía fotografías por su cuenta. Lo único que sale del teléfono es, si tú lo activas, tu ubicación aproximada para consultar el clima y, si activas la IA opcional: un texto con el tipo, color y material de las prendas del outfit que pidas explicar, y la imagen reducida de una prenda solo cuando pulses «Reconocer con IA» y aceptes enviarla.",
            style = MaterialTheme.typography.bodyMedium,
        )

        DataSection(onOpenReview = onOpenReview)

        s.error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 12.dp)) }
        Button(onClick = vm::save, enabled = s.canSave, modifier = Modifier.fillMaxWidth().padding(top = 20.dp)) {
            Text(if (s.saved) "Guardado ✓" else "Guardar cambios")
        }
    }
}
