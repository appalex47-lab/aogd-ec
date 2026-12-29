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
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChange
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.photo.Wand
import app.stylemate.ui.garment.photoUriOf
import app.stylemate.ui.theme.Ivory
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import javax.inject.Inject
import kotlin.math.max
import kotlin.math.min

/** Un paso de edición. Se guardan los pasos (no copias de la imagen) para poder deshacer rehaciendo desde la imagen inicial. */
class Stroke2(
    val kind: Kind,
    val radius: Float = 0f,
    val points: MutableList<Offset> = mutableListOf(),
    val seed: Offset = Offset.Zero,
    val tolerance: Int = 0,
) {
    enum class Kind { ERASE, RESTORE, WAND, ISLANDS }
    val restore get() = kind == Kind.RESTORE
}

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

    /** Quita una región de la imagen (los píxeles marcados) volviéndolos transparentes. */
    private fun clear(mask: BooleanArray) {
        val w = edit.width; val h = edit.height
        val px = IntArray(w * h); edit.getPixels(px, 0, w, 0, 0, w, h)
        for (i in px.indices) if (mask[i]) px[i] = 0
        edit.setPixels(px, 0, w, 0, 0, w, h)
    }

    /** Aplica un paso completo. Devuelve cuántos píxeles tocó (los de varita/sueltos), o -1 en pinceladas. */
    fun apply(s: Stroke2): Int = when (s.kind) {
        Stroke2.Kind.ERASE, Stroke2.Kind.RESTORE -> { paintStroke(s); -1 }
        Stroke2.Kind.WAND -> {
            val w = edit.width; val h = edit.height
            val px = IntArray(w * h); edit.getPixels(px, 0, w, 0, 0, w, h)
            val sel = Wand.select(px, w, h, s.seed.x.toInt(), s.seed.y.toInt(), s.tolerance)
            if (sel == null) 0 else { clear(sel); sel.count { it } }
        }
        Stroke2.Kind.ISLANDS -> {
            val w = edit.width; val h = edit.height
            val px = IntArray(w * h); edit.getPixels(px, 0, w, 0, 0, w, h)
            val sel = Wand.islands(px, w, h)
            clear(sel); sel.count { it }
        }
    }

    fun paintStroke(s: Stroke2) {
        if (s.points.isEmpty()) return
        paintSegment(s, s.points[0], s.points[0])
        for (i in 1 until s.points.size) paintSegment(s, s.points[i - 1], s.points[i])
    }

    /** Repite todos los pasos guardados desde la imagen inicial. */
    fun rebuild() { reset(); strokes.forEach { apply(it) } }

    fun undo(): Boolean {
        if (strokes.isEmpty()) return false
        strokes.removeAt(strokes.size - 1)
        rebuild()
        return true
    }

    private fun reset() { AndroidCanvas(edit).apply { drawColor(0, PorterDuff.Mode.CLEAR); drawBitmap(initial, 0f, 0f, null) } }
    fun release() { edit.recycle(); initial.recycle(); base?.recycle() }
}

enum class EditTool(val label: String) { MOVE("Mover"), ERASE("Borrar"), RESTORE("Restaurar"), WAND("Varita") }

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
    var tool by remember { mutableStateOf(EditTool.ERASE) }
    var brushDp by remember { mutableFloatStateOf(28f) }
    var tolerance by remember { mutableFloatStateOf(30f) }
    var showErased by remember { mutableStateOf(true) }
    var version by remember { mutableIntStateOf(0) }
    var message by remember { mutableStateOf<String?>("Con dos dedos acercas la imagen. Elige \"Mover\" para desplazarla con un dedo.") }
    val view = remember { ViewState() }

    Column(Modifier.fillMaxSize().safeDrawingPadding()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            TextButton(onCancel) { Text("✕ Cancelar") }
            Spacer(Modifier.weight(1f))
            TextButton(onClick = { editor?.undo(); version++; message = null }, enabled = editor?.strokes?.isNotEmpty() == true) { Text("Deshacer") }
            Button(onClick = { vm.save(onDone) }, enabled = editor != null && !vm.saving) { Text(if (vm.saving) "Guardando…" else "Listo") }
        }
        if (editor == null) {
            Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                if (vm.error != null) Text(vm.error!!, modifier = Modifier.padding(24.dp)) else CircularProgressIndicator()
            }
        } else {
            Box(Modifier.weight(1f).fillMaxWidth()) {
                EditCanvas(editor, view, tool, brushDp, tolerance.toInt(), showErased, version, Modifier.fillMaxSize(),
                    onChanged = { version++ },
                    onNote = { message = it })
                Column(Modifier.align(Alignment.BottomEnd).padding(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    SmallFloatingActionButton({ view.zoomBy(1.5f) }) { Text("＋") }
                    SmallFloatingActionButton({ view.zoomBy(1f / 1.5f) }) { Text("－") }
                    SmallFloatingActionButton({ view.reset() }) { Text("1×") }
                }
            }
            Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
                message?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline) }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    EditTool.entries.forEach { t ->
                        FilterChip(selected = tool == t, onClick = { tool = t; message = when (t) {
                            EditTool.MOVE -> "Arrastra con un dedo para mover la imagen."
                            EditTool.WAND -> "Toca una zona y se borra todo lo conectado de un color parecido."
                            else -> null
                        } }, label = { Text(t.label) }, enabled = t != EditTool.RESTORE || vm.canRestore)
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (tool == EditTool.WAND) {
                        Text("Parecido", style = MaterialTheme.typography.labelLarge)
                        Slider(tolerance, { tolerance = it }, valueRange = 5f..90f, modifier = Modifier.weight(1f).padding(horizontal = 12.dp))
                    } else {
                        Text("Pincel", style = MaterialTheme.typography.labelLarge)
                        Slider(brushDp, { brushDp = it }, valueRange = 8f..70f, modifier = Modifier.weight(1f).padding(horizontal = 12.dp))
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    OutlinedButton(onClick = {
                        val s = Stroke2(Stroke2.Kind.ISLANDS)
                        val n = editor.apply(s)
                        if (n > 0) { editor.strokes += s; message = "Quitamos las piezas sueltas que no son la prenda." } else message = "No encontramos piezas sueltas."
                        version++
                    }) { Text("Quitar piezas sueltas") }
                    Spacer(Modifier.weight(1f))
                    FilterChip(selected = showErased, onClick = { showErased = !showErased; version++ }, label = { Text("Ver lo borrado") })
                }
            }
        }
    }
}

/** Zoom y desplazamiento de la imagen en pantalla, compartidos con los botones. */
class ViewState {
    var zoom by mutableFloatStateOf(1f)
    var pan by mutableStateOf(Offset.Zero)
    var size by mutableStateOf(IntSize.Zero)
    fun zoomBy(f: Float) {
        val nz = (zoom * f).coerceIn(1f, 10f)
        pan *= nz / zoom   // se acerca hacia el centro de la vista
        zoom = nz
        if (zoom == 1f) pan = Offset.Zero
    }
    fun reset() { zoom = 1f; pan = Offset.Zero }
}

@Composable
private fun EditCanvas(
    editor: CutoutEditor, view: ViewState, tool: EditTool, brushDp: Float, tolerance: Int, showErased: Boolean, version: Int,
    modifier: Modifier, onChanged: () -> Unit, onNote: (String?) -> Unit,
) {
    val density = LocalDensity.current
    var cursor by remember { mutableStateOf<Offset?>(null) }
    val imageBitmap: ImageBitmap = remember(editor) { editor.edit.asImageBitmap() }
    val toolRef by rememberUpdatedState(tool)
    val brushRef by rememberUpdatedState(brushDp)
    val tolRef by rememberUpdatedState(tolerance)

    Box(modifier.background(Ivory)) {
        Canvas(
            Modifier.fillMaxSize()
                .onSizeChanged { view.size = it }
                .pointerInput(editor) {
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        val w = view.size.width.toFloat(); val h = view.size.height.toFloat()
                        if (w <= 0f) return@awaitEachGesture
                        val fit = min(w / editor.edit.width, h / editor.edit.height)
                        val ox = (w - editor.edit.width * fit) / 2f; val oy = (h - editor.edit.height * fit) / 2f
                        val c = Offset(w / 2f, h / 2f)
                        fun toImage(p: Offset): Offset { val q = (p - view.pan - c) / view.zoom + c; return Offset((q.x - ox) / fit, (q.y - oy) / fit) }
                        val mode = toolRef
                        val painting = mode == EditTool.ERASE || mode == EditTool.RESTORE
                        var stroke: Stroke2? = null
                        var last = toImage(down.position)
                        if (painting) {
                            val r = with(density) { brushRef.dp.toPx() } / (view.zoom * fit) / 2f
                            stroke = Stroke2(if (mode == EditTool.ERASE) Stroke2.Kind.ERASE else Stroke2.Kind.RESTORE, r).also { s ->
                                s.points += last; editor.paintSegment(s, last, last); onChanged()
                            }
                            cursor = down.position
                        }
                        var multi = false; var moved = false
                        val slop = viewConfiguration.touchSlop
                        do {
                            val event = awaitPointerEvent()
                            val pressed = event.changes.filter { it.pressed }
                            if (pressed.size >= 2) {
                                if (!multi) {
                                    multi = true; cursor = null
                                    // Lo que se pintó con el primer dedo era el inicio de un gesto de zoom: se descarta.
                                    if (stroke != null) { stroke = null; editor.rebuild(); onChanged() }
                                }
                                val z = event.calculateZoom(); val pn = event.calculatePan()
                                val nz = (view.zoom * z).coerceIn(1f, 10f)
                                view.pan = (view.pan + pn) * (nz / view.zoom).let { if (z == 1f) 1f else it }
                                view.zoom = nz
                                if (view.zoom == 1f) view.pan = Offset.Zero
                                event.changes.forEach { if (it.positionChange() != Offset.Zero) it.consume() }
                            } else if (pressed.size == 1 && !multi) {
                                val ch = pressed[0]
                                if ((ch.position - down.position).getDistance() > slop) moved = true
                                when {
                                    mode == EditTool.MOVE -> { view.pan += ch.positionChange(); ch.consume() }
                                    stroke != null -> {
                                        val p = toImage(ch.position)
                                        editor.paintSegment(stroke, last, p); stroke.points += p; last = p; cursor = ch.position; onChanged(); ch.consume()
                                    }
                                }
                            }
                        } while (event.changes.any { it.pressed })
                        cursor = null
                        if (!multi) {
                            if (stroke != null) editor.strokes += stroke
                            else if (mode == EditTool.WAND && !moved) {
                                val s = Stroke2(Stroke2.Kind.WAND, seed = toImage(down.position), tolerance = tolRef)
                                val n = editor.apply(s)
                                if (n > 0) editor.strokes += s else onNote("Ahí no hay prenda que borrar.")
                            }
                        }
                        onChanged()
                    }
                },
        ) {
            val iw = editor.edit.width; val ih = editor.edit.height
            val fit = min(size.width / iw, size.height / ih)
            val dw = iw * fit; val dh = ih * fit
            val off = Offset((size.width - dw) / 2f, (size.height - dh) / 2f)
            val center = Offset(size.width / 2f, size.height / 2f)
            version.let { }
            withTransform({ translate(view.pan.x, view.pan.y); scale(view.zoom, view.zoom, pivot = center) }) {
                if (showErased) editor.baseImage?.let { drawImage(it, dstOffset = IntOffset(off.x.toInt(), off.y.toInt()), dstSize = IntSize(dw.toInt(), dh.toInt()), alpha = 0.3f) }
                drawImage(imageBitmap, dstOffset = IntOffset(off.x.toInt(), off.y.toInt()), dstSize = IntSize(dw.toInt(), dh.toInt()))
            }
            val cur = cursor
            if (cur != null) {
                val brushPx = with(density) { brushRef.dp.toPx() }
                drawCircle(Color(0x66000000), radius = brushPx / 2f, center = cur, style = Stroke(2f))
                // Lupa: círculo ampliado sobre el dedo, para ver el detalle del trazo sin que el dedo lo tape.
                val lr = with(density) { 56.dp.toPx() }; val mag = 2.5f
                var lc = Offset(cur.x, cur.y - lr * 2.1f)
                if (lc.y - lr < 0f) lc = Offset(cur.x, cur.y + lr * 2.1f)
                lc = Offset(lc.x.coerceIn(lr, size.width - lr), lc.y.coerceIn(lr, size.height - lr))
                val q = (cur - view.pan - center) / view.zoom + center
                val ip = Offset((q.x - off.x) / fit, (q.y - off.y) / fit)               // punto de la imagen bajo el dedo
                val half = lr / (fit * view.zoom * mag)                                 // mitad del lado visible, en px de imagen
                val path = androidx.compose.ui.graphics.Path().apply { addOval(androidx.compose.ui.geometry.Rect(lc, lr)) }
                clipPath(path) {
                    drawRect(Ivory, topLeft = lc - Offset(lr, lr), size = androidx.compose.ui.geometry.Size(lr * 2, lr * 2))
                    val src = IntOffset((ip.x - half).toInt(), (ip.y - half).toInt()); val ss = IntSize((half * 2).toInt().coerceAtLeast(2), (half * 2).toInt().coerceAtLeast(2))
                    val dst = IntOffset((lc.x - lr).toInt(), (lc.y - lr).toInt()); val ds = IntSize((lr * 2).toInt(), (lr * 2).toInt())
                    if (src.x >= 0 && src.y >= 0 && src.x + ss.width <= iw && src.y + ss.height <= ih) {
                        if (showErased) editor.baseImage?.let { drawImage(it, srcOffset = src, srcSize = ss, dstOffset = dst, dstSize = ds, alpha = 0.3f) }
                        drawImage(imageBitmap, srcOffset = src, srcSize = ss, dstOffset = dst, dstSize = ds)
                    }
                    drawCircle(Color(0x99000000), radius = (brushPx / 2f) * mag, center = lc, style = Stroke(2f))
                }
                drawCircle(Color(0xFF222222), radius = lr, center = lc, style = Stroke(3f))
            }
        }
    }
}
