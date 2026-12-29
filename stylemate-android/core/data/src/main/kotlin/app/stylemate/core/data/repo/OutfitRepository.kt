package app.stylemate.core.data.repo

import androidx.room.withTransaction
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.OutfitEntity
import app.stylemate.core.data.db.OutfitItemEntity
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.engine.Proposal
import app.stylemate.core.model.engine.Role
import app.stylemate.core.model.engine.StyleRequest
import app.stylemate.core.model.engine.UsageEntry
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import java.util.UUID
import java.util.concurrent.TimeUnit

data class SavedItem(
    val role: String,
    val label: String,
    val itemId: String,
    /** `false` si la prenda se borró o está en la papelera: se muestra como "No disponible" (Reglas G-18). */
    val available: Boolean,
    val thumbnailPath: String?,
)

data class SavedOutfit(
    val id: String,
    val occasion: String,
    val quality: String,
    val total: Double,
    val scheme: String,
    val explanation: String?,
    val isFavorite: Boolean,
    val wornAt: Long?,
    val createdAt: Long,
    val items: List<SavedItem>,
)

class OutfitRepository(private val db: AppDatabase, private val photoStore: PhotoStore) {
    private val dao get() = db.outfitDao()
    private val meta get() = db.itemMetaDao()

    suspend fun save(p: Proposal, request: StyleRequest, now: Long, worn: Boolean = false): String {
        val id = UUID.randomUUID().toString()
        db.withTransaction {
            dao.insert(
                OutfitEntity(
                    id = id, occasion = request.occasion.name, mood = request.mood?.name, desiredImage = request.desiredImage?.name,
                    weatherTemp = request.weather?.referenceC, rainProb = request.weather?.rainProbability,
                    total = p.total, quality = p.quality.name, scheme = p.scheme.name, explanation = p.explanation.ifBlank { null },
                    engineVersion = p.rulesVersion, isFavorite = false, wornAt = if (worn) now else null, createdAt = now,
                )
            )
            dao.insertItems(p.pieces.mapIndexed { i, piece ->
                OutfitItemEntity(id, i, piece.role.name, if (piece.role == Role.ACCESSORY) ACCESSORY else GARMENT, piece.id, piece.name)
            })
        }
        return id
    }

    fun observeAll(): Flow<List<SavedOutfit>> = combine(
        dao.observeAll(), dao.observeItems(), db.garmentDao().observeActive(), db.accessoryDao().observeActive(),
    ) { outfits, items, garments, accessories ->
        val activeG = garments.map { it.id }.toSet()
        val activeA = accessories.map { it.id }.toSet()
        val byOutfit = items.groupBy { it.outfitId }
        val garmentIds = items.filter { it.itemType == GARMENT }.map { it.itemId }.distinct().filter { it in activeG }
        val accessoryIds = items.filter { it.itemType == ACCESSORY }.map { it.itemId }.distinct().filter { it in activeA }
        val thumbs = (garmentIds.chunked(500).flatMap { meta.thumbnails(GARMENT, it) } +
            accessoryIds.chunked(500).flatMap { meta.thumbnails(ACCESSORY, it) }).associate { it.itemId to it.relativePath }
        outfits.map { o ->
            SavedOutfit(
                o.id, o.occasion, o.quality, o.total, o.scheme, o.explanation, o.isFavorite, o.wornAt, o.createdAt,
                byOutfit[o.id].orEmpty().map { i ->
                    val ok = if (i.itemType == GARMENT) i.itemId in activeG else i.itemId in activeA
                    SavedItem(i.role, i.snapshotLabel, i.itemId, ok, thumbs[i.itemId]?.let { photoStore.resolve(it).absolutePath })
                },
            )
        }
    }

    suspend fun setFavorite(id: String, favorite: Boolean) = dao.setFavorite(id, favorite)
    suspend fun markWorn(id: String, now: Long) = dao.setWorn(id, now)
    suspend fun delete(id: String) = dao.delete(id)

    /** Usos de los últimos 14 días para el criterio de variedad (Reglas §9.2). */
    suspend fun recentUsage(now: Long): List<UsageEntry> {
        val rows = dao.wornSince(now - TimeUnit.DAYS.toMillis(14))
        return rows.map { o ->
            UsageEntry(((now - (o.wornAt ?: now)) / TimeUnit.DAYS.toMillis(1)).toInt(), dao.items(o.id).map { it.itemId }.toSet())
        }
    }

    private companion object { const val GARMENT = "GARMENT"; const val ACCESSORY = "ACCESSORY" }
}
