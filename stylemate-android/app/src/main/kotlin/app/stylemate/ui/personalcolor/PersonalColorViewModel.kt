package app.stylemate.ui.personalcolor

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.repo.CorrectionOverwriteException
import app.stylemate.core.data.repo.PersonalColorRepository
import app.stylemate.core.model.personalcolor.DeclaredTraits
import app.stylemate.core.model.personalcolor.FaceImageSession
import app.stylemate.core.model.personalcolor.FaceLocation
import app.stylemate.core.model.personalcolor.GuidedFrameLocator
import app.stylemate.core.model.personalcolor.PcStep
import app.stylemate.core.model.personalcolor.PersonalColorFlow
import app.stylemate.core.model.personalcolor.PersonalColorFlowState
import app.stylemate.core.model.personalcolor.UserCorrections
import app.stylemate.core.model.personalcolor.toProfile
import app.stylemate.personalcolor.AndroidFaceDetectorLocator
import app.stylemate.personalcolor.FaceImageDecoder
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import javax.inject.Inject

data class PersonalColorUi(
    val flow: PersonalColorFlowState = PersonalColorFlowState(),
    val loaded: Boolean = false,
    val busy: Boolean = false,
    val message: String? = null,
    /** Hay una foto en memoria (solo durante la captura y la confirmación del rostro). */
    val hasImage: Boolean = false,
    val imageVersion: Int = 0,
    val imageWidth: Int = 0,
    val imageHeight: Int = 0,
    val location: FaceLocation? = null,
    val savedNow: Boolean = false,
)

/**
 * C3.4 — La foto vive **solo** en [session] (memoria del ViewModel; nunca en `SavedStateHandle`, `Bundle` ni disco). Se cierra al confirmar el rostro
 * (a partir de ahí solo hay estadísticas), al cancelar, al salir de la app y en `onCleared`.
 */
@HiltViewModel
class PersonalColorViewModel @Inject constructor(
    private val repo: PersonalColorRepository,
    @ApplicationContext private val context: Context,
) : ViewModel() {
    private val _ui = MutableStateFlow(PersonalColorUi())
    val ui: StateFlow<PersonalColorUi> = _ui
    private var session: FaceImageSession? = null
    private var clearedCorrections = false

    init { viewModelScope.launch { val saved = runCatching { repo.load() }.getOrNull(); _ui.update { it.copy(flow = PersonalColorFlow.begin(saved), loaded = true) } } }

    private fun flow(f: (PersonalColorFlowState) -> PersonalColorFlowState) = _ui.update { it.copy(flow = f(it.flow), message = null, savedNow = false) }
    private fun message(m: String?) = _ui.update { it.copy(message = m) }

    private fun closeSession() {
        session?.close(); session = null
        _ui.update { it.copy(hasImage = false, location = null, imageWidth = 0, imageHeight = 0) }
    }

    // ------------------------------------------------------------------------------------------------ navegación
    fun start() = flow(PersonalColorFlow::toSource)
    fun back() { if (_ui.value.flow.step == PcStep.LOCATE) closeSession(); flow(PersonalColorFlow::back) }

    /** Descarta todo lo medido y cierra la foto. Lo guardado no se toca. */
    fun discard() { closeSession(); clearedCorrections = false; flow(PersonalColorFlow::discard) }

    /** La app pasa a segundo plano: no se conserva la foto. */
    fun onBackgrounded() {
        if (session == null) return
        closeSession()
        _ui.update { it.copy(flow = PersonalColorFlow.toSource(it.flow), message = "Cerramos la foto al salir de la app. Vuelve a elegirla cuando quieras seguir.") }
    }

    override fun onCleared() { session?.close(); session = null }

    // ---------------------------------------------------------------------------------------------------- imagen
    fun onGalleryPicked(uri: Uri?) {
        if (uri == null) return
        _ui.update { it.copy(busy = true, message = null) }
        viewModelScope.launch {
            val s = withContext(Dispatchers.IO) { FaceImageDecoder.fromUri(context.contentResolver, uri) }
            if (s == null) { _ui.update { it.copy(busy = false, message = "No pudimos abrir esa imagen. Prueba con otra.") } } else adopt(s)
        }
    }

    fun onCaptured(result: Result<FaceImageSession>) {
        result.onSuccess { adopt(it) }.onFailure { message("No se pudo tomar la foto. Inténtalo de nuevo.") }
    }

    private fun adopt(s: FaceImageSession) {
        session?.close(); session = s
        val loc = s.withPixels { GuidedFrameLocator().locate(it) }
        _ui.update { it.copy(flow = PersonalColorFlow.imageReady(it.flow), busy = false, hasImage = true, imageVersion = it.imageVersion + 1, imageWidth = s.width, imageHeight = s.height, location = loc, message = null) }
    }

    /** Copia para mostrar; quien la pide debe reciclarla. `null` si no hay foto. */
    fun createPreview(): Bitmap? = try {
        session?.withPixels { Bitmap.createBitmap(it.argb, 0, it.width, it.width, it.height, Bitmap.Config.ARGB_8888) }
    } catch (e: Exception) { null } catch (e: OutOfMemoryError) { null }

    fun detectFace() {
        val s = session ?: return
        _ui.update { it.copy(busy = true, message = null) }
        viewModelScope.launch {
            val found = withContext(Dispatchers.Default) { runCatching { s.locate(AndroidFaceDetectorLocator()) }.getOrNull() }
            _ui.update {
                if (found != null) it.copy(busy = false, location = found, message = "Encontramos un rostro. Revisa el marco y ajústalo si hace falta.")
                else it.copy(busy = false, message = "No encontramos un rostro automáticamente. Ajusta el marco a mano.")
            }
        }
    }

    fun useGuidedFrame() { val s = session ?: return; _ui.update { it.copy(location = s.withPixels { p -> GuidedFrameLocator().locate(p) }, message = null) } }

    fun adjust(dx: Double, dy: Double, scale: Double = 1.0) {
        val loc = _ui.value.location ?: return
        val w = _ui.value.imageWidth.toDouble(); val h = _ui.value.imageHeight.toDouble()
        _ui.update { it.copy(location = runCatching { loc.adjusted(dx * w, dy * h, scale) }.getOrDefault(loc)) }
    }

    fun confirmFace() {
        val s = session ?: return; val loc = _ui.value.location ?: return
        _ui.update { it.copy(busy = true, message = null) }
        viewModelScope.launch {
            val input = withContext(Dispatchers.Default) { runCatching { s.measure(loc, _ui.value.flow.declared, _ui.value.flow.corrections, System.currentTimeMillis()) }.getOrNull() }
            closeSession()   // la foto ya no se necesita: de aquí en adelante solo hay estadísticas
            if (input == null) _ui.update { it.copy(busy = false, flow = PersonalColorFlow.toSource(it.flow), message = "No pudimos analizar la foto. Intenta con otra.") }
            else _ui.update { it.copy(busy = false, flow = PersonalColorFlow.measured(it.flow, input, loc.source)) }
        }
    }

    // ------------------------------------------------------------------------------------------ rasgos y resultado
    fun setDeclared(d: DeclaredTraits) = flow { PersonalColorFlow.setDeclared(it, d) }
    fun analyze() = flow(PersonalColorFlow::analyze)
    fun correct(c: UserCorrections) = flow { PersonalColorFlow.correct(it, c.copy(confirmedAtMillis = System.currentTimeMillis())) }
    fun clearCorrections() { clearedCorrections = true; flow(PersonalColorFlow::clearCorrections) }

    fun save() {
        val st = _ui.value.flow; val r = st.result ?: return
        if (!st.canSave) return
        viewModelScope.launch {
            val profile = r.toProfile(System.currentTimeMillis(), st.declared)
            runCatching { repo.save(profile, clearingCorrections = clearedCorrections) }
                .onSuccess { clearedCorrections = false; _ui.update { it.copy(flow = PersonalColorFlow.saved(it.flow, profile), savedNow = true, message = "Guardado en este teléfono (solo valores, sin foto).") } }
                .onFailure { e -> message(if (e is CorrectionOverwriteException) "No se guardó: se perderían correcciones tuyas. Vuelve a analizar." else "No pudimos guardar. Tus datos no cambiaron.") }
        }
    }

    fun deleteProfile() {
        _ui.update { it.copy(busy = true) }
        viewModelScope.launch {
            runCatching { repo.deleteProfile() }
                .onSuccess { clearedCorrections = false; _ui.update { it.copy(busy = false, flow = PersonalColorFlow.begin(null), message = "Borramos tu perfil de color y lo purgamos del teléfono.") } }
                .onFailure { _ui.update { it.copy(busy = false, message = "No pudimos borrar el perfil. Inténtalo de nuevo.") } }
        }
    }
}
