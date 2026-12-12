# StyleMate AI (nombre provisional) — Concepto de producto

> Documento de resguardo. Registra la propuesta original tal como se planteó (sin las imágenes de referencia).
> Estado: **superado por el [PRD v1.0](PRD_v1.0.md)**, que resuelve las 4 decisiones de la sección 9: Android exclusivamente (por ahora), fotografías reales de las prendas, almacenamiento local sin cuenta obligatoria (offline-first) y público de hombres y mujeres con experiencia adaptable.
> Fecha de resguardo: 2026-12-12.

**Tu armario. Tu estilo. Tu asesor personal.**

No es solo una app que combina ropa: es un **asesor de imagen personal inteligente** con un armario digital, que conoce las prendas del usuario, entiende qué quiere proyectar y propone outfits completos para cada situación. Debe funcionar para hombres y mujeres, sin limitar las recomendaciones a estereotipos de género.

**Experiencia buscada:** por la mañana, el usuario abre la app, indica cómo se siente y qué va a hacer, consulta el clima y en segundos recibe varias propuestas visuales con prendas que realmente tiene.

## 1. Concepto

Aplicación Android que:

- Digitaliza el guardarropa mediante fotografías.
- Identifica prendas y sus características.
- Construye combinaciones de ropa.
- Recomienda outfits según contexto, clima y estado de ánimo.
- Sugiere colores, accesorios, calzado y peinados.
- Aprende de los gustos y elecciones del usuario.

## 2. Módulos

### Módulo 1. Mi armario digital (corazón de la app)

El usuario fotografía cada prenda y la IA intenta identificarla.

| Característica | Ejemplo |
| --- | --- |
| Categoría | Camisa, pantalón, vestido, falda |
| Subcategoría | Camisa Oxford, jeans slim |
| Color | Azul marino |
| Colores secundarios | Blanco |
| Estampado | Liso, rayas, cuadros |
| Material | Algodón, lino, poliéster |
| Textura | Lisa, rugosa, tejida |
| Corte | Slim, regular, oversize |
| Formalidad | Casual, business casual, formal |
| Temporada | Calor, frío, entretiempo |

Si la IA no está segura, permite corregir o completar manualmente: material, ajustada/holgada, clima frío/cálido, formal/casual, detalles especiales.

Además:

- Estado de la prenda: disponible, en lavandería, fuera de temporada.
- Frecuencia de uso.
- Favorita.
- Varias fotografías de una misma prenda.

### Módulo 2. Mi asesor de outfits

Genera **3 a 5 propuestas** usando **exclusivamente prendas disponibles** en el armario. Cada propuesta incluye:

- Prenda superior.
- Prenda inferior o pieza principal.
- Calzado.
- Accesorios.
- Complementos (chamarra, abrigo, cinturón).
- Combinación de colores.
- Peinado recomendado.

No mezcla al azar: actúa como asesor de imagen (proporciones, texturas, armonía cromática, formalidad, contexto) y **explica brevemente por qué** recomienda cada combinación.

### Módulo 3. ¿Cómo me siento hoy?

Diferenciador clave. El usuario elige estado de ánimo / estilo a proyectar:

😎 Seguro · ⚡ Energético · 😌 Relajado · ✨ Elegante · 🔥 Atrevido · 🧠 Profesional · 🎨 Creativo · ❤️ Romántico · 🌿 Minimalista

Se distinguen dos cosas: **cómo se siente** la persona y **cómo quiere proyectarse** ante los demás (no necesariamente coinciden).

### Módulo 4. Contexto y ocasión

Preguntar o inferir dónde y para qué se vestirá.

| Variable | Opciones |
| --- | --- |
| Ocasión | Trabajo, cita, fiesta, boda, reunión |
| Formalidad | Informal, smart casual, formal |
| Actividad | Caminar, oficina, salir, evento |
| Horario | Mañana, tarde, noche |
| Duración | Algunas horas, todo el día |
| Imagen deseada | Profesional, sofisticada, relajada |
| Comodidad | Priorizar comodidad o apariencia |

Variable extra: **¿experimentar con algo diferente o ir a lo seguro?** (controla qué tan atrevidas son las propuestas).

### Módulo 5. Clima y condiciones ambientales

Consulta el clima de la ubicación del usuario y considera: temperatura actual, máxima y mínima, sensación térmica, probabilidad de lluvia, humedad, viento y radiación solar (si está disponible).

Ejemplo: con reunión y 29 °C no se recomienda un outfit de tres capas solo porque se vea bien. Equilibrio entre estética, comodidad y clima. También: llevar paraguas, evitar ciertos materiales, capa ligera para la noche.

### Módulo 6. Colorimetría y combinaciones

Más profundo que "estos dos colores combinan".

Reglas de armonía cromática: monocromática, análoga, complementaria, complementaria dividida, triádica, neutros con acentos de color.

Variables adicionales: contraste entre prendas, temperatura del color, saturación, intensidad, equilibrio visual.

Perfil opcional de colorimetría personal: subtono de piel, contraste natural, colores que favorecen, colores que prefiere evitar.

**No impone una paleta**: sugiere y permite experimentar.

### Módulo 7. Accesorios, calzado y peinados

- **Accesorios:** relojes, cinturones, bolsas y mochilas, lentes, joyería, bufandas, gorras.
- **Calzado:** tenis, zapatos formales, botas, mocasines, sandalias, calzado deportivo.
- **Peinados:** considera largo, tipo y textura del cabello, preferencia personal, forma del rostro (si el usuario la proporciona), ocasión y outfit seleccionado. Formal → peinado pulido; casual → natural y texturizado.
- Permite registrar fotografías de accesorios, zapatos y productos de cabello del usuario.

## 3. Inteligencia: la app aprende del usuario

Ejemplo de tarjeta "Tu recomendación del día" (clima cálido):

> **Propuesta 1 · Smart Casual** — Camisa de lino beige, pantalón azul marino, tenis blancos minimalistas, reloj plateado, peinado texturizado natural. Etiquetas: Fresco · Elegante · Versátil.
> ¿Qué opinas? **Me encanta / Cambiar algo / No me gusta**

La reacción alimenta el perfil de preferencias y mejora recomendaciones futuras.

También:

- Guardar outfits favoritos.
- Calendario de outfits.
- Evitar repetir combinaciones recientes.
- Registrar prendas poco utilizadas.
- Sugerir combinaciones con prendas olvidadas.
- Sustituir una sola prenda sin cambiar todo el outfit.
- Lista de prendas que complementarían el armario (detecta qué falta sin convertir la app en tienda).

## 4. Variables adicionales recomendadas

| Funcionalidad | Para qué sirve |
| --- | --- |
| Tipo de cuerpo y proporciones (opcional) | Considerar siluetas, cortes y proporciones |
| Preferencias de ajuste | Slim, regular, holgado |
| Nivel de comodidad | Evitar prendas que el usuario no disfruta |
| Repetición de ropa | Evitar repetir demasiado un outfit |
| Cuidado de prendas | Considerar materiales y restricciones de lavado |
| Presupuesto | Priorizar lo que ya tiene y sugerir compras dentro de un presupuesto |
| Tendencias | Incorporar inspiración sin imponer modas |
| Viajes | Outfits para varios días con pocas prendas |
| Dress code | Respetar códigos de vestimenta |
| Ocasiones especiales | Bodas, entrevistas, graduaciones, etc. |

**Modo maleta** (especialmente valioso): el usuario indica destino, fechas, actividades y clima; la app selecciona las prendas necesarias y arma combinaciones para todo el viaje sin llevar ropa innecesaria.

## 5. Cómo funciona la IA (no un único modelo)

Motor inteligente con responsabilidades separadas:

1. **Visión artificial:** identifica prendas, colores, patrones, texturas y características visibles.
2. **Armario estructurado:** almacena prendas, materiales, disponibilidad y preferencias.
3. **Motor de estilismo:** evalúa colores, proporciones, texturas, formalidad y coherencia.
4. **Motor contextual:** integra clima, ocasión, ánimo, actividad y horario.
5. **Generador de propuestas:** presenta outfits completos, explicaciones y alternativas.

Distinciones importantes:

- La IA no siempre puede determinar por foto si es algodón, lino o sintético: ese dato se marca como **estimado** y se confirma manualmente o con la etiqueta de composición.
- Se separan **generación de combinaciones** (prendas reales + reglas de estilismo) y **visualización** (idealmente fotos reales de las prendas).
- **La IA no debe inventar una prenda que no existe** en el armario y presentarla como propia.

## 6. Diseño de la app Android (mobile-first)

1. **Inicio:** saludo, clima, estado de ánimo y botón principal para generar outfits.
2. **Mi armario:** fotografías, categorías, filtros, edición y registro de prendas.
3. **Crear mi outfit:** ocasión, ánimo, clima, estilo y nivel de experimentación.
4. **Mis propuestas:** galería de outfits, combinaciones, accesorios, calzado y peinados.
5. **Mi perfil de estilo:** preferencias, colorimetría, proporciones, gustos y aprendizaje.

## 7. Arquitectura tecnológica recomendada

| Componente | Tecnología propuesta |
| --- | --- |
| Aplicación Android | Kotlin + Jetpack Compose |
| Base de datos | Room / SQLite |
| Fotografías | Almacenamiento local |
| Identificación de prendas | Modelo de visión artificial multimodal |
| Inteligencia de estilismo | Motor de reglas + IA generativa |
| Clima | API meteorológica |
| Ubicación | Servicios de ubicación Android |
| Sincronización futura | Backend y almacenamiento en nube |
| Notificaciones | Android notifications |

- Empezar **local en el dispositivo, sin cuenta obligatoria**.
- La identificación avanzada y la generación inteligente pueden requerir internet; prendas, preferencias y outfits guardados siguen disponibles sin conexión.
- Desde el inicio: consentimiento para procesar fotografías, opción de borrar imágenes y datos, protección de fotos personales, permisos de cámara y ubicación solo cuando sean necesarios, separación entre datos del armario y servicios de IA.

## 8. Plan de desarrollo por fases

- **Fase 1. Armario digital:** registro de usuario, fotos de prendas, identificación automática, corrección manual, categorías y materiales, base de datos del armario.
- **Fase 2. Generador de outfits:** combinaciones completas, armonía de colores, reglas de estilismo, calzado y accesorios, varias propuestas.
- **Fase 3. Inteligencia contextual:** estado de ánimo, ocasión, clima, formalidad, actividad y horario, peinados.
- **Fase 4. Personalización inteligente:** aprendizaje de gustos, favoritos, historial, calendario, recomendaciones cada vez más personalizadas.
- **Fase 5. Funcionalidades avanzadas:** modo maleta, colorimetría, análisis de proporciones, visualización avanzada, detección de prendas poco utilizadas.

## 9. Decisiones pendientes antes de construir

1. **Plataforma inicial:** (a) Android exclusivamente por ahora, o (b) Android primero pero preparado para iPhone.
2. **Visualización de outfits:** (a) fotografías reales de las prendas combinadas, (b) modelos virtuales, o (c) ambas.
3. **Almacenamiento del armario:** (a) en el teléfono sin cuenta obligatoria, (b) en la nube con cuenta y sincronización, o (c) local inicialmente con opción de sincronización.
4. **Público objetivo:** (a) hombres y mujeres desde el lanzamiento, (b) experiencia completamente neutral y adaptable, o (c) perfiles y experiencias diferenciadas.

Pendiente también: confirmar el nombre definitivo (hoy "StyleMate AI" es provisional).

## 10. Principios innegociables

1. **Conoce el armario real:** no recomienda ropa que el usuario no tiene, salvo que esté activado un modo de inspiración o compras.
2. **Piensa como estilista:** entiende cortes, proporciones, materiales, ocasión y coherencia visual, no solo colores.
3. **Aprende del usuario:** cada outfit aceptado, rechazado o modificado mejora la comprensión de su estilo.

Objetivo: que se sienta como tener un asesor de imagen disponible todos los días, no como un catálogo de ropa con IA.

## Siguiente paso

Redactar el **PRD (documento maestro de producto)** con funcionalidades, reglas de negocio, pantallas, experiencia de usuario, arquitectura, lógica de recomendaciones y criterios de aceptación, para construir la app Android por etapas sin improvisar ni perder funcionalidades.
