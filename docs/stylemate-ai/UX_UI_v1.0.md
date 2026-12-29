# STYLEMATE AI — Documento UX/UI v1.0

- **Estado:** Línea base v1.0, decisiones abiertas resueltas (Fase 0 del PRD)
- **Base:** [PRD_v1.0.md](PRD_v1.0.md)
- **Plataforma:** Android, teléfono en vertical (referencia 360×800 dp; debe adaptarse de 320 a 480 dp de ancho)
- **Idioma:** español (México)
- **Fecha:** 2026-12-12

Convenciones: `[ ]` botón · `( )` opción única · `[x]` selección · `▢` imagen · `…` contenido variable. Los wireframes son de estructura y jerarquía, no de acabado visual. Los IDs de pantalla (S-xx) y flujo (F-xx) se usan para trazar criterios de aceptación (AC-xx del PRD §21).

---

## 1. Principios de experiencia

1. **Fotografía primero.** La ropa real es el contenido; la interfaz es el marco (PRD §17.1).
2. **Un outfit en menos de 3 toques** desde Inicio con un contexto ya conocido; máximo 6 pasos con configuración completa.
3. **Nunca bloquear por datos faltantes.** Todo campo salvo categoría es opcional al registrar una prenda (AC-05).
4. **Honestidad sobre la IA.** Cada dato muestra su procedencia (confirmado / sugerido por IA / desconocido). Nada estimado parece confirmado (PRD §6.4).
5. **Control del usuario.** Toda propuesta se puede modificar, sustituir, rechazar. Toda acción destructiva se puede deshacer o confirmar.
6. **Offline sin fricción.** Lo local nunca muestra error de red; lo remoto degrada con mensaje claro y alternativa manual.
7. **Lenguaje inclusivo y neutral.** Sin "ropa de hombre/mujer" como filtros; "perfil de vestimenta" es opcional en su efecto y nunca oculta categorías.
8. **Una acción primaria por pantalla.**

## 2. Mapa de navegación

```
Arranque ─► (primera vez) Onboarding S-01..S-07 ─► Inicio
        └─► (usuario existente) Inicio

Barra inferior (5 destinos, siempre visible salvo en flujos modales):
 ┌────────┬─────────┬──────────────┬────────────┬────────┐
 │ Inicio │ Armario │ Crear outfit │ Mis outfits│ Perfil │
 └────────┴─────────┴──────────────┴────────────┴────────┘

Inicio S-10 ─► Crear outfit S-30 | Detalle outfit S-42 | Armario S-20
Armario S-20 ─► Detalle prenda S-22 ─► Editar prenda S-23
            └─► Agregar prenda (modal) S-21 ─► Análisis S-24 ─► Confirmar S-25
Crear outfit S-30 ─► Generando S-31 ─► Resultados S-32 ─► Detalle outfit S-33
                                                      └─► Sustituir pieza S-34
Mis outfits S-40 ─► Detalle outfit S-33 ─► Editar outfit S-41
Perfil S-50 ─► Estilo S-51 · Colores S-52 · Cabello S-53 · Clima/ubicación S-54
            ─► Privacidad e IA S-55 · Almacenamiento y respaldo S-56 · Eliminar datos S-57
```

Reglas de navegación: la barra inferior conserva el estado de cada pestaña; "Atrás" del sistema retrocede dentro de la pestaña y, en la raíz, regresa a Inicio y luego sale; los flujos modales (agregar prenda, generar outfit) se cierran con ✕ y piden confirmar si hay cambios sin guardar.

## 3. Flujos principales

### F-01 Primer uso (onboarding)
Bienvenida → Cómo funciona → Perfil básico → Estilos → Perfil de vestimenta → Permisos opcionales (cámara/ubicación se piden en contexto, aquí solo se explican) → Primera prenda → Inicio.
- Salida en cualquier paso con "Omitir por ahora" salvo los dos campos obligatorios (perfil de vestimenta, ≥1 estilo). Completar después desde Perfil.
- Meta: < 90 s hasta Inicio.

### F-02 Registrar prenda (AC-02, AC-03, AC-04, AC-05)
```
Armario ─ [+] ─► ¿Cámara o galería? ─► captura/selección ─► vista previa
  ─► (¿IA activada y consentimiento vigente?)
       sí ─► Análisis (S-24) ─► sugerencia
       no ─► formulario manual vacío
  ─► Confirmar/corregir (S-25) ─► Guardar ─► Armario (prenda nueva resaltada) + opción "Agregar otra"
```
- Modo ráfaga: tras guardar, "Agregar otra" regresa a cámara en 1 toque.
- Si falla la IA o no hay red: se conserva la foto y se abre el formulario manual; mensaje no bloqueante.

### F-03 Generar outfits (AC-09..AC-15)
```
Inicio/Crear ─► S-30 (contexto) ─► [Generar] ─► S-31 (progreso) ─► S-32 (3–5 propuestas)
  ─► abrir propuesta S-33 ─► [Sustituir pieza] S-34 ─► vuelve a S-33 (validado)
  ─► [Guardar] / calificar / [Marcar como usado]
```
- Atajo desde Inicio: "Outfit de hoy" prellena ocasión según última elección y clima actual.
- El motor corre local; si hay IA remota para explicaciones y no hay red, las explicaciones usan plantillas locales.

### F-04 Sustituir una pieza (AC-12)
S-33 → tocar pieza → S-34 (alternativas compatibles ordenadas por puntuación, con "No hay más compatibles" si se agotan) → elegir → S-33 con outfit revalidado y puntuación actualizada.

### F-05 Guardar, calificar y usar (AC-16, AC-17)
Calificar: Me encanta · Me gusta · Cambiaría algo · No me gusta. "Ya lo utilicé" es un botón aparte (registra fecha). "Cambiaría algo" abre S-34 directamente. "No me gusta" pregunta opcionalmente el motivo (colores, prendas, formalidad, otro) en un chip-row omitible.

### F-06 Consentimiento de IA remota (AC-19)
Primera vez que se solicita análisis: hoja modal "Análisis con IA" explicando qué se envía (solo la foto de esa prenda), a quién, retención, y que es opcional. Acciones: **Permitir esta vez** · **Permitir siempre** · **Ahora no (llenar manualmente)**. Revocable en S-55 en cualquier momento.

### F-07 Eliminar datos / prendas (AC-20)
Prenda: menú ⋮ → Eliminar → diálogo de confirmación → snackbar "Prenda eliminada · Deshacer" (7 s; la eliminación física de la foto ocurre al expirar). Datos totales: S-57 con confirmación escrita ("ELIMINAR") y resumen de lo que se borra.

## 4. Especificación de pantallas

Cada pantalla: propósito, wireframe, estados, comportamiento.

### S-01 Bienvenida
```
┌──────────────────────┐
│        ▢ logo        │
│  StyleMate AI        │
│  Tu armario. Tu      │
│  estilo. Tu asesor.  │
│                      │
│  [ Comenzar ]        │
│  Ya tengo copia de   │
│  respaldo → Restaurar│
└──────────────────────┘
```
Restaurar abre selector de archivo de respaldo (S-56) con validación de integridad.

### S-02 Cómo funciona
Tres tarjetas deslizables: 1) Fotografía tu ropa, 2) Dinos cómo te sientes y qué harás, 3) Recibe outfits con tus prendas. Cuarta línea fija: "Tus fotos se quedan en tu teléfono." Indicador de página, [Siguiente], "Omitir".

### S-03 Perfil básico
Campos: alias (opcional), rango de edad (opcional). [Continuar] siempre activo.

### S-04 Estilos (obligatorio ≥1)
Chips multiselección con los 15 estilos del PRD §5.3; cada chip muestra una foto de referencia opcional. Contador "2 elegidos". [Continuar] deshabilitado con 0 y texto de ayuda "Elige al menos uno".

### S-05 Perfil de vestimenta (obligatorio)
Opciones de selección única, redactadas de forma neutral: "Prendas tradicionalmente masculinas", "Prendas tradicionalmente femeninas", "Mezcla de ambas", "Sin preferencia", "Prefiero no decir". Texto fijo: "Esto solo ajusta qué te sugerimos primero. Siempre podrás usar cualquier prenda."

### S-06 Permisos
Pantalla informativa (no dispara permisos del sistema): cámara y ubicación se piden cuando se necesitan; ubicación es opcional (se puede escribir una ciudad). [Entendido].

### S-07 Primera prenda
Invita a registrar 1 prenda (o "Agregar después"). Entra a F-02. Al volver, Inicio muestra tarjeta de progreso "Registra 5 prendas para tus primeras propuestas" (ver §6 umbral mínimo).

### S-10 Inicio
```
┌──────────────────────┐
│ Buenos días, Ale     │
│ vie 12 dic · ☀ 24°   │  ← toca: detalle clima
│ ┌──────────────────┐ │
│ │ Outfit de hoy    │ │  ← tarjeta destacada (mejor propuesta
│ │ ▢▢▢▢ fotos       │ │     reciente o CTA si no hay)
│ │ Smart casual     │ │
│ │ [Ver] [Otro]     │ │
│ └──────────────────┘ │
│ [ Crear outfit ]     │  ← acción primaria
│ Últimos guardados  → │
│ ▢ ▢ ▢ ▢              │
│ Prendas sin usar   → │  ← aparece con historial
└──────────────────────┘
```
Estados:
- **Sin prendas:** tarjeta vacía "Empieza fotografiando tu primera prenda" + [Agregar prenda]; "Crear outfit" deshabilitado con explicación.
- **Prendas insuficientes (< mínimo):** CTA con progreso "3 de 5 prendas".
- **Sin clima / offline:** chip "Clima de las 09:14 (sin conexión)" o "Clima no disponible · Elegir ciudad".
- **Con recomendación:** se calcula localmente al abrir y se cachea; no bloquea la carga de la pantalla (esqueleto de tarjeta).

### S-20 Armario
```
┌──────────────────────┐
│ Armario (48)    🔍 ⚙ │
│ [Todo][Arriba][Abajo]│  ← chips con scroll horizontal
│ [Completas][Capas]   │
│ [Calzado][Accesorios]│
│ Filtros ▾  (2)       │  ← color, estado, temporada,
│ ┌───┐┌───┐┌───┐      │     formalidad, favoritas
│ │▢  ││▢  ││▢  │      │
│ └───┘└───┘└───┘      │
│                  [+] │  ← FAB agregar
└──────────────────────┘
```
- Rejilla de 3 columnas (2 en pantallas < 360 dp o con texto grande), miniaturas con carga progresiva y paginación.
- Insignias: ★ favorita, 🧺 lavandería, ⚠ datos incompletos (no bloquea).
- **Estados:** vacío ("Tu armario está vacío" + ilustración + [Agregar prenda]); sin resultados de filtro ("Ninguna prenda coincide" + [Limpiar filtros]); cargando (esqueletos); error de lectura ("No pudimos leer tus prendas" + [Reintentar], sin perder datos).
- Selección múltiple (mantener pulsado): cambiar estado de varias (p. ej. a lavandería), eliminar.

### S-21 Agregar prenda (hoja modal)
Opciones: **Tomar foto** · **Elegir de galería** · (cancelar). Permiso de cámara solicitado aquí; si se niega: mensaje "Sin acceso a la cámara" + [Elegir de galería] + [Abrir ajustes].
Cámara (CameraX): guía de encuadre "Prenda extendida sobre fondo liso, buena luz", cuadrícula, botón de disparo, volver a tomar / usar foto. Detección de baja luz → aviso "Poca luz, la foto puede quedar borrosa" (no bloquea).

### S-24 Análisis
Foto con animación de escaneo y texto "Analizando tu prenda…". [Cancelar y llenar manualmente] siempre visible. Tiempo máximo de espera 15 s, luego pasa al formulario con aviso "No pudimos analizarla. Puedes completarla tú." Sin red: se omite la pantalla y se muestra aviso discreto.

### S-25 Confirmar prenda
```
┌──────────────────────┐
│ ✕  Nueva prenda      │
│      ▢ foto          │
│ Categoría*  Camisa ▾ │ ✦ sugerido
│ Subcategoría Oxford ▾│ ✦
│ Color  ● Azul marino │ ✦   Secundarios ○ Blanco
│ Patrón  Liso ▾       │ ✦
│ Material  No sé ▾    │ ?  desconocido
│ Corte  Regular ▾     │ ✦
│ Formalidad ◄──●──►   │
│ Temporada  ☀ ❄ ⛅    │
│ Nombre (opcional)    │
│ [ Guardar prenda ]   │
└──────────────────────┘
```
- Insignia por campo: ✓ confirmado (usuario) · ✦ sugerido por IA (toque para aceptar/cambiar) · ? desconocido. Editar un campo lo marca ✓.
- Los ✦ no se guardan como confirmados hasta que el usuario toca "Guardar" tras revisarlos; al guardar sin tocar, quedan como "IA" (procedencia conservada).
- Material: opciones + "No sé" (AC-05). Composición solo editable manualmente, con ayuda "Búscala en la etiqueta".
- Único obligatorio: categoría. Guardar deshabilitado sin ella.
- Salir con cambios: "¿Descartar esta prenda?" [Seguir editando] [Descartar].

### S-22 Detalle de prenda
Foto grande (varias en carrusel), atributos con insignias de procedencia, estado (disponible/lavandería/…), veces usada, última vez, "Aparece en N outfits". Acciones: ★ favorita, Editar, ⋮ (Cambiar estado, Reemplazar foto, Eliminar). Botón "Crear outfit con esta prenda" (fija la prenda como ancla en S-30).

### S-23 Editar prenda
Misma estructura que S-25 sobre una prenda existente; cambios con guardado explícito.

### S-30 Crear outfit
```
┌──────────────────────┐
│ ✕ Crear outfit       │
│ ¿Cómo te sientes?    │
│ 😎 ⚡ 😌 ✨ 🔥 🧠 🎨 ❤️ 🌿 │  (1 elegido)
│ ¿Qué quieres        │
│ proyectar? (opcional)│  mismas opciones, "igual que mi ánimo"
│ ¿Para qué es?        │
│ [Trabajo][Cita]…     │  ocasión (1)
│ Formalidad  ◄─●─►    │  se sugiere según ocasión
│ Clima  ☀ 24° (hoy) ✎ │
│ ▸ Más opciones       │  actividad, horario, duración,
│                      │  comodidad vs apariencia, ancla
│ Atrevimiento         │
│ (Seguro)(Equilibrado)│
│ (Atrevido)           │
│ [ Generar outfits ]  │
└──────────────────────┘
```
- Mínimo para generar: **ocasión**. Ánimo y proyección tienen valor por defecto "Sin elegir"/"Igual que ánimo".
- Los chips de ánimo incluyen texto además del emoji (accesibilidad).
- "Más opciones" colapsada por defecto; recuerda la última configuración.
- Prenda ancla opcional: "Quiero usar esta prenda" (selector del armario).
- Clima: toca ✎ para elegir ciudad manual o desactivar clima ("Ignorar clima").
- Estado de armario insuficiente: banner "Con tus prendas actuales solo puedo armar 2 combinaciones" no bloquea; si 0 combinaciones posibles, ver S-32 vacío.

### S-31 Generando
Animación sobria + texto de etapas ("Revisando tu armario", "Combinando colores", "Ajustando al clima"). Local = normalmente < 2 s; si tarda > 5 s muestra [Cancelar]. Sin pantalla de error de red (el motor es local).

### S-32 Resultados
```
┌──────────────────────┐
│ ←  3 propuestas      │
│ ┌──────────────────┐ │
│ │ Smart casual     │ │ ← carrusel vertical de tarjetas
│ │ ▢ composición    │ │
│ │ ● ● ○ paleta     │ │
│ │ Fresco·Elegante  │ │
│ │ ♡ Guardar [Ver]  │ │
│ └──────────────────┘ │
│ ┌──────────────────┐ │
│ │ …                │ │
│ └──────────────────┘ │
│ [ Regenerar ]        │
└──────────────────────┘
```
- 3–5 tarjetas cuando haya variedad; si hay menos, se muestran las válidas con aviso explicativo (nunca se rellenan con combinaciones ficticias — PRD §7.8).
- **Vacío (0 válidas):** "No encontré combinaciones con tus prendas disponibles para esta ocasión" + causas concretas ("No tienes calzado formal disponible", "3 prendas están en lavandería") con acciones: [Ver prendas en lavandería] [Agregar prenda] [Ajustar ocasión].
- Regenerar produce propuestas distintas a las ya vistas en la sesión.

### S-33 Detalle de outfit
```
┌──────────────────────┐
│ ←  Smart casual   ⋮  │
│ ▢ composición grande │
│ Prendas              │
│ ▢ Camisa lino  [↻]   │ ← ↻ sustituir
│ ▢ Pantalón     [↻]   │
│ ▢ Tenis        [↻]   │
│ ▢ Reloj    [↻] [✕]   │ ← accesorio opcional: quitar
│ Paleta ●●●  Neutros + │
│ acento · armonía …   │
│ Clima: ligero, 24°   │
│ Peinado: texturizado │
│  natural (sugerencia)│
│ Por qué lo recomiendo│
│ "Lino y tenis blancos│
│  …"                  │
│ ¿Qué opinas?         │
│ [Me encanta][Me gusta]│
│ [Cambiaría algo][No] │
│ [ Guardar ] [Ya lo usé]│
└──────────────────────┘
```
- La explicación proviene de plantillas locales o IA opcional, y se genera **sobre las prendas ya decididas** por el motor.
- Pieza eliminada de la base: se muestra como "Prenda no disponible" gris, sin foto reconstruida (PRD §12.4).
- Peinado: etiqueta "Sugerencia" y sin imagen simulada.
- Puntuación: indicador cualitativo (Muy buena / Buena / Aceptable) con detalle expandible por criterio; nunca solo color.

### S-34 Sustituir pieza
Hoja inferior: foto de la pieza actual, lista de alternativas compatibles ordenadas por puntuación con la razón corta ("Mismo tono, más formal"). Filtro "Mostrar también no recomendadas" (apagado por defecto) que, si se activa, marca la advertencia de incompatibilidad (el usuario decide; la restricción dura de disponibilidad nunca se salta). Vacío: "No hay otras prendas compatibles".

### S-40 Mis outfits
Pestañas: **Favoritos · Historial · Calendario (post-MVP, oculto)**. Filtros por clasificación (Trabajo, Casual, Formal, Eventos, Viajes, Otros). Tarjetas con miniatura compuesta, nombre, fecha de último uso. Vacío: "Aún no guardas outfits" + [Crear outfit]. Acciones por tarjeta: duplicar, editar, eliminar, marcar como usado.

### S-41 Editar outfit
Cambiar nombre, clasificación, piezas (usa S-34), notas. Guardar explícito.

### S-50 Perfil
Lista: Estilos · Perfil de vestimenta · Colores · Cabello · Clima y ubicación · Privacidad e IA · Almacenamiento y respaldo · Eliminar datos · Acerca de. Cabecera con alias y conteos (prendas, outfits).

### S-51 Estilos / S-52 Colores / S-53 Cabello
- S-51: mismos chips de S-04.
- S-52: favoritos y evitados con selector de paleta nombrada; un color no puede estar en ambas listas. Aviso "Evitados se respetan siempre en las propuestas".
- S-53: largo, textura, peinado habitual, preferencias; fotos de referencia opcionales (locales). Todo opcional; sin dato → el motor no propone peinado específico y lo indica.

### S-54 Clima y ubicación
Modos: usar ubicación del dispositivo · ciudad manual · desactivar clima. Muestra hora de la última consulta. La ubicación no se guarda tras obtener la ciudad/coordenadas salvo la ciudad manual elegida.

### S-55 Privacidad e IA
Interruptores: **Análisis de prendas con IA remota** (apagado por defecto), **Explicaciones con IA remota** (apagado por defecto). Lista clara de servicios externos usados (clima, IA), qué envían y cuándo. Enlace "Ver política". Estado del consentimiento y botón [Revocar].

### S-56 Almacenamiento y respaldo
Uso de espacio (fotos, miniaturas, base de datos), [Optimizar miniaturas], [Crear respaldo] (archivo local, cifrado opcional con contraseña propia), [Restaurar respaldo] con validación de integridad y versión de formato; si es de versión posterior: "Este respaldo es de una versión más nueva de la app". Falta de espacio: aviso previo a crear respaldo con el espacio estimado.

### S-57 Eliminar datos
Opciones granulares: historial y feedback · outfits · prendas y fotos · perfil · **todo**. Cada una muestra qué se borrará y requiere confirmación; "todo" exige escribir ELIMINAR. Tras borrar: confirmación y regreso a S-01.

## 5. Estados transversales

| Situación | Comportamiento |
| --- | --- |
| Cargando listas | Esqueletos con la forma final; sin spinners a pantalla completa |
| Sin conexión | Solo afecta clima y IA remota; chip discreto, nunca diálogo bloqueante |
| Permiso de cámara denegado | Mensaje + galería + abrir ajustes; si "no volver a preguntar", solo ajustes |
| Permiso de ubicación denegado | Ofrecer ciudad manual; el resto sigue igual |
| Sin espacio | Aviso antes de guardar foto; permite guardar sin foto original usando solo miniatura comprimida solo si el usuario lo acepta |
| Foto corrupta o ilegible | "No pudimos abrir esta imagen" + [Elegir otra] |
| Cierre inesperado durante registro | Borrador de la prenda recuperable: "Tienes una prenda sin terminar" |
| IA devuelve datos inválidos | Se descartan los campos inválidos; formulario manual en esos campos; sin mensaje técnico |
| Prenda eliminada que estaba en outfits | "Prenda no disponible" en el outfit; el outfit sigue consultable |
| Muchas prendas (500+) | Paginación y miniaturas; búsqueda local indexada |
| Fallo de escritura en base de datos | Mensaje claro con [Reintentar]; la entrada del usuario no se pierde |

## 6. Reglas de contenido y tono

- Español de México, tuteo, frases cortas, sin tecnicismos ("análisis con IA", no "inferencia").
- La app **sugiere**, no ordena: "Te propongo…", "Podrías probar…".
- Todo texto de procedencia: "Sugerido por IA · revísalo" / "Confirmado por ti" / "No lo sabemos".
- Nunca "Esto te favorece" como diagnóstico; en colorimetría, "Combina bien con…".
- Errores: qué pasó + qué puede hacer (ej. "No pudimos analizar la foto. Puedes completar los datos tú.").
- Umbral mínimo de armario para generar: **1 superior + 1 inferior (o 1 prenda completa) + 1 calzado**; por debajo, la app guía qué falta en lugar de fallar.

## 7. Sistema de diseño aplicado

- **Paleta (PRD §17.2):** Marfil `#F6F3EE` fondo, Blanco `#FFFFFF` superficies, Carbón `#242424` texto y acción primaria, Gris cálido `#8C8984` texto secundario, Arena `#D9CBB8` y Taupe `#A99A88` acentos/chips. Estados (éxito, aviso, error) con tonos propios que cumplan contraste y siempre con icono + texto.
- **Tipografía:** titulares serif editorial; cuerpo sans legible; escala en `sp` para respetar el tamaño de fuente del sistema (hasta 200 %).
- **Espaciado:** rejilla de 4 dp; márgenes laterales 16 dp; áreas táctiles ≥ 48×48 dp.
- **Forma y elevación:** esquinas 12–16 dp en tarjetas, sombras suaves; las fotos sin recorte forzado (contain) en detalle y cover en rejillas.
- **Movimiento:** transiciones 150–250 ms, desactivables con "reducir animaciones" del sistema.
- **Tema:** claro como principal; oscuro previsto con la misma estructura (validar contraste en Fase 0).
- **Componentes:** OutfitCard, GarmentTile, ColorSwatchPicker, MoodChip, OccasionChip, ProvenanceBadge (✓/✦/?), CompatibilityIndicator, FilterBar, EmptyState, ConsentSheet, SnackbarUndo, SubstituteSheet. Cada uno se documenta con estados: normal, presionado, deshabilitado, foco, error, cargando.

## 8. Accesibilidad (verificable)

- Contraste mínimo WCAG AA (4.5:1 texto, 3:1 componentes).
- Todos los elementos interactivos con `contentDescription`/rol; las fotos de prendas con descripción generada de sus atributos ("Camisa Oxford azul marino, lisa").
- No depender del color: paleta de colores siempre con nombre ("azul marino"); estados con icono+texto.
- Orden de foco lógico, navegación con TalkBack y teclado externo.
- Texto escalable hasta 200 % sin truncar acciones; layouts con scroll.
- Gestos con alternativa en pantalla (mantener pulsado → botón "Seleccionar").
- Respetar "eliminar animaciones".

## 9. Instrumentación de UX (local, sin telemetría externa en el MVP)

Contadores locales y exportables para las pruebas con usuarios (PRD §2.2): tiempo de registro por prenda, outfits generados/guardados/usados, ediciones por outfit, rechazos, tiempo hasta primer outfit. No salen del dispositivo; el usuario las ve y puede borrarlas desde S-57.

## 10. Trazabilidad con la matriz de aceptación

| AC | Pantallas / flujos |
| --- | --- |
| AC-01 Perfil | S-03..S-05, S-50..S-53 |
| AC-02 Cámara | F-02, S-21 |
| AC-03 Galería | F-02, S-21 |
| AC-04 Corrección | S-25, S-23 |
| AC-05 Material desconocido | S-25 (opción "No sé") |
| AC-06 Persistencia | Borradores y guardado en S-25; todos los estados de S-20 |
| AC-07 Disponibilidad | S-22 (estado), S-32 vacío con causas |
| AC-08 Filtros | S-20 |
| AC-09, AC-10 Generación / restricciones | S-30, S-31, S-32 |
| AC-11 Fotos reales | S-32, S-33 |
| AC-12 Sustitución | F-04, S-34 |
| AC-13 Accesorios | S-33 (accesorios opcionales, quitables) |
| AC-14 Peinados | S-33, S-53 |
| AC-15 Clima y antigüedad | S-10, S-30, S-54 |
| AC-16 Favoritos | S-33, S-40 |
| AC-17 Feedback | F-05, S-33 |
| AC-18 Offline | §5 Sin conexión; S-20, S-40, S-33 |
| AC-19 Consentimiento | F-06, S-55 |
| AC-20 Eliminación | F-07, S-57, S-22 |

## 11. Plan de validación del diseño (cierre de Fase 0)

1. Prototipo navegable (Figma o equivalente) de F-01, F-02, F-03, F-04.
2. Pruebas moderadas con 5–8 personas de perfiles distintos (hombres, mujeres, expresiones de vestimenta diversas, distintas edades): tareas "registra 3 prendas", "obtén un outfit para una cita", "cambia los zapatos", "borra tus datos".
3. Criterios de aprobación: tareas completadas sin ayuda, tiempo de registro por prenda, comprensión de las insignias ✓/✦/?, comprensión del consentimiento de IA, hallazgos de accesibilidad con TalkBack.
4. Los umbrales numéricos se fijan después de la primera ronda (consistente con PRD §2.2).

## 12. Decisiones tomadas (delegadas por el usuario el 2026-12-12)

| # | Decisión | Resolución | Razón |
| --- | --- | --- | --- |
| 1 | Consentimiento de IA remota | Se ofrecen **"Permitir esta vez"**, **"Permitir siempre"** y **"Ahora no"**. "Siempre" es revocable en S-55 y la app recuerda al usuario que está activo en Privacidad. | Evita fricción al registrar muchas prendas sin quitar control; cumple PRD §15.4. |
| 2 | Umbral mínimo del armario | **1 superior + 1 inferior (o 1 prenda completa) + 1 calzado.** Menos que eso: la app indica qué falta. Se muestran propuestas aunque sean menos de 3 si son válidas. | Permite probar el valor del producto pronto sin inventar combinaciones. |
| 3 | Puntuación del motor | Solo **etiqueta cualitativa** (Muy buena / Buena / Aceptable) con **detalle expandible por criterio**. La puntuación numérica queda solo en modo de depuración. | Un número da falsa precisión; las ponderaciones aún no están calibradas (PRD §7.7). |
| 4 | Dirección visual | Titulares **serif editorial**, cuerpo **sans** legible, fotografía de prendas sobre fondo neutro. Se valida en el prototipo y puede ajustarse tras la primera ronda de pruebas. | Coherente con PRD §17.1 (editorial, minimalista, centrada en fotografía). |
| 5 | Pestaña Calendario | **Oculta** hasta después del MVP. | El calendario es funcionalidad posterior (PRD §3.2). |

Estas resoluciones sustituyen las preguntas abiertas y son parte de la línea base UX/UI v1.0. Cualquier cambio posterior requiere aprobación (PRD §24).
