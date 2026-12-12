package app.stylemate.core.data.repo

import android.net.Uri
import androidx.room.withTransaction
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.GarmentEntity
import app.stylemate.core.data.db.GarmentSeasonEntity
import app.stylemate.core.data.db.GarmentSecondaryColorEntity
import app.stylemate.core.data.db.ItemPhotoEntity
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.Attr
import app.stylemate.core.model.Availability
import app.stylemate.core.model.Fit
import app.stylemate.core.model.Garment
import app.stylemate.core.model.GarmentCategory
import app.stylemate.core.model.GarmentValidator
import app.stylemate.core.model.Material
import app.stylemate.core.model.Pattern
import app.stylemate.core.model.PhotoKind
import app.stylemate.core.model.Season
import app.stylemate.core.model.Source
import app.stylemate.core.model.SubcategoryCatalog
import app.stylemate.core.model.Texture
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import java.util.concurrent.TimeUnit

data class GarmentFilter(
    val category: GarmentCategory? = null,
    val availability: Availability? = null,
    val onlyFavorites: Boolean = false,
    val query: String = "",
    /** Solo prendas que aún no tienen «tipo» (para repasarlas con «Reconocer con IA»). */
    val onlyWithoutType: Boolean = false,
)

/** Datos mínimos para la rejilla del armario (UX/UI S-20). */
data class GarmentSummary(
    val id: String,
    val name: String?,
    val category: GarmentCategory,
    val subcategoryName: String?,
    val primaryRgb: Int?,
    val availability: Availability,
    val isFavorite: Boolean,
    /** Ruta absoluta de la miniatura, lista para el cargador de imágenes. */
    val thumbnailPath: String?,
    val hasMissingData: Boolean,
    val deletedAt: Long?,
) {
    val displayName: String get() = name?.takeIf { it.isNotBlank() } ?: subcategoryName ?: category.labelEs
}

class InvalidGarmentException(val errors: List<String>) : IllegalArgumentException("Prenda inválida: $errors")

class WardrobeRepository(
    private val db: AppDatabase,
    private val photoStore: PhotoStore,
    private val catalog: SubcategoryCatalog,
) {
    private val garments get() = db.garmentDao()
    private val meta get() = db.itemMetaDao()

    fun observeCount(): Flow<Int> = garments.observeCount()

    fun observeGarments(filter: GarmentFilter): Flow<List<GarmentSummary>> =
        garments.observeActive().map { list -> summaries(list.filter { it.matches(filter) }) }

    fun observeTrash(): Flow<List<GarmentSummary>> =
        garments.observeTrash().map { summaries(it) }

    /** Todas las prendas activas (sin papelera) para alimentar al motor de outfits. */
    suspend fun allActiveGarments(): List<Garment> =
        garments.observeActive().first().mapNotNull { getGarment(it.id) }

    suspend fun getGarment(id: String): Garment? {
        val e = garments.get(id) ?: return null
        val rows = meta.attributes(GARMENT, id).associateBy { it.attribute }
        val seasonRows = garments.seasons(id)
        val secondary = garments.secondaryColors(id)
        val photos = meta.photos(GARMENT, id).map { it.toDomain() }
        val fallback = e.updatedAt

        val seasonRow = rows["season"]
        val seasons: Attr<Set<Season>> = when {
            seasonRow == null || seasonRow.source == Source.UNKNOWN.name ->
                if (seasonRow?.confirmedAt != null) Attr.userUnknown(seasonRow.confirmedAt) else Attr.unknown()
            else -> attrOf(seasonRows.mapNotNull { it.season.toEnumOrNull<Season>() }.toSet(), seasonRow, fallback)
        }

        return Garment(
            id = e.id,
            name = e.name,
            category = GarmentCategory.valueOf(e.category),
            subcategory = attrOf(e.subcategory, rows["subcategory"], fallback),
            primaryColor = attrOf(e.primaryRgb, rows["primary_color"], fallback),
            secondaryColors = secondary.map { it.rgb },
            pattern = attrOf(e.pattern.toEnumOrNull<Pattern>(), rows["pattern"], fallback),
            material = attrOf(e.material.toEnumOrNull<Material>(), rows["material"], fallback),
            composition = e.compositionJson?.toComposition(),
            texture = attrOf(e.texture.toEnumOrNull<Texture>(), rows["texture"], fallback),
            fit = attrOf(e.fit.toEnumOrNull<Fit>(), rows["fit"], fallback),
            formality = attrOf(e.formality, rows["formality"], fallback),
            seasons = seasons,
            availability = e.availability.toEnumOrNull<Availability>() ?: Availability.AVAILABLE,
            isFavorite = e.isFavorite,
            notes = e.notes,
            timesWorn = e.timesWorn,
            lastWornAt = e.lastWornAt,
            photos = photos,
            deletedAt = e.deletedAt,
            createdAt = e.createdAt,
            updatedAt = e.updatedAt,
        )
    }

    fun absolutePath(relativePath: String): String = photoStore.resolve(relativePath).absolutePath

    /**
     * Crea o actualiza una prenda. La foto nueva (opcional) se importa primero; si la transacción falla,
     * sus archivos se eliminan, y si funciona se borran los de la foto anterior.
     */
    suspend fun save(garment: Garment, newPhoto: Uri?, processedPhoto: Uri? = null) {
        val errors = GarmentValidator.validate(garment, catalog)
        if (errors.isNotEmpty()) throw InvalidGarmentException(errors)

        val stored = newPhoto?.let { photoStore.import("garments", garment.id, it, processedPhoto) }
        var replacedPaths: List<String> = emptyList()
        try {
            db.withTransaction {
                val entity = garment.toEntity()
                if (garments.get(garment.id) == null) garments.insert(entity) else garments.update(entity)

                garments.deleteSeasons(garment.id)
                garment.seasons.value?.let { set ->
                    garments.insertSeasons(set.map { GarmentSeasonEntity(garment.id, it.name) })
                }
                garments.deleteSecondaryColors(garment.id)
                garments.insertSecondaryColors(garment.secondaryColors.mapIndexed { i, rgb ->
                    val lab = labOf(rgb)
                    GarmentSecondaryColorEntity(garment.id, rgb, lab.l, lab.a, lab.b, i)
                })

                meta.upsertAttributes(
                    listOf(
                        Attr.user(garment.category.name, garment.updatedAt).toRow(garment.id, "category"),
                        garment.subcategory.toRow(garment.id, "subcategory"),
                        garment.primaryColor.toRow(garment.id, "primary_color"),
                        garment.pattern.toRow(garment.id, "pattern"),
                        garment.material.toRow(garment.id, "material"),
                        garment.texture.toRow(garment.id, "texture"),
                        garment.fit.toRow(garment.id, "fit"),
                        garment.formality.toRow(garment.id, "formality"),
                        garment.seasons.toRow(garment.id, "season"),
                    )
                )

                if (stored != null) {
                    replacedPaths = meta.photos(GARMENT, garment.id).map { it.relativePath }
                    meta.deletePhotos(GARMENT, garment.id)
                    meta.insertPhotos(
                        listOfNotNull(
                            stored.original.toRow(garment.id, PhotoKind.ORIGINAL, garment.updatedAt),
                            stored.thumbnail.toRow(garment.id, PhotoKind.THUMBNAIL, garment.updatedAt),
                            stored.catalog?.toRow(garment.id, PhotoKind.CATALOG, garment.updatedAt),
                        )
                    )
                }
            }
        } catch (t: Throwable) {
            stored?.let { photoStore.delete(listOfNotNull(it.original.relativePath, it.thumbnail.relativePath, it.catalog?.relativePath)) }
            throw t
        }
        photoStore.delete(replacedPaths)
        newPhoto?.let(photoStore::discardStaged)
    }

    suspend fun setAvailability(id: String, availability: Availability, now: Long) =
        garments.setAvailability(id, availability.name, now)

    suspend fun setFavorite(id: String, favorite: Boolean, now: Long) = garments.setFavorite(id, favorite, now)

    /** Papelera: la prenda deja de aparecer y de usarse; se puede restaurar durante 7 días (Modelo §6.3). */
    suspend fun moveToTrash(id: String, now: Long) = garments.moveToTrash(id, now)

    suspend fun restore(id: String, now: Long) = garments.restore(id, now)

    /** Borrado definitivo inmediato: filas, atributos (por trigger) y archivos de foto. */
    suspend fun deletePermanently(id: String) {
        val paths = meta.photos(GARMENT, id).map { it.relativePath }
        db.withTransaction { garments.delete(id) }
        photoStore.delete(paths)
    }

    /** Elimina de forma definitiva lo que lleva más de 7 días en la papelera. Devuelve cuántas prendas purgó. */
    suspend fun purgeExpiredTrash(now: Long): Int {
        val ids = garments.expiredTrashIds(now - TRASH_RETENTION_MS)
        ids.forEach { deletePermanently(it) }
        return ids.size
    }

    private suspend fun summaries(list: List<GarmentEntity>): List<GarmentSummary> {
        if (list.isEmpty()) return emptyList()
        val thumbs = list.map { it.id }.chunked(SQLITE_CHUNK)
            .flatMap { meta.thumbnails(GARMENT, it) }
            .groupBy { it.itemId }
        return list.map { e ->
            GarmentSummary(
                id = e.id,
                name = e.name,
                category = GarmentCategory.valueOf(e.category),
                subcategoryName = catalog[e.subcategory]?.nameEs,
                primaryRgb = e.primaryRgb,
                availability = e.availability.toEnumOrNull<Availability>() ?: Availability.AVAILABLE,
                isFavorite = e.isFavorite,
                thumbnailPath = thumbs[e.id]?.firstOrNull()?.let { photoStore.resolve(it.relativePath).absolutePath },
                hasMissingData = e.isMissingColor(),
                deletedAt = e.deletedAt,
            )
        }
    }

    private fun GarmentEntity.matches(filter: GarmentFilter): Boolean {
        if (filter.category != null && category != filter.category.name) return false
        if (filter.availability != null && availability != filter.availability.name) return false
        if (filter.onlyFavorites && !isFavorite) return false
        if (filter.onlyWithoutType && subcategory != null) return false
        val q = filter.query.trim()
        if (q.isNotEmpty()) {
            val haystack = listOfNotNull(name, catalog[subcategory]?.nameEs, notes).joinToString(" ")
            if (!haystack.contains(q, ignoreCase = true)) return false
        }
        return true
    }

    private fun Garment.toEntity(): GarmentEntity {
        val lab = labOf(primaryColor.value)
        return GarmentEntity(
            id = id,
            name = name?.trim()?.takeIf { it.isNotEmpty() },
            category = category.name,
            subcategory = subcategory.value,
            primaryRgb = primaryColor.value,
            primaryLabL = lab.l, primaryLabA = lab.a, primaryLabB = lab.b,
            pattern = pattern.value?.name,
            material = material.value?.name,
            compositionJson = composition?.toJson(),
            texture = texture.value?.name,
            fit = fit.value?.name,
            formality = formality.value,
            availability = availability.name,
            isFavorite = isFavorite,
            notes = notes?.trim()?.takeIf { it.isNotEmpty() },
            timesWorn = timesWorn,
            lastWornAt = lastWornAt,
            deletedAt = deletedAt,
            createdAt = createdAt,
            updatedAt = updatedAt,
        )
    }

    private fun app.stylemate.core.data.storage.StoredFile.toRow(garmentId: String, kind: PhotoKind, now: Long) =
        ItemPhotoEntity(
            id = "$id:${kind.name}",
            itemType = GARMENT,
            itemId = garmentId,
            kind = kind.name,
            relativePath = relativePath,
            width = width,
            height = height,
            bytes = bytes,
            isPrimary = true,
            sortOrder = 0,
            createdAt = now,
        )

    companion object {
        val TRASH_RETENTION_MS: Long = TimeUnit.DAYS.toMillis(7)
        private const val SQLITE_CHUNK = 500
    }
}
