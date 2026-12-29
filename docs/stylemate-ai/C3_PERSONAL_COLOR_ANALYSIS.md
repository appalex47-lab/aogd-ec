# C3 — Personal Color Analysis (análisis de color personal)

**Estado: C3.4 aprobada por el usuario; C3.5 — Validación y cierre ejecutada hasta donde es posible sin dispositivo, entregada para revisión (ver §19).** C3 NO se declara cerrado: la validación en dispositivo y con fotografías reales está pendiente y solo comienzan con aprobación expresa. Todo lo que aquí se afirma como medido se midió; los umbrales son **provisionales y sin calibrar**.

Convención de estados: **Validado** (ejecutado y comprobado) · **Parcial** · **Pendiente** · **No ejecutable aquí**.

---

## 1. Qué es C3 y qué no es

C3 identifica **características cromáticas personales** (piel, subtono, cabello, ojos, contraste, luminosidad, saturación), las interpreta como estación/subestación probable y genera una **paleta personal recomendada**. La estación es una *interpretación derivada* de dimensiones independientes, no el dato primario.

No determina identidad, origen étnico, raza ni condición médica; no emite diagnósticos dermatológicos; no usa categorías clínicas de piel (por ejemplo, tipos de Fitzpatrick) ni el «ángulo tipológico individual» (ITA) para clasificar personas: la luminosidad se usa como una magnitud continua (L\*), nunca como categoría de persona. Solo produce recomendaciones estéticas de color.

C3 es un módulo autónomo. **No** modifica C1, C2 (congelada), el armario, el generador, `Evaluator`, `OutfitEngine`, `Harmony`, `Piece`, tendencias, Flat Lay ni la UI del maniquí, y **no** aplica la paleta a las prendas ni cambia puntuaciones de outfits (eso es de fases posteriores autorizadas).

---

## 2. Estado de partida (verificado en esta sesión)

| Dato | Valor |
|---|---|
| Rama / HEAD | `claude/nifty-noether-lfc9qd` / `6c60fa4` (R4, R5 y rondas anteriores sin commit) |
| Cambios sin commit | 34 entradas; hashes idénticos a los del final de R5 (comprobado) |
| Log ajeno | `.kotlin/errors/errors-1797125339554.log` (md5 `6af00e2f…`, sin cambios); existe además `errors-1797102992293.log`, también ajeno |
| C2 | cerrada y congelada técnicamente (`C2_COLOR_HARMONY.md` §19); motor sin modificar (md5 `dacb3fd1…`) |
| Pruebas reproducidas | `:core:model:test` **431/0**; `:core:data:testDebugUnitTest` **23/0** (Robolectric sin red); `:app:assembleDebug` correcto (APK debug 28 266 256 bytes) |
| Git | ninguna operación realizada |

---

## 3. Inspección de la arquitectura actual

### 3.1 Módulos y paquetes
- `:core:model` (Kotlin puro, JVM; dependencia: `kotlinx-serialization-json`): `Attr`/`Source`, `UserProfile`, `ColorLab` (sRGB → Lab D65, ΔE76), `NamedColors`, `photo/` (`Pixels`, `Mask`, `PhotoQuality`, `GarmentAnalyzer`, segmentación clásica), `color/` (C1 y C2), `engine/` (generador).
- `:core:data` (Android library, Room 2.6.1): `db/` (`AppDatabase` **v4**, entidades, DAOs, `Migrations`, `SchemaTriggers`), `repo/` (`ProfileRepository`, `ColorAnalysisRepository`, …), `storage/PhotoStore`, `backup/BackupManager`, `photo/`.
- `:app` (Compose + Hilt + CameraX): `ui/profile/ProfileScreen` (secciones `AiSection`, `DataSection`, …), `ui/components/SystemCamera`, `ui/garment/CameraScreen`, `photo/MlKitSegmentationProvider`.

### 3.2 Hallazgos que condicionan el diseño
1. **Procedencia ya existe:** `Attr<T>` (`USER` exige `confirmedAt`; `AI` lleva confianza y no pisa a `USER`; `UNKNOWN` bloqueado si el usuario dijo «no sé»). C3 debe reutilizarla y no crear otro sistema.
2. **`PhotoStore` no sirve para rostros:** guarda original + miniatura en `filesDir/photos`; `stageToCache` copia lo elegido a `cacheDir/staging`; `BackupManager` incluye toda la carpeta `photos/` en el `.stylemate`. Una foto facial pasando por ahí quedaría en disco y en respaldos. **C3 no puede usarlo, ni siquiera su zona de staging.**
3. **Captura actual:** `SystemCamera` usa un contrato que escribe un archivo (vía `FileProvider`); `CameraScreen` usa CameraX y guarda archivo. Para rostros hace falta una **captura en memoria** (`ImageCapture` con callback `OnImageCaptured`, sin archivo) y la **galería leída por flujo** (`PickVisualMedia` + `contentResolver.openInputStream` con submuestreo), nunca copiada a caché.
4. **Permisos existentes:** `CAMERA` (ya declarado), `INTERNET` y `ACCESS_COARSE_LOCATION` (ya declarados para IA de prendas, tendencias y clima). **C3 no añade ningún permiso** y no puede usar red; como `INTERNET` ya está concedido, la garantía offline de C3 no puede apoyarse en el manifiesto y debe venir de la arquitectura y de pruebas estáticas (§8.3).
5. **ML Kit existente es «sin empaquetar»:** `play-services-mlkit-subject-segmentation` descarga su modelo vía Play services (el manifiesto lo declara). **Incumple el requisito offline de C3**: no se reutiliza para rostros, y su existencia no autoriza otras dependencias de ese tipo.
6. **Copia de seguridad:** `android:allowBackup="false"` (sin respaldo del sistema); el único respaldo es el `.stylemate` que genera el usuario (ZIP con `stylemate.db` + `photos/`). Un perfil derivado guardado en la misma base viajaría en ese respaldo (decisión D1, §12).
7. **Esquema Room v4** con migración aditiva `3→4` (solo `CREATE TABLE`), `exportSchema = true` (`schemas/…/4.json`), prueba instrumentada `MigrationTest` (**no ejecutable aquí**: no hay emulador). Una tabla nueva de C3 sigue ese patrón; no hace falta una base nueva.
8. **Reutilizables sin modificarlos (solo llamadas):** `Pixels`, `ColorLab`, `PhotoQuality.focusMeasure`. C1 y C2 no se modifican; C3 no depende de los internos de C2 (la integración es de C5).
9. **Patrón de prueba offline:** `OfflineGuardTest` revisa estáticamente que los fuentes no importen red. C3 tendrá el equivalente, ampliado (§8.3).

---

## 4. Evaluación de bibliotecas de visión

**Hechos verificados aquí:** la caché de Gradle del entorno contiene solo `com.google.mlkit:common`, `vision-common`, `vision-interfaces` y `org.tensorflow:tensorflow-lite-metadata`; **no contiene ninguna biblioteca de detección facial**. Con `--offline` (requisito de este entorno) cualquier dependencia nueva **no se puede resolver ni compilar ni probar**; además Maven Central devolvió 429 por el proxy en esta sesión. Por eso las filas de abajo sobre tamaño, RAM y calidad son *documentación pública o conocimiento general, no medido aquí*, y se marcan así.

| Opción | Offline real | Licencia | APK | RAM / tiempo | Modelo externo | Calidad de regiones | Pruebas en JVM | Mantenimiento | Veredicto |
|---|---|---|---|---|---|---|---|---|---|
| **A. Procesamiento clásico propio** (piel por color + geometría guiada, en `core:model`) | Sí | propia | **+0** | bajo; muestreo reducido | no | depende de la cooperación del usuario (óvalo guía + confirmación) | **Sí, íntegra** (imágenes sintéticas) | solo nuestro | **Base elegida** |
| **B. `android.media.FaceDetector` (API de la plataforma)** | Sí (en el sistema) | del SDK de Android | **+0** | bajo (bitmap RGB_565) | no | baja: solo rostro frontal, da punto medio de ojos y distancia interocular, sin contornos | No (clase de Android); se aísla tras una interfaz | del SDK; API antigua, sin novedades | **Localizador opcional**, siempre con confirmación y respaldo manual |
| C. ML Kit Face Detection **empaquetado** | Sí (modelo dentro del APK) | SDK de Google (términos de ML Kit) | + varios MB (*no medido*) | medio | incluido | buena: contornos y puntos | Parcial (se aísla) | Google | **No ahora**: dependencia nueva no resoluble ni verificable offline en este entorno; candidata futura |
| D. MediaPipe Face Landmarker | Sí (archivo `.task` en assets) | Apache-2.0 | + varios MB entre modelo y nativos (*no medido*) | medio-alto | **sí, incluido en assets** | muy buena: malla densa e iris | Parcial | Google | **No ahora**; mejor calidad futura para iris y piel |
| E. OpenCV para Android | Sí | Apache-2.0 | + decenas de MB por ABI sin recortar (*no medido*) | medio | cascadas Haar opcionales | media (Haar frontal) | No | comunidad | **Descartada**: desproporcionada para este uso |
| F. ML Kit/Play services «sin empaquetar» | **No** (descarga modelos) | — | pequeño | — | **sí, en ejecución** | — | — | — | **Descartada por incumplir offline** |

**Decisión propuesta (a aprobar):** sin dependencias nuevas. Pipeline **A + B opcional**: toda la lógica de regiones, calidad y estadística en `core:model` (puro, probado en JVM con imágenes sintéticas); un **localizador intercambiable** (`FaceLocator`) con dos implementaciones iniciales: (1) *guiada* — el usuario encuadra el rostro en un óvalo y confirma — y (2) *plataforma* — `android.media.FaceDetector` propone ojos/centro, que el usuario confirma o ajusta tocando los ojos y la línea del cabello. Si el localizador falla, se pide otra foto o ajuste manual; **nunca** se inventan regiones. C y D quedan como mejora futura que requeriría aprobar una dependencia y resolverla con red.

Limitación honesta: la calidad real de B en teléfonos distintos y la sensibilidad a la pose **no se pueden medir aquí** (no hay dispositivo); es validación pendiente de C3.5.

---

## 5. Modelo cromático personal (propuesta)

**Principio:** no se promete el color real de la piel. Una foto RGB con iluminación desconocida solo da una *medición aparente*. El modelo mantiene dimensiones independientes, cada una con valor, confianza y procedencia, y una clasificación derivada que puede ser parcial o indeterminada.

**Todos los umbrales de esta sección son parámetros iniciales *sin calibrar*:** no existe en el proyecto un conjunto de fotos etiquetadas, y no se inventará uno. Se fijan por razonamiento colorimétrico, se documentan con su motivo, se prueban por propiedades (monotonía, simetría, estabilidad, equidad entre tonos de piel sintéticos) y se declaran como pendientes de calibración con personas.

### 5.1 Entrada cromática (pipeline puro, sobre `Pixels` reducida)
1. **Imagen → Lab** (`ColorLab`, D65); separa luminosidad (L\*) de cromaticidad (a\*, b\*; LCh con C\* y h°).
2. **Regiones candidatas por geometría** (a partir de ojos/centro y escala del rostro): frente, mejilla izquierda, mejilla derecha, mandíbula (si visible), iris izquierdo/derecho, cabello (franja sobre la frente y laterales). Nada de labios, cejas, barba, sombras, reflejos ni fondo como sustituto de piel.
3. **Filtro de píxeles por región:** descarta brillos especulares (L\* saturado), sombras (L\* muy bajo respecto de la mediana), píxeles fuera del rango de piel del espacio YCbCr/Lab (proporciones iniciales: Cb 77–127, Cr 133–173, valores clásicos de la literatura de segmentación de piel) y valores atípicos por **mediana y desviación absoluta mediana (MAD)** iterativas. Una región con muy pocos píxeles útiles se **excluye y se documenta** con motivo.
4. **Estadística robusta por región:** mediana Lab, MAD, fracción utilizable, número de píxeles. Reduce ruido sin suavizar la imagen.
5. **Concordancia entre regiones:** ΔE entre frente y mejillas; si discrepan (sombra o luz lateral) la confianza baja.

### 5.2 Control de calidad de la foto (antes de analizar)
Reglas por medición, cada una con nivel `ADVERTENCIA` o `BLOQUEANTE` y mensaje accionable en español: resolución insuficiente; desenfoque (reutiliza `PhotoQuality.focusMeasure` en solo lectura); subexposición/sobreexposición (percentiles de L\* y fracción de píxeles recortados); **dominante de color** (desviación media de a\*, b\* de la imagen entera y de las zonas casi neutras visibles —esclera, fondo claro— respecto del origen); sombras fuertes (asimetría de L\* entre mitades del rostro); contraluz (rostro mucho más oscuro que el fondo); rostro parcialmente fuera de encuadre; superficie de piel insuficiente. **No se corrige en silencio una dominante:** se detecta, se baja la confianza o se pide otra foto. (Corrección por esclera o por referencia gris queda como mejora futura, no se promete.)

### 5.3 Dimensiones
| Dimensión | Medida | Clases | Notas |
|---|---|---|---|
| **Subtono** | índice continuo de calidez de la piel a partir del matiz Lab (h°) y de b\*−a\* relativos al rango de la imagen, combinado con evidencia declarada (oro/plata, voluntaria) con menor peso | cálido, neutro-cálido, neutro, neutro-frío, frío, **indeterminado** | nunca por un solo RGB; si la dominante es alta o las regiones discrepan → indeterminado |
| **Luminosidad** | L\* mediana de piel, cabello y ojos (escala 0–100) y **profundidad** global ponderada (piel 0.5, cabello 0.35, ojos 0.15, propuesta) | clara / media / profunda (global) | continua; las clases son solo etiquetas de lectura |
| **Saturación** | C\* de piel; C\* máximo entre cabello y ojos; **intensidad** global | baja / media / alta | depende del dato observado, no de etiquetas |
| **Contraste** | ΔL\* piel–cabello, piel–ojos, cabello–ojos; índice = máximo ponderado | bajo / medio / alto | se penaliza con iluminación no uniforme |
| **Cabello** | L\*, calidez, C\*, confianza; el usuario declara *natural / teñido / parcialmente teñido* | — | si es teñido, el color natural **no se asume** |
| **Ojos** | L\*, calidez, C\*, confianza | — | resolución insuficiente → se pide dato declarado o se **excluye** la dimensión |

Cada dimensión devuelve `valor`, `confianza (0..1)`, `procedencia` y `motivo` de la clasificación o de la exclusión.

### 5.4 Estaciones y subestaciones (interpretación derivada)
- **Familia:** calidez (subtono) × profundidad × intensidad × contraste → **Primavera** (cálida, clara o brillante), **Verano** (fría, clara o suave), **Otoño** (cálida, profunda o suave), **Invierno** (fría, profunda o brillante). Es una regla explícita y auditable, no una tabla de colores arbitraria.
- **Subestación** (cálida, fría, clara, profunda, suave, brillante): solo si la dimensión secundaria dominante supera a la siguiente por un margen mínimo; si no, queda en la familia. Nunca se fuerza.
- **Resultados posibles:** *estación probable*, *subestación probable*, *clasificación parcial* (por ejemplo, «cálida, estación por definir»), *indeterminada*. Con subtono neutro o evidencia contradictoria se devuelven las dos familias más cercanas con su margen.
- **Explicación:** cada resultado lleva las dimensiones y los márgenes que lo produjeron («subtono neutro-cálido con confianza 0.6; profundidad media; intensidad suave → Otoño suave probable»).
- Las reglas, los márgenes y las limitaciones se documentan en C3.1.

### 5.5 Paleta personal (generada, no copiada de una tabla)
La paleta se **calcula** a partir de las dimensiones: sectores de matiz según calidez, rangos de L\* según profundidad, rangos de C\* según intensidad y matices de acento a distancias angulares definidas respecto del subtono. Cada color sale con: RGB, HEX, Lab/LCh, **categoría** (neutro, principal, secundario, acento, precaución), **motivo**, **confianza**, y **relación con las dimensiones** que lo generaron; además, usos sugeridos (prenda superior, inferior, accesorio) y combinaciones propuestas. Los nombres se toman de `NamedColors` solo para mostrar.
- Un color fuera de la paleta **no es «prohibido»**: la categoría «precaución» es una sugerencia estética con su motivo (por ejemplo, alta intensidad con contraste personal bajo).
- Con clasificación parcial o indeterminada, la paleta se reduce a neutros y colores robustos, con confianza baja explícita, o no se genera.

### 5.6 Confianza
`confianza_dimensión = f(calidad de foto, píxeles útiles, concordancia entre regiones, evidencia declarada coincidente)`; `confianza_global` = mínimo ponderado de las dimensiones **usadas** (no se promedia lo excluido). Política (propuesta, mismo espíritu que C2): < 0.5 → sin clasificación («indeterminada»); 0.5–0.75 → provisional y gama reducida; ≥ 0.75 → completa. La confianza **no cambia** el valor medido: ensancha el margen, degrada la clase o la oculta.

---

## 6. Contratos (propuesta; se respetarán las convenciones del proyecto)

En `core:model` (paquete nuevo `app.stylemate.core.model.personalcolor`), sin Android, Room ni red:

- **`PersonalColorInput`**: `regions: List<RegionMeasurement>`, `quality: ImageQualityReport`, `declared: DeclaredTraits`, `capturedAt`. **No contiene píxeles ni imagen**: solo estadísticas.
- **`RegionMeasurement`**: `kind` (frente, mejilla I/D, mandíbula, iris I/D, cabello), `medianLab`, `madL/madA/madB`, `usableFraction`, `pixelCount`, `reliability`, `exclusion: RegionExclusion?` (con motivo).
- **`DeclaredTraits`**: cabello (natural/teñido/parcial, color declarado), ojos (color declarado), preferencia oro/plata, subtono declarado, todo opcional y con procedencia.
- **`PersonalColorResult`**: dimensiones (valor + confianza + procedencia + motivo), clasificación probable (familia, subestación, parcial/indeterminada, alternativas con margen), **paleta**, confianza global y por dimensión, regiones usadas y excluidas con motivos, limitaciones, datos faltantes, `algorithmVersion`.
- **`PersonalColorProfile`**: solo lo que el usuario decide conservar (derivado): dimensiones, clasificación, paleta, confianza, fecha, versión del algoritmo, datos declarados y correcciones confirmadas.
- **Procedencia por campo** reutilizando `Attr`: *detectado* = `Source.AI` (etiqueta existente para «automático»; C3 es visión clásica, no IA generativa, y la documentación lo aclara), *declarado/corregido* = `Source.USER` con `confirmedAt`, *no disponible* = `Source.UNKNOWN`. Para distinguir «declarado» de «corregido sobre lo detectado» el perfil guarda además el valor detectado original. Una corrección confirmada **prevalece** y un nuevo análisis automático **nunca** la sobrescribe (misma regla que ya cumple C1).
- **`FaceLocator`** (interfaz; la implementan `app`): devuelve geometría del rostro o falla con motivo.
- **`FaceRegionExtractor`** (puro): `Pixels` + geometría → `List<RegionMeasurement>`.
- **`PersonalColorAnalyzer`** (puro): `PersonalColorInput` → `PersonalColorResult`.

Sin ciclos: `model` no conoce `data` ni `app`; `data` guarda `PersonalColorProfile`; `app` orquesta captura → extractor → analizador → revisión → perfil.

---

## 7. Privacidad por diseño (obligatorio)

### 7.1 Ciclo de vida de la imagen
1. **Entrada:** cámara en memoria (`ImageCapture` con callback, sin archivo) o galería por flujo (`PickVisualMedia`, `openInputStream`, decodificación con submuestreo a ≤ 1024 px; el URI nunca se guarda).
2. **Procesamiento:** el `Bitmap`/`IntArray` vive en un objeto de sesión `FaceImageSession : AutoCloseable` que **no es serializable** y no se guarda en `SavedStateHandle`.
3. **Salida:** solo estadísticas por región (`RegionMeasurement`).
4. **Fin, cancelación o error:** `close()` reescribe el arreglo de píxeles con ceros y recicla el bitmap; se llama también al salir de la pantalla y en `onCleared`.

### 7.2 Prohibiciones (se verifican con pruebas, §8)
- No usar `PhotoStore`, su carpeta `staging`, `cacheDir` ni `filesDir` para la foto del rostro; no `FileProvider`; no Coil para mostrarla (se muestra el bitmap en memoria).
- No registrar píxeles, imágenes ni valores por píxel en logs; **ningún** `Log`/`println` en los paquetes de C3 que reciban imagen.
- No red: ningún import de red ni de clientes HTTP en `personalcolor` ni en el código de captura de C3.
- No entra en el armario ni en `photos/`; no entra en `.stylemate` (la imagen no existe en disco).
- Pantallas de captura y revisión con `FLAG_SECURE` (evita capturas de pantalla y miniatura en recientes).
- Sin telemetría ni entrenamiento.

### 7.3 Datos derivados y eliminación
Se guardan solo valores derivados y lo que el usuario confirme. **Eliminar perfil** borra la fila y todo lo derivado (y vacía caches en memoria). Cancelar el análisis descarta la sesión sin escribir nada. **Límite de lo demostrable en JVM:** la ausencia de archivos y de llamadas de red en Android se comprueba con pruebas estáticas y con Robolectric (antes/después de `filesDir` y `cacheDir`); la verificación en dispositivo (por ejemplo, inspección del almacenamiento tras un análisis real) queda *pendiente, no ejecutable aquí*.

---

## 8. Persistencia (C3.3)

- **Una tabla nueva** en la base actual (`personal_color_profile`), migración **aditiva 4→5** (`CREATE TABLE`, mismo patrón que 3→4), esquema `5.json` exportado, clave foránea al perfil de usuario con `ON DELETE CASCADE`. **No hay base nueva.**
- Columnas (propuesta): `profile_id` (PK/FK), `algorithm_version`, `analyzed_at`, dimensiones (valor, confianza, procedencia, valor detectado original para las corregidas), clasificación, `palette` (texto JSON versionado con `kotlinx-serialization`, ya presente), `declared` (JSON), `last_user_edit`.
- Repositorio: `PersonalColorRepository` con `save(result)` (respeta correcciones confirmadas), `applyUserCorrection`, `delete()`, `observe()`.
- **Respaldo `.stylemate`:** el perfil viajaría con la base. Es dato derivado del propio usuario, pero es sensible: decisión **D1** (§12).
- Pruebas: Robolectric para persistencia y borrado; `MigrationTest` instrumentada se compila pero **no se puede ejecutar aquí**.

---

## 9. Interfaz (C3.4)

Nueva sección «Color personal» en `ui/profile`: instrucciones visuales de captura, captura/selección, revisión de calidad con motivos, repetir/cancelar, resultado con explicación, paleta, correcciones y confirmación del perfil. **No** se integra con el generador; la paleta no se aplica a prendas.

---

## 10. Estructura de archivos propuesta

```
core/model/src/main/kotlin/app/stylemate/core/model/personalcolor/
    PersonalColorModels.kt        // Input, Result, Profile, dimensiones, paleta, procedencia
    FaceGeometry.kt               // geometría y regiones candidatas
    FaceRegionExtractor.kt        // Pixels + geometría → RegionMeasurement (robusto)
    ImageQualityAssessor.kt       // control de calidad
    PersonalColorAnalyzer.kt      // dimensiones, confianza, estación
    SeasonClassifier.kt           // reglas explícitas y explicación
    PaletteBuilder.kt             // paleta generada
core/model/src/test/.../personalcolor/   // pruebas unitarias, de propiedad y de privacidad estática
core/data/.../db/  PersonalColorEntity + DAO + migración 4→5   (C3.3)
core/data/.../repo/PersonalColorRepository.kt                   (C3.3)
app/.../personalcolor/  FaceLocators, FaceImageSession, capturas  (C3.2)
app/.../ui/profile/PersonalColor*.kt                            (C3.4)
docs/stylemate-ai/C3_PERSONAL_COLOR_ANALYSIS.md   (este documento, vivo)
```
Archivos existentes que **sí** se tocarían: solo `AppDatabase`/`Migrations`/DAO (C3.3, aditivo), `DataModule` (inyección), `ProfileScreen` (entrada a la sección, C3.4) y `PENDIENTES.md`. Nada de C1, C2 ni del generador.

---

## 11. Plan de pruebas y criterios de aceptación por fase

| Fase | Entregable | Criterios de aceptación verificables |
|---|---|---|
| **C3.1** Motor puro | modelos, extractor, calidad, analizador, estación, paleta | pruebas con **datos sintéticos** (rostros sintéticos con piel, cabello y ojos de Lab conocido) para: subtono cálido/frío/neutro/ambiguo; luminosidad y saturación bajas/medias/altas; contraste bajo/medio/alto; cabello teñido; ojos no disponibles; piel insuficiente; dominante; sobre/subexposición; ruido; confianza insuficiente; clasificación parcial/indeterminada; estaciones y subestaciones; paletas (rangos de L\*/C\*/h coherentes con las dimensiones); determinismo y orden; valores extremos, NaN e infinitos; correcciones manuales prevalecen; **equidad**: la misma configuración cromática relativa a distintas luminosidades de piel no cambia la calidad de clasificación más allá de una tolerancia; sin Android/Room/red (prueba estática) |
| **C3.2** Imagen local | captura en memoria, galería por flujo, localizadores, calidad, extracción, `FaceImageSession` | pruebas de privacidad: ningún archivo nuevo en `filesDir`/`cacheDir` tras analizar y tras cancelar (Robolectric); sesión cerrada ⇒ píxeles en cero; escaneo estático: sin `PhotoStore`, `FileProvider`, Coil, `Log`, red; sin permisos nuevos (manifiesto); cancelación libera. **No ejecutable aquí:** cámara real, `FaceDetector` real, rendimiento y memoria en teléfono |
| **C3.3** Persistencia | entidad, DAO, migración 4→5, repositorio | migración con Robolectric/Room testing donde sea posible; esquema `5.json`; correcciones confirmadas no se sobrescriben; borrar perfil elimina todo lo derivado; el respaldo no contiene imágenes. `MigrationTest` instrumentada: solo compila |
| **C3.4** UI | flujo completo | compila y se puede recorrer en pruebas de estado; textos que distinguen detectado/declarado/corregido; sin integración con el generador. **No ejecutable aquí:** recorrido visual en dispositivo |
| **C3.5** Validación | regresión y cierre | suite completa (`:core:model:test`, `:core:data:testDebugUnitTest`, `:app:assembleDebug`) sin reducir cobertura; C1/C2/generador con hashes intactos; tamaño de APK medido; documentación; dictamen con lo validado, parcial, pendiente y no ejecutable |

Regresión permanente en todas las fases: las 431 + 23 pruebas actuales, hashes de C1/C2/generador, ninguna referencia nueva de C2 fuera de su paquete, ninguna operación Git.

---

## 12. Decisiones que necesito de ti para entrar en C3.1

| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| **D1** | ¿El perfil derivado viaja en el respaldo `.stylemate`? | (a) sí, es dato derivado del propio usuario y se avisa; (b) no, se excluye del respaldo y no sobrevive a una restauración; (c) pregunta al exportar | (c) o (a) con aviso; (b) pierde el perfil en cada restauración |
| **D2** | Localizador de rostro | (a) guiado + `android.media.FaceDetector` con confirmación (sin dependencias); (b) aprobar una dependencia futura (ML Kit empaquetado o MediaPipe) | (a) ahora; (b) solo si C3.5 muestra que la calidad no alcanza |
| **D3** | Datos declarados voluntarios | ¿incluir preguntas opcionales de oro/plata, cabello natural/teñido y color de ojos declarado? (sin preguntas médicas ni de origen) | sí |
| **D4** | Taxonomía | 4 estaciones + 6 subestaciones (cálida, fría, clara, profunda, suave, brillante) con «parcial/indeterminada» | sí, como en §5.4 |
| **D5** | Calibración | no existe un conjunto etiquetado: ¿aceptas umbrales iniciales sin calibrar, declarados así, hasta una validación con personas? | sí, con la etiqueta «provisional» visible en la UI |

---

## 13. Limitaciones y riesgos (se mantendrán visibles en el producto)

- **La iluminación desconocida limita la exactitud:** no se mide el color real de la piel; se mide su apariencia en esa foto. Maquillaje, filtros, luces de color, balance de blancos de la cámara y compresión alteran el resultado; se detectan y bajan la confianza, no se corrigen.
- **Sin conjunto de calibración:** los umbrales son iniciales; el sistema debe presentarse como orientación estética provisional, nunca como diagnóstico.
- **Sesgo y equidad:** los umbrales basados en valores absolutos de L\* o C\* pueden favorecer algunas luminosidades; por eso la clasificación usa magnitudes *relativas* (contraste, calidez respecto de la imagen) y se prueba la equidad con rostros sintéticos de luminosidad variable. No sustituye una validación con personas diversas, que está **pendiente**.
- **El localizador de la plataforma** es limitado (frontal, sin contornos): se mitiga con confirmación del usuario y ajuste manual.
- **Privacidad en dispositivo:** lo demostrable aquí es estático/JVM/Robolectric; la inspección en teléfono real está pendiente.
- **No medido todavía:** tamaño de APK añadido (con la opción A+B se espera +0 bytes de bibliotecas; el APK debug actual pesa 28 266 256 bytes y se volverá a medir), memoria y tiempo de proceso (dependen de dispositivo).

---

## 14. Estado de C3.0

| Elemento | Estado |
|---|---|
| Inspección de arquitectura | Validado (lectura del código del repositorio) |
| Comparación de bibliotecas | Parcial: hechos de disponibilidad verificados; tamaños/calidad de terceros no medidos |
| Diseño de modelos, flujo y privacidad | Propuesta completa, a aprobar |
| Matriz de pruebas y criterios de aceptación | Propuesta completa, a aprobar |
| Código de C3 | No iniciado (por diseño) |


---

## 15. C3.1 — Motor Cromático Puro (entregada; pendiente de tu revisión)

Alcance ejecutado (único autorizado): modelos y contratos, dimensiones independientes, reglas, confianza, clasificación en estaciones y subestaciones, generación de paleta y pruebas con datos sintéticos. **No** hay captura, procesamiento de fotografías, persistencia, interfaz ni integración con el generador. Código solo en `core:model`, paquete `app.stylemate.core.model.personalcolor` (Kotlin puro).

### 15.1 Decisiones D1–D5 tal como las aprobaste

| # | Decisión | Estado | Efecto |
|---|---|---|---|
| D1 | Respaldo `.stylemate` | **Aprobado con condición** | El perfil cromático derivado se **excluye por defecto** del respaldo; al exportar la persona puede autorizar expresamente incluirlo. Nunca fotografías, miniaturas ni datos de imagen. Borrar el perfil borra todos los datos derivados. *Se implementa en C3.3; en C3.1 no hay persistencia (el modelo `PersonalColorProfile` no contiene imagen ni estadísticas por píxel).* |
| D2 | Captura guiada + `android.media.FaceDetector` como localizador opcional, con confirmación y corrección manual | Aprobado | C3.2. Detectar un rostro ≠ segmentar piel, cabello u ojos. Debe existir alternativa manual funcional. Sin dependencias nuevas. |
| D3 | Preferencias declaradas opcionales (oro/plata, cabello natural/teñido, color de ojos) | Aprobado | Implementado como `DeclaredTraits`: datos declarados, no mediciones; sin preguntas médicas, de origen ni de identidad. |
| D4 | Cuatro estaciones; comparar 6 vs 12 subestaciones antes de implementar | **Aprobado con revisión** | Comparación en §15.2. Se implementan **12**. Nunca se fuerza clasificación ni subclasificación. |
| D5 | Umbrales provisionales permitidos | Aprobado | Todo marcado `provisional = true`, con aviso en el resultado (`PERSONAL_COLOR_DISCLAIMER`). La interfaz (C3.4) deberá mostrarlo. |

### 15.2 Comparación de taxonomías: 6 vs 12 subestaciones (D4)

| Criterio | 6 subestaciones (modelo «claro/suave/profundo/brillante/cálido/frío» sin repetir por estación) | 12 subestaciones (3 por estación) |
|---|---|---|
| Correspondencia con las dimensiones medidas | Seis rasgos contra tres ejes (calidez, luminosidad, intensidad): cada rasgo aparece en dos estaciones y la subestación no determina la estación | Cada estación tiene tres rasgos vecinos; la subestación es *el rasgo que domina dentro de su estación*, que es exactamente lo que miden los ejes |
| Resolución | Gruesa: dos personas con paletas distintas caen en la misma etiqueta | Más fina; cada subestación corresponde a una región distinta del espacio calidez × profundidad × brillo |
| Riesgo de sobreajuste | Bajo | Mayor: 12 regiones con umbrales sin calibrar. **Mitigación implementada:** una subestación solo se emite con estación probable, confianza ≥ 0.60, los tres ejes disponibles, rasgo dominante ≥ 0.20 y margen ≥ 0.12 sobre el segundo; si no, se queda en la estación (nunca se fuerza) |
| Explicabilidad | «Eres Primavera clara» no dice por qué no «brillante» | La explicación nombra el rasgo dominante y el margen frente al segundo |
| Coste técnico | Menor | Mismo código: una función de rasgos por estación; el coste adicional es de pruebas (12 casos alcanzables, probados) |
| Efecto en la paleta | Paleta casi igual para varias personas | La paleta ya se genera de las dimensiones; la subestación solo la inclina (±luminosidad o ±croma), así que 12 no multiplica tablas |

**Recomendación e implementación: 12.** Es técnicamente justificable porque la subestación se deriva de los mismos ejes ya medidos y se protege con umbrales de evidencia; con 6 se perdería información que el motor sí tiene. Limitación: sin conjunto etiquetado no se puede afirmar que las 12 regiones se distingan en la práctica; por eso son «probables» y provisionales.

Taxonomía: Primavera (clara, cálida, brillante) · Verano (claro, frío, suave) · Otoño (suave, cálido, profundo) · Invierno (frío, profundo, brillante).

### 15.3 Contratos implementados

`PersonalColorInput(regions: List<RegionMeasurement>, quality: ImageQualityMetrics, declared: DeclaredTraits, corrections: UserCorrections, capturedAtMillis)` — **sin píxeles**: la extracción desde imagen es C3.2.
`PersonalColorResult`: `subtone`, `depth`, `intensity`, `contrast` (cada una `PersonalValue` con valor, confianza, procedencia `DETECTED/DECLARED/CORRECTED/UNAVAILABLE`, valor detectado conservado cuando hubo corrección y motivo cuando no está disponible), `indexes` (valores medidos −1…+1 / 0…1, que la confianza nunca altera), `skin/hair/eyes` (`FeatureReading`), `season` (`SeasonOutcome` con efectiva + `SeasonDetection`: tipo PROBABLE/PARCIAL/INDETERMINADA, candidatas con probabilidad, ejes resueltos, explicación), `palette`, `confidence` global, `confidenceByDimension`, regiones usadas/excluidas con motivo, `quality`, `limitations`, `missing`, `algorithmVersion = "c3.1-provisional-1"`, `provisional = true`, `disclaimer`.
`PersonalValue.asAttr(confirmedAt)` mapea a `Attr`/`Source` existentes: DETECTED→AI (automático; es visión clásica, no IA generativa), DECLARED y CORRECTED→USER, UNAVAILABLE→UNKNOWN. `PersonalColorProfile` conserva solo datos derivados y `corrections()` devuelve las correcciones confirmadas para pasarlas a cada nuevo análisis (nunca se sobrescriben).

### 15.4 Fórmulas y umbrales implementados (**todos provisionales y sin calibrar**)

- **Regiones.** Se descartan por: valores no válidos (NaN, infinito, fuera de rango), < 200 píxeles (iris < 30), fracción utilizable < 0.30, fiabilidad < 0.30, repetida, o discordante con el resto de la piel (ΔE76 > 12 respecto a la media; solo con ≥ 3 regiones). Orden canónico: el resultado no depende del orden de entrada.
- **Calidad** (`PersonalQualityPolicy`): por métrica advertencia/bloqueo — resolución 480/240 px; nitidez 0.30/0.15; sobreexposición 5 %/15 %; subexposición 8 %/20 %; dominante de color 4/10; sombra lateral 8/18; contraluz 20/35; encuadre 0.97/0.85; piel utilizable 12 %/5 %. Una métrica no medida se declara «no medida» (resta 3 %), no se inventa. Un bloqueo limita la confianza a 0.45 (resultado indeterminado, valores medidos conservados).
- **Calidez** (−1 frío … +1 cálido): matiz LCh de la piel respecto a 52° con semiancho 14° (cabello 58°/20°; iris por coseno respecto a 60°); pesos piel 0.60, cabello 0.15, ojos 0.10, metal declarado 0.15 (oro +0.8 / plata −0.8, confianza 0.6) y subtono declarado 0.20 (confianza 0.7). La dominante de color mide la incertidumbre del matiz de la piel (reduce hasta 60 % la confianza), no corrige. Cabello teñido: peso 0 (teñido) o 0.5 (parcial). Clases: ≥ 0.55 cálido, ≥ 0.20 neutro-cálido, (−0.20, 0.20) neutro, ≤ −0.20 neutro-frío, ≤ −0.55 frío; confianza < 0.5 ⇒ indeterminado.
- **Luminosidad** (0 clara … 1 profunda): L* ponderada piel 0.50 / cabello 0.35 / ojos 0.15; `(72 − L)/44`. Clases < 0.33 clara, > 0.66 profunda.
- **Saturación:** croma/escala por rasgo (piel 30, cabello 25, ojos 35), pesos 0.40/0.25/0.35. Clases < 0.35 baja, > 0.65 alta.
- **Contraste:** media ponderada de |ΔL*| piel–cabello (0.5), piel–ojos (0.3), cabello–ojos (0.2), dividida por 40. Clases < 0.33 bajo, > 0.66 alto.
- **Confianza por rasgo** = calidad × cobertura × concordancia × factor de rasgo (cabello 0.95, ojos 0.90, declarado 0.45); **global = mínimo de las dimensiones usadas** (las no disponibles no se promedian). < 0.5 indeterminado (sin paleta), 0.5–0.75 provisional (paleta reducida), ≥ 0.75 completo.
- **Estación:** calidez decide familia (|w| ≥ 0.20 y confianza ≥ 0.5); eje secundario = 0.65·claridad + 0.35·brillo (brillo = 0.6 saturación + 0.4 contraste), con signo invertido del brillo en la familia fría; margen mínimo 0.15; probabilidades por sigmoide (pendiente 4). Sin calidez resuelta ⇒ parcial o indeterminada; calidez sin eje secundario claro ⇒ parcial (familia).
- **Paleta generada** (no tabla fija): matiz por calidez (listas de matices cálidos/fríos), L* principal = 74 − 36·profundidad, croma = 22 + 48·saturación, separación de luminosidad = 6 + 14·contraste, neutros de bajo croma, 3 principales + 3 secundarios + 2 acentos + 2 de **precaución** (nunca «prohibido»; familia opuesta, luminosidad y croma contrarios al perfil), combinaciones sugeridas, metal sugerido (la preferencia declarada prevalece). Conversión LCh→sRGB con reducción de croma por gamut (conserva L* y matiz). Con confianza intermedia o sin subtono fiable la paleta es reducida.

### 15.5 Pruebas (JVM; datos sintéticos reproducibles; sin dispositivo)

70 pruebas nuevas: `PersonalColorEngineTest` 49, `PersonalPaletteTest` 16, `PersonalColorPurityTest` 5. Cubren subtono cálido/frío/neutro/intermedios/contradictorio, luminosidad, saturación y contraste en tres niveles, independencia de dimensiones, cabello teñido, ojos no disponibles/declarados, piel insuficiente, dominante de color, sobre/subexposición, ruido (región discordante), regiones inválidas/duplicadas, confianza insuficiente, clasificación parcial/indeterminada, las 12 subestaciones alcanzables y los casos de no-forzado, correcciones que prevalecen y que un nuevo análisis no sobrescribe, procedencia → `Attr`, **equidad** (misma configuración relativa a cuatro luminosidades: confianza dentro de ±0.05 y calidez idéntica), determinismo y orden (100 permutaciones), extremos NaN/∞, 600 entradas aleatorias (semilla fija) sin valores inválidos, paleta (rangos de luminosidad/croma/matiz, gamut, precauciones, reducida, metal) y pureza estática (sin Android/Room/red/`Log`/`println`/archivos/`PhotoStore`/aleatoriedad, sin referencias al motor C2).

### 15.6 Limitaciones de C3.1 (explícitas)

- Los umbrales y las referencias de matiz (52°, 14°, etc.) son **supuestos de diseño**, no calibrados con fotos reales; las pruebas verifican consistencia interna, no exactitud colorimétrica.
- Los colores de referencia de cabello/ojos declarados son aproximaciones sin origen medido; solo se usan sin medición, con confianza ≤ 0.45.
- No se corrige la iluminación: la dominante solo reduce confianza.
- Con L*absoluta, la luminosidad de piel profunda y clara cambia la clase (es lo que se mide); la equidad probada es que la **calidad de la lectura** no depende de la luminosidad.
- En el azul oscuro la reducción por gamut limita el croma (~25 a L* 28): «muy saturado» en la paleta de precaución es relativo al gamut sRGB.
- Nada de lo anterior se ha validado con personas ni en dispositivo.


---

## 16. C3.2 — Imagen local (entregada; pendiente de tu revisión)

Alcance ejecutado: píxeles en memoria → estadísticas por región y métricas de calidad → motor de C3.1. **No hay** persistencia, interfaz, integración con el generador ni cambios en Room, manifiesto o Gradle. La imagen del rostro nunca se escribe en disco, no se registra y no sale del dispositivo.

### 16.1 Qué se añadió

| Capa | Archivo | Función |
|---|---|---|
| `core:model` (puro) | `FaceGeometry.kt` | `FaceBox`, `FaceLocation` (caja + ojos opcionales + origen), `FaceLocator` (interfaz), `GuidedFrameLocator` (óvalo guía), ajuste manual `adjusted()`, geometría de regiones (frente, mejillas, mandíbula, cabello, iris) |
| | `FaceRegionExtractor.kt` | Píxeles → `RegionMeasurement`: filtro de píxel (piel por YCbCr, sin sombras L\*<12 ni brillos L\*>94 ni saturados), mediana en CIELAB, MAD, segunda pasada contra atípicos, fracción utilizable, fiabilidad (cabello e iris con tope 0.7; cabello casi igual a la piel ⇒ fiabilidad ≤ 0.2) |
| | `ImageQualityAssessor.kt` | Mide nitidez (reutiliza `PhotoQuality.focusMeasure`, sin modificarla), recortes alto/bajo, sombra lateral, contraluz, encuadre, piel utilizable y dominante de color; lo que no puede medir con honestidad es `null` («no medida») |
| | `FaceImageSession.kt` | Sesión en memoria, no serializable; `close()` pone a cero los píxeles; usar tras cerrar lanza error; `toString` no revela datos |
| `app` (Android) | `FaceImageDecoder.kt` | Galería por flujo (`openInputStream`, sin copia ni URI guardado), submuestreo a ≤ 1024 px, orientación EXIF, recicla el `Bitmap` |
| | `AndroidFaceDetectorLocator.kt` | Localizador opcional con `android.media.FaceDetector` (framework; sin dependencias, sin red, sin modelos descargados). Solo localiza |
| | `InMemoryFaceCapture.kt` | Captura CameraX por `OnImageCapturedCallback` (sin `OutputFileOptions`), cierra siempre el `ImageProxy` |

La alternativa manual funcional (D2) es `GuidedFrameLocator` + `FaceLocation.adjusted()`; la pantalla que la use llega en C3.4.

### 16.2 Parámetros provisionales nuevos

Piel YCbCr Cb 77–127 y Cr 133–173; sombra L\*<12; brillo L\*>94; atípicos > max(8, 2.5·dispersión) ΔE76; iris: anillo 0.4–1.0 del radio (radio = 0.085 × distancia de ojos); cabello/iris con fiabilidad máxima 0.7; nitidez normalizada con log10(1+energía) entre log10(5) y log10(81); recorte alto luma ≥ 245 y bajo ≤ 8; dominante: mediana a\*b\* de píxeles con croma < 18 **fuera de la caja del rostro** (si son < 2 % no se mide); proporciones de regiones y de la caja derivada del detector (ancho ≈ 2.38 y alto ≈ 3.33 veces la distancia de ojos). Ninguno está calibrado con fotografías reales.

### 16.3 Pruebas (JVM; imágenes sintéticas reproducibles, sin fotografías de nadie)

`FaceImagePipelineTest` (23) y 5 pruebas nuevas de `PersonalColorPurityTest`. Verifican: recuperación del color Lab conocido por región; cuatro perfiles sintéticos que llegan a su estación esperada **desde los píxeles**; cálido/frío; **equidad** (mismo perfil relativo a 4 luminosidades: subtono igual, confianza dentro de ±0.06, ninguna calidad insuficiente por el tono de piel); sin ojos/ojos declarados; cabello igual a la piel; cabello castaño no confundido con piel; robustez a ruido, reflejo especular y manchas; regiones/imagen fuera de rango; encuadre parcial; calidad (desenfoque, sobre/subexposición, sombra lateral, dominante medida y **no medida sin referencia neutra**, contraluz); determinismo; localizador y validaciones; **privacidad**: `close()` deja los píxeles en cero (también tras un error dentro de `use`), uso tras cerrar falla, la sesión no es serializable, ningún modelo de entrada/resultado/perfil contiene arreglos primitivos, analizar no modifica la imagen; inspección estática del código de la app (sin `Log`, archivos, `cacheDir`/`filesDir`, `PhotoStore`, `FileProvider`, Coil, red, `MediaStore`, `compress`, preferencias/DataStore, Room ni `SavedStateHandle`; captura por callback en memoria; sin ML Kit) y manifiesto sin permisos nuevos (solo los tres previos).

### 16.4 No ejecutable aquí (Pendiente)

`FaceDetector` real, cámara real, galería real, rendimiento y memoria en teléfono, y que ningún archivo aparezca en `filesDir`/`cacheDir` tras analizar o cancelar **medido en dispositivo** (aquí solo se prueba por inspección estática y por la sesión pura; no se escribió una prueba Robolectric del código Android de la app porque el módulo `app` no tiene esa infraestructura y añadirla sería un cambio de dependencias de prueba no autorizado).

### 16.5 Limitaciones de C3.2

- Todo se probó con rostros sintéticos de óvalos de color plano: no hay textura, vello, maquillaje, gafas, barba ni sombras reales. La extracción sobre fotografías reales **no está validada**.
- `FaceDetector` espera un rostro vertical y frontal y es poco fiable con luz difícil; por eso la caja es una propuesta que la persona debe confirmar o corregir.
- La dominante de color solo se estima si hay fondo o ropa casi neutros fuera del rostro; con fondo cromático queda «no medida» y no se corrige nada.
- El filtro YCbCr de piel es genérico y puede rechazar tonos extremos; el cabello castaño cae en ese rango (se distingue por su diferencia con la piel medida, no por color).
- El submuestreo a ≤ 1024 px reduce la resolución del iris; con poca resolución el iris se excluye y el color de ojos se declara.
- El `Bitmap` y los `IntArray` temporales los gestiona la máquina virtual: `close()` pone a cero el arreglo de la sesión, pero no hay garantía criptográfica de borrado de memoria.


---

## 17. C3.3 — Persistencia (entregada; pendiente de tu revisión)

Alcance ejecutado: guardar, leer y borrar el perfil cromático **derivado**; migración 4→5; respaldo con D1. **No hay** interfaz, ni el interruptor de «incluir en el respaldo» (llega en C3.4), ni integración con el generador. `DataModule` no se tocó (el repositorio se inyectará en C3.4).

### 17.1 Qué se añadió

- **Tabla `personal_color_profile`** (una fila, `id = "self"`): subtono, luminosidad, saturación, contraste, estación y subestación como texto `VALOR|PROCEDENCIA|CONFIANZA|DETECTADO` (solo nombres de enum y números; `PersonalColorCodec`), rasgos declarados, confianza global, versión del algoritmo, marca provisional, fecha, y los valores efectivos (índices y confianzas) con los que se generó la paleta. **No** guarda fotografía, miniatura, píxeles, estadísticas por región ni texto libre. Los textos de motivo (`reason`) no se guardan (son redacción de la interfaz). La **paleta no se guarda**: se regenera al leer, de forma idéntica (probado), desde los valores efectivos.
- **Room v5** (`exportSchema`, `schemas/…/5.json`): `MIGRATION_4_5` solo **CREA** la tabla (sentencia tomada de `5.json`); ninguna otra tabla cambió (verificado comparando 4.json y 5.json).
- **`PersonalColorRepository`**: `load/observe/save/deleteProfile/hasProfile/corrections`.
  - *Correcciones confirmadas no se sobrescriben:* si el guardado vigente tiene un campo `CORRECTED` y el perfil nuevo no lo conserva, `save` lanza `CorrectionOverwriteException` y **no escribe nada**. El camino previsto es analizar con `repo.corrections()`. Una corrección nueva y explícita sí cambia el valor.
  - *Fila ilegible* (corrupta o de un formato desconocido) ⇒ se trata como «sin perfil»; nunca se inventa un valor.
  - *Borrar:* `deleteProfile()` elimina la fila y **purga físicamente** el archivo (`wal_checkpoint(TRUNCATE)` + `VACUUM` + checkpoint). Se prueba que un marcador único presente antes del borrado ya no aparece en el archivo `.db` ni en el WAL después.
- **Respaldo `.stylemate` y D1** (`BackupManager.export(target, includePersonalColor = false)`):
  - Por defecto el perfil se **excluye**: se trabaja sobre una copia temporal (en `cacheDir`) en la que se borran las filas y se hace `VACUUM`, se exporta esa copia y se **sobrescribe con ceros y elimina siempre** al terminar (también si falla). La base viva no se toca.
  - Con `includePersonalColor = true` (autorización expresa de la persona) se incluye.
  - El manifiesto lleva `includesPersonalColor` y `dbVersion = 5`. Los respaldos v4 y los que no llevan perfil se aceptan al restaurar; los de versión > 5 se rechazan.
  - Nunca hay imágenes del rostro (no existen en disco): el ZIP solo contiene `manifest.json`, `stylemate.db` y las fotos del armario, que no cambian.

### 17.2 Pruebas

- `core:model`: `PersonalColorCodecTest` (5): vuelta exacta de todas las combinaciones, formato textual, 12 textos ilegibles ⇒ `null`, rasgos declarados, y que el resultado expone los valores efectivos y la paleta se regenera igual.
- `core:data` (Robolectric, archivo real): `PersonalColorPersistenceTest` (13): ida y vuelta con paleta, perfil indeterminado sin paleta, una sola fila, correcciones (rechazo, camino correcto, corrección explícita), fila ilegible, esquema sin BLOB ni columnas de imagen, **borrado con purga física**, **migración 4→5 con base v4 real** (datos previos intactos, esquema validado por Room), 5.json = 4.json + una tabla, **respaldo por defecto sin perfil ni restos** (filas = 0 y sin el marcador en los bytes), respaldo con autorización (1 fila), copia temporal eliminada, ZIP sin imágenes, restauración de un respaldo sin perfil y de uno antiguo v4, y que borrar el perfil no toca las fotos del armario.
- `androidTest/MigrationTest`: se añadió `migra_4_a_5…`; **solo compila** (no hay dispositivo).
- **Pruebas existentes reparadas por una causa justificada (subió la versión de la base):** en `C1ValidationTest`, tres afirmaciones que fijaban la versión 4 pasan a 5 (versión de la base tras migrar, hash de identidad contra `5.json`, `dbVersion` del manifiesto) y el respaldo «de versión más nueva» usa ahora 6. No se debilitó ninguna prueba: las migraciones v3→v4→v5 siguen verificándose.

### 17.3 Limitaciones y pendientes de C3.3

- La copia temporal del respaldo por defecto contiene, durante milisegundos, la base completa **antes** de borrar el perfil, en el almacenamiento privado de la app; se sobrescribe con ceros y se elimina, pero el almacenamiento flash no garantiza el borrado físico de los bloques. Una alternativa (base separada que nunca entra en el respaldo) evitaría esa copia, pero se apartaba del plan aprobado de migración 4→5.
- El `VACUUM` del borrado reescribe toda la base (puede tardar con bases grandes). Medido solo con bases de prueba pequeñas; no medido en teléfono.
- «Borrado seguro» se verificó en el archivo de la base y el WAL en pruebas JVM; no se verificó en dispositivo ni en el almacenamiento subyacente.
- Restaurar un respaldo reemplaza la base completa: si el respaldo no incluye perfil, el perfil actual desaparece (es el comportamiento general de restaurar).
- El interruptor de exportación, el flujo de borrado y la inyección del repositorio son de C3.4. La migración con `MigrationTestHelper` y la apertura real en teléfono (instalar sobre la versión anterior) siguen **pendientes / no ejecutables aquí**.

---

## 18. C3.4 — Interfaz del flujo completo (sin integrar el generador)

**Estado: ejecutada y entregada para revisión. Validado por JVM/compilación/inspección estática; la interfaz NO se ha visto ni usado en un dispositivo.**

### Flujo
`Perfil → «Abrir mi color personal»` → INTRO (privacidad, aviso «no es diagnóstico», perfil guardado y «Borrar mi perfil de color») → SOURCE (cámara / galería, consejos de foto) → LOCATE (foto solo en memoria con marco; «Detectar rostro» opcional, «Marco centrado», flechas y ± para ajuste manual; «Confirmar y descartar la foto») → TRAITS (rasgos declarados D3, opcionales) → RESULT (estación, subestación, confianza, dimensiones, paleta, calidad de foto, zonas excluidas, limitaciones; guardar sin foto; corregir; quitar correcciones; descartar).

### Piezas
- `core:model` (puro, probado en JVM): `PersonalColorFlow`/`PersonalColorFlowState` (máquina de estados sin imagen: tras confirmar el rostro solo quedan **estadísticas**) y `PersonalColorTexts`/`PersonalColorSummary` (textos que distinguen *detectado automáticamente / declarado por ti / corregido por ti / no disponible*, con aviso «provisional» y limitaciones siempre presentes).
- `FaceImageSession.withPixels` (solo lectura, falla si está cerrada) para dibujar la vista previa.
- `app/.../ui/personalcolor/`: `PersonalColorViewModel` (única dueña de la `FaceImageSession`; se cierra al confirmar, cancelar, volver atrás, pasar a segundo plano `ON_STOP` y en `onCleared`; nunca en `SavedStateHandle`/`Bundle`), `PersonalColorScreen` (con `FLAG_SECURE` mientras está abierta, restaurado al salir; vista previa = copia `Bitmap` en memoria reciclada al terminar; sin Coil), `FaceCaptureCamera` (cámara frontal por defecto, captura en memoria con `InMemoryFaceCapture`).
- Inyección: `DataModule.personalColor(db)` (`@Provides @Singleton`). Ruta `personalColor` en `AppRoot`; botón en `ProfileScreen`.
- Respaldo (D1): interruptor «Incluir mi perfil de color personal en este respaldo», **apagado por defecto**, vale para **una** exportación (se vuelve a apagar al terminar) y se pasa a `BackupManager.export(target, includePersonalColor)`.
- Borrado: «Borrar mi perfil de color» con confirmación → `PersonalColorRepository.deleteProfile()` (borrado + checkpoint + VACUUM).
- `PersonalColorRepository.save(profile, clearingCorrections = false)`: parámetro nuevo; solo la acción explícita «Quitar mis correcciones» permite guardar sin ellas. Sin él, el comportamiento y las pruebas de C3.3 no cambian.

### Decisiones tomadas en C3.4
- Al pasar a segundo plano durante la captura se descarta la foto y se vuelve a SOURCE (privacidad sobre comodidad).
- Una vez medido el rostro **no se puede volver a la foto** (ya no existe): «Atrás» desde los rasgos regresa a elegir foto.
- No se guarda un resultado indeterminado sin correcciones.
- La estación corregida e incompatible con una subestación corregida posterior se descarta (la subestación manda).

### Pruebas (JVM / estáticas)
`PersonalColorFlowTest` (13: recorrido, ausencia de arreglos de píxeles en el estado, recálculo al declarar, acumulación/limpieza de correcciones, no guardar indeterminado, atrás, descartar, textos por procedencia, aviso provisional) y `PersonalColorUiPrivacyTest` (9: sin Log/File/cache/PhotoStore/Coil/red/MediaStore/compress/prefs/Bundle en la UI, `FLAG_SECURE`, cierre de sesión en todos los caminos, reciclado, captura en memoria, permisos sin cambios, respaldo desactivado por defecto, el generador no referencia C3).

### Limitaciones / no ejecutable aquí
Recorrido visual, cámara real, `FaceDetector`, rendimiento, memoria, `FLAG_SECURE` efectivo en «recientes», rotación de pantalla y ausencia de archivos tras cancelar **no se han ejecutado en dispositivo**. No hay pruebas de UI (sin infraestructura en `app`). Accesibilidad (TalkBack) sin revisar. El ajuste manual es por botones (no arrastre).

---

## 19. C3.5 — Validación y cierre (hasta donde es posible sin dispositivo)

**Estado: parcial.** Validado en JVM; **pendiente en dispositivo y con fotografías reales**. C3 no se da por cerrado hasta completar la lista de §19.3.

### 19.1 Regresión completa (ejecutada)
`:core:model:test` 558 / 0 · `:core:data:testDebugUnitTest` (Robolectric offline) 36 / 0 · `:app:assembleDebug` OK (28,266,374 B, +59 B sobre la línea base 28,266,315 B de antes de C3) · `:core:data:compileDebugAndroidTestKotlin` OK. md5 de los 5 archivos congelados de C1/C2 sin cambios. Sin cambios en Gradle/`.toml`, sin permisos ni dependencias nuevas, el generador no referencia C3.

### 19.2 Sensibilidad medida en rostros SINTÉTICOS (`PersonalColorSensitivityTest`)
4 perfiles (primavera, verano, otoño, invierno) × 9 variaciones (exposición 0.8–1.2; dominante de color ±6 en a* y b*) = 36 casos. Tabla completa en `core/model/build/c3_sensitivity.txt` (se regenera al correr la prueba).
- **Estación igual a la de referencia: 25/36.** En los 11 restantes el resultado pasó a **«indeterminada»**; **ningún caso cambió a otra estación** (0 cambios con confianza alta y calidad no bloqueada).
- Casos que pasaron a indeterminada: primavera con exposición 0.8; verano e invierno con las 4 variaciones de dominante; otoño con exposición 1.1 y 1.2.
- **Hallazgo a revisar:** la confianza global no refleja esa inestabilidad (se mantiene en 0.64–0.74 aunque la estación pase a indeterminada). El motor no fuerza una estación (comportamiento deseado), pero la cifra de confianza por sí sola no avisa de la fragilidad. No se cambió nada: sería recalibrar umbrales sin datos reales.
- Ningún caso alcanzó confianza «alta» (siempre ≤ 0.74, nivel provisional): coherente con D5.
- **Alcance de esta medición:** colores conocidos por construcción, sin piel real, sin iluminación real, sin balance de blancos de cámara. **No es una medida de precisión.**

### 19.3 Pendiente / no ejecutable aquí (lista de verificación en dispositivo)
1. Instalar sobre una versión con base v4 y comprobar que abre y migra a v5.
2. Recorrido completo: perfil → color personal → cámara frontal/trasera → galería → marco → confirmar → rasgos → resultado → guardar → reabrir.
3. Permiso de cámara concedido/denegado; alternativa de galería.
4. `FaceDetector`: con rostro, sin rostro, varios rostros, rostro de perfil; ajuste manual con botones.
5. Foto de galería grande y con rotación EXIF.
6. `FLAG_SECURE`: la captura de pantalla debe bloquearse y la miniatura en «recientes» salir en blanco; al salir del flujo vuelven a permitirse.
7. Pasar a segundo plano durante el marco: la foto se descarta; rotar pantalla; matar la app.
8. Tras cancelar/confirmar/guardar: no queda ningún archivo de imagen (revisar `cache/`, `files/`, MediaStore) ni en el respaldo.
9. Exportar respaldo con el interruptor apagado (sin perfil) y encendido (con perfil, sin fotos); restaurar ambos; borrar el perfil y revisar que no quede rastro.
10. Memoria y tiempo de análisis en un teléfono modesto; TalkBack; tamaños de fuente grandes; modo oscuro.
11. **Calibración:** fotografías reales etiquetadas por una persona experta (con consentimiento) para decidir si los umbrales dejan de ser provisionales. Sin ese conjunto, `provisional = true` se mantiene (D5).
12. Revisar con una persona que no sea quien programó la redacción de los textos y el aviso «provisional».
