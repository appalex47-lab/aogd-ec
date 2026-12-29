package app.stylemate.di

import android.content.Context
import app.stylemate.core.data.backup.BackupManager
import app.stylemate.core.data.backup.IntegrityChecker
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.repo.ProfileRepository
import app.stylemate.core.data.repo.WardrobeRepository
import app.stylemate.core.data.storage.PhotoStore
import app.stylemate.core.model.SubcategoryCatalog
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object DataModule {
    @Provides @Singleton
    fun database(@ApplicationContext context: Context): AppDatabase {
        BackupManager.applyPendingRestore(context)
        return AppDatabase.build(context)
    }

    @Provides @Singleton
    fun photoStore(@ApplicationContext context: Context): PhotoStore = PhotoStore(context)

    @Provides @Singleton
    fun catalog(): SubcategoryCatalog = SubcategoryCatalog.fromResources()

    @Provides @Singleton
    fun wardrobe(db: AppDatabase, photos: PhotoStore, catalog: SubcategoryCatalog) =
        WardrobeRepository(db, photos, catalog)

    @Provides @Singleton
    fun accessories(db: AppDatabase, photos: PhotoStore) = app.stylemate.core.data.repo.AccessoryRepository(db, photos)

    @Provides @Singleton
    fun colorAnalysis(db: AppDatabase) = app.stylemate.core.data.repo.ColorAnalysisRepository(db)

    @Provides @Singleton
    fun outfits(db: AppDatabase, photos: PhotoStore) = app.stylemate.core.data.repo.OutfitRepository(db, photos)

    @Provides @Singleton
    fun personalColor(db: AppDatabase) = app.stylemate.core.data.repo.PersonalColorRepository(db)

    @Provides @Singleton
    fun backups(@ApplicationContext context: Context, db: AppDatabase) = BackupManager(context, db)

    @Provides @Singleton
    fun integrity(db: AppDatabase, photos: PhotoStore) = IntegrityChecker(db, photos)

    @Provides @Singleton
    fun photoProcessor(photos: PhotoStore, @ApplicationContext context: Context) = app.stylemate.core.data.photo.PhotoProcessor(
        photos,
        // Orden de preferencia; el procesador cae al siguiente si uno no está disponible o su resultado es dudoso.
        listOf(app.stylemate.photo.MlKitSegmentationProvider(context), app.stylemate.core.data.photo.ClassicSegmentationProvider()),
    )

    @Provides @Singleton
    fun feedback(db: AppDatabase) = app.stylemate.core.data.repo.FeedbackRepository(db)

    @Provides @Singleton
    fun reviews(db: AppDatabase) = app.stylemate.core.data.repo.ReviewRepository(db)

    @Provides @Singleton
    fun weather(@ApplicationContext context: Context) = app.stylemate.core.data.weather.WeatherService(context)

    @Provides @Singleton
    fun profiles(db: AppDatabase) = ProfileRepository(db)
}
