# Maniquí 3D realista sin rostro — arquitectura corregida (v2)

Estado: **evaluación previa a P2. Sin código nuevo en la app, sin commit.** Nada de esto se probó en un teléfono.
Evidencia visual: `stylemate-android/dist/comparativa_A_vs_B.png` (A = cuerpo por código de P1, B = modelo profesional, mismo render/luz/encuadre) y `maniqui_B_makehuman_giros.png`.

## 1. Auditoría de P1 (cuerpo paramétrico por código)
Revisado: `core/model/.../mannequin3d/BodyMesh.kt`, `Glb.kt`, `BodyMeshTest.kt` y los GLB exportados (6 942 vértices, 13 832 triángulos, 334 KB).
- **Funciona:** malla válida, altura/complexión/silueta paramétricas, GLB correcto, 6 pruebas pasan.
- **Defectos (vistos en los renders):** cuerpo hecho de tubos y elipsoides **superpuestos**, no una superficie continua: costura visible en hombros, escalón en la entrepierna, manos/pies de elipsoide, sin anatomía (rodilla, músculos, clavícula, glúteo). Se lee como figura geométrica — justo lo que pediste evitar.
- **Reutilizable:** `Glb.kt` (exportador, ampliable), `BodyParams`/`BodyBuild`/enums y mapeo de complexión, estructura de pruebas, el criterio de «largo ≠ ancho» para la altura visual, y el cuerpo como **respaldo ligero** (fallback) si no hay modelo mejor.
- **A modificar:** la malla final ya no debe salir de aquí. P1 se conserva como prototipo; no está integrado a la app.
- **Incompatibilidades con el modelo profesional:** ninguna de formato; el modelo base (OBJ → GLB) usa la misma convención (y arriba, +z al frente, metros tras escalar).

## 2. Modelos humanos 3D evaluados y licencias
| Candidato | Licencia (verificada) | Resultado |
|---|---|---|
| **MakeHuman «base.mesh» + targets** (repositorio `makehumancommunity/makehuman`) | **CC0 1.0**. Verificado en el encabezado de `base.obj` («explicitly released as CC0 in september 2020»), en los `.target`, en `LICENSE.md` §C (malla base, targets, proxies, texturas = CC0) y §D (las exportaciones no llevan reclamo). Sin atribución obligatoria, uso comercial y redistribución permitidos. El **código** de MakeHuman es AGPL, pero **no se usa**: solo los datos. | **Candidato principal** |
| Prototyping Mannequin (burning-barb, itch.io) | CC0 según su página (no descargado ni inspeccionado) | Figura genérica de ~9.6 k triángulos, sin rig; calidad tipo prototipo, no «realista» |
| Fem Mannequin (OpenGameArt) | CC0 según el listado (formato/calidad no verificados) | Solo femenino; sin comprobar |
| Mannequiny (GDQuest) | **CC-BY 4.0** (exige atribución) | Estilo maniquí de juego, no realista |
| Mannequin Man (AssetHunts) | Licencia no confirmada | Descartado hasta confirmar |
| SMPL/SMPL-X, Ready Player Me, Mixamo | Conocidos como no comerciales / con rostro / términos propios (no re-verificados hoy) | Descartados por licencia o por rostro |
**Conclusión de licencias:** sí existe un modelo con calidad anatómica real y licencia CC0 compatible con uso comercial (MakeHuman). No compré nada ni usé servicios. Esto no es asesoría legal; conviene que lo confirme quien decida el lanzamiento.

## 3. Comparativa A (código) vs B (MakeHuman) — mismas condiciones
| Criterio | A: cuerpo por código (P1) | B: MakeHuman (CC0) |
|---|---|---|
| 1 Anatomía | Geométrica, sin detalle | **Convincente**: clavículas, rodillas, pantorrillas, glúteo, musculatura |
| 2 Proporciones | Correctas pero «de muñeco» | **Naturales** |
| 3 Brazos y manos | Tubos + elipsoide | **Dedos y manos modelados** |
| 4 Piernas y pies | Tubos + elipsoide | **Pies con dedos**, piernas naturales |
| 5 Silueta | Con costuras/escalones | **Continua** |
| 6 Calidad visual | Figura geométrica | **Claramente superior**, aunque tal cual es un cuerpo desnudo anatómico, no un maniquí de aparador |
| 7 Peso | 334 KB (GLB) | ~0.5 MB la malla (13 380 vértices, 26 756 triángulos) + ~4 MB de datos de morfología sin comprimir (28 targets, 285 k entradas) |
| 8 Integración | Ya hecha | Hay que: importar OBJ→GLB, **cabeza lisa**, **bajar brazos** (A-pose), cubrir el desnudo |
| 9 Rendimiento estimado | Muy ligero | Ligero para Filament (26 k triángulos); no medido en teléfono |
| 10 Personalización | Parámetros propios, solo ancho/alto | Targets reales de género, músculo y peso; **cambian la forma, no solo el ancho** |
**Hallazgos de B que hay que resolver (no ocultos):**
- La malla trae **huecos de ojos y boca** y relieve facial. Para la comparativa reemplacé la cabeza por un óvalo liso propio; en P2 hay que hacerlo bien (fusión con el cuello).
- La pose original es **A-pose** (brazos a ~40°). En el render B los bajé con una rotación simple: se ve **deformación en axilas**. La solución correcta es skinning con el esqueleto CC0 de MakeHuman (`rigs/default.mhskel`); no lo probé aún.
- Es un cuerpo **desnudo anatómico**. Para ser un maniquí «de aparador» necesita un acabado liso (la malla incluye una pieza «helper-tights» que sirve de base) y piel/maniquí mate neutra.
- Probé solo la parte «young» y la mezcla de razas por promedio para no sesgar la forma; la edad no se expone.
**Decisión recomendada:** B como base anatómica; P1 queda como respaldo y como sistema de ajustes de ancho/alto. No elegí A por ser más fácil: visualmente no cumple lo que pides.

## 4. Personalización (B + sistema paramétrico)
Para las complexiones no basta escalar anchos. Recomendación justificada:
- **Morph targets de MakeHuman combinados en CPU** (en Kotlin, al cambiar un control): `vértices = base + Σ pesos·deltas`. Delgada/Media/Robusta = eje *peso*; Atlética = eje *músculo*; género/silueta = eje *género*; la altura se escala en Y. Son ~28 targets dispersos (≈4 MB sin comprimir, menos comprimido). Ventaja sobre morph targets de GPU: no dependo del límite de targets activos de Filament y puedo recalcular las normales.
- **Ajustes extra** de P1 (hombros, cintura, cadera, largo de piernas) como deformaciones suaves por zona sobre ese resultado; solo si el prototipo demuestra que hacen falta (no se justifica complejidad antes).
- Esqueleto: solo para la **pose** (bajar brazos), no para animar.

## 5. Prendas: textura ≠ modelo 3D
Una foto de armario es una imagen 2D del frente; **no contiene la geometría ni la espalda**. Niveles:
1. **Frontal fiel.** Carcasa = región del cuerpo (por zona de altura/anchura) desplazada hacia afuera por holgura; UV = proyección frontal de la foto recortada. Colores y estampados intactos. Foto sin recorte → alternativa honesta (no se proyecta).
2. **Volumen por categoría.** Una carcasa distinta por tipo: playera (torso+manga corta), camisa/blusa (torso+manga larga, largo según tipo), suéter/sudadera (más holgura, puño y dobladillo), chamarra/abrigo (capa exterior, largo y apertura), pantalón/jeans (cada pierna, hasta tobillo), short, falda (campana, no tubos), vestido (torso+falda), calzado (volumen apoyado en el piso, pantalón encima). Corte: slim/regular/relaxed/oversize cambian la holgura; la complexión del cuerpo ya viene de los morphs.
3. **Giro limitado.** Solo ±35° por defecto. Fuera de ese rango, la zona sin foto se pinta del color medido y se **rotula «sin foto de esta parte»**. Nunca se presenta una espalda como real.
Sin reconstrucción generativa ni servicios externos: todo local; ninguna foto sale del teléfono.

## 6. Sistema de capas (no solo Z-offset)
- Cada prenda = carcasa construida **desde la malla del cuerpo ya morfeada** con su propia holgura, por lo que sigue al cuerpo y no «flota».
- Orden y holguras por categoría (capa 0 cuerpo; 1 base: playera/camisa/pantalón/falda; 2 suéter/sudadera; 3 chamarra/abrigo; calzado bajo el pantalón). Holgura = ease(categoría, corte) + separación mínima entre capas, medida contra la capa de abajo, no un Z fijo.
- Anclas: cuello, hombros, codo/muñeca, cintura, cadera, rodilla, tobillo. Mangas siguen el brazo; el brazo lleva siempre una **carcasa de manga** o queda desnudo, nunca atravesándola.
- Verificación automática en pruebas (JVM): distancia mínima capa-sobre-capa > 0, ningún vértice de piel fuera de una prenda que lo cubre, pantalón sobre la caña del zapato, sin manos fuera de puño.

## 7. Motor y renderizado
- **Filament**: Apache 2.0. Versión estable más reciente en Maven Central: 1.81.2 (consultada hoy). AAR `filament-android` 5.3 MB + `gltfio-android` 5.7 MB (incluyen todas las arquitecturas; con filtro arm64 el aumento real del APK será menor, **por medir**).
- **SceneView** (`io.github.sceneview`, 4.79.0, AAR ~4.3 MB) envuelve Filament y da integración con Compose, pero es un proyecto comunitario aparte (riesgo de mantenimiento, no revisé su minSdk ni su versión interna de Filament).
- **Recomendación:** Filament directo + gltfio dentro de un `AndroidView` con `SurfaceView` (control de ciclo de vida: crear/destruir `Engine`, `Renderer`, texturas y buffers al entrar/salir de la pantalla), cámara orbital propia. SceneView se reevalúa en P2 solo si ahorra mucho código sin atarnos a su ciclo de versiones.
- **Pendiente de validar (P2, requiere teléfono):** compatibilidad con la versión de Android objetivo (minSdk 26 está por encima del mínimo de Filament, no verificado en dispositivo), consumo de memoria, FPS en gama media, cambio de pantalla/rotación, texturas.
- Iluminación de estudio: luz de ambiente indirecta (IBL neutra) + luz clave + relleno suave, sombra suave del piso; material del maniquí mate; **materiales de prendas «unlit-ish»/con luz casi neutra** para que la iluminación no altere perceptiblemente su color. Se medirá la diferencia de color en pruebas (ΔE).
- Unity/Unreal/Sceneform: descartados (sin razón técnica excepcional).

## 8. Riesgos y limitaciones
1. Calidad real de la prenda depende de la foto (recorte, ángulo). Fotos de perfil, dobladas o en percha: alternativa honesta.
2. La carcasa de prenda es una **aproximación** del corte, no el patrón real; no hay simulación de tela ni «ajuste físico».
3. Pose por skinning y cabeza lisa deben hacerse bien (hoy solo hay una aproximación para la comparativa).
4. Cuerpo desnudo: requiere acabado tipo maniquí antes de mostrarse sin prendas.
5. Peso y rendimiento de Filament **no medidos** en Android.
6. Faltan fotos reales de prendas para validar Nivel 1; el armario del usuario se prueba en P3.

## 9. Recomendación final
Adoptar **B (MakeHuman CC0) como base anatómica**, con morphs en CPU y los ajustes de P1 como capa de personalización; carcasas de prenda por categoría con proyección frontal y giro limitado honesto; Filament directo. Antes de P2 conviene que decidas: (a) aceptar la cabeza lisa propia y el acabado de maniquí, (b) autorizar bajar los brazos con el esqueleto CC0, (c) el criterio de aprobación (anatomía, color ΔE, FPS en tu teléfono). Si el resultado de P2 no convence, el plan B es mantener el maniquí 2D v1.6.

## 10. Plan por fases (sin avanzar automáticamente)
P1 auditoría ✔ · P1.5 evaluación de modelos + licencias + comparativa ✔ (este documento) · **P2** modelo base + visor Filament de prueba (pose, cabeza, luz, cámara) · P3 prendas (playera, pantalón, calzado, exterior) · P4 personalización y experiencia · P5 validación en Android.
