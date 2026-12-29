package app.stylemate.ui.main

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.unit.dp
import app.stylemate.core.model.engine.Weather
import app.stylemate.core.model.engine.WeatherBand
import kotlin.math.cos
import kotlin.math.sin

/** Condición que se dibuja; sale del clima ya leído (lluvia > viento > temperatura). */
enum class Sky(val colors: List<Color>) {
    SUNNY(listOf(Color(0xFFFFF1C9), Color(0xFFFFD9A0))),
    MILD(listOf(Color(0xFFE6F2FF), Color(0xFFFFF1D6))),
    CLOUDY(listOf(Color(0xFFE8EDF3), Color(0xFFD5DEE8))),
    RAIN(listOf(Color(0xFFD3DEEC), Color(0xFFB4C6DB))),
    WINDY(listOf(Color(0xFFE3F1F1), Color(0xFFCDE3E6))),
    COLD(listOf(Color(0xFFE3ECFA), Color(0xFFCADBF2))),
}

fun skyOf(w: Weather): Sky {
    val ref = w.referenceC ?: 20.0
    return when {
        w.rainProbability >= 0.5 -> Sky.RAIN
        w.windKmh >= 30 -> Sky.WINDY
        else -> when (WeatherBand.of(ref)) {
            WeatherBand.VERY_HOT, WeatherBand.HOT -> Sky.SUNNY
            WeatherBand.MILD -> Sky.MILD
            WeatherBand.COOL -> Sky.CLOUDY
            WeatherBand.COLD, WeatherBand.VERY_COLD -> Sky.COLD
        }
    }
}

private val Ink = Color(0xFF2B2F36)
private val SunC = Color(0xFFF5A623)
private val CloudC = Color(0xFFFFFFFF)
private val CloudShade = Color(0xFFC9D3DF)
private val Drop = Color(0xFF3E7CC4)

/** Icono animado del clima, dibujado con vectores (sin imágenes): sol que gira, nubes que se mueven, lluvia que cae, viento y copo de nieve. */
@Composable
fun WeatherIcon(sky: Sky, modifier: Modifier = Modifier) {
    val t = rememberInfiniteTransition(label = "clima")
    val spin by t.animateFloat(0f, 360f, infiniteRepeatable(tween(24000, easing = LinearEasing)), label = "giro")
    val pulse by t.animateFloat(0.96f, 1.04f, infiniteRepeatable(tween(2200), RepeatMode.Reverse), label = "pulso")
    val drift by t.animateFloat(-3f, 3f, infiniteRepeatable(tween(3600), RepeatMode.Reverse), label = "deriva")
    val fall by t.animateFloat(0f, 1f, infiniteRepeatable(tween(1100, easing = LinearEasing)), label = "caida")
    Canvas(modifier) {
        val k = size.minDimension / 100f
        withTransform({ scale(k, k, Offset.Zero) }) {
            when (sky) {
                Sky.SUNNY -> sun(50f, 50f, 1.15f * pulse, spin)
                Sky.MILD -> { sun(40f, 38f, 0.8f * pulse, spin); cloud(58f + drift, 62f, 1f) }
                Sky.CLOUDY -> { cloud(38f - drift, 44f, 0.7f, CloudShade); cloud(54f + drift, 58f, 1f) }
                Sky.RAIN -> { cloud(50f + drift * 0.5f, 38f, 1.1f, CloudShade); rain(fall) }
                Sky.WINDY -> wind(fall)
                Sky.COLD -> { cloud(50f + drift * 0.5f, 34f, 0.9f); snowflake(50f, 72f, spin) }
            }
        }
    }
}

private fun DrawScope.sun(cx: Float, cy: Float, s: Float, angle: Float) {
    rotate(angle, Offset(cx, cy)) {
        for (i in 0 until 8) {
            val a = i * Math.PI / 4
            drawLine(SunC, Offset(cx + (24 * s * cos(a)).toFloat(), cy + (24 * s * sin(a)).toFloat()), Offset(cx + (34 * s * cos(a)).toFloat(), cy + (34 * s * sin(a)).toFloat()), 4f, StrokeCap.Round)
        }
    }
    drawCircle(Color(0x33F5A623), 21 * s, Offset(cx, cy))
    drawCircle(SunC, 16 * s, Offset(cx, cy))
}

private fun DrawScope.cloud(cx: Float, cy: Float, s: Float, color: Color = CloudC) {
    val shadow = Color(0x22000000)
    for ((c, off) in listOf(shadow to 2f, color to 0f)) {
        drawCircle(c, 13 * s, Offset(cx - 11 * s, cy + 3 * s + off))
        drawCircle(c, 17 * s, Offset(cx + 1 * s, cy - 3 * s + off))
        drawCircle(c, 12 * s, Offset(cx + 14 * s, cy + 4 * s + off))
        drawRoundRect(c, Offset(cx - 22 * s, cy + 2 * s + off), Size(46 * s, 15 * s), androidx.compose.ui.geometry.CornerRadius(7 * s))
    }
}

private fun DrawScope.rain(phase: Float) {
    for (i in 0 until 4) {
        val p = (phase + i * 0.25f) % 1f
        val x = 32f + i * 12f
        val y = 58f + p * 26f
        drawLine(Drop.copy(alpha = (1f - p).coerceIn(0f, 1f)), Offset(x, y), Offset(x - 3f, y + 9f), 3.5f, StrokeCap.Round)
    }
}

private fun DrawScope.wind(phase: Float) {
    val c = Color(0xFF4F8F94)
    for (i in 0 until 3) {
        val y = 34f + i * 16f
        val shift = ((phase + i * 0.33f) % 1f) * 14f - 7f
        val x0 = 16f + shift + i * 4f
        val p = androidx.compose.ui.graphics.Path().apply {
            moveTo(x0, y); lineTo(x0 + 46f, y)
            cubicTo(x0 + 60f, y, x0 + 62f, y - 12f, x0 + 52f, y - 12f)
        }
        drawPath(p, c, style = Stroke(4f, cap = StrokeCap.Round))
    }
}

private fun DrawScope.snowflake(cx: Float, cy: Float, angle: Float) {
    val c = Color(0xFF5B8FD6)
    rotate(angle * 0.5f, Offset(cx, cy)) {
        for (i in 0 until 3) {
            val a = i * Math.PI / 3
            val dx = (14 * cos(a)).toFloat(); val dy = (14 * sin(a)).toFloat()
            drawLine(c, Offset(cx - dx, cy - dy), Offset(cx + dx, cy + dy), 3.5f, StrokeCap.Round)
        }
    }
}

/** Tarjeta del clima de Inicio: icono animado, temperatura grande, datos del día y consejos. Controles pequeños arriba a la derecha. */
@Composable
fun WeatherCardUi(w: Weather, summary: app.stylemate.core.model.engine.WeatherAdvice.Summary, hour: String, canCreate: Boolean, onCreate: () -> Unit, onRefresh: () -> Unit, onClose: () -> Unit) {
    val sky = skyOf(w)
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(Brush.verticalGradient(sky.colors))) {
        Row(Modifier.align(Alignment.TopEnd).padding(top = 4.dp, end = 4.dp)) {
            IconButton(onClick = onRefresh, modifier = Modifier.size(48.dp)) { Icon(Icons.Filled.Refresh, contentDescription = "Actualizar clima", tint = Ink, modifier = Modifier.size(20.dp)) }
            IconButton(onClick = onClose, modifier = Modifier.size(48.dp)) { Icon(Icons.Filled.Close, contentDescription = "Cerrar clima", tint = Ink, modifier = Modifier.size(20.dp)) }
        }
        Column(Modifier.padding(start = 20.dp, top = 16.dp, end = 12.dp, bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(end = 76.dp)) {
                WeatherIcon(sky, Modifier.size(84.dp))
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    val ref = w.referenceC
                    Text("Hoy", style = MaterialTheme.typography.labelLarge, color = Ink.copy(alpha = 0.7f))
                    Text(if (ref != null) "${kotlin.math.round(ref).toInt()} °C" else summary.headline, style = MaterialTheme.typography.displaySmall, color = Ink, maxLines = 1)
                    if (ref != null) Text(
                        app.stylemate.core.model.engine.WeatherAdvice.label(WeatherBand.of(ref)).replaceFirstChar { it.uppercase() },
                        style = MaterialTheme.typography.titleMedium, color = Ink,
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (w.minC != null && w.maxC != null) Chip("${kotlin.math.round(w.minC!!).toInt()}° – ${kotlin.math.round(w.maxC!!).toInt()}°")
                Chip("Lluvia ${(w.rainProbability * 100).toInt()} %")
                if (w.windKmh >= 20) Chip("Viento ${w.windKmh.toInt()} km/h")
            }
            val outlook = remember(w) { app.stylemate.core.model.engine.DayOutlook.of(w, java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)) }
            if (outlook != null) {
                Text(outlook.story, style = MaterialTheme.typography.bodyLarge, color = Ink)
                if (outlook.strip.size >= 2) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    outlook.strip.forEachIndexed { i, p ->
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(if (i == 0) "Ahora" else app.stylemate.core.model.engine.DayOutlook.hourLabel(p.hour), style = MaterialTheme.typography.labelSmall, color = Ink.copy(alpha = 0.65f))
                            Text("${kotlin.math.round(p.feelsC).toInt()}°", style = MaterialTheme.typography.titleMedium, color = Ink)
                            Text(if (p.rain >= 0.3f) "${(p.rain * 100).toInt()} %" else " ", style = MaterialTheme.typography.labelSmall, color = Color(0xFF2F6DB5))
                        }
                    }
                }
                Text(
                    if (outlook.bring.isEmpty()) "No necesitas llevar nada extra." else "Llévate: " + outlook.bring.joinToString(" · "),
                    style = MaterialTheme.typography.titleSmall, color = Ink,
                    modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(Color(0x66FFFFFF)).padding(horizontal = 12.dp, vertical = 8.dp).fillMaxWidth(),
                )
            } else Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                summary.tips.forEach { tip ->
                    Row(verticalAlignment = Alignment.Top) {
                        Box(Modifier.padding(top = 7.dp, end = 8.dp).size(6.dp).clip(RoundedCornerShape(3.dp)).background(Ink.copy(alpha = 0.55f)))
                        Text(tip, style = MaterialTheme.typography.bodyMedium, color = Ink)
                    }
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (canCreate) FilledTonalButton(onClick = onCreate) { Text("Crear outfit para hoy") }
                Spacer(Modifier.weight(1f))
                Text("Leído a las $hour", style = MaterialTheme.typography.labelSmall, color = Ink.copy(alpha = 0.6f), modifier = Modifier.padding(end = 8.dp))
            }
        }
    }
}

@Composable
private fun Chip(text: String) {
    Text(text, style = MaterialTheme.typography.labelMedium, color = Ink,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x66FFFFFF)).padding(horizontal = 10.dp, vertical = 4.dp))
}
