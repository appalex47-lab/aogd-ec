package app.stylemate.ui.outfits

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.stylemate.core.model.engine.Quality
import coil.compose.AsyncImage
import java.io.File

/** Miniatura de una pieza con su etiqueta; si no hay foto muestra el color (o un recuadro neutro). */
@Composable
fun PieceThumb(path: String?, rgb: Int?, label: String, modifier: Modifier = Modifier, dimmed: Boolean = false, onClick: (() -> Unit)? = null) {
    val clickable = if (onClick != null) Modifier.then(Modifier) else Modifier
    Column(
        modifier.width(84.dp).semantics(mergeDescendants = true) { contentDescription = if (dimmed) "$label, no disponible" else label },
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(
            Modifier.size(84.dp).clip(RoundedCornerShape(12.dp))
                .background(if (path != null) app.stylemate.ui.theme.Ivory else rgb?.let { Color(0xFF000000.toInt() or it) } ?: MaterialTheme.colorScheme.surfaceVariant)
                .alpha(if (dimmed) 0.35f else 1f).then(clickable),
        ) {
            if (path != null) AsyncImage(model = File(path), contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.size(84.dp))
        }
        Text(
            if (dimmed) "No disponible" else label, style = MaterialTheme.typography.labelSmall,
            maxLines = 2, overflow = TextOverflow.Ellipsis,
        )
    }
}

fun qualityLabel(q: String): String = runCatching { Quality.valueOf(q).labelEs }.getOrDefault(q)

fun levelLabel(score: Double): String = when {
    score >= 0.80 -> "Muy bien"; score >= 0.65 -> "Bien"; score >= 0.50 -> "Regular"; else -> "Bajo"
}
