package app.stylemate.analysis

import android.content.Context
import android.net.Uri
import app.stylemate.core.data.photo.GarmentColorDetector
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.ColorAnalysisRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.Garment
import app.stylemate.core.model.Source
import app.stylemate.core.model.color.ColorDetectionRules
import app.stylemate.core.model.photo.GarmentAnalyzer
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import javax.inject.Inject
import javax.inject.Singleton

data class WardrobeStats(val total: Int, val withoutColorOrPattern: Int, val withoutType: Int)
data class AnalysisSummary(val analyzed: Int, val updated: Int, val nothingFound: Int)

/**
 * Analiza en el teléfono el color de prendas y accesorios. Solo llena campos vacíos y que la persona no haya
 * decidido ("No sé" cuenta como decisión); lo detectado queda como sugerido (IA local). No envía nada a ningún servidor.
 */
@Singleton
class WardrobeAnalyzer @Inject constructor(
    @ApplicationContext private val context: Context,
    private val wardrobe: WardrobeRepository,
    private val accessories: AccessoryRepository,
    private val colorAnalysis: ColorAnalysisRepository,
) {
    private fun needsColor(g: Garment) = g.primaryColor.value == null && !g.primaryColor.lockedByUser
    private fun needsPattern(g: Garment) = g.pattern.value == null && !g.pattern.lockedByUser
    private fun needsColor(a: Accessory) = a.primaryColor == null && a.colorSource != Source.USER

    suspend fun stats(): WardrobeStats {
        val all = wardrobe.allActiveGarments()
        return WardrobeStats(all.size, all.count { needsColor(it) || needsPattern(it) }, all.count { it.subcategory.value == null })
    }

    /**
     * Mide el color de cada prenda y accesorio que aún no tiene medición vigente (proporciones, secundarios, calidad) y,
     * solo en campos vacíos y no decididos por la persona (I-03), propone color y estampado como sugerencia de IA local.
     */
    suspend fun run(onProgress: (done: Int, total: Int) -> Unit): AnalysisSummary {
        val measured = colorAnalysis.garmentIdsAnalyzedWith(GarmentAnalyzer.VERSION)
        val garments = wardrobe.allActiveGarments().filter { needsColor(it) || needsPattern(it) || it.id !in measured }
        val accs = accessories.allActive().filter { needsColor(it) || colorAnalysis.accessory(it.id)?.detection?.analyzerVersion.let { v -> v == null || v < GarmentAnalyzer.VERSION } }
        val total = garments.size + accs.size
        var updated = 0; var nothing = 0
        garments.forEachIndexed { i, g ->
            onProgress(i, total)
            val photo = g.catalogPhoto ?: g.primaryPhoto
            val found = photo?.let { detect(wardrobe.absolutePath(it.relativePath), g.catalogPhoto != null) }
            if (found == null) { nothing++; return@forEachIndexed }
            val now = System.currentTimeMillis()
            colorAnalysis.saveGarment(g.id, found.toDetection(), now)
            val suggested = ColorDetectionRules.apply(g, found, now)
            // Solo llena lo que estaba vacío: una sugerencia previa o un dato de la persona no se reemplazan.
            val color = if (needsColor(g)) suggested.primaryColor else g.primaryColor
            val pattern = if (needsPattern(g)) suggested.pattern else g.pattern
            if (color == g.primaryColor && pattern == g.pattern) { nothing++; return@forEachIndexed }
            wardrobe.save(g.copy(primaryColor = color, pattern = pattern, updatedAt = now), null)
            updated++
        }
        accs.forEachIndexed { i, a ->
            onProgress(garments.size + i, total)
            val photo = a.catalogPhoto ?: a.thumbnail
            val found = photo?.let { detect(accessories.absolutePath(it.relativePath), a.catalogPhoto != null) }
            if (found == null) { nothing++; return@forEachIndexed }
            val now = System.currentTimeMillis()
            colorAnalysis.saveAccessory(a.id, found.toDetection(), now)
            if (!needsColor(a)) { nothing++; return@forEachIndexed }
            val suggested = ColorDetectionRules.apply(a, found, now)
            if (suggested == a) { nothing++; return@forEachIndexed }
            accessories.save(suggested, null)
            updated++
        }
        onProgress(total, total)
        return AnalysisSummary(total, updated, nothing)
    }

    private suspend fun detect(path: String, isCutout: Boolean) =
        File(path).takeIf { it.exists() }?.let { file ->
            withContext(Dispatchers.Default) { GarmentColorDetector.detect(context, Uri.fromFile(file), isCutout = isCutout) }
        }
}
