package app.stylemate.ui.photo

import androidx.compose.foundation.layout.*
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

class GuideTip(val title: String, val body: String)
class GuideSection(val label: String, val intro: String, val tips: List<GuideTip>)

/** Contenido de la guía: consejos de fotografía de producto sin equipo. */
object PhotoGuideContent {
    val sections = listOf(
        GuideSection(
            "Prendas",
            "Una prenda bien fotografiada se recorta casi perfecta. Lo que más ayuda es un fondo liso y que no haya nada más pegado a la prenda.",
            listOf(
                GuideTip("Lo mejor: extendida sobre una superficie lisa", "Ponla plana sobre una cama con sábana blanca o clara, una mesa o el piso. Si tu prenda es clara, usa una cobija o sábana oscura; si es oscura, una clara."),
                GuideTip("Sin gancho si puedes", "El gancho es lo más difícil de quitar. Colócala extendida, o cuélgala de un clavo o de la manija de una puerta sin gancho. Si usas gancho, que sea de un color distinto al de la prenda."),
                GuideTip("Pared o puerta lisa", "Si la cuelgas, busca una pared blanca o una puerta de un solo color. Evita cuadros, repisas y esquinas detrás de la prenda."),
                GuideTip("Desde arriba, de frente", "Si está en el piso, párate sobre ella y toma la foto con el teléfono paralelo al suelo, sin inclinarlo. Así no se deforma."),
                GuideTip("Que quepa completa", "Deja un poco de espacio alrededor, pero que la prenda ocupe buena parte de la foto. Que ninguna manga ni el borde se salgan del encuadre."),
                GuideTip("Alisa las arrugas y las mangas", "Estira la prenda con la mano. Abre las mangas ligeramente y abotona el primer botón para que conserve su forma."),
            ),
        ),
        GuideSection(
            "Calzado",
            "El calzado se ve mejor de lado, porque ahí se aprecia su forma.",
            listOf(
                GuideTip("De lado, a la altura del zapato", "Apoya el zapato en el piso, junto a una pared blanca o sobre una hoja grande de papel. Pon el teléfono a la altura de la suela."),
                GuideTip("Uno solo, o el par bien separado", "Fotografía un zapato, o el par con espacio entre ambos para que no se confundan al recortar."),
                GuideTip("Limpia la suela y las agujetas", "Un trapo húmedo basta. Acomoda las agujetas hacia afuera."),
                GuideTip("Evita la sombra bajo el zapato", "Acércalo a una ventana para que la luz llegue de lado y la sombra sea suave."),
            ),
        ),
        GuideSection(
            "Accesorios",
            "Bolsas, cinturones, joyería, gorras, bufandas: casi todo funciona sobre una hoja o una tela lisa.",
            listOf(
                GuideTip("Sobre una hoja o tela lisa", "Una hoja blanca, una servilleta o un trapo de color liso sirven de fondo. Para cosas pequeñas, acerca el teléfono sin tapar la luz."),
                GuideTip("Cinturones y bufandas", "Extiéndelos en el piso o enróllalos en forma de espiral. Toma la foto desde arriba."),
                GuideTip("Bolsas", "Ponlas de pie sobre una mesa frente a una pared lisa, con las asas acomodadas."),
                GuideTip("Joyería y objetos brillantes", "Evita que se reflejen la ventana o tu propio teléfono. Una luz suave, sin flash, funciona mejor."),
            ),
        ),
        GuideSection(
            "Luz y fondo",
            "Estos consejos valen para todo.",
            listOf(
                GuideTip("Luz de ventana, sin flash", "Pon la prenda cerca de una ventana de día. El flash crea reflejos y sombras duras que estorban al recortar."),
                GuideTip("Que el fondo contraste", "Prenda blanca sobre fondo blanco se pierde. Elige un fondo claro para prendas oscuras y uno oscuro para prendas claras."),
                GuideTip("Una prenda por foto", "Si hay varias juntas, la app podría mezclarlas. Aparta lo demás del encuadre."),
                GuideTip("Limpia el lente", "Un roce con la playera deja la foto más nítida."),
                GuideTip("Sostén el teléfono firme", "Apoya los codos en el cuerpo o recarga el teléfono en algo. Una foto movida no se arregla después."),
            ),
        ),
    )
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
                                Text(t.body, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp))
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
