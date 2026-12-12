package app.stylemate.ui.review

import android.content.Context
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.ProfileRepository
import app.stylemate.core.data.repo.ReviewRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.engine.Calibration
import app.stylemate.core.model.engine.CalibrationReport
import app.stylemate.core.model.engine.Experimentation
import app.stylemate.core.model.engine.Occasion
import app.stylemate.core.model.engine.OutfitEngine
import app.stylemate.core.model.engine.PieceFactory
import app.stylemate.core.model.engine.Proposal
import app.stylemate.core.model.engine.ReviewIssue
import app.stylemate.core.model.engine.ReviewRecord
import app.stylemate.core.model.engine.StyleProfile
import app.stylemate.core.model.engine.StyleRequest
import app.stylemate.core.model.engine.Weather
import app.stylemate.di.SettingsStore
import app.stylemate.ui.components.SectionTitle
import app.stylemate.ui.outfits.PieceThumb
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID
import javax.inject.Inject

/** Borrador de la revisión de una propuesta, mientras el estilista la califica. */
data class ReviewDraft(val rating: Int? = null, val issues: Set<ReviewIssue> = emptySet(), val comment: String = "", val saved: Boolean = false)

data class ReviewUiState(
    val reviewer: String = "",
    val occasion: Occasion = Occasion.WORK,
    val experimentation: Experimentation = Experimentation.BALANCED,
    /** `null` = sin clima. */
    val temperature: Int? = null,
    val loading: Boolean = false,
    val generated: Boolean = false,
    val proposals: List<Proposal> = emptyList(),
    val limitations: List<String> = emptyList(),
    val thumbs: Map<String, String> = emptyMap(),
    val drafts: Map<Set<String>, ReviewDraft> = emptyMap(),
    val message: String? = null,
)

@HiltViewModel
class ReviewViewModel @Inject constructor(
    private val wardrobe: WardrobeRepository,
    private val accessories: AccessoryRepository,
    private val profiles: ProfileRepository,
    private val reviews: ReviewRepository,
    private val catalog: SubcategoryCatalog,
    private val settings: SettingsStore,
    @ApplicationContext private val context: Context,
) : ViewModel() {
    private val engine = OutfitEngine()
    private val _state = MutableStateFlow(ReviewUiState())
    val state: StateFlow<ReviewUiState> = _state
    private var seed = 1L

    val records: StateFlow<List<ReviewRecord>> = reviews.observeAll().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val report: StateFlow<CalibrationReport> = records.map { Calibration.analyze(it) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), Calibration.analyze(emptyList()))

    init { viewModelScope.launch { _state.update { it.copy(reviewer = settings.reviewerName.first()) } } }

    fun setReviewer(v: String) { _state.update { it.copy(reviewer = v) }; viewModelScope.launch { settings.setReviewerName(v.trim()) } }
    fun setOccasion(o: Occasion) = _state.update { it.copy(occasion = o) }
    fun setExperimentation(e: Experimentation) = _state.update { it.copy(experimentation = e) }
    fun setTemperature(t: Int?) = _state.update { it.copy(temperature = t) }

    /** Genera con el motor "puro": sin historial de uso ni aprendizaje, para que las revisiones sean comparables. */
    fun generate(next: Boolean = false) {
        if (_state.value.loading) return
        if (next) seed++ else seed = 1L
        _state.update { it.copy(loading = true, message = null) }
        viewModelScope.launch {
            val garments = wardrobe.allActiveGarments()
            val accs = accessories.allActive()
            val profile = profiles.getProfile()
            val pieces = garments.map { PieceFactory.fromGarment(it, catalog) } + accs.map(PieceFactory::fromAccessory)
            val thumbs = buildMap {
                garments.forEach { g -> g.thumbnail?.let { put(g.id, wardrobe.absolutePath(it.relativePath)) } }
                accs.forEach { a -> a.thumbnail?.let { put(a.id, accessories.absolutePath(it.relativePath)) } }
            }
            val s = _state.value
            val request = StyleRequest(
                occasion = s.occasion, experimentation = s.experimentation, seed = seed, nowMillis = System.currentTimeMillis(),
                weather = s.temperature?.let { Weather(feelsLikeC = it.toDouble()) },
            )
            val style = StyleProfile(profile?.styles.orEmpty(), profile?.favoriteColors.orEmpty(), profile?.avoidedColors.orEmpty(), profile?.clothingProfile ?: app.stylemate.core.model.ClothingProfile.NO_PREFERENCE)
            val result = withContext(Dispatchers.Default) { engine.generate(pieces, style, request) }
            _state.update { it.copy(loading = false, generated = true, proposals = result.proposals, limitations = result.limitations, thumbs = thumbs, drafts = emptyMap()) }
        }
    }

    private fun draft(p: Proposal, change: (ReviewDraft) -> ReviewDraft) = _state.update {
        val cur = it.drafts[p.pieceIds] ?: ReviewDraft()
        it.copy(drafts = it.drafts + (p.pieceIds to change(cur)))
    }
    fun rate(p: Proposal, r: Int) = draft(p) { it.copy(rating = r, saved = false) }
    fun toggleIssue(p: Proposal, i: ReviewIssue) = draft(p) { it.copy(issues = if (i in it.issues) it.issues - i else it.issues + i, saved = false) }
    fun comment(p: Proposal, c: String) = draft(p) { it.copy(comment = c.take(500), saved = false) }

    fun save(p: Proposal) {
        val s = _state.value
        val d = s.drafts[p.pieceIds] ?: return
        val rating = d.rating ?: return
        val reviewer = s.reviewer.trim().ifEmpty { "Sin nombre" }
        viewModelScope.launch {
            reviews.save(
                ReviewRecord(
                    UUID.randomUUID().toString(), reviewer, rating, p.total, p.quality.name, s.occasion.name, p.scheme.name,
                    p.pieces.joinToString(", ") { it.name },
                    p.breakdown.mapNotNull { c -> c.score?.let { c.criterion to it } }.toMap(),
                    d.issues, d.comment.trim(), p.rulesVersion, System.currentTimeMillis(),
                )
            )
            draft(p) { it.copy(saved = true) }
        }
    }

    fun export(target: Uri) {
        viewModelScope.launch {
            val ok = runCatching {
                withContext(Dispatchers.IO) {
                    context.contentResolver.openOutputStream(target, "wt")!!.use { out ->
                        out.write(byteArrayOf(0xEF.toByte(), 0xBB.toByte(), 0xBF.toByte())) // BOM: Excel abre bien los acentos
                        out.write(Calibration.toCsv(records.value).toByteArray(Charsets.UTF_8))
                    }
                }
            }.isSuccess
            _state.update { it.copy(message = if (ok) "Archivo guardado." else "No pude guardar el archivo.") }
        }
    }

    fun deleteAll() = viewModelScope.launch { reviews.deleteAll(); _state.update { it.copy(message = "Revisiones borradas.") } }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ReviewScreen(onBack: () -> Unit, vm: ReviewViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    val report by vm.report.collectAsStateWithLifecycle()
    val records by vm.records.collectAsStateWithLifecycle()
    var tab by remember { mutableStateOf(0) }
    var confirmDelete by remember { mutableStateOf(false) }
    val exporter = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { it?.let(vm::export) }

    Surface(Modifier.fillMaxSize()) {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(24.dp)) {
            TextButton(onBack) { Text("← Volver") }
            Text("Panel de revisión", style = MaterialTheme.typography.headlineMedium)
            Text(
                "Para estilistas y personas con ojo de moda: califica las propuestas del motor con tu armario. Se comparan con su puntuación para ajustar pesos y umbrales. Todo se queda en este teléfono.",
                style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 12.dp)) {
                FilterChip(selected = tab == 0, onClick = { tab = 0 }, label = { Text("Revisar") })
                FilterChip(selected = tab == 1, onClick = { tab = 1 }, label = { Text("Resultados (${records.size})") })
            }
            s.message?.let { Text(it, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 8.dp)) }

            if (tab == 0) {
                OutlinedTextField(s.reviewer, vm::setReviewer, label = { Text("Tu nombre (se guarda con tus revisiones)") }, singleLine = true, modifier = Modifier.fillMaxWidth().padding(top = 12.dp))
                SectionTitle("Ocasión")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Occasion.entries.filter { it != Occasion.CUSTOM }.forEach { o -> FilterChip(selected = s.occasion == o, onClick = { vm.setOccasion(o) }, label = { Text(o.labelEs) }) }
                }
                SectionTitle("Atrevimiento")
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(Experimentation.CONSERVATIVE to "Conservador", Experimentation.BALANCED to "Equilibrado", Experimentation.BOLD to "Atrevido").forEach { (e, l) ->
                        FilterChip(selected = s.experimentation == e, onClick = { vm.setExperimentation(e) }, label = { Text(l) })
                    }
                }
                SectionTitle("Clima")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(null to "Sin clima", 5 to "Frío (5 °C)", 14 to "Fresco (14 °C)", 22 to "Templado (22 °C)", 33 to "Calor (33 °C)").forEach { (t, l) ->
                        FilterChip(selected = s.temperature == t, onClick = { vm.setTemperature(t) }, label = { Text(l) })
                    }
                }
                Button({ vm.generate() }, enabled = !s.loading, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) { Text(if (s.loading) "Generando…" else "Generar propuestas para revisar") }

                if (s.generated && s.proposals.isEmpty()) Text(s.limitations.joinToString("\n").ifBlank { "No hay propuestas con este armario." }, modifier = Modifier.padding(top = 12.dp))
                s.proposals.forEach { p -> ReviewCard(p, s, vm) }
                if (s.proposals.isNotEmpty()) OutlinedButton({ vm.generate(next = true) }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Otras propuestas") }
            } else {
                ResultsTab(report, records.size, onExport = { exporter.launch("StyleMate-revisiones.csv") }, onDelete = { confirmDelete = true })
            }
        }
    }
    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("¿Borrar todas las revisiones?") },
            text = { Text("Si no las exportaste a CSV, se pierden.") },
            confirmButton = { TextButton({ confirmDelete = false; vm.deleteAll() }) { Text("Borrar") } },
            dismissButton = { TextButton({ confirmDelete = false }) { Text("Cancelar") } },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ReviewCard(p: Proposal, s: ReviewUiState, vm: ReviewViewModel) {
    val d = s.drafts[p.pieceIds] ?: ReviewDraft()
    Card(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Column(Modifier.padding(16.dp)) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                p.pieces.forEach { PieceThumb(s.thumbs[it.id], it.rgb, it.name, onClick = null) }
            }
            Text("Esquema: ${p.scheme.labelEs}", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 8.dp))
            if (p.explanation.isNotBlank()) Text(p.explanation, style = MaterialTheme.typography.bodyMedium)
            // El revisor califica primero; el motor se muestra después para no sesgar la opinión.
            Text("Tu calificación", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                (1..5).forEach { r -> FilterChip(selected = d.rating == r, onClick = { vm.rate(p, r) }, label = { Text("$r") }) }
            }
            Text("1 = no lo usaría · 3 = aceptable · 5 = excelente", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
            if (d.rating != null && d.rating <= 3) {
                Text("¿Qué falla?", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    ReviewIssue.entries.forEach { i -> FilterChip(selected = i in d.issues, onClick = { vm.toggleIssue(p, i) }, label = { Text(i.labelEs) }) }
                }
            }
            OutlinedTextField(d.comment, { vm.comment(p, it) }, label = { Text("Comentario (opcional)") }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
            Button({ vm.save(p) }, enabled = d.rating != null && !d.saved, modifier = Modifier.padding(top = 8.dp)) { Text(if (d.saved) "Revisión guardada ✓" else "Guardar revisión") }
        }
    }
}

@Composable
private fun ResultsTab(r: CalibrationReport, total: Int, onExport: () -> Unit, onDelete: () -> Unit) {
    SectionTitle("Resumen")
    if (total == 0) { Text("Aún no hay revisiones. Califica propuestas en la pestaña Revisar."); return }
    Text("$total revisiones de ${r.reviewerCount} ${if (r.reviewerCount == 1) "persona" else "personas"}.")
    fun f(v: Double?) = v?.let { "%.2f".format(it) } ?: "faltan datos"
    Text("Correlación motor vs. estilistas: ${f(r.pearson)} (Pearson), ${f(r.spearman)} (por orden)", modifier = Modifier.padding(top = 4.dp))
    Text("Diferencia media: ${r.meanAbsError?.let { "%.2f".format(it) } ?: "—"} (en escala 0 a 1)")
    if (r.byCriterion.isNotEmpty()) {
        SectionTitle("Qué criterios coinciden con los estilistas")
        r.byCriterion.entries.sortedByDescending { it.value }.forEach { (c, v) -> Text("${c.labelEs}: ${"%.2f".format(v)}") }
    }
    if (r.issueCounts.isNotEmpty()) {
        SectionTitle("Problemas marcados")
        r.issueCounts.entries.sortedByDescending { it.value }.forEach { (i, n) -> Text("${i.labelEs}: $n") }
    }
    if (r.hints.isNotEmpty()) {
        SectionTitle("Qué mirar")
        r.hints.forEach { Text("• $it", modifier = Modifier.padding(bottom = 4.dp)) }
    }
    if (r.disagreements.isNotEmpty()) {
        SectionTitle("Mayores desacuerdos")
        r.disagreements.take(5).forEach { d ->
            Text(
                "Motor ${"%.2f".format(d.review.engineTotal)} vs. revisor ${"%.2f".format(d.review.ratingScaled)} · ${d.review.pieces}" + (if (d.review.comment.isNotBlank()) " — «${d.review.comment}»" else ""),
                style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(bottom = 6.dp),
            )
        }
    }
    Button(onExport, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) { Text("Exportar a CSV") }
    TextButton(onDelete) { Text("Borrar todas las revisiones") }
}
