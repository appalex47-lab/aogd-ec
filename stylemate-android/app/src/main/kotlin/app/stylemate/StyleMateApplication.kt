package app.stylemate

import android.app.Application
import app.stylemate.core.data.repo.WardrobeRepository
import dagger.hilt.android.HiltAndroidApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltAndroidApp
class StyleMateApplication : Application() {
    @Inject lateinit var wardrobe: WardrobeRepository
    @Inject lateinit var accessories: app.stylemate.core.data.repo.AccessoryRepository

    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    override fun onCreate() {
        super.onCreate()
        // Borra definitivamente lo que lleva más de 7 días en la papelera (Modelo de datos §6.3).
        appScope.launch { runCatching { wardrobe.purgeExpiredTrash(System.currentTimeMillis()) }
            runCatching { accessories.purgeExpiredTrash(System.currentTimeMillis()) } }
    }
}
