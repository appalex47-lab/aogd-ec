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
- **Inicio:** «recomendación destacada» y «últimos outfits» (PRD §13.2).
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
