package app.stylemate.core.data

import android.database.sqlite.SQLiteException
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.GarmentEntity
import app.stylemate.core.data.db.ItemAttributeEntity
import app.stylemate.core.data.db.ItemPhotoEntity
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** Pruebas instrumentadas del esquema (Modelo de datos §15, puntos 2 y 3). */
@RunWith(AndroidJUnit4::class)
class DatabaseTest {
    private lateinit var db: AppDatabase

    @Before fun setUp() {
        db = AppDatabase.buildInMemory(InstrumentationRegistry.getInstrumentation().targetContext)
    }

    @After fun tearDown() = db.close()

    private fun garment(id: String = "g1", category: String = "TOP", availability: String = "AVAILABLE", formality: Int? = null) =
        GarmentEntity(
            id, null, category, null, null, null, null, null, null, null, null, null, null, formality,
            availability, false, null, 0, null, null, 1L, 1L,
        )

    @Test fun categoria_invalida_se_rechaza() {
        assertThrows(SQLiteException::class.java) { runBlocking { db.garmentDao().insert(garment(category = "SOMBRERO")) } }
    }

    @Test fun disponibilidad_y_formalidad_fuera_de_rango_se_rechazan() {
        assertThrows(SQLiteException::class.java) { runBlocking { db.garmentDao().insert(garment(availability = "ROTA")) } }
        assertThrows(SQLiteException::class.java) { runBlocking { db.garmentDao().insert(garment(formality = 9)) } }
    }

    @Test fun atributo_huerfano_se_rechaza() {
        val row = ItemAttributeEntity("x", "GARMENT", "no-existe", "pattern", "UNKNOWN", null, null)
        assertThrows(SQLiteException::class.java) { runBlocking { db.itemMetaDao().upsertAttributes(listOf(row)) } }
    }

    @Test fun usuario_sin_confirmedAt_se_rechaza() {
        runBlocking { db.garmentDao().insert(garment()) }
        val row = ItemAttributeEntity("g1:pattern", "GARMENT", "g1", "pattern", "USER", null, null)
        assertThrows(SQLiteException::class.java) { runBlocking { db.itemMetaDao().upsertAttributes(listOf(row)) } }
    }

    @Test fun borrar_prenda_borra_atributos_y_fotos() = runBlocking {
        db.garmentDao().insert(garment())
        db.itemMetaDao().upsertAttributes(listOf(ItemAttributeEntity("g1:fit", "GARMENT", "g1", "fit", "USER", null, 5L)))
        db.itemMetaDao().insertPhotos(listOf(ItemPhotoEntity("p1", "GARMENT", "g1", "ORIGINAL", "garments/g1/o.jpg", 1, 1, 1, true, 0, 1L)))
        db.garmentDao().delete("g1")
        assertEquals(0, db.itemMetaDao().attributes("GARMENT", "g1").size)
        assertEquals(0, db.itemMetaDao().photos("GARMENT", "g1").size)
    }

    @Test fun papelera_oculta_y_restaura() = runBlocking {
        db.garmentDao().insert(garment())
        db.garmentDao().moveToTrash("g1", 100L)
        assertEquals(0, db.garmentDao().observeCount().first())
        db.garmentDao().restore("g1", 200L)
        assertEquals(1, db.garmentDao().observeCount().first())
    }
}
