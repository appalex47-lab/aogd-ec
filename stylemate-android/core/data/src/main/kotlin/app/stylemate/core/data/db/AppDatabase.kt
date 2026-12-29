package app.stylemate.core.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        UserProfileEntity::class, ProfileStyleEntity::class, ProfileColorPrefEntity::class,
        GarmentEntity::class, AccessoryEntity::class, GarmentSeasonEntity::class, GarmentSecondaryColorEntity::class,
        ItemAttributeEntity::class, ItemPhotoEntity::class, SchemaMetaEntity::class,
        OutfitEntity::class, OutfitItemEntity::class, StyleFeedbackEntity::class, StylistReviewEntity::class, ItemColorAnalysisEntity::class,
        PersonalColorProfileEntity::class,
    ],
    version = 5,
    exportSchema = true,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun garmentDao(): GarmentDao
    abstract fun accessoryDao(): AccessoryDao
    abstract fun itemMetaDao(): ItemMetaDao
    abstract fun profileDao(): ProfileDao
    abstract fun outfitDao(): OutfitDao
    abstract fun feedbackDao(): FeedbackDao
    abstract fun reviewDao(): ReviewDao
    abstract fun personalColorDao(): PersonalColorDao

    companion object {
        const val FILE_NAME = "stylemate.db"

        private val callback = object : RoomDatabase.Callback() {
            override fun onOpen(db: SupportSQLiteDatabase) {
                db.execSQL("PRAGMA foreign_keys = ON")
                SchemaTriggers.all.forEach(db::execSQL)
            }
        }

        fun build(context: Context): AppDatabase =
            Room.databaseBuilder(context, AppDatabase::class.java, FILE_NAME)
                .addCallback(callback)
                // Nunca migraciones destructivas (Modelo de datos §12.1): un cambio de esquema exige Migration explícita.
                .addMigrations(Migrations.MIGRATION_1_2, Migrations.MIGRATION_2_3, Migrations.MIGRATION_3_4, Migrations.MIGRATION_4_5)
                .build()

        /** Base en memoria con los mismos triggers, para pruebas instrumentadas. */
        fun buildInMemory(context: Context): AppDatabase =
            Room.inMemoryDatabaseBuilder(context, AppDatabase::class.java).addCallback(callback).build()
    }
}
