# Guía para probar StyleMate (APK de depuración) en el teléfono — validación de C3

Sirve para ejecutar la lista de verificación de `C3_PERSONAL_COLOR_ANALYSIS.md` §19.3. Duración aproximada: 45–60 minutos. Los resultados no se han medido todavía: cada punto se marca tú como ✅ / ❌ / ⚠️ y me lo devuelves.

**Importante:** los umbrales de color son **provisionales**. Esta prueba busca fallos de funcionamiento, privacidad y migración, no «acertar tu estación».

---

## 0. Antes de empezar

1. Un teléfono Android 8.0 o superior (minSdk 26), de preferencia ARM.
2. Si ya tienes StyleMate instalada con datos:
   - Abre la app → **Perfil → Mis datos → Crear respaldo** y guarda el archivo `.stylemate` fuera del teléfono (nube, correo, computadora).
   - Anota cuántas prendas y accesorios tienes (para comparar tras la migración).
3. Un lugar con luz natural pareja (cerca de una ventana, sin sol directo) y otro con luz artificial amarilla, para comparar.
4. Una segunda persona que pueda mirar los textos (punto 12 de la lista).

## 1. Obtener el APK

El APK está en el repositorio **solo como código**; hay que generarlo en una computadora con Android Studio o JDK 17 y el SDK de Android:

```bash
git fetch origin claude/nifty-noether-lfc9qd
git checkout claude/nifty-noether-lfc9qd        # o la rama que uses
cd stylemate-android
./gradlew :app:assembleDebug
```

Resultado: `stylemate-android/app/build/outputs/apk/debug/app-debug.apk` (≈ 28 MB).

> Si la app ya está instalada con otra firma (por ejemplo, un APK de otra computadora), Android rechazará la actualización. Solo en ese caso hay que desinstalarla antes, **y solo después de haber guardado el respaldo del paso 0**. Desinstalar borra los datos de la app.

## 2. Instalar

**Opción A — por cable (recomendada):**
1. En el teléfono: Ajustes → Acerca del teléfono → toca 7 veces «Número de compilación» → Opciones de desarrollador → activa **Depuración USB**.
2. Conecta el cable y acepta la huella del equipo.
3. En la computadora: `adb install -r app-debug.apk` (`-r` conserva los datos al actualizar).

**Opción B — archivo:** copia el APK al teléfono, ábrelo y permite «instalar apps desconocidas» para ese gestor de archivos.

El identificador de la app es `app.stylemate.ai`.

## 3. Prueba de migración (la más importante si ya tenías datos)

1. Abre la app. Debe abrir sin cerrarse.
2. Comprueba que siguen todas tus prendas, accesorios, outfits y perfil. Compara con el conteo que anotaste.
3. Si algo falta o la app se cierra al abrir: **detente**, no sigas usando esa instalación y avísame (con el respaldo del paso 0 se recupera).
4. Si tenías un respaldo de una versión anterior, restáuralo también (Perfil → Mis datos → Restaurar) y comprueba que carga.

Resultado: ☐ ✅ ☐ ❌ ☐ ⚠️ — notas: ______

## 4. Recorrido completo de «Mi color personal»

Ruta: **Perfil → Mi color personal (opcional) → Abrir mi color personal**.

| # | Qué hacer | Qué debe pasar |
|---|---|---|
| 4.1 | Leer la pantalla de inicio | Aviso de privacidad («no se guarda», «no se sube»), aviso «no es un diagnóstico» y aviso «resultado provisional». |
| 4.2 | Empezar → **Tomar una foto** | Pide permiso de cámara. Si lo niegas: mensaje claro y puedes volver; la galería sigue disponible. |
| 4.3 | Con permiso: cámara frontal por defecto; botón para cambiar a la trasera | Vista previa fluida; «Tomar foto» responde; no se queda en «Procesando…». |
| 4.4 | Tras la foto | Aparece la foto con un **marco amarillo** (y, si hay ojos detectados, puntos cian). |
| 4.5 | «Detectar rostro» | Con rostro: ajusta el marco y lo dice. Sin rostro: dice que ajustes a mano. No se cierra la app. |
| 4.6 | Botones ◀ ▶ ▲ ▼ ＋ − y «Marco centrado» | El marco se mueve y cambia de tamaño sin salirse de la foto. |
| 4.7 | «Confirmar y descartar la foto» | Pasa a «Cuéntanos (opcional)». **La foto ya no se puede volver a ver** (es intencional). |
| 4.8 | Elegir rasgos declarados (o ninguno) → «Ver mi resultado» | Resultado con estación/subestación (o «indeterminada»), confianza, dimensiones (cada una marcada: detectado / declarado / corregido / no disponible), paleta, consejos sobre la foto y limitaciones. |
| 4.9 | «Corregir un valor» → elegir y aplicar | Ese valor pasa a decir «corregido por ti» y el resultado se recalcula. |
| 4.10 | «Quitar mis correcciones» | Vuelve a lo detectado. |
| 4.11 | «Guardar resultado (sin foto)» | Dice «Guardado ✓». |
| 4.12 | Salir y volver a entrar | Aparece «Tu perfil guardado» con los mismos valores y corregidos incluidos. |
| 4.13 | Repetir con **Elegir de la galería** (una foto grande y una tomada en vertical) | Abre sin girarse mal ni cerrarse. |
| 4.14 | «Borrar mi perfil de color» → confirmar | Desaparece el perfil guardado. |

Resultado: ☐ ✅ ☐ ❌ ☐ ⚠️ — notas: ______

## 5. Privacidad: lo que NO debe ocurrir

1. **Captura de pantalla bloqueada:** estando en cualquier pantalla de «Mi color personal», intenta capturar la pantalla. Debe impedirse o salir negra. Al salir al resto de la app, las capturas vuelven a funcionar.
2. **Recientes:** con el flujo abierto, abre la vista de apps recientes: la miniatura debe verse en blanco.
3. **Segundo plano:** en el paso del marco (foto en pantalla), manda la app a segundo plano y vuelve. Debe haber descartado la foto y volver a «Elige una foto…» con un aviso.
4. **Rotar la pantalla** a mitad del flujo: no debe cerrarse; puede pedir repetir la foto (es aceptable), pero no debe mostrar errores.
5. **Sin archivos de la foto:** después de cancelar, de confirmar y de guardar, revisa que no haya imágenes nuevas:
   - Galería/«Fotos»: ninguna foto nueva tuya de esta prueba.
   - Gestor de archivos → Android/data/`app.stylemate.ai` (en Android 11+ puede estar restringido; si no puedes verlo, anótalo como «no verificable»).
   - Con `adb` (si usas cable): `adb shell run-as app.stylemate.ai ls -R cache files` — no debe haber `.jpg`/`.png`/`.webp` nuevos ligados a esta prueba.
6. **Sin red:** pon el teléfono en modo avión y repite el recorrido completo: debe funcionar igual.
7. **Permisos:** Ajustes → Apps → StyleMate → Permisos: solo los de antes (cámara, ubicación aproximada si la habías activado). No debe pedir almacenamiento ni micrófono.

Resultado: ☐ ✅ ☐ ❌ ☐ ⚠️ — notas: ______

## 6. Respaldo (D1: el perfil de color NO viaja salvo que tú lo autorices)

1. Con un perfil de color **guardado**: Perfil → Mis datos. El interruptor «Incluir mi perfil de color personal en este respaldo» debe estar **apagado** al abrir.
2. Crear respaldo **con el interruptor apagado** → archivo A.
3. Encender el interruptor → Crear respaldo → archivo B. Tras exportar, el interruptor debe **volver a apagarse solo**.
4. Borra el perfil de color (punto 4.14). Restaura el archivo A: tras reabrir la app **no** debe haber perfil de color. Restaura el archivo B: **sí** debe aparecer.
5. Ninguno de los dos archivos debe contener fotos de rostro (si quieres revisarlo, un `.stylemate` es un contenedor: solo deben verse las fotos de tu armario).

Resultado: ☐ ✅ ☐ ❌ ☐ ⚠️ — notas: ______

## 7. Calidad del análisis (informativo, no es una prueba de «acierto»)

Haz 4–5 fotos de ti mismo(a) y anota la estación que sale en cada una:

| Foto | Luz | Estación / indeterminada | Confianza | ¿Consejos de calidad coherentes? |
|---|---|---|---|---|
| 1 | Natural, ventana | | | |
| 2 | Natural, ventana (otra toma) | | | |
| 3 | Luz amarilla de interior | | | |
| 4 | Con sombra de un lado | | | |
| 5 | A contraluz | | | |

Qué esperamos ver: que la luz mala dé consejos de calidad o «indeterminada», y que **no** cambie con seguridad a otra estación. Si cambia de estación con confianza alta o te dice cosas absurdas, anótalo: es la información que falta para calibrar. **No es un diagnóstico y no debes tomar el resultado como definitivo.**

## 8. Rendimiento, accesibilidad y aspecto

- ¿Cuánto tarda desde «Confirmar» hasta el resultado? (anota segundos y modelo de teléfono)
- ¿Se calienta, se traba o se cierra la app?
- Modo oscuro, tamaño de letra grande y, si puedes, TalkBack: ¿se leen y alcanzan todos los botones?
- ¿Algún texto cortado, encimado o con faltas? ¿Alguna frase te parece alarmista, médica o discriminatoria?

Resultado: ☐ ✅ ☐ ❌ ☐ ⚠️ — notas: ______

## 9. Qué enviarme

- Resultado de cada sección (3 a 8) con ✅ / ❌ / ⚠️ y notas.
- Modelo de teléfono y versión de Android.
- Si algo falló: qué hacías, el texto exacto del error y, de ser posible, una captura (las pantallas de color personal no se pueden capturar; describe lo que viste) o `adb logcat -d | grep -i stylemate`.
- **No me envíes tu foto de rostro** ni archivos de respaldo: no hacen falta para diagnosticar.

## 10. Si algo sale mal

- La app no abre tras instalar: restaura desde tu respaldo reinstalando la versión anterior; no borres el respaldo.
- Pantalla en blanco o cierre al entrar a «Mi color personal»: avísame; no afecta al resto de la app.
- Quieres quitar todo rastro del perfil de color: Mi color personal → «Borrar mi perfil de color».
