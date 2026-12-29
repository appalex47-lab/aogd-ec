# StyleMate AI — P2.2 · Guía definitiva de validación Android del maniquí 3D (revisión 2, tras auditoría)

Esta guía está escrita para una persona que **nunca ha usado ADB ni Perfetto**: cada paso dice dónde escribirlo y qué debe pasar. Es solo documentación: no cambia código, recursos, dependencias ni configuración, y **no declara validado ningún comportamiento**. Todo lo que dice «esperado» es una hipótesis hasta que lo midas en tu teléfono.

**Qué se prueba:** el APK `stylemate-android/dist/StyleMate-debug.apk` (compilación *debug*, paquete `app.stylemate.ai`). Al ser *debug*, el rendimiento medido es conservador.

**Qué ya está verificado y NO se repite aquí:** la geometría, las 12 variantes (4 complexiones × 3 siluetas) y las 200 pruebas automáticas. Lo que **nunca se ha ejecutado** es Filament en un teléfono: carga, iluminación, sombra, gestos, rendimiento, memoria y ciclo de vida.

---

## 0. Cómo leer esta guía

- 📱 = se hace en el teléfono. 💻 = se escribe en la computadora.
- «Terminal» = en **Windows**, *PowerShell*; en **Mac/Linux**, *Terminal*. Cuando un comando difiere, aparecen dos bloques rotulados **Mac/Linux** y **Windows (PowerShell)**.
- Lo que va entre `<...>` lo reemplazas tú. Lo demás se copia tal cual.
- **Convención de certeza** (obligatoria al llenar resultados):
  - **[ESPERADO – NO PROBADO]**: comportamiento deducido de leer el código o de cálculos. Es una hipótesis, no un resultado. Si el teléfono muestra otra cosa, repórtalo tal cual, sin «corregirlo».
  - **[PROPUESTO]**: umbral inventado para esta validación; el proyecto no lo había fijado. Puede ajustarse después de ver datos.
  - **[MEDIDO]**: lo que tú midas con un instrumento. **[ESTIMADO]**: lo que juzgues a ojo.
- Si algo falla, no lo arregles ni lo repitas diez veces: anota qué pasó, guarda captura/video y sigue.

### 0.1 Correspondencia con los 12 apartados solicitados

| # solicitado | Apartado | Dónde está en esta guía |
|---|---|---|
| 1 | Requisitos previos | §1 |
| 2 | Preparación ADB | §2 |
| 3 | Instalación del APK | §3 |
| 4 | Pruebas funcionales | §4, §5 (12 variantes) y §6 (rotación, zoom) |
| 5 | Pruebas visuales | §7 |
| 6 | Pruebas de rendimiento | §8 |
| 7 | Pruebas de memoria | §9 |
| 8 | Pruebas de estabilidad | §10 |
| 9 | Comandos reproducibles | §11 (resumen) y los bloques de cada sección |
| 10 | Matriz de resultados | §12 (y §7.3 para la visual) |
| 11 | Evidencias a entregar | §13 (y §2.3 privacidad) |
| 12 | Criterios de aprobación/observación/rechazo | §14 (detalle en §4.1, §6.4, §7.4, §8.5, §9.4) |

Además: **§2.3** privacidad, **§6.0** riesgo conocido de zoom, **§15** limitaciones.

---

## 1. Requisitos previos

| Necesitas | Detalle |
|---|---|
| Teléfono Android | Android 9 o superior. **Android 12 o superior recomendado** (permite FrameTimeline). Con Android 9–11 solo hay el método A (§8.2). |
| Cable USB **de datos** | Muchos cables baratos solo cargan; si no detecta el teléfono, cambia de cable. |
| Computadora | Windows, Mac o Linux, con **Chrome o Edge** (para Perfetto). |
| Carga | Más de 50 % de batería; **ahorro de batería apagado**. |
| Python 3 | Para los 3 scripts de la guía (autoprueba y análisis de FPS en §8.2; memoria en §9.3). Descarga en python.org. Comprobar: Windows `python --version` (si no responde, `py --version`); Mac/Linux `python3 --version`. En lo siguiente se escribe `python`; en Mac/Linux usa `python3`. |
| Carpeta de trabajo | `P22_resultados` en el escritorio. Todo lo que generes va ahí. |
| No molestar | Activa **No molestar** (sin notificaciones emergentes) durante todas las pruebas: evita interrupciones y que aparezcan datos personales en capturas y videos. |

### 1.1 Activar depuración USB 📱
1. Ajustes → *Acerca del teléfono* → toca **7 veces** *Número de compilación*.
2. Ajustes → *Sistema* → *Opciones de desarrollador* (en algunas marcas, *Ajustes adicionales*).
3. Activa **Depuración USB** y **Permanecer activo**.

### 1.2 Instalar ADB 💻
ADB es el programa que permite a la computadora hablar con el teléfono.
1. Busca «SDK Platform-Tools» en developer.android.com y descárgalo.
2. Descomprime en el escritorio: queda una carpeta `platform-tools`. Copia dentro `StyleMate-debug.apk` y crea ahí mismo la carpeta `P22_resultados`.
3. Abre la terminal **dentro de esa carpeta**:
   - Windows: abre la carpeta, clic en la barra de direcciones, escribe `powershell` y Enter.
   - Mac/Linux: en Terminal escribe `cd ` (con espacio), arrastra la carpeta a la ventana y Enter.
4. Escribe `adb` como `.\adb` en Windows y `./adb` en Mac/Linux (abajo se escribe `adb` por brevedad). Si prefieres, añade la carpeta al PATH.

---

## 2. Preparación ADB (una vez)

Conecta el teléfono. En el teléfono aparece «¿Permitir depuración USB?»: *Permitir siempre*.

```
adb devices
```
**Esperado:** una línea con un código y la palabra `device`. Si dice `unauthorized`, acepta el aviso del teléfono; si no aparece nada, cambia de cable o puerto. (Esa línea muestra el **número de serie**: no lo incluyas en capturas que envíes; ver §2.3.)

### 2.1 Datos del dispositivo (anótalos en la plantilla, §12)

Mac/Linux:
```
adb shell getprop ro.product.model
adb shell getprop ro.build.version.release
adb shell getprop ro.build.version.sdk
adb shell wm size
adb shell wm density
adb shell dumpsys display | grep -iE "refreshRate|fps="
adb shell dumpsys battery | grep -E "level|temperature"
```
Windows (PowerShell): igual, pero las dos últimas líneas son
```
adb shell dumpsys display | Select-String -Pattern "refreshRate|fps="
adb shell dumpsys battery | Select-String -Pattern "level|temperature"
```
- `temperature` está en décimas de grado (310 = 31.0 °C). Mídela **antes y después** del bloque de rendimiento.
- **Frecuencia de pantalla:** anota 60, 90 o 120 Hz (Ajustes → Pantalla). Fija la más alta disponible y anota cuál fue; muchos teléfonos la bajan solos.
- Pantalla encendida durante las pruebas: `adb shell svc power stayon usb` (al final: `adb shell svc power stayon false`).
- Brillo medio fijo, otras apps cerradas, sin grabar pantalla mientras mides rendimiento.

### 2.2 Cómo guardar la salida de un comando en un archivo (Windows y Mac/Linux)
En esta guía se usa `> archivo` en Mac/Linux. **En Windows PowerShell 5 el `>` guarda en UTF‑16 y rompe los filtros**; por eso en Windows se escribe el comando dentro de `cmd /c "..."`, que guarda texto plano:
```
cmd /c "adb shell dumpsys meminfo app.stylemate.ai > P22_resultados\mem_ETIQUETA.txt"
```
(Los scripts de la guía también detectan y leen UTF‑16, pero evita el problema.) Para volcar con filtro en PowerShell se usa `| Out-File -Encoding ascii archivo`.

### 2.3 Privacidad y sanitización de la evidencia (léelo antes de enviar nada)
Los archivos de diagnóstico pueden contener datos personales tuyos o de otras apps.
- **Registro (`logcat`)**: el completo incluye líneas de **todas** las apps (a veces texto de notificaciones). **No envíes `logcat_completo.txt`.** Envía solo `errores.txt` (ver §4) y, antes de enviarlo, ábrelo y borra las líneas que no sean de `app.stylemate.ai`, `filament`, `gltfio`, `AndroidRuntime`, `ANR` o `DEBUG`/`libc` de nuestro proceso. Conserva el completo solo en tu computadora.
- **Trazas Perfetto (`.pftrace`)**: incluyen los **nombres de todas las apps y procesos** que corrían y su actividad. Antes de grabar, cierra las demás apps. Por defecto **no envíes la traza**: envía las capturas de las 5 consultas SQL de §8.3. Si te piden la traza, envíala solo por un canal privado.
- **Capturas y videos**: con **No molestar** activo, sin barra de notificaciones desplegada. Si la pantalla muestra **fotos de tu ropa o datos personales** (miniaturas del diálogo, nombres), recórtalas o usa prendas de prueba. Recorta la hora y el nombre de red si aparecen.
- **Número de serie** (`adb devices`), IMEI o cuenta de Google: no los incluyas.
- `mem_*.txt` y los archivos de FPS solo contienen datos de nuestra app y de SurfaceFlinger; son seguros.
- Perfetto en el navegador procesa el archivo en tu propia computadora; no se sube a ningún servidor.

---

## 3. Instalación del APK (prueba F1)

```
adb install -r StyleMate-debug.apk
```
**Esperado:** `Success`. Abre la app 📱. Si dice `INSTALL_FAILED_...`, copia el mensaje completo en la plantilla. Alternativa sin ADB: copia el APK al teléfono y ábrelo (acepta «fuentes desconocidas»).

Versión instalada:
- Mac/Linux: `adb shell dumpsys package app.stylemate.ai | grep -E "versionName|firstInstallTime"`
- Windows: `adb shell dumpsys package app.stylemate.ai | Select-String -Pattern "versionName|firstInstallTime"`

**Si el guardarropa está vacío**, el botón «Ver en maniquí» puede no aparecer: agrega una prenda superior y una inferior (el visor 3D no muestra ropa; eso es P3).

---

## 4. Pruebas funcionales

### 4.0 Registro de errores (déjalo corriendo en una segunda terminal durante TODAS las pruebas)
Mac/Linux:
```
adb logcat -c
adb logcat -v threadtime > P22_resultados/logcat_completo.txt
```
Windows (PowerShell):
```
adb logcat -c
cmd /c "adb logcat -v threadtime > P22_resultados\logcat_completo.txt"
```
Detén con **Ctrl+C** al terminar. Archivo filtrado para enviar (revísalo según §2.3):
- Mac/Linux: `grep -iE "FATAL EXCEPTION|AndroidRuntime|ANR in|OutOfMemory|filament|gltfio|stylemate|SIGSEGV|Fatal signal" P22_resultados/logcat_completo.txt > P22_resultados/errores.txt`
- Windows: `Select-String -Path P22_resultados\logcat_completo.txt -Pattern "FATAL EXCEPTION|AndroidRuntime|ANR in|OutOfMemory|filament|gltfio|stylemate|SIGSEGV|Fatal signal" | ForEach-Object { $_.Line } | Out-File -Encoding ascii P22_resultados\errores.txt`

### 4.0.1 Capturas y video
- Captura (igual en todos los sistemas):
  ```
  adb shell screencap -p /sdcard/c.png
  adb pull /sdcard/c.png P22_resultados/NOMBRE.png
  ```
- Video: la grabadora del teléfono, o `adb shell screenrecord --time-limit 60 /sdcard/v.mp4` y `adb pull /sdcard/v.mp4 P22_resultados/NOMBRE.mp4` (máx. 180 s). **No grabes video mientras mides FPS ni memoria.**

### 4.0.2 Ruta hasta el visor (F2)
Dos entradas equivalentes:
- Pestaña de outfits guardados → botón **«Ver en maniquí»**.
- Pestaña *Crear* → generar un outfit → **«Ver en maniquí»**.

Se abre «Así se vería tu outfit». Abajo, sobre el botón *Cerrar*, está **«Maniquí 3D (prueba)»**; tócalo. Para volver: **«Volver al maniquí con prendas»**. Con el 3D activo hay fichas *Complexión* (Delgada/Media/Atlética/Robusta), *Silueta* (Neutra/Masculina/Femenina) y el control **«Altura visual»**.

| ID | Prueba | Pasos | Esperado [ESPERADO – NO PROBADO] | Es error si… | Evidencia |
|---|---|---|---|---|---|
| F1 | Instalación | §3 | `Success`, la app abre | falla o cierra al abrir | salida del comando |
| F2 | Acceso | Llega al diálogo, toca «Maniquí 3D (prueba)» | El botón existe y la vista cambia | no hay botón, no responde o cierra | captura del diálogo y del visor |
| F3 | Carga inicial | Primera vez tras abrir la app en frío (4.1) | «Preparando el maniquí…» y luego la figura | blanco/negro tras 10 s, carga eterna, cierre | tiempos + captura |
| F4 | Vistas | Frontal sin tocar; gira a ambos lados | Frontal por defecto, cuerpo completo con aire arriba y abajo, cabeza lisa sin rasgos | recorte de pies/cabeza, figura deforme o desplazada | capturas frontal, izq., der. |
| F5 | Rotación y límites | §6 | Sigue al dedo, tope a cada lado, no se ve la espalda | pasa del tope, salta al soltar, se ve la espalda | capturas en topes + video |
| F6 | Zoom | §6 (leer antes §6.0) | Acerca y aleja con límites; doble toque restablece | zoom ilimitado, figura que desaparece, **cierre de la app** | capturas mín./máx. + logcat |
| F7 | Complexiones y siluetas | §5 | 12 variantes distintas | a medio cargar, figura doble, no cambia | 12 capturas |
| F8 | Visual | §7 | Matriz con notas | ver matriz | capturas por fila |

### 4.1 Medir tiempos (carga inicial frente a cambio de complexión)
- **T_inicial:** desde que tocas «Maniquí 3D (prueba)» hasta que se ve la figura, **en frío**. Para repetir en frío: `adb shell am force-stop app.stylemate.ai`, abre la app, llega al visor. **3 veces.**
- **T_cambio:** desde que tocas una ficha de complexión hasta que se ve la figura nueva (ya con el visor abierto). **10 veces** alternando fichas.
- Método: graba con la grabadora del teléfono y avanza el video cuadro por cuadro (VLC: tecla `E`; en Mac, *Fotos*); resta el instante del toque al de la figura. Alternativa: cronómetro [ESTIMADO ±0.5 s]. Grabar añade carga: no uses estos tiempos como cifra de rendimiento fina.
- Umbrales [PROPUESTO]. **T_inicial** (los 3 intentos): Aprobado si los 3 son ≤ 3 s; Observación si alguno está entre 3 y 6 s y ninguno pasa de 6 s; Rechazo si alguno pasa de 6 s, termina en blanco o cierra la app. **T_cambio** (los 10 intentos): Aprobado si la mediana es ≤ 1.5 s y el máximo ≤ 3 s; Observación si la mediana está entre 1.5 y 3 s, o el máximo entre 3 y 6 s; Rechazo si la mediana pasa de 3 s, el máximo de 6 s, o una ficha no cambia la figura.
- Reporta mínimo, mediana y máximo, indicando que son [MEDIDO] por video o [ESTIMADO] por cronómetro.

---

## 5. Prueba F7 — Cuatro complexiones y tres siluetas

Las **12 combinaciones**. La altura queda en el valor central.
1. Silueta **Neutra**: toca cada complexión, espera a que desaparezca «Preparando el maniquí…» y captura. Repite con Masculina y Femenina.
2. Nombres: `F7_Neutra_Delgada.png`, `F7_Neutra_Media.png`… (12), con el **mismo encuadre** (sin zoom ni giro).
3. **Estrés:** toca fichas lo más rápido posible durante 20 s (30 o más cambios). Espera 5 s.
4. Mueve «Altura visual» de un extremo al otro, suelta; repite 3 veces.

**Esperado [ESPERADO – NO PROBADO]:** 12 variantes distinguibles (Delgada más fina, Robusta más ancha, Atlética con hombros marcados, Masculina más ancha de hombros, Femenina con caderas más amplias); tras el estrés, la figura corresponde a las fichas seleccionadas.
**Error:** una ficha no cambia nada, figura a medio cargar, figura doble, congelación > 3 s, cierre.

---

## 6. Pruebas F5 y F6 — Rotación, cámara y zoom

**Gestos [diseño según el código, no probado]:** un dedo horizontal = rota (0.25° por píxel); pellizco = zoom; con zoom > 1.05× un dedo vertical = desplaza arriba/abajo; **doble toque** = restablece. Límites de diseño: **±35°** y zoom **0.85×–2.6×**.

### 6.0 Riesgo conocido por análisis de código — CORREGIDO en el APK nuevo, NO probado en teléfono — LEER ANTES DE F6
**Actualización:** el APK entregado después de esta guía incluye una corrección (`clampPan` fuerza el límite a 0 cuando el zoom es menor que 1). La hipótesis de abajo describe el defecto del APK anterior; con el APK nuevo el esperado es **que no se cierre**, y eso sigue siendo [ESPERADO – NO PROBADO]: confírmalo con este mismo procedimiento. Si se cierra igual, reporta el registro.

Al leer el código del visor se observó que, con zoom menor que 1×, el cálculo del límite de desplazamiento vertical produce un rango vacío (límite negativo) y la función de acotado de Kotlin lanza `IllegalArgumentException` («Cannot coerce value to an empty range»). Si eso se ejecuta en el gesto de pellizco, **la app podría cerrarse al alejar por debajo de ≈0.97×**, es decir, antes de llegar al mínimo de diseño de 0.85×.
- Esto es una **hipótesis** derivada de leer el código; no se ejecutó y no se modificó nada.
- **Procedimiento:** con `logcat` corriendo (§4.0), la **primera** vez que alejes (Z1), hazlo con un solo pellizco lento. Si la app se cierra: anota la hora, guarda `errores.txt` (debe mostrar `FATAL EXCEPTION` y el texto anterior) y una captura/video; **no repitas más de 2 veces**. Resultado de F6‑mín.: **RECHAZO por cierre**; la medida de zoom mínimo queda **«no evaluable»** (§6.3). Continúa con el zoom máximo, que sigue otra ruta de código.
- Si **no** se cierra, anota «no se reprodujo» y sigue el procedimiento normal.

### 6.1 Referencia visual (para no afirmar ángulos que no se midieron)
La app no muestra el ángulo y esta fase no permite añadir un contador: el ángulo **solo puede estimarse**. Método:
- `dist/p2/01_vistas.png` (render de software, **no Filament**) contiene tres vistas: **0°, 35° y 90°**. Compara tu captura en el tope con la del centro (35°): la orientación debe verse parecida. Anótalo como «**ESTIMADO por comparación visual con el render a 35°**», nunca «medido». (El sentido de giro de la cámara frente al del render no está comprobado: izquierda y derecha deben verse como espejo.)
- La prueba objetiva es que **existe un tope**: sigue arrastrando 3 s más y vuelve a capturar; las dos capturas deben ser idénticas.

### 6.2 Procedimiento
1. **Vista inicial.** Entra al visor sin tocar. Captura `R0_frontal.png`.
2. **Tope izquierdo.** Un dedo, arrastra despacio hasta que deje de girar; sigue 3 s; captura `R1_tope_izq.png`; arrastra 3 s más y captura `R1b_tope_izq.png` (debe ser idéntica).
3. **Tope derecho.** Igual: `R2_tope_der.png`, `R2b_tope_der.png`.
4. **Intermedios.** Una vista a medio camino a cada lado.
5. **Rápido.** Arrastra de lado a lado 10 veces lo más rápido que puedas: no debe pasar de los topes.
6. **Espalda.** En todas las capturas, la espalda y la nuca nunca deben verse.
7. **Sin saltos.** Con la grabadora del teléfono activa: gira a medio camino, suelta, espera 2 s y toca de nuevo en **otro punto** de la pantalla; la figura **no debe saltar**. 5 veces. Evidencia: `R3_sin_saltos.mp4` (míralo en cámara lenta).
8. **Zoom máximo.** Separa los dedos hasta el máximo (varios pellizcos): `Z2_max.png`. Con zoom alto, arrastra un dedo vertical: la vista se desplaza entre cabeza y pies sin mostrar vacío.
9. **Restablecer.** Doble toque: `Z3_reset.png` (debe quedar como `R0_frontal.png`).
10. **Zoom mínimo** (ver §6.0): `Z1_min.png`. Hazlo al final.

### 6.3 Comparar los factores de zoom con referencias anatómicas (todo es [ESTIMADO])
**Por qué no se usa la cabeza.** El zoom acerca la cámara hacia el centro del cuerpo; a 2.6× solo cabe en pantalla alrededor del 43 % de la altura total (en el centro del cuerpo: caderas y cintura), así que la cabeza no sale en `Z2_max`.

**Referencia:** la **distancia vertical, en píxeles, entre dos puntos anatómicos visibles en las tres capturas**:
- Punto **A: la entrepierna** (donde se separan las piernas).
- Punto **B: la parte más estrecha de la cintura** (a la altura del ombligo).

**Cómo conservar el encuadre:**
1. Usa siempre **la misma complexión y silueta** (Media/Neutra) y **sin giro** (frontal). No cambies de orientación ni de tamaño de ventana.
2. Antes de cada captura de zoom, **doble toque** y luego el zoom (así la cámara parte del mismo centro). A 2.6× el desplazamiento inicial es cero, y A y B quedan dentro del cuadro; **no arrastres en vertical** en `Z2_max` (si lo hiciste, vuelve a empezar).
3. Captura completa con `screencap` (mismas dimensiones en las tres).

**Medición:**
1. Abre la captura en cualquier visor que muestre coordenadas de píxel (Paint, GIMP, Vista Previa).
2. Anota la coordenada vertical `y` de A y de B en `R0_frontal.png` y en `Z2_max.png` (y en `Z1_min.png` si existe). `d = |y_A − y_B|`.
3. `factor_mín = d(Z1)/d(R0)` y `factor_máx = d(Z2)/d(R0)`.

**Interpretación (precisión honesta):**
- El error de leer cada punto a ojo es de unos ±5 px; con `d` ≈ 150–400 px el factor tiene ±5 % aprox. Es **[ESTIMADO]**, no una medición instrumental. Escribe «estimado, ± 5 %».
- Se espera [ESPERADO – NO PROBADO] `factor_mín ≈ 0.85` y `factor_máx ≈ 2.6`.
- **«No evaluable»** si en alguna captura no puedes situar A o B con seguridad, si el encuadre no se pudo conservar, o si la app se cerró (§6.0). Anota el motivo. **No se aprueba ni se rechaza el factor numérico** en ese caso; solo se evalúa lo cualitativo (cada captura es menor/mayor que `R0`, y los dos extremos se alcanzan y se detienen).

### 6.4 Criterios (F5/F6)
- **Aprobado:** topes existentes, simétricos y estables (`R1` = `R1b`, `R2` = `R2b`), espalda nunca visible, sin saltos al volver a tocar, restablecer funciona, `factor_mín` y `factor_máx` dentro de ±15 % de lo esperado (estimado) **y** sin cierres de la app.
- **Observación:** factor entre ±15 % y ±25 %, o un salto leve de un cuadro, o medición «no evaluable» por referencia (sin cierres).
- **Rechazo:** sin tope, espalda visible, saltos claros, zoom ilimitado, figura que desaparece, restablecer falla, o **cualquier cierre de la app durante F5/F6** (incluido el de §6.0).

---

## 7. Pruebas visuales (F8) y matriz

Captura con **Media/Neutra** y repite con **Atlética/Masculina**. Encuadres: cuerpo completo frontal, 3/4 y lateral (tope de giro); con zoom ≈ 2×: cabeza y cuello; hombros y axilas; manos; piernas y pies con la sombra. (No arrastres: usa el zoom y el desplazamiento vertical.)

Compara con los renders de `dist/p2/` (software, **no Filament**): luz y sombra pueden diferir; importa si se ven bien, no si son idénticas.

**Escala:** 1 Deficiente · 2 Insuficiente · 3 Aceptable con observaciones · 4 Bueno · 5 Excelente. Criterio de fondo: ¿parece un **maniquí de exhibición profesional** (mate, neutro, premium) o un avatar de videojuego?

**Tipo de defecto** (obligatorio si la nota es ≤ 3): **G** geometría (también está en los renders de `dist/p2/`); **I** iluminación (luz, sombras, exposición); **R** renderizador (algo que no estaba en los renders: triángulos faltantes, parpadeo, bordes dentados, negro, estiramientos). Regla práctica: si también está en `dist/p2/*.png` es G; si solo aparece en el teléfono es I o R.

### 7.3 Matriz

| # | Aspecto | Qué mirar | Nota 1–5 | Tipo G/I/R | Comentario | Archivo |
|---|---|---|---|---|---|---|
| V1 | Anatomía | Cuerpo natural y continuo, sin partes desconectadas ni saltos | | | | |
| V2 | Proporciones | Cabeza, manos, pies y piernas en proporción; 4 complexiones creíbles | | | | |
| V3 | Cabeza y cuello | Cabeza lisa **sin** rasgos; unión con el cuello sin escalones ni bandas oscuras duras | | | | |
| V4 | Hombros y axilas | Continuidad, sin desgarros ni pliegues feos | | | | |
| V5 | Manos | Dedos íntegros, sin fusiones ni agujeros | | | | |
| V6 | Piernas y pies | Contorno limpio, pies apoyados, sin flotar ni hundirse | | | | |
| V7 | Material mate | Sin brillo plástico ni aspecto de piel; color neutro crema | | | | |
| V8 | Iluminación | Luz principal desde arriba y a la izquierda, relleno suave del otro lado [diseño según el código]; volumen legible; ni oscura ni quemada | | | | |
| V9 | Sombra de contacto | Sombra suave y redonda bajo los pies; sin rectángulo ni mancha dura ni corte | | | | |
| V10 | Fondo | Color uniforme claro, sin degradados raros ni bordes del recuadro | | | | |
| V11 | Calidad visual general | Impresión global de producto premium | | | | |

**Artefactos a vigilar:** parpadeo, aliasing, triángulos que aparecen/desaparecen al girar, figura «cortada» por el suelo, sombra desplazada de los pies, cambio brusco de brillo al girar, pantalla negra al cambiar de complexión.

### 7.4 Criterios de la matriz
- **Aprobado:** ninguna nota ≤ 2, V1, V3 y V11 ≥ 4, y promedio ≥ 3.8.
- **Rechazo:** alguna nota = 1, o V1/V3/V11 ≤ 2, o promedio < 3.0.
- **Observación:** todo lo demás (ninguna nota = 1; V1/V3/V11 ≥ 3; promedio ≥ 3.0 sin cumplir el aprobado). Los defectos tipo **R** o **I** con nota ≤ 3 se reportan siempre aparte.

---

## 8. Pruebas de rendimiento (FPS y fluidez)

### 8.1 Qué se puede y qué no se puede medir

El 3D se dibuja en una **SurfaceView** independiente: tiene su propia cola de imágenes y no pasa por el dibujo normal de la interfaz.

| Magnitud | Qué es | Cómo se mide aquí | Limitación |
|---|---|---|---|
| **FPS de la aplicación** (cuadros que Filament entrega) | Cuadros que la app manda | **No hay contador en la app** (no se puede añadir en esta fase) | **No medido.** Solo se aproxima con la fila siguiente. |
| **Cuadros presentados por SurfaceFlinger** | Cuadros de *esa* capa que se mostraron | `--latency` (§8.2) y FrameTimeline (§8.3) | Métrica principal. `--latency` guarda ~128 cuadros por volcado; hay que muestrear en bucle. |
| **Duración del cuadro presentado** | Intervalo del cuadro en FrameTimeline (desde que la app lo comienza hasta que se muestra) | Perfetto, Android 12+ | **No es el tiempo de render de Filament ni de GPU.** No se reporta como tal. |
| **Tiempo de render / GPU** | Cuánto tarda Filament y la GPU | — | **No medido** (sin contador interno ni herramienta general). |
| **Cuadros perdidos o tardíos** | Cuadros que llegaron tarde o se descartaron | FrameTimeline (`jank_type`, `present_type`), Android 12+ | En Android 9–11: se infieren de huecos entre cuadros (§8.2). |
| **Fluidez percibida** | Lo que ve el ojo | Tu nota 1–5 + video aparte | Subjetiva. |

**No uses `dumpsys gfxinfo` como medida de los FPS del 3D.** `gfxinfo` cuenta los cuadros de la interfaz normal; Filament no pasa por ahí. Sirve, como mucho, para ver si las fichas de la interfaz se traban; nunca como veredicto del 3D.

**Render bajo demanda.** El visor dibuja **solo cuando algo cambia** (gesto, cambio de complexión). Con el dedo quieto hay 0 cuadros, y eso es **correcto**. Por eso:
- Se mide **durante movimiento continuo** con el dedo siempre en contacto y moviéndose.
- El análisis separa el registro en **ráfagas de actividad**; los periodos quietos **no cuentan ni como 0 FPS ni como pausas** (§8.2).
- Un cuadro tarda en llegar mientras el dedo cambia de dirección: un hueco breve (< 100 ms) en la inversión del gesto es normal.

### 8.2 Método A — `SurfaceFlinger --latency`

**Compatibilidad [NO VERIFICADA]:** `dumpsys SurfaceFlinger --latency` existe desde hace muchas versiones de Android y se usa con frecuencia, pero **no se garantiza** para ninguna versión concreta: algunos fabricantes o versiones recientes lo restringen o devuelven datos vacíos o incompletos, y en Android 12+ el nombre de la capa cambia (sufijo `(BLAST)#número`). Si el archivo sale vacío o el script no encuentra cuadros, **no es un resultado**: anota «No ejecutado: --latency sin datos» y usa el método B.

#### Paso 1. Identificar la SurfaceView real SIN suponer su nombre
La capa del visor no se busca por texto: se identifica por **aparecer al abrir el visor y desaparecer al cerrarlo**. El nombre exacto depende del teléfono y de la versión de Android.

1. Abre el diálogo «Así se vería tu outfit» en el **maniquí 2D** (el 3D aún **no** activado). Guarda las capas:
   - Mac/Linux: `adb shell dumpsys SurfaceFlinger --list > P22_resultados/capas_A_2D.txt`
   - Windows: `cmd /c "adb shell dumpsys SurfaceFlinger --list > P22_resultados\capas_A_2D.txt"`
2. Toca «Maniquí 3D (prueba)», espera la figura y guarda de nuevo: `capas_B_3D.txt` (mismo comando).
3. Compara (lo nuevo en B es lo que apareció con el visor):
   - Mac/Linux: `diff <(sort P22_resultados/capas_A_2D.txt) <(sort P22_resultados/capas_B_3D.txt)` (líneas con `>` = solo en B). Si `<(...)` no funciona en tu terminal: `sort capas_A_2D.txt > a.txt`, `sort capas_B_3D.txt > b.txt`, `diff a.txt b.txt`.
   - Windows: `Compare-Object (Get-Content P22_resultados\capas_A_2D.txt) (Get-Content P22_resultados\capas_B_3D.txt)` (líneas con `=>` = solo en B).
4. Entre las líneas nuevas, la capa que dibuja Filament es la que corresponde a una **SurfaceView** (suele contener `SurfaceView` y terminar en `#número`); las que dicen `Background for` o `Bounds for` son capas de apoyo, no la imagen. Si hay **varias** candidatas, anótalas todas y repite el Paso 2 para cada una; la correcta es la que tiene cuadros mientras mueves la figura.
5. **Confirmación de desaparición:** cierra el diálogo («Cerrar») y guarda `capas_C_cerrado.txt`: la capa no debe estar. (Es también la prueba M4 de §9.)
6. **El nombre cambia** (el número `#`) cada vez que se recrea la superficie (reabrir, volver de segundo plano, rotar): repite el procedimiento antes de cada captura de FPS.

Si no aparece ninguna capa nueva en el paso 3, anótalo: es un hallazgo importante (Filament pudo no crear su superficie) y el método A no puede ejecutarse.

#### Paso 2. Captura controlada por tiempo real (20 s, con marca de inicio y fin)
**Antes de medir en el teléfono, haz la autoprueba del Paso 3** (comprueba que el script funciona en tu computadora).

Con el visor 3D abierto y la capa identificada. Pega el nombre **completo** entre las comillas simples. La duración se controla con el **reloj de la computadora**, no con un número de repeticiones.

**Mac/Linux:**
```
LAYER='<NOMBRE COMPLETO DE LA CAPA>'
OUT=P22_resultados/latencia_giro.txt
echo "# INICIO $(date '+%H:%M:%S')" > $OUT
FIN=$((SECONDS+20)); N=0
while [ $SECONDS -lt $FIN ]; do adb shell "dumpsys SurfaceFlinger --latency '$LAYER'" >> $OUT; N=$((N+1)); done
echo "# FIN $(date '+%H:%M:%S') volcados=$N" >> $OUT
```
**Windows (PowerShell):**
```
$LAYER = '<NOMBRE COMPLETO DE LA CAPA>'
$OUT = 'P22_resultados\latencia_giro.txt'
"# INICIO $(Get-Date -Format HH:mm:ss)" | Out-File -Encoding ascii $OUT
$fin = (Get-Date).AddSeconds(20); $n = 0
while ((Get-Date) -lt $fin) { adb shell "dumpsys SurfaceFlinger --latency '$LAYER'" | Out-File -Encoding ascii -Append $OUT; $n++ }
"# FIN $(Get-Date -Format HH:mm:ss) volcados=$n" | Out-File -Encoding ascii -Append $OUT
```
- Empieza a **mover la figura sin levantar el dedo** al lanzar el comando (en cuanto lo ejecutes, tienes unos 20 s) y sigue sin parar hasta que termine. Cada volcado dura unos cientos de milisegundos; el reloj, no el contador, manda.
- Registra en la plantilla: hora de inicio y fin y `volcados=N`. **Si fin − inicio no está entre 18 y 24 s, repite.**
- Para el zoom, repite con pellizcos continuos y guarda `latencia_zoom.txt` (cambia `OUT`). No grabes video.
- Si la inversión del gesto o un pellizco deja una separación, el script la lista (no la oculta).

#### Paso 3. Autoprueba del script (hazla antes de medir en el teléfono)
Guarda en `P22_resultados` los dos archivos siguientes y ejecuta: `python generar_sintetico.py` y luego `python analizar_frames.py sintetico.txt`. Debe dar **exactamente** el resultado de más abajo; si no, no uses el script.

`generar_sintetico.py`:
```python
# generar_sintetico.py - crea sintetico.txt: 3 s a 60 FPS, 2 s quieto, 3 s a 40 FPS, leido como lo daria `--latency`
# (un volcado cada 0.25 s con los ultimos 128 cuadros). Sirve SOLO para comprobar analizar_frames.py; no es una medicion.
t0 = 10**12; fr = []; x = 0.0
while x < 3e9: fr.append(int(t0 + x)); x += 1e9 / 60
x = 5e9
while x < 8e9: fr.append(int(t0 + x)); x += 1e9 / 40
out = ["# INICIO sintetico"]
for k in range(33):
    ahora = t0 + k * 0.25e9
    w = [f for f in fr if f <= ahora][-128:]
    if w: out.append("16666666\n" + "\n".join("%d %d %d" % (f, f, f) for f in w))
open("sintetico.txt", "w").write("\n".join(out) + "\n")
print("sintetico.txt creado")
```
`analizar_frames.py`:
```python
# analizar_frames.py - lee un archivo creado con `dumpsys SurfaceFlinger --latency` (varios volcados seguidos)
# Uso:  python analizar_frames.py latencia_giro.txt [separacion_ms]      (por defecto 250)
import sys, re

SEP_MS = float(sys.argv[2]) if len(sys.argv) > 2 else 250.0   # hueco que separa una rafaga de otra
MIN_DUR_S = 1.0                                                # una rafaga debe durar >= 1 s para evaluarse
MIN_FRAMES = 10
LONG_MAX = 9223372036854775807

raw = open(sys.argv[1], "rb").read()
text = raw.decode("utf-16", "ignore") if (raw[:2] in (b"\xff\xfe", b"\xfe\xff") or b"\x00" in raw[:200]) else raw.decode("utf-8", "ignore")

dumps, cur, marcas = [], [], []
for line in text.splitlines():
    p = line.split()
    if line.startswith("#"):
        marcas.append(line.strip()); continue
    if len(p) == 1 and p[0].isdigit():                 # primera linea de un volcado: periodo de pantalla (ns)
        if cur: dumps.append(cur)
        cur = []
    elif len(p) == 3 and all(re.fullmatch(r"-?\d+", x) for x in p):
        a = int(p[1])                                  # instante real de presentacion (ns)
        if 0 < a < LONG_MAX: cur.append(a)
if cur: dumps.append(cur)
dumps = [d for d in dumps if d]
for m in marcas: print(m)
if not dumps: sys.exit("No hay datos: revisa el nombre de la capa y que el visor estuviera abierto.")

# huecos de CAPTURA: entre dos volcados consecutivos no hay ningun cuadro en comun -> se pudieron perder cuadros
huecos = [(max(a), min(b)) for a, b in zip(dumps, dumps[1:]) if min(b) > max(a)]
ts = sorted({t for d in dumps for t in d})
if len(ts) < MIN_FRAMES: sys.exit("Solo %d cuadros: poco movimiento o capa equivocada." % len(ts))

def en_hueco(a, b): return any(a < h1 and b > h0 for h0, h1 in huecos)

# 1) dividir en rafagas
rafagas, actual = [], [ts[0]]
separadores = []                                       # (t_inicio_s, ms, tipo)
for a, b in zip(ts, ts[1:]):
    g = (b - a) / 1e6
    if g > SEP_MS:
        separadores.append(((a - ts[0]) / 1e9, g, "CAPTURA (datos perdidos)" if en_hueco(a, b) else "quieto"))
        rafagas.append(actual); actual = [b]
    else:
        actual.append(b)
rafagas.append(actual)

def pct(v, q): v = sorted(v); return v[min(len(v) - 1, int(q * len(v)))]

print("\nCuadros presentados: %d | volcados: %d | huecos de captura: %d | separacion de rafagas: > %.0f ms" % (len(ts), len(dumps), len(huecos), SEP_MS))
print("Rafagas encontradas: %d" % len(rafagas))
ev = []; ventanas = []; dudosas = 0
for i, r in enumerate(rafagas, 1):
    dur = (r[-1] - r[0]) / 1e9
    ok = dur >= MIN_DUR_S and len(r) >= MIN_FRAMES
    iv = [(b - a) / 1e6 for a, b in zip(r, r[1:])]
    dud = sum(1 for a, b in zip(r, r[1:]) if en_hueco(a, b))
    if not ok:
        print("  #%d  t=%.1fs  %.2f s  %d cuadros  -> corta, NO evaluable (toque o rafaga breve)" % (i, (r[0] - ts[0]) / 1e9, dur, len(r))); continue
    fps = (len(r) - 1) / dur
    w = [sum(1 for t in r if r[0] + k * 10**9 <= t < r[0] + (k + 1) * 10**9) for k in range(int(dur))]
    ventanas += w; ev.append((dur, fps)); dudosas += dud
    print("  #%d  t=%.1fs  %.1f s  %d cuadros  %.1f FPS  | intervalo ms: mediana %.1f p95 %.1f p99 %.1f max %.1f | pausas internas >50ms: %d  >100ms: %d  >%.0fms: 0 (por definicion)  | FPS por segundo: %s%s"
          % (i, (r[0] - ts[0]) / 1e9, dur, len(r), fps, pct(iv, .5), pct(iv, .95), pct(iv, .99), max(iv),
             sum(g > 50 for g in iv), sum(g > 100 for g in iv), SEP_MS, w, ("  | AVISO: %d intervalos dentro de un hueco de captura (dudosos)" % dud) if dud else ""))
print("\nSeparaciones entre rafagas (NO se cuentan como 0 FPS ni como pausas):")
for t, g, tipo in separadores: print("  en t=%.1f s: %.0f ms  [%s]" % (t, g, tipo))
if not separadores: print("  ninguna")
print("  Si el gesto fue continuo (sin levantar el dedo) y aqui aparece un 'quieto', fue un congelamiento real: anotalo.")
if ev:
    tot = sum(d for d, _ in ev); prom = sum(d * f for d, f in ev) / tot
    print("\nRESUMEN de rafagas evaluables: %d | tiempo activo %.1f s | FPS promedio ponderado %.1f | ventanas de 1 s con >=30 FPS: %d de %d (%.0f %%)"
          % (len(ev), tot, prom, sum(x >= 30 for x in ventanas), len(ventanas), 100.0 * sum(x >= 30 for x in ventanas) / max(1, len(ventanas))))
else:
    print("\nSin rafagas evaluables (ninguna de >= 1 s con >= 10 cuadros): repite el gesto continuo.")
```
**Salida esperada de la autoprueba** (3 s a 60 FPS, 2 s quieto, 3 s a 40 FPS; salida real obtenida al probar el script con datos sintéticos, **no es una medición de ningún teléfono**):
```
# INICIO sintetico

Cuadros presentados: 301 | volcados: 33 | huecos de captura: 0 | separacion de rafagas: > 250 ms
Rafagas encontradas: 2
  #1  t=0.0s  3.0 s  181 cuadros  60.0 FPS  | intervalo ms: mediana 16.7 p95 16.7 p99 16.7 max 16.7 | pausas internas >50ms: 0  >100ms: 0  >250ms: 0 (por definicion)  | FPS por segundo: [60, 60, 60]
  #2  t=5.0s  3.0 s  120 cuadros  40.0 FPS  | intervalo ms: mediana 25.0 p95 25.0 p99 25.0 max 25.0 | pausas internas >50ms: 0  >100ms: 0  >250ms: 0 (por definicion)  | FPS por segundo: [40, 40]

Separaciones entre rafagas (NO se cuentan como 0 FPS ni como pausas):
  en t=3.0 s: 2000 ms  [quieto]
  Si el gesto fue continuo (sin levantar el dedo) y aqui aparece un 'quieto', fue un congelamiento real: anotalo.

RESUMEN de rafagas evaluables: 2 | tiempo activo 6.0 s | FPS promedio ponderado 50.0 | ventanas de 1 s con >=30 FPS: 5 de 5 (100 %)
```
Qué demuestra: las dos zonas de actividad se evalúan **por separado** (60 y 40 FPS); el intervalo quieto de 2 s sale como **«separación [quieto]»**, no como 0 FPS ni como pausa; y no genera un falso rechazo (5 de 5 ventanas ≥ 30 FPS).

#### Paso 4. Ejecutar sobre tus datos
`python analizar_frames.py P22_resultados/latencia_giro.txt` (Windows: con `\`). Copia la salida completa en la plantilla. Cómo leer la salida:
- **Ráfaga:** tramo continuo de cuadros. Se separan cuando hay un hueco **> 250 ms** (se puede cambiar con un segundo argumento: `python analizar_frames.py archivo.txt 200`). Una ráfaga se evalúa solo si dura ≥ 1 s y tiene ≥ 10 cuadros.
- **FPS promedio** de cada ráfaga = cuadros ÷ duración **de esa ráfaga**. **FPS por segundo** = ventanas completas de 1 s dentro de la ráfaga (la última ventana incompleta no cuenta).
- **Percentiles del intervalo entre cuadros** (mediana, p95, p99, máximo) por ráfaga. Dentro de una ráfaga, por definición ningún intervalo supera 250 ms.
- **Pausas internas** (> 50 ms y > 100 ms): tirones reales **dentro** del movimiento.
- **Separaciones:** listadas con su duración y tipo:
  - **[quieto]**: nadie interactuó o el visor no produjo cuadros. En un gesto continuo (dedo siempre moviéndose), un «quieto» largo es un **congelamiento real** (la app dejó de producir cuadros) y se evalúa en §8.5.
  - **[CAPTURA (datos perdidos)]**: el hueco coincide con datos que no se capturaron (dos volcados seguidos sin cuadros en común). **No es un problema de la app**; repite si afecta a la ráfaga principal.
  - Si una ráfaga muestra «AVISO … hueco de captura», los intervalos de ese punto son dudosos.

Otros casos probados con datos sintéticos: la lectura de un archivo guardado en UTF‑16 (Windows) da el mismo resultado; un registro con volcados faltantes se marca como **CAPTURA** y no como pausa.

### 8.3 Método B — Perfetto con FrameTimeline (recomendado desde Android 12)

Perfetto graba un registro del sistema y se analiza en el navegador.
**Requisitos:** Chrome o Edge. **Android 12+** para FrameTimeline (cuadros tardíos/perdidos). **Android 9–10:** el servicio de trazas puede estar apagado según el fabricante; si falla, `adb shell setprop persist.traced.enable 1` (puede requerir reiniciar el teléfono). **Android 11+** suele traerlo activo. En Android 9–11 Perfetto solo da datos de hilos/CPU, no de cuadros: usa el método A.

#### B.1 Procedimiento por navegador (el recomendado)
1. En la computadora: `adb kill-server` (libera el USB; el navegador usará WebUSB).
2. Abre `https://ui.perfetto.dev` → **Record new trace** → *Target platform* **Android** → **Add ADB device** → elige tu teléfono y acepta el aviso en el teléfono.
3. *Recording settings:* Duration 30 s; buffer 64 MB.
4. *Probes:* **CPU** → *Scheduling details* y *CPU frequency and idle states*; **Android apps & svcs** → *Atrace categories*: Graphics (gfx), Input, View System, Window Manager, Activity Manager, y *Atrace apps*: `app.stylemate.ai`; **Frame timeline** (si no aparece, es anterior a Android 12).
5. Con la figura en pantalla, **Start recording** y, dentro de 5 s, mueve la figura **sin parar** unos 20 s. Cierra las demás apps (§2.3).
6. **Save trace** como `P22_resultados/trace_giro.pftrace`. Repite para zoom (`trace_zoom.pftrace`) y cambios de complexión (`trace_cambios.pftrace`).

Estado: **[NO VERIFICADO en este proyecto]** — los nombres de menús pueden variar entre versiones de la interfaz.

#### B.2 Procedimiento por línea de comandos (alternativo, Mac/Linux) **[NO VERIFICADO]**
Esta configuración **no se ha podido ejecutar** (no hay teléfono disponible). Se escribió siguiendo el formato de texto de Perfetto, **una entrada por línea y por categoría** (en el formato de texto de protobuf, dos cadenas seguidas se *concatenan*, así que no se pueden escribir en la misma línea). Si Perfetto da error al leerla, **usa el método por navegador** y reporta el error tal cual.

Crea `perfetto.cfg`:
```
buffers {
  size_kb: 65536
  fill_policy: DISCARD
}
data_sources {
  config {
    name: "linux.ftrace"
    ftrace_config {
      ftrace_events: "sched/sched_switch"
      ftrace_events: "sched/sched_waking"
      ftrace_events: "power/cpu_frequency"
      ftrace_events: "power/cpu_idle"
      atrace_categories: "gfx"
      atrace_categories: "input"
      atrace_categories: "view"
      atrace_categories: "wm"
      atrace_categories: "am"
      atrace_apps: "app.stylemate.ai"
    }
  }
}
data_sources {
  config {
    name: "android.surfaceflinger.frametimeline"
  }
}
duration_ms: 30000
```
Ejecuta (Mac/Linux):
```
cat perfetto.cfg | adb shell perfetto -c - --txt -o /data/misc/perfetto-traces/t.pftrace
adb pull /data/misc/perfetto-traces/t.pftrace P22_resultados/trace_giro.pftrace
```
Mueve la figura sin parar durante los 30 s. **No hay versión para PowerShell** (la tubería altera los datos): en Windows usa el navegador. Si `frametimeline` no existe en tu Android (anterior a 12), esa fuente fallará: bórrala del archivo.

#### B.3 Análisis (consultas SQL) **[NO VERIFICADO contra una traza real]**
En `ui.perfetto.dev`, abre el archivo (*Open trace file*) → **Query (SQL)**. Una consulta a la vez, Ctrl+Enter. Los nombres de columnas pueden variar según la versión: si da error, **envía captura del error**, no lo adivines.

1. Capas disponibles:
   ```sql
   select layer_name, count(*) as cuadros from actual_frame_timeline_slice group by layer_name order by cuadros desc;
   ```
   Elige la capa del visor **por el nombre que identificaste en §8.2 Paso 1**. En las consultas siguientes sustituye `<FRAGMENTO>` por un trozo único de ese nombre (por ejemplo `SurfaceView[app.stylemate.ai`). Si usas el nombre completo, escapa los corchetes y paréntesis o usa `like` con `%`.
2. Cuadros presentados, tardíos y perdidos:
   ```sql
   select present_type, jank_type, count(*) as cuadros
   from actual_frame_timeline_slice where layer_name like '%<FRAGMENTO>%'
   group by present_type, jank_type order by cuadros desc;
   ```
   `On-time Present` + `None` = correcto. `Late Present`, `Dropped Frame` o `jank_type` distinto de `None` = tardío o perdido.
3. Cuadros por segundo:
   ```sql
   select cast((ts - (select min(ts) from actual_frame_timeline_slice where layer_name like '%<FRAGMENTO>%'))/1000000000 as int) as segundo, count(*) as cuadros
   from actual_frame_timeline_slice where layer_name like '%<FRAGMENTO>%' group by segundo order by segundo;
   ```
   Los segundos **sin movimiento** aparecen con pocos o ningún cuadro: **no son un fallo**; evalúa solo los segundos con gesto.
4. Las 10 pausas más largas entre cuadros (ms). Cualquier pausa grande **durante un gesto continuo** es relevante; las de reposo no:
   ```sql
   select ts, gap_ms from (
     select ts, (ts - lag(ts) over (order by ts)) / 1000000.0 as gap_ms
     from actual_frame_timeline_slice where layer_name like '%<FRAGMENTO>%'
   ) order by gap_ms desc limit 10;
   ```
5. **Duración del cuadro presentado** (según FrameTimeline). **No es el tiempo de render de Filament ni de la GPU:** es el intervalo registrado por SurfaceFlinger para ese cuadro (desde el inicio del cuadro de la app hasta su presentación):
   ```sql
   select count(*) as cuadros, round(avg(dur)/1e6,2) as media_ms, round(max(dur)/1e6,2) as max_ms
   from actual_frame_timeline_slice where layer_name like '%<FRAGMENTO>%';
   ```

**No se puede sacar de aquí:** tiempo de GPU ni contador interno de la app: «no medido».

### 8.4 Escenarios a ejecutar

| ID | Qué hacer (20 s, dedo siempre en contacto y moviéndose) | Archivos |
|---|---|---|
| P1 Giro continuo | Arrastra de lado a lado entre los topes a ritmo constante | `latencia_giro.txt` o `trace_giro.pftrace` |
| P2 Zoom continuo | Pellizca acercando y alejando sin parar (ver §6.0: **si la app se cierra al alejar, anótalo y haz solo acercamientos desde 1×**) | `latencia_zoom.txt` o `trace_zoom.pftrace` |
| P3 Cambio de complexiones | Cambia fichas cada ~2 s durante 30 s | `trace_cambios.pftrace` (el tiempo de cambio se mide con §4.1) |

**Gesto repetible con ADB (opcional):** `adb shell "for i in 1 2 3 4 5 6 7 8; do input swipe X1 Y X2 Y 700; input swipe X2 Y X1 Y 700; done"` (con `X1 X2 Y` de tu pantalla; `adb shell wm size`). Cada `input` tarda en lanzarse y deja huecos de 0.2–0.4 s entre barridos: **el script los separará en ráfagas; mide por barrido, no en continuo.** El pellizco no se puede generar con ADB.

### 8.5 Criterios de rendimiento (una sola regla de decisión)

Se evalúan las **ráfagas evaluables** de P1 y P2 (≥ 10 s de tiempo activo en total por escenario). Aplica en orden: primero **Rechazo**; si no, **Aprobado** si se cumple todo; si no, **Observación**. Los umbrales son **[PROPUESTO]**.

| Concepto | Aprobado | Observación | Rechazo |
|---|---|---|---|
| FPS promedio ponderado de las ráfagas | ≥ 30 | ≥ 30 | < 30 |
| Ventanas de 1 s con ≥ 30 FPS | ≥ 90 % | 70 % a < 90 % | < 70 % |
| Pausas internas > 100 ms (en todo P1 o P2) | ≤ 2 | 3 a 6 | > 6 |
| Separaciones «quieto» durante un gesto declarado continuo | ninguna > 250 ms | 1 a 2 entre 250 y 500 ms | alguna > 500 ms, o 3 o más |
| Cuadros `Dropped Frame` (solo con FrameTimeline) | ≤ 2 % | > 2 % y ≤ 5 % | > 5 % |
| Fluidez percibida (nota 1–5) | ≥ 4 | 3 | ≤ 2 |
| Cierres / ANR | ninguno | — | cualquiera |

Reporta además p95 y p99 del intervalo entre cuadros y la **frecuencia de pantalla**. **Ningún percentil decide por sí solo**: el veredicto es la tabla completa.
**Fluidez percibida (sin mirar números):** 5 = como las apps de Google; 4 = fluido con micro‑tirones ocasionales; 3 = se nota que no es fluido pero se usa bien; 2 = tirones frecuentes; 1 = inutilizable. Anota cuándo notaste tirones.
**Temperatura:** repite `dumpsys battery` (§2.1) al terminar. Si subió > 5 °C o el teléfono está caliente, deja enfriar 5 min y repite P1; anota ambos resultados.

---

## 9. Pruebas de memoria

### 9.1 Captura
Un archivo **completo** por captura (no solo las líneas filtradas):
- Mac/Linux: `adb shell dumpsys meminfo app.stylemate.ai > P22_resultados/mem_ETIQUETA.txt`
- Windows: `cmd /c "adb shell dumpsys meminfo app.stylemate.ai > P22_resultados\mem_ETIQUETA.txt"`

Las etiquetas son exactamente las de §9.2 (`S0_antes`, `C05`, …): el script las lee por nombre.

**Métricas que importan** (en KB en el archivo; el script las pasa a MB):
- **Java Heap**: objetos Kotlin/Java.
- **Native Heap**: memoria nativa (donde viven Filament y los búferes del modelo).
- **Graphics**: memoria gráfica contabilizada para la app.
- **TOTAL PSS**: suma representativa del consumo de la app.
- **EGL mtrack** y **GL mtrack**, **Unknown** y **Private Other**: aparecen **solo en algunos teléfonos o versiones** y es donde puede acabar la memoria de GPU de Filament. Si tu teléfono no los muestra, el script escribe `n/d` y debes anotarlo: **entonces una fuga de GPU podría no verse**, y se confía más en M4 (§9.2).
- **Views** y **Activities** (sección *Objects*): conteos. `Activities` debe ser 1.

**Limitación:** parte de la memoria de las superficies pertenece al proceso de SurfaceFlinger, no al de la app; puede no aparecer en estas cifras.

### 9.2 Procedimiento
Preparación: `adb shell am force-stop app.stylemate.ai`, abre la app en la pantalla de outfits, espera 10 s. Cada captura se hace **10 s después** de llegar al estado indicado.

| Etiqueta | Cuándo |
|---|---|
| `S0_antes` | App en reposo, sin haber entrado al visor |
| `S1_visor` | Visor abierto, figura cargada, sin tocar |
| `S2_despues1` | Tras salir del visor (diálogo cerrado) |
| — | **3 ciclos de calentamiento**: entrar al visor, esperar la figura, cerrar |
| `S3_calentado` | Tras el 3.º ciclo, visor cerrado. **Es la línea base** |
| `C05`, `C10`, `C15`, `C20` | Tras los ciclos 5, 10, 15 y 20 (visor **cerrado**) |
| `V05`, `V20` | Con el visor **abierto**, figura cargada, durante los ciclos 5 y 20 |
| `E30` y `E30_cerrado` | **Después de C20:** entra al visor, haz 30 cambios de ficha, captura `E30` (abierto); sal y captura `E30_cerrado` |

**Ciclo** = abrir el diálogo → «Maniquí 3D (prueba)» → esperar la figura → cambiar una complexión → «Cerrar». Los 20 ciclos empiezan **después** de `S3_calentado`.

Pruebas con nombre (usadas en la plantilla §12):
- **M1** Tendencia con visor cerrado: `S3_calentado → C05 → C10 → C15 → C20`.
- **M2** Visor abierto: `V05` → `V20`.
- **M3** Estrés de complexiones y liberación: `E30_cerrado` frente a `C20`.
- **M4** Liberación de la superficie: después de **cada** cierre del visor, la capa `SurfaceView` identificada en §8.2 Paso 1 **no debe aparecer** al volver a listar (`adb shell dumpsys SurfaceFlinger --list`; Mac/Linux: `| grep -i SurfaceView`; Windows: `| Select-String SurfaceView`). Compruébalo al menos al cerrar en `C05`, `C10`, `C15` y `C20`. Si persiste una capa de SurfaceView de la app con el diálogo cerrado: **fuga de superficie** (Rechazo de M4).

(Se retiró de esta guía el uso de `am send-trim-memory`: con la app visible su efecto era ambiguo y no aportaba un criterio.)

### 9.3 Extraer y evaluar con el script
Guarda `extraer_memoria.py` en `P22_resultados` y ejecuta `python extraer_memoria.py P22_resultados`. Muestra una tabla en MB de todas las capturas y aplica las reglas de §9.4.
```python
# extraer_memoria.py - resume los archivos mem_*.txt (salida completa de `dumpsys meminfo app.stylemate.ai`) y aplica las reglas de la seccion 9.4
# Uso:  python extraer_memoria.py carpeta_con_los_mem_txt        (por defecto: la carpeta actual)
import sys, re, glob, os

carpeta = sys.argv[1] if len(sys.argv) > 1 else "."
ETQ = ["Java Heap", "Native Heap", "Graphics", "Private Other", "Unknown", "EGL mtrack", "GL mtrack", "TOTAL PSS", "Views", "Activities"]

def leer(ruta):
    raw = open(ruta, "rb").read()
    t = raw.decode("utf-16", "ignore") if (raw[:2] in (b"\xff\xfe", b"\xfe\xff") or b"\x00" in raw[:200]) else raw.decode("utf-8", "ignore")
    d = {}
    for linea in t.splitlines():
        for e in ETQ:
            if e not in d:
                m = re.match(r"\s*" + re.escape(e) + r":?\s+(\d+)", linea)
                if m: d[e] = int(m.group(1))
        if "TOTAL PSS" not in d:                       # Android 9 y anteriores: solo la fila TOTAL
            m = re.match(r"\s*TOTAL:?\s+(\d+)", linea)
            if m: d["TOTAL PSS"] = int(m.group(1))
    for e in ETQ:                                       # KB -> MB (Views y Activities son conteos)
        if e in d and e not in ("Views", "Activities"): d[e] = d[e] / 1024.0
    if "EGL mtrack" in d or "GL mtrack" in d: d["EGL+GL mtrack"] = d.get("EGL mtrack", 0) + d.get("GL mtrack", 0)
    return d

datos = {}
for ruta in sorted(glob.glob(os.path.join(carpeta, "mem_*.txt"))):
    datos[os.path.basename(ruta)[4:-4]] = leer(ruta)
if not datos: sys.exit("No encontre archivos mem_*.txt en " + carpeta)

cols = ["TOTAL PSS", "Native Heap", "Graphics", "Java Heap", "Private Other", "Unknown", "EGL+GL mtrack", "Views", "Activities"]
print("%-14s" % "captura" + "".join("%15s" % c for c in cols))
for k, d in datos.items():
    print("%-14s" % k + "".join(("%15.1f" % d[c] if isinstance(d.get(c), float) else "%15s" % d.get(c, "n/d")) for c in cols))
print("(MB; Views y Activities son conteos; n/d = el telefono no informo ese valor)\n")

def clase(v, rep, rech): return "RECHAZO" if v > rech else ("REPETIR" if v > rep else "APROBADO")
orden = {"APROBADO": 0, "REPETIR": 1, "RECHAZO": 2}
res = []
def regla(nombre, valor, rep, rech, nota=""):
    c = clase(valor, rep, rech); res.append(c)
    print("  %-34s %8.2f   (repetir > %g, rechazo > %g)  -> %s %s" % (nombre, valor, rep, rech, c, nota))

print("Reglas 9.4 (umbrales PROPUESTOS, no calibrados):")
S3, C5, C20 = datos.get("S3_calentado"), datos.get("C05"), datos.get("C20")
if S3 and C5 and C20:
    for m, (dr, dx, pr, px) in {"TOTAL PSS": (20, 40, .5, 1.5), "Native Heap": (10, 25, .3, 1.0), "Graphics": (10, 25, .3, 1.0), "Java Heap": (10, 25, .3, 1.0),
                                "Private Other": (10, 25, .3, 1.0), "Unknown": (10, 25, .3, 1.0), "EGL+GL mtrack": (10, 25, .3, 1.0)}.items():
        if m in S3 and m in C5 and m in C20:
            regla(m + ": C20 - S3_calentado (MB)", C20[m] - S3[m], dr, dx)
            regla(m + ": pendiente (C20-C05)/15 (MB/ciclo)", (C20[m] - C5[m]) / 15.0, pr, px)
        else: print("  %-34s sin dato en alguna captura -> no evaluable" % m)
    if "Views" in S3 and "Views" in C20: regla("Views: C20 - S3_calentado", C20["Views"] - S3["Views"], 20, 100)
else: print("  Faltan S3_calentado, C05 o C20: no se puede evaluar la tendencia con visor cerrado.")
if datos.get("V05") and datos.get("V20"):
    for m in ("TOTAL PSS", "Native Heap", "Graphics"):
        if m in datos["V05"] and m in datos["V20"]: regla(m + ": V20 - V05 visor abierto (MB)", datos["V20"][m] - datos["V05"][m], 10, 25)
if C20 and datos.get("E30_cerrado"):
    for m in ("TOTAL PSS", "Native Heap", "Graphics"):
        if m in C20 and m in datos["E30_cerrado"]: regla(m + ": E30_cerrado - C20 (MB)", datos["E30_cerrado"][m] - C20[m], 15, 30)
malas = [k for k, d in datos.items() if "Activities" in d and d["Activities"] != 1]
if malas: print("  Activities distinto de 1 en: %s -> RECHAZO" % ", ".join(malas)); res.append("RECHAZO")
peor = max(res, key=lambda c: orden[c]) if res else "sin datos"
print("\nResultado de ESTA pasada: %s" % peor)
print("REPETIR = repite con 40 ciclos (C25..C40) y vuelve a correr el script; ver 9.4." if peor == "REPETIR" else "")
```
**Estado [NO VERIFICADO contra un teléfono real]:** el script se probó con archivos `mem_*.txt` **escritos a mano** con el formato habitual de `dumpsys meminfo` (un caso estable y un caso con fuga simulada), no con salidas reales. Si un valor sale `n/d` pero está en tu archivo, **léelo a mano** y anótalo; no lo des por cero.

### 9.4 Reglas de decisión (sin zonas ambiguas) **[PROPUESTO]**
No se exige volver al valor inicial: Android conserva cachés. Se juzga **crecimiento sostenido** respecto a `S3_calentado`. Todas las cifras en MB.

Para cada métrica (TOTAL PSS, Native Heap, Graphics, Java Heap, y las que tu teléfono muestre de Private Other, Unknown y EGL+GL mtrack), con **ΔC20 = C20 − S3_calentado** y **pendiente = (C20 − C05) ÷ 15** (MB por ciclo):

| Resultado | Condición (en orden: primero RECHAZO, luego REPETIR) |
|---|---|
| **RECHAZO** | ΔC20 > 25 (para TOTAL PSS: > 40) **o** pendiente > 1.0 (TOTAL PSS: > 1.5) |
| **REPETIR** | no es rechazo, y ΔC20 > 10 (TOTAL PSS: > 20) **o** pendiente > 0.3 (TOTAL PSS: > 0.5) |
| **APROBADO** | ninguna de las anteriores |

Otras reglas:
- **Views:** ΔC20 > 100 → RECHAZO; > 20 → REPETIR. **Activities** distinto de 1 en cualquier captura → RECHAZO.
- **M2** (V20 − V05 en PSS, Native, Graphics): > 25 RECHAZO; > 10 REPETIR.
- **M3** (E30_cerrado − C20 en PSS, Native, Graphics): > 30 RECHAZO; > 15 REPETIR.
- **M4:** la capa persiste → RECHAZO.

**Qué hacer con REPETIR:** continúa **otros 20 ciclos** (C25…C40) y vuelve a correr el script usando `S3_calentado` y ahora `C20` como segundo punto de pendiente `(C40 − C25) ÷ 15`.
- Si la repetición da APROBADO: el resultado es **APROBADO con nota** (hubo crecimiento que se estabilizó).
- Si da REPETIR otra vez: **OBSERVACIÓN** (no se decide más; se informa).
- Si da RECHAZO: **RECHAZO**.

Una subida puntual que luego baja es normal. Si hay RECHAZO envía los archivos tal cual: la causa se investigará después.

---

## 10. Pruebas de estabilidad y ciclo de vida

**Todo lo que sigue como «esperado» viene de leer el código, no de ejecutarlo: [ESPERADO – NO PROBADO].** Es una hipótesis para comparar; si el teléfono muestra otra cosa, repórtalo sin corregirlo.
- Al cerrar el diálogo, la app **destruye** el motor Filament y libera todo. [ESPERADO – NO PROBADO]
- Al enviar la app a segundo plano, Android destruye la superficie; al volver, el visor la recrea y vuelve a dibujar, conservando giro y zoom. [ESPERADO – NO PROBADO]
- **Girar la pantalla recrea la actividad** (la app no declara manejar el giro). [Confirmado en el manifiesto, comportamiento en teléfono no probado.] Esperado: el visor se destruye y se vuelve a crear («Preparando el maniquí…») y la cámara vuelve a la vista frontal. [ESPERADO – NO PROBADO]
- En el flujo desde **Crear**, girar el teléfono cierra el diálogo (estado local, comportamiento previo compartido con el maniquí 2D); desde **outfits guardados**, el diálogo se conserva. Eso **no** es un fallo del visor; un cierre de la app o una pantalla negra **sí**. [ESPERADO – NO PROBADO]

| ID | Prueba | Cómo | Esperado [ESPERADO – NO PROBADO] | Es error si… |
|---|---|---|---|---|
| E1 | Entrar y salir 20 veces | §9.2 | Siempre carga igual; sin cierres; tiempos estables | cada vez tarda más, queda negro, la capa SurfaceView persiste, cierre |
| E2 | Cambiar de app y volver | Visor abierto → Inicio (o `adb shell input keyevent KEYCODE_HOME`) → otra app 30 s → volver a StyleMate (recientes, o `adb shell monkey -p app.stylemate.ai -c android.intent.category.LAUNCHER 1`) | La figura reaparece en < 2 s con giro/zoom conservados | negra/blanca, congelada, doble, o cierre |
| E3 | Segundo plano largo | Igual a E2 con 5 min de espera | Igual (si Android cerró la app por memoria, vuelve a la pantalla de inicio: es normal) | cierre con error en logcat |
| E4 | Bloquear y desbloquear | Botón de encendido, 10 s, desbloquear (o `adb shell input keyevent KEYCODE_SLEEP` y luego `KEYCODE_WAKEUP`) | Figura visible e interactiva | negro, congelado, cierre |
| E5 | Girar la pantalla (si el teléfono lo permite) | Rotación automática y gira a horizontal y a vertical. Con ADB: `adb shell settings put system accelerometer_rotation 0`, `adb shell settings put system user_rotation 1` (horizontal) / `... user_rotation 0` (vertical). **Restaura:** `adb shell settings put system accelerometer_rotation 1` | Ver notas de arriba; en horizontal la figura mantiene proporción, sin estirarse | estirada, cortada, doble, negra, o cierre |
| E6 | Cambiar complexión repetidamente | §5 paso 3 (30+ cambios) y salir | Gana la última ficha tocada; sin cierre; sin memoria creciente | figura que no corresponde a la ficha, congelación > 3 s, cierre |
| E7 | Pantalla apagada durante una carga | Toca una ficha y **de inmediato** apaga la pantalla; espera 5 s; desbloquea | Figura de la última ficha; sin cierre | negro permanente, cierre, figura de otra ficha |
| E8 | Salir durante una carga | Toca una ficha y cierra el diálogo al instante, 10 veces | Sin cierre ni errores en logcat | cierre/ANR |
| E9 | Barra de notificaciones | Con el visor abierto, baja la barra de notificaciones/ajustes rápidos y ciérrala (con **No molestar** activo, sin notificaciones reales que mostrar) | Sigue dibujando | negro al volver, congelado |
| E10 | Uso prolongado | Visor abierto 5 min moviendo la figura de vez en cuando | Sin cierres; temperatura razonable | cierre, calor excesivo, bajada de rendimiento |

**Buscar errores** (después de cada bloque):
- Mac/Linux: `grep -iE "FATAL EXCEPTION|AndroidRuntime|ANR in|filament|gltfio|SIGSEGV|Fatal signal|OutOfMemory|lowmemorykiller|stylemate" P22_resultados/logcat_completo.txt | head -50`
- Windows: `Select-String -Path P22_resultados\logcat_completo.txt -Pattern "FATAL EXCEPTION|AndroidRuntime|ANR in|filament|gltfio|SIGSEGV|Fatal signal|OutOfMemory|lowmemorykiller|stylemate" | Select-Object -First 50`
- Cualquier `FATAL EXCEPTION`, `Fatal signal` o `ANR in app.stylemate.ai` es **rechazo** de esa prueba. Copia las ~30 líneas alrededor (revisadas según §2.3).
- Un registro limpio **no** basta para aprobar: debe verse correcto en pantalla.

---

## 11. Comandos de referencia (resumen)

| Para… | Comando |
|---|---|
| Ver teléfonos | `adb devices` |
| Instalar | `adb install -r StyleMate-debug.apk` |
| Cerrar la app a la fuerza | `adb shell am force-stop app.stylemate.ai` |
| Abrir la app | `adb shell monkey -p app.stylemate.ai -c android.intent.category.LAUNCHER 1` |
| Registro | `adb logcat -c` y §4.0 |
| Memoria | §9.1 |
| Capas de pantalla | `adb shell dumpsys SurfaceFlinger --list` (§8.2) |
| Cuadros de una capa | §8.2 Paso 2 |
| Captura / video | §4.0.1 |
| Temperatura | `adb shell dumpsys battery` |
| Fin de pruebas | `adb shell svc power stayon false` |

Redirección en Windows: siempre `cmd /c "... > archivo"` o `| Out-File -Encoding ascii archivo` (§2.2).

---

## 12. Plantilla de resultados (copia y llena)

**Dispositivo:** modelo ____ · Android ____ (API ____) · resolución ____ · frecuencia de pantalla ____ Hz · temperatura inicial ____ / final ____ · sistema de la computadora (Windows / Mac / Linux) ____ · método de FPS usado (A / B / ambos) ____ · fecha ____

Usa en «Resultado»: **Aprobado / Observación / Rechazo / No evaluable / No ejecutado (motivo)**. En «Valor» indica **[MEDIDO]** o **[ESTIMADO]**.

| Bloque | ID | Resultado | Valor | Evidencia (archivo) | Notas |
|---|---|---|---|---|---|
| Funcional | F1 Instalación | | | | |
| | F2 Acceso | | | | |
| | F3 Carga inicial | | T_inicial: ___ / ___ / ___ s | | |
| | F4 Vistas | | | | |
| | F5 Rotación ±35° | | topes: ESTIMADO por comparación visual | | |
| | F6 Zoom | | `factor_mín` ___ · `factor_máx` ___ (ESTIMADO, ± 5 %) · ¿cierre al alejar (§6.0)? sí/no | | |
| | F7 12 variantes | | T_cambio mín/med/máx: ___ | | |
| Visual | V1–V11 | (matriz §7.3) | promedio ___ | | |
| Rendimiento | P1 Giro | | ráfagas ___ · tiempo activo ___ s · FPS prom ___ · ventanas ≥ 30: ___ % · pausas >100 ms ___ · «quieto» en gesto continuo: ___ · fluidez ___/5 | | |
| | P2 Zoom | | igual | | |
| | P3 Cambio de complexiones | | traza / tiempos | | |
| Memoria | M1 Tendencia cerrado | | ΔC20 y pendiente de cada métrica | | |
| | M2 Visor abierto | | V05, V20 | | |
| | M3 Estrés E30 | | E30_cerrado − C20 | | |
| | M4 Capa SurfaceView | | ¿persiste tras cerrar? sí/no | | |
| Estabilidad | E1–E10 | | | | |
| Registro | `errores.txt` | | ¿FATAL / ANR / Fatal signal? | | |

**Límites que debes respetar al llenar:**
- El ángulo de giro es **estimado**, no medido.
- No hay contador de FPS en la app: lo medido son **cuadros presentados por SurfaceFlinger**.
- El tiempo de render y de GPU **no** se midió.
- Si una herramienta no funcionó en tu Android, escribe «No ejecutado: <motivo>»; no inventes el valor.

---

## 13. Evidencias que debes enviar

Todo desde `P22_resultados`, **sanitizado** según §2.3. En ZIP (las trazas, solo si te las piden, por un canal privado).
1. La plantilla (§12) llena.
2. Datos del dispositivo y condiciones (§2.1), sin número de serie.
3. **Capturas:** diálogo con el botón (F2), visor cargado (F3), frontal/izq./der. (R0–R2, R1b, R2b), zoom (Z1–Z3), 12 complexiones (F7) y las de la matriz visual.
4. **Videos cortos:** carga inicial, `R3_sin_saltos.mp4`, un cambio de complexión y cualquier fallo o artefacto.
5. **Rendimiento:** `latencia_giro.txt`, `latencia_zoom.txt` y la **salida** de `analizar_frames.py`; y/o capturas de las 5 consultas SQL. Las capas `capas_A_2D.txt`, `capas_B_3D.txt` y `capas_C_cerrado.txt`.
6. **Memoria:** todos los `mem_*.txt`, la tabla de `extraer_memoria.py` y el resultado de M4.
7. **Estabilidad:** resultado de E1–E10 con notas.
8. **`errores.txt`** filtrado y revisado (no el logcat completo).
9. Tu **valoración subjetiva**: fluidez 1–5 y si «parece un maniquí profesional».

---

## 14. Criterios de aprobación, observación y rechazo (resumen)

El detalle está en §4.1, §6.4, §7.4, §8.5, §9.4 y §10. En caso de duda, **manda la sección de detalle**; este cuadro solo resume. Todos los umbrales marcados [PROPUESTO] pueden ajustarse tras ver datos.

| Pregunta de cierre | Aprobado | Observación | Rechazo |
|---|---|---|---|
| **¿Carga el modelo?** | Los 3 T_inicial ≤ 3 s; figura correcta | Algún T_inicial entre 3 y 6 s (ninguno > 6 s) | Algún T_inicial > 6 s, o no carga, o algún intento termina en blanco/cierre |
| **¿Funciona Filament en el teléfono?** | Figura renderizada, sin artefactos tipo R, sin errores `filament`/`gltfio` en el registro | Artefactos tipo R menores | Negro/blanco, cierres, triángulos faltantes, errores de Filament |
| **¿Calidad visual satisfactoria?** | Matriz §7.4 «Aprobado» | «Observación» | «Rechazo» |
| **¿Interacción fluida?** | §8.5 «Aprobado» **y** §6.4 «Aprobado» | «Observación» en cualquiera | «Rechazo» en cualquiera (incluido cualquier cierre al hacer zoom, §6.0) |
| **¿12 variantes funcionan?** | Las 12 cargan, se distinguen y T_cambio dentro de §4.1 | Mediana de T_cambio entre 1.5 y 3 s, o máximo entre 3 y 6 s | Alguna no carga, no cambia o queda a medias; o mediana > 3 s o máximo > 6 s |
| **¿Memoria anormal?** | §9.4 sin REPETIR ni RECHAZO (o repetición aprobada) y M4 sin capa persistente | REPETIR persistente tras repetir | Cualquier RECHAZO de §9.4 |
| **¿Sobrevive al ciclo de vida?** | E1–E10 sin errores | 1–2 fallos menores recuperables | Cualquier cierre/ANR o pantalla negra permanente |

**Cómo se cierra P2:** esta guía **no** cierra P2. Con tus resultados se evaluará cada fila. P2 solo podría proponerse para cierre si **ninguna** fila está en «Rechazo» y las «Observación» quedan documentadas. La decisión final es tuya.

---

## 15. Limitaciones de la guía (honestidad de medición)

- APK *debug*; el rendimiento *release* puede ser mejor.
- No se mide el ángulo exacto de giro (estimado), el factor de zoom solo se estima por referencias en pantalla (± 5 %), ni el tiempo de render/GPU.
- `--latency` y FrameTimeline dependen de la versión de Android y del fabricante; la compatibilidad **no está comprobada** en este proyecto. FrameTimeline requiere Android 12+.
- Los tres scripts se probaron **solo con datos sintéticos** (salida de ejemplo en §8.2); ninguno se ha ejecutado contra datos reales de un teléfono. Las consultas SQL y el archivo `perfetto.cfg` **no se han ejecutado**.
- El render bajo demanda hace que los FPS solo tengan sentido durante el movimiento; el análisis lo respeta separando ráfagas, pero **no puede distinguir por sí mismo** un dedo quieto de un congelamiento de la app: lo decide que el gesto declarado fuera continuo.
- Los umbrales (tiempos, FPS, memoria) son **propuestos**, no estándares del proyecto.
- Los comportamientos de ciclo de vida y el riesgo de §6.0 son **deducidos del código, no probados**.
- Los renders de referencia de `dist/p2/` son de software, no de Filament.
