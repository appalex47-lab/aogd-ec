package app.stylemate.core.data.repo

import androidx.room.withTransaction
import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.StyleFeedbackEntity
import app.stylemate.core.model.engine.FeedbackEntry
import app.stylemate.core.model.engine.FeedbackReason
import app.stylemate.core.model.engine.FeedbackType
import app.stylemate.core.model.engine.Piece
import app.stylemate.core.model.engine.PreferenceSignals
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.util.UUID
import java.util.concurrent.TimeUnit

/** Calificaciones de outfits y señal aprendida. Todo local; nada sale del teléfono. */
class FeedbackRepository(private val db: AppDatabase) {
    private val dao get() = db.feedbackDao()

    /** Reemplaza la calificación previa del outfit (se conserva solo la última). */
    suspend fun rate(outfitId: String, type: FeedbackType, reason: FeedbackReason?, now: Long) {
        require(type != FeedbackType.WORN) { "Usar un outfit se registra con 'Lo usé hoy'" }
        db.withTransaction {
            dao.deleteForOutfit(outfitId)
            dao.insert(StyleFeedbackEntity(UUID.randomUUID().toString(), outfitId, type.name, reason?.takeIf { type.value < 0 }?.name, now))
        }
    }

    suspend fun clear(outfitId: String) = dao.deleteForOutfit(outfitId)

    fun observeByOutfit(): Flow<Map<String, FeedbackType>> = dao.observeAll().map { rows ->
        rows.mapNotNull { r -> r.feedbackType.toEnumOrNull<FeedbackType>()?.let { r.outfitId to it } }.toMap()
    }

    suspend fun count(): Int = dao.all().size

    /**
     * Construye la señal con las calificaciones y los usos. Solo cuentan las piezas que siguen disponibles
     * (`pieces`); una prenda borrada deja de influir.
     */
    suspend fun signals(now: Long, pieces: Map<String, Piece>): PreferenceSignals {
        val day = TimeUnit.DAYS.toMillis(1).toDouble()
        val outfits = db.outfitDao()
        val entries = mutableListOf<FeedbackEntry>()
        dao.all().forEach { f ->
            val type = f.feedbackType.toEnumOrNull<FeedbackType>() ?: return@forEach
            val ps = outfits.items(f.outfitId).mapNotNull { pieces[it.itemId] }
            if (ps.isNotEmpty()) entries += FeedbackEntry((now - f.createdAt) / day, type, f.reasonCode?.toEnumOrNull<FeedbackReason>(), ps)
        }
        outfits.wornOutfits().forEach { o ->
            val ps = outfits.items(o.id).mapNotNull { pieces[it.itemId] }
            if (ps.isNotEmpty()) entries += FeedbackEntry((now - (o.wornAt ?: now)) / day, FeedbackType.WORN, null, ps)
        }
        return PreferenceSignals.build(entries)
    }

    /** "Borrar historial y feedback" (Modelo de datos §8): calificaciones y usos; prendas y outfits no se tocan. */
    suspend fun clearLearning() = db.withTransaction {
        dao.deleteAll()
        db.outfitDao().clearWorn()
    }
}
