package app.stylemate.ui.photo

import android.graphics.Bitmap
import android.graphics.Canvas as AndroidCanvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.net.Uri
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChange
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.ui.garment.photoUriOf
import app.stylemate.ui.theme.Ivory
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import javax.inject.Inject
import kotlin.math.max
import kotlin.math.min

/** Un trazo del pincel, en coordenadas del lienzo (píxeles de la imagen). */
class Stroke2(val restore: Boolean, val radius: Float, val points: MutableList<Offset> = mutableListOf())

/**
 * Edición manual del recorte. Se guardan los trazos y no copias de la imagen: deshacer = rehacer la imagen
 * inicial y repetir los trazos menos el último. Así la memoria no crece con cada trazo.
 */
class CutoutEditor(private val initial: Bitmap, private val base: Bitmap?) {
    val edit: Bitmap = initial.copy(Bitmap.Config.ARGB_8888, true)
    val strokes = mutableListOf<Stroke2>()
    /** Foto completa para mostrar tenue lo que se borró. */
    val baseImage: ImageBitmap? = base?.asImageBitmap()
    private val erasePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR); style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    private val maskPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN); style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND; color = android.graphics.Color.WHITE }
    private val canRestore get() = base != null

    /** Pinta el tramo `from→to` de [s] (si es el primer punto, un punto redondo). */
    fun paintSegment(s: Stroke2, from: Offset, to: Offset) {
        val r = s.radius
        val path = Path().apply { moveTo(from.x, from.y); lineTo(to.x + 0.01f, to.y + 0.01f) }
        if (!s.restore) {
            erasePaint.strokeWidth = r * 2
            AndroidCanvas(edit).drawPath(path, erasePaint)
        } else if (canRestore) {
            val pad = r.toInt() + 2
            val l = (min(from.x, to.x).toInt() - pad).coerceAtLeast(0); val t = (min(from.y, to.y).toInt() - pad).coerceAtLeast(0)
            val rr = (max(from.x, to.x).toInt() + pad).coerceAtMost(edit.width); val bb = (max(from.y, to.y).toInt() + pad).coerceAtMost(edit.height)
            if (rr <= l || bb <= t) return
            val tmp = Bitmap.createBitmap(rr - l, bb - t, Bitmap.Config.ARGB_8888)
            try {
                val c = AndroidCanvas(tmp)
                c.drawBitmap(base!!, -l.toFloat(), -t.toFloat(), null)
                path.offset(-l.toFloat(), -t.toFloat())
                maskPaint.strokeWidth = r * 2
                c.drawPath(path, maskPaint)
                AndroidCanvas(edit).drawBitmap(tmp, l.toFloat(), t.toFloat(), null)
            } finally { tmp.recycle() }
        }
    }

    fun paintStroke(s: Stroke2) {
        if (s.points.isEmpty()) return
        paintSegment(s, s.points[0], s.points[0])
        for (i in 1 until s.points.size) paintSegment(s, s.points[i - 1], s.points[i])
    }

    fun undo(): Boolean {
        if (strokes.isEmpty()) return false
        strokes.removeAt(strokes.size - 1)
        reset(); strokes.forEach { paintStroke(it) }
        return true
    }

    fun clearAll() { strokes.clear(); reset() }
    private fun reset() { AndroidCanvas(edit).apply { drawColor(0, PorterDuff.Mode.CLEAR); drawBitmap(initial, 0f, 0f, null) } }
    fun release() { edit.recycle(); initial.recycle(); base?.recycle() }
}

@HiltViewModel
class EditPhotoViewModel @Inject constructor(saved: SavedStateHandle, private val photos: PhotoStore) : ViewModel() {
    private val processedUri: Uri? = saved.get<String>("processed")?.takeIf { it.isNotBlank() }?.let(::photoUriOf)
    private val baseUri: Uri? = saved.get<String>("base")?.takeIf { it.isNotBlank() }?.let(::photoUriOf)
    var editor by mutableStateOf<CutoutEditor?>(null); private set
    var error by mutableStateOf<String?>(null); private set
    var saving by mutableStateOf(false); private set
    var canRestore by mutableStateOf(false); private set

    init {
        viewModelScope.launch {
            try {
                val e = withContext(Dispatchers.Default) {
                    val p = processedUri ?: error("sin imagen")
                    val img = photos.decodeOriented(p, 1536)
                    val b = baseUri?.let { runCatching { photos.decodeOriented(it, 1536) }.getOrNull() }
                    CutoutEditor(img, b?.takeIf { it.width == img.width && it.height == img.height })
                }
                canRestore = baseUri != null
                editor = e
            } catch (t: Throwable) { if (t is kotlinx.coroutines.CancellationException) throw t; error = "No pudimos abrir la imagen para corregirla." }
        }
    }

    fun save(onDone: (Uri) -> Unit) {
        val e = editor ?: return
        saving = true
        viewModelScope.launch {
            try { onDone(photos.stagePng(e.edit)) } catch (t: Exception) { error = "No pudimos guardar los cambios. Intenta de nuevo." } finally { saving = false }
        }
    }

    override fun onCleared() { editor?.release() }
}

@Composable
fun EditPhotoScreen(onCancel: () -> Unit, onDone: (Uri) -> Unit, vm: EditPhotoViewModel = hiltViewModel()) {
    val editor = vm.editor
    var restoreMode by remember { mutableStateOf(false) }
    var brushDp by remember { mutableFloatStateOf(28f) }
    var showErased by remember { mutableStateOf(true) }
    var version by remember { mutableIntStateOf(0) }
    var showHelp by remember { mutableStateOf(true) }

    Column(Modifier.fillMaxSize().safeDrawingPadding()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            TextButton(onCancel) { Text("✕ Cancelar") }
            Spacer(Modifier.weight(1f))
            TextButton(onClick = { editor?.undo(); version++ }, enabled = editor?.strokes?.isNotEmpty() == true) { Text("Deshacer") }
            Button(onClick = { vm.save(onDone) }, enabled = editor != null && !vm.saving) { Text(if (vm.saving) "Guardando…" else "Listo") }
        }
        if (editor == null) {
            Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                if (vm.error != null) Text(vm.error!!, modifier = Modifier.padding(24.dp)) else CircularProgressIndicator()
            }
        } else {
            EditCanvas(editor, restoreMode, brushDp, showErased, version, Modifier.weight(1f).fillMaxWidth(), onChanged = { version++ })
            Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
                if (showHelp) Text("Pasa un dedo para pintar. Con dos dedos acercas y mueves la imagen.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    FilterChip(selected = !restoreMode, onClick = { restoreMode = false; showHelp = false }, label = { Text("Borrar") })
                    FilterChip(selected = restoreMode, onClick = { restoreMode = true; showHelp = false }, label = { Text("Restaurar") }, enabled = vm.canRestore)
                    Spacer(Modifier.weight(1f))
                    FilterChip(selected = showErased, onClick = { showErased = !showErased; version++ }, label = { Text("Ver lo borrado") })
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Pincel", style = MaterialTheme.typography.labelLarge)
                    Slider(brushDp, { brushDp = it }, valueRange = 8f..70f, modifier = Modifier.weight(1f).padding(horizontal = 12.dp))
                }
            }
        }
    }
}

@Composable
private fun EditCanvas(editor: CutoutEditor, restoreMode: Boolean, brushDp: Float, showErased: Boolean, version: Int, modifier: Modifier, onChanged: () -> Unit) {
    val density = LocalDensity.current
    var zoom by remember { mutableFloatStateOf(1f) }
    var pan by remember { mutableStateOf(Offset.Zero) }
    var size by remember { mutableStateOf(IntSize.Zero) }
    var cursor by remember { mutableStateOf<Offset?>(null) }
    val imageBitmap: ImageBitmap = remember(editor) { editor.edit.asImageBitmap() }
    val restoreRef by rememberUpdatedState(restoreMode)
    val brushRef by rememberUpdatedState(brushDp)

    Box(modifier.background(Ivory)) {
        Canvas(
            Modifier.fillMaxSize()
                .onSizeChanged { size = it }
                .pointerInput(editor) {
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        val w = size.width.toFloat(); val h = size.height.toFloat()
                        if (w <= 0f) return@awaitEachGesture
                        val fit = min(w / editor.edit.width, h / editor.edit.height)
                        val ox = (w - editor.edit.width * fit) / 2f; val oy = (h - editor.edit.height * fit) / 2f
                        val c = Offset(w / 2f, h / 2f)
                        fun toImage(p: Offset): Offset { val q = (p - pan - c) / zoom + c; return Offset((q.x - ox) / fit, (q.y - oy) / fit) }
                        val radiusImg = { with(density) { brushRef.dp.toPx() } / (zoom * fit) / 2f }
                        var stroke: Stroke2? = Stroke2(restoreRef, radiusImg()).also { s ->
                            val p = toImage(down.position); s.points += p; editor.paintSegment(s, p, p); onChanged()
                        }
                        cursor = down.position
                        var last = toImage(down.position)
                        do {
                            val event = awaitPointerEvent()
                            val pressed = event.changes.filter { it.pressed }
                            if (pressed.size >= 2) {
                                // Dos dedos: acercar/mover. El trazo que se haya empezado se conserva tal cual.
                                stroke?.let { editor.strokes += it }; stroke = null; cursor = null
                                val z = event.calculateZoom(); val pn = event.calculatePan()
                                zoom = (zoom * z).coerceIn(1f, 8f); pan += pn
                                event.changes.forEach { if (it.positionChange() != Offset.Zero) it.consume() }
                            } else if (pressed.size == 1 && stroke != null) {
                                val ch = pressed[0]; val p = toImage(ch.position)
                                editor.paintSegment(stroke, last, p); stroke.points += p; last = p; cursor = ch.position; onChanged()
                                ch.consume()
                            }
                        } while (event.changes.any { it.pressed })
                        stroke?.let { editor.strokes += it }
                        cursor = null; onChanged()
                    }
                },
        ) {
            version.let { }
            val fit = min(this.size.width / editor.edit.width, this.size.height / editor.edit.height)
            val dw = editor.edit.width * fit; val dh = editor.edit.height * fit
            val off = Offset((this.size.width - dw) / 2f, (this.size.height - dh) / 2f)
            withTransform({ translate(pan.x, pan.y); scale(zoom, zoom, pivot = Offset(this@Canvas.size.width / 2f, this@Canvas.size.height / 2f)) }) {
                if (showErased) editor.baseImage?.let { drawImage(it, dstOffset = androidx.compose.ui.unit.IntOffset(off.x.toInt(), off.y.toInt()), dstSize = IntSize(dw.toInt(), dh.toInt()), alpha = 0.3f) }
                drawImage(imageBitmap, dstOffset = androidx.compose.ui.unit.IntOffset(off.x.toInt(), off.y.toInt()), dstSize = IntSize(dw.toInt(), dh.toInt()))
            }
            cursor?.let { drawCircle(Color(0x66000000), radius = with(density) { brushRef.dp.toPx() } / 2f, center = it, style = Stroke(2f)) }
        }
    }
}
