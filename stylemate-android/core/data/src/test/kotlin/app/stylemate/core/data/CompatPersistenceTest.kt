package app.stylemate.core.data

import androidx.test.core.app.ApplicationProvider
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.ColorAnalysisRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.ColorLab
import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.SampleWardrobe
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.color.ColorDetectionRules
import app.stylemate.core.model.engine.PieceFactory
import app.stylemate.core.model.photo.GarmentAnalysis
import app.stylemate.core.model.photo.GarmentAnalyzer
import app.stylemate.core.model.photo.Pixels
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.util.Random

/**
 * Experimento D de la auditoría de compatibilidad: el color no cambia entre memoria, Room y `Piece`.
 * Para las 36 prendas y 26 accesorios de demo con fotos realistas: RGB de compatibilidad en memoria = guardado = recuperado
 * = entregado a `Piece`; y la MEDICIÓN guardada = la medición en memoria, distinta de la de compatibilidad.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class CompatPersistenceTest {
    private val context = ApplicationProvider.getApplicationContext<android.content.Context>()

    private fun photo(rgb: Int, seed: Long): Pixels {
        val r = Random(seed); val w = 120; val h = 120
        val s = Triple(r.nextInt(25) - 12, r.nextInt(25) - 12, r.nextInt(25) - 12)
        return Pixels(w, h, IntArray(w * h) { i ->
            val x = i % w; val y = i / w
            if (x !in 15 until w - 15 || y !in 10 until h - 10) 0 else {
                val k = 0.86 + 0.14 * x / w
                fun ch(sh: Int, d: Int) = ((((rgb shr sh) and 0xFF) * k) + d + r.nextInt(7) - 3).toInt().coerceIn(0, 255)
                (0xFF shl 24) or (ch(16, s.first) shl 16) or (ch(8, s.second) shl 8) or ch(0, s.third)
            }
        })
    }

    @Test fun el_color_es_el_mismo_en_memoria_room_y_piece() = runBlocking {
        var db = AppDatabase.build(context)
        val photos = PhotoStore(context); val catalog = SubcategoryCatalog.fromResources()
        var wardrobe = WardrobeRepository(db, photos, catalog); var accessories = AccessoryRepository(db, photos); var analysis = ColorAnalysisRepository(db)
        val now = 1L
        val memG = mutableMapOf<String, Pair<Int, GarmentAnalysis>>(); val memA = mutableMapOf<String, Pair<Int, GarmentAnalysis>>()
        for (g in SampleWardrobe.garments(now)) {
            val rgb = g.primaryColor.value ?: run { wardrobe.save(g, null); return@run null } ?: continue
            val found = GarmentAnalyzer.analyze(photo(rgb, g.id.hashCode().toLong()), true) ?: continue
            val saved = ColorDetectionRules.apply(g.copy(primaryColor = app.stylemate.core.model.Attr.unknown()), found, now)
            wardrobe.save(saved, null); analysis.saveGarment(g.id, found.toDetection(), now); memG[g.id] = saved.primaryColor.value!! to found
        }
        for (a in SampleWardrobe.accessories(now)) {
            val rgb = a.primaryColor ?: continue
            val found = GarmentAnalyzer.analyze(photo(rgb, a.id.hashCode().toLong()), true) ?: continue
            val saved = ColorDetectionRules.apply(a.copy(primaryColor = null, colorSource = app.stylemate.core.model.Source.UNKNOWN), found, now)
            accessories.save(saved, null); analysis.saveAccessory(a.id, found.toDetection(), now); memA[a.id] = saved.primaryColor!! to found
        }
        assertTrue(memG.size >= 30 && memA.size >= 20)
        db.close()
        // "Reabrir": Room nuevo sobre el mismo archivo.
        db = AppDatabase.build(context)
        wardrobe = WardrobeRepository(db, photos, catalog); accessories = AccessoryRepository(db, photos); analysis = ColorAnalysisRepository(db)
        for ((id, v) in memG) {
            val (inMemory, found) = v
            val g = wardrobe.getGarment(id)!!
            assertEquals("memoria=Room $id", inMemory, g.primaryColor.value)
            assertEquals("compatibilidad=$id", found.primaryRgb, g.primaryColor.value)
            assertEquals("Piece $id", inMemory, PieceFactory.fromGarment(g, catalog).rgb)
            assertTrue("es de paleta $id", NamedColors.all.any { it.rgb == inMemory })
            val m = analysis.garment(id)!!.detection
            assertEquals("medición guardada=en memoria $id", found.measuredRgb, m.primary.rgb)
        }
        for ((id, v) in memA) {
            val (inMemory, found) = v
            val a = accessories.get(id)!!
            assertEquals("accesorio $id", inMemory, a.primaryColor)
            assertEquals("Piece accesorio $id", inMemory, PieceFactory.fromAccessory(a).rgb)
            assertEquals("medición accesorio $id", found.measuredRgb, analysis.accessory(id)!!.detection.primary.rgb)
        }
        db.close()
    }
}
