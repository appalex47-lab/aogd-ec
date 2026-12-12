package app.stylemate.ui.outfits

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Canvas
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
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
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
fun MannequinView(pieces: List<Piece>, thumbs: Map<String, String>, cutouts: Set<String>, modifier: Modifier = Modifier) {
    var showOuter by remember { mutableStateOf(true) }
    val plan = remember(pieces, showOuter, cutouts) { MannequinLayout.plan(pieces, hasCutout = { it.id in cutouts }, showOuterwear = showOuter, allowPhotos = true) }
    val hasOuter = pieces.any { it.role == Role.OUTERWEAR }
    val withBackground = plan.placed.count { it.piece.id !in cutouts }

    Column(modifier.verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
        BoxWithConstraints(Modifier.fillMaxWidth(0.72f).aspectRatio(1f / MannequinLayout.HEIGHT)) {
            val w = maxWidth; val h = maxHeight
            Canvas(Modifier.fillMaxSize()) { drawFigure(size) }
            plan.placed.forEach { pl ->
                val s = pl.slot
                val bmp = rememberCropped(thumbs[pl.piece.id], pl.piece.id in cutouts)
                Box(
                    Modifier.offset(w * s.x, h * (s.y / MannequinLayout.HEIGHT)).size(w * s.w, h * (s.h / MannequinLayout.HEIGHT))
                        .semantics { contentDescription = pl.piece.name },
                    contentAlignment = if (s.alignTop) Alignment.TopCenter else Alignment.BottomCenter,
                ) {
                    // Un zapato visto de lado (más ancho que alto) se dibuja como par, uno en cada pie, ambos en la misma dirección.
                    val singleShoe = bmp != null && pl.piece.role == Role.FOOTWEAR && pl.piece.id in cutouts && bmp.width.toFloat() / bmp.height >= 1.8f
                    if (bmp != null && singleShoe) {
                        Row(Modifier.fillMaxSize(), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.Bottom) {
                            repeat(2) { Image(bmp, null, contentScale = ContentScale.Fit, alignment = Alignment.BottomCenter, modifier = Modifier.weight(1f).fillMaxHeight()) }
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

private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawFigure(size: Size) {
    val u = size.width                       // 1.0 de ancho = size.width; la altura es 2.2 u
    val body = Color(0xFFE6E1D8); val edge = Color(0xFFD2CBBF)
    fun o(x: Float, y: Float) = Offset(x * u, y * u)
    // Brazos y piernas como trazos redondeados
    fun limb(x1: Float, y1: Float, x2: Float, y2: Float, wd: Float) {
        drawLine(edge, o(x1, y1), o(x2, y2), strokeWidth = wd * u + 2f, cap = StrokeCap.Round)
        drawLine(body, o(x1, y1), o(x2, y2), strokeWidth = wd * u, cap = StrokeCap.Round)
    }
    limb(0.29f, 0.52f, 0.22f, 1.12f, 0.085f); limb(0.71f, 0.52f, 0.78f, 1.12f, 0.085f)          // brazos
    limb(0.43f, 1.10f, 0.42f, 2.02f, 0.13f); limb(0.57f, 1.10f, 0.58f, 2.02f, 0.13f)            // piernas
    // Tronco
    drawRoundRect(edge, o(0.29f, 0.45f) - Offset(1f, 1f), Size(0.42f * u + 2f, 0.70f * u + 2f), CornerRadius(0.08f * u))
    drawRoundRect(body, o(0.29f, 0.45f), Size(0.42f * u, 0.70f * u), CornerRadius(0.08f * u))
    // Cuello y cabeza
    drawRoundRect(body, o(0.46f, 0.36f), Size(0.08f * u, 0.12f * u), CornerRadius(0.03f * u))
    drawOval(edge, o(0.405f, 0.07f) - Offset(1f, 1f), Size(0.19f * u + 2f, 0.30f * u + 2f))
    drawOval(body, o(0.405f, 0.07f), Size(0.19f * u, 0.30f * u))
    // Pies
    drawOval(body, o(0.35f, 2.0f), Size(0.14f * u, 0.12f * u)); drawOval(body, o(0.51f, 2.0f), Size(0.14f * u, 0.12f * u))
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MannequinDialog(pieces: List<Piece>, thumbs: Map<String, String>, cutouts: Set<String>, onClose: () -> Unit) {
    AlertDialog(
        onDismissRequest = onClose,
        title = { Text("Así se vería") },
        text = { MannequinView(pieces, thumbs, cutouts, Modifier.heightIn(max = 560.dp)) },
        confirmButton = { TextButton(onClick = onClose) { Text("Cerrar") } },
    )
}
