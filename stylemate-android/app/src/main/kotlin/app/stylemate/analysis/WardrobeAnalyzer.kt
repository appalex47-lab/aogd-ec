package app.stylemate.analysis

import android.content.Context
import android.net.Uri
import app.stylemate.core.data.photo.GarmentColorDetector
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.model.Attr
import app.stylemate.core.model.Garment
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import javax.inject.Inject
import javax.inject.Singleton

data class WardrobeStats(val total: Int, val withoutColorOrPattern: Int, val withoutType: Int)
data class AnalysisSummary(val analyzed: Int, val updated: Int, val nothingFound: Int)

/**
 * Analiza en el teléfono las prendas que no tienen color o estampado. Solo llena campos vacíos y que la persona no haya
 * decidido ("No sé" cuenta como decisión); lo detectado queda como sugerido (IA local). No envía nada a ningún servidor.
 */
@Singleton
class WardrobeAnalyzer @Inject constructor(
    @ApplicationContext private val context: Context,
    private val wardrobe: WardrobeRepository,
) {
    private fun needsColor(g: Garment) = g.primaryColor.value == null && !g.primaryColor.lockedByUser
    private fun needsPattern(g: Garment) = g.pattern.value == null && !g.pattern.lockedByUser

    suspend fun stats(): WardrobeStats {
        val all = wardrobe.allActiveGarments()
        return WardrobeStats(all.size, all.count { needsColor(it) || needsPattern(it) }, all.count { it.subcategory.value == null })
    }

    suspend fun run(onProgress: (done: Int, total: Int) -> Unit): AnalysisSummary {
        val targets = wardrobe.allActiveGarments().filter { needsColor(it) || needsPattern(it) }
        var updated = 0; var nothing = 0
        targets.forEachIndexed { i, g ->
            onProgress(i, targets.size)
            val photo = g.catalogPhoto ?: g.primaryPhoto
            val found = photo?.let {
                val file = File(wardrobe.absolutePath(it.relativePath))
                if (file.exists()) withContext(Dispatchers.Default) { GarmentColorDetector.detect(context, Uri.fromFile(file), isCutout = g.catalogPhoto != null) } else null
            }
            if (found == null) { nothing++; return@forEachIndexed }
            val color = if (needsColor(g) && found.primaryConfidence >= 0.5f) Attr.ai(found.primaryRgb, found.primaryConfidence) else g.primaryColor
            val pattern = if (needsPattern(g) && found.pattern != null && found.patternConfidence >= 0.55f) Attr.ai(found.pattern!!, found.patternConfidence) else g.pattern
            if (color === g.primaryColor && pattern === g.pattern) { nothing++; return@forEachIndexed }
            wardrobe.save(g.copy(primaryColor = color, pattern = pattern, updatedAt = System.currentTimeMillis()), null)
            updated++
        }
        onProgress(targets.size, targets.size)
        return AnalysisSummary(targets.size, updated, nothing)
    }
}
