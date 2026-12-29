package app.stylemate.ui.create

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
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
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.FeedbackRepository
import app.stylemate.core.data.weather.WeatherException
import app.stylemate.core.data.weather.WeatherService
import app.stylemate.core.model.engine.HairAdvisor
import app.stylemate.core.model.engine.HairInput
import app.stylemate.di.SettingsStore
import kotlinx.coroutines.flow.first
import app.stylemate.core.data.repo.OutfitRepository
import app.stylemate.core.data.repo.ProfileRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.engine.Experimentation
import app.stylemate.core.model.engine.Mood
import app.stylemate.core.model.engine.Occasion
import app.stylemate.core.model.engine.OutfitEngine
import app.stylemate.core.model.engine.Piece
import app.stylemate.core.model.engine.PieceFactory
import app.stylemate.core.model.engine.Proposal
import app.stylemate.core.model.engine.Quality
import app.stylemate.core.model.engine.StyleProfile
import app.stylemate.core.model.engine.StyleRequest
import app.stylemate.core.model.engine.UsageEntry
import app.stylemate.core.model.engine.Weather
import app.stylemate.ui.components.EmptyState
import app.stylemate.ui.components.SectionTitle
import app.stylemate.ui.outfits.PieceThumb
import app.stylemate.ui.outfits.levelLabel
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import javax.inject.Inject

data class CreateUiState(
    val occasion: Occasion = Occasion.EVERYDAY,
    val mood: Mood? = null,
    val experimentation: Experimentation = Experimentation.BALANCED,
    val useWeather: Boolean = false,
    val temperature: Float = 22f,
    val rain: Boolean = false,
    val loading: Boolean = false,
    val generated: Boolean = false,
    val proposals: List<Proposal> = emptyList(),
    val limitations: List<String> = emptyList(),
    val saved: Set<Set<String>> = emptySet(),
    val message: String? = null,
    val thumbs: Map<String, String> = emptyMap(),
    /** Ids de prendas con recorte de fondo transparente (para dibujarlas sobre el maniquí). */
    val cutouts: Set<String> = emptySet(),
    /** Propuesta en la que se está cambiando una pieza, y las alternativas calculadas. */
    val swapping: Proposal? = null,
    val swapPiece: Piece? = null,
    val alternatives: List<Proposal> = emptyList(),
    val showNotRecommended: Boolean = false,
    /** Clima leído automáticamente; `null` = manual. Si el usuario mueve el control, vuelve a manual. */
    val autoWeather: Weather? = null,
    val autoWeatherAt: Long = 0,
    val weatherBusy: Boolean = false,
    /** Ajuste manual escondido por defecto: el clima se lee solo; la barra es el plan B. */
    val showManual: Boolean = false,
    val weatherDeclined: Boolean = false,
    val askConsent: Boolean = false,
    val askPermission: Boolean = false,
    /** Clima realmente usado en las propuestas mostradas (para peinados y avisos). */
    val usedWeather: Weather? = null,
    val hair: HairInput = HairInput(),
    /** Las propuestas incluyen el ajuste por tus calificaciones. */
    val learning: Boolean = false,
    /** IA opcional lista (activada y con clave). Solo entonces aparece el botón. */
    val aiReady: Boolean = false,
    /** Explicación por propuesta: null = cargando, texto, o error. */
    val aiText: Map<Set<String>, AiResult> = emptyMap(),
)

sealed interface AiResult { data object Loading : AiResult; data class Text(val text: String) : AiResult; data class Error(val message: String) : AiResult }

@HiltViewModel
class CreateViewModel @Inject constructor(
    private val wardrobe: WardrobeRepository,
    private val accessories: AccessoryRepository,
    private val profiles: ProfileRepository,
    private val outfits: OutfitRepository,
    private val catalog: SubcategoryCatalog,
    private val feedback: FeedbackRepository,
    private val weatherService: WeatherService,
    private val settings: SettingsStore,
    private val trendStore: app.stylemate.di.TrendStore,
    private val cohere: app.stylemate.ai.CohereClient,
) : ViewModel() {
    private val engine = OutfitEngine()
    private val _state = MutableStateFlow(CreateUiState())
    val state: StateFlow<CreateUiState> = _state

    private var pieces: List<Piece> = emptyList()
    private var styleProfile = StyleProfile()
    private var usage: List<UsageEntry> = emptyList()
    private var lastRequest: StyleRequest? = null
    private var seed = 1L
    private val shown = mutableListOf<Set<String>>()

    fun setOccasion(o: Occasion) = _state.update { it.copy(occasion = o) }
    fun setMood(m: Mood?) = _state.update { it.copy(mood = m) }
    fun setExperimentation(e: Experimentation) = _state.update { it.copy(experimentation = e) }
    fun setUseWeather(v: Boolean) = _state.update { it.copy(useWeather = v) }
    fun setShowManual(v: Boolean) = _state.update { it.copy(showManual = v, useWeather = if (v) true else it.useWeather) }
    fun stopWeather() = _state.update { it.copy(useWeather = false, autoWeather = null, showManual = false, weatherDeclined = true) }

    /** Al abrir la pantalla: si ya hay consentimiento y permiso, lee el clima solo; nunca pide nada sin que el usuario lo toque. */
    fun autoWeatherIfReady() {
        val st = _state.value
        if (st.autoWeather != null || st.weatherBusy || st.weatherDeclined) return
        viewModelScope.launch {
            if (settings.weatherConsent.first() && weatherService.hasLocationPermission()) fetchWeather()
        }
    }
    fun setTemperature(v: Float) = _state.update { it.copy(temperature = v, autoWeather = null) }
    fun setRain(v: Boolean) = _state.update { it.copy(rain = v, autoWeather = null) }

    /** Clima automático: pide consentimiento y permiso la primera vez; la interfaz reacciona a `askConsent`/`askPermission`. */
    fun autoWeather() {
        _state.update { it.copy(weatherDeclined = false) }
        viewModelScope.launch {
            when {
                !settings.weatherConsent.first() -> _state.update { it.copy(askConsent = true) }
                !weatherService.hasLocationPermission() -> _state.update { it.copy(askPermission = true) }
                else -> fetchWeather()
            }
        }
    }
    fun acceptConsent() { viewModelScope.launch { settings.setWeatherConsent(true); _state.update { it.copy(askConsent = false) }; autoWeather() } }
    fun dismissConsent() = _state.update { it.copy(askConsent = false) }
    fun permissionLaunched() = _state.update { it.copy(askPermission = false) }
    fun permissionResult(granted: Boolean) {
        if (granted) viewModelScope.launch { fetchWeather() }
        else _state.update { it.copy(message = "Sin el permiso no puedo leer el clima. Puedes ajustar la temperatura a mano.", showManual = true, useWeather = true) }
    }

    private suspend fun fetchWeather() {
        _state.update { it.copy(weatherBusy = true, message = null) }
        try {
            val r = weatherService.current()
            val ref = r.weather.referenceC ?: 22.0
            _state.update {
                it.copy(
                    weatherBusy = false, useWeather = true, autoWeather = r.weather, autoWeatherAt = r.fetchedAt,
                    temperature = ref.toFloat().coerceIn(0f, 40f), rain = r.weather.rainProbability >= 0.5,
                )
            }
        } catch (e: WeatherException) {
            _state.update { it.copy(weatherBusy = false, message = e.message, showManual = true, useWeather = true) }
        } catch (e: Exception) {
            _state.update { it.copy(weatherBusy = false, message = "No pude leer el clima. Puedes ajustar la temperatura a mano.", showManual = true, useWeather = true) }
        }
    }
    fun setShowNotRecommended(v: Boolean) { _state.update { it.copy(showNotRecommended = v) }; refreshAlternatives() }

    fun refreshAi() {
        viewModelScope.launch {
            val ready = settings.aiEnabled.first()
            _state.update { it.copy(aiReady = ready) }
        }
    }

    fun explainWithAi(p: Proposal) {
        val key = p.pieceIds
        if (_state.value.aiText[key] is AiResult.Loading) return
        _state.update { it.copy(aiText = it.aiText + (key to AiResult.Loading)) }
        viewModelScope.launch {
            val w = _state.value.usedWeather
            val weatherLine = w?.let { x ->
                val t = (x.feelsLikeC ?: x.tempC)?.let { v -> "${kotlin.math.round(v).toInt()} °C" }
                listOfNotNull(t, if (x.rainProbability >= 0.5) "con lluvia" else null, if (x.windKmh >= 30) "viento fuerte" else null).joinToString(", ").ifBlank { null }
            }
            val input = app.stylemate.core.model.engine.AiPrompt.input(p.pieces, catalog, _state.value.occasion.labelEs, weatherLine)
            val reply = cohere.ask(settings.aiModel.first(), input)
            val result = when (reply) {
                is app.stylemate.core.model.engine.CohereProtocol.Reply.Text -> AiResult.Text(reply.text)
                is app.stylemate.core.model.engine.CohereProtocol.Reply.Error -> AiResult.Error(reply.userMessage)
            }
            _state.update { it.copy(aiText = it.aiText + (key to result)) }
        }
    }

    fun generate(regenerate: Boolean = false) {
        if (_state.value.loading) return
        if (!regenerate) { shown.clear(); seed = 1L } else seed++
        _state.update { it.copy(loading = true, message = null) }
        viewModelScope.launch {
            val now = System.currentTimeMillis()
            val garments = wardrobe.allActiveGarments()
            val accs = accessories.allActive()
            val profile = profiles.getProfile()
            usage = outfits.recentUsage(now)
            pieces = garments.map { PieceFactory.fromGarment(it, catalog) } + accs.map(PieceFactory::fromAccessory)
            styleProfile = StyleProfile(profile?.styles.orEmpty(), profile?.favoriteColors.orEmpty(), profile?.avoidedColors.orEmpty(), profile?.clothingProfile ?: app.stylemate.core.model.ClothingProfile.NO_PREFERENCE)
            val thumbs = buildMap {
                garments.forEach { g -> g.thumbnail?.let { put(g.id, wardrobe.absolutePath(it.relativePath)) } }
                accs.forEach { a -> a.thumbnail?.let { put(a.id, accessories.absolutePath(it.relativePath)) } }
            }
            val s = _state.value
            val weatherUsed = when {
                !s.useWeather -> null
                s.autoWeather != null -> s.autoWeather.copy(ageHours = ((now - s.autoWeatherAt) / 3_600_000.0).coerceAtLeast(0.0))
                else -> Weather(feelsLikeC = s.temperature.toDouble(), rainProbability = if (s.rain) 0.7 else 0.0)
            }
            val signals = feedback.signals(now, pieces.associateBy { it.id })
            val request = StyleRequest(
                occasion = s.occasion, mood = s.mood, experimentation = s.experimentation, weather = weatherUsed,
                seed = seed, alreadyShown = shown.toList(), nowMillis = now, signals = signals,
                useProportionRules = true,
                trends = trendStore.current().resolve(settings.selectedTrends.first(), java.time.LocalDate.now()),
            )
            lastRequest = request
            val result = withContext(Dispatchers.Default) { engine.generate(pieces, styleProfile, request, usage) }
            shown += result.proposals.map { it.pieceIds }
            _state.update {
                it.copy(
                    loading = false, generated = true, proposals = result.proposals, limitations = result.limitations, thumbs = thumbs, cutouts = garments.filter { g -> g.catalogPhoto != null }.map { g -> g.id }.toSet() + accs.filter { a -> a.catalogPhoto != null }.map { a -> a.id }, swapping = null,
                    usedWeather = weatherUsed, learning = !signals.isEmpty,
                    hair = HairInput(profile?.hairLength, profile?.hairTexture, profile?.hairHabit),
                )
            }
        }
    }

    fun save(p: Proposal, worn: Boolean) {
        val request = lastRequest ?: return
        viewModelScope.launch {
            outfits.save(p, request, System.currentTimeMillis(), worn)
            _state.update { it.copy(saved = it.saved + setOf(p.pieceIds), message = if (worn) "Guardado y marcado como usado hoy." else "Outfit guardado.") }
        }
    }

    fun startSwap(p: Proposal, piece: Piece) {
        _state.update { it.copy(swapping = p, swapPiece = piece, alternatives = emptyList()) }
        refreshAlternatives()
    }

    private fun refreshAlternatives() {
        val s = _state.value
        val p = s.swapping ?: return
        val piece = s.swapPiece ?: return
        val request = lastRequest ?: return
        viewModelScope.launch {
            val alts = withContext(Dispatchers.Default) {
                engine.substitute(p, piece.id, pieces, styleProfile, request, usage, showNotRecommended = s.showNotRecommended)
            }
            _state.update { it.copy(alternatives = alts) }
        }
    }

    fun applySwap(alternative: Proposal) {
        val s = _state.value
        val original = s.swapping ?: return
        _state.update { st ->
            st.copy(
                proposals = st.proposals.map { if (it.pieceIds == original.pieceIds) alternative else it },
                swapping = null, swapPiece = null, alternatives = emptyList(),
                thumbs = st.thumbs,
            )
        }
    }

    fun closeSwap() = _state.update { it.copy(swapping = null, swapPiece = null, alternatives = emptyList()) }
    fun clearMessage() = _state.update { it.copy(message = null) }
}

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
fun CreateScreen(modifier: Modifier = Modifier, vm: CreateViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { vm.refreshAi() }
    Column(modifier.verticalScroll(rememberScrollState()).padding(24.dp)) {
        Text("Crear outfit", style = MaterialTheme.typography.headlineMedium)
        Text("Las propuestas usan solo prendas y accesorios que tienes registrados y disponibles.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)

        SectionTitle("Ocasión")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Occasion.entries.filter { it != Occasion.CUSTOM }.forEach { o ->
                FilterChip(selected = s.occasion == o, onClick = { vm.setOccasion(o) }, label = { Text(o.labelEs) })
            }
        }

        SectionTitle("¿Cómo te sientes? (opcional)")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Mood.entries.forEach { m -> FilterChip(selected = s.mood == m, onClick = { vm.setMood(if (s.mood == m) null else m) }, label = { Text(m.labelEs) }) }
        }

        SectionTitle("Atrevimiento")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(Experimentation.CONSERVATIVE to "Conservador", Experimentation.BALANCED to "Equilibrado", Experimentation.BOLD to "Atrevido").forEach { (e, label) ->
                FilterChip(selected = s.experimentation == e, onClick = { vm.setExperimentation(e) }, label = { Text(label) })
            }
        }

        SectionTitle("Clima")
        LaunchedEffect(Unit) { vm.autoWeatherIfReady() }
        val w = s.autoWeather
        when {
            s.weatherBusy -> Row(verticalAlignment = Alignment.CenterVertically) {
                androidx.compose.material3.CircularProgressIndicator(Modifier.height(20.dp), strokeWidth = 2.dp)
                Text("  Leyendo el clima de tu ubicación…", style = MaterialTheme.typography.bodyMedium)
            }
            w != null -> {
                val hour = remember(s.autoWeatherAt) { java.text.DateFormat.getTimeInstance(java.text.DateFormat.SHORT).format(java.util.Date(s.autoWeatherAt)) }
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text("${w.referenceC?.let { kotlin.math.round(it).toInt() }} °C" + (if (w.rainProbability >= 0.5) "  ·  Va a llover" else ""), style = MaterialTheme.typography.titleLarge)
                        Text(
                            (if (w.minC != null && w.maxC != null) "Hoy entre ${kotlin.math.round(w.minC!!).toInt()} y ${kotlin.math.round(w.maxC!!).toInt()} °C. " else "") +
                                "Probabilidad de lluvia ${(w.rainProbability * 100).toInt()} %. Leído a las $hour en tu ubicación.",
                            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                        )
                        Row { 
                            TextButton(onClick = vm::autoWeather) { Text("Actualizar") }
                            TextButton(onClick = { vm.setShowManual(!s.showManual) }) { Text(if (s.showManual) "Ocultar ajuste" else "Ajustar a mano") }
                            TextButton(onClick = vm::stopWeather) { Text("No usar") }
                        }
                    }
                }
            }
            s.useWeather && s.showManual -> Text("No pude leer tu ubicación; ajusta el clima a mano.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
            else -> {
                OutlinedButton(onClick = vm::autoWeather, modifier = Modifier.fillMaxWidth()) { Text("Usar el clima de mi ubicación") }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    TextButton(onClick = { vm.setShowManual(true) }) { Text("Ajustar a mano") }
                    Text(if (s.useWeather) "" else "Sin clima, esa parte no cuenta en la puntuación.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                }
            }
        }
        if (s.useWeather && s.showManual) {
            Text("Sensación térmica: ${s.temperature.toInt()} °C")
            Slider(value = s.temperature, onValueChange = vm::setTemperature, valueRange = 0f..40f, steps = 39)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Va a llover", modifier = Modifier.weight(1f))
                Switch(checked = s.rain, onCheckedChange = vm::setRain)
            }
            if (w != null) Text("Si mueves el control, el clima automático deja de usarse.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
        }

        Button(onClick = { vm.generate() }, enabled = !s.loading, modifier = Modifier.fillMaxWidth().padding(top = 20.dp)) {
            Text(if (s.loading) "Buscando combinaciones…" else "Generar outfits")
        }

        s.message?.let { Text(it, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 12.dp)) }
        if (s.generated && s.learning) Text("Estas propuestas toman en cuenta tus calificaciones y lo que has usado (pesa poco y nunca excluye prendas).", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 8.dp))

        if (s.generated) {
            if (s.proposals.isEmpty()) {
                EmptyState(
                    "No pude armar outfits",
                    s.limitations.joinToString("\n").ifBlank { "Prueba con otra ocasión o agrega más prendas." },
                )
            } else {
                SectionTitle("Propuestas")
                s.limitations.forEach { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(bottom = 8.dp)) }
                s.proposals.forEach { p ->
                    ProposalCard(p, s, onSave = vm::save, onSwap = vm::startSwap, onAi = vm::explainWithAi)
                }
                OutlinedButton(onClick = { vm.generate(regenerate = true) }, enabled = !s.loading, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Regenerar") }
            }
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { vm.permissionResult(it) }
    LaunchedEffect(s.askPermission) {
        if (s.askPermission) { vm.permissionLaunched(); permissionLauncher.launch(android.Manifest.permission.ACCESS_COARSE_LOCATION) }
    }
    if (s.askConsent) {
        AlertDialog(
            onDismissRequest = vm::dismissConsent,
            title = { Text("Clima automático") },
            text = { Text("Para leer el clima, la app enviará tu ubicación aproximada (redondeada a unos 10 km) al servicio gratuito Open-Meteo. No se envía nada más: ni fotos, ni prendas, ni tu nombre. No guardamos tu ubicación. Puedes desactivarlo en Perfil.") },
            confirmButton = { TextButton(onClick = vm::acceptConsent) { Text("Permitir") } },
            dismissButton = { TextButton(onClick = vm::dismissConsent) { Text("Ahora no") } },
        )
    }
    val swapping = s.swapping
    val swapPiece = s.swapPiece
    if (swapping != null && swapPiece != null) {
        ModalBottomSheet(onDismissRequest = vm::closeSwap) {
            Column(Modifier.padding(horizontal = 24.dp).padding(bottom = 24.dp)) {
                Text("Cambiar ${swapPiece.name}", style = MaterialTheme.typography.titleLarge)
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 8.dp)) {
                    Text("Mostrar no recomendadas", modifier = Modifier.weight(1f))
                    Switch(checked = s.showNotRecommended, onCheckedChange = vm::setShowNotRecommended)
                }
                if (s.alternatives.isEmpty()) Text("No hay otras piezas disponibles que encajen con este outfit.")
                s.alternatives.take(8).forEach { alt ->
                    val newPiece = alt.pieces.first { it.id !in swapping.pieceIds }
                    ListItem(
                        headlineContent = { Text(newPiece.name) },
                        supportingContent = { Text("${alt.quality.labelEs}${if (alt.quality == Quality.LOW) " · no recomendada" else ""}") },
                        modifier = Modifier.clickable { vm.applySwap(alt) },
                    )
                }
                TextButton(onClick = vm::closeSwap) { Text("Cancelar") }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ProposalCard(p: Proposal, s: CreateUiState, onSave: (Proposal, Boolean) -> Unit, onSwap: (Proposal, Piece) -> Unit, onAi: (Proposal) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    val saved = p.pieceIds in s.saved
    Card(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(p.quality.labelEs, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 8.dp)) {
                p.pieces.forEach { piece -> PieceThumb(s.thumbs[piece.id], piece.rgb, piece.name, onClick = null) }
            }
            if (p.explanation.isNotBlank()) Text(p.explanation, style = MaterialTheme.typography.bodyMedium)
            p.warnings.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline) }

            val hair = remember(p, s.hair, s.usedWeather) { HairAdvisor.suggest(s.hair, p.effectiveFormality, s.usedWeather, p.pieces, max = 2) }
            if (hair.isNotEmpty()) {
                Text("Peinado sugerido", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
                hair.forEach { h ->
                    Text("• ${h.name}: ${h.description}", style = MaterialTheme.typography.bodySmall)
                }
                Text(hair.first().reason, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
            }

            var showMannequin by remember { mutableStateOf(false) }
            OutlinedButton(onClick = { showMannequin = true }, modifier = Modifier.padding(top = 8.dp)) { Text("Ver en maniquí") }
            if (showMannequin) app.stylemate.ui.outfits.MannequinDialog(p.pieces, s.thumbs, s.cutouts, onClose = { showMannequin = false })
            if (s.aiReady) {
                when (val ai = s.aiText[p.pieceIds]) {
                    null -> OutlinedButton(onClick = { onAi(p) }, modifier = Modifier.padding(top = 8.dp)) { Text("Explicar con IA") }
                    AiResult.Loading -> Text("Consultando a la IA…", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 8.dp))
                    is AiResult.Text -> Column(Modifier.padding(top = 8.dp)) {
                        Text(ai.text, style = MaterialTheme.typography.bodyMedium)
                        Text("Texto generado por IA (Cohere); puede equivocarse.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.outline)
                    }
                    is AiResult.Error -> Column(Modifier.padding(top = 8.dp)) {
                        Text(ai.message, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
                        TextButton(onClick = { onAi(p) }) { Text("Reintentar") }
                    }
                }
            }
            TextButton(onClick = { expanded = !expanded }) { Text(if (expanded) "Ocultar por qué" else "¿Por qué esta propuesta?") }
            if (expanded) {
                p.breakdown.forEach { c ->
                    Text(
                        "${c.criterion.labelEs}: ${c.score?.let(::levelLabel) ?: "sin datos"}",
                        style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(top = 4.dp),
                    )
                    c.notes.take(4).forEach { Text("  $it", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline) }
                }
            }

            Text("Cambiar una pieza:", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                p.pieces.forEach { piece -> TextButton(onClick = { onSwap(p, piece) }) { Text(piece.name, maxLines = 1) } }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
                Button(onClick = { onSave(p, false) }, enabled = !saved) { Text(if (saved) "Guardado ✓" else "Guardar") }
                OutlinedButton(onClick = { onSave(p, true) }, enabled = !saved) { Text("Lo usaré hoy") }
            }
        }
    }
}
