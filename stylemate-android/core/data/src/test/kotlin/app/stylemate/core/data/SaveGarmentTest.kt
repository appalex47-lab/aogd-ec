package app.stylemate.core.data

import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.repo.GarmentFilter
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.GarmentEditor
import app.stylemate.core.model.GarmentForm
import app.stylemate.core.model.Season
import app.stylemate.core.model.SubcategoryCatalog
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

/** Guarda una prenda de punta a punta (foto real + Room + triggers) en la JVM con Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class SaveGarmentTest {
    private val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    private lateinit var db: AppDatabase
    private lateinit var repo: WardrobeRepository
    private lateinit var photos: PhotoStore

    @Before fun setUp() {
        db = AppDatabase.buildInMemory(context)
        photos = PhotoStore(context)
        repo = WardrobeRepository(db, photos, SubcategoryCatalog.fromResources())
    }

    @After fun tearDown() = db.close()

    private suspend fun photo(): Uri {
        val file = photos.newCameraFile()
        Bitmap.createBitmap(800, 600, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.BLUE) }
            .compress(Bitmap.CompressFormat.JPEG, 90, file.outputStream())
        return Uri.fromFile(file)
    }

    @Test fun guarda_prenda_solo_con_categoria() = runBlocking {
        val g = GarmentEditor.apply(null, GarmentForm(category = GarmentCategory.TOP), "g1", 10)
        repo.save(g, photo())
        assertEquals(1, repo.observeGarments(GarmentFilter()).first().size)
    }

    @Test fun guarda_prenda_completa() = runBlocking {
        val form = GarmentForm(
            category = GarmentCategory.TOP, primaryColor = 0x1F2A44, formality = 3,
            seasons = setOf(Season.MILD), name = "Camisa", isFavorite = true,
        )
        repo.save(GarmentEditor.apply(null, form, "g2", 10), photo())
        assertEquals(1, repo.observeGarments(GarmentFilter()).first().size)
    }
}
