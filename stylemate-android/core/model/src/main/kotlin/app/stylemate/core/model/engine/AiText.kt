package app.stylemate.core.model.engine

import app.stylemate.core.model.Fit
import app.stylemate.core.model.Material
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
/** Datos que salen del teléfono para pedir una explicación. Es lo único que se envía; el servidor arma el prompt con ellos. */
data class AiOutfitInput(val occasion: String, val weather: String?, val pieces: List<String>) {
    fun toJson(): String = buildJsonObject {
        put("occasion", occasion)
        weather?.let { put("weather", it) }
        put("pieces", buildJsonArray { pieces.forEach { add(JsonPrimitive(it)) } })
    }.toString()
}

object AiPrompt {
    fun input(pieces: List<Piece>, catalog: SubcategoryCatalog, occasionLabel: String, weatherLine: String?) = AiOutfitInput(
        occasionLabel, weatherLine,
        pieces.map { p ->
            val kind = catalog[p.subcategory]?.nameEs ?: "prenda"
            listOfNotNull(
                kind,
                p.rgb?.let { "color ${NamedColors.nearestName(it).lowercase()}" },
                p.pattern?.takeIf { it.name != "SOLID" }?.let { "estampado ${it.labelEs.lowercase()}" },
                p.material?.let { "material ${it.labelEs.lowercase()}" },
            ).joinToString(", ")
        },
    )

    /** Misma plantilla que usa el Worker (server/ai-worker/worker.js); si cambia una, cambia la otra. */
    fun render(i: AiOutfitInput): String = buildString {
        appendLine("Eres un asesor de imagen personal. Explica en español de México, en 3 o 4 frases claras y amables, por qué este outfit funciona y da un consejo para llevarlo.")
        appendLine("Reglas: usa solo las prendas de la lista, no inventes otras, no opines sobre el cuerpo de la persona y no uses viñetas.")
        appendLine()
        appendLine("Ocasión: ${i.occasion}")
        i.weather?.let { appendLine("Clima: $it") }
        appendLine("Prendas:")
        i.pieces.forEach { appendLine("- $it") }
    }

    fun outfit(pieces: List<Piece>, catalog: SubcategoryCatalog, occasionLabel: String, weatherLine: String?): String =
        render(input(pieces, catalog, occasionLabel, weatherLine))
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

    /** Respuesta del Worker de StyleMate: {"text": "..."} o {"error": "..."}. */
    fun parseProxy(httpCode: Int, body: String): Reply {
        val root = runCatching { json.parseToJsonElement(body).jsonObject }.getOrNull()
        val err = root?.get("error")?.jsonPrimitive?.contentOrNull
        val text = root?.get("text")?.jsonPrimitive?.contentOrNull
        return when {
            httpCode in 200..299 && !text.isNullOrBlank() -> Reply.Text(text.take(1200))
            err != null -> Reply.Error(err.take(200))
            httpCode == 429 -> Reply.Error("Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.")
            else -> Reply.Error("El servicio de IA no respondió bien ($httpCode).")
        }
    }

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

/** Datos de una prenda reconocidos por la IA a partir de su foto. Todo es una sugerencia: la persona decide. */
data class AiGarmentResult(val subcategory: String?, val material: Material?, val fit: Fit?, val confidence: Float) {
    val isEmpty: Boolean get() = subcategory == null && material == null && fit == null
}

/** Solicitud de reconocimiento: una imagen reducida (JPEG en base64) y las opciones válidas, que define la app. */
object AiVision {
    const val MAX_IMAGE_CHARS = 400_000

    fun request(imageBase64: String, category: String, subcategories: List<String>): String = buildJsonObject {
        put("image", imageBase64)
        put("category", category)
        put("subcategories", buildJsonArray { subcategories.forEach { add(JsonPrimitive(it)) } })
    }.toString()

    sealed interface Reply {
        data class Result(val value: AiGarmentResult) : Reply
        data class Error(val userMessage: String) : Reply
    }

    private val json = Json { ignoreUnknownKeys = true }

    /** Respuesta del Worker: {"subcategory","material","fit","confidence"} o {"error"}. Se revalida todo contra lo que la app permite. */
    fun parse(httpCode: Int, body: String, allowedSubcategories: Collection<String>): Reply {
        val root = runCatching { json.parseToJsonElement(body).jsonObject }.getOrNull()
        root?.get("error")?.jsonPrimitive?.contentOrNull?.let { return Reply.Error(it.take(200)) }
        if (httpCode == 429) return Reply.Error("Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.")
        if (httpCode !in 200..299 || root == null) return Reply.Error("El servicio de IA no respondió bien ($httpCode).")
        fun str(k: String) = (root[k] as? JsonPrimitive)?.takeIf { it.isString }?.contentOrNull
        val sub = str("subcategory")?.takeIf { it in allowedSubcategories }
        val mat = str("material")?.let { runCatching { Material.valueOf(it) }.getOrNull() }?.takeIf { it != Material.OTHER }
        val fit = str("fit")?.let { runCatching { Fit.valueOf(it) }.getOrNull() }
        val conf = ((root["confidence"] as? JsonPrimitive)?.contentOrNull?.toFloatOrNull() ?: 0f).coerceIn(0f, 1f)
        val r = AiGarmentResult(sub, mat, fit, conf)
        return if (r.isEmpty) Reply.Error("La IA no está segura de qué prenda es. Elige los datos tú.") else Reply.Result(r)
    }
}
