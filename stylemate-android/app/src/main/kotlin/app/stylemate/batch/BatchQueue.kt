package app.stylemate.batch

import android.net.Uri
import app.stylemate.core.data.photo.PhotoProcessor
import app.stylemate.core.data.photo.ProcessedPhoto
import app.stylemate.core.data.photo.ProcessingStatus
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

enum class BatchStatus(val label: String) {
    QUEUED("En espera"), PROCESSING("Procesando…"), READY("Lista"), CHECK("Revisa el recorte"),
    NO_CUTOUT("Sin recorte (se guarda la foto)"), FAILED("No se pudo procesar"), SAVING("Guardando…"),
}

data class BatchItem(
    val id: String,
    val source: Uri,
    val status: BatchStatus = BatchStatus.QUEUED,
    val result: ProcessedPhoto? = null,
    val category: GarmentCategory? = null,
    /** Si es un accesorio (reloj, cinturón…), en lugar de una prenda. Solo uno de los dos puede estar elegido. */
    val accessory: AccessoryCategory? = null,
    /** Usar el recorte (si existe) o la foto original. */
    val useCutout: Boolean = true,
    val note: String? = null,
) {
    val hasCutout: Boolean get() = result?.processed != null
    val preview: Uri get() = if (useCutout && result?.processed != null) result.processed!! else source
    /** Se puede guardar: ya terminó de procesarse y tiene el único dato obligatorio, la categoría. */
    val saveable: Boolean get() = (category != null || accessory != null) && status in setOf(BatchStatus.READY, BatchStatus.CHECK, BatchStatus.NO_CUTOUT)
}

/**
 * Bandeja de carga por lote. Procesa las fotos de una en una (para cuidar la memoria) mientras la app esté abierta;
 * las fotos pendientes viven en caché y no sobreviven a que el sistema cierre la app.
 */
@Singleton
class BatchQueue @Inject constructor(
    private val processor: PhotoProcessor,
    private val wardrobe: WardrobeRepository,
    private val accessories: app.stylemate.core.data.repo.AccessoryRepository,
    private val photos: PhotoStore,
    @dagger.hilt.android.qualifiers.ApplicationContext private val context: android.content.Context,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val _items = MutableStateFlow<List<BatchItem>>(emptyList())
    val items: StateFlow<List<BatchItem>> = _items
    private val work = Channel<String>(Channel.UNLIMITED)

    init { scope.launch { for (id in work) process(id) } }

    /** Copia las fotos elegidas a caché (el permiso del selector es temporal) y las pone en cola. */
    fun add(uris: List<Uri>) {
        scope.launch {
            for (u in uris) {
                val staged = runCatching { photos.stageToCache(u) }.getOrNull()
                val id = UUID.randomUUID().toString()
                if (staged == null) {
                    _items.update { it + BatchItem(id, u, BatchStatus.FAILED, note = "No se pudo abrir esta foto.") }
                } else {
                    _items.update { it + BatchItem(id, staged) }
                    work.send(id)
                }
            }
        }
    }

    private suspend fun process(id: String) {
        val item = _items.value.firstOrNull { it.id == id } ?: return
        update(id) { it.copy(status = BatchStatus.PROCESSING) }
        try {
            val r = processor.process(item.source)
            val status = when (r.status) {
                ProcessingStatus.PROCESSED -> BatchStatus.READY
                ProcessingStatus.PROCESSED_WITH_WARNINGS -> BatchStatus.CHECK
                ProcessingStatus.ORIGINAL_ONLY -> BatchStatus.NO_CUTOUT
            }
            update(id) { it.copy(status = status, result = r, useCutout = r.processed != null, note = r.quality.messages.firstOrNull()) }
        } catch (e: kotlinx.coroutines.CancellationException) {
            throw e
        } catch (e: Exception) {
            update(id) { it.copy(status = BatchStatus.FAILED, note = "No pudimos preparar esta foto. Puedes quitarla.") }
        }
    }

    private fun update(id: String, f: (BatchItem) -> BatchItem) = _items.update { l -> l.map { if (it.id == id) f(it) else it } }

    fun setCategory(id: String, c: GarmentCategory?) = update(id) { it.copy(category = c, accessory = if (c != null) null else it.accessory) }
    fun setAccessory(id: String, c: AccessoryCategory?) = update(id) { it.copy(accessory = c, category = if (c != null) null else it.category) }
    fun setUseCutout(id: String, v: Boolean) = update(id) { it.copy(useCutout = v) }
    fun setCategoryForMissing(c: GarmentCategory) = _items.update { l -> l.map { if (it.category == null && it.accessory == null) it.copy(category = c) else it } }

    fun remove(id: String) {
        val item = _items.value.firstOrNull { it.id == id } ?: return
        _items.update { l -> l.filterNot { it.id == id } }
        photos.discardStaged(item.source); item.result?.processed?.let(photos::discardStaged); item.result?.restoreBase?.let(photos::discardStaged)
    }

    fun clear() { _items.value.map { it.id }.forEach(::remove) }

    /** Guarda las que están listas y tienen categoría. Devuelve (guardadas, fallidas). */
    suspend fun saveReady(): Pair<Int, Int> {
        var ok = 0; var bad = 0
        for (item in _items.value.filter { it.saveable }) {
            update(item.id) { it.copy(status = BatchStatus.SAVING) }
            try {
                val now = System.currentTimeMillis()
                // Sugerencia local de color y estampado: queda como "sugerido" (IA) hasta que la persona la confirme o corrija.
                val cutout = if (item.useCutout) item.result?.processed else null
                val found = app.stylemate.core.data.photo.GarmentColorDetector.detect(context, cutout ?: item.source, isCutout = cutout != null)
                val cat = item.accessory
                if (cat != null) {
                    val a = Accessory(
                        id = UUID.randomUUID().toString(), category = cat, createdAt = now, updatedAt = now,
                        primaryColor = found?.takeIf { it.primaryConfidence >= 0.5f }?.primaryRgb,
                    )
                    accessories.save(a, item.source, cutout)
                    _items.update { l -> l.filterNot { it.id == item.id } }
                    item.result?.restoreBase?.let(photos::discardStaged)
                    ok++
                    continue
                }
                val g = Garment(
                    id = UUID.randomUUID().toString(), category = item.category!!, createdAt = now, updatedAt = now,
                    primaryColor = found?.takeIf { it.primaryConfidence >= 0.5f }?.let { app.stylemate.core.model.Attr.ai(it.primaryRgb, it.primaryConfidence) } ?: app.stylemate.core.model.Attr.unknown(),
                    pattern = found?.takeIf { it.pattern != null && it.patternConfidence >= 0.55f }?.let { app.stylemate.core.model.Attr.ai(it.pattern!!, it.patternConfidence) } ?: app.stylemate.core.model.Attr.unknown(),
                )
                wardrobe.save(g, item.source, if (item.useCutout) item.result?.processed else null)
                _items.update { l -> l.filterNot { it.id == item.id } }
                item.result?.restoreBase?.let(photos::discardStaged)
                ok++
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                update(item.id) { it.copy(status = BatchStatus.FAILED, note = "No se pudo guardar. Intenta de nuevo.") }
                bad++
            }
        }
        return ok to bad
    }
}
