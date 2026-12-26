package app.stylemate.core.model.personalcolor

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/** C3.4 — inspección estática de la interfaz (no ejecuta la app): privacidad de la foto, FLAG_SECURE y respaldo desactivado por defecto. */
class PersonalColorUiPrivacyTest {
    private val ui = File("../../app/src/main/kotlin/app/stylemate/ui/personalcolor")
    private val uiFiles get() = ui.listFiles { f -> f.extension == "kt" }!!.toList()
    private fun code(f: File) = f.readText().lines().filterNot { it.trim().startsWith("//") || it.trim().startsWith("*") || it.trim().startsWith("/**") }.joinToString("\n")

    @Test fun existenLosArchivosDeLaInterfaz() {
        assertTrue(uiFiles.map { it.name }.containsAll(listOf("PersonalColorScreen.kt", "PersonalColorViewModel.kt", "FaceCaptureCamera.kt")), uiFiles.toString())
    }
    @Test fun laInterfazNoEscribeNiRegistraNiCacheaLaFoto() {
        val banned = listOf("Log.", "Timber", "java.io.File", "cacheDir", "filesDir", "externalCacheDir", "PhotoStore", "FileProvider", "coil", "AsyncImage", "MediaStore", "compress(", "SharedPreferences",
            "DataStore", "SavedStateHandle", "rememberSaveable", "Bundle", "java.net", "okhttp", "HttpURLConnection", "ContentValues", "openOutputStream", "OutputFileOptions", "OnImageSavedCallback", "createTempFile", "Parcelable", "mutableStateOf<Bitmap")
        uiFiles.forEach { f -> val c = code(f); banned.forEach { assertFalse(c.contains(it), "${f.name} contiene «$it»") } }
    }
    @Test fun laPantallaUsaFlagSecureYRestauraElEstado() {
        val c = code(File(ui, "PersonalColorScreen.kt"))
        assertTrue(c.contains("FLAG_SECURE") && c.contains("addFlags") && c.contains("clearFlags") && c.contains("SecureWindowEffect()"))
        assertTrue(c.contains("ON_STOP") && c.contains("onBackgrounded"), "debe soltar la foto al pasar a segundo plano")
    }
    @Test fun elViewModelCierraLaSesionEnTodosLosCaminos() {
        val c = code(File(ui, "PersonalColorViewModel.kt"))
        assertTrue(c.contains("override fun onCleared()") && c.substringAfter("override fun onCleared()").take(120).contains("close()"))
        assertTrue(c.contains("closeSession()"))
        listOf("fun discard()", "fun back()", "fun confirmFace()", "fun onBackgrounded()").forEach { sig ->
            val body = c.substringAfter(sig).take(400); assertTrue(body.contains("closeSession()"), "$sig debe cerrar la sesión")
        }
        assertFalse(c.contains("Bitmap>") || c.contains("val bitmap") && c.contains("StateFlow<Bitmap"), "la imagen no se expone como estado")
    }
    @Test fun laVistaPreviaSeRecicla() {
        val c = code(File(ui, "PersonalColorScreen.kt")); assertTrue(c.contains("recycle()") && c.contains("createPreview()"))
    }
    @Test fun laCamaraDelRostroUsaCapturaEnMemoria() {
        val c = code(File(ui, "FaceCaptureCamera.kt")); assertTrue(c.contains("InMemoryFaceCapture.capture")); assertFalse(c.contains("takePicture(") && c.contains("File"))
    }
    @Test fun noSeAgregaNingunPermisoNiDependencia() {
        val m = File("../../app/src/main/AndroidManifest.xml").readText()
        assertEquals(setOf("android.permission.CAMERA", "android.permission.INTERNET", "android.permission.ACCESS_COARSE_LOCATION"), Regex("uses-permission[^>]*android:name=\"([^\"]+)\"").findAll(m).map { it.groupValues[1] }.toSet())
    }
    @Test fun elRespaldoNoIncluyeElPerfilPorDefectoYLaAutorizacionEsDeUnaVez() {
        val d = File("../../app/src/main/kotlin/app/stylemate/ui/profile/DataSection.kt").readText()
        assertTrue(d.contains("val includePersonalColor: Boolean = false"))
        assertTrue(d.contains("backups.export(target, includePersonalColor = include)"))
        assertTrue(d.substringAfter("fun export(target: Uri)").take(400).contains("includePersonalColor = false"), "la autorización debe volver a apagarse tras exportar")
        assertTrue(File("../../core/data/src/main/kotlin/app/stylemate/core/data/backup/BackupManager.kt").readText().contains("includePersonalColor: Boolean = false"))
    }
    @Test fun elGeneradorNoReferenciaElColorPersonal() {
        val gen = listOf("../../core/model/src/main/kotlin/app/stylemate/core/model/outfit", "../../core/model/src/main/kotlin/app/stylemate/core/model/harmony")
        gen.map(::File).filter { it.exists() }.flatMap { it.walkTopDown().filter { f -> f.extension == "kt" }.toList() }.forEach { f ->
            assertFalse(f.readText().contains("personalcolor"), "${f.name} no debe depender de C3 en C3.4")
        }
        assertFalse(File("../../app/src/main/kotlin/app/stylemate").walkTopDown().filter { it.extension == "kt" && !it.path.contains("personalcolor") && !it.path.contains("DataModule") && !it.path.endsWith("AppRoot.kt") }
            .any { it.readText().contains("core.model.personalcolor") }, "solo la interfaz de C3 y el cableado pueden usar C3")
    }
}
