package app.stylemate.core.data

import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.ColorAnalysisRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.AccessoryForm
import app.stylemate.core.model.Attr
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.GarmentEditor
import app.stylemate.core.model.GarmentForm
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.Source
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.color.ColorDetection
import app.stylemate.core.model.color.ColorDetectionRules
import app.stylemate.core.model.color.ColorShare
import app.stylemate.core.model.photo.GarmentAnalysis
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** C1: persistencia de la medición cromática, procedencia (I-03) y ciclo de vida junto al artículo. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ColorPersistenceTest {
    private val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    private lateinit var db: AppDatabase
    private lateinit var wardrobe: WardrobeRepository
    private lateinit var accessories: AccessoryRepository
    private lateinit var analysis: ColorAnalysisRepository
    private lateinit var photos: PhotoStore

    @Before fun setUp() {
        db = AppDatabase.buildInMemory(context)
        photos = PhotoStore(context)
        wardrobe = WardrobeRepository(db, photos, SubcategoryCatalog.fromResources())
        accessories = AccessoryRepository(db, photos)
        analysis = ColorAnalysisRepository(db)
    }

    @After fun tearDown() = db.close()

    private suspend fun photo(): Uri {
        val file = photos.newCameraFile()
        Bitmap.createBitmap(200, 200, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.BLUE) }
            .compress(Bitmap.CompressFormat.JPEG, 90, file.outputStream())
        return Uri.fromFile(file)
    }

    private fun detection() = ColorDetection(
        primary = ColorShare(0x6B8E4A, 0.78), secondary = listOf(ColorShare(0xF2EDE0, 0.22)),
        confidence = 0.8f, quality = 0.9f, multicolor = true, analyzerVersion = 2,
    )

    private fun found(rgb: Int, conf: Float = 0.9f, pattern: Pattern? = Pattern.SOLID) =
        GarmentAnalysis(rgb, "x", conf, emptyList(), pattern, 0.8f)

    @Test fun la_medicion_se_guarda_y_se_lee_sin_perder_precision() = runBlocking {
        wardrobe.save(GarmentEditor.apply(null, GarmentForm(category = GarmentCategory.TOP), "g1", 10), photo())
        analysis.saveGarment("g1", detection(), 50L)
        val s = analysis.garment("g1")!!
        assertEquals(0x6B8E4A, s.detection.primary.rgb)
        assertEquals(0.78, s.detection.primary.share, 1e-9)
        assertEquals(listOf(ColorShare(0xF2EDE0, 0.22)), s.detection.secondary.map { ColorShare(it.rgb, Math.round(it.share * 100) / 100.0) })
        assertTrue(s.detection.multicolor)
        assertEquals(2, s.detection.analyzerVersion)
        assertEquals(50L, s.analyzedAt)
    }

    @Test fun una_nueva_medicion_reemplaza_a_la_anterior() = runBlocking {
        wardrobe.save(GarmentEditor.apply(null, GarmentForm(category = GarmentCategory.TOP), "g1", 10), photo())
        analysis.saveGarment("g1", detection(), 1L)
        analysis.saveGarment("g1", detection().copy(primary = ColorShare(0x112233, 1.0), secondary = emptyList(), multicolor = false), 2L)
        assertEquals(0x112233, analysis.garment("g1")!!.detection.primary.rgb)
        assertTrue(analysis.garment("g1")!!.detection.secondary.isEmpty())
    }

    @Test fun borrar_la_prenda_borra_su_medicion() = runBlocking {
        wardrobe.save(GarmentEditor.apply(null, GarmentForm(category = GarmentCategory.TOP), "g1", 10), photo())
        analysis.saveGarment("g1", detection(), 1L)
        wardrobe.deletePermanently("g1")
        assertNull(analysis.garment("g1"))
    }

    @Test fun no_se_acepta_una_medicion_huerfana() {
        val r = runCatching { runBlocking { analysis.saveGarment("no-existe", detection(), 1L) } }
        assertTrue(r.isFailure)
    }

    @Test fun una_prenda_sin_medicion_sigue_siendo_legible() = runBlocking {
        wardrobe.save(GarmentEditor.apply(null, GarmentForm(category = GarmentCategory.TOP, primaryColor = 0x1F2A44), "g1", 10), photo())
        assertNull(analysis.garment("g1"))
        assertEquals(0x1F2A44, wardrobe.getGarment("g1")!!.primaryColor.value)
    }

    // --- I-03 ---
    @Test fun la_deteccion_no_sobrescribe_el_color_confirmado_de_una_prenda() = runBlocking {
        wardrobe.save(GarmentEditor.apply(null, GarmentForm(category = GarmentCategory.TOP, primaryColor = 0x1F2A44, pattern = Pattern.STRIPES), "g1", 10), photo())
        val g = wardrobe.getGarment("g1")!!
        val after = ColorDetectionRules.apply(g, found(0xC62828), now = 99L)
        assertEquals(0x1F2A44, after.primaryColor.value)
        assertEquals(Source.USER, after.primaryColor.source)
        assertEquals(Pattern.STRIPES, after.pattern.value)
        wardrobe.save(after, null)
        assertEquals(0x1F2A44, wardrobe.getGarment("g1")!!.primaryColor.value)
    }

    @Test fun la_sugerencia_de_ia_se_guarda_con_procedencia_y_la_correccion_manual_gana() = runBlocking {
        val blank = Garment(id = "g1", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1)
        val ai = ColorDetectionRules.apply(blank, found(0x6B8E4A), 5L)
        wardrobe.save(ai, photo())
        val stored = wardrobe.getGarment("g1")!!
        assertEquals(0x6B8E4A, stored.primaryColor.value) // sin redondear
        assertEquals(Source.AI, stored.primaryColor.source)
        // La persona corrige; una nueva detección ya no lo cambia.
        val fixed = GarmentEditor.apply(stored, GarmentEditor.formOf(stored).copy(primaryColor = 0x123456), "g1", 20L)
        wardrobe.save(fixed, null)
        val again = ColorDetectionRules.apply(wardrobe.getGarment("g1")!!, found(0xC62828), 30L)
        assertEquals(0x123456, again.primaryColor.value)
        assertEquals(Source.USER, again.primaryColor.source)
    }

    // --- accesorios ---
    @Test fun accesorio_guarda_procedencia_ia_y_la_deteccion_no_pisa_al_usuario() = runBlocking {
        val blank = Accessory(id = "a1", category = AccessoryCategory.WATCH, createdAt = 1, updatedAt = 1)
        val ai = ColorDetectionRules.apply(blank, found(0xB08D57), 5L)
        accessories.save(ai, photo())
        val got = accessories.get("a1")!!
        assertEquals(0xB08D57, got.primaryColor); assertEquals(Source.AI, got.colorSource); assertEquals(0.9f, got.colorConfidence!!, 1e-6f)
        // el usuario lo corrige desde el formulario
        val fixed = AccessoryForm.of(got).copy(primaryColor = 0x222222).applyTo(got, "a1", 20L)
        accessories.save(fixed, null)
        val reread = accessories.get("a1")!!
        assertEquals(Source.USER, reread.colorSource)
        assertSame(reread, ColorDetectionRules.apply(reread, found(0xC62828), 30L))
    }

    private fun assertSame(a: Any, b: Any) = assertTrue(a === b)

    @Test fun accesorio_anterior_a_C1_con_color_se_lee_como_del_usuario() = runBlocking {
        // Registro como lo dejaba la versión anterior: color sin fila de procedencia.
        accessories.save(Accessory(id = "a2", category = AccessoryCategory.BELT, primaryColor = 0x333333, createdAt = 1, updatedAt = 1), null)
        db.openHelper.writableDatabase.execSQL("DELETE FROM item_attribute WHERE item_id = 'a2'")
        val got = accessories.get("a2")!!
        assertEquals(Source.USER, got.colorSource)
        assertEquals(0x333333, got.primaryColor)
    }

    @Test fun accesorio_medicion_con_secundarios_y_cascada() = runBlocking {
        accessories.save(Accessory(id = "a3", category = AccessoryCategory.BAG, createdAt = 1, updatedAt = 1), null)
        analysis.saveAccessory("a3", detection(), 1L)
        assertEquals(1, analysis.accessory("a3")!!.detection.secondary.size)
        accessories.deletePermanently("a3")
        assertNull(analysis.accessory("a3"))
    }
}
