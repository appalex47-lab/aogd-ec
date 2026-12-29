package app.stylemate.core.data.repo

import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.ItemColorAnalysisEntity
import app.stylemate.core.model.color.ColorDetection
import app.stylemate.core.model.color.ColorDetectionCodec
import app.stylemate.core.model.color.ColorShare

/**
 * Persistencia local del resultado medido de la detección cromática (C1) para prendas y accesorios existentes.
 * No es un inventario aparte: cada fila cuelga de una prenda o accesorio por (tipo, id) y se borra con él.
 * Guardar un análisis NO modifica atributos: lo que la persona corrigió sigue mandando (I-03).
 */
class ColorAnalysisRepository(private val db: AppDatabase) {
    private val meta get() = db.itemMetaDao()

    data class Stored(val detection: ColorDetection, val analyzedAt: Long)

    suspend fun saveGarment(id: String, d: ColorDetection, now: Long) = save(GARMENT, id, d, now)
    suspend fun saveAccessory(id: String, d: ColorDetection, now: Long) = save(ACCESSORY, id, d, now)

    suspend fun garment(id: String): Stored? = meta.colorAnalysis(GARMENT, id)?.toStored()
    suspend fun accessory(id: String): Stored? = meta.colorAnalysis(ACCESSORY, id)?.toStored()

    /** Ids de prendas que ya tienen una medición hecha con la versión vigente del analizador. */
    suspend fun garmentIdsAnalyzedWith(version: Int): Set<String> =
        meta.colorAnalyses(GARMENT).filter { it.analyzerVersion >= version }.map { it.itemId }.toSet()

    private suspend fun save(type: String, id: String, d: ColorDetection, now: Long) {
        meta.upsertColorAnalysis(
            ItemColorAnalysisEntity(
                itemType = type, itemId = id, primaryRgb = d.primary.rgb and 0xFFFFFF, primaryShare = d.primary.share,
                secondary = ColorDetectionCodec.encode(d.secondary), confidence = d.confidence.toDouble(),
                quality = d.quality.toDouble(), multicolor = d.multicolor, analyzerVersion = d.analyzerVersion, analyzedAt = now,
            )
        )
    }

    private fun ItemColorAnalysisEntity.toStored() = Stored(
        ColorDetection(
            primary = ColorShare(primaryRgb, primaryShare), secondary = ColorDetectionCodec.decode(secondary),
            confidence = confidence.toFloat(), quality = quality.toFloat(), multicolor = multicolor, analyzerVersion = analyzerVersion,
        ),
        analyzedAt,
    )

    private companion object { const val ACCESSORY = "ACCESSORY" }
}
