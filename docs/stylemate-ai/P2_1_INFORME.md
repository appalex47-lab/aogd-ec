# P2.1 — Correcciones y validación del maniquí 3D (informe)

## Causas halladas y correcciones (todas localizadas, sin suavizado global)
| Defecto | Causa real | Corrección |
|---|---|---|
| Rayita en la boca | La cabeza de MakeHuman es una malla con cavidades cerradas (ojos, boca, orejas); al proyectarla sobre una superficie lisa quedaban triángulos colapsados con la normal invertida. Parches y recortes locales no lo resolvieron. | Se **descarta toda la cabeza original** y se genera una malla regular (meridianos y paralelos) sobre la superficie lisa ajustada al cráneo, soldada al anillo del cuello. Sin cavidades no hay rendija. |
| Sombreado irregular bajo la mandíbula | La rampa entre la malla original y la superficie lisa generaba triángulos plegados y normales promediadas a mano. | La malla nueva es regular; ya no se sobrescriben normales (se calculan igual que en el cuerpo). |
| Sombras oscuras / dientes de sierra en cuello y nuca | (1) Barbilla original colgando bajo el corte; (2) deltas de los morph targets ruidosos en la base del cuello; (3) borde de corte irregular. | Corte inclinado hacia el frente, paso‑bajo de los deltas en cuello‑hombros, alisado Taubin solo en esa franja. |
| Relieve del torso | Pezones y ombligo de la base; ápice del busto y líneas de abdomen que aportaban los targets. | Eliminación de protuberancias locales respecto a una versión paso‑bajo, y paso‑bajo de los deltas en torso y pecho. La complexión Atlética conserva la musculatura general. |
| Cabeza en forma de cono en la coronilla | Anillos de espaciado desigual al cerrar. | Cierre polar sobre la misma superficie, espaciado uniforme. |

Limitaciones que quedan: transición mandíbula‑cuello con una sombra suave bajo la barbilla (iluminación natural, sin arista dura); bandeo tenue de sombreado a media altura de la cabeza en vista lateral; línea muy tenue sobre la clavícula en vista frontal; el pecho conserva un montículo suave en siluetas neutra y femenina.

## Auditoría de cruces (todos contados; ver `dist/p2/auditoria_cruces.txt`)
| Malla | Total | Pies (puntas) | Manos/dedos | Axila‑hombro | Torso/ingle | Cuello‑cabeza |
|---|---|---|---|---|---|---|
| Base del recurso (sin morph ni pose) | 542 | 160 | 0 | 0 | 362 | 20 |
| Con morphs, sin pose | 522 | 268 | 52 | 0 | 182 | 20 |
| Con pose de la app (19°) | 582 | 268 | 236 | 40 | 18 | 20 |
| Con pose a 40° | 500 | 268 | 168 | 0 | 44 | 20 |

* Ya existían en la malla CC0: dedos de los pies tocándose y contactos de ingle/cara interna del muslo (los 160 y la mayor parte de los 362).
* Los morphs cambian la geometría de pies y manos (dedos más juntos) y suben los pies de 160 a 268 sin que intervenga la pose.
* Introducidos por el skinning: +40 en axila‑hombro (pliegue local de la piel en la articulación, misma posición contra sí misma) y +184 en dedos de la mano (contactos entre dedos contiguos tras rotar el brazo). **Cruces de un brazo o mano contra el cuerpo: 0 en las cuatro mallas.** En los renders de manos y axilas no se aprecia desgarro.
* Los 20 de cuello‑cabeza los introduje yo con la cabeza nueva (unión mandíbula‑cuello); son de triángulos diminutos, sin efecto visible. Quedan documentados y sin corregir.
* Posibles correcciones sin dañar la anatomía: separar los dedos con una rotación pequeña de los huesos de dedos, subir el peso de la clavícula en la axila, y reducir la inclinación del cuello de la cabeza nueva.
* El criterio de la prueba automática cuenta todos los cruces excepto las puntas de los pies y exige 0 cruces brazo‑contra‑cuerpo; no se relajó para mejorar cifras.

## Auditoría de complexiones
Son **4 complexiones × 3 siluetas = 12 variantes**. «Tres siluetas» (Neutra, Masculina, Femenina) y «cuatro complexiones» (Delgada, Media, Atlética, Robusta) son ejes distintos, no una discrepancia. `ComplexionAuditTest` construye las 12, mide altura, hombros, cintura, cadera y fondo del pecho (`dist/p2/auditoria_complexiones.csv`), exige que sean mallas distintas (RMS mínimo entre dos variantes > 3 mm) y que la cintura se ordene Delgada < Media < Robusta en cada silueta. Se ajustaron los ejes de músculo y peso (Delgada 0.30/0.04, Atlética 1.0/0.45, Robusta 0.5/1.0) porque la diferencia era demasiado sutil. Las medidas de cintura y hombros de la silueta femenina están contaminadas por los brazos (la ventana de medida los incluye); el orden se verifica en las tres siluetas por el fondo del pecho y la cadera.

## Filament en dispositivo
No hay dispositivo Android ni emulador con GPU. **No se validó nada en Android.** Pendiente para un teléfono: instalar `dist/StyleMate-debug.apk`; «Maniquí 3D (prueba)» en el diálogo; que cargue `mannequin_v1.bin` del APK; iluminación y sombra; giro ±35°; zoom 0.85–2.6×; cambio entre complexiones y siluetas; entrar y salir 20 veces (fugas, `adb shell dumpsys meminfo`); FPS con `adb shell dumpsys gfxinfo`; cierres inesperados en `adb logcat`.
