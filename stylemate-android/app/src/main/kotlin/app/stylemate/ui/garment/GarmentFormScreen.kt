package app.stylemate.ui.garment

import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.InvalidGarmentException
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.model.Attr
import app.stylemate.core.model.Availability
import app.stylemate.core.model.Fit
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.GarmentEditor
import app.stylemate.core.model.GarmentForm
import app.stylemate.core.model.Material
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Season
import app.stylemate.core.model.Source
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.Texture
import app.stylemate.ui.components.ColorPalette
import app.stylemate.ui.components.DropdownField
import app.stylemate.ui.components.ProvenanceBadge
import app.stylemate.ui.components.SectionTitle
import app.stylemate.ui.components.colorLabel
import coil.compose.AsyncImage
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.util.UUID
import javax.inject.Inject

data class FormUiState(
    val loading: Boolean = true,
    val form: GarmentForm = GarmentForm(),
    /** Prenda original al editar; fuente de la procedencia de cada campo. */
    val base: Garment? = null,
    val newPhoto: Uri? = null,
    /** Imagen procesada (recorte con transparencia) que entrega el módulo fotográfico; opcional. */
    val processedPhoto: Uri? = null,
    val currentPhotoPath: String? = null,
    val saving: Boolean = false,
    val saved: Boolean = false,
    val error: String? = null,
    val dirty: Boolean = false,
    /** Color y estampado sugeridos por el análisis local de la foto (solo prendas nuevas). */
    val suggestion: app.stylemate.core.model.photo.GarmentAnalysis? = null,
    /** La IA opcional está activada en Perfil: solo entonces se ofrece «Reconocer con IA». */
    val aiEnabled: Boolean = false,
    val aiVision: AiVisionState = AiVisionState.Idle,
) {
    val isNew: Boolean get() = base == null
}

sealed interface AiVisionState {
    data object Idle : AiVisionState
    data object Loading : AiVisionState
    data class Done(val result: app.stylemate.core.model.engine.AiGarmentResult) : AiVisionState
    data class Failed(val message: String) : AiVisionState
}

@HiltViewModel
class GarmentFormViewModel @Inject constructor(
    savedState: SavedStateHandle,
    private val repo: WardrobeRepository,
    val catalog: SubcategoryCatalog,
    private val drafts: app.stylemate.di.DraftStore,
    @dagger.hilt.android.qualifiers.ApplicationContext private val context: android.content.Context,
    private val vision: app.stylemate.ai.GarmentVision,
    private val settings: app.stylemate.di.SettingsStore,
    private val colorAnalysis: app.stylemate.core.data.repo.ColorAnalysisRepository,
) : ViewModel() {
    private val editId: String? = savedState["id"]
    private val garmentId: String = editId ?: UUID.randomUUID().toString()
    private val _state = MutableStateFlow(
        FormUiState(
            newPhoto = savedState.get<String>("photo")?.let(::photoUriOf),
            processedPhoto = savedState.get<String>("processed")?.takeIf { it.isNotBlank() }?.let(::photoUriOf),
            loading = editId != null,
        )
    )
    val state: StateFlow<FormUiState> = _state

    init {
        viewModelScope.launch { _state.update { it.copy(aiEnabled = settings.aiEnabled.first()) } }
        if (editId == null) viewModelScope.launch {
            val photo = _state.value.newPhoto
            if (photo?.path != null) {
                // Pone a salvo la foto y, si es el borrador pendiente, recupera lo que ya se había llenado.
                val resuming = photo.path == drafts.photoFile.path
                if (!resuming) runCatching { drafts.adoptPhoto(File(photo.path!!)) }
                val restored = if (resuming) drafts.load() else null
                _state.update { it.copy(newPhoto = drafts.photoUri, form = restored ?: it.form, dirty = restored != null || it.dirty) }
                val cutout = _state.value.processedPhoto
                val target = cutout ?: _state.value.newPhoto
                if (target != null) {
                    val found = withContext(kotlinx.coroutines.Dispatchers.Default) { app.stylemate.core.data.photo.GarmentColorDetector.detect(context, target, isCutout = cutout != null) }
                    _state.update { it.copy(suggestion = found) }
                }
            }
        }
        if (editId != null) viewModelScope.launch {
            val g = repo.getGarment(editId)
            if (g == null) {
                _state.update { it.copy(loading = false, error = "No encontramos esta prenda.") }
            } else {
                _state.update {
                    it.copy(
                        loading = false, base = g, form = GarmentEditor.formOf(g),
                        currentPhotoPath = g.thumbnail?.let { p -> repo.absolutePath(p.relativePath) },
                    )
                }
            }
        }
    }

    fun update(change: (GarmentForm) -> GarmentForm) {
        _state.update { it.copy(form = change(it.form), dirty = true, error = null) }
        val s = _state.value
        if (s.isNew && s.newPhoto == drafts.photoUri) runCatching { drafts.save(s.form) }
    }

    /** Se llama solo después de que la persona aceptó enviar la foto de ESTA prenda. */
    fun recognizeWithAi() {
        val s = _state.value
        val category = s.form.category ?: return
        if (s.aiVision is AiVisionState.Loading) return
        val source = (s.processedPhoto ?: s.newPhoto)?.let { app.stylemate.ai.GarmentVision.Source.FromUri(it) }
            ?: s.currentPhotoPath?.let { app.stylemate.ai.GarmentVision.Source.FromFile(it) } ?: return
        _state.update { it.copy(aiVision = AiVisionState.Loading) }
        viewModelScope.launch {
            val codes = catalog.forCategory(category).map { it.code }
            val r = vision.analyze(source, category.name, codes)
            _state.update {
                it.copy(aiVision = when (r) {
                    is app.stylemate.core.model.engine.AiVision.Reply.Result -> AiVisionState.Done(r.value)
                    is app.stylemate.core.model.engine.AiVision.Reply.Error -> AiVisionState.Failed(r.userMessage)
                })
            }
        }
    }

    fun dismissAi() { _state.update { it.copy(aiVision = AiVisionState.Idle) } }

    /** El usuario eligió usar lo que sugirió la IA: pasa a ser dato suyo y puede seguir corrigiéndolo. */
    fun applyAi(subcategory: Boolean, material: Boolean, fit: Boolean) {
        val r = (_state.value.aiVision as? AiVisionState.Done)?.result ?: return
        update { f ->
            f.copy(
                subcategory = if (subcategory && r.subcategory != null) r.subcategory else f.subcategory,
                material = if (material && r.material != null) r.material else f.material,
                fit = if (fit && r.fit != null) r.fit else f.fit,
            )
        }
    }

    /** El usuario descartó la prenda nueva: no se conserva el borrador. */
    fun discardDraft() { if (editId == null) drafts.clear() }

    /** Etiqueta de procedencia de un campo: lo que el usuario cambió es suyo; lo demás conserva su origen. */
    fun sourceOf(base: Attr<*>?, current: Any?): Source = when {
        current == null -> Source.UNKNOWN
        base == null -> Source.USER
        base.value == current -> base.source
        else -> Source.USER
    }

    fun save() {
        val s = _state.value
        if (!s.form.canSave || s.saving) return
        if (s.isNew && s.newPhoto == null) { _state.update { it.copy(error = "Falta la fotografía de la prenda.") }; return }
        _state.update { it.copy(saving = true, error = null) }
        viewModelScope.launch {
            runCatching {
                val garment = GarmentEditor.apply(s.base, s.form, garmentId, System.currentTimeMillis())
                repo.save(garment, s.newPhoto, s.processedPhoto)
                // Medición cromática de la foto (local): se guarda aparte; no toca lo que la persona eligió en el formulario.
                s.suggestion?.let { runCatching { colorAnalysis.saveGarment(garment.id, it.toDetection(), garment.updatedAt) } }
            }.onSuccess {
                if (editId == null) drafts.clear()
                _state.update { it.copy(saving = false, saved = true) }
            }.onFailure { e ->
                val message = when (e) {
                    is InvalidGarmentException -> "Hay datos que no son válidos. Revisa el formulario."
                    else -> "No pudimos guardar la prenda. Inténtalo de nuevo.\n\nDetalle técnico: ${e::class.java.simpleName}: ${e.message?.take(200)}" +
                        (e.cause?.let { "\nCausa: ${it::class.java.simpleName}: ${it.message?.take(200)}" } ?: "")
                }
                android.util.Log.e("StyleMate", "Fallo al guardar la prenda", e)
                _state.update { it.copy(saving = false, error = message) }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun GarmentFormScreen(onClose: () -> Unit, vm: GarmentFormViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    var confirmDiscard by remember { mutableStateOf(false) }
    val form = state.form
    val base = state.base

    LaunchedEffect(state.saved) { if (state.saved) onClose() }

    if (state.loading) { Box(Modifier.fillMaxSize()); return }

    fun close() { if (state.dirty || state.isNew) confirmDiscard = true else onClose() }

    Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = ::close) { Text("✕ Cancelar") }
        }
        Text(if (state.isNew) "Nueva prenda" else "Editar prenda", style = MaterialTheme.typography.headlineMedium)

        val photoModel: Any? = state.processedPhoto ?: state.newPhoto ?: state.currentPhotoPath?.let(::File)
        if (photoModel != null) {
            AsyncImage(
                model = photoModel, contentDescription = "Fotografía de la prenda", contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxWidth().height(260.dp).padding(vertical = 12.dp).clip(MaterialTheme.shapes.medium),
            )
        }

        SectionTitle("Categoría (obligatoria)")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            GarmentCategory.entries.forEach { c ->
                FilterChip(selected = form.category == c, onClick = { vm.update { it.copy(category = c, subcategory = if (it.category == c) it.subcategory else null) } }, label = { Text(c.labelEs) })
            }
        }

        form.category?.let { category ->
            val subs = remember(category) { vm.catalog.forCategory(category) }
            SectionTitle("Tipo de prenda")
            DropdownField(
                label = "Tipo", options = subs, selected = subs.firstOrNull { it.code == form.subcategory },
                labelOf = { it.nameEs }, onSelect = { sub -> vm.update { it.copy(subcategory = sub?.code) } }, noneLabel = "Sin indicar",
            )
            if (state.aiEnabled) AiRecognizeBlock(state, subs.associate { it.code to it.nameEs }, vm)
        }

        FieldHeader("Color principal", vm.sourceOf(base?.primaryColor, form.primaryColor))
        ColorPalette(selected = form.primaryColor?.let(::setOf).orEmpty(), onToggle = { rgb -> vm.update { it.copy(primaryColor = if (it.primaryColor == rgb) null else rgb) } })
        Text(colorLabel(form.primaryColor), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
        state.suggestion?.takeIf { it.primaryConfidence >= 0.5f && form.primaryColor == null }?.let { sg ->
            Suggestion("Detectamos ${sg.primaryName.lowercase()} en la foto.") { vm.update { it.copy(primaryColor = sg.primaryRgb) } }
        }

        FieldHeader("Patrón", vm.sourceOf(base?.pattern, form.pattern))
        DropdownField("Patrón", Pattern.entries, form.pattern, { it.labelEs }, { p -> vm.update { it.copy(pattern = p) } })
        state.suggestion?.takeIf { it.pattern != null && it.patternConfidence >= 0.55f && form.pattern == null }?.let { sg ->
            Suggestion("Parece ${sg.pattern!!.labelEs.lowercase()}.") { vm.update { it.copy(pattern = sg.pattern) } }
        }

        FieldHeader("Material", vm.sourceOf(base?.material, form.material))
        DropdownField("Material", Material.entries, form.material, { it.labelEs }, { m -> vm.update { it.copy(material = m) } })
        Text("Si no estás seguro, déjalo en «No sé»: la IA no puede saber la composición exacta solo por una foto.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)

        FieldHeader("Textura", vm.sourceOf(base?.texture, form.texture))
        DropdownField("Textura", Texture.entries, form.texture, { it.labelEs }, { t -> vm.update { it.copy(texture = t) } })

        FieldHeader("Corte", vm.sourceOf(base?.fit, form.fit))
        DropdownField("Corte", Fit.entries, form.fit, { it.labelEs }, { f -> vm.update { it.copy(fit = f) } })

        FieldHeader("Formalidad", vm.sourceOf(base?.formality, form.formality))
        val inferred = vm.catalog.inferredFormality(form.subcategory)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FORMALITY_LABELS.forEachIndexed { index, label ->
                val level = index + 1
                FilterChip(selected = form.formality == level, onClick = { vm.update { it.copy(formality = if (it.formality == level) null else level) } }, label = { Text("$level · $label") })
            }
        }
        if (form.formality == null && inferred != null) {
            Text("Sin indicar: se usará ${inferred} (inferida del tipo de prenda).", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
        }

        FieldHeader("Temporada", vm.sourceOf(base?.seasons, form.seasons.takeIf { it.isNotEmpty() }))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Season.entries.forEach { s ->
                FilterChip(selected = s in form.seasons, onClick = { vm.update { it.copy(seasons = if (s in it.seasons) it.seasons - s else it.seasons + s) } }, label = { Text(s.labelEs) })
            }
        }

        SectionTitle("Estado")
        DropdownField("Estado", Availability.entries, form.availability, { it.labelEs }, { a -> vm.update { it.copy(availability = a ?: Availability.AVAILABLE) } }, noneLabel = Availability.AVAILABLE.labelEs)

        SectionTitle("Detalles")
        OutlinedTextField(form.name, { v -> vm.update { it.copy(name = v) } }, label = { Text("Nombre (opcional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(form.notes, { v -> vm.update { it.copy(notes = v) } }, label = { Text("Notas (opcional)") }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
        Row(Modifier.fillMaxWidth().padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Favorita", modifier = Modifier.weight(1f))
            Switch(checked = form.isFavorite, onCheckedChange = { v -> vm.update { it.copy(isFavorite = v) } })
        }

        state.error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 12.dp)) }
        Button(
            onClick = vm::save, enabled = form.canSave && !state.saving,
            modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
        ) { Text(if (state.saving) "Guardando…" else "Guardar prenda") }
        if (!form.canSave) Text("Elige una categoría para guardar.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 4.dp))
    }

    if (confirmDiscard) {
        AlertDialog(
            onDismissRequest = { confirmDiscard = false },
            title = { Text(if (state.isNew) "¿Descartar esta prenda?" else "¿Descartar los cambios?") },
            confirmButton = { TextButton(onClick = { confirmDiscard = false; vm.discardDraft(); onClose() }) { Text("Descartar") } },
            dismissButton = { TextButton(onClick = { confirmDiscard = false }) { Text("Seguir editando") } },
        )
    }
}

private val FORMALITY_LABELS = listOf("Deportivo", "Casual", "Smart casual", "Formal", "Etiqueta")

@Composable
private fun AiRecognizeBlock(state: FormUiState, names: Map<String, String>, vm: GarmentFormViewModel) {
    var confirm by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxWidth().padding(top = 8.dp)) {
        when (val a = state.aiVision) {
            AiVisionState.Idle -> OutlinedButton(onClick = { confirm = true }) { Text("Reconocer con IA") }
            AiVisionState.Loading -> Text("Consultando a la IA…", style = MaterialTheme.typography.bodySmall)
            is AiVisionState.Failed -> {
                Text(a.message, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
                Row { TextButton(onClick = { confirm = true }) { Text("Reintentar") }; TextButton(onClick = vm::dismissAi) { Text("Cerrar") } }
            }
            is AiVisionState.Done -> {
                val r = a.result
                Text("La IA sugiere (puede equivocarse):", style = MaterialTheme.typography.labelLarge)
                r.subcategory?.let { Text("• Tipo: ${names[it] ?: it}", style = MaterialTheme.typography.bodyMedium) }
                r.material?.let { Text("• Material: ${it.labelEs}", style = MaterialTheme.typography.bodyMedium) }
                r.fit?.let { Text("• Corte: ${it.labelEs}", style = MaterialTheme.typography.bodyMedium) }
                Row {
                    TextButton(onClick = { vm.applyAi(true, true, true); vm.dismissAi() }) { Text("Usar todo") }
                    TextButton(onClick = vm::dismissAi) { Text("Descartar") }
                }
            }
        }
    }
    if (confirm) AlertDialog(
        onDismissRequest = { confirm = false },
        title = { Text("¿Enviar la foto de esta prenda?") },
        text = { Text("Se enviará una imagen reducida de ESTA prenda (sin tu nombre ni otros datos) al servidor de StyleMate en Cloudflare y a Cohere para reconocer su tipo, material y corte. No se guarda en el servidor. Tendrás que aceptar de nuevo con cada prenda. Evita que aparezcan personas o datos en la foto.") },
        confirmButton = { TextButton(onClick = { confirm = false; vm.recognizeWithAi() }) { Text("Enviar") } },
        dismissButton = { TextButton(onClick = { confirm = false }) { Text("Cancelar") } },
    )
}

@Composable
private fun Suggestion(text: String, onUse: () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Text("$text Es una sugerencia; corrígela si no es.", style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
        TextButton(onClick = onUse) { Text("Usar") }
    }
}

@Composable
private fun FieldHeader(title: String, source: Source) {
    Row(Modifier.fillMaxWidth().padding(top = 20.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
        ProvenanceBadge(source)
    }
}

/**
 * La dirección de la foto viaja dentro de la ruta de navegación. Según la versión de Navigation puede llegar
 * aún codificada ("file%3A%2F%2F…"), y entonces no tiene esquema y no se puede abrir: se decodifica en ese caso.
 */
internal fun photoUriOf(raw: String): Uri {
    val parsed = Uri.parse(raw)
    return if (parsed.scheme == null) Uri.parse(Uri.decode(raw)) else parsed
}
