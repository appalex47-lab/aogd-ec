# StyleMate AI — Pendientes y estado (12 dic 2026)

Lista viva de lo que falta. Se actualiza al cerrar cada entrega.

## A. Acciones tuyas (bloquean pruebas)
1. ~~Poner el secreto `COHERE_KEY`~~ **Hecho (12 dic 2026).** El usuario confirmó que la IA funciona en la app; falta confirmar por separado «Reconocer con IA» (visión) con fotos reales.
2. **Probar en el teléfono** (nada de esto se ha corrido en un dispositivo): Tendencias y «Buscar actualización» (dirección `https://stylemate-trends.appalex47.workers.dev/tendencias.json`), sugerencia de color/estampado, «Reconocer con IA», «Explicar con IA», carga por lote, clima por horas, filtro de perfil de vestimenta, varita/lupa del editor, migración de base de datos con datos viejos, permisos de la Fase 3, guardado de la clave en Keystore.
3. **Calibrar con 15–20 fotos reales** (detector local de color/estampado, reconocimiento por IA, umbrales de tendencias).
4. **Antes de publicar la app:** clave de producción de Cohere (la de prueba no permite uso comercial), política de privacidad (ahora hay envío de imagen con consentimiento) y revisar términos.

## B. Producto — por construir
- **Colorimetría personal** (no existe): módulo aparte; la paleta actual es de combinación de prendas, no de la persona.
- ~~Maniquí 2D en capas~~ **v1 hecha (sin probar en dispositivo):** botón «Ver en maniquí» en cada propuesta de Crear. **Figura ilustrada v1.2** (silueta, piel, cabello; visto en teléfono por el usuario, se ve bien). «Ver en maniquí» también en Mis outfits (compilado, sin probar en dispositivo). Pendiente: detalle de un outfit guardado si llega a existir; zonas y proporciones por ajustar con prendas reales; accesorios nuevos ya se recortan (cámara › revisión › formulario) y se dibujan en el maniquí; los que ya tenías sin recorte siguen en la tira hasta que les cambies la foto. Carga por lote ya acepta accesorios (chips «O es un accesorio»); zapatos del maniquí con puntas hacia afuera y talón junto al tobillo. Maniquí v1.5: chamarra Cerrada/Abierta/Quitada (abierta borra una franja central para ver la prenda de abajo), zapatos a tamaño real. Pendiente: sombra gris entre las piernas en un pantalón real (corregir con la varita). v1.4: "tela" bajo cada prenda (tronco, mangas y piernas hasta su largo, del color de la prenda) y brazos más rectos. v1.3: el largo de cada prenda sigue su tipo (jean al tobillo, bermuda a la rodilla, falda, abrigo), la imagen se estira hasta ×1.3 para encajar, con cinturón la playera se faja, y cinturón/reloj/lentes (y accesorios sin recorte) se dibujan por código con su color. Dibujos de ejemplo corregidos (playera/pantalón más largos, tenis de lado más largo para dibujarse en par). Probador 3D/generativo queda fuera por costo, privacidad y cuota.
- ~~Re-analizar prendas existentes~~ **Hecho (sin probar en dispositivo):** Perfil › Mi armario › «Analizar mi armario» (color y estampado, local, solo campos vacíos, como sugerido) y filtro «Sin tipo» en Armario. El tipo/material/corte siguen siendo prenda por prenda con «Reconocer con IA».
- **Inicio** (PRD §13.2): **hecho, sin probar en dispositivo y sin commit.** Saludo por hora + fecha en español, «Tu outfit destacado» (de los guardados: favoritos primero, luego mejor puntuación y más reciente; solo outfits completos; **no usa el clima de hoy**), «Últimos guardados» (hasta 4, abre la vista del outfit) y «Ver todos». Pendiente: que el destacado considere clima y ocasión del día («Outfit de hoy» con [Otro]), estados «prendas insuficientes (< 5)» y «sin conexión» de UX S-10, y «Prendas sin usar».
- **Flat lay** (vista principal del outfit, sin commit, sin probar en dispositivo): composición automática por tipo de prenda, 7 fondos, límite de 6 accesorios (aviso si hay más), maniquí 2D y 3D ocultos con `SHOW_MANNEQUIN_MODES = false`. Armario de ejemplo con 26 accesorios.
- **Verificar:** onboarding pasos 6–7 y clasificación de Mis outfits.
- **Clima:** ajuste «salgo a las X»; que ocultar la tarjeta persista; armar el outfit con prendas reales en los consejos.
- **Fotos:** accesorios en recorte y lote; varias prendas en una foto; el borrador pierde el recorte al recuperarse; la bandeja del lote no tiene «Corregir imagen».
- **Post-MVP:** calendario, modo viaje/maleta, recomendaciones de compra, sincronización.
- **Fase 5:** validación con usuarios y publicación.

## C. Tendencias — calidad
- Las 18 tendencias están en **borrador sin revisión de estilista**; no hay datos de otoño-invierno 2027/28; las permanentes son criterio editorial.
- Peso de tendencias en el motor (+0.15 de Preferencias) **sin calibrar**.
- Catálogo descargable **sin firma digital**.
- Mecanismo de actualización continua (quién propone, quién aprueba): hoy es manual; la IA solo podría redactar borradores.

## D. IA y servidor
- Worker `stylemate-ai`: clave compartida, 10/min (texto) y 5/min (imagen) por IP; **sin token de app**, así que no frena abuso decidido.
- Precisión del reconocimiento por visión **sin medir**.
- Modo con clave propia solo cubre «Explicar con IA».
- Texto del prompt duplicado (app y Worker): una prueba cubre el de texto, no el de visión.

## E. Deuda técnica
- `SaveGarmentTest` (Robolectric) no corre en este entorno.
- Carga por lote en cola dentro de la app (sin WorkManager): se pierde si el sistema cierra la app.
- Sin pruebas de interfaz ni en dispositivo; ML Kit y la migración 2→3 solo probados parcialmente.

## Hecho (para no repetir)
Fases 0–3, módulo fotográfico y editor, guía de fotos, clima automático por horas, armario de ejemplo, filtro de perfil de vestimenta, carga por lote, catálogo de tendencias + afinidad en el motor + descarga, detección local de color/estampado, IA de texto y de visión por Worker, Worker de catálogo.

## Maniquí v1.6 (sin commit, a la espera de autorización)
- Hecho: complexión (Delgada/Media/Robusta) en la figura; ancho de la prenda según su corte (slim/regular/holgado/oversize); calzado detrás del pantalón; sombra de piso; modal «Así se vería tu outfit» a pantalla completa con ampliar/pellizco, lista «Prendas usadas» (foto recortada / con fondo / dibujo ilustrativo) y aviso de representación ilustrativa; caché en memoria de imágenes procesadas y decodificación reducida.
- Pendiente: validar en el teléfono con fotos reales los 10 escenarios; «altura visual» no implementada (se reporta como limitación); sombras grises entre las piernas de un pantalón real; sin simulación de tela.

## P2 — Maniquí 3D realista (estado)
- Hecho y verificado en el entorno de desarrollo: base MakeHuman CC0, 4 complexiones × 3 siluetas por morph targets en CPU, brazos bajados con skinning, cabeza lisa sin rostro, pruebas automáticas (196 en `:core:model`, 0 fallos), renders de evidencia (rasterizador por software sobre la misma malla) en `stylemate-android/dist/p2/`.
- Hecho pero **sin ejecutar en un dispositivo**: visor Filament (`Mannequin3DViewer.kt`), entrada «Maniquí 3D (prueba)» en el diálogo del maniquí.
- Pendiente (requiere teléfono): FPS ≥ 30, tiempo de carga, memoria, rotación ±35°, zoom, cambio de complexión, entrar/salir repetido y fugas, captura de pantalla Android, aspecto real de iluminación y sombra de contacto en Filament.
- Limitaciones conocidas: ver `P2_1_INFORME.md` (la rayita de la boca, el sombreado bajo la mandíbula, las sombras del cuello y el relieve del torso se corrigieron en P2.1; quedan limitaciones menores y los cruces auditados).

## Color Intelligence — C1 y C2 (sin commit, a la espera de autorización)
- **C1 — Color Detection Engine: CERRADA CON OBSERVACIONES DE VALIDACIÓN EN DISPOSITIVO.**
  - Aprobado (pruebas JVM): detección en prendas y accesorios; RGB/Lab medidos; secundarios y proporciones; confianza y calidad; persistencia (`item_color_analysis`, Room v4); correcciones manuales; I-03; migración 3→4 con Room real vía Robolectric; respaldo/restauración v3 y v4; compatibilidad histórica de la asignación (mismo RGB de entrada ⇒ mismo color nombrado y misma clase); funcionamiento sin red.
  - Arquitectura congelada: `measuredRgb`/`measuredSecondaryRgb` (medición) separados de `primaryRgb`/`secondaryRgb` (representación de compatibilidad); atributo confirmado por la persona independiente (I-03). No hay un segundo algoritmo histórico.
  - Diferencias aceptadas: ≈5 % de los artículos en fotos realistas cambian de color nombrado vecino por una medición más cercana al color real (en el arnés: `a12`, `a16`, `a20`); la sensibilidad del generador a esos cambios es asunto de **C5**.
  - **Pendientes (NO ejecutados):** (1) `MigrationTest` instrumentada en dispositivo/emulador; (2) instalación sobre una versión anterior con datos reales; (3) análisis, persistencia, cierre y reapertura en teléfono; (4) rendimiento y memoria; (5) modo avión.
- **C3 — Personal Color Analysis: C3.0–C3.3 aprobadas; C3.4 (interfaz del flujo, sin integrar el generador) ejecutada y entregada, a la espera de tu revisión.** C3.4: flujo cámara/galería → ajuste y confirmación del rostro → rasgos declarados → resultado (estación, paleta, confianza, aviso «provisional») → guardar/corregir/borrar; `FLAG_SECURE`; interruptor de respaldo (apagado por defecto, una exportación); repositorio inyectado. Validado solo en JVM/compilación/inspección estática; **pendiente en dispositivo**: recorrido visual, cámara, `FaceDetector`, memoria, `FLAG_SECURE` en «recientes», TalkBack. C3.5 y la integración con el generador no han empezado. No empezar C3.5 sin aprobación.
- **C2 — CERRADA Y CONGELADA TÉCNICAMENTE; PENDIENTE DE INTEGRACIÓN EN C5.** Cierre y auditoría final en `C2_COLOR_HARMONY.md` §19. Limitación aceptada: «La redistribución de masa cromática derivada del tope de accesorios de 0.6 puede producir variaciones de compatibilidad cuando se añaden nuevos accesorios… se evaluará en C5 con datos del generador y outfits reales. No se autoriza modificar la fórmula de C2 durante C3.» (440 de 6 400 pasos, hasta +0.13; no desapareció.) Archivos congelados: `ColorHarmonyEngine`, `HarmonyModels`, `HarmonyInputs`. Estado anterior: (Ronda R3 de estabilización, calibración y validación; a la espera de tu revisión y aprobación expresas.) `core/model/.../color/` (`ColorHarmonyEngine`, `HarmonyModels`, `HarmonyInputs`). Coexiste con `engine/Harmony`; el generador no lo usa hasta C5. Sin red, sin persistencia, sin migraciones. Detalle y matrices: `docs/stylemate-ai/C2_COLOR_HARMONY.md`.
  - **R4 (estabilidad y accesorios): hecha, a la espera de tu revisión.** Rueda sin cambios; dos ajustes mínimos (transición vecinos→abierto de 40°; viveza del recorte = 2.º color más intenso). Perturbación RGB ±1/±2/±3/±5 sobre 23 colores: Δ de compatibilidad máx 0.03 / 0.07 / 0.12 / 0.17 (antes 0.06 / 0.15 / 0.22 / 0.31). 416 pruebas JVM en `core:model`, 23 en `core:data`, `assembleDebug` correcto. Evidencia en `C2_COLOR_HARMONY.md` §17.
  - **R5 (tope de accesorios): hecha, a la espera de tu revisión.** Defecto corregido: el umbral del 4 % y el desvanecimiento se medían sobre el peso ya repartido por el tope y un accesorio más podía expulsar a otro (20 de 6 400 pasos); ahora se miden sin tope (0 exclusiones inducidas; idéntico al anterior bajo el tope). Queda sin resolver una consecuencia del presupuesto fijo: por encima del tope un accesorio nuevo reparte la masa y la cifra puede subir (440 de 6 400 pasos, 6.9 %, hasta +0.13; antes 9.0 % y +0.14). Demostración y alternativas en `C2_COLOR_HARMONY.md` §18. 431 pruebas JVM en `core:model`, 23 en `core:data`.
  - Observaciones abiertas (no bloquean el cierre técnico): calibración estética con personas y fotografías reales; pesos de accesorios en la vida real; ruido de matiz amplificado hasta 3.2× en rojos/naranjas y azules/violetas (café ±32° con ruido de ±3 RGB); rojo–verde complementarios por tradición, no por percepción; cruzar la compuerta de validez de 0.35 cambia el conjunto evaluado; esquemas de 3+ matices con etiqueta discreta (±25°); umbrales y pesos son parámetros iniciales; rendimiento en teléfono sin medir; por encima del tope de accesorios (suma de pesos de rol > 0.6) añadir un accesorio conflictivo puede subir la cifra hasta +0.14 (el tope reparte una masa fija; tema de C5); datos de C1 probados solo con imágenes sintéticas, no fotografías.
  - Restricciones para C5: no mezclar la cifra de C2 con la de `Harmony` sin recalibrar; `compatibility` puede ser `null`; el rango es una banda heurística, no un intervalo estadístico.
  - Corregido: A1 temperatura de neutros, A2 neutros/casi neutros/cromáticos por croma y luminosidad, A3 influencia progresiva de accesorios, M1 umbral del 4 % en enteros e independiente del orden, M2 artículos repetidos por rol, M3 trazabilidad por artículo y por color, M4/B2 explicaciones coherentes, M6/M8 I-03 sin mezclas y con procedencia, M7 confianza separada de la compatibilidad, B1/B4 validación de entradas, B3 prueba de NEAR_MATCH.
  - Pendiente de calibrar con datos reales (hipótesis, no errores): umbrales de croma (5/15/22/28, continuos), anclas y tolerancias de la rueda de moda derivada de Lab (rojo+verde, morado+amarillo, azul+naranja, amarillo+violeta ya salen complementarios), pesos por rol, pendiente de la penalización de acentos (≈ −0.017 por punto porcentual), bono +0.03 del acento sobre neutros, política de confianza (0.50 / 0.75).
  - Sin validar en dispositivo ni con una persona (estética).
