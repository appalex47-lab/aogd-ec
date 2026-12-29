package app.stylemate.demo

import app.stylemate.core.data.repo.AccessoryRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.SampleWardrobe
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import javax.inject.Inject

/** Carga y quita el armario de ejemplo. Solo toca lo que lleva el prefijo de ejemplo; nunca lo que el usuario registró. */
class DemoSeeder @Inject constructor(
    private val wardrobe: WardrobeRepository,
    private val accessories: AccessoryRepository,
    private val photos: PhotoStore,
    private val profiles: app.stylemate.core.data.repo.ProfileRepository,
    private val catalog: app.stylemate.core.model.SubcategoryCatalog,
) {
    /** Cuántas prendas y accesorios de ejemplo hay hoy en el teléfono. */
    suspend fun count(): Int =
        wardrobe.allActiveGarments().count { SampleWardrobe.isSample(it.id) } + accessories.allActive().count { SampleWardrobe.isSample(it.id) }

    /** Agrega las que falten (no duplica). Devuelve cuántas agregó. */
    suspend fun load(now: Long = System.currentTimeMillis()): Int {
        var added = 0
        // Con perfil "tradicionalmente masculinas" no se cargan prendas de código femenino: no tendría sentido verlas en tu armario de prueba.
        val masculine = profiles.getProfile()?.clothingProfile == app.stylemate.core.model.ClothingProfile.TRADITIONAL_MASCULINE
        for (g in SampleWardrobe.garments(now)) {
            if (masculine && catalog[g.subcategory.value]?.tags?.contains("feminine_coded") == true) continue
            if (wardrobe.getGarment(g.id) != null) continue
            val (original, processed) = withContext(Dispatchers.Default) { SampleArt.garment(g, false) to SampleArt.garment(g, true) }
            try {
                wardrobe.save(g, photos.stagePng(original), photos.stagePng(processed))
            } finally { original.recycle(); processed.recycle() }
            added++
        }
        for (a in SampleWardrobe.accessories(now)) {
            if (accessories.get(a.id) != null) continue
            val (original, processed) = withContext(Dispatchers.Default) { SampleArt.accessory(a, false) to SampleArt.accessory(a, true) }
            try { accessories.save(a, photos.stagePng(original), photos.stagePng(processed)) } finally { original.recycle(); processed.recycle() }
            added++
        }
        return added
    }

    /** Borra definitivamente los ejemplos (también si están en la papelera). Devuelve cuántos quitó. */
    suspend fun remove(): Int {
        val now = System.currentTimeMillis()
        var removed = 0
        for (g in SampleWardrobe.garments(now)) if (wardrobe.getGarment(g.id) != null) { wardrobe.deletePermanently(g.id); removed++ }
        for (a in SampleWardrobe.accessories(now)) if (accessories.get(a.id) != null) { accessories.deletePermanently(a.id); removed++ }
        return removed
    }
}
