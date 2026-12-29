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

    /** v2 → v3 (Fase 3): calificaciones de outfits y revisiones de estilistas. Sentencias de `schemas/…/3.json`. */
    val MIGRATION_2_3 = object : Migration(2, 3) {
        override fun migrate(db: SupportSQLiteDatabase) {
            db.execSQL("CREATE TABLE IF NOT EXISTS `style_feedback` (`id` TEXT NOT NULL, `outfit_id` TEXT NOT NULL, `feedback_type` TEXT NOT NULL, `reason_code` TEXT, `created_at` INTEGER NOT NULL, PRIMARY KEY(`id`), FOREIGN KEY(`outfit_id`) REFERENCES `outfit`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE )")
            db.execSQL("CREATE INDEX IF NOT EXISTS `index_style_feedback_outfit_id` ON `style_feedback` (`outfit_id`)")
            db.execSQL("CREATE TABLE IF NOT EXISTS `stylist_review` (`id` TEXT NOT NULL, `reviewer` TEXT NOT NULL, `rating` INTEGER NOT NULL, `engine_total` REAL NOT NULL, `quality` TEXT NOT NULL, `occasion` TEXT NOT NULL, `scheme` TEXT NOT NULL, `pieces` TEXT NOT NULL, `criteria` TEXT NOT NULL, `issues` TEXT NOT NULL, `comment` TEXT NOT NULL, `rules_version` TEXT NOT NULL, `created_at` INTEGER NOT NULL, PRIMARY KEY(`id`))")
            db.execSQL("CREATE INDEX IF NOT EXISTS `index_stylist_review_created_at` ON `stylist_review` (`created_at`)")
        }
    }

    /**
     * v3 → v4 (Color Intelligence C1): resultado medido de la detección cromática. Solo CREA una tabla nueva y
     * vacía: no toca ninguna fila existente, de modo que prendas y accesorios sin análisis siguen legibles.
     * Sentencias de `schemas/…/4.json`.
     */
    val MIGRATION_3_4 = object : Migration(3, 4) {
        override fun migrate(db: SupportSQLiteDatabase) {
            db.execSQL("CREATE TABLE IF NOT EXISTS `item_color_analysis` (`item_type` TEXT NOT NULL, `item_id` TEXT NOT NULL, `primary_rgb` INTEGER NOT NULL, `primary_share` REAL NOT NULL, `secondary` TEXT NOT NULL, `confidence` REAL NOT NULL, `quality` REAL NOT NULL, `multicolor` INTEGER NOT NULL, `analyzer_version` INTEGER NOT NULL, `analyzed_at` INTEGER NOT NULL, PRIMARY KEY(`item_type`, `item_id`))")
        }
    }

    /**
     * v4 → v5 (C3.3, análisis de color personal): solo CREA una tabla nueva y vacía; no toca ninguna fila existente.
     * Sentencia de `schemas/…/5.json`.
     */
    val MIGRATION_4_5 = object : Migration(4, 5) {
        override fun migrate(db: SupportSQLiteDatabase) {
            db.execSQL("CREATE TABLE IF NOT EXISTS `personal_color_profile` (`id` TEXT NOT NULL, `subtone` TEXT NOT NULL, `depth` TEXT NOT NULL, `intensity` TEXT NOT NULL, `contrast` TEXT NOT NULL, `season` TEXT NOT NULL, `sub_season` TEXT NOT NULL, `declared` TEXT NOT NULL, `confidence` REAL NOT NULL, `algorithm_version` TEXT NOT NULL, `provisional` INTEGER NOT NULL, `analyzed_at` INTEGER NOT NULL, `palette_scope` TEXT, `eff_warmth` REAL, `eff_warmth_conf` REAL NOT NULL, `eff_depth` REAL, `eff_depth_conf` REAL NOT NULL, `eff_intensity` REAL, `eff_intensity_conf` REAL NOT NULL, `eff_contrast` REAL, `eff_contrast_conf` REAL NOT NULL, PRIMARY KEY(`id`))")
        }
    }
}
