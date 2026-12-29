package app.stylemate.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.stylemate.core.model.NamedColor
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.Source

/**
 * Insignia de procedencia (PRD §6.4): ícono + texto, nunca solo color.
 * ✓ confirmado por el usuario · ✦ sugerido por IA (revisar) · ? sin dato.
 */
@Composable
fun ProvenanceBadge(source: Source, modifier: Modifier = Modifier) {
    val (symbol, text) = when (source) {
        Source.USER -> "✓" to "Confirmado por ti"
        Source.AI -> "✦" to "Sugerido por IA · revísalo"
        Source.UNKNOWN -> "?" to "Sin dato"
    }
    Text(
        text = "$symbol $text",
        style = MaterialTheme.typography.labelMedium,
        color = MaterialTheme.colorScheme.outline,
        modifier = modifier,
    )
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier) {
    Text(text, style = MaterialTheme.typography.titleMedium, modifier = modifier.padding(top = 20.dp, bottom = 8.dp))
}

@Composable
fun EmptyState(title: String, message: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Column(
        modifier = modifier.fillMaxSize().padding(32.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(title, style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        Text(message, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.outline, textAlign = TextAlign.Center)
        if (action != null) {
            Spacer(Modifier.height(20.dp))
            action()
        }
    }
}

/** Menú desplegable con opción "sin indicar" (UX/UI S-25: ningún campo salvo la categoría bloquea el registro). */
@Composable
fun <T> DropdownField(
    label: String,
    options: List<T>,
    selected: T?,
    labelOf: (T) -> String,
    onSelect: (T?) -> Unit,
    modifier: Modifier = Modifier,
    noneLabel: String = "No sé",
) {
    var expanded by remember { mutableStateOf(false) }
    Box(modifier) {
        OutlinedButton(onClick = { expanded = true }, modifier = Modifier.fillMaxWidth()) {
            Text("$label: ${selected?.let(labelOf) ?: noneLabel}", modifier = Modifier.weight(1f))
            Text("▾")
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            DropdownMenuItem(text = { Text(noneLabel) }, onClick = { onSelect(null); expanded = false })
            options.forEach { option ->
                DropdownMenuItem(text = { Text(labelOf(option)) }, onClick = { onSelect(option); expanded = false })
            }
        }
    }
}

/** Círculo de color con nombre accesible. Si está seleccionado lleva un borde grueso y una marca. */
@Composable
fun ColorSwatch(color: NamedColor, selected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val outline = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline.copy(alpha = 0.4f)
    Box(
        modifier = modifier
            .size(44.dp) // área táctil ≥ 44 dp con el borde
            .clip(CircleShape)
            .background(Color(0xFF000000.toInt() or color.rgb))
            .border(BorderStroke(if (selected) 3.dp else 1.dp, outline), CircleShape)
            .clickable(onClick = onClick)
            .semantics {
                contentDescription = color.name
                role = Role.RadioButton
                this.selected = selected
            },
        contentAlignment = Alignment.Center,
    ) {
        if (selected) {
            val onColor = if (isLight(color.rgb)) Color.Black else Color.White
            Text("✓", color = onColor)
        }
    }
}

private fun isLight(rgb: Int): Boolean {
    val r = (rgb shr 16) and 0xFF
    val g = (rgb shr 8) and 0xFF
    val b = rgb and 0xFF
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150
}

/** Rejilla de colores nombrados. `selected` admite uno o varios. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ColorPalette(selected: Set<Int>, onToggle: (Int) -> Unit, modifier: Modifier = Modifier) {
    FlowRow(modifier = modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        NamedColors.all.forEach { color ->
            ColorSwatch(color, selected = color.rgb in selected, onClick = { onToggle(color.rgb) })
        }
    }
}

fun colorLabel(rgb: Int?): String = rgb?.let { NamedColors.nameOf(it) ?: NamedColors.nearestName(it) } ?: "Sin color"
