package app.stylemate.core.model.engine

import app.stylemate.core.model.NamedColors
import app.stylemate.core.model.SubcategoryCatalog
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

/**
 * Texto que sale del teléfono hacia la IA (opcional y con la clave de la persona). Regla de privacidad: solo descripciones
 * genéricas de las prendas (tipo, color, estampado, material) y la ocasión. Nunca fotos, nombres que la persona escribió,
 * notas, ubicación, perfil, ni identificadores.
 */
object AiPrompt {
    fun outfit(pieces: List<Piece>, catalog: SubcategoryCatalog, occasionLabel: String, weatherLine: String?): String = buildString {
        appendLine("Eres un asesor de imagen personal. Explica en español de México, en 3 o 4 frases claras y amables, por qué este outfit funciona y da un consejo para llevarlo.")
        appendLine("Reglas: usa solo las prendas de la lista, no inventes otras, no opines sobre el cuerpo de la persona y no uses viñetas.")
        appendLine()
        appendLine("Ocasión: $occasionLabel")
        weatherLine?.let { appendLine("Clima: $it") }
        appendLine("Prendas:")
        pieces.forEach { p ->
            val kind = catalog[p.subcategory]?.nameEs ?: "prenda"
            val parts = listOfNotNull(
                kind,
                p.rgb?.let { "color ${NamedColors.nearestName(it).lowercase()}" },
                p.pattern?.takeIf { it.name != "SOLID" }?.let { "estampado ${it.labelEs.lowercase()}" },
                p.material?.let { "material ${it.labelEs.lowercase()}" },
            )
            appendLine("- ${parts.joinToString(", ")}")
        }
    }
}

/** Formato de la API de chat v2 de Cohere (https://docs.cohere.com/reference/chat). */
object CohereProtocol {
    const val ENDPOINT = "https://api.cohere.com/v2/chat"
    const val DEFAULT_MODEL = "command-a-03-2025"
    private val json = Json { ignoreUnknownKeys = true }

    fun request(model: String, prompt: String): String = buildJsonObject {
        put("model", model)
        put("temperature", 0.3)
        put("max_tokens", 350)
        put("messages", buildJsonArray {
            add(buildJsonObject { put("role", "user"); put("content", prompt) })
        })
    }.toString()

    sealed interface Reply {
        data class Text(val text: String) : Reply
        data class Error(val userMessage: String) : Reply
    }

    fun parse(httpCode: Int, body: String): Reply {
        when (httpCode) {
            401, 403 -> return Reply.Error("La clave no fue aceptada. Revisa que esté bien copiada.")
            429 -> return Reply.Error("Llegaste al límite de la clave gratuita. Espera un minuto e inténtalo de nuevo.")
            404 -> return Reply.Error("Ese modelo no existe o ya no está disponible. Revisa el nombre del modelo.")
        }
        val root = runCatching { json.parseToJsonElement(body).jsonObject }.getOrNull()
            ?: return Reply.Error("La respuesta de la IA no se pudo leer.")
        if (httpCode !in 200..299) {
            val m = root["message"]?.jsonPrimitive?.contentOrNull?.take(160)
            return Reply.Error("La IA respondió con un error ($httpCode)." + if (m != null) " $m" else "")
        }
        val text = runCatching {
            (root["message"] as JsonObject)["content"]!!.jsonArray
                .mapNotNull { (it as? JsonObject)?.takeIf { o -> o["type"]?.jsonPrimitive?.contentOrNull == "text" }?.get("text")?.jsonPrimitive?.contentOrNull }
                .joinToString("\n").trim()
        }.getOrNull()
        return if (text.isNullOrBlank()) Reply.Error("La IA no devolvió texto.") else Reply.Text(text.take(1200))
    }
}
