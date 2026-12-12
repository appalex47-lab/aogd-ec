package app.stylemate.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

// Paleta inicial del PRD §17.2.
val Ivory = Color(0xFFF6F3EE)
val White = Color(0xFFFFFFFF)
val Charcoal = Color(0xFF242424)
val WarmGray = Color(0xFF8C8984)
val Sand = Color(0xFFD9CBB8)
val Taupe = Color(0xFFA99A88)
val ErrorRed = Color(0xFF9B2C2C)

private val lightScheme = lightColorScheme(
    primary = Charcoal, onPrimary = White,
    secondary = Taupe, onSecondary = White,
    background = Ivory, onBackground = Charcoal,
    surface = White, onSurface = Charcoal,
    surfaceVariant = Sand, onSurfaceVariant = Charcoal,
    outline = WarmGray, error = ErrorRed,
)

// Titulares serif editorial, cuerpo sans (UX/UI §12, decisión 4).
private val typography = Typography(
    displaySmall = TextStyle(fontFamily = FontFamily.Serif, fontWeight = FontWeight.Medium, fontSize = 32.sp, lineHeight = 38.sp),
    headlineMedium = TextStyle(fontFamily = FontFamily.Serif, fontWeight = FontWeight.Medium, fontSize = 26.sp, lineHeight = 32.sp),
    headlineSmall = TextStyle(fontFamily = FontFamily.Serif, fontWeight = FontWeight.Medium, fontSize = 22.sp, lineHeight = 28.sp),
    titleLarge = TextStyle(fontFamily = FontFamily.Serif, fontWeight = FontWeight.Medium, fontSize = 20.sp, lineHeight = 26.sp),
    titleMedium = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, lineHeight = 22.sp),
    bodyLarge = TextStyle(fontFamily = FontFamily.SansSerif, fontSize = 16.sp, lineHeight = 24.sp),
    bodyMedium = TextStyle(fontFamily = FontFamily.SansSerif, fontSize = 14.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Medium, fontSize = 14.sp),
    labelMedium = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Medium, fontSize = 12.sp),
)

/** La Fase 1 solo ofrece tema claro; el oscuro se valida en el prototipo (UX/UI §7). */
@Composable
fun StyleMateTheme(@Suppress("UNUSED_PARAMETER") darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = lightScheme, typography = typography, content = content)
}
