package app.stylemate.core.model.personalcolor

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** C3.1 — el paquete es Kotlin puro, sin E/S, sin red, sin registro, sin aleatoriedad y sin depender del motor C2 (inspección estática). */
class PersonalColorPurityTest {
    private val dir = File("src/main/kotlin/app/stylemate/core/model/personalcolor")
    private val files get() = dir.listFiles { f -> f.extension == "kt" }!!.sortedBy { it.name }

    @Test fun elPaqueteExisteYTieneLosArchivosEsperados() {
        assertTrue(files.map { it.name }.containsAll(listOf("PersonalColorModels.kt", "DimensionAnalyzer.kt", "SeasonClassifier.kt", "PaletteBuilder.kt", "PersonalColorAnalyzer.kt", "PersonalQualityPolicy.kt")))
    }
    @Test fun sinImportsProhibidos() {
        val banned = Regex("^import\\s+(android|androidx|java\\.net|java\\.io|java\\.nio|javax|okhttp3|retrofit2|coil|io\\.ktor|dagger|com\\.google|kotlinx\\.coroutines|app\\.stylemate\\.core\\.data|app\\.stylemate\\.app|app\\.stylemate\\.core\\.model\\.color\\.)", RegexOption.MULTILINE)
        files.forEach { f -> assertEquals(emptyList(), banned.findAll(f.readText()).map { it.value }.toList(), f.name) }
    }
    @Test fun sinRegistroImpresionArchivosFotosNiAleatoriedad() {
        val tokens = listOf(Regex("\\bprintln\\("), Regex("\\bprint\\("), Regex("\\bLog\\."), Regex("PhotoStore"), Regex("\\bFile\\("), Regex("Bitmap"), Regex("\\bRandom\\b"), Regex("Math\\.random"),
            Regex("currentTimeMillis"), Regex("System\\.nanoTime"), Regex("Instant\\.now"), Regex("HttpURLConnection"), Regex("\\bSocket\\b"), Regex("ColorHarmonyEngine"), Regex("HarmonyInputs"))
        files.forEach { f -> val t = f.readText(); tokens.forEach { assertTrue(!it.containsMatchIn(t), "${f.name} contiene ${it.pattern}") } }
    }
    /** Archivos de C3.2 que sí leen píxeles en memoria; todo lo demás (el motor de C3.1) recibe solo estadísticas por región. */
    private val imageFiles = setOf("FaceGeometry.kt", "FaceRegionExtractor.kt", "ImageQualityAssessor.kt", "FaceImageSession.kt")

    @Test fun elMotorSoloRecibeEstadisticasYSoloLosArchivosDeImagenLeenPixeles() {
        files.filter { it.name !in imageFiles }.forEach { f ->
            assertTrue(!Regex("IntArray|ByteArray|Pixels\\b").containsMatchIn(f.readText().replace(Regex("/\\*[\\s\\S]*?\\*/|//.*"), "")), "${f.name}: el motor solo recibe estadísticas por región")
        }
        assertTrue(imageFiles.all { n -> files.any { it.name == n } })
    }
    @Test fun laSesionDeImagenNoEsSerializableNiParcelable() {
        val t = File(dir, "FaceImageSession.kt").readText()
        assertTrue(!Regex("Serializable|Parcelable|SavedStateHandle").containsMatchIn(t.replace(Regex("/\\*[\\s\\S]*?\\*/|//.*"), "")))
    }
    @Test fun noDependeDeOtrosPaquetesDelMotorSalvoUtilidadesCromaticas() {
        val imports = files.flatMap { f -> Regex("^import\\s+(app\\.stylemate\\S+)", RegexOption.MULTILINE).findAll(f.readText()).map { it.groupValues[1] }.toList() }.toSet()
        val allowed = setOf("app.stylemate.core.model.Lab", "app.stylemate.core.model.ColorLab", "app.stylemate.core.model.NamedColors", "app.stylemate.core.model.Attr", "app.stylemate.core.model.Source", "app.stylemate.core.model.photo.Pixels", "app.stylemate.core.model.photo.PhotoQuality")
        assertEquals(emptySet(), imports - allowed)
    }

    // ------------------------------------------------------------------------- código de la app (inspección estática)
    private val appDir = File("../../app/src/main/kotlin/app/stylemate/personalcolor")
    private val appFiles get() = appDir.listFiles { f -> f.extension == "kt" }!!.sortedBy { it.name }

    @Test fun elCodigoDeCapturaDeLaAppNoEscribeNiRegistraNiUsaRed() {
        assertTrue(appFiles.map { it.name }.containsAll(listOf("FaceImageDecoder.kt", "AndroidFaceDetectorLocator.kt", "InMemoryFaceCapture.kt")))
        val banned = listOf("Log\\.", "println\\(", "\\bFile\\(", "FileOutputStream", "FileInputStream", "openFileOutput", "cacheDir", "filesDir", "externalCacheDir", "createTempFile", "PhotoStore", "FileProvider", "coil",
            "java\\.net", "okhttp", "HttpURLConnection", "MediaStore", "OutputFileOptions", "onImageSaved", "\\.compress\\(", "SharedPreferences", "DataStore", "SavedStateHandle", "Parcelable", "Serializable", "androidx\\.room", "app\\.stylemate\\.core\\.data")
        appFiles.forEach { f ->
            val code = f.readText().replace(Regex("/\\*[\\s\\S]*?\\*/|//.*"), "")
            banned.forEach { b -> assertTrue(!Regex(b).containsMatchIn(code), "${f.name} contiene $b") }
        }
    }
    @Test fun laCapturaUsaCallbackEnMemoriaYNoArchivo() {
        val t = File(appDir, "InMemoryFaceCapture.kt").readText().replace(Regex("/\\*[\\s\\S]*?\\*/|//.*"), "")
        assertTrue(t.contains("OnImageCapturedCallback") && t.contains("image.close()"))
    }
    @Test fun elLocalizadorDeAndroidNoUsaMLKitNiDependenciasNuevas() {
        val code = File(appDir, "AndroidFaceDetectorLocator.kt").readText()
        assertTrue(code.contains("android.media.FaceDetector") && !code.contains("mlkit") && !code.contains("com.google"))
    }
    @Test fun sinPermisosNuevosNiCambiosDeDependencias() {
        val manifest = File("../../app/src/main/AndroidManifest.xml").readText()
        val perms = Regex("uses-permission android:name=\"([^\"]+)\"").findAll(manifest).map { it.groupValues[1] }.toSet()
        assertEquals(setOf("android.permission.CAMERA", "android.permission.INTERNET", "android.permission.ACCESS_COARSE_LOCATION"), perms, "C3 no añade permisos")
    }
}
