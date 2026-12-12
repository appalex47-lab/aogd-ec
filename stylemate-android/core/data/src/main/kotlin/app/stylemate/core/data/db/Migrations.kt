package app.stylemate.core.data.db

import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

internal object Migrations {
    /** v1 → v2 (Fase 2): outfits guardados. Las sentencias son las que Room exporta en `schemas/…/2.json`. */
    val MIGRATION_1_2 = object : Migration(1, 2) {
        override fun migrate(db: SupportSQLiteDatabase) {
            db.execSQL("CREATE TABLE IF NOT EXISTS `outfit` (`id` TEXT NOT NULL, `occasion` TEXT NOT NULL, `mood` TEXT, `desired_image` TEXT, `weather_temp` REAL, `rain_prob` REAL, `total` REAL NOT NULL, `quality` TEXT NOT NULL, `scheme` TEXT NOT NULL, `explanation` TEXT, `engine_version` TEXT NOT NULL, `is_favorite` INTEGER NOT NULL DEFAULT 0, `worn_at` INTEGER, `created_at` INTEGER NOT NULL, PRIMARY KEY(`id`))")
            db.execSQL("CREATE INDEX IF NOT EXISTS `index_outfit_created_at` ON `outfit` (`created_at`)")
            db.execSQL("CREATE INDEX IF NOT EXISTS `index_outfit_worn_at` ON `outfit` (`worn_at`)")
            db.execSQL("CREATE TABLE IF NOT EXISTS `outfit_item` (`outfit_id` TEXT NOT NULL, `display_order` INTEGER NOT NULL, `role` TEXT NOT NULL, `item_type` TEXT NOT NULL, `item_id` TEXT NOT NULL, `snapshot_label` TEXT NOT NULL, PRIMARY KEY(`outfit_id`, `display_order`), FOREIGN KEY(`outfit_id`) REFERENCES `outfit`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )")
            db.execSQL("CREATE INDEX IF NOT EXISTS `index_outfit_item_item_id` ON `outfit_item` (`item_id`)")
        }
    }
}
