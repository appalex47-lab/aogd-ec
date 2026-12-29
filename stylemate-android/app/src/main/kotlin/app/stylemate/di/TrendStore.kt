package app.stylemate.di

import android.content.Context
import app.stylemate.core.model.engine.TrendCatalog
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import javax.inject.Inject
import javax.inject.Singleton

sealed interface TrendUpdate {
    data class Updated(val from: String, val to: String) : TrendUpdate
    data class UpToDate(val version: String) : TrendUpdate
    data class Failed(val reason: String) : TrendUpdate
}

/**
 * Catálogo de tendencias vigente: el bajado y validado si es más nuevo que el incluido en la app; si no, el incluido.
 * Solo se descarga cuando la persona pulsa "Buscar actualización": un GET simple, sin enviar nada suyo.
 */
@Singleton
class TrendStore @Inject constructor(@ApplicationContext private val context: Context) {
    private val bundled: TrendCatalog by lazy { TrendCatalog.fromResources() }
    private val file get() = File(context.filesDir, "trends/tendencias.json")
    @Volatile private var cached: TrendCatalog? = null

    val isDownloaded: Boolean get() = current() !== bundled
    val bundledVersion: String get() = bundled.version

    fun current(): TrendCatalog = cached ?: load().also { cached = it }

    private fun load(): TrendCatalog {
        val f = file
        if (!f.exists()) return bundled
        val downloaded = runCatching { TrendCatalog.parseRemote(f.readText(Charsets.UTF_8)) }.getOrNull() ?: return bundled
        return if (TrendCatalog.compareVersions(downloaded.version, bundled.version) > 0) downloaded else bundled
    }

    /** Vuelve al catálogo incluido en la app. */
    fun reset() { file.delete(); cached = bundled }

    suspend fun check(url: String): TrendUpdate = withContext(Dispatchers.IO) {
        val u = url.trim()
        if (!u.startsWith("https://")) return@withContext TrendUpdate.Failed("La dirección debe empezar con https://")
        val text = try { download(u) } catch (e: Exception) { return@withContext TrendUpdate.Failed("No se pudo descargar. Revisa la dirección y tu conexión.") }
        val incoming = try { TrendCatalog.parseRemote(text) } catch (e: TrendCatalog.Companion.Invalid) {
            return@withContext TrendUpdate.Failed("Se descargó, pero se rechazó por seguridad: ${e.message}")
        }
        val now = current()
        if (TrendCatalog.compareVersions(incoming.version, now.version) <= 0) return@withContext TrendUpdate.UpToDate(now.version)
        file.parentFile?.mkdirs()
        val tmp = File(file.parentFile, "tendencias.json.tmp")
        tmp.writeText(text, Charsets.UTF_8)
        if (!tmp.renameTo(file)) { file.writeText(text, Charsets.UTF_8); tmp.delete() }
        cached = incoming
        TrendUpdate.Updated(now.version, incoming.version)
    }

    private fun download(url: String): String {
        val conn = URL(url).openConnection() as HttpURLConnection
        try {
            conn.connectTimeout = 10_000; conn.readTimeout = 15_000; conn.instanceFollowRedirects = true
            conn.setRequestProperty("Accept", "application/json")
            if (conn.responseCode != 200) error("HTTP ${conn.responseCode}")
            val out = java.io.ByteArrayOutputStream()
            conn.inputStream.use { ins ->
                val buf = ByteArray(8192); var total = 0
                while (true) {
                    val n = ins.read(buf); if (n < 0) break
                    total += n; if (total > TrendCatalog.MAX_REMOTE_BYTES) error("demasiado grande")
                    out.write(buf, 0, n)
                }
            }
            return out.toString(Charsets.UTF_8.name())
        } finally { conn.disconnect() }
    }
}
