package app.stylemate.core.model.color

import java.io.File
import kotlin.test.Test
import kotlin.test.assertTrue

/** El dominio cromático (C1) no puede depender de red ni de Android: corre igual sin conexión. */
class OfflineGuardTest {
    private val forbidden = listOf("java.net", "javax.net", "okhttp", "retrofit", "HttpURLConnection", "android.net", "io.ktor", "java.nio.channels.SocketChannel")

    @Test fun `el codigo de deteccion cromatica no importa nada de red`() {
        val root = File("src/main/kotlin/app/stylemate/core/model")
        val files = listOf(File(root, "color").listFiles().orEmpty().toList(), listOf(File(root, "photo/GarmentAnalyzer.kt"))).flatten()
        assertTrue(files.size >= 3, "no se encontraron los archivos a revisar: ${root.absolutePath}")
        for (f in files) {
            val text = f.readText()
            for (bad in forbidden) assertTrue(!text.contains(bad), "${f.name} usa $bad")
        }
    }
}
