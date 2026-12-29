package app.stylemate.ui.outfits

import android.graphics.BitmapFactory
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.stylemate.core.model.engine.FlatLayLayout
import app.stylemate.core.model.engine.Piece
import app.stylemate.core.model.engine.Role
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.random.Random

/** Superficies del flat lay. Se dibujan por código (sin imágenes ni servicios externos). */
enum class FlatBackground(val labelEs: String, val base: Long, val speck: Long, val kind: Int) {
    CREAM("Crema", 0xFFEFE8DC, 0xFFD9CFBE, 0),
    CONCRETE("Concreto", 0xFFB9B7B3, 0xFF8F8D89, 0),
    CARPET("Alfombra", 0xFF8E8A82, 0xFF6F6B64, 1),
    WOOD("Madera", 0xFFC9A57A, 0xFF9A7650, 2),
    LINEN("Lino", 0xFFE3DCCB, 0xFFC9BFA8, 1),
    CHARCOAL("Carbón", 0xFF2B2B2D, 0xFF4A4A4E, 0),
    LIGHT_WOOD("Madera clara", 0xFFE8D9C4, 0xFFC9B396, 2),
}

private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawSurface(bg: FlatBackground) {
    drawRect(Color(bg.base))
    val rnd = Random(bg.ordinal * 7919 + 13)
    val speck = Color(bg.speck)
    when (bg.kind) {
        2 -> { // vetas de madera: tablones horizontales con líneas suaves
            val plank = size.height / 7f
            for (i in 0 until 7) {
                val y = i * plank
                drawLine(speck.copy(alpha = 0.55f), Offset(0f, y), Offset(size.width, y), strokeWidth = 2f)
                repeat(14) {
                    val yy = y + rnd.nextFloat() * plank
                    val x0 = rnd.nextFloat() * size.width
                    drawLine(speck.copy(alpha = 0.18f), Offset(x0, yy), Offset(x0 + size.width * (0.2f + rnd.nextFloat() * 0.4f), yy), strokeWidth = 1.5f)
                }
            }
        }
        1 -> { // trama: puntos densos de baja opacidad
            repeat(2600) { drawCircle(speck.copy(alpha = 0.10f + rnd.nextFloat() * 0.14f), 1.2f + rnd.nextFloat() * 1.6f, Offset(rnd.nextFloat() * size.width, rnd.nextFloat() * size.height)) }
        }
        else -> { // grano fino
            repeat(1800) { drawCircle(speck.copy(alpha = 0.06f + rnd.nextFloat() * 0.12f), 1f + rnd.nextFloat() * 2.2f, Offset(rnd.nextFloat() * size.width, rnd.nextFloat() * size.height)) }
        }
    }
}

/**
 * Outfit en «flat lay»: las prendas de la persona vistas desde arriba, acomodadas por tipo sobre una superficie.
 * Usa las mismas fotos (recortes) del maniquí; no sube nada ni usa servicios externos.
 */
@Composable
fun FlatLayView(pieces: List<Piece>, thumbs: Map<String, String>, cutouts: Set<String>, modifier: Modifier = Modifier) {
    var bg by rememberSaveable { mutableStateOf(FlatBackground.CREAM) }
    var outerOn by rememberSaveable { mutableStateOf(true) }
    val layout = remember(pieces, outerOn) { FlatLayLayout.plan(pieces, outerOn) }
    val hasOuter = pieces.any { it.role == Role.OUTERWEAR }
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        // El lienzo se ajusta al espacio disponible por ambos lados (alto y ancho), así nada se sale ni se recorta.
        BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 12.dp), contentAlignment = Alignment.Center) {
            val canvasW = minOf(maxWidth, maxHeight / FlatLayLayout.HEIGHT)
            Box(Modifier.width(canvasW).height(canvasW * FlatLayLayout.HEIGHT).clip(RoundedCornerShape(16.dp))) {
                val w = canvasW; val h = canvasW * FlatLayLayout.HEIGHT
                Canvas(Modifier.fillMaxSize()) { drawSurface(bg) }
                layout.placed.forEach { pl ->
                    val s = pl.slot
                    val isCut = pl.piece.id in cutouts
                    val bmp = rememberCropped(thumbs[pl.piece.id], isCut)
                    val box = Modifier.offset(w * s.x, h * (s.y / FlatLayLayout.HEIGHT)).size(w * s.w, h * (s.h / FlatLayLayout.HEIGHT))
                        .graphicsLayer(rotationZ = s.rotation).semantics { contentDescription = pl.piece.name }
                    if (bmp == null) {
                        // Mientras carga o si no hay foto: bloque del color de la prenda.
                        Box(box.padding(6.dp).clip(RoundedCornerShape(10.dp)).background(pl.piece.rgb?.let { Color(0xFF000000.toInt() or it) } ?: Color(0xFFCCCCCC)))
                    } else if (s.pair && isCut && bmp.width.toFloat() / bmp.height >= 1.3f) {
                        Row(box, verticalAlignment = Alignment.CenterVertically) {
                            Image(bmp, null, contentScale = ContentScale.Fit, alignment = Alignment.CenterEnd, modifier = Modifier.weight(1f).fillMaxHeight().graphicsLayer(scaleX = -1f))
                            Image(bmp, null, contentScale = ContentScale.Fit, alignment = Alignment.CenterStart, modifier = Modifier.weight(1f).fillMaxHeight())
                        }
                    } else {
                        val shape = if (isCut) Modifier else Modifier.clip(RoundedCornerShape(8.dp))
                        Image(bmp, pl.piece.name, contentScale = ContentScale.Fit, modifier = box.then(shape))
                    }
                }
            }
        }
        Row(Modifier.padding(top = 8.dp).horizontalScroll(rememberScrollState()).padding(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            FlatBackground.entries.forEach { b -> FilterChip(selected = bg == b, onClick = { bg = b }, label = { Text(b.labelEs) }) }
        }
        if (hasOuter) FilterChip(selected = outerOn, onClick = { outerOn = !outerOn }, label = { Text("Capa exterior") }, modifier = Modifier.padding(top = 4.dp))
        if (layout.omitted.isNotEmpty()) Text(
            "Demasiados accesorios: se muestran ${FlatLayLayout.MAX_ACCESSORIES}. Quita alguno para que el outfit se vea mejor.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(horizontal = 16.dp, vertical = 2.dp),
        )
        Text(
            "Representación ilustrativa con tus fotos, acomodadas automáticamente.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp),
        )
    }
}
