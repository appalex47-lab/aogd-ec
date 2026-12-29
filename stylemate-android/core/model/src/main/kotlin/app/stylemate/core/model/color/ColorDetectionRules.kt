package app.stylemate.core.model.color

import app.stylemate.core.model.Accessory
import app.stylemate.core.model.Garment
import app.stylemate.core.model.Source
import app.stylemate.core.model.photo.GarmentAnalysis
import app.stylemate.core.model.withAiSuggestion

/** Texto compacto de los colores secundarios medidos: `rgb:share;rgb:share` (enteros y decimales, sin dependencias). */
object ColorDetectionCodec {
    fun encode(list: List<ColorShare>): String = list.joinToString(";") { "${it.rgb and 0xFFFFFF}:${"%.4f".format(java.util.Locale.ROOT, it.share)}" }

    fun decode(text: String?): List<ColorShare> = text.orEmpty().split(';').mapNotNull { part ->
        val p = part.split(':')
        val rgb = p.getOrNull(0)?.toIntOrNull(); val share = p.getOrNull(1)?.toDoubleOrNull()
        if (rgb == null || share == null) null else ColorShare(rgb, share)
    }
}

/**
 * Cómo se aplica una detección automática al artículo. Es la única vía por la que la detección toca los
 * atributos, y respeta I-03: nada confirmado por la persona se sobrescribe.
 */
object ColorDetectionRules {
    const val MIN_COLOR_CONFIDENCE = 0.5f
    const val MIN_PATTERN_CONFIDENCE = 0.55f

    fun apply(g: Garment, found: GarmentAnalysis, now: Long): Garment {
        val color = if (found.primaryConfidence >= MIN_COLOR_CONFIDENCE) g.primaryColor.withAiSuggestion(found.primaryRgb, found.primaryConfidence) else g.primaryColor
        val pattern = if (found.pattern != null && found.patternConfidence >= MIN_PATTERN_CONFIDENCE) g.pattern.withAiSuggestion(found.pattern, found.patternConfidence) else g.pattern
        return if (color == g.primaryColor && pattern == g.pattern) g else g.copy(primaryColor = color, pattern = pattern, updatedAt = now)
    }

    fun apply(a: Accessory, found: GarmentAnalysis, now: Long): Accessory {
        if (a.colorSource == Source.USER) return a
        if (found.primaryConfidence < MIN_COLOR_CONFIDENCE) return a
        return a.copy(primaryColor = found.primaryRgb, colorSource = Source.AI, colorConfidence = found.primaryConfidence, updatedAt = now)
    }
}
