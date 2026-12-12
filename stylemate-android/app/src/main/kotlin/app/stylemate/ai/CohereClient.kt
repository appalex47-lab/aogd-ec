package app.stylemate.ai

import app.stylemate.core.model.engine.CohereProtocol
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import javax.inject.Inject
import javax.inject.Singleton

/** Llamada directa a Cohere con la clave de la persona. Solo se invoca cuando ella pulsa un botón. Nunca registra la clave. */
@Singleton
class CohereClient @Inject constructor(private val keys: AiKeyStore) {
    suspend fun ask(model: String, prompt: String): CohereProtocol.Reply = withContext(Dispatchers.IO) {
        val key = keys.get() ?: return@withContext CohereProtocol.Reply.Error("Primero guarda tu clave en Perfil › IA opcional.")
        try {
            val conn = URL(CohereProtocol.ENDPOINT).openConnection() as HttpURLConnection
            try {
                conn.requestMethod = "POST"; conn.connectTimeout = 10_000; conn.readTimeout = 30_000; conn.doOutput = true
                conn.setRequestProperty("Authorization", "Bearer $key")
                conn.setRequestProperty("Content-Type", "application/json"); conn.setRequestProperty("Accept", "application/json")
                conn.outputStream.use { it.write(CohereProtocol.request(model.ifBlank { CohereProtocol.DEFAULT_MODEL }, prompt).toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val body = stream?.use { s -> s.readBytes().take(100_000).toByteArray().toString(Charsets.UTF_8) }.orEmpty()
                CohereProtocol.parse(code, body)
            } finally { conn.disconnect() }
        } catch (e: java.io.IOException) {
            CohereProtocol.Reply.Error("No se pudo conectar con la IA. Revisa tu conexión.")
        }
    }
}
