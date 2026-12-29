package app.stylemate.ui.outfits

import android.annotation.SuppressLint
import android.content.Context
import android.view.Choreographer
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.Surface
import android.view.SurfaceView
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import app.stylemate.core.model.engine.BodyBuild
import app.stylemate.core.model.engine.BodyShape
import app.stylemate.core.model.mannequin3d.MannequinAsset
import app.stylemate.core.model.mannequin3d.MannequinBuilder
import app.stylemate.core.model.mannequin3d.MannequinSpec
import app.stylemate.core.model.mannequin3d.ViewerGlb
import com.google.android.filament.Camera
import com.google.android.filament.Engine
import com.google.android.filament.EntityManager
import com.google.android.filament.Filament
import com.google.android.filament.IndirectLight
import com.google.android.filament.LightManager
import com.google.android.filament.Renderer
import com.google.android.filament.Scene
import com.google.android.filament.Skybox
import com.google.android.filament.SwapChain
import com.google.android.filament.View
import com.google.android.filament.Viewport
import com.google.android.filament.android.UiHelper
import com.google.android.filament.gltfio.AssetLoader
import com.google.android.filament.gltfio.FilamentAsset
import com.google.android.filament.gltfio.Gltfio
import com.google.android.filament.gltfio.ResourceLoader
import com.google.android.filament.gltfio.UbershaderProvider
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.tan
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Visor 3D del maniquí sin ropa (P2). Filament directo sobre un SurfaceView; cámara orbital propia con giro limitado a ±35°,
 * zoom acotado, luz de estudio (principal + relleno + ambiente) y sombra de contacto horneada. No usa SceneView.
 *
 * Ciclo de vida: [create] al entrar, [pause]/[resume] con el ciclo de vida de la pantalla, [destroy] al salir. Se dibuja solo
 * cuando algo cambia (gesto, cambio de complexión, cambio de tamaño): sin movimiento no hay cuadros ni trabajo de GPU.
 */
class Mannequin3DController(context: Context) {
    companion object {
        const val MAX_YAW_DEG = 35f
        const val MIN_ZOOM = 0.85f
        const val MAX_ZOOM = 2.6f
        private const val BACKGROUND = 0xFFF7F3EE.toInt()   // mismo fondo cálido que el render de evidencia
        private const val FOV_DEG = 26.0
    }

    val surfaceView = SurfaceView(context)
    private var engine: Engine? = null
    private var renderer: Renderer? = null
    private var scene: Scene? = null
    private var view: View? = null
    private var camera: Camera? = null
    private var cameraEntity = 0
    private var swapChain: SwapChain? = null
    private var uiHelper: UiHelper? = null
    private var provider: UbershaderProvider? = null
    private var assetLoader: AssetLoader? = null
    private var resourceLoader: ResourceLoader? = null
    private var asset: FilamentAsset? = null
    private var skybox: Skybox? = null
    private var indirectLight: IndirectLight? = null
    private val lightEntities = IntArray(2)
    private var builder: MannequinBuilder? = null
    private var width = 1; private var height = 1
    private var yawDeg = 0f; private var zoom = 1f; private var panY = 0f
    private var bodyHeight = 1.75f
    private var destroyed = false
    private var scheduled = false
    private var generation = 0
    private val choreographer = Choreographer.getInstance()
    private val frame = Choreographer.FrameCallback { scheduled = false; draw(it) }

    /** Última complexión pedida; se aplica en cuanto el motor está listo. */
    @Volatile var onLoaded: (() -> Unit)? = null

    fun create() {
        Filament.init(); Gltfio.init()
        val e = Engine.create().also { engine = it }
        renderer = e.createRenderer().also {
            it.clearOptions = it.clearOptions.apply { clear = true; clearColor = doubleArrayOf(((BACKGROUND shr 16) and 255) / 255.0, ((BACKGROUND shr 8) and 255) / 255.0, (BACKGROUND and 255) / 255.0, 1.0) }
        }
        val s = e.createScene().also { scene = it }
        val v = e.createView().also { view = it }
        v.scene = s
        cameraEntity = EntityManager.get().create()
        camera = e.createCamera(cameraEntity).also { v.camera = it; it.setExposure(16f, 1f / 125f, 100f) }
        v.antiAliasing = View.AntiAliasing.FXAA
        v.multiSampleAntiAliasingOptions = v.multiSampleAntiAliasingOptions.apply { enabled = true }
        v.dithering = View.Dithering.TEMPORAL
        v.isPostProcessingEnabled = true
        v.ambientOcclusionOptions = v.ambientOcclusionOptions.apply { enabled = false }
        v.bloomOptions = v.bloomOptions.apply { enabled = false }
        skybox = Skybox.Builder().color(((BACKGROUND shr 16) and 255) / 255f, ((BACKGROUND shr 8) and 255) / 255f, (BACKGROUND and 255) / 255f, 1f).build(e).also { s.skybox = it }
        setupLights(e, s)
        provider = UbershaderProvider(e)
        assetLoader = AssetLoader(e, provider!!, EntityManager.get())
        resourceLoader = ResourceLoader(e)
        uiHelper = UiHelper(UiHelper.ContextErrorPolicy.DONT_CHECK).also { ui ->
            ui.isOpaque = true
            ui.renderCallback = object : UiHelper.RendererCallback {
                override fun onNativeWindowChanged(surface: Surface) {
                    val eng = engine ?: return
                    swapChain?.let { eng.destroySwapChain(it) }
                    swapChain = eng.createSwapChain(surface, ui.swapChainFlags)
                    requestRender()
                }
                override fun onDetachedFromSurface() {
                    val eng = engine ?: return
                    swapChain?.let { eng.destroySwapChain(it); eng.flushAndWait(); swapChain = null }
                }
                override fun onResized(w: Int, h: Int) { width = maxOf(1, w); height = maxOf(1, h); updateProjection(); requestRender() }
            }
            ui.attachTo(surfaceView)
        }
        updateCamera()
    }

    private fun setupLights(e: Engine, s: Scene) {
        // Ambiente: armónicos esféricos de 3 bandas (sin texturas): cielo claro arriba, rebote cálido abajo.
        val sh = FloatArray(27)
        sh[0] = 0.78f; sh[1] = 0.77f; sh[2] = 0.76f          // L00
        sh[3 * 2] = 0.20f; sh[3 * 2 + 1] = 0.20f; sh[3 * 2 + 2] = 0.21f   // L10: más luz desde arriba
        indirectLight = IndirectLight.Builder().irradiance(3, sh).intensity(22000f).build(e).also { s.indirectLight = it }
        val em = EntityManager.get()
        lightEntities[0] = em.create(); lightEntities[1] = em.create()
        // Principal: arriba, a la izquierda y al frente. Relleno: lado opuesto, más suave y algo más fría.
        LightManager.Builder(LightManager.Type.DIRECTIONAL).color(1f, 0.97f, 0.93f).intensity(70000f).direction(0.45f, -0.55f, -0.70f).castShadows(false).build(e, lightEntities[0])
        LightManager.Builder(LightManager.Type.DIRECTIONAL).color(0.92f, 0.95f, 1f).intensity(24000f).direction(-0.6f, -0.2f, -0.75f).castShadows(false).build(e, lightEntities[1])
        s.addEntity(lightEntities[0]); s.addEntity(lightEntities[1])
    }

    /** Construye la malla en un hilo de fondo y reemplaza el activo. Si llega otra petición antes, la anterior se descarta. */
    suspend fun show(spec: MannequinSpec) {
        val gen = ++generation
        val glb = withContext(Dispatchers.Default) {
            val b = builder ?: MannequinBuilder(MannequinAsset.loadFromResources()).also { builder = it }
            val mesh = b.build(spec)
            val bb = mesh.bounds(); bodyHeight = bb[4] - bb[1]
            ViewerGlb.write(mesh)
        }
        if (destroyed || gen != generation) return
        val eng = engine ?: return; val s = scene ?: return; val al = assetLoader ?: return; val rl = resourceLoader ?: return
        val buf = ByteBuffer.allocateDirect(glb.size).order(ByteOrder.nativeOrder()).put(glb).also { it.flip() }
        val newAsset = al.createAsset(buf) ?: return
        rl.loadResources(newAsset); newAsset.releaseSourceData()
        removeAsset()
        s.addEntities(newAsset.entities)
        asset = newAsset
        updateProjection(); updateCamera(); requestRender()
        onLoaded?.invoke()
        eng.flush()
    }

    private fun removeAsset() {
        val a = asset ?: return
        scene?.removeEntities(a.entities)
        assetLoader?.destroyAsset(a)
        asset = null
    }

    private fun updateProjection() {
        val c = camera ?: return
        c.setProjection(FOV_DEG, width.toDouble() / height, 0.05, 30.0, Camera.Fov.VERTICAL)
        view?.viewport = Viewport(0, 0, width, height)
    }

    private fun updateCamera() {
        val c = camera ?: return
        val aspect = width.toDouble() / height
        val halfH = bodyHeight * 0.56                                   // la figura completa con aire arriba y abajo
        val halfW = 0.55                                                // ancho útil con los brazos
        val fit = maxOf(halfH / tan(Math.toRadians(FOV_DEG / 2)), halfW / (tan(Math.toRadians(FOV_DEG / 2)) * aspect))
        val d = fit / zoom
        val a = Math.toRadians(yawDeg.toDouble())
        val ty = bodyHeight * 0.5 + panY
        c.lookAt(d * sin(a), ty + d * 0.02, d * cos(a), 0.0, ty, 0.0, 0.0, 1.0, 0.0)
    }

    fun requestRender() {
        if (destroyed || scheduled) return
        scheduled = true; choreographer.postFrameCallback(frame)
    }

    private fun draw(frameTimeNanos: Long) {
        val r = renderer ?: return; val sc = swapChain ?: return; val v = view ?: return
        if (destroyed || uiHelper?.isReadyToRender != true) return
        if (r.beginFrame(sc, frameTimeNanos)) { r.render(v); r.endFrame() }
    }

    fun resume() { if (!destroyed) requestRender() }
    fun pause() { choreographer.removeFrameCallback(frame); scheduled = false }

    fun resetView() { yawDeg = 0f; zoom = 1f; panY = 0f; updateCamera(); requestRender() }

    // ---- gestos: un dedo gira (±35°) y desplaza en vertical cuando hay zoom; pellizco = zoom; doble toque = restablecer ----
    private val scaleDetector = ScaleGestureDetector(context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
        override fun onScale(d: ScaleGestureDetector): Boolean {
            zoom = (zoom * d.scaleFactor).coerceIn(MIN_ZOOM, MAX_ZOOM); clampPan(); updateCamera(); requestRender(); return true
        }
    })
    private val tapDetector = android.view.GestureDetector(context, object : android.view.GestureDetector.SimpleOnGestureListener() {
        override fun onDoubleTap(e: MotionEvent): Boolean { resetView(); return true }
    })
    private var lastX = 0f; private var lastY = 0f; private var dragging = false

    @SuppressLint("ClickableViewAccessibility")
    fun installTouch() {
        surfaceView.setOnTouchListener { v, ev ->
            tapDetector.onTouchEvent(ev); scaleDetector.onTouchEvent(ev)
            when (ev.actionMasked) {
                MotionEvent.ACTION_DOWN -> { v.parent?.requestDisallowInterceptTouchEvent(true); lastX = ev.x; lastY = ev.y; dragging = true }
                MotionEvent.ACTION_POINTER_DOWN -> dragging = false
                MotionEvent.ACTION_POINTER_UP -> { dragging = false; val i = if (ev.actionIndex == 0) 1 else 0; lastX = ev.getX(i); lastY = ev.getY(i) }
                MotionEvent.ACTION_MOVE -> if (dragging && !scaleDetector.isInProgress && ev.pointerCount == 1) {
                    val dx = ev.x - lastX; val dy = ev.y - lastY; lastX = ev.x; lastY = ev.y
                    yawDeg = (yawDeg - dx * 0.25f).coerceIn(-MAX_YAW_DEG, MAX_YAW_DEG)
                    if (zoom > 1.05f) { panY += dy / height * bodyHeight / zoom * 0.9f; clampPan() }
                    updateCamera(); requestRender()
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { dragging = false; if (abs(ev.x - lastX) < 4f) v.performClick() }
            }
            true
        }
    }

    private fun clampPan() { val lim = (bodyHeight * 0.5f * (1f - 1f / zoom) + 0.02f).coerceAtLeast(0f); panY = panY.coerceIn(-lim, lim) }  // con zoom < 1 el límite sería negativo (rango vacío → cierre): se fuerza a 0

    /** Libera todo, en orden inverso a la creación. Idempotente. */
    fun destroy() {
        if (destroyed) return
        destroyed = true; generation++
        pause()
        val e = engine ?: return
        removeAsset()
        resourceLoader?.destroy(); resourceLoader = null
        assetLoader?.destroy(); assetLoader = null
        provider?.destroyMaterials(); provider?.destroy(); provider = null
        scene?.let { s -> lightEntities.forEach { if (it != 0) { s.removeEntity(it); e.lightManager.destroy(it); e.destroyEntity(it); EntityManager.get().destroy(it) } } }
        indirectLight?.let { e.destroyIndirectLight(it) }; indirectLight = null
        skybox?.let { e.destroySkybox(it) }; skybox = null
        uiHelper?.detach(); uiHelper = null                       // destruye el SwapChain vía onDetachedFromSurface
        swapChain?.let { e.destroySwapChain(it) }; swapChain = null
        view?.let { e.destroyView(it) }; view = null
        scene?.let { e.destroyScene(it) }; scene = null
        camera?.let { e.destroyCameraComponent(cameraEntity); EntityManager.get().destroy(cameraEntity) }; camera = null
        renderer?.let { e.destroyRenderer(it) }; renderer = null
        e.flushAndWait()
        e.destroy(); engine = null
        builder = null
        onLoaded = null
    }
}

@Composable
fun Mannequin3DPane(shape: BodyShape, build: BodyBuild, onShape: (BodyShape) -> Unit, onBuild: (BodyBuild) -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    var height by remember { mutableStateOf(1f) }
    var heightApplied by remember { mutableStateOf(1f) }
    var loading by remember { mutableStateOf(true) }
    val controller = remember { Mannequin3DController(context).also { it.create(); it.installTouch() } }
    DisposableEffect(controller, lifecycle) {
        val obs = LifecycleEventObserver { _, ev ->
            when (ev) { Lifecycle.Event.ON_RESUME -> controller.resume(); Lifecycle.Event.ON_PAUSE -> controller.pause(); else -> Unit }
        }
        lifecycle.addObserver(obs)
        controller.onLoaded = { loading = false }
        onDispose { lifecycle.removeObserver(obs); controller.destroy() }
    }
    LaunchedEffect(shape, build, heightApplied) {
        loading = true
        controller.show(MannequinSpec.of(shape, build, heightApplied))
    }
    Column(modifier) {
        AndroidView(factory = { controller.surfaceView }, modifier = Modifier.weight(1f).fillMaxWidth())
        Text(if (loading) "Preparando el maniquí…" else "Gira hasta ±35° · pellizca para acercar · doble toque para restablecer", Modifier.padding(horizontal = 16.dp, vertical = 4.dp), style = MaterialTheme.typography.bodySmall, minLines = 2)  // altura fija: «Preparando…» (1 línea) y la pista (2 líneas) no deben cambiar el alto del visor
        Text("Complexión", Modifier.padding(horizontal = 16.dp), style = MaterialTheme.typography.labelLarge)
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp)) {
            BodyBuild.entries.forEach { b -> FilterChip(selected = build == b, onClick = { onBuild(b) }, label = { Text(b.labelEs) }, modifier = Modifier.padding(end = 8.dp)) }
        }
        Text("Silueta", Modifier.padding(start = 16.dp, top = 4.dp), style = MaterialTheme.typography.labelLarge)
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp)) {
            BodyShape.entries.forEach { s -> FilterChip(selected = shape == s, onClick = { onShape(s) }, label = { Text(s.labelEs) }, modifier = Modifier.padding(end = 8.dp)) }
        }
        Text("Altura visual", Modifier.padding(start = 16.dp, top = 4.dp), style = MaterialTheme.typography.labelLarge)
        Slider(value = height, onValueChange = { height = it }, onValueChangeFinished = { heightApplied = height }, valueRange = 0.94f..1.06f, modifier = Modifier.padding(horizontal = 16.dp))
        Text("Maniquí base sin ropa, representación ilustrativa. Modelo anatómico MakeHuman (CC0).", Modifier.padding(horizontal = 16.dp, vertical = 4.dp), style = MaterialTheme.typography.bodySmall)
    }
}
