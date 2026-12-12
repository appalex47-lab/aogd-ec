package app.stylemate.ui.outfits

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.shape.CircleShape
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.stylemate.core.model.engine.FigureCodec
import app.stylemate.di.SettingsStore
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.stylemate.core.model.engine.BodyShape
import app.stylemate.core.model.engine.FigureGeometry
import app.stylemate.core.model.engine.FigurePalette
import app.stylemate.core.model.engine.FigureSpec
import app.stylemate.core.model.engine.HairStyle
import app.stylemate.core.model.engine.MannequinLayout
import app.stylemate.core.model.engine.Piece
import app.stylemate.core.model.engine.Role
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/** Decodifica una imagen y, si trae transparencia, la recorta a lo que realmente se ve para que la prenda llene su zona. */
@Composable
private fun rememberCropped(path: String?, cutout: Boolean): androidx.compose.ui.graphics.ImageBitmap? {
    val state = produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, path, cutout) {
        value = if (path == null) null else withContext(Dispatchers.IO) {
            runCatching {
                val bmp = BitmapFactory.decodeFile(path) ?: return@runCatching null
                (if (cutout) cropToContent(defringed(bmp)) else bmp).asImageBitmap()
            }.getOrNull()
        }
    }
    return state.value
}

/** Quita restos claros pegados al borde de un recorte oscuro (solo en lo que se dibuja; la foto guardada no cambia). */
private fun defringed(src: Bitmap): Bitmap {
    if (!src.hasAlpha()) return src
    val w = src.width; val h = src.height
    val px = IntArray(w * h); src.getPixels(px, 0, w, 0, 0, w, h)
    if (app.stylemate.core.model.photo.Defringe.apply(px, w, h) == 0) return src
    return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
}

private fun cropToContent(src: Bitmap): Bitmap {
    if (!src.hasAlpha()) return src
    val w = src.width; val h = src.height
    val px = IntArray(w * h); src.getPixels(px, 0, w, 0, 0, w, h)
    var l = w; var t = h; var r = -1; var b = -1
    for (y in 0 until h) for (x in 0 until w) if ((px[y * w + x] ushr 24) > 24) {
        if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y
    }
    if (r < l || b < t) return src
    return Bitmap.createBitmap(src, l, t, r - l + 1, b - t + 1)
}

/**
 * Maniquí 2D: una figura neutra con las prendas del outfit en capas. Es un collage ordenado con los recortes de la persona;
 * no simula la caída de la tela ni se ajusta al cuerpo.
 */
@Composable
fun MannequinView(pieces: List<Piece>, thumbs: Map<String, String>, cutouts: Set<String>, figure: FigureSpec, onFigure: (FigureSpec) -> Unit, modifier: Modifier = Modifier) {
    var customize by remember { mutableStateOf(false) }
    var showOuter by remember { mutableStateOf(true) }
    val plan = remember(pieces, showOuter, cutouts) { MannequinLayout.plan(pieces, hasCutout = { it.id in cutouts }, showOuterwear = showOuter, allowPhotos = true) }
    val hasOuter = pieces.any { it.role == Role.OUTERWEAR }
    val withBackground = plan.placed.count { it.piece.id !in cutouts }

    Column(modifier.verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
        BoxWithConstraints(Modifier.fillMaxWidth(0.72f).aspectRatio(1f / MannequinLayout.HEIGHT)) {
            val w = maxWidth; val h = maxHeight
            Canvas(Modifier.fillMaxSize()) { drawFigure(size, figure) }
            plan.placed.forEach { pl ->
                val s = pl.slot
                val bmp = rememberCropped(thumbs[pl.piece.id], pl.piece.id in cutouts)
                Box(
                    Modifier.offset(w * s.x, h * (s.y / MannequinLayout.HEIGHT)).size(w * s.w, h * (s.h / MannequinLayout.HEIGHT))
                        .semantics { contentDescription = pl.piece.name },
                    contentAlignment = if (s.alignTop) Alignment.TopCenter else Alignment.BottomCenter,
                ) {
                    // Un zapato visto de lado (más ancho que alto) se dibuja como par, uno en cada pie, ambos en la misma dirección.
                    val singleShoe = bmp != null && pl.piece.role == Role.FOOTWEAR && pl.piece.id in cutouts && bmp.width.toFloat() / bmp.height >= 1.4f
                    if (bmp != null && singleShoe) {
                        // Puntas hacia afuera (como se para una persona): el pie izquierdo va en espejo y el talón queda junto al tobillo.
                        Row(Modifier.fillMaxSize(), verticalAlignment = Alignment.Bottom) {
                            Image(bmp, null, contentScale = ContentScale.Fit, alignment = Alignment.BottomCenter, modifier = Modifier.weight(0.46f).fillMaxHeight().graphicsLayer(scaleX = -1f))
                            Spacer(Modifier.weight(0.08f))
                            Image(bmp, null, contentScale = ContentScale.Fit, alignment = Alignment.BottomCenter, modifier = Modifier.weight(0.46f).fillMaxHeight())
                        }
                    } else if (bmp != null) {
                        val clip = if (pl.piece.id in cutouts) Modifier else Modifier.clip(RoundedCornerShape(8.dp))
                        Image(bmp, null, contentScale = ContentScale.Fit, alignment = if (s.alignTop) Alignment.TopCenter else Alignment.BottomCenter, modifier = Modifier.fillMaxSize().then(clip))
                    } else {
                        // Mientras carga (o si falla), un bloque del color de la prenda.
                        Canvas(Modifier.fillMaxSize().clip(RoundedCornerShape(8.dp))) { drawRect(pl.piece.rgb?.let { Color(0xFF000000.toInt() or it) } ?: Color(0xFFCCCCCC)) }
                    }
                }
            }
        }
        TextButton(onClick = { customize = !customize }) { Text(if (customize) "Ocultar opciones de la figura" else "Personalizar la figura") }
        if (customize) FigureOptions(figure, onFigure)
        if (hasOuter) Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 8.dp)) {
            Text("Mostrar la capa exterior", Modifier.padding(end = 12.dp))
            Switch(checked = showOuter, onCheckedChange = { showOuter = it })
        }
        if (withBackground > 0) Text(
            "$withBackground ${if (withBackground == 1) "prenda se ve" else "prendas se ven"} con su fondo porque no tienen recorte. Corrígelo en Editar prenda › Corregir imagen.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 8.dp, start = 16.dp, end = 16.dp),
        )
        if (plan.strip.isNotEmpty()) {
            Text("Sin lugar en la figura", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 12.dp))
            Row(Modifier.padding(top = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                plan.strip.forEach { p -> PieceThumb(thumbs[p.id], p.rgb, p.name) }
            }
        }
    }
}

private fun shade(c: Color, k: Float) = Color(c.red * k, c.green * k, c.blue * k, 1f)

/** Figura ilustrada: cuerpo con curvas, piel y cabello elegibles, sin rostro (como un maniquí). */
private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawFigure(size: Size, spec: FigureSpec) {
    val u = size.width
    val g = FigureGeometry.of(spec.body)
    val skin = Color(0xFF000000.toInt() or spec.skinRgb); val edge = shade(skin, 0.88f)
    val hair = Color(0xFF000000.toInt() or spec.hairRgb)
    fun p(x: Float, y: Float) = Offset(x * u, y * u)
    fun path(build: Path.(f: (Float) -> Float) -> Unit): Path = Path().apply { build { it * u } }
    fun fill(path: Path) { drawPath(path, edge, style = Stroke(width = 1.5f)); drawPath(path, skin) }

    val sh = g.shoulderHalf; val wa = g.waistHalf; val hp = g.hipHalf; val nk = g.neckHalf
    val cx = 0.5f

    // Cabello de atrás (medio y largo) y cuello
    if (spec.hairStyle == HairStyle.LONG) drawRoundRect(hair, p(cx - 0.125f, 0.10f), Size(0.25f * u, 0.50f * u), CornerRadius(0.10f * u))
    if (spec.hairStyle == HairStyle.MEDIUM) drawRoundRect(hair, p(cx - 0.115f, 0.10f), Size(0.23f * u, 0.30f * u), CornerRadius(0.09f * u))
    drawRoundRect(skin, p(cx - nk, 0.33f), Size(2 * nk * u, 0.16f * u), CornerRadius(0.02f * u))

    // Piernas (muslo ancho que se afina hasta el tobillo)
    for (side in listOf(-1f, 1f)) {
        fun x(d: Float) = cx + side * d
        fill(path { f ->
            moveTo(f(x(0.004f)), f(1.15f))
            cubicTo(f(x(hp * 0.55f)), f(1.17f), f(x(hp)), f(1.12f), f(x(hp)), f(1.10f))
            cubicTo(f(x(hp - 0.005f)), f(1.40f), f(x(g.thigh * 0.62f)), f(1.52f), f(x(g.calf + 0.060f)), f(1.62f))
            cubicTo(f(x(g.calf + 0.075f)), f(1.80f), f(x(0.085f)), f(1.92f), f(x(0.082f)), f(2.03f))
            lineTo(f(x(0.030f)), f(2.03f))
            cubicTo(f(x(0.035f)), f(1.92f), f(x(0.012f)), f(1.76f), f(x(0.020f)), f(1.62f))
            cubicTo(f(x(0.012f)), f(1.50f), f(x(0.008f)), f(1.30f), f(x(0.004f)), f(1.15f))
            close()
        })
        // pie
        drawOval(skin, p(x(0.030f) - (if (side < 0) 0.085f else 0f), 2.02f), Size(0.085f * u, 0.09f * u))
    }

    // Brazos: brazo y antebrazo con codo, mano al final
    for (side in listOf(-1f, 1f)) {
        val sx = cx + side * (sh - 0.012f); val ex = cx + side * (sh + 0.030f); val wx = cx + side * (sh + 0.055f)
        drawLine(edge, p(sx, 0.55f), p(ex, 0.88f), strokeWidth = g.upperArm * u + 2f, cap = StrokeCap.Round)
        drawLine(skin, p(sx, 0.55f), p(ex, 0.88f), strokeWidth = g.upperArm * u, cap = StrokeCap.Round)
        drawLine(edge, p(ex, 0.88f), p(wx, 1.16f), strokeWidth = g.foreArm * u + 2f, cap = StrokeCap.Round)
        drawLine(skin, p(ex, 0.88f), p(wx, 1.16f), strokeWidth = g.foreArm * u, cap = StrokeCap.Round)
        drawOval(skin, p(wx - 0.032f, 1.15f), Size(0.064f * u, 0.095f * u))
    }

    // Tronco: hombros, cintura marcada según la silueta, cadera
    fill(path { f ->
        val l = { d: Float -> f(cx - d) }; val r = { d: Float -> f(cx + d) }
        moveTo(l(nk), f(0.45f))
        quadraticBezierTo(l(sh * 0.72f), f(0.455f), l(sh), f(0.53f))
        cubicTo(l(sh - 0.006f), f(0.68f), l(wa + 0.012f), f(0.74f), l(wa), f(0.88f))
        cubicTo(l(wa), f(0.98f), l(hp), f(1.00f), l(hp), f(1.12f))
        lineTo(f(cx), f(1.18f))
        lineTo(r(hp), f(1.12f))
        cubicTo(r(hp), f(1.00f), r(wa), f(0.98f), r(wa), f(0.88f))
        cubicTo(r(wa + 0.012f), f(0.74f), r(sh - 0.006f), f(0.68f), r(sh), f(0.53f))
        quadraticBezierTo(r(sh * 0.72f), f(0.455f), r(nk), f(0.45f))
        close()
    })

    // Cabeza (sin rostro) y cabello de arriba: el cabello es un óvalo un poco mayor y la cara un óvalo más bajo encima.
    val headCy = 0.215f
    if (spec.hairStyle != HairStyle.NONE) drawOval(hair, p(cx - 0.100f, headCy - 0.155f), Size(0.200f * u, 0.300f * u))
    val faceTop = if (spec.hairStyle == HairStyle.NONE) headCy - 0.145f else headCy - 0.118f
    val faceH = (headCy + 0.145f) - faceTop
    drawOval(edge, p(cx - 0.087f, faceTop) - Offset(1f, 1f), Size(0.174f * u + 2f, faceH * u + 2f))
    drawOval(skin, p(cx - 0.087f, faceTop), Size(0.174f * u, faceH * u))
    if (spec.hairStyle == HairStyle.LONG || spec.hairStyle == HairStyle.MEDIUM) {
        // mechones a los lados de la cara
        drawRoundRect(hair, p(cx - 0.100f, headCy - 0.06f), Size(0.026f * u, 0.17f * u), CornerRadius(0.013f * u))
        drawRoundRect(hair, p(cx + 0.074f, headCy - 0.06f), Size(0.026f * u, 0.17f * u), CornerRadius(0.013f * u))
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun FigureOptions(f: FigureSpec, onChange: (FigureSpec) -> Unit) {
    @Composable fun swatches(title: String, colors: List<Int>, names: List<String>, selected: Int, pick: (Int) -> Unit) {
        Text(title, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            colors.forEachIndexed { i, c ->
                Box(
                    Modifier.size(44.dp).clickable(role = androidx.compose.ui.semantics.Role.RadioButton) { pick(i) }
                        .semantics { contentDescription = names[i] + if (i == selected) ", elegido" else "" },
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        Modifier.size(32.dp).clip(CircleShape).background(Color(0xFF000000.toInt() or c))
                            .border(if (i == selected) 3.dp else 1.dp, if (i == selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline, CircleShape),
                    )
                }
            }
        }
    }
    Column(Modifier.fillMaxWidth().padding(horizontal = 8.dp)) {
        Text("Silueta", style = MaterialTheme.typography.labelLarge)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BodyShape.entries.forEach { b -> FilterChip(selected = f.body == b, onClick = { onChange(f.copy(body = b)) }, label = { Text(b.labelEs) }) }
        }
        swatches("Tono de piel", FigurePalette.skin, FigurePalette.skinNames, f.skin) { onChange(f.copy(skin = it)) }
        Text("Cabello", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            HairStyle.entries.forEach { h -> FilterChip(selected = f.hairStyle == h, onClick = { onChange(f.copy(hairStyle = h)) }, label = { Text(h.labelEs) }) }
        }
        if (f.hairStyle != HairStyle.NONE) swatches("Color de cabello", FigurePalette.hair, FigurePalette.hairNames, f.hairColor) { onChange(f.copy(hairColor = it)) }
    }
}

@HiltViewModel
class FigureViewModel @Inject constructor(private val settings: SettingsStore) : ViewModel() {
    val figure: StateFlow<FigureSpec> = settings.figure.map { FigureCodec.decode(it) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, FigureSpec())
    fun set(spec: FigureSpec) { viewModelScope.launch { settings.setFigure(FigureCodec.encode(spec)) } }
}

@Composable
fun MannequinDialog(pieces: List<Piece>, thumbs: Map<String, String>, cutouts: Set<String>, onClose: () -> Unit, vm: FigureViewModel = hiltViewModel()) {
    val figure by vm.figure.collectAsStateWithLifecycle()
    AlertDialog(
        onDismissRequest = onClose,
        title = { Text("Así se vería") },
        text = { MannequinView(pieces, thumbs, cutouts, figure, vm::set, Modifier.heightIn(max = 560.dp)) },
        confirmButton = { TextButton(onClick = onClose) { Text("Cerrar") } },
    )
}
