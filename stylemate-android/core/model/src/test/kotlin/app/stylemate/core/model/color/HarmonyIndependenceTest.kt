package app.stylemate.core.model.color

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/** C2: offline, sin reloj ni azar, sin dependencias nuevas y aislado del generador (no se integra hasta C5). Es inspección estática del código, no una prueba de tráfico de red. */
class HarmonyIndependenceTest {
    private val dir = File("src/main/kotlin/app/stylemate/core/model/color")
    private val files = listOf("ColorHarmonyEngine.kt", "HarmonyModels.kt", "HarmonyInputs.kt").map { File(dir, it) }

    @Test fun sinRedNiAndroidNiAzarNiRelojNiHilos() {
        files.forEach { f ->
            assertTrue(f.exists(), f.path)
            val t = f.readText()
            listOf(
                "java.net", "okhttp", "android.", "HttpURLConnection", "kotlin.random", "java.util.Random", "Math.random", "System.currentTimeMillis", "System.nanoTime",
                "java.time", "kotlin.time", "java.util.Date", "Calendar", "ThreadLocal", "java.io", "java.nio", "kotlinx.coroutines", "Thread",
            ).forEach { assertFalse(t.contains(it), "${f.name} usa $it") }
        }
    }

    @Test fun soloImportaDelModeloDelPropioModuloYLaBibliotecaEstandar() {
        val allowed = listOf("app.stylemate.core.model.", "kotlin.math.")
        files.forEach { f ->
            f.readLines().filter { it.startsWith("import ") }.map { it.removePrefix("import ").trim() }
                .forEach { imp -> assertTrue(allowed.any { imp.startsWith(it) }, "${f.name} importa $imp") }
        }
    }

    @Test fun elGeneradorNoUsaElMotorNuevo() {
        val engine = File("src/main/kotlin/app/stylemate/core/model/engine")
        assertTrue(engine.walk().count { it.extension == "kt" } > 10)
        engine.walk().filter { it.extension == "kt" }.forEach { f ->
            val t = f.readText()
            listOf("ColorHarmonyEngine", "HarmonyInputs", "HarmonyType", "HarmonyItem", "ChromaClass", "ColorOrigin").forEach { assertFalse(t.contains(it), "${f.name} integra C2 ($it) antes de C5") }
        }
    }

    @Test fun ningunOtroModuloDeProduccionLoUsa() {
        val roots = listOf("../../app/src/main", "../data/src/main").map { File(it) }.filter { it.exists() }
        assertTrue(roots.isNotEmpty())
        roots.forEach { r -> r.walk().filter { it.extension == "kt" }.forEach { f ->
            val t = f.readText(); listOf("ColorHarmonyEngine", "HarmonyInputs").forEach { assertFalse(t.contains(it), "${f.path} usa $it") }
        } }
    }

    @Test fun elMotorNoTocaPersistenciaNiEsquema() {
        assertEquals(emptyList(), files.filter { it.readText().contains("androidx.room") || it.readText().contains("@Entity") })
    }
}
