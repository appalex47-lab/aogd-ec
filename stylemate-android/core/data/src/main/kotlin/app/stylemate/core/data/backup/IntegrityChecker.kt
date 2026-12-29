package app.stylemate.core.data.backup

import app.stylemate.core.data.db.AppDatabase
import app.stylemate.core.data.storage.PhotoStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class IntegrityReport(
    val databaseOk: Boolean,
    val photosReferenced: Int,
    /** Rutas que la base cita pero que ya no existen en disco. */
    val missingFiles: List<String>,
    /** Archivos en disco que ninguna fila cita (restos de una operación interrumpida). */
    val orphanFiles: List<String>,
) {
    val healthy: Boolean get() = databaseOk && missingFiles.isEmpty()
}

/** Revisa que base y fotos concuerden (Modelo de datos §9). Solo lee; no modifica nada salvo en `cleanOrphans`. */
class IntegrityChecker(private val db: AppDatabase, private val photos: PhotoStore) {

    suspend fun check(): IntegrityReport = withContext(Dispatchers.IO) {
        val sqlite = db.openHelper.readableDatabase
        val ok = sqlite.query("PRAGMA integrity_check").use { it.moveToFirst() && it.getString(0) == "ok" }
        val referenced = HashSet<String>()
        sqlite.query("SELECT relative_path FROM item_photo").use { while (it.moveToNext()) referenced += it.getString(0) }
        val onDisk = photos.allRelativePaths()
        IntegrityReport(
            databaseOk = ok,
            photosReferenced = referenced.size,
            missingFiles = (referenced - onDisk).sorted(),
            orphanFiles = (onDisk - referenced).filterNot { it.endsWith(".part") || it.endsWith(".tmp") }.sorted() +
                onDisk.filter { it.endsWith(".part") }.sorted(),
        )
    }

    /** Borra solo archivos huérfanos; jamás toca filas ni archivos citados. */
    suspend fun cleanOrphans(report: IntegrityReport): Int = withContext(Dispatchers.IO) {
        photos.delete(report.orphanFiles)
        report.orphanFiles.size
    }
}
