package app.stylemate.core.data.db

/**
 * Restricciones que el DDL normativo expresa con CHECK y relaciones polimórficas que SQLite no valida
 * con claves foráneas (Modelo de datos §5.3). Room no genera CHECK, así que se aplican con triggers
 * `IF NOT EXISTS` en cada apertura de la base.
 */
internal object SchemaTriggers {
    private const val GARMENT_CATEGORIES = "'TOP','BOTTOM','FULL_BODY','OUTERWEAR','FOOTWEAR'"
    private const val ACCESSORY_CATEGORIES = "'WATCH','BELT','BAG','BACKPACK','GLASSES','JEWELRY','SCARF','CAP','HAT'"
    private const val AVAILABILITY = "'AVAILABLE','LAUNDRY','OUT_OF_SEASON','LENT','UNAVAILABLE'"

    private fun itemCheck(table: String, categories: String, event: String) = """
        CREATE TRIGGER IF NOT EXISTS trg_${table}_check_${event.lowercase()}
        BEFORE $event ON $table
        BEGIN
          SELECT RAISE(ABORT, '$table.invalid')
          WHERE NEW.category NOT IN ($categories)
             OR NEW.availability NOT IN ($AVAILABILITY)
             OR (NEW.formality IS NOT NULL AND NEW.formality NOT BETWEEN 1 AND 5)
             OR NEW.is_favorite NOT IN (0,1)
             OR NEW.times_worn < 0;
        END
    """.trimIndent()

    private fun orphanCheck(table: String) = """
        CREATE TRIGGER IF NOT EXISTS trg_${table}_orphan
        BEFORE INSERT ON $table
        BEGIN
          SELECT RAISE(ABORT, '$table.orphan')
          WHERE NEW.item_type NOT IN ('GARMENT','ACCESSORY')
             OR (NEW.item_type = 'GARMENT'   AND NOT EXISTS (SELECT 1 FROM garment   WHERE id = NEW.item_id))
             OR (NEW.item_type = 'ACCESSORY' AND NOT EXISTS (SELECT 1 FROM accessory WHERE id = NEW.item_id));
        END
    """.trimIndent()

    private fun cascade(owner: String, type: String) = """
        CREATE TRIGGER IF NOT EXISTS trg_${owner}_delete_children
        AFTER DELETE ON $owner
        BEGIN
          DELETE FROM item_attribute WHERE item_type = '$type' AND item_id = OLD.id;
          DELETE FROM item_photo     WHERE item_type = '$type' AND item_id = OLD.id;
        END
    """.trimIndent()

    private val attributeCheck = """
        CREATE TRIGGER IF NOT EXISTS trg_item_attribute_check
        BEFORE INSERT ON item_attribute
        BEGIN
          SELECT RAISE(ABORT, 'item_attribute.invalid')
          WHERE NEW.source NOT IN ('USER','AI','UNKNOWN')
             OR (NEW.source = 'USER' AND NEW.confirmed_at IS NULL)
             OR (NEW.source = 'AI'   AND NEW.confidence IS NULL)
             OR (NEW.confidence IS NOT NULL AND NEW.confidence NOT BETWEEN 0 AND 1);
        END
    """.trimIndent()

    private val photoCheck = """
        CREATE TRIGGER IF NOT EXISTS trg_item_photo_check
        BEFORE INSERT ON item_photo
        BEGIN
          SELECT RAISE(ABORT, 'item_photo.invalid')
          WHERE NEW.kind NOT IN ('ORIGINAL','CATALOG','THUMBNAIL');
        END
    """.trimIndent()

    /** El análisis cromático sigue el ciclo de vida del artículo: sin huérfanos y se borra con él. */
    private fun colorAnalysisCascade(owner: String, type: String) = """
        CREATE TRIGGER IF NOT EXISTS trg_${owner}_delete_color_analysis
        AFTER DELETE ON $owner
        BEGIN
          DELETE FROM item_color_analysis WHERE item_type = '$type' AND item_id = OLD.id;
        END
    """.trimIndent()

    val all: List<String> = listOf(
        itemCheck("garment", GARMENT_CATEGORIES, "INSERT"),
        itemCheck("garment", GARMENT_CATEGORIES, "UPDATE"),
        itemCheck("accessory", ACCESSORY_CATEGORIES, "INSERT"),
        itemCheck("accessory", ACCESSORY_CATEGORIES, "UPDATE"),
        orphanCheck("item_attribute"),
        orphanCheck("item_photo"),
        attributeCheck,
        photoCheck,
        cascade("garment", "GARMENT"),
        cascade("accessory", "ACCESSORY"),
        orphanCheck("item_color_analysis"),
        colorAnalysisCascade("garment", "GARMENT"),
        colorAnalysisCascade("accessory", "ACCESSORY"),
    )
}
