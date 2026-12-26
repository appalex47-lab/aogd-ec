package app.stylemate.core.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
interface GarmentDao {
    @Insert suspend fun insert(garment: GarmentEntity)
    @Update suspend fun update(garment: GarmentEntity)

    @Query("SELECT * FROM garment WHERE id = :id")
    suspend fun get(id: String): GarmentEntity?

    @Query("SELECT * FROM garment WHERE deleted_at IS NULL ORDER BY created_at DESC")
    fun observeActive(): Flow<List<GarmentEntity>>

    @Query("SELECT * FROM garment WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC")
    fun observeTrash(): Flow<List<GarmentEntity>>

    @Query("SELECT * FROM garment WHERE id = :id")
    fun observe(id: String): Flow<GarmentEntity?>

    @Query("SELECT COUNT(*) FROM garment WHERE deleted_at IS NULL")
    fun observeCount(): Flow<Int>

    @Query("UPDATE garment SET availability = :availability, updated_at = :now WHERE id = :id")
    suspend fun setAvailability(id: String, availability: String, now: Long)

    @Query("UPDATE garment SET is_favorite = :favorite, updated_at = :now WHERE id = :id")
    suspend fun setFavorite(id: String, favorite: Boolean, now: Long)

    @Query("UPDATE garment SET deleted_at = :at, updated_at = :at WHERE id = :id")
    suspend fun moveToTrash(id: String, at: Long)

    @Query("UPDATE garment SET deleted_at = NULL, updated_at = :now WHERE id = :id")
    suspend fun restore(id: String, now: Long)

    @Query("SELECT id FROM garment WHERE deleted_at IS NOT NULL AND deleted_at < :before")
    suspend fun expiredTrashIds(before: Long): List<String>

    @Query("DELETE FROM garment WHERE id = :id")
    suspend fun delete(id: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertSeasons(rows: List<GarmentSeasonEntity>)
    @Query("DELETE FROM garment_season WHERE garment_id = :garmentId") suspend fun deleteSeasons(garmentId: String)
    @Query("SELECT * FROM garment_season WHERE garment_id = :garmentId") suspend fun seasons(garmentId: String): List<GarmentSeasonEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertSecondaryColors(rows: List<GarmentSecondaryColorEntity>)
    @Query("DELETE FROM garment_secondary_color WHERE garment_id = :garmentId") suspend fun deleteSecondaryColors(garmentId: String)
    @Query("SELECT * FROM garment_secondary_color WHERE garment_id = :garmentId ORDER BY position")
    suspend fun secondaryColors(garmentId: String): List<GarmentSecondaryColorEntity>
}

@Dao
interface AccessoryDao {
    @Insert suspend fun insert(row: AccessoryEntity)
    @Update suspend fun update(row: AccessoryEntity)

    @Query("SELECT * FROM accessory WHERE id = :id") suspend fun get(id: String): AccessoryEntity?
    @Query("SELECT * FROM accessory WHERE deleted_at IS NULL ORDER BY created_at DESC") fun observeActive(): Flow<List<AccessoryEntity>>
    @Query("SELECT * FROM accessory WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC") fun observeTrash(): Flow<List<AccessoryEntity>>
    @Query("SELECT COUNT(*) FROM accessory WHERE deleted_at IS NULL") fun observeCount(): Flow<Int>

    @Query("UPDATE accessory SET deleted_at = :at, updated_at = :at WHERE id = :id") suspend fun moveToTrash(id: String, at: Long)
    @Query("UPDATE accessory SET deleted_at = NULL, updated_at = :now WHERE id = :id") suspend fun restore(id: String, now: Long)
    @Query("SELECT id FROM accessory WHERE deleted_at IS NOT NULL AND deleted_at < :before") suspend fun expiredTrashIds(before: Long): List<String>
    @Query("DELETE FROM accessory WHERE id = :id") suspend fun delete(id: String)
}

@Dao
interface ItemMetaDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun upsertAttributes(rows: List<ItemAttributeEntity>)
    @Query("SELECT * FROM item_attribute WHERE item_type = :type AND item_id = :id")
    suspend fun attributes(type: String, id: String): List<ItemAttributeEntity>

    @Insert suspend fun insertPhotos(rows: List<ItemPhotoEntity>)
    @Query("SELECT * FROM item_photo WHERE item_type = :type AND item_id = :id ORDER BY sort_order, created_at")
    suspend fun photos(type: String, id: String): List<ItemPhotoEntity>

    @Query("SELECT * FROM item_photo WHERE item_type = :type AND kind = 'THUMBNAIL' AND item_id IN (:ids)")
    suspend fun thumbnails(type: String, ids: List<String>): List<ItemPhotoEntity>

    @Query("DELETE FROM item_photo WHERE item_type = :type AND item_id = :id")
    suspend fun deletePhotos(type: String, id: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun upsertColorAnalysis(row: ItemColorAnalysisEntity)
    @Query("SELECT * FROM item_color_analysis WHERE item_type = :type AND item_id = :id")
    suspend fun colorAnalysis(type: String, id: String): ItemColorAnalysisEntity?
    @Query("SELECT * FROM item_color_analysis WHERE item_type = :type")
    suspend fun colorAnalyses(type: String): List<ItemColorAnalysisEntity>
}

@Dao
interface ProfileDao {
    @Query("SELECT * FROM user_profile LIMIT 1") fun observeProfile(): Flow<UserProfileEntity?>
    @Query("SELECT * FROM user_profile LIMIT 1") suspend fun profile(): UserProfileEntity?
    @Upsert suspend fun upsert(profile: UserProfileEntity)

    @Query("SELECT * FROM profile_style WHERE profile_id = :profileId") suspend fun styles(profileId: String): List<ProfileStyleEntity>
    @Query("DELETE FROM profile_style WHERE profile_id = :profileId") suspend fun deleteStyles(profileId: String)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertStyles(rows: List<ProfileStyleEntity>)

    @Query("SELECT * FROM profile_color_pref WHERE profile_id = :profileId") suspend fun colorPrefs(profileId: String): List<ProfileColorPrefEntity>
    @Query("DELETE FROM profile_color_pref WHERE profile_id = :profileId") suspend fun deleteColorPrefs(profileId: String)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertColorPrefs(rows: List<ProfileColorPrefEntity>)
}

@Dao
interface OutfitDao {
    @Insert suspend fun insert(outfit: OutfitEntity)
    @Insert suspend fun insertItems(items: List<OutfitItemEntity>)

    @Query("SELECT * FROM outfit ORDER BY created_at DESC") fun observeAll(): Flow<List<OutfitEntity>>
    @Query("SELECT * FROM outfit WHERE id = :id") suspend fun get(id: String): OutfitEntity?
    @Query("SELECT * FROM outfit_item ORDER BY outfit_id, display_order") fun observeItems(): Flow<List<OutfitItemEntity>>
    @Query("SELECT * FROM outfit_item WHERE outfit_id = :id ORDER BY display_order") suspend fun items(id: String): List<OutfitItemEntity>

    @Query("UPDATE outfit SET is_favorite = :favorite WHERE id = :id") suspend fun setFavorite(id: String, favorite: Boolean)
    @Query("UPDATE outfit SET worn_at = :at WHERE id = :id") suspend fun setWorn(id: String, at: Long)
    @Query("DELETE FROM outfit WHERE id = :id") suspend fun delete(id: String)

    @Query("SELECT * FROM outfit WHERE worn_at IS NOT NULL") suspend fun wornOutfits(): List<OutfitEntity>
    @Query("UPDATE outfit SET worn_at = NULL") suspend fun clearWorn()

    /** Usos recientes para el criterio de variedad del motor (Reglas §9.2). */
    @Query("SELECT * FROM outfit WHERE worn_at IS NOT NULL AND worn_at >= :since") suspend fun wornSince(since: Long): List<OutfitEntity>
}

@Dao
interface FeedbackDao {
    @Insert suspend fun insert(f: StyleFeedbackEntity)
    @Query("DELETE FROM style_feedback WHERE outfit_id = :outfitId") suspend fun deleteForOutfit(outfitId: String)
    @Query("SELECT * FROM style_feedback") suspend fun all(): List<StyleFeedbackEntity>
    @Query("SELECT * FROM style_feedback") fun observeAll(): Flow<List<StyleFeedbackEntity>>
    @Query("DELETE FROM style_feedback") suspend fun deleteAll()
}

@Dao
interface ReviewDao {
    @Insert suspend fun insert(r: StylistReviewEntity)
    @Query("SELECT * FROM stylist_review ORDER BY created_at DESC") fun observeAll(): Flow<List<StylistReviewEntity>>
    @Query("DELETE FROM stylist_review WHERE id = :id") suspend fun delete(id: String)
    @Query("DELETE FROM stylist_review") suspend fun deleteAll()
}

/** C3.3 — perfil cromático personal derivado. */
@Dao
interface PersonalColorDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun upsert(row: PersonalColorProfileEntity)
    @Query("SELECT * FROM personal_color_profile WHERE id = :id") suspend fun get(id: String): PersonalColorProfileEntity?
    @Query("SELECT * FROM personal_color_profile WHERE id = :id") fun observe(id: String): Flow<PersonalColorProfileEntity?>
    @Query("DELETE FROM personal_color_profile") suspend fun deleteAll()
    @Query("SELECT COUNT(*) FROM personal_color_profile") suspend fun count(): Int
}
