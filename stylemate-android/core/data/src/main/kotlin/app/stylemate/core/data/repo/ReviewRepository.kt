package app.stylemate.core.data.repo

import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.db.StylistReviewEntity
import app.stylemate.core.model.engine.Calibration
import app.stylemate.core.model.engine.ReviewIssue
import app.stylemate.core.model.engine.ReviewRecord
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

/** Revisiones del panel de estilistas. Viven en el teléfono y se exportan a CSV a petición. */
class ReviewRepository(private val db: AppDatabase) {
    private val dao get() = db.reviewDao()

    suspend fun save(r: ReviewRecord) = dao.insert(
        StylistReviewEntity(
            r.id, r.reviewer, r.rating, r.engineTotal, r.quality, r.occasion, r.scheme, r.pieces,
            Calibration.encodeCriteria(r.criteria), r.issues.joinToString(",") { it.name }, r.comment, r.rulesVersion, r.createdAt,
        )
    )

    fun observeAll(): Flow<List<ReviewRecord>> = dao.observeAll().map { rows ->
        rows.map { e ->
            ReviewRecord(
                e.id, e.reviewer, e.rating, e.engineTotal, e.quality, e.occasion, e.scheme, e.pieces,
                Calibration.decodeCriteria(e.criteria),
                e.issues.split(',').mapNotNull { it.takeIf(String::isNotBlank)?.toEnumOrNull<ReviewIssue>() }.toSet(),
                e.comment, e.rulesVersion, e.createdAt,
            )
        }
    }

    suspend fun delete(id: String) = dao.delete(id)
    suspend fun deleteAll() = dao.deleteAll()
}
