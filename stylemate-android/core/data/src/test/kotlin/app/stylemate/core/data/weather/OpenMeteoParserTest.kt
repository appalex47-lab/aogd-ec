package app.stylemate.core.data.weather

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class OpenMeteoParserTest {
    // Forma documentada de la respuesta de Open-Meteo /v1/forecast.
    private val sample = """
        {"latitude":19.4,"longitude":-99.1,"timezone":"America/Mexico_City",
         "current_units":{"temperature_2m":"°C"},
         "current":{"time":"2026-12-12T10:00","interval":900,"temperature_2m":18.4,"apparent_temperature":17.1,"wind_speed_10m":12.6},
         "daily_units":{"precipitation_probability_max":"%"},
         "daily":{"time":["2026-12-12"],"temperature_2m_max":[24.2],"temperature_2m_min":[9.8],"precipitation_probability_max":[35]}}
    """.trimIndent()

    @Test fun leeTemperaturaSensacionLluviaYViento() {
        val w = OpenMeteoParser.parse(sample)
        assertEquals(17.1, w.feelsLikeC!!, 1e-9); assertEquals(18.4, w.tempC!!, 1e-9); assertEquals(17.1, w.referenceC!!, 1e-9)
        assertEquals(9.8, w.minC!!, 1e-9); assertEquals(24.2, w.maxC!!, 1e-9)
        assertEquals(0.35, w.rainProbability, 1e-9); assertEquals(12.6, w.windKmh, 1e-9)
    }

    @Test fun sinDiarioUsaLluviaCero() {
        val w = OpenMeteoParser.parse("""{"current":{"temperature_2m":30.0}}""")
        assertEquals(30.0, w.referenceC!!, 1e-9); assertEquals(0.0, w.rainProbability, 1e-9); assertNull(w.minC); assertNull(w.feelsLikeC)
    }

    @Test fun sinTemperaturaFalla() {
        assertThrows(WeatherException::class.java) { OpenMeteoParser.parse("""{"current":{"wind_speed_10m":5}}""") }
        assertThrows(WeatherException::class.java) { OpenMeteoParser.parse("""{"daily":{}}""") }
    }
}
