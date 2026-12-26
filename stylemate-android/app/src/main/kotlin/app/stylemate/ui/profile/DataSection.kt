package app.stylemate.ui.profile

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import app.stylemate.core.data.backup.BackupException
import app.stylemate.core.data.backup.BackupManager
import app.stylemate.core.data.backup.IntegrityChecker
import app.stylemate.core.data.backup.IntegrityReport
import app.stylemate.ui.components.SectionTitle
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import javax.inject.Inject

data class DataUiState(
    val busy: Boolean = false,
    val message: String? = null,
    val isError: Boolean = false,
    val report: IntegrityReport? = null,
    /** Hay un respaldo validado que se aplicará al reabrir la app. */
    val restorePending: Boolean = false,
    val demoCount: Int = 0,
    /** D1: el perfil de color derivado NO viaja en el respaldo salvo autorización expresa en cada exportación. */
    val includePersonalColor: Boolean = false,
)

@HiltViewModel
class DataViewModel @Inject constructor(
    private val backups: BackupManager,
    private val integrity: IntegrityChecker,
    private val feedback: app.stylemate.core.data.repo.FeedbackRepository,
    private val settings: app.stylemate.di.SettingsStore,
    private val demo: app.stylemate.demo.DemoSeeder,
    @dagger.hilt.android.qualifiers.ApplicationContext private val context: android.content.Context,
) : ViewModel() {
    private val _state = MutableStateFlow(DataUiState(restorePending = BackupManager.hasPendingRestore(context)))
    val state: StateFlow<DataUiState> = _state

    init { refreshDemo() }
    private fun refreshDemo() { viewModelScope.launch { runCatching { demo.count() }.onSuccess { n -> _state.update { it.copy(demoCount = n) } } } }

    fun loadDemo() = run("Cargando prendas de ejemplo…") {
        val n = demo.load(); refreshDemo()
        _state.update { it.copy(message = if (n == 0) "Los ejemplos ya estaban cargados." else "Listo: se agregaron $n prendas y accesorios de ejemplo. Míralos en Armario.", isError = false) }
    }

    fun removeDemo() = run("Quitando ejemplos…") {
        val n = demo.remove(); refreshDemo()
        _state.update { it.copy(message = "Se quitaron $n ejemplos. Lo que tú registraste no se tocó.", isError = false) }
    }

    fun suggestedName(): String = "StyleMate-" + SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()) + ".stylemate"

    fun setIncludePersonalColor(v: Boolean) = _state.update { it.copy(includePersonalColor = v) }

    fun export(target: Uri) = run("Creando respaldo…") {
        val include = _state.value.includePersonalColor
        val s = backups.export(target, includePersonalColor = include)
        _state.update { it.copy(includePersonalColor = false) }   // la autorización vale para una sola exportación
        _state.update { it.copy(message = "Respaldo guardado: ${s.photos} fotos.", isError = false) }
    }

    fun stageRestore(source: Uri) = run("Revisando el respaldo…") {
        backups.stageRestore(source)
        _state.update { it.copy(restorePending = true, message = null) }
    }

    fun clearLearning() = run("Borrando…") {
        feedback.clearLearning()
        _state.update { it.copy(message = "Listo: se borraron tus calificaciones y el historial de uso.", isError = false) }
    }

    fun revokeWeather() = viewModelScope.launch { settings.setWeatherConsent(false); _state.update { it.copy(message = "Clima automático desactivado.", isError = false) } }

    fun check() = run("Revisando tus datos…") {
        _state.update { it.copy(report = integrity.check(), message = null) }
    }

    fun cleanOrphans() = run("Limpiando…") {
        val r = _state.value.report ?: return@run
        val n = integrity.cleanOrphans(r)
        _state.update { it.copy(report = integrity.check(), message = "Se eliminaron $n archivos sobrantes.", isError = false) }
    }

    private fun run(label: String, block: suspend () -> Unit) {
        if (_state.value.busy) return
        _state.update { it.copy(busy = true, message = label, isError = false) }
        viewModelScope.launch {
            try { block() } catch (e: BackupException) {
                _state.update { it.copy(message = e.message, isError = true) }
            } catch (e: Exception) {
                _state.update { it.copy(message = "Algo salió mal. Tus datos no se modificaron.", isError = true) }
            } finally { _state.update { it.copy(busy = false) } }
        }
    }
}

@Composable
fun DataSection(onOpenReview: () -> Unit = {}, vm: DataViewModel = hiltViewModel()) {
    val s by vm.state.collectAsStateWithLifecycle()
    var confirmRestore by remember { mutableStateOf<Uri?>(null) }
    var confirmClear by remember { mutableStateOf(false) }
    val exporter = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")) { it?.let(vm::export) }
    val importer = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { confirmRestore = it }

    SectionTitle("Mis datos")
    Text("Un respaldo guarda tus prendas y fotos en un archivo que tú eliges dónde conservar. Es la única copia fuera del teléfono.", style = MaterialTheme.typography.bodyMedium)
    androidx.compose.foundation.layout.Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
        androidx.compose.material3.Switch(checked = s.includePersonalColor, onCheckedChange = vm::setIncludePersonalColor, enabled = !s.busy)
        Text("Incluir mi perfil de color personal en este respaldo (apagado por defecto; nunca incluye fotos)", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(start = 12.dp))
    }
    OutlinedButton({ exporter.launch(vm.suggestedName()) }, enabled = !s.busy, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Crear respaldo") }
    OutlinedButton({ importer.launch(arrayOf("*/*")) }, enabled = !s.busy, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Restaurar desde un respaldo") }
    OutlinedButton(vm::check, enabled = !s.busy, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Revisar integridad de mis datos") }

    SectionTitle("Armario de ejemplo")
    Text("Para probar la app sin fotos: carga ropa y accesorios de ejemplo con distintos colores, estampados, formalidades y temporadas. Se pueden quitar de una vez sin tocar lo que tú registres.", style = MaterialTheme.typography.bodyMedium)
    OutlinedButton(vm::loadDemo, enabled = !s.busy, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Cargar prendas de ejemplo") }
    if (s.demoCount > 0) OutlinedButton(vm::removeDemo, enabled = !s.busy, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Quitar los ${s.demoCount} ejemplos") }

    SectionTitle("Aprendizaje y privacidad")
    Text("Tus calificaciones y los outfits que marcas como usados ajustan un poco las propuestas (nunca excluyen prendas y se olvidan con el tiempo). Puedes borrarlos cuando quieras.", style = MaterialTheme.typography.bodyMedium)
    OutlinedButton({ confirmClear = true }, enabled = !s.busy, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Borrar mis calificaciones e historial de uso") }
    OutlinedButton(vm::revokeWeather, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Desactivar el clima automático") }

    SectionTitle("Para estilistas")
    Text("Revisa las propuestas del motor y califícalas para calibrar las reglas. Las revisiones se quedan en este teléfono.", style = MaterialTheme.typography.bodyMedium)
    OutlinedButton(onOpenReview, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Abrir panel de revisión") }

    s.message?.let { Text(it, color = if (s.isError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface, modifier = Modifier.padding(top = 8.dp)) }
    if (s.restorePending) {
        Text(
            "Respaldo listo. Cierra la app por completo y vuelve a abrirla para aplicarlo. Tus datos actuales se conservan hasta entonces.",
            color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 8.dp),
        )
    }
    s.report?.let { r ->
        Column(Modifier.padding(top = 8.dp)) {
            Text(
                if (r.healthy) "Todo en orden: ${r.photosReferenced} fotos revisadas." else "Se encontraron problemas.",
                style = MaterialTheme.typography.titleSmall,
            )
            if (!r.databaseOk) Text("La base de datos reporta errores. Crea un respaldo y contáctanos.", color = MaterialTheme.colorScheme.error)
            if (r.missingFiles.isNotEmpty()) Text("${r.missingFiles.size} fotos que aparecen en tus prendas ya no existen en el teléfono. Puedes volver a tomar la foto desde el detalle de la prenda.", color = MaterialTheme.colorScheme.error)
            if (r.orphanFiles.isNotEmpty()) {
                Text("${r.orphanFiles.size} archivos sobrantes ocupan espacio sin usarse.")
                TextButton(vm::cleanOrphans, enabled = !s.busy) { Text("Eliminar sobrantes") }
            }
        }
    }

    if (confirmClear) {
        AlertDialog(
            onDismissRequest = { confirmClear = false },
            title = { Text("¿Borrar calificaciones e historial?") },
            text = { Text("Se borran tus calificaciones y las fechas de uso de tus outfits. Tus prendas y outfits guardados no se tocan.") },
            confirmButton = { TextButton({ confirmClear = false; vm.clearLearning() }) { Text("Borrar") } },
            dismissButton = { TextButton({ confirmClear = false }) { Text("Cancelar") } },
        )
    }
    confirmRestore?.let { uri ->
        AlertDialog(
            onDismissRequest = { confirmRestore = null },
            title = { Text("¿Restaurar este respaldo?") },
            text = { Text("Reemplazará tus prendas y fotos actuales por las del respaldo. Se aplica al reabrir la app y lo actual se conserva hasta entonces.") },
            confirmButton = { TextButton({ confirmRestore = null; vm.stageRestore(uri) }) { Text("Restaurar") } },
            dismissButton = { TextButton({ confirmRestore = null }) { Text("Cancelar") } },
        )
    }
}
