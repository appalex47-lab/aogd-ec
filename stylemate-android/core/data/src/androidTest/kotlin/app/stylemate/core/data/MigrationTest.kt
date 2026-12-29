package app.stylemate.core.data

import androidx.room.testing.MigrationTestHelper
import androidx.sqlite.db.framework.FrameworkSQLiteOpenHelperFactory
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import app.stylemate.core.data.db.AppDatabase
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Migración 3 → 4 (Color Intelligence C1) con datos reales de la v3: nada se pierde y la tabla nueva queda vacía.
 * Requiere dispositivo o emulador (`connectedDebugAndroidTest`).
 */
@RunWith(AndroidJUnit4::class)
class MigrationTest {
    @get:Rule val helper = MigrationTestHelper(
        InstrumentationRegistry.getInstrumentation(), AppDatabase::class.java, emptyList(), FrameworkSQLiteOpenHelperFactory(),
    )

    @Test fun migra_3_a_4_conservando_prendas_y_accesorios() {
        helper.createDatabase(TEST_DB, 3).apply {
            execSQL("INSERT INTO garment (id, category, availability, is_favorite, times_worn, created_at, updated_at, primary_rgb) VALUES ('g1','TOP','AVAILABLE',0,0,1,1,2038340)")
            execSQL("INSERT INTO accessory (id, category, availability, is_favorite, times_worn, created_at, updated_at, primary_rgb) VALUES ('a1','WATCH','AVAILABLE',0,0,1,1,3355443)")
            execSQL("INSERT INTO item_attribute (id, item_type, item_id, attribute, source, confidence, confirmed_at) VALUES ('g1:primary_color','GARMENT','g1','primary_color','USER',NULL,5)")
            close()
        }
        val db = helper.runMigrationsAndValidate(TEST_DB, 4, true, app.stylemate.core.data.db.Migrations.MIGRATION_3_4)
        db.query("SELECT primary_rgb FROM garment WHERE id='g1'").use { assertEquals(true, it.moveToFirst()); assertEquals(2038340, it.getInt(0)) }
        db.query("SELECT primary_rgb FROM accessory WHERE id='a1'").use { assertEquals(true, it.moveToFirst()); assertEquals(3355443, it.getInt(0)) }
        db.query("SELECT source FROM item_attribute WHERE id='g1:primary_color'").use { assertEquals(true, it.moveToFirst()); assertEquals("USER", it.getString(0)) }
        db.query("SELECT COUNT(*) FROM item_color_analysis").use { it.moveToFirst(); assertEquals(0, it.getInt(0)) }
    }

    @Test fun migra_4_a_5_creando_la_tabla_del_perfil_cromatico_sin_tocar_datos() {
        helper.createDatabase(TEST_DB, 4).apply {
            execSQL("INSERT INTO garment (id, category, availability, is_favorite, times_worn, created_at, updated_at, primary_rgb) VALUES ('g1','TOP','AVAILABLE',0,0,1,1,2038340)")
            execSQL("INSERT INTO item_color_analysis (item_type, item_id, primary_rgb, primary_share, secondary, confidence, quality, multicolor, analyzer_version, analyzed_at) VALUES ('GARMENT','g1',2038340,0.8,'',0.9,0.9,0,1,5)")
            close()
        }
        val db = helper.runMigrationsAndValidate(TEST_DB, 5, true, app.stylemate.core.data.db.Migrations.MIGRATION_4_5)
        db.query("SELECT primary_rgb FROM garment WHERE id='g1'").use { assertEquals(true, it.moveToFirst()); assertEquals(2038340, it.getInt(0)) }
        db.query("SELECT primary_rgb FROM item_color_analysis WHERE item_id='g1'").use { assertEquals(true, it.moveToFirst()); assertEquals(2038340, it.getInt(0)) }
        db.query("SELECT COUNT(*) FROM personal_color_profile").use { it.moveToFirst(); assertEquals(0, it.getInt(0)) }
    }

    private companion object { const val TEST_DB = "migration-test" }
}
