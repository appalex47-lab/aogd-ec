package app.stylemate.ui.outfits

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Canvas
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.foundation.gestures.detectTransformGestures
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.clipRect
import app.stylemate.core.model.AccessoryCategory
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
import app.stylemate.core.model.engine.BodyBuild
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

/** Imágenes ya procesadas (decodificar + limpiar + recortar), compartidas entre aperturas del maniquí: abrirlo de nuevo no repite el trabajo. Solo vive en memoria. */
private object CroppedCache {
    private val lru = object : android.util.LruCache<String, androidx.compose.ui.graphics.ImageBitmap>(24 * 1024 * 1024) {
        override fun sizeOf(key: String, value: androidx.compose.ui.graphics.ImageBitmap) = value.width * value.height * 4
    }
    fun get(k: String) = lru.get(k)
    fun put(k: String, v: androidx.compose.ui.graphics.ImageBitmap) { lru.put(k, v) }
}

/** Decodifica una imagen (reducida si es enorme) y, si trae transparencia, la limpia y la recorta a lo que realmente se ve. Todo fuera del hilo principal. */
@Composable
internal fun rememberCropped(path: String?, cutout: Boolean): androidx.compose.ui.graphics.ImageBitmap? {
    val key = path?.let { "$it|${File(it).lastModified()}|$cutout" }
    val state = produceState(key?.let { CroppedCache.get(it) }, key) {
        value = if (path == null || key == null) null else CroppedCache.get(key) ?: withContext(Dispatchers.IO) {
            runCatching {
                val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeFile(path, opts)
                var sample = 1
                while (opts.outWidth / (sample * 2) >= 1200 || opts.outHeight / (sample * 2) >= 1200) sample *= 2   // basta ~1200 px para una figura en pantalla
                val bmp = BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample }) ?: return@runCatching null
                (if (cutout) cropToContent(defringed(bmp)) else bmp).asImageBitmap().also { CroppedCache.put(key, it) }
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
    // 0 = cerrada (como la foto), 1 = abierta (se ve la prenda de abajo), 2 = quitada
    var outerMode by remember { mutableStateOf(1) }
    val showOuter = outerMode != 2
    val sleeveMap = remember { androidx.compose.runtime.mutableStateMapOf<String, Int>() }
    val plan = remember(pieces, showOuter, cutouts, figure.build) { MannequinLayout.plan(pieces, hasCutout = { it.id in cutouts }, showOuterwear = showOuter, allowPhotos = true, build = figure.build.widthFactor) }
    val hasOuter = pieces.any { it.role == Role.OUTERWEAR }
    val withBackground = plan.placed.count { !it.procedural && it.piece.id !in cutouts }

    var scale by remember { mutableStateOf(1f) }
    var pan by remember { mutableStateOf(Offset.Zero) }
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        // Escenario: la figura es lo principal. Se amplía con pellizco o con «Ampliar»; al volver a 1× se centra sola.
        Box(
            Modifier.weight(1f).fillMaxWidth().clipToBounds().pointerInput(Unit) {
                detectTransformGestures { _, dp, zoom, _ ->
                    scale = (scale * zoom).coerceIn(1f, 3f)
                    pan = if (scale <= 1f) Offset.Zero else pan + dp
                }
            },
        ) {
        BoxWithConstraints(Modifier.align(Alignment.Center).fillMaxHeight().aspectRatio(1f / MannequinLayout.HEIGHT).graphicsLayer(scaleX = scale, scaleY = scale, translationX = pan.x, translationY = pan.y)) {
            val w = maxWidth; val h = maxHeight
            Canvas(Modifier.fillMaxSize()) { drawFigure(size, figure); drawUnderlays(plan.placed.filter { !it.procedural }, size, figure, sleeveMap, openOuter = outerMode == 1) }
            plan.placed.filter { !it.procedural }.forEach { pl ->
                val s = pl.slot
                val bmp = rememberCropped(thumbs[pl.piece.id], pl.piece.id in cutouts)
                if (bmp != null && pl.piece.id in cutouts && (pl.piece.role == Role.TOP || pl.piece.role == Role.OUTERWEAR || pl.piece.role == Role.FULL_BODY)) {
                    LaunchedEffect(bmp) { sleeveMap[pl.piece.id] = withContext(Dispatchers.Default) { sleeveLevel(bmp) } }
                }
                // Un zapato visto de lado (más ancho que alto) se dibuja como par, uno en cada pie, ambos en la misma dirección.
                val singleShoe = bmp != null && pl.piece.role == Role.FOOTWEAR && pl.piece.id in cutouts && bmp.width.toFloat() / bmp.height >= 1.4f
                if (bmp != null && singleShoe) {
                    Box(Modifier.offset(w * s.x, h * (s.y / MannequinLayout.HEIGHT)).size(w * s.w, h * (s.h / MannequinLayout.HEIGHT)).semantics { contentDescription = pl.piece.name }) {
                        // Puntas hacia afuera (como se para una persona): el pie izquierdo va en espejo y el talón queda junto al tobillo.
                        Row(Modifier.fillMaxSize(), verticalAlignment = Alignment.Bottom) {
                            Image(bmp, null, contentScale = ContentScale.Fit, alignment = Alignment.BottomCenter, modifier = Modifier.weight(0.47f).fillMaxHeight().graphicsLayer(scaleX = -1f))
                            Spacer(Modifier.weight(0.06f))
                            Image(bmp, null, contentScale = ContentScale.Fit, alignment = Alignment.BottomCenter, modifier = Modifier.weight(0.47f).fillMaxHeight())
                        }
                    }
                } else if (bmp != null) {
                    val shown = if (outerMode == 1 && pl.piece.role == Role.OUTERWEAR && pl.piece.id in cutouts) remember(bmp) { openFront(bmp) } else bmp
                    // La prenda se acomoda a su zona del cuerpo (largo según el tipo de prenda), estirándose un poco como máximo.
                    // Pantalones y faldas pueden estirarse más a lo largo: tienen que llegar al tobillo (o a su largo) aunque la foto salga ancha.
                    val fit = MannequinLayout.fit(s, bmp.width.toFloat() / bmp.height, maxStretchY = if (pl.piece.role == Role.BOTTOM || pl.piece.role == Role.FULL_BODY) 1.6f else 1.3f)
                    val clip = if (pl.piece.id in cutouts) Modifier else Modifier.clip(RoundedCornerShape(8.dp))
                    Image(
                        shown, pl.piece.name, contentScale = ContentScale.FillBounds,
                        modifier = Modifier.offset(w * fit.x, h * (fit.y / MannequinLayout.HEIGHT)).size(w * fit.w, h * (fit.h / MannequinLayout.HEIGHT)).then(clip),
                    )
                } else {
                    // Mientras carga (o si falla), un bloque del color de la prenda.
                    Canvas(Modifier.offset(w * s.x, h * (s.y / MannequinLayout.HEIGHT)).size(w * s.w, h * (s.h / MannequinLayout.HEIGHT)).clip(RoundedCornerShape(8.dp))) {
                        drawRect(pl.piece.rgb?.let { Color(0xFF000000.toInt() or it) } ?: Color(0xFFCCCCCC))
                    }
                }
            }
            // Accesorios dibujados por código (cinturón, reloj, lentes o sin foto recortada), siempre al frente y en su lugar del cuerpo.
            Canvas(Modifier.fillMaxSize()) { plan.placed.filter { it.procedural }.forEach { drawAccessory(it.piece, size, figure) } }
        }
        TextButton(
            onClick = { if (scale > 1f) { scale = 1f; pan = Offset.Zero } else scale = 1.8f },
            modifier = Modifier.align(Alignment.BottomEnd),
        ) { Text(if (scale > 1f) "Reducir" else "Ampliar") }
        }
        Text(
            "Representación ilustrativa con tus fotos: no simula la tela ni el calce exacto.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp),
        )
        Column(Modifier.heightIn(max = 230.dp).verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
        TextButton(onClick = { customize = !customize }) { Text(if (customize) "Ocultar opciones de la figura" else "Personalizar la figura") }
        if (customize) FigureOptions(figure, onFigure)
        if (hasOuter) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
            Text("Capa exterior", Modifier.padding(end = 4.dp))
            listOf("Cerrada", "Abierta", "Quitada").forEachIndexed { i, label ->
                FilterChip(selected = outerMode == i, onClick = { outerMode = i }, label = { Text(label) })
            }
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
        var listOpen by remember { mutableStateOf(false) }
        TextButton(onClick = { listOpen = !listOpen }) { Text(if (listOpen) "Ocultar prendas usadas" else "Prendas usadas (${pieces.size})") }
        if (listOpen) Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
            pieces.forEach { p ->
                val placed = plan.placed.firstOrNull { it.piece.id == p.id }
                val how = when {
                    p.role == Role.OUTERWEAR && !showOuter -> "Quitada de la vista"
                    placed == null -> "No se dibuja en la figura"
                    placed.procedural -> "Dibujo ilustrativo (no es tu foto)"
                    p.id in cutouts -> "Tu foto, recortada"
                    else -> "Tu foto, con su fondo"
                }
                Row(Modifier.padding(vertical = 2.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(p.name, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
                    Text(how, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        }
    }
}

private fun shade(c: Color, k: Float) = Color(c.red * k, c.green * k, c.blue * k, 1f)



/** Mide en la foto recortada si las mangas llegan abajo (2), son cortas (1): compara el ancho de la prenda a 30 % y a 72 % de su alto. */
private fun sleeveLevel(bmp: androidx.compose.ui.graphics.ImageBitmap): Int {
    val w = bmp.width; val h = bmp.height
    val px = IntArray(w * h); bmp.readPixels(px)
    fun widthAt(y: Int): Int {
        var l = -1; var r = -1
        for (x in 0 until w) if ((px[y * w + x] ushr 24) > 40) { if (l < 0) l = x; r = x }
        return if (l < 0) 0 else r - l + 1
    }
    val mid = widthAt((h * 0.30).toInt().coerceIn(0, h - 1)); val low = widthAt((h * 0.72).toInt().coerceIn(0, h - 1))
    return if (mid == 0 || low >= mid * 0.84) 2 else 1
}

/** Chamarra "abierta": se borra una franja central (con borde suave) para que se vea la prenda de abajo, dejando cuello y frentes. */
private fun openFront(src: androidx.compose.ui.graphics.ImageBitmap): androidx.compose.ui.graphics.ImageBitmap {
    val w = src.width; val h = src.height
    val px = IntArray(w * h); src.readPixels(px)
    val half = (w * 0.16f); val feather = (w * 0.03f).coerceAtLeast(1f); val topCut = (h * 0.12f).toInt()
    for (y in topCut until h) for (x in 0 until w) {
        val d = kotlin.math.abs(x - w / 2f)
        if (d < half + feather) {
            val k = if (d <= half) 0f else ((d - half) / feather)          // 0 = transparente, 1 = intacto
            val a = ((px[y * w + x] ushr 24) * k).toInt().coerceIn(0, 255)
            px[y * w + x] = (a shl 24) or (px[y * w + x] and 0xFFFFFF)
        }
    }
    return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888).asImageBitmap()
}

private val SLEEVELESS = setOf("TANK", "PUFFER_VEST", "VEST_DRESS", "VEST_KNIT", "TOP_CROP_NONE")
private val SHORT_SLEEVE = setOf("TSHIRT", "GRAPHIC_TSHIRT", "SPORT_TSHIRT", "POLO", "HENLEY", "BLOUSE", "BODYSUIT", "TOP_CROP")

/**
 * "Tela" bajo cada prenda, del color de la prenda: cubre el cuerpo donde la prenda debe cubrir (tronco hasta el largo de la prenda,
 * mangas, piernas hasta el dobladillo), para que el outfit se vea completo y no asome la piel por los huecos de una foto plana.
 */
private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawUnderlays(placed: List<MannequinLayout.Placed>, size: Size, spec: FigureSpec, sleeves: Map<String, Int>, openOuter: Boolean = false) {
    val hasOuter = placed.any { it.piece.role == Role.OUTERWEAR }
    val u = size.width
    val g = FigureGeometry.of(spec.body, spec.build)
    val cx = 0.5f; val sh = g.shoulderHalf; val wa = g.waistHalf; val hp = g.hipHalf; val nk = g.neckHalf
    fun p(x: Float, y: Float) = Offset(x * u, y * u)
    fun lerp(a: Float, b: Float, t: Float) = a + (b - a) * t
    for (pl in placed) {
        val piece = pl.piece
        val rgb = piece.rgb ?: continue
        val col = shade(Color(0xFF000000.toInt() or rgb), 0.94f)
        val hem = pl.slot.bottom
        val covers = piece.role
        if (covers == Role.TOP || covers == Role.OUTERWEAR || covers == Role.FULL_BODY) {
            val drawTorso = !(covers == Role.OUTERWEAR && openOuter)   // chamarra abierta: el frente se ve la prenda de abajo
            // Tronco hasta el largo de la prenda (más allá de la cadera, el vuelo crece un poco).
            val torso = Path().apply {
                moveTo((cx - nk) * u, 0.45f * u)
                quadraticBezierTo((cx - sh * 0.7f) * u, 0.475f * u, (cx - sh + 0.02f) * u, 0.585f * u)
                cubicTo((cx - sh + 0.014f) * u, 0.68f * u, (cx - wa - 0.004f) * u, 0.74f * u, (cx - wa - 0.012f) * u, 0.88f * u)
                cubicTo((cx - wa - 0.012f) * u, 0.98f * u, (cx - hp - 0.012f) * u, 1.00f * u, (cx - hp - 0.012f) * u, 1.12f * u)
                lineTo((cx - hp - 0.012f - (hem - 1.12f).coerceAtLeast(0f) * 0.10f) * u, hem * u)
                lineTo((cx + hp + 0.012f + (hem - 1.12f).coerceAtLeast(0f) * 0.10f) * u, hem * u)
                lineTo((cx + hp + 0.012f) * u, 1.12f * u)
                cubicTo((cx + hp + 0.012f) * u, 1.00f * u, (cx + wa + 0.012f) * u, 0.98f * u, (cx + wa + 0.012f) * u, 0.88f * u)
                cubicTo((cx + wa + 0.004f) * u, 0.74f * u, (cx + sh - 0.014f) * u, 0.68f * u, (cx + sh - 0.02f) * u, 0.585f * u)
                quadraticBezierTo((cx + sh * 0.7f) * u, 0.475f * u, (cx + nk) * u, 0.45f * u)
                close()
            }
            if (drawTorso) clipRect(top = 0f, bottom = hem * u) { drawPath(torso, col) }
            // Mangas: largas hasta la muñeca, cortas hasta medio brazo, sin mangas ninguna.
            val sub = piece.subcategory
            val sleeve = when {
                sub in SLEEVELESS -> 0
                covers == Role.TOP && hasOuter -> 0                       // la chamarra ya cubre los brazos
                sleeves[piece.id] != null -> sleeves.getValue(piece.id)   // medido sobre la propia foto recortada
                else -> 0   // sin medida (foto aún cargando o sin recorte): no se inventan mangas
            }
            if (sleeve > 0) for (side in listOf(-1f, 1f)) {
                val sx = cx + side * (sh - 0.012f); val ex = cx + side * (sh + 0.018f); val wx = cx + side * (sh + 0.030f)
                val upperEnd = if (sleeve == 1) 0.74f else 0.88f
                val t = (upperEnd - 0.62f) / (0.88f - 0.62f)
                drawLine(col, p(sx, 0.62f), p(lerp(sx, ex, t), upperEnd), strokeWidth = (g.upperArm + (if (sleeve == 1) 0.010f else 0.028f)) * u, cap = StrokeCap.Round)
                if (sleeve == 2) drawLine(col, p(ex, 0.88f), p(wx, 1.14f), strokeWidth = (g.foreArm + 0.024f) * u, cap = StrokeCap.Round)
            }
        }
        if (covers == Role.BOTTOM || covers == Role.FULL_BODY) {
            val skirtLike = piece.has("skirt") || (covers == Role.FULL_BODY && hem < 1.95f)
            val top = 0.93f
            if (skirtLike) {
                val flare = ((hem - 1.1f) * 0.10f).coerceAtLeast(0f)
                val sk = Path().apply {
                    moveTo((cx - wa - 0.012f) * u, top * u); lineTo((cx + wa + 0.012f) * u, top * u)
                    lineTo((cx + hp + 0.02f + flare) * u, hem * u); lineTo((cx - hp - 0.02f - flare) * u, hem * u); close()
                }
                drawPath(sk, col)
            } else if (piece.has("shorts") || covers == Role.BOTTOM || hem > 1.95f) {
                // Cada pierna como un tubo que se afina; llega hasta el dobladillo (tobillo en pantalón largo).
                for (side in listOf(-1f, 1f)) {
                    fun x(d: Float) = cx + side * d
                    val leg = Path().apply {
                        moveTo(x(0.0f) * u, top * u)
                        lineTo(x(hp + 0.016f) * u, top * u)
                        cubicTo(x(hp + 0.018f) * u, 1.40f * u, x(g.thigh * 0.62f + 0.016f) * u, 1.52f * u, x(g.calf + 0.075f) * u, 1.66f * u)
                        lineTo(x(g.calf + 0.078f) * u, 2.04f * u); lineTo(x(0.018f) * u, 2.04f * u)
                        lineTo(x(0.012f) * u, 1.62f * u); lineTo(x(0.0f) * u, 1.20f * u); close()
                    }
                    clipRect(top = 0f, bottom = hem * u) { drawPath(leg, col) }
                }
            }
        }
    }
}

/** Accesorios dibujados por código con el color de la pieza: se ven puestos aunque no haya foto recortada. */
private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawAccessory(piece: Piece, size: Size, spec: FigureSpec) {
    val u = size.width
    val g = FigureGeometry.of(spec.body, spec.build)
    val col = piece.rgb?.let { Color(0xFF000000.toInt() or it) } ?: Color(0xFF8A8A8A)
    val dark = shade(col, 0.6f)
    val cx = 0.5f
    fun p(x: Float, y: Float) = Offset(x * u, y * u)
    fun sz(w: Float, h: Float) = Size(w * u, h * u)
    when (piece.accessory) {
        AccessoryCategory.BELT -> {
            drawRoundRect(col, p(cx - g.waistHalf - 0.018f, 0.925f), sz(2 * g.waistHalf + 0.036f, 0.034f), CornerRadius(0.006f * u))
            drawRoundRect(dark, p(cx - g.waistHalf - 0.018f, 0.925f), sz(2 * g.waistHalf + 0.036f, 0.034f), CornerRadius(0.006f * u), style = Stroke(1.5f))
            drawRoundRect(Color(0xFFC9B037), p(cx - 0.024f, 0.919f), sz(0.048f, 0.046f), CornerRadius(0.006f * u))
            drawRoundRect(Color(0xFF8C7A1E), p(cx - 0.014f, 0.930f), sz(0.028f, 0.024f), CornerRadius(0.004f * u), style = Stroke(2f))
        }
        AccessoryCategory.WATCH -> {
            val wx = cx - (g.shoulderHalf + 0.030f)
            drawRoundRect(col, p(wx - 0.034f, 1.11f), sz(0.068f, 0.04f), CornerRadius(0.008f * u))
            drawCircle(Color(0xFFD8D8DC), 0.026f * u, p(wx, 1.13f))
            drawCircle(Color(0xFF26262A), 0.021f * u, p(wx, 1.13f))
            drawLine(Color.White, p(wx, 1.13f), p(wx, 1.115f), strokeWidth = 2f); drawLine(Color.White, p(wx, 1.13f), p(wx + 0.011f, 1.135f), strokeWidth = 2f)
        }
        AccessoryCategory.GLASSES -> {
            val r = 0.034f; val y = 0.205f
            for (sx in listOf(-1f, 1f)) {
                drawCircle(Color(0x33222222), r * u, p(cx + sx * 0.046f, y))
                drawCircle(col, r * u, p(cx + sx * 0.046f, y), style = Stroke(3f))
            }
            drawLine(col, p(cx - 0.012f, y), p(cx + 0.012f, y), strokeWidth = 3f)
            drawLine(col, p(cx - 0.080f, y), p(cx - 0.092f, y - 0.004f), strokeWidth = 3f); drawLine(col, p(cx + 0.080f, y), p(cx + 0.092f, y - 0.004f), strokeWidth = 3f)
        }
        AccessoryCategory.CAP -> {
            drawArc(col, 180f, 180f, true, p(cx - 0.10f, 0.045f), sz(0.20f, 0.17f))
            drawRoundRect(dark, p(cx - 0.005f, 0.118f), sz(0.13f, 0.022f), CornerRadius(0.01f * u))
        }
        AccessoryCategory.HAT -> {
            drawRoundRect(col, p(cx - 0.07f, 0.03f), sz(0.14f, 0.11f), CornerRadius(0.04f * u))
            drawOval(shade(col, 0.85f), p(cx - 0.17f, 0.105f), sz(0.34f, 0.055f))
            drawRect(dark, p(cx - 0.07f, 0.095f), sz(0.14f, 0.016f))
        }
        AccessoryCategory.SCARF -> {
            drawRoundRect(col, p(cx - 0.085f, 0.40f), sz(0.17f, 0.055f), CornerRadius(0.025f * u))
            drawRoundRect(shade(col, 0.88f), p(cx + 0.015f, 0.43f), sz(0.05f, 0.20f), CornerRadius(0.012f * u))
        }
        AccessoryCategory.BAG -> {
            val x0 = cx + g.hipHalf + 0.02f
            drawLine(dark, p(cx + g.shoulderHalf * 0.7f, 0.50f), p(x0 + 0.05f, 1.10f), strokeWidth = 4f)
            drawRoundRect(col, p(x0, 1.08f), sz(0.14f, 0.20f), CornerRadius(0.02f * u))
            drawRoundRect(dark, p(x0, 1.08f), sz(0.14f, 0.20f), CornerRadius(0.02f * u), style = Stroke(1.5f))
        }
        AccessoryCategory.BACKPACK -> {
            for (sx in listOf(-1f, 1f)) drawLine(dark, p(cx + sx * 0.10f, 0.47f), p(cx + sx * 0.115f, 0.98f), strokeWidth = 0.032f * u, cap = StrokeCap.Round)
            drawRoundRect(col, p(cx + g.shoulderHalf - 0.01f, 0.60f), sz(0.075f, 0.36f), CornerRadius(0.03f * u))
        }
        else -> Unit
    }
}

/** Figura ilustrada: cuerpo con curvas, piel y cabello elegibles, sin rostro (como un maniquí). */
private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawFigure(size: Size, spec: FigureSpec) {
    val u = size.width
    val g = FigureGeometry.of(spec.body, spec.build)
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

    // Sombra suave en el piso bajo los pies (dos óvalos translúcidos): da apoyo a la figura sin ocultar el calzado.
    drawOval(Color(0x16000000), p(cx - 0.30f, 2.115f), Size(0.60f * u, 0.050f * u))
    drawOval(Color(0x14000000), p(cx - 0.22f, 2.12f), Size(0.44f * u, 0.034f * u))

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
        val sx = cx + side * (sh - 0.012f); val ex = cx + side * (sh + 0.018f); val wx = cx + side * (sh + 0.030f)
        drawLine(edge, p(sx, 0.58f), p(ex, 0.88f), strokeWidth = g.upperArm * u + 2f, cap = StrokeCap.Round)
        drawLine(skin, p(sx, 0.58f), p(ex, 0.88f), strokeWidth = g.upperArm * u, cap = StrokeCap.Round)
        drawLine(edge, p(ex, 0.88f), p(wx, 1.16f), strokeWidth = g.foreArm * u + 2f, cap = StrokeCap.Round)
        drawLine(skin, p(ex, 0.88f), p(wx, 1.16f), strokeWidth = g.foreArm * u, cap = StrokeCap.Round)
        drawOval(skin, p(wx - 0.032f, 1.15f), Size(0.064f * u, 0.095f * u))
    }

    // Tronco: hombros, cintura marcada según la silueta, cadera
    fill(path { f ->
        val l = { d: Float -> f(cx - d) }; val r = { d: Float -> f(cx + d) }
        moveTo(l(nk), f(0.45f))
        quadraticBezierTo(l(sh * 0.72f), f(0.465f), l(sh), f(0.555f))
        cubicTo(l(sh - 0.006f), f(0.68f), l(wa + 0.012f), f(0.74f), l(wa), f(0.88f))
        cubicTo(l(wa), f(0.98f), l(hp), f(1.00f), l(hp), f(1.12f))
        lineTo(f(cx), f(1.18f))
        lineTo(r(hp), f(1.12f))
        cubicTo(r(hp), f(1.00f), r(wa), f(0.98f), r(wa), f(0.88f))
        cubicTo(r(wa + 0.012f), f(0.74f), r(sh - 0.006f), f(0.68f), r(sh), f(0.555f))
        quadraticBezierTo(r(sh * 0.72f), f(0.465f), r(nk), f(0.45f))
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
        Text("Complexión", style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BodyBuild.entries.forEach { b -> FilterChip(selected = f.build == b, onClick = { onChange(f.copy(build = b)) }, label = { Text(b.labelEs) }) }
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

private const val SHOW_MANNEQUIN_MODES = false

@Composable
fun MannequinDialog(pieces: List<Piece>, thumbs: Map<String, String>, cutouts: Set<String>, onClose: () -> Unit, vm: FigureViewModel = hiltViewModel()) {
    val figure by vm.figure.collectAsStateWithLifecycle()
    var savedMode by androidx.compose.runtime.saveable.rememberSaveable { androidx.compose.runtime.mutableStateOf(0) }
    val mode = if (SHOW_MANNEQUIN_MODES) savedMode else 0   // 0 = flat lay, 1 = maniquí con prendas, 2 = maniquí 3D (prueba)
    androidx.compose.ui.window.Dialog(
        onDismissRequest = onClose,
        properties = androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
    ) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
                Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Así se vería tu outfit", Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
                    IconButton(onClick = onClose, modifier = Modifier.size(48.dp)) {
                        Icon(Icons.Filled.Close, contentDescription = "Cerrar", modifier = Modifier.size(24.dp))
                    }
                }
                when (mode) {
                    0 -> FlatLayView(pieces, thumbs, cutouts, Modifier.weight(1f).fillMaxWidth())
                    1 -> MannequinView(pieces, thumbs, cutouts, figure, vm::set, Modifier.weight(1f).fillMaxWidth())
                    else -> Mannequin3DPane(figure.body, figure.build, { vm.set(figure.copy(body = it)) }, { vm.set(figure.copy(build = it)) }, Modifier.weight(1f).fillMaxWidth())
                }
                // Maniquí 2D y 3D ocultos por ahora (se desarrollarán después); el código se conserva. Para volver a mostrarlos: SHOW_MANNEQUIN_MODES = true.
                if (SHOW_MANNEQUIN_MODES) Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally)) {
                    listOf("Flat lay", "Maniquí", "3D (prueba)").forEachIndexed { i, l -> FilterChip(selected = mode == i, onClick = { savedMode = i }, label = { Text(l) }) }
                }
                Button(onClick = onClose, modifier = Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 28.dp)) { Text("Cerrar") }
            }
        }
    }
}
