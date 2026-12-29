package app.stylemate.core.data.repo

import android.net.Uri
import androidx.room.withTransaction
import app.stylemate.core.data.db.AccessoryEntity
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.ItemAttributeEntity
import app.stylemate.core.data.db.ItemPhotoEntity
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.data.storage.StoredFile
import app.stylemate.core.model.Accessory
import app.stylemate.core.model.AccessoryCategory
import app.stylemate.core.model.Availability
import app.stylemate.core.model.ItemPhoto
import app.stylemate.core.model.PhotoKind
import app.stylemate.core.model.Source
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import java.util.concurrent.TimeUnit

data class AccessorySummary(
    val id: String,
    val name: String?,
    val category: AccessoryCategory,
    val primaryRgb: Int?,
    val availability: Availability,
    val isFavorite: Boolean,
    val thumbnailPath: String?,
) {
    val displayName: String get() = name?.takeIf { it.isNotBlank() } ?: category.labelEs
}

class AccessoryRepository(private val db: AppDatabase, private val photoStore: PhotoStore) {
    private val dao get() = db.accessoryDao()
    private val meta get() = db.itemMetaDao()

    fun observeCount(): Flow<Int> = dao.observeCount()
    fun observe(category: AccessoryCategory? = null): Flow<List<AccessorySummary>> =
        dao.observeActive().map { rows -> summaries(rows.filter { category == null || it.category == category.name }) }
    fun observeTrash(): Flow<List<AccessorySummary>> = dao.observeTrash().map { summaries(it) }

    suspend fun allActive(): List<Accessory> = dao.observeActive().first().mapNotNull { get(it.id) }

    suspend fun get(id: String): Accessory? {
        val e = dao.get(id) ?: return null
        val colorRow = meta.attributes(ACCESSORY, id).firstOrNull { it.attribute == "primary_color" }
        val photos = meta.photos(ACCESSORY, id).map {
            ItemPhoto(it.id, PhotoKind.valueOf(it.kind), it.relativePath, it.width, it.height, it.isPrimary)
        }
        return Accessory(
            id = e.id, category = AccessoryCategory.valueOf(e.category), name = e.name, primaryColor = e.primaryRgb,
            // Sin fila de procedencia (registros anteriores a C1): un color existente lo capturó la persona.
            colorSource = if (e.primaryRgb != null && colorRow?.source == Source.AI.name) Source.AI else if (e.primaryRgb != null) Source.USER else Source.UNKNOWN,
            colorConfidence = colorRow?.takeIf { e.primaryRgb != null && it.source == Source.AI.name }?.confidence?.toFloat(),
            formality = e.formality, availability = e.availability.toEnumOrNull<Availability>() ?: Availability.AVAILABLE,
            isFavorite = e.isFavorite, notes = e.notes, timesWorn = e.timesWorn, lastWornAt = e.lastWornAt,
            photos = photos, deletedAt = e.deletedAt, createdAt = e.createdAt, updatedAt = e.updatedAt,
        )
    }

    fun absolutePath(relativePath: String): String = photoStore.resolve(relativePath).absolutePath

    suspend fun save(a: Accessory, newPhoto: Uri?, processedPhoto: Uri? = null) {
        a.formality?.let { if (it !in 1..5) throw IllegalArgumentException("Formalidad fuera de rango") }
        val stored = newPhoto?.let { photoStore.import("accessories", a.id, it, processedPhoto) }
        var replaced: List<String> = emptyList()
        try {
            db.withTransaction {
                val lab = labOf(a.primaryColor)
                val e = AccessoryEntity(
                    a.id, a.name, a.category.name, a.primaryColor, lab.l, lab.a, lab.b, null, a.formality,
                    a.availability.name, a.isFavorite, a.notes, a.timesWorn, a.lastWornAt, a.deletedAt, a.createdAt, a.updatedAt,
                )
                if (dao.get(a.id) == null) dao.insert(e) else dao.update(e)
                meta.upsertAttributes(listOf(ItemAttributeEntity(
                    id = "${a.id}:primary_color", itemType = ACCESSORY, itemId = a.id, attribute = "primary_color",
                    source = a.colorSource.name, confidence = a.colorConfidence?.toDouble() ?: if (a.colorSource == Source.AI) 0.0 else null,
                    confirmedAt = if (a.colorSource == Source.USER) a.updatedAt else null,
                )))
                if (stored != null) {
                    replaced = meta.photos(ACCESSORY, a.id).map { it.relativePath }
                    meta.deletePhotos(ACCESSORY, a.id)
                    meta.insertPhotos(listOfNotNull(stored.original.row(a.id, PhotoKind.ORIGINAL, a.updatedAt), stored.thumbnail.row(a.id, PhotoKind.THUMBNAIL, a.updatedAt), stored.catalog?.row(a.id, PhotoKind.CATALOG, a.updatedAt)))
                }
            }
        } catch (t: Throwable) {
            stored?.let { photoStore.delete(listOfNotNull(it.original.relativePath, it.thumbnail.relativePath, it.catalog?.relativePath)) }
            throw t
        }
        photoStore.delete(replaced)
        newPhoto?.let(photoStore::discardStaged)
    }

    suspend fun moveToTrash(id: String, now: Long) = dao.moveToTrash(id, now)
    suspend fun restore(id: String, now: Long) = dao.restore(id, now)

    suspend fun deletePermanently(id: String) {
        val paths = meta.photos(ACCESSORY, id).map { it.relativePath }
        db.withTransaction { dao.delete(id) }
        photoStore.delete(paths)
    }

    suspend fun purgeExpiredTrash(now: Long): Int {
        val ids = dao.expiredTrashIds(now - TimeUnit.DAYS.toMillis(7))
        ids.forEach { deletePermanently(it) }
        return ids.size
    }

    private suspend fun summaries(rows: List<AccessoryEntity>): List<AccessorySummary> {
        if (rows.isEmpty()) return emptyList()
        val thumbs = rows.map { it.id }.chunked(500).flatMap { meta.thumbnails(ACCESSORY, it) }.groupBy { it.itemId }
        return rows.map { e ->
            AccessorySummary(
                e.id, e.name, AccessoryCategory.valueOf(e.category), e.primaryRgb,
                e.availability.toEnumOrNull<Availability>() ?: Availability.AVAILABLE, e.isFavorite,
                thumbs[e.id]?.firstOrNull()?.let { photoStore.resolve(it.relativePath).absolutePath },
            )
        }
    }

    private fun StoredFile.row(id: String, kind: PhotoKind, now: Long) = ItemPhotoEntity(
        "${this.id}:${kind.name}", ACCESSORY, id, kind.name, relativePath, width, height, bytes, true, 0, now,
    )

    private companion object { const val ACCESSORY = "ACCESSORY" }
}
