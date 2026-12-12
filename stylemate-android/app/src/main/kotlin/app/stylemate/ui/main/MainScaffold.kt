package app.stylemate.ui.main

import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.FilterChip
import androidx.compose.runtime.mutableStateOf
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Create
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.ProfileRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.ui.components.EmptyState
import app.stylemate.ui.accessory.AccessoriesScreen
import app.stylemate.ui.profile.ProfileScreen
import app.stylemate.ui.wardrobe.WardrobeScreen
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

private enum class Tab(val label: String, val icon: ImageVector) {
    HOME("Inicio", Icons.Filled.Home),
    WARDROBE("Armario", Icons.Filled.Menu),
    CREATE("Crear outfit", Icons.Filled.Create),
    OUTFITS("Mis outfits", Icons.Filled.Favorite),
    PROFILE("Perfil", Icons.Filled.Person),
}

@HiltViewModel
class HomeViewModel @Inject constructor(wardrobe: WardrobeRepository, profiles: ProfileRepository) : ViewModel() {
    val garmentCount: StateFlow<Int> = wardrobe.observeCount().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)
    val name: StateFlow<String?> = profiles.observeProfile().map { it?.displayName }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
}

/** Barra inferior con los cinco destinos del PRD §4. La pestaña activa sobrevive a la navegación al detalle. */
@Composable
fun MainScaffold(
    onOpenCamera: () -> Unit,
    onNewGarmentFromPhoto: (Uri) -> Unit,
    onOpenGarment: (String) -> Unit,
    onOpenCameraAccessory: () -> Unit,
    onNewAccessoryFromPhoto: (Uri) -> Unit,
    onOpenAccessory: (String) -> Unit,
) {
    var tab by rememberSaveable { mutableIntStateOf(Tab.HOME.ordinal) }
    Scaffold(
        bottomBar = {
            NavigationBar {
                Tab.entries.forEach { t ->
                    NavigationBarItem(
                        selected = tab == t.ordinal,
                        onClick = { tab = t.ordinal },
                        icon = { Icon(t.icon, contentDescription = null) },
                        label = { Text(t.label, maxLines = 1) },
                    )
                }
            }
        },
    ) { padding ->
        val modifier = Modifier.padding(padding).fillMaxSize()
        when (Tab.entries[tab]) {
            Tab.HOME -> HomeScreen(onGoToWardrobe = { tab = Tab.WARDROBE.ordinal }, modifier = modifier)
            Tab.WARDROBE -> {
                var showAccessories by rememberSaveable { mutableStateOf(false) }
                Column(modifier) {
                    Row(Modifier.padding(horizontal = 24.dp, vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = !showAccessories, onClick = { showAccessories = false }, label = { Text("Prendas") })
                        FilterChip(selected = showAccessories, onClick = { showAccessories = true }, label = { Text("Accesorios") })
                    }
                    if (showAccessories) AccessoriesScreen(onOpenCameraAccessory, onNewAccessoryFromPhoto, onOpenAccessory, Modifier.weight(1f))
                    else WardrobeScreen(onOpenCamera, onNewGarmentFromPhoto, onOpenGarment, Modifier.weight(1f))
                }
            }
            Tab.CREATE -> EmptyState(
                "Crear outfit",
                "Aquí podrás elegir tu estado de ánimo y la ocasión para recibir propuestas con tus prendas. Llega en la siguiente fase; primero arma tu armario.",
                modifier,
            )
            Tab.OUTFITS -> EmptyState(
                "Mis outfits",
                "Tus combinaciones guardadas aparecerán aquí cuando exista el generador de outfits.",
                modifier,
            )
            Tab.PROFILE -> ProfileScreen(modifier)
        }
    }
}

@Composable
private fun HomeScreen(onGoToWardrobe: () -> Unit, modifier: Modifier, vm: HomeViewModel = hiltViewModel()) {
    val count by vm.garmentCount.collectAsStateWithLifecycle()
    val name by vm.name.collectAsStateWithLifecycle()
    Column(modifier.verticalScroll(rememberScrollState()).padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(if (name != null) "Hola, $name" else "Hola", style = MaterialTheme.typography.displaySmall)
        Spacer(Modifier.height(4.dp))
        if (count == 0) {
            Text("Tu armario está vacío", style = MaterialTheme.typography.titleLarge)
            Text("Empieza fotografiando tu primera prenda. Se guarda solo en tu teléfono.", style = MaterialTheme.typography.bodyLarge)
        } else {
            Text("Tienes $count ${if (count == 1) "prenda registrada" else "prendas registradas"}", style = MaterialTheme.typography.titleLarge)
            Text(
                "El generador de outfits llega en la siguiente fase. Mientras tanto, entre más completo esté tu armario, mejores serán las propuestas.",
                style = MaterialTheme.typography.bodyLarge,
            )
        }
        Button(onClick = onGoToWardrobe) { Text(if (count == 0) "Agregar mi primera prenda" else "Ver mi armario") }
    }
}
