package app.stylemate.ui.personalcolor

import android.graphics.Bitmap
import android.view.WindowManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.stylemate.core.model.personalcolor.ContrastLevel
import app.stylemate.core.model.personalcolor.DeclaredEyeColor
import app.stylemate.core.model.personalcolor.DeclaredHairColor
import app.stylemate.core.model.personalcolor.DeclaredTraits
import app.stylemate.core.model.personalcolor.DepthLevel
import app.stylemate.core.model.personalcolor.HairNature
import app.stylemate.core.model.personalcolor.IntensityLevel
import app.stylemate.core.model.personalcolor.MetalPreference
import app.stylemate.core.model.personalcolor.PaletteCategory
import app.stylemate.core.model.personalcolor.PaletteColor
import app.stylemate.core.model.personalcolor.PaletteScope
import app.stylemate.core.model.personalcolor.PcStep
import app.stylemate.core.model.personalcolor.PersonalColorSummary
import app.stylemate.core.model.personalcolor.PersonalColorTexts
import app.stylemate.core.model.personalcolor.Season
import app.stylemate.core.model.personalcolor.SubSeason
import app.stylemate.core.model.personalcolor.Subtone
import app.stylemate.core.model.personalcolor.UserCorrections

/** Evita capturas de pantalla y miniaturas en «recientes» mientras se muestra algo de este flujo. Restaura el estado anterior al salir. */
@Composable
private fun SecureWindowEffect() {
    val activity = generateSequence(LocalContext.current) { (it as? android.content.ContextWrapper)?.baseContext }.filterIsInstance<android.app.Activity>().firstOrNull()
    DisposableEffect(activity) {
        val window = activity?.window
        val had = window != null && (window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE) != 0
        if (window != null && !had) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        onDispose { if (window != null && !had) window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE) }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PersonalColorScreen(onBack: () -> Unit, vm: PersonalColorViewModel = hiltViewModel()) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    SecureWindowEffect()
    val owner = LocalLifecycleOwner.current
    DisposableEffect(owner) {
        val o = LifecycleEventObserver { _, e -> if (e == Lifecycle.Event.ON_STOP) vm.onBackgrounded() }
        owner.lifecycle.addObserver(o); onDispose { owner.lifecycle.removeObserver(o) }
    }
    var showCamera by remember { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { vm.onGalleryPicked(it) }

    if (showCamera) {
        FaceCaptureCamera(onCaptured = { r -> showCamera = false; vm.onCaptured(r) }, onClose = { showCamera = false })
        return
    }
    val step = ui.flow.step
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = { if (step == PcStep.INTRO) onBack() else vm.back() }) { Text(if (step == PcStep.INTRO) "‹ Perfil" else "‹ Atrás") }
        }
        Text("Mi color personal", style = MaterialTheme.typography.headlineMedium)
        Text(PersonalColorTexts.PROVISIONAL, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.tertiary, modifier = Modifier.padding(top = 4.dp))
        if (!ui.loaded) { Text("Cargando…", modifier = Modifier.padding(top = 16.dp)); return@Column }

        when (step) {
            PcStep.INTRO -> IntroStep(ui, vm)
            PcStep.SOURCE -> SourceStep(onCamera = { showCamera = true }, onGallery = { picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }, busy = ui.busy)
            PcStep.LOCATE -> LocateStep(ui, vm)
            PcStep.TRAITS -> TraitsStep(ui.flow.declared, vm)
            PcStep.RESULT -> ResultStep(ui, vm)
        }
        ui.message?.let { Text(it, modifier = Modifier.padding(top = 12.dp), color = MaterialTheme.colorScheme.primary) }
    }
}

// ---------------------------------------------------------------------------------------------------------- pasos

@Composable
private fun IntroStep(ui: PersonalColorUi, vm: PersonalColorViewModel) {
    var confirmDelete by remember { mutableStateOf(false) }
    Text(PersonalColorTexts.PRIVACY_INTRO, modifier = Modifier.padding(top = 12.dp))
    Text(PersonalColorTexts.NOT_A_DIAGNOSIS, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 8.dp))
    Text("Es opcional: la app funciona igual sin esto. No usamos tu foto para identificarte ni para deducir origen o salud.", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 8.dp))
    ui.flow.saved?.let { p ->
        Text("Tu perfil guardado", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 20.dp))
        SummaryView(PersonalColorTexts.fromProfile(p))
        OutlinedButton(onClick = { confirmDelete = true }, enabled = !ui.busy, modifier = Modifier.fillMaxWidth().padding(top = 12.dp)) { Text("Borrar mi perfil de color") }
    }
    Button(onClick = vm::start, enabled = !ui.busy, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) { Text(if (ui.flow.saved == null) "Empezar" else "Volver a analizar") }
    if (confirmDelete) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        title = { Text("¿Borrar tu perfil de color?") },
        text = { Text("Se borran el resultado, tus correcciones y tus rasgos declarados, y se purgan del teléfono. No afecta tus prendas ni tus fotos del armario.") },
        confirmButton = { TextButton({ confirmDelete = false; vm.deleteProfile() }) { Text("Borrar") } },
        dismissButton = { TextButton({ confirmDelete = false }) { Text("Cancelar") } },
    )
}

@Composable
private fun SourceStep(onCamera: () -> Unit, onGallery: () -> Unit, busy: Boolean) {
    Text("Elige una foto de tu rostro", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 16.dp))
    Text("Para un resultado más fiable: de frente, con luz natural pareja (cerca de una ventana), sin filtros, sin flash, sin gorra ni lentes oscuros, con el cabello fuera de la cara y sin maquillaje fuerte.", modifier = Modifier.padding(top = 8.dp))
    Text("La foto se usa solo en memoria y se descarta al confirmar el rostro.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 8.dp))
    Button(onClick = onCamera, enabled = !busy, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) { Text("Tomar una foto") }
    OutlinedButton(onClick = onGallery, enabled = !busy, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text(if (busy) "Abriendo…" else "Elegir de la galería") }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun LocateStep(ui: PersonalColorUi, vm: PersonalColorViewModel) {
    Text("Confirma dónde está tu rostro", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 16.dp))
    Text("El marco marca la zona que medimos (frente, mejillas, mandíbula, cabello y, si se detecta, los ojos). Detectar el rostro no analiza tu piel: solo ubica el marco. Ajústalo si hace falta.", style = MaterialTheme.typography.bodyMedium)
    val bitmap = remember(ui.imageVersion) { vm.createPreview() }
    DisposableEffect(bitmap) { onDispose { bitmap?.recycle() } }
    if (bitmap != null && !bitmap.isRecycled && ui.location != null) FaceFrameView(bitmap, ui)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
        OutlinedButton(onClick = vm::detectFace, enabled = !ui.busy) { Text("Detectar rostro") }
        OutlinedButton(onClick = vm::useGuidedFrame, enabled = !ui.busy) { Text("Marco centrado") }
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(top = 4.dp)) {
        OutlinedButton({ vm.adjust(-0.02, 0.0) }) { Text("◀") }; OutlinedButton({ vm.adjust(0.02, 0.0) }) { Text("▶") }
        OutlinedButton({ vm.adjust(0.0, -0.02) }) { Text("▲") }; OutlinedButton({ vm.adjust(0.0, 0.02) }) { Text("▼") }
        OutlinedButton({ vm.adjust(0.0, 0.0, 1.05) }) { Text("＋") }; OutlinedButton({ vm.adjust(0.0, 0.0, 0.95) }) { Text("−") }
    }
    Button(onClick = vm::confirmFace, enabled = !ui.busy && ui.location != null, modifier = Modifier.fillMaxWidth().padding(top = 12.dp)) { Text(if (ui.busy) "Analizando…" else "Confirmar y descartar la foto") }
    TextButton(onClick = vm::discard, modifier = Modifier.fillMaxWidth()) { Text("Cancelar y descartar la foto") }
}

@Composable
private fun FaceFrameView(bitmap: Bitmap, ui: PersonalColorUi) {
    val loc = ui.location ?: return
    BoxWithConstraints(Modifier.fillMaxWidth().padding(top = 12.dp).aspectRatio(bitmap.width.toFloat() / bitmap.height)) {
        Image(bitmap.asImageBitmap(), contentDescription = "Tu foto, solo en pantalla", contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
        Canvas(Modifier.fillMaxSize()) {
            val k = size.width / bitmap.width
            val b = loc.box
            drawRect(Color(0xFFFFC107), topLeft = Offset((b.left * k).toFloat(), (b.top * k).toFloat()), size = Size((b.width * k).toFloat(), (b.height * k).toFloat()), style = Stroke(width = 4f))
            loc.leftEye?.let { drawCircle(Color(0xFF00BCD4), 8f, Offset((it.x * k).toFloat(), (it.y * k).toFloat())) }
            loc.rightEye?.let { drawCircle(Color(0xFF00BCD4), 8f, Offset((it.x * k).toFloat(), (it.y * k).toFloat())) }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TraitsStep(d: DeclaredTraits, vm: PersonalColorViewModel) {
    Text("Cuéntanos (opcional)", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 16.dp))
    Text("Son datos que tú declaras, no mediciones: ayudan cuando la foto no alcanza. No preguntamos nada de salud, origen ni identidad. Puedes dejarlo en blanco.", style = MaterialTheme.typography.bodyMedium)
    @Composable fun <T> chips(title: String, all: List<T>, sel: T?, label: (T) -> String, set: (T?) -> Unit) {
        Text(title, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 12.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { all.forEach { o -> FilterChip(selected = sel == o, onClick = { set(if (sel == o) null else o) }, label = { Text(label(o)) }) } }
    }
    chips("Metal que sueles preferir", MetalPreference.values().toList(), d.metalPreference, { it.labelEs }) { vm.setDeclared(d.copy(metalPreference = it)) }
    chips("Tu cabello", HairNature.values().toList(), d.hairNature, { it.labelEs }) { vm.setDeclared(d.copy(hairNature = it)) }
    chips("Color de cabello", DeclaredHairColor.values().toList(), d.hairColor, { it.labelEs }) { vm.setDeclared(d.copy(hairColor = it)) }
    chips("Color de ojos", DeclaredEyeColor.values().toList(), d.eyeColor, { it.labelEs }) { vm.setDeclared(d.copy(eyeColor = it)) }
    chips("Si ya conoces tu subtono", listOf(Subtone.WARM, Subtone.NEUTRAL, Subtone.COOL), d.subtone, { it.labelEs }) { vm.setDeclared(d.copy(subtone = it)) }
    Button(onClick = vm::analyze, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) { Text("Ver mi resultado") }
}

@Composable
private fun ResultStep(ui: PersonalColorUi, vm: PersonalColorViewModel) {
    val r = ui.flow.result ?: return
    var correcting by remember { mutableStateOf(false) }
    SummaryView(PersonalColorTexts.fromResult(r))
    Button(onClick = vm::save, enabled = ui.flow.canSave && !ui.savedNow, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) { Text(if (ui.savedNow) "Guardado ✓" else "Guardar resultado (sin foto)") }
    if (!ui.flow.canSave) Text("Con tan poca evidencia no se guarda un resultado. Puedes corregir los valores tú o repetir la foto.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline)
    OutlinedButton(onClick = { correcting = true }, enabled = ui.flow.canCorrect, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Corregir un valor") }
    if (!ui.flow.corrections.isEmpty) TextButton(onClick = vm::clearCorrections, modifier = Modifier.fillMaxWidth()) { Text("Quitar mis correcciones") }
    OutlinedButton(onClick = vm::discard, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Descartar y empezar de nuevo") }
    if (correcting) CorrectionDialog(onDismiss = { correcting = false }, onApply = { correcting = false; vm.correct(it) })
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CorrectionDialog(onDismiss: () -> Unit, onApply: (UserCorrections) -> Unit) {
    var subtone by remember { mutableStateOf<Subtone?>(null) }; var depth by remember { mutableStateOf<DepthLevel?>(null) }
    var intensity by remember { mutableStateOf<IntensityLevel?>(null) }; var contrast by remember { mutableStateOf<ContrastLevel?>(null) }
    var season by remember { mutableStateOf<Season?>(null) }; var sub by remember { mutableStateOf<SubSeason?>(null) }
    AlertDialog(
        onDismissRequest = onDismiss, title = { Text("Corregir (tu palabra manda)") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                @Composable fun <T> row(title: String, all: List<T>, sel: T?, label: (T) -> String, set: (T?) -> Unit) {
                    Text(title, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) { all.forEach { o -> FilterChip(selected = sel == o, onClick = { set(if (sel == o) null else o) }, label = { Text(label(o)) }) } }
                }
                row("Subtono", Subtone.values().filter { it != Subtone.INDETERMINATE }, subtone, { it.labelEs }) { subtone = it }
                row("Luminosidad", DepthLevel.values().toList(), depth, { it.labelEs }) { depth = it }
                row("Saturación", IntensityLevel.values().toList(), intensity, { it.labelEs }) { intensity = it }
                row("Contraste", ContrastLevel.values().toList(), contrast, { it.labelEs }) { contrast = it }
                row("Estación", Season.values().toList(), season, { it.labelEs }) { season = it; if (sub != null && it != null && sub!!.season != it) sub = null }
                row("Subestación", SubSeason.values().filter { season == null || it.season == season }, sub, { it.labelEs }) { sub = it }
            }
        },
        confirmButton = { TextButton(onClick = { onApply(UserCorrections(subtone, depth, intensity, contrast, season, sub)) }, enabled = listOf(subtone, depth, intensity, contrast, season, sub).any { it != null }) { Text("Aplicar") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancelar") } },
    )
}

// ----------------------------------------------------------------------------------------------------- resultado

@Composable
fun SummaryView(s: PersonalColorSummary) {
    Column(Modifier.padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(s.headline, style = MaterialTheme.typography.titleLarge)
        if (s.seasonLine != s.headline) Text(s.seasonLine)
        Text(s.subSeasonLine)
        Text(s.confidenceLine, color = MaterialTheme.colorScheme.outline)
        s.dimensionLines.forEach { Text(it, style = MaterialTheme.typography.bodyMedium) }
        s.metalLine?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
        if (s.qualityAdvice.isNotEmpty()) {
            Text("Sobre tu foto", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
            s.qualityAdvice.forEach { Text("• $it", style = MaterialTheme.typography.bodyMedium) }
        }
        if (s.excludedLines.isNotEmpty()) {
            Text("Zonas que no usamos", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
            s.excludedLines.forEach { Text("• $it", style = MaterialTheme.typography.bodyMedium) }
        }
        PaletteView(s)
        Text("Limitaciones", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        s.limitations.forEach { Text("• $it", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline) }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun PaletteView(s: PersonalColorSummary) {
    val p = s.palette
    if (p == null) { Text("Sin paleta: ${PersonalColorTexts.tierLabel(s.tier).lowercase()}.", modifier = Modifier.padding(top = 8.dp)); return }
    Text(if (p.scope == PaletteScope.REDUCED) "Tu paleta (reducida)" else "Tu paleta", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 12.dp))
    p.notes.forEach { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.outline) }
    fun group(title: String, colors: List<PaletteColor>) = if (colors.isEmpty()) null else title to colors
    listOfNotNull(group("Neutros", p.neutrals), group("Principales", p.principals), group("Secundarios", p.secondaries), group("Acentos", p.accents), group("Con precaución (no es una prohibición)", p.caution)).forEach { (title, colors) ->
        Text(title, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            colors.forEach { c ->
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(Modifier.size(52.dp).background(Color(0xFF000000.toInt() or c.rgb)).border(1.dp, MaterialTheme.colorScheme.outline))
                    Text(c.name, style = MaterialTheme.typography.labelSmall)
                    Text(c.hex, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.outline)
                }
            }
        }
    }
}
