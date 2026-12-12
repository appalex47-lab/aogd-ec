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
import androidx.compose.runtime.remember
import androidx.compose.foundation.layout.fillMaxWidth
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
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
import app.stylemate.ui.create.CreateScreen
import app.stylemate.ui.outfits.OutfitsScreen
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

data class HomeWeather(
    val reading: app.stylemate.core.model.engine.Weather? = null,
    val at: Long = 0,
    val busy: Boolean = false,
    val error: String? = null,
    val askConsent: Boolean = false,
    val askPermission: Boolean = false,
    val declined: Boolean = false,
)

@HiltViewModel
class HomeViewModel @Inject constructor(
    wardrobe: WardrobeRepository, profiles: ProfileRepository,
    private val weatherService: app.stylemate.core.data.weather.WeatherService,
    private val settings: app.stylemate.di.SettingsStore,
) : ViewModel() {
    val garmentCount: StateFlow<Int> = wardrobe.observeCount().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), 0)
    val name: StateFlow<String?> = profiles.observeProfile().map { it?.displayName }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    private val _weather = kotlinx.coroutines.flow.MutableStateFlow(HomeWeather())
    val weather: StateFlow<HomeWeather> = _weather

    /** Al abrir Inicio: solo lee el clima si ya hay consentimiento y permiso; no pide nada por sí solo. */
    fun loadIfReady() {
        val st = _weather.value
        if (st.reading != null || st.busy || st.declined) return
        viewModelScope.launch { if (settings.weatherConsent.first() && weatherService.hasLocationPermission()) fetch() }
    }

    /** Botón del usuario: pide consentimiento y permiso la primera vez. */
    fun enable() {
        _weather.update { it.copy(declined = false, error = null) }
        viewModelScope.launch {
            when {
                !settings.weatherConsent.first() -> _weather.update { it.copy(askConsent = true) }
                !weatherService.hasLocationPermission() -> _weather.update { it.copy(askPermission = true) }
                else -> fetch()
            }
        }
    }
    fun acceptConsent() { viewModelScope.launch { settings.setWeatherConsent(true); _weather.update { it.copy(askConsent = false) }; enable() } }
    fun dismissConsent() = _weather.update { it.copy(askConsent = false) }
    fun permissionLaunched() = _weather.update { it.copy(askPermission = false) }
    fun permissionResult(granted: Boolean) {
        if (granted) viewModelScope.launch { fetch() } else _weather.update { it.copy(error = "Sin el permiso de ubicación no puedo mostrar el clima.") }
    }
    fun hide() = _weather.update { it.copy(reading = null, declined = true, error = null) }

    private suspend fun fetch() {
        _weather.update { it.copy(busy = true, error = null) }
        try {
            val r = weatherService.current()
            _weather.update { it.copy(busy = false, reading = r.weather, at = r.fetchedAt) }
        } catch (e: app.stylemate.core.data.weather.WeatherException) {
            _weather.update { it.copy(busy = false, error = e.message) }
        } catch (e: kotlinx.coroutines.CancellationException) { throw e
        } catch (e: Exception) {
            _weather.update { it.copy(busy = false, error = "No pude leer el clima ahora. Intenta de nuevo en un rato.") }
        }
    }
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
    onOpenReview: () -> Unit,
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
            Tab.HOME -> HomeScreen(onGoToWardrobe = { tab = Tab.WARDROBE.ordinal }, onGoToCreate = { tab = Tab.CREATE.ordinal }, modifier = modifier)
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
            Tab.CREATE -> CreateScreen(modifier)
            Tab.OUTFITS -> OutfitsScreen(modifier)
            Tab.PROFILE -> ProfileScreen(modifier, onOpenReview = onOpenReview)
        }
    }
}

@Composable
private fun HomeScreen(onGoToWardrobe: () -> Unit, onGoToCreate: () -> Unit, modifier: Modifier, vm: HomeViewModel = hiltViewModel()) {
    val count by vm.garmentCount.collectAsStateWithLifecycle()
    val name by vm.name.collectAsStateWithLifecycle()
    Column(modifier.verticalScroll(rememberScrollState()).padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(if (name != null) "Hola, $name" else "Hola", style = MaterialTheme.typography.displaySmall)
        WeatherCard(vm, count > 0, onGoToCreate)
        Spacer(Modifier.height(4.dp))
        if (count == 0) {
            Text("Tu armario está vacío", style = MaterialTheme.typography.titleLarge)
            Text("Empieza fotografiando tu primera prenda. Se guarda solo en tu teléfono.", style = MaterialTheme.typography.bodyLarge)
        } else {
            Text("Tienes $count ${if (count == 1) "prenda registrada" else "prendas registradas"}", style = MaterialTheme.typography.titleLarge)
            Text(
                "Entra a Crear para recibir propuestas con tus prendas. Entre más completo esté tu armario, mejores serán.",
                style = MaterialTheme.typography.bodyLarge,
            )
        }
        Button(onClick = onGoToWardrobe) { Text(if (count == 0) "Agregar mi primera prenda" else "Ver mi armario") }
    }
}

@Composable
private fun WeatherCard(vm: HomeViewModel, canCreate: Boolean, onGoToCreate: () -> Unit) {
    val st by vm.weather.collectAsStateWithLifecycle()
    androidx.compose.runtime.LaunchedEffect(Unit) { vm.loadIfReady() }
    val launcher = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { vm.permissionResult(it) }
    androidx.compose.runtime.LaunchedEffect(st.askPermission) {
        if (st.askPermission) { vm.permissionLaunched(); launcher.launch(android.Manifest.permission.ACCESS_COARSE_LOCATION) }
    }
    if (st.askConsent) {
        androidx.compose.material3.AlertDialog(
            onDismissRequest = vm::dismissConsent,
            title = { Text("Clima de tu ubicación") },
            text = { Text("Para mostrar el clima, la app enviará tu ubicación aproximada (redondeada a unos 10 km) al servicio gratuito Open-Meteo. No se envía nada más: ni fotos, ni prendas, ni tu nombre. No guardamos tu ubicación. Puedes desactivarlo en Perfil.") },
            confirmButton = { androidx.compose.material3.TextButton(onClick = vm::acceptConsent) { Text("Permitir") } },
            dismissButton = { androidx.compose.material3.TextButton(onClick = vm::dismissConsent) { Text("Ahora no") } },
        )
    }
    val w = st.reading
    val summary = remember(w) { w?.let { app.stylemate.core.model.engine.WeatherAdvice.summarize(it) } }
    if (st.declined) return
    androidx.compose.material3.Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            when {
                st.busy -> Text("Leyendo el clima de tu ubicación…", style = MaterialTheme.typography.bodyMedium)
                summary != null && w != null -> {
                    Text("Hoy: ${summary.headline}", style = MaterialTheme.typography.titleLarge)
                    if (w.minC != null && w.maxC != null) Text("Entre ${w.minC!!.toInt()} y ${w.maxC!!.toInt()} °C · lluvia ${(w.rainProbability * 100).toInt()} %", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                    summary.tips.forEach { Text("• $it", style = MaterialTheme.typography.bodyMedium) }
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (canCreate) androidx.compose.material3.TextButton(onClick = onGoToCreate) { Text("Crear outfit para hoy") }
                        androidx.compose.material3.TextButton(onClick = vm::enable) { Text("Actualizar") }
                        androidx.compose.material3.TextButton(onClick = vm::hide) { Text("Ocultar") }
                    }
                }
                else -> {
                    Text("¿Cómo está el clima hoy?", style = MaterialTheme.typography.titleMedium)
                    Text(st.error ?: "Te digo qué esperar y cómo vestir, según tu ubicación aproximada. Se pide permiso solo una vez.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        androidx.compose.material3.Button(onClick = vm::enable) { Text(if (st.error != null) "Reintentar" else "Ver el clima de hoy") }
                        androidx.compose.material3.TextButton(onClick = vm::hide) { Text("Ahora no") }
                    }
                }
            }
        }
    }
}
