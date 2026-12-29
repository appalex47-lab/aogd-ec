package app.stylemate.ui.photo

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.stylemate.di.SettingsStore
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Guía para fotografiar con lo que se tenga a la mano. Se muestra sola la primera vez y siempre se puede abrir de nuevo. */
@HiltViewModel
class PhotoGuideViewModel @Inject constructor(private val settings: SettingsStore) : ViewModel() {
    /** true si ya se mostró antes; marca como vista al consultarla. */
    suspend fun consumeFirstTime(): Boolean {
        val seen = settings.photoGuideSeen.first()
        if (!seen) settings.setPhotoGuideSeen()
        return !seen
    }
    fun markSeen() { viewModelScope.launch { settings.setPhotoGuideSeen() } }
}

class GuideTip(val title: String, val body: String, val good: Scene, val goodCaption: String, val bad: Scene, val badCaption: String)
class GuideSection(val label: String, val intro: String, val tips: List<GuideTip>)

/** Contenido de la guía: consejos de fotografía de producto sin equipo, cada uno con un ejemplo de cómo sí y cómo no. */
object PhotoGuideContent {
    val sections = listOf(
        GuideSection(
            "Prendas",
            "Una prenda bien fotografiada se recorta casi perfecta. Lo que más ayuda es un fondo liso y que no haya nada más pegado a la prenda.",
            listOf(
                GuideTip("Extendida sobre una superficie lisa", "Ponla plana sobre una cama con sábana, una mesa o el piso. Prenda clara: fondo oscuro. Prenda oscura: fondo claro.",
                    Scene.FLAT_CONTRAST, "Prenda oscura sobre sábana clara", Scene.FLAT_SAME, "Prenda y fondo del mismo tono"),
                GuideTip("Sin gancho si puedes", "El gancho es lo más difícil de quitar. Cuélgala de un clavo o de la manija de una puerta, o extiéndela. Si usas gancho, que sea de otro color.",
                    Scene.NAIL, "Colgada de un clavo, sin gancho", Scene.HANGER, "Gancho del mismo color que la prenda"),
                GuideTip("Pared o puerta lisa", "Si la cuelgas, busca una pared de un solo color. Evita cuadros, repisas y esquinas detrás de la prenda.",
                    Scene.PLAIN_WALL, "Pared de un solo color", Scene.BUSY_WALL, "Cuadros y repisas detrás"),
                GuideTip("Desde arriba, de frente", "Si está en el piso, toma la foto con el teléfono paralelo al suelo, sin inclinarlo. Así la prenda no se deforma.",
                    Scene.TOP_DOWN, "Teléfono recto sobre la prenda", Scene.TILTED, "Teléfono inclinado: se deforma"),
                GuideTip("Que quepa completa", "Deja un poco de espacio alrededor. Ninguna manga ni el borde debe salirse del encuadre.",
                    Scene.FRAME_FULL, "Completa y con aire alrededor", Scene.FRAME_CROPPED, "Cortada en los bordes"),
                GuideTip("Alisa las arrugas", "Estira la prenda con la mano. Abre un poco las mangas y abotona el primer botón para que conserve su forma.",
                    Scene.SMOOTH, "Lisa y con forma", Scene.WRINKLED, "Con arrugas y pliegues"),
            ),
        ),
        GuideSection(
            "Calzado",
            "El calzado se ve mejor de lado, porque ahí se aprecia su forma.",
            listOf(
                GuideTip("De lado, a la altura del zapato", "Apoya el zapato en el piso junto a una pared blanca. Pon el teléfono a la altura de la suela.",
                    Scene.SHOE_SIDE, "De lado, a su altura", Scene.SHOE_ANGLE, "Desde arriba: no se ve su forma"),
                GuideTip("Uno solo, o el par bien separado", "Con espacio entre ambos para que no se confundan al recortar.",
                    Scene.PAIR_APART, "Par con espacio entre ambos", Scene.PAIR_TOUCH, "Zapatos encimados"),
                GuideTip("Acomoda las agujetas", "Un trapo húmedo limpia la suela. Las agujetas, hacia adentro y ordenadas.",
                    Scene.LACES_NEAT, "Agujetas ordenadas", Scene.LACES_MESSY, "Agujetas sueltas por fuera"),
                GuideTip("Evita la sombra dura", "Acércalo a una ventana para que la luz llegue de lado y la sombra sea suave.",
                    Scene.SOFT_SHADOW, "Luz de ventana: sombra suave", Scene.HARD_SHADOW, "Flash: sombra dura"),
            ),
        ),
        GuideSection(
            "Accesorios",
            "Bolsas, cinturones, joyería, gorras, bufandas: casi todo funciona sobre una hoja o una tela lisa.",
            listOf(
                GuideTip("Sobre una hoja o tela lisa", "Una hoja blanca, una servilleta o un trapo liso sirven de fondo. Evita telas con dibujos.",
                    Scene.ACC_SHEET, "Hoja blanca lisa", Scene.ACC_PATTERN, "Tela con cuadros o dibujos"),
                GuideTip("Cinturones y bufandas", "Enróllalos en espiral y toma la foto desde arriba.",
                    Scene.BELT_COIL, "Enrollado y de frente", Scene.BELT_TANGLED, "Enredado"),
                GuideTip("Bolsas de pie", "Ponlas de pie sobre una mesa frente a una pared lisa, con las asas acomodadas y sin otras cosas cerca.",
                    Scene.BAG_UP, "De pie y con asas arriba", Scene.BAG_MESSY, "Ladeada y con cosas alrededor"),
                GuideTip("Joyería sin reflejos", "Evita que se reflejen la ventana o tu propio teléfono. Luz suave y sin flash.",
                    Scene.GLOW_SOFT, "Luz suave", Scene.GLARE, "Flash y reflejo de ventana"),
            ),
        ),
        GuideSection(
            "Luz y fondo",
            "Estos consejos valen para todo.",
            listOf(
                GuideTip("Luz de ventana, sin flash", "Pon la prenda cerca de una ventana de día. El flash crea reflejos y sombras duras que estorban al recortar.",
                    Scene.WINDOW_LIGHT, "Ventana de día", Scene.FLASH, "Flash: reflejo y sombra dura"),
                GuideTip("Que el fondo contraste", "Prenda blanca sobre fondo blanco se pierde. Elige un fondo claro para prendas oscuras y uno oscuro para prendas claras.",
                    Scene.FLAT_CONTRAST, "Se distingue del fondo", Scene.WHITE_ON_WHITE, "Se pierde en el fondo"),
                GuideTip("Una prenda por foto", "Si hay varias juntas, la app podría mezclarlas. Aparta lo demás del encuadre.",
                    Scene.ONE_ITEM, "Una sola", Scene.MANY_ITEMS, "Varias juntas"),
                GuideTip("Limpia el lente", "Un roce con la playera deja la foto más nítida.",
                    Scene.LENS_CLEAN, "Lente limpio: foto nítida", Scene.LENS_SMUDGE, "Lente sucio: foto velada"),
                GuideTip("Sostén el teléfono firme", "Apoya los codos en el cuerpo o recarga el teléfono en algo. Una foto movida no se arregla después.",
                    Scene.STEADY, "Firme: bordes claros", Scene.SHAKY, "Movida: doble contorno"),
            ),
        ),
    )
}

@Composable
private fun ExamplePanel(scene: Scene, ok: Boolean, caption: String, modifier: Modifier) {
    val color = if (ok) Color(0xFF2E7D32) else Color(0xFFC62828)
    Column(modifier) {
        Box(Modifier.fillMaxWidth().aspectRatio(4f / 3f).clip(RoundedCornerShape(10.dp)).border(2.dp, color, RoundedCornerShape(10.dp))) {
            SceneImage(scene)
            Text(if (ok) "✓" else "✗", color = Color.White, style = MaterialTheme.typography.labelLarge,
                modifier = Modifier.align(Alignment.TopStart).padding(6.dp).background(color, CircleShape).padding(horizontal = 7.dp, vertical = 1.dp))
        }
        Text((if (ok) "Sí: " else "No: ") + caption, style = MaterialTheme.typography.bodySmall, color = color, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
fun PhotoGuideDialog(onDismiss: () -> Unit) {
    var tab by remember { mutableIntStateOf(0) }
    val sections = PhotoGuideContent.sections
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.safeDrawingPadding()) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Cómo fotografiar tu ropa", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                    TextButton(onDismiss) { Text("Listo") }
                }
                ScrollableTabRow(selectedTabIndex = tab, edgePadding = 8.dp) {
                    sections.forEachIndexed { i, s -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(s.label) }) }
                }
                val sec = sections[tab]
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(sec.intro, style = MaterialTheme.typography.bodyLarge)
                    sec.tips.forEach { t ->
                        Card(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(16.dp)) {
                                Text(t.title, style = MaterialTheme.typography.titleMedium)
                                Text(t.body, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp, bottom = 12.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    ExamplePanel(t.good, true, t.goodCaption, Modifier.weight(1f))
                                    ExamplePanel(t.bad, false, t.badCaption, Modifier.weight(1f))
                                }
                            }
                        }
                    }
                    Text(
                        "No necesitas equipo: con un fondo liso y luz de ventana la app hace el resto. Siempre conservamos tu foto original.",
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                    )
                }
            }
        }
    }
}

/** Estado de la guía en una pantalla: `open()` la abre; `openFirstTime()` solo si nunca se mostró. */
class PhotoGuideState(val show: MutableState<Boolean>, private val vm: PhotoGuideViewModel, private val scope: kotlinx.coroutines.CoroutineScope) {
    fun open() { show.value = true; vm.markSeen() }
    /** Ejecuta [otherwise] si la guía ya se había visto; si no, la muestra. */
    fun firstTimeOr(otherwise: () -> Unit) { scope.launch { if (vm.consumeFirstTime()) show.value = true else otherwise() } }
}

@Composable
fun rememberPhotoGuide(): PhotoGuideState {
    val vm: PhotoGuideViewModel = hiltViewModel()
    val scope = rememberCoroutineScope()
    val show = remember { mutableStateOf(false) }
    if (show.value) PhotoGuideDialog(onDismiss = { show.value = false })
    return remember { PhotoGuideState(show, vm, scope) }
}
