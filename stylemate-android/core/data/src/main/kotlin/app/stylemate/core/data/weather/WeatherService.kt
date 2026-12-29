package app.stylemate.core.data.weather

import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.CancellationSignal
import android.os.Looper
import androidx.core.content.ContextCompat
import app.stylemate.core.model.engine.Weather
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale
import kotlin.coroutines.resume
import kotlin.math.roundToInt

/** Clima automático falló por una causa que se le puede explicar al usuario. */
class WeatherException(message: String, cause: Throwable? = null) : Exception(message, cause)

data class WeatherReading(val weather: Weather, val fetchedAt: Long, val minC: Double?, val maxC: Double?)

/** Lee la respuesta de Open-Meteo (`current` + `daily`). Función pura para poder probarla sin red. */
object OpenMeteoParser {
    fun parse(json: String): Weather {
        val root = JSONObject(json)
        val cur = root.optJSONObject("current") ?: throw WeatherException("La respuesta del clima no trae datos actuales.")
        val temp = cur.optDouble("temperature_2m", Double.NaN).takeUnless { it.isNaN() }
        val feels = cur.optDouble("apparent_temperature", Double.NaN).takeUnless { it.isNaN() }
        if (temp == null && feels == null) throw WeatherException("La respuesta del clima no trae temperatura.")
        val wind = cur.optDouble("wind_speed_10m", 0.0).let { if (it.isNaN()) 0.0 else it }
        val daily = root.optJSONObject("daily")
        fun first(name: String): Double? = daily?.optJSONArray(name)?.let { a -> if (a.length() > 0 && !a.isNull(0)) a.optDouble(0).takeUnless { it.isNaN() } else null }
        val rain = ((first("precipitation_probability_max") ?: 0.0) / 100.0).coerceIn(0.0, 1.0)
        return Weather(feelsLikeC = feels, tempC = temp, minC = first("temperature_2m_min"), maxC = first("temperature_2m_max"), rainProbability = rain, windKmh = wind, hourly = parseHourly(root))
    }

    /** Pronóstico por hora; si falta o viene incompleto se devuelve lista vacía y la app usa el resumen del día. */
    private fun parseHourly(root: JSONObject): List<app.stylemate.core.model.engine.HourPoint> {
        val h = root.optJSONObject("hourly") ?: return emptyList()
        val times = h.optJSONArray("time") ?: return emptyList()
        val feels = h.optJSONArray("apparent_temperature"); val rain = h.optJSONArray("precipitation_probability"); val wind = h.optJSONArray("wind_speed_10m")
        if (feels == null) return emptyList()
        val out = ArrayList<app.stylemate.core.model.engine.HourPoint>()
        for (i in 0 until times.length()) {
            val t = times.optString(i)                      // "2026-12-12T18:00"
            val hour = t.substringAfter('T', "").take(2).toIntOrNull() ?: continue
            if (feels.isNull(i)) continue
            out += app.stylemate.core.model.engine.HourPoint(
                hour, feels.optDouble(i),
                ((rain?.takeIf { !it.isNull(i) }?.optDouble(i) ?: 0.0) / 100.0).coerceIn(0.0, 1.0),
                wind?.takeIf { !it.isNull(i) }?.optDouble(i) ?: 0.0,
            )
        }
        return out
    }
}

/**
 * Clima automático. Requiere consentimiento previo (lo pide la interfaz). Solo se envía la ubicación aproximada,
 * redondeada a 0.1° (~10 km), al servicio gratuito Open-Meteo; no se envía nada más ni se guarda la ubicación.
 */
class WeatherService(private val context: Context) {
    fun hasLocationPermission(): Boolean =
        ContextCompat.checkSelfPermission(context, android.Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    suspend fun current(now: Long = System.currentTimeMillis()): WeatherReading {
        if (!hasLocationPermission()) throw WeatherException("Falta el permiso de ubicación aproximada.")
        val loc = locate() ?: throw WeatherException("No pude obtener tu ubicación. Revisa que la ubicación del teléfono esté activa.")
        val lat = (loc.latitude * 10).roundToInt() / 10.0
        val lon = (loc.longitude * 10).roundToInt() / 10.0
        val body = withContext(Dispatchers.IO) { fetch(lat, lon) }
        val w = try { OpenMeteoParser.parse(body) } catch (e: WeatherException) { throw e } catch (e: Exception) { throw WeatherException("No entendí la respuesta del clima.", e) }
        return WeatherReading(w, now, w.minC, w.maxC)
    }

    private fun fetch(lat: Double, lon: Double): String {
        val url = "https://api.open-meteo.com/v1/forecast?latitude=${"%.1f".format(Locale.US, lat)}&longitude=${"%.1f".format(Locale.US, lon)}" +
            "&current=temperature_2m,apparent_temperature,wind_speed_10m" +
            "&hourly=apparent_temperature,precipitation_probability,wind_speed_10m" +
            "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1"
        val conn = URL(url).openConnection() as HttpURLConnection
        try {
            conn.connectTimeout = 10_000; conn.readTimeout = 10_000
            conn.setRequestProperty("User-Agent", "StyleMate-Android")
            if (conn.responseCode != 200) throw WeatherException("El servicio del clima respondió con error (${conn.responseCode}).")
            return conn.inputStream.bufferedReader().use { it.readText() }
        } catch (e: WeatherException) {
            throw e
        } catch (e: Exception) {
            throw WeatherException("No pude conectarme al servicio del clima. Revisa tu conexión.", e)
        } finally {
            conn.disconnect()
        }
    }

    @SuppressLint("MissingPermission")
    private suspend fun locate(): Location? {
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        val providers = listOf(LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER, LocationManager.GPS_PROVIDER)
            .filter { runCatching { lm.isProviderEnabled(it) || it == LocationManager.PASSIVE_PROVIDER }.getOrDefault(false) }
        providers.firstNotNullOfOrNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
            ?.takeIf { System.currentTimeMillis() - it.time < 6 * 3_600_000L }?.let { return it }
        val provider = providers.firstOrNull { it != LocationManager.PASSIVE_PROVIDER } ?: return null
        return withTimeoutOrNull(12_000) {
            suspendCancellableCoroutine { cont ->
                if (Build.VERSION.SDK_INT >= 30) {
                    val signal = CancellationSignal()
                    cont.invokeOnCancellation { signal.cancel() }
                    lm.getCurrentLocation(provider, signal, ContextCompat.getMainExecutor(context)) { if (cont.isActive) cont.resume(it) }
                } else {
                    val listener = object : LocationListener {
                        override fun onLocationChanged(l: Location) { if (cont.isActive) cont.resume(l) }
                        @Deprecated("API antigua") override fun onStatusChanged(p: String?, s: Int, e: android.os.Bundle?) {}
                        override fun onProviderEnabled(p: String) {}
                        override fun onProviderDisabled(p: String) {}
                    }
                    cont.invokeOnCancellation { lm.removeUpdates(listener) }
                    @Suppress("DEPRECATION") lm.requestSingleUpdate(provider, listener, Looper.getMainLooper())
                }
            }
        }
    }
}
