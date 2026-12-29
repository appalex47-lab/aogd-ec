package app.stylemate.ai

import app.stylemate.core.model.engine.AiOutfitInput
import app.stylemate.core.model.engine.AiPrompt
import app.stylemate.core.model.engine.CohereProtocol
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Pide la explicación de un outfit. Si la persona guardó su propia clave, llama directo a Cohere; si no, usa el servidor
 * de StyleMate (Cloudflare), que guarda la clave y arma el texto. Solo se invoca cuando ella pulsa el botón. No registra claves.
 */
@Singleton
class CohereClient @Inject constructor(private val keys: AiKeyStore) {
    suspend fun ask(model: String, input: AiOutfitInput): CohereProtocol.Reply = withContext(Dispatchers.IO) {
        val own = keys.get()
        try {
            if (own != null) {
                val (code, body) = post(CohereProtocol.ENDPOINT, CohereProtocol.request(model.ifBlank { CohereProtocol.DEFAULT_MODEL }, AiPrompt.render(input)), own)
                CohereProtocol.parse(code, body)
            } else {
                val (code, body) = post(PROXY_URL, input.toJson(), null)
                CohereProtocol.parseProxy(code, body)
            }
        } catch (e: java.io.IOException) {
            CohereProtocol.Reply.Error("No se pudo conectar con la IA. Revisa tu conexión.")
        }
    }

    private fun post(url: String, json: String, bearer: String?): Pair<Int, String> {
        val conn = URL(url).openConnection() as HttpURLConnection
        try {
            conn.requestMethod = "POST"; conn.connectTimeout = 10_000; conn.readTimeout = 30_000; conn.doOutput = true
            bearer?.let { conn.setRequestProperty("Authorization", "Bearer $it") }
            conn.setRequestProperty("Content-Type", "application/json"); conn.setRequestProperty("Accept", "application/json")
            conn.outputStream.use { it.write(json.toByteArray(Charsets.UTF_8)) }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            return code to stream?.use { s -> s.readBytes().take(100_000).toByteArray().toString(Charsets.UTF_8) }.orEmpty()
        } finally { conn.disconnect() }
    }

    companion object { const val PROXY_URL = "https://stylemate-ai.appalex47.workers.dev/explain" }
}
