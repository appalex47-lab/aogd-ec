package app.stylemate.core.data

import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import app.stylemate.core.data.backup.BackupManager
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.PersonalColorProfileEntity
import app.stylemate.core.data.repo.CorrectionOverwriteException
import app.stylemate.core.data.repo.PersonalColorRepository
import app.stylemate.core.model.Lab
import app.stylemate.core.model.personalcolor.*
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File
import java.util.zip.ZipFile

/** C3.3: persistencia del perfil derivado, correcciones, borrado total, migración 4→5 y respaldo (D1). Todo local, sin imágenes. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class PersonalColorPersistenceTest {
    private val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    private lateinit var db: AppDatabase
    private lateinit var repo: PersonalColorRepository
    private val marker = "MARCADOR-QWERTY-90817"

    @Before fun setUp() { wipe(); db = AppDatabase.build(context); repo = PersonalColorRepository(db) }
    @After fun tearDown() { runCatching { db.close() }; wipe() }

    private fun wipe() {
        val f = context.getDatabasePath(AppDatabase.FILE_NAME)
        listOf("", "-wal", "-shm", "-journal").forEach { File(f.path + it).delete() }
        File(context.filesDir, "photos").deleteRecursively(); File(context.cacheDir, "export_scrub.db").delete()
    }
    private fun lch(l: Double, c: Double, h: Double) = Lab(l, c * Math.cos(Math.toRadians(h)), c * Math.sin(Math.toRadians(h)))
    private fun input(corr: UserCorrections = UserCorrections(), declared: DeclaredTraits = DeclaredTraits()): PersonalColorInput {
        fun r(k: RegionKind, l: Double, c: Double, h: Double, px: Int = 4000) = RegionMeasurement(k, lch(l, c, h), 2.0, px, 0.9, 0.9)
        val regs = listOf(RegionKind.FOREHEAD, RegionKind.CHEEK_LEFT, RegionKind.CHEEK_RIGHT, RegionKind.JAW).map { r(it, 72.0, 26.0, 66.0) } +
            r(RegionKind.HAIR, 52.0, 22.0, 70.0) + r(RegionKind.IRIS_LEFT, 45.0, 24.0, 80.0, 300) + r(RegionKind.IRIS_RIGHT, 45.0, 24.0, 80.0, 300)
        val q = ImageQualityMetrics(1080, 0.8, 0.01, 0.01, 0.5, 2.0, 5.0, 1.0, 0.5)
        return PersonalColorInput(regs, q, declared, corr)
    }
    private fun profile(corr: UserCorrections = UserCorrections(), at: Long = 100, version: String? = null): PersonalColorProfile {
        val p = PersonalColorAnalyzer.analyze(input(corr)).toProfile(at)
        return if (version == null) p else p.copy(algorithmVersion = version)
    }

    @Test fun guardaYRecuperaElPerfilCompletoConSuPaleta() = runBlocking {
        assertNull(repo.load()); assertFalse(repo.hasProfile())
        val p = profile(); assertNotNull(p.palette)
        repo.save(p)
        assertEquals(p, repo.load()); assertTrue(repo.hasProfile())
        assertEquals("la paleta se regenera idéntica desde los valores efectivos", p.palette, repo.load()!!.palette)
        assertTrue(repo.load()!!.provisional)
    }
    @Test fun perfilIndeterminadoSinPaletaTambienSeGuarda() = runBlocking {
        val p = PersonalColorAnalyzer.analyze(PersonalColorInput(emptyList())).toProfile(7)
        assertNull(p.palette); repo.save(p)
        // los textos de motivo (`reason`) no se guardan: son redacción de la interfaz, no un dato derivado
        val noReasons = p.copy(subtone = p.subtone.copy(reason = null), depth = p.depth.copy(reason = null), intensity = p.intensity.copy(reason = null), contrast = p.contrast.copy(reason = null), season = p.season.copy(reason = null), subSeason = p.subSeason.copy(reason = null))
        assertEquals(noReasons, repo.load()); assertNull(repo.load()!!.palette)
    }
    @Test fun guardarDeNuevoReemplazaUnaSolaFila() = runBlocking {
        repo.save(profile(at = 1)); repo.save(profile(at = 2))
        assertEquals(1, db.personalColorDao().count()); assertEquals(2L, repo.load()!!.analyzedAtMillis)
    }
    @Test fun lasCorreccionesConfirmadasNoSeSobrescriben() = runBlocking {
        repo.save(profile(UserCorrections(subtone = Subtone.COOL, depth = DepthLevel.DEEP, confirmedAtMillis = 5)))
        val before = repo.load()!!; assertEquals(Provenance.CORRECTED, before.subtone.provenance)
        // un análisis nuevo SIN correcciones se rechaza y no escribe nada
        val e = runCatching { repo.save(profile(at = 200)) }.exceptionOrNull()
        assertTrue(e is CorrectionOverwriteException); assertTrue((e as CorrectionOverwriteException).fields.containsAll(listOf("subtone", "depth")))
        assertEquals(before, repo.load())
        // el camino correcto: analizar con las correcciones vigentes
        repo.save(PersonalColorAnalyzer.analyze(input(repo.corrections())).toProfile(300))
        val after = repo.load()!!; assertEquals(Subtone.COOL, after.subtone.value); assertEquals(DepthLevel.DEEP, after.depth.value); assertEquals(300L, after.analyzedAtMillis)
        // y una corrección nueva explícita sí cambia el valor
        repo.save(PersonalColorAnalyzer.analyze(input(UserCorrections(subtone = Subtone.WARM, depth = DepthLevel.DEEP, confirmedAtMillis = 9))).toProfile(400))
        assertEquals(Subtone.WARM, repo.load()!!.subtone.value)
    }
    @Test fun filaIlegibleSeTrataComoSinPerfil() = runBlocking {
        val ok = profile(); repo.save(ok)
        val bad = db.personalColorDao().get("self")!!.copy(subtone = "BASURA")
        db.personalColorDao().upsert(bad); assertNull(repo.load())
        db.personalColorDao().upsert(bad.copy(subtone = "WARM|DETECTED|0.9|", paletteScope = "NOPE")); assertNull(repo.load())
    }
    @Test fun elEsquemaNoTieneColumnasDeImagenNiTextoLibre() {
        val cols = PersonalColorProfileEntity::class.java.declaredFields.filter { !it.isSynthetic }.map { it.type.simpleName }.toSet()
        assertTrue("$cols", cols.none { it.contains("byte", true) || it.contains("bitmap", true) })
        val info = db.openHelper.readableDatabase.query("PRAGMA table_info(personal_color_profile)").use { c -> generateSequence { if (c.moveToNext()) c.getString(c.getColumnIndexOrThrow("type")) else null }.toList() }
        assertTrue("$info", info.none { it.equals("BLOB", true) }); assertEquals(21, info.size)
    }

    // ------------------------------------------------------------------------------------------ borrado total
    private fun dbBytes(): String = listOf("", "-wal").map { File(context.getDatabasePath(AppDatabase.FILE_NAME).path + it) }.filter { it.exists() }.joinToString("") { String(it.readBytes(), Charsets.ISO_8859_1) }

    @Test fun borrarElPerfilEliminaTodoLoDerivadoYNoDejaRestosEnElArchivo() = runBlocking {
        repo.save(profile(UserCorrections(subtone = Subtone.COOL), version = marker))
        db.openHelper.writableDatabase.query("PRAGMA wal_checkpoint(TRUNCATE)").use { it.moveToFirst() }
        assertTrue("sanidad: el marcador sí está antes de borrar", dbBytes().contains(marker))
        repo.deleteProfile()
        assertNull(repo.load()); assertFalse(repo.hasProfile()); assertEquals(UserCorrections(), repo.corrections())
        assertFalse("quedan restos del perfil en el archivo de la base o en el WAL", dbBytes().contains(marker))
        // la base sigue sana
        db.openHelper.readableDatabase.query("PRAGMA integrity_check").use { c -> c.moveToFirst(); assertEquals("ok", c.getString(0)) }
    }

    // ------------------------------------------------------------------------------------------- migración 4→5
    @Test fun migracion4a5ConservaLosDatosYCreaLaTablaVacia() {
        db.close(); wipe()
        val schema = JSONObject(File("schemas/app.stylemate.core.data.db.AppDatabase/4.json").readText()).getJSONObject("database")
        val f = context.getDatabasePath(AppDatabase.FILE_NAME); f.parentFile!!.mkdirs()
        val raw = android.database.sqlite.SQLiteDatabase.openOrCreateDatabase(f, null)
        val ents = schema.getJSONArray("entities")
        for (i in 0 until ents.length()) {
            val e = ents.getJSONObject(i); val t = e.getString("tableName")
            raw.execSQL(e.getString("createSql").replace("\${TABLE_NAME}", t))
            val idx = e.optJSONArray("indices"); if (idx != null) for (j in 0 until idx.length()) raw.execSQL(idx.getJSONObject(j).getString("createSql").replace("\${TABLE_NAME}", t))
        }
        raw.execSQL("INSERT INTO item_color_analysis VALUES ('GARMENT','g1',2105376,0.8,'',0.9,0.9,0,1,5)")
        raw.version = 4; raw.close()
        db = AppDatabase.build(context); repo = PersonalColorRepository(db)
        runBlocking {
            assertNull(repo.load()); assertEquals(0, db.personalColorDao().count())
            val row = db.itemMetaDao().colorAnalysis("GARMENT", "g1"); assertNotNull(row); assertEquals(2105376, row!!.primaryRgb)
            repo.save(profile()); assertNotNull(repo.load())
        }
        assertEquals(5, db.openHelper.readableDatabase.version)
    }
    @Test fun elEsquema5SoloAñadeUnaTablaSobreElEsquema4() {
        val dir = "schemas/app.stylemate.core.data.db.AppDatabase/"
        fun tables(v: Int) = JSONObject(File("$dir$v.json").readText()).getJSONObject("database").getJSONArray("entities").let { a -> (0 until a.length()).associate { a.getJSONObject(it).getString("tableName") to a.getJSONObject(it).toString() } }
        val a = tables(4); val b = tables(5)
        assertEquals(setOf("personal_color_profile"), b.keys - a.keys); assertTrue("ninguna tabla anterior cambió", a.all { (k, v) -> b[k] == v })
    }

    // ---------------------------------------------------------------------------------------- respaldo (D1)
    private fun file(n: String) = File(context.cacheDir, n).also { it.delete() }
    private fun zipDb(z: ZipFile): File { val out = file("chk.db"); z.getInputStream(z.getEntry("stylemate.db")).use { i -> out.outputStream().use { i.copyTo(it) } }; return out }
    private fun profileRows(f: File) = android.database.sqlite.SQLiteDatabase.openDatabase(f.path, null, android.database.sqlite.SQLiteDatabase.OPEN_READONLY).use { c -> c.rawQuery("SELECT COUNT(*) FROM personal_color_profile", null).use { it.moveToFirst(); it.getInt(0) } }

    @Test fun elRespaldoExcluyeElPerfilPorDefectoYSoloLoIncluyeConAutorizacion() = runBlocking {
        repo.save(profile(UserCorrections(subtone = Subtone.COOL), version = marker))
        val bm = BackupManager(context, db)
        // por defecto: sin perfil
        val a = file("a.stylemate"); bm.export(Uri.fromFile(a))
        ZipFile(a).use { z ->
            assertEquals(false, JSONObject(z.getInputStream(z.getEntry("manifest.json")).readBytes().toString(Charsets.UTF_8)).getBoolean("includesPersonalColor"))
            val d = zipDb(z); assertEquals(0, profileRows(d)); assertFalse("restos del perfil en el respaldo por defecto", String(d.readBytes(), Charsets.ISO_8859_1).contains(marker)); d.delete()
        }
        // con autorización expresa: incluido
        val b = file("b.stylemate"); bm.export(Uri.fromFile(b), includePersonalColor = true)
        ZipFile(b).use { z ->
            assertEquals(true, JSONObject(z.getInputStream(z.getEntry("manifest.json")).readBytes().toString(Charsets.UTF_8)).getBoolean("includesPersonalColor"))
            val d = zipDb(z); assertEquals(1, profileRows(d)); d.delete()
        }
        // el perfil vivo no se tocó y no queda copia temporal
        assertNotNull(repo.load()); assertFalse(File(context.cacheDir, "export_scrub.db").exists())
        assertTrue(context.cacheDir.listFiles().orEmpty().none { it.name.startsWith("export_scrub") })
    }
    @Test fun elRespaldoNuncaLlevaImagenesDelRostro() = runBlocking {
        repo.save(profile())
        val f = file("c.stylemate"); BackupManager(context, db).export(Uri.fromFile(f), includePersonalColor = true)
        ZipFile(f).use { z -> assertTrue(z.entries().asSequence().all { it.name == "manifest.json" || it.name == "stylemate.db" || it.name.startsWith("photos/") }) ; assertTrue("sin fotos de armario ni de rostro", z.entries().asSequence().none { it.name.startsWith("photos/") }) }
        assertFalse(File(context.filesDir, "photos").exists() && File(context.filesDir, "photos").walkTopDown().any { it.isFile })
    }
    @Test fun restaurarUnRespaldoSinPerfilYUnoViejoV4Funciona() = runBlocking {
        repo.save(profile()); val bm = BackupManager(context, db)
        val a = file("d.stylemate"); bm.export(Uri.fromFile(a)); assertNotNull(bm.stageRestore(Uri.fromFile(a)))
        val old = file("e.stylemate")
        java.util.zip.ZipOutputStream(old.outputStream()).use { z ->
            z.putNextEntry(java.util.zip.ZipEntry("manifest.json")); z.write(JSONObject().put("format", BackupManager.FORMAT).put("dbVersion", 4).put("createdAt", 1).put("photos", 0).toString().toByteArray()); z.closeEntry()
            z.putNextEntry(java.util.zip.ZipEntry("stylemate.db")); ZipFile(a).use { zz -> zz.getInputStream(zz.getEntry("stylemate.db")).copyTo(z) }; z.closeEntry()
        }
        assertNotNull(bm.stageRestore(Uri.fromFile(old)))
    }
    @Test fun alBorrarElPerfilNoSeTocanLasFotosDelArmario() = runBlocking {
        val photos = File(context.filesDir, "photos").apply { mkdirs() }; val keep = File(photos, "x.jpg").apply { writeText("armario") }
        repo.save(profile()); repo.deleteProfile(); assertTrue(keep.exists())
    }
}
