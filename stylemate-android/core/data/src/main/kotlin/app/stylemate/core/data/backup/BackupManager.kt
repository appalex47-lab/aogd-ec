package app.stylemate.core.data.backup

import android.content.Context
import android.net.Uri
import app.stylemate.core.data.db.AppDatabase
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

class BackupException(message: String, cause: Throwable? = null) : IOException(message, cause)

data class BackupSummary(val photos: Int, val bytes: Long)

/**
 * Respaldo `.stylemate`: un ZIP con `manifest.json`, `stylemate.db` y `photos/…` (Modelo de datos §10).
 *
 * Restaurar no reemplaza la base abierta: valida el ZIP, lo deja en `pending_restore/` y se aplica
 * al siguiente arranque, antes de abrir Room (`applyPendingRestore`).
 */
class BackupManager(private val context: Context, private val db: AppDatabase) {
    private val photosRoot = File(context.filesDir, "photos")

    /**
     * [includePersonalColor] (D1): el perfil cromático personal **derivado** se excluye por defecto del respaldo; solo se incluye si la persona
     * lo autoriza expresamente al exportar. Nunca hay fotografías, miniaturas ni datos de imagen del rostro (no existen en disco).
     */
    suspend fun export(target: Uri, includePersonalColor: Boolean = false): BackupSummary = withContext(Dispatchers.IO) {
        // Vuelca el WAL al archivo principal para copiar una base coherente.
        db.openHelper.writableDatabase.query("PRAGMA wal_checkpoint(TRUNCATE)").use { it.moveToFirst() }
        val liveDb = context.getDatabasePath(AppDatabase.FILE_NAME)
        var count = 0
        var bytes = 0L
        val scrubbed = if (includePersonalColor) null else scrubbedCopy(liveDb)
        val dbFile = scrubbed ?: liveDb
        try {
        val out = context.contentResolver.openOutputStream(target, "w") ?: throw BackupException("No se pudo abrir el destino.")
        ZipOutputStream(out.buffered()).use { zip ->
            val photoFiles = photosRoot.walkTopDown().filter { it.isFile && !it.name.endsWith(".part") }.toList()
            zip.putNextEntry(ZipEntry(MANIFEST))
            zip.write(
                JSONObject()
                    .put("format", FORMAT).put("dbVersion", DB_VERSION).put("createdAt", System.currentTimeMillis())
                    .put("photos", photoFiles.size).put("includesPersonalColor", includePersonalColor).toString().toByteArray()
            )
            zip.closeEntry()
            zip.putNextEntry(ZipEntry(DB_ENTRY)); dbFile.inputStream().use { it.copyTo(zip) }; zip.closeEntry()
            photoFiles.forEach { f ->
                zip.putNextEntry(ZipEntry("$PHOTOS/${f.relativeTo(photosRoot).invariantSeparatorsPath}"))
                f.inputStream().use { it.copyTo(zip) }; zip.closeEntry()
                count++; bytes += f.length()
            }
        }
        } finally { scrubbed?.let { wipe(it) } }
        BackupSummary(count, bytes)
    }

    /**
     * Copia temporal de la base SIN el perfil cromático: borra las filas y hace VACUUM (para que no queden restos en páginas libres) y la
     * deja en modo DELETE (un solo archivo). El original no se toca. La copia se elimina siempre al terminar ([wipe]).
     */
    private fun scrubbedCopy(live: File): File {
        val tmp = File(context.cacheDir, "export_scrub.db")
        wipe(tmp)
        try {
            live.copyTo(tmp, overwrite = true)
            android.database.sqlite.SQLiteDatabase.openDatabase(tmp.path, null, android.database.sqlite.SQLiteDatabase.OPEN_READWRITE).use { c ->
                c.rawQuery("PRAGMA journal_mode=DELETE", null).use { it.moveToFirst() }
                c.execSQL("DELETE FROM personal_color_profile")
                c.execSQL("VACUUM")
            }
        } catch (e: Exception) { wipe(tmp); throw BackupException("No se pudo preparar el respaldo.", e) }
        return tmp
    }

    /** Sobrescribe con ceros y borra el archivo temporal (y sus auxiliares). */
    private fun wipe(f: File) {
        listOf("", "-wal", "-shm", "-journal").forEach { sfx ->
            val x = File(f.path + sfx)
            if (x.exists()) { runCatching { java.io.RandomAccessFile(x, "rw").use { r -> val z = ByteArray(8192); var left = r.length(); r.seek(0); while (left > 0) { val n = minOf(left, z.size.toLong()).toInt(); r.write(z, 0, n); left -= n } } }; x.delete() }
        }
    }

    /** Valida y deja el respaldo listo para aplicarse al reiniciar. No toca los datos actuales. */
    suspend fun stageRestore(source: Uri): BackupSummary = withContext(Dispatchers.IO) {
        val pending = pendingDir(context).apply { deleteRecursively(); mkdirs() }
        var photos = 0
        var bytes = 0L
        var manifestOk = false
        var dbOk = false
        try {
            val input = context.contentResolver.openInputStream(source) ?: throw BackupException("No se pudo leer el archivo.")
            ZipInputStream(input.buffered()).use { zip ->
                generateSequence { zip.nextEntry }.forEach { entry ->
                    if (entry.isDirectory) return@forEach
                    val dest = File(pending, entry.name).canonicalFile
                    // Evita rutas que escapen de la carpeta (zip-slip).
                    if (!dest.path.startsWith(pending.canonicalPath + File.separator)) throw BackupException("El archivo está dañado.")
                    when {
                        entry.name == MANIFEST -> {
                            val json = JSONObject(zip.readBytes().toString(Charsets.UTF_8))
                            if (json.optString("format") != FORMAT) throw BackupException("No es un respaldo de StyleMate.")
                            if (json.optInt("dbVersion") > DB_VERSION) throw BackupException("El respaldo es de una versión más nueva de la app.")
                            manifestOk = true
                        }
                        entry.name == DB_ENTRY || entry.name.startsWith("$PHOTOS/") -> {
                            dest.parentFile?.mkdirs()
                            dest.outputStream().use { zip.copyTo(it) }
                            if (entry.name == DB_ENTRY) dbOk = true else { photos++; bytes += dest.length() }
                        }
                        else -> Unit
                    }
                }
            }
            if (!manifestOk || !dbOk) throw BackupException("El respaldo está incompleto.")
            android.database.sqlite.SQLiteDatabase.openDatabase(File(pending, DB_ENTRY).path, null, android.database.sqlite.SQLiteDatabase.OPEN_READONLY).use { check ->
                check.rawQuery("PRAGMA integrity_check", null).use { c ->
                    if (!c.moveToFirst() || c.getString(0) != "ok") throw BackupException("La base del respaldo está dañada.")
                }
            }
            File(pending, READY).writeText("1")
            BackupSummary(photos, bytes)
        } catch (e: Exception) {
            pending.deleteRecursively()
            if (e is BackupException) throw e
            throw BackupException("No se pudo leer el respaldo.", e)
        }
    }

    companion object {
        const val FORMAT = "stylemate-backup-1"
        const val DB_VERSION = 5
        private const val MANIFEST = "manifest.json"
        private const val DB_ENTRY = "stylemate.db"
        private const val PHOTOS = "photos"
        private const val READY = ".ready"

        private fun pendingDir(context: Context) = File(context.filesDir, "pending_restore")

        fun hasPendingRestore(context: Context) = File(pendingDir(context), READY).exists()

        /** Llamar ANTES de abrir Room. Conserva los datos previos en `previous_data/` por si algo falla. */
        fun applyPendingRestore(context: Context) {
            val pending = pendingDir(context)
            if (!File(pending, READY).exists()) return
            val dbFile = context.getDatabasePath(AppDatabase.FILE_NAME)
            val photos = File(context.filesDir, "photos")
            val previous = File(context.filesDir, "previous_data").apply { deleteRecursively(); mkdirs() }
            runCatching {
                File(previous, "db").mkdirs()
                listOf("", "-wal", "-shm").forEach { sfx ->
                    val f = File(dbFile.path + sfx)
                    if (f.exists()) f.renameTo(File(previous, "db/${f.name}"))
                }
                if (photos.exists()) photos.renameTo(File(previous, "photos"))
                File(pending, DB_ENTRY).copyTo(dbFile, overwrite = true)
                val restored = File(pending, PHOTOS)
                if (restored.exists()) restored.copyRecursively(photos, overwrite = true) else photos.mkdirs()
            }.onFailure {
                // Vuelve a lo anterior.
                File(previous, "db").listFiles()?.forEach { it.copyTo(File(dbFile.parentFile, it.name), overwrite = true) }
                File(previous, "photos").takeIf { it.exists() }?.let { photos.deleteRecursively(); it.copyRecursively(photos, true) }
            }
            pending.deleteRecursively()
        }
    }
}
