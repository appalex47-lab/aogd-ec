package app.stylemate.core.data

import android.database.sqlite.SQLiteDatabase
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import app.stylemate.core.data.backup.BackupManager
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.ColorAnalysisRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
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
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/**
 * Cierre de observaciones de C1 sobre Room REAL (Robolectric con SQLite nativo): migración 3→4 abriendo un archivo
 * de la v3 con `AppDatabase.build` (Room valida el esquema resultante contra 4.json), persistencia tras cerrar y
 * reabrir, y respaldo/restauración con `BackupManager`. No sustituye a una prueba en un teléfono.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class C1ValidationTest {
    private val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    private val schemas = File("schemas/app.stylemate.core.data.db.AppDatabase")

    // ---------- utilidades ----------
    /** Crea en [file] una base EXACTAMENTE como la dejaba la v3 (esquema de 3.json, identity hash y user_version=3) con datos viejos. */
    private fun createV3(file: File) {
        file.parentFile?.mkdirs(); file.delete()
        val json = JSONObject(File(schemas, "3.json").readText()).getJSONObject("database")
        val db = SQLiteDatabase.openOrCreateDatabase(file, null)
        val entities = json.getJSONArray("entities")
        for (i in 0 until entities.length()) {
            val e = entities.getJSONObject(i); val t = e.getString("tableName")
            db.execSQL(e.getString("createSql").replace("\${TABLE_NAME}", t))
            e.optJSONArray("indices")?.let { ix -> for (j in 0 until ix.length()) db.execSQL(ix.getJSONObject(j).getString("createSql").replace("\${TABLE_NAME}", t)) }
        }
        val setup = json.getJSONArray("setupQueries"); for (i in 0 until setup.length()) db.execSQL(setup.getString(i))
        // Datos de la v3: prenda con color confirmado, prenda sin color, accesorio con color (sin procedencia) y accesorio sin color.
        db.execSQL("INSERT INTO garment(id,category,availability,is_favorite,times_worn,created_at,updated_at,primary_rgb,primary_lab_l,primary_lab_a,primary_lab_b,pattern) VALUES('g1','TOP','AVAILABLE',0,0,1,1,2038340,20.0,5.0,-20.0,'SOLID')")
        db.execSQL("INSERT INTO garment(id,category,availability,is_favorite,times_worn,created_at,updated_at) VALUES('g2','BOTTOM','AVAILABLE',0,0,1,1)")
        db.execSQL("INSERT INTO garment_secondary_color(garment_id,rgb,lab_l,lab_a,lab_b,position) VALUES('g1',16777215,100,0,0,0)")
        db.execSQL("INSERT INTO item_attribute(id,item_type,item_id,attribute,source,confidence,confirmed_at) VALUES('g1:primary_color','GARMENT','g1','primary_color','USER',NULL,5)")
        db.execSQL("INSERT INTO accessory(id,category,availability,is_favorite,times_worn,created_at,updated_at,primary_rgb) VALUES('a1','WATCH','AVAILABLE',0,0,1,1,3355443)")
        db.execSQL("INSERT INTO accessory(id,category,availability,is_favorite,times_worn,created_at,updated_at) VALUES('a2','BELT','AVAILABLE',0,0,1,1)")
        db.execSQL("INSERT INTO outfit(id,occasion,total,quality,scheme,engine_version,is_favorite,created_at) VALUES('o1','CASUAL',0.8,'GOOD','NEUTRALS','1',0,1)")
        db.execSQL("INSERT INTO outfit_item(outfit_id,display_order,role,item_type,item_id,snapshot_label) VALUES('o1',0,'TOP','GARMENT','g1','Camisa')")
        db.version = 3
        db.close()
    }

    private fun repos(db: AppDatabase): Triple<WardrobeRepository, AccessoryRepository, ColorAnalysisRepository> {
        val photos = PhotoStore(context)
        return Triple(WardrobeRepository(db, photos, SubcategoryCatalog.fromResources()), AccessoryRepository(db, photos), ColorAnalysisRepository(db))
    }

    private fun detection() = ColorDetection(ColorShare(0x6B8E4A, 0.78), listOf(ColorShare(0xF2EDE0, 0.22)), 0.8f, 0.9f, true, 2)
    private fun found(rgb: Int) = GarmentAnalysis(rgb, "x", 0.9f, emptyList(), Pattern.SOLID, 0.8f)

    private suspend fun photo(photos: PhotoStore): Uri {
        val file = photos.newCameraFile()
        Bitmap.createBitmap(120, 120, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.BLUE) }.compress(Bitmap.CompressFormat.JPEG, 90, file.outputStream())
        return Uri.fromFile(file)
    }

    // ---------- A: migración Room 3→4 ----------
    @Test fun migracion_room_3_a_4_abre_una_base_v3_valida_el_esquema_y_conserva_todo() = runBlocking {
        createV3(context.getDatabasePath(AppDatabase.FILE_NAME))
        val db = AppDatabase.build(context)
        // Forzar la apertura: Room ejecuta la migración y valida el esquema resultante contra el de la v4 (lanza si difiere).
        val raw = db.openHelper.writableDatabase
        assertEquals(5, raw.version) // v3 → v4 → v5 (C3.3): la cadena completa de migraciones
        raw.query("SELECT identity_hash FROM room_master_table").use {
            assertTrue(it.moveToFirst())
            val expected = JSONObject(File(schemas, "5.json").readText()).getJSONObject("database").getString("identityHash")
            assertEquals(expected, it.getString(0))
        }
        val (wardrobe, accessories, analysis) = repos(db)
        // Prendas anteriores a C1 legibles, con su procedencia.
        val g1 = wardrobe.getGarment("g1")!!
        assertEquals(2038340, g1.primaryColor.value); assertEquals(Source.USER, g1.primaryColor.source)
        assertEquals(listOf(16777215), g1.secondaryColors)
        assertNull(wardrobe.getGarment("g2")!!.primaryColor.value)
        // Accesorios anteriores a C1 legibles; con color sin procedencia = del usuario.
        val a1 = accessories.get("a1")!!
        assertEquals(3355443, a1.primaryColor); assertEquals(Source.USER, a1.colorSource)
        val a2 = accessories.get("a2")!!
        assertNull(a2.primaryColor); assertEquals(Source.UNKNOWN, a2.colorSource)
        // Registros sin análisis siguen funcionando.
        assertNull(analysis.garment("g1")); assertNull(analysis.accessory("a1"))
        assertEquals(setOf<String>(), analysis.garmentIdsAnalyzedWith(2))
        // Conteos intactos (outfit incluido).
        fun count(t: String) = raw.query("SELECT COUNT(*) FROM $t").use { it.moveToFirst(); it.getInt(0) }
        assertEquals(2, count("garment")); assertEquals(2, count("accessory")); assertEquals(1, count("outfit")); assertEquals(1, count("outfit_item"))
        // Triggers de integridad con Room real.
        assertThrows(Exception::class.java) { runBlocking { analysis.saveGarment("no-existe", detection(), 1L) } }
        analysis.saveGarment("g1", detection(), 2L); analysis.saveAccessory("a1", detection(), 2L)
        assertNotNull(analysis.garment("g1")); assertNotNull(analysis.accessory("a1"))
        wardrobe.deletePermanently("g1"); accessories.deletePermanently("a1")
        assertNull(analysis.garment("g1")); assertNull(analysis.accessory("a1"))
        db.close()
    }

    // ---------- B: persistencia con cierre y reapertura ----------
    @Test fun la_medicion_y_la_correccion_sobreviven_al_cierre_de_la_base_y_la_deteccion_no_pisa_al_usuario() = runBlocking {
        var db = AppDatabase.build(context)
        var (wardrobe, accessories, analysis) = repos(db)
        val photos = PhotoStore(context)
        // Prenda: detección → guardar (sugerencia IA) → medición.
        val blank = app.stylemate.core.model.Garment(id = "g1", category = GarmentCategory.TOP, createdAt = 1, updatedAt = 1)
        val ai = ColorDetectionRules.apply(blank, found(0x6B8E4A), 5L)
        wardrobe.save(ai, photo(photos)); analysis.saveGarment("g1", detection(), 5L)
        // Accesorio igual.
        val aAi = ColorDetectionRules.apply(Accessory("a1", AccessoryCategory.WATCH, createdAt = 1, updatedAt = 1), found(0xB08D57), 5L)
        accessories.save(aAi, photo(photos)); analysis.saveAccessory("a1", detection(), 5L)
        db.close()

        // "Reabrir la app": nueva instancia de Room sobre el mismo archivo.
        db = AppDatabase.build(context); repos(db).let { wardrobe = it.first; accessories = it.second; analysis = it.third }
        val g = wardrobe.getGarment("g1")!!
        assertEquals(0x6B8E4A, g.primaryColor.value); assertEquals(Source.AI, g.primaryColor.source); assertEquals(0.9f, g.primaryColor.confidence!!, 1e-6f)
        val m = analysis.garment("g1")!!.detection
        assertEquals(0x6B8E4A, m.primary.rgb); assertEquals(0.78, m.primary.share, 1e-9); assertEquals(0.8f, m.confidence, 1e-6f)
        assertEquals(0.9f, m.quality, 1e-6f); assertTrue(m.multicolor)
        assertEquals(1, m.secondary.size); assertEquals(0xF2EDE0, m.secondary[0].rgb); assertEquals(0.22, m.secondary[0].share, 1e-3)
        // Métricas derivadas disponibles desde el RGB medido.
        assertEquals(m.primary.rgb, m.primaryMetrics.rgb)
        val a = accessories.get("a1")!!
        assertEquals(0xB08D57, a.primaryColor); assertEquals(Source.AI, a.colorSource)
        assertEquals(0.78, analysis.accessory("a1")!!.detection.primary.share, 1e-9)

        // Corrección manual desde el flujo existente (formulario).
        val fixed = GarmentEditor.apply(g, GarmentEditor.formOf(g).copy(primaryColor = 0x123456), "g1", 20L)
        wardrobe.save(fixed, null)
        val aFixed = app.stylemate.core.model.AccessoryForm.of(a).copy(primaryColor = 0x222222).applyTo(a, "a1", 20L)
        accessories.save(aFixed, null)
        db.close()

        // Reabrir, volver a detectar con OTRO color y aplicar reglas.
        db = AppDatabase.build(context); repos(db).let { wardrobe = it.first; accessories = it.second; analysis = it.third }
        val g2 = wardrobe.getGarment("g1")!!
        val re = ColorDetectionRules.apply(g2, found(0xC62828), 30L)
        assertEquals(0x123456, re.primaryColor.value); assertEquals(Source.USER, re.primaryColor.source)
        analysis.saveGarment("g1", detection().copy(primary = ColorShare(0xC62828, 0.9), secondary = emptyList(), multicolor = false), 30L)
        val a2 = accessories.get("a1")!!
        assertTrue(ColorDetectionRules.apply(a2, found(0xC62828), 30L) === a2)
        analysis.saveAccessory("a1", detection().copy(primary = ColorShare(0xC62828, 0.9)), 30L)
        db.close()

        // La medición automática sigue disponible como información independiente; el valor del usuario no cambió.
        db = AppDatabase.build(context); repos(db).let { wardrobe = it.first; accessories = it.second; analysis = it.third }
        assertEquals(0x123456, wardrobe.getGarment("g1")!!.primaryColor.value)
        assertEquals(0xC62828, analysis.garment("g1")!!.detection.primary.rgb)
        assertEquals(0x222222, accessories.get("a1")!!.primaryColor); assertEquals(Source.USER, accessories.get("a1")!!.colorSource)
        assertEquals(0xC62828, analysis.accessory("a1")!!.detection.primary.rgb)
        db.close()
    }

    // ---------- respaldo y restauración ----------
    private fun target() = File(context.cacheDir, "backup-${System.nanoTime()}.stylemate")

    private fun wipeDb() {
        val f = context.getDatabasePath(AppDatabase.FILE_NAME)
        listOf("", "-wal", "-shm", "-journal").forEach { File(f.path + it).delete() }
        File(context.filesDir, "photos").deleteRecursively()
    }

    @Test fun respaldo_v4_incluye_y_restaura_los_analisis_con_sus_relaciones() = runBlocking {
        var db = AppDatabase.build(context)
        var (wardrobe, accessories, analysis) = repos(db)
        val photos = PhotoStore(context)
        wardrobe.save(GarmentEditor.apply(null, GarmentForm(category = GarmentCategory.TOP, primaryColor = 0x1F2A44), "g1", 10), photo(photos))
        accessories.save(Accessory("a1", AccessoryCategory.BAG, createdAt = 1, updatedAt = 1), photo(photos))
        analysis.saveGarment("g1", detection(), 5L); analysis.saveAccessory("a1", detection(), 5L)
        val file = target()
        val summary = BackupManager(context, db).export(Uri.fromFile(file))
        assertTrue(summary.photos >= 2)
        // El ZIP lleva la base con la tabla nueva y el manifiesto con dbVersion 5 (C3.3).
        java.util.zip.ZipFile(file).use { z ->
            assertEquals(5, JSONObject(z.getInputStream(z.getEntry("manifest.json")).readBytes().toString(Charsets.UTF_8)).getInt("dbVersion"))
            val dbBytes = z.getInputStream(z.getEntry("stylemate.db")).readBytes()
            assertTrue(String(dbBytes, Charsets.ISO_8859_1).contains("item_color_analysis"))
        }
        db.close(); wipeDb()

        // Restaurar: validar, dejar pendiente y aplicar antes de abrir Room (como en el arranque real).
        val empty = AppDatabase.build(context) // base vacía actual, sobre la que se restaura
        BackupManager(context, empty).stageRestore(Uri.fromFile(file))
        empty.close(); wipeDb()
        assertTrue(BackupManager.hasPendingRestore(context))
        BackupManager.applyPendingRestore(context)
        db = AppDatabase.build(context); repos(db).let { wardrobe = it.first; accessories = it.second; analysis = it.third }
        assertEquals(0x1F2A44, wardrobe.getGarment("g1")!!.primaryColor.value)
        assertEquals(0x6B8E4A, analysis.garment("g1")!!.detection.primary.rgb)
        assertEquals(0x6B8E4A, analysis.accessory("a1")!!.detection.primary.rgb)
        assertEquals(1, analysis.garment("g1")!!.detection.secondary.size)
        // Las relaciones siguen vivas: el borrado en cascada y el rechazo de huérfanos funcionan tras restaurar.
        wardrobe.deletePermanently("g1"); assertNull(analysis.garment("g1"))
        assertThrows(Exception::class.java) { runBlocking { analysis.saveGarment("g1", detection(), 1L) } }
        // y las fotos restauradas existen
        assertTrue(File(context.filesDir, "photos").walkTopDown().any { it.isFile })
        db.close()
    }

    @Test fun un_respaldo_de_la_v3_se_restaura_y_se_migra_sin_perder_datos() = runBlocking {
        val v3 = File(context.cacheDir, "v3.db"); createV3(v3)
        val file = target()
        ZipOutputStream(file.outputStream()).use { z ->
            z.putNextEntry(ZipEntry("manifest.json")); z.write(JSONObject().put("format", BackupManager.FORMAT).put("dbVersion", 3).put("createdAt", 1).put("photos", 0).toString().toByteArray()); z.closeEntry()
            z.putNextEntry(ZipEntry("stylemate.db")); v3.inputStream().use { it.copyTo(z) }; z.closeEntry()
        }
        // Base actual (v4) distinta; se restaura encima.
        var db = AppDatabase.build(context)
        val manager = BackupManager(context, db)
        manager.stageRestore(Uri.fromFile(file))
        db.close(); wipeDb()
        BackupManager.applyPendingRestore(context)
        db = AppDatabase.build(context)
        assertEquals(5, db.openHelper.writableDatabase.version) // Room migró al abrir
        val (wardrobe, accessories, analysis) = repos(db)
        assertEquals(2038340, wardrobe.getGarment("g1")!!.primaryColor.value)
        assertEquals(Source.USER, accessories.get("a1")!!.colorSource)
        assertNull(analysis.garment("g1"))
        analysis.saveGarment("g2", detection(), 1L) // los análisis nuevos funcionan sobre datos restaurados
        assertNotNull(analysis.garment("g2"))
        db.close()
    }

    @Test fun un_respaldo_de_version_mas_nueva_se_rechaza() = runBlocking {
        val file = target()
        ZipOutputStream(file.outputStream()).use { z ->
            z.putNextEntry(ZipEntry("manifest.json")); z.write(JSONObject().put("format", BackupManager.FORMAT).put("dbVersion", 6).toString().toByteArray()); z.closeEntry()
        }
        val db = AppDatabase.build(context)
        val r = runCatching { runBlocking { BackupManager(context, db).stageRestore(Uri.fromFile(file)) } }
        assertTrue(r.isFailure)
        db.close()
    }
}
