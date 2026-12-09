# P1.1 · Registro de cambios

Fecha de implementación: 2026-11-28. Alcance: documentación operativa del portal (`index.html`). Estado: **cambios en el árbol de trabajo, sin commit, push ni publicación** (pendientes de autorización expresa).

Resumen de archivos: `index.html` modificado (1 file changed, 2822 insertions(+), 272 deletions(-); el volumen se debe a que los datos de actividades y de la cadencia pasaron a un formato legible con una ficha de 14 campos por actividad); `docs/P1.1/` nuevo (matriz, agenda y cadencias, este registro, reporte de pruebas y script de verificación). **No se modificaron** las herramientas (`herramientas/`), su lógica ni la configuración de Supabase.

## Cambios por sección del portal

| Sección | Antes | Ahora |
|---|---|---|
| Analista → Perfil (hero y «Lo que SÍ hace») | Control diario repartido en varios elementos; «altas/correcciones de catálogo» a cargo del Analista; sin referencia a capacidad reservada | Modelo híbrido explícito; control diario único de 15–20 min centrado en excepciones; el Analista detecta y solicita la corrección a las áreas dueñas y valida lo publicado; agenda semanal por tema y capacidad para prioridades dinámicas |
| Analista → Perfil (nueva tarjeta «Modelo operativo híbrido») | No existía | Cinco categorías A–E, capacidad objetivo 30/35/25/10 presentada como parámetro de diseño (no medido) y aviso de validación en P1.2 |
| Analista → Matriz de actividades | 36 actividades con 6 campos (pilar, frecuencia, compromiso, objetivo, herramienta, KPI) | Las 36 actividades se conservan, cada una con ficha de 14 campos, pilar de referencia y categoría A–E (claves `control_fijo`, `analisis_recurrente`, `prioridades_dinamicas`, `automatizables`, `dependencias_externas`); filtro por categoría y vista **Trazabilidad** (actividad → tratamiento → bloque de agenda → justificación); 34 bloques de agenda con su propia ficha |
| Analista → Agenda | «Agenda Semanal de Compromisos e Hitos Mensuales»: pulso diario + semana tipo por ritual del Gerente | «Agenda Híbrida y Cadencias»: capa transversal de control diario (8 puntos), agenda lunes–viernes con actividad principal y entregable, capacidad objetivo, reglas de cadencia, calendario mensual, cadencia del Gerente alineada y fronteras del rol |
| Gerente → Cadencia (Daily) | El Gerente co-ejecutaba la revisión de venta y la ronda visual | Revisa solo excepciones del Control diario y decide; no repite el análisis |
| Gerente → Cadencia (Weekly) | Cada día «Gerente + Analista» revisaban los mismos temas (ventas, categorías, SEO/Clarity/embudo, precios/catálogo) | Cada día el Gerente recibe un entregable del Analista (Diagnóstico, Oportunidades, Recomendaciones, Hallazgos, Cierre semanal) y decide; define prioridades comerciales y coordina dependencias |
| Gerente → Cadencia (Quincenal) | «Checkpoint de insights y acciones», con revisión conjunta | «Resolver bloqueos y ajustar iniciativas»: el Analista presenta causas ya investigadas (B12, B5, B15) y el Gerente decide |
| Gerente → Cadencia (Monthly) | Cierre comercial con insumos del Analista y retro en la semana 4 | Evalúa resultados, impacto y decisiones estratégicas con B14, B13 y B16 ya preparados; sin reelaborar reportes |
| Gerente → Cadencia (Roadmap) | Pestaña «Roadmap & Despliegue» sin frecuencia explícita | «Trimestral (Estrategia y Roadmap)»: revisión trimestral de estrategia y roadmap apoyada en los aprendizajes mensuales |
| Gerente → Introducción de Operación | Rutinas diaria, semanal y mensual | Cadencia diaria, semanal, quincenal, mensual y trimestral alineada con la agenda híbrida |
| Referencias cruzadas | Hub («altas/correcciones»), Excel Pestaña B («alta de sinónimos»), Deck («se revisa en el checkpoint quincenal»), encabezado de módulo («36 tareas») | Textos alineados: solicitud de corrección, solicitud de alta de sinónimos a Catálogo/SEO, ciclo quincenal de causas, modelo híbrido P1.1 |
| Navegación | Pestaña «Agenda Semanal e Hitos Mensuales» | Pestaña «Agenda Híbrida y Cadencias»; pestañas del Gerente «Quincenal (Bloqueos)» y «Trimestral (Estrategia y Roadmap)» |

## Comercial: WhatsApp, Llamadas, buscador e Impulsor de ticket (2026-12-09)

| Sección | Antes | Ahora |
|---|---|---|
| Comercial con canal WhatsApp o Llamadas | Todas las pestañas en blanco | Se corrigió el error de cálculo (categoría sin meta en el canal) y cada pestaña falla de forma aislada y lo avisa |
| 2 · Dónde y por qué → Clasificación | Sin buscador; seis clases | Buscador por categoría, producto o SKU (sin acentos) y segmento «Impulsor de ticket» con canal a impulsar |

Archivos: `herramientas/Comercial.html`, `herramientas/adac.js`, `herramientas/tailwind.css`. Pruebas: C139 y C140, ADAC-15 a 17. Causa reproducida con cliente simulado, no con la sesión real.

## Decisiones de diseño

- **36 actividades, 34 bloques de agenda.** Ninguna actividad se eliminó. Se consolidó solo la EJECUCIÓN de actividades equivalentes (todas siguen identificadas) (control diario: #27, #32, parte diaria de #33, #1, #11 y #8; tráfico y conversión semanal: #2, #4, #20; investigación quincenal de causas: #10, #12, #20; detección de catálogo/promociones: #5, #8). Se dividieron las que mezclaban cadencias o responsabilidades (#1, #7, #11, #20, #33, #34). Se agregó un bloque nuevo (C0) para materializar la capacidad de prioridades dinámicas. La justificación de cada fila está en la matriz.
- **Reubicaciones para respetar el tema de cada día.** #4 (jueves → martes), #15 (miércoles → martes), #6 (viernes → jueves), #24 (viernes → miércoles), #19 (penúltimo viernes → miércoles de la semana 4, según prioridad), #17 (día 12 → miércoles de la semana 2), #9 (miércoles semana 3 → jueves semana 3), #26 (último viernes → jueves de la semana 4), #8 (jueves → miércoles). Las fechas absolutas (día 3, día 4) se conservaron donde alimentan al ritual mensual.
- **Catálogo y promociones.** El original asignaba al Analista «dar de alta o corregir» productos, precios, fotos y descripciones (#34), lo que contradecía las fronteras del rol y el Playbook. Ahora hay tres actividades separadas: detección (B8), solicitud de corrección (E1) y validación de publicación (E2). Precios, inventario y ejecución comercial siguen siendo de las áreas dueñas.
- **Un único registro de acciones.** B11 (semanal), B12 (quincenal) y B13 (mensual) usan la herramienta Acciones; cada una define un alcance distinto para evitar el solapamiento.
- **Duraciones.** No se inventaron tiempos. Solo A1 (15–20 min) y B11 (30 min) conservan la duración del modelo vigente; el resto figura como «por medir» hasta P1.2.
- **Capacidad objetivo.** 30/35/25/10 se presenta como parámetro inicial de diseño, no como tiempo medido, con la advertencia de que debe validarse en P1.2 y no usarse para evaluar desempeño individual.
- **Automatizables (D).** #3, #9 y #17 se reclasificaron como automatizables (el reporte lo genera la herramienta y el Analista revisa excepciones); #35 y #30 llevan D como categoría secundaria. Las herramientas no se modificaron: la automatización queda como dependencia por definir con BI/TI.
- **Cobertura del Gerente.** Se conservaron las etiquetas `cubre` de cada ritual: las 17 responsabilidades de los pilares del Gerente siguen cubiertas.

## Pendientes y supuestos

- Los porcentajes de capacidad y la ausencia de duraciones deben validarse con medición real en **P1.2**.
- Las actividades de categoría E (y las B/C con dependencia) requieren SLA con Catálogo/Contenido, Precios, Abasto, MKT Digital/CRM y TI: están **por acordar**; el documento no los asigna ni los inventa.
- La automatización de D1, D2 y D3 requiere definición con BI/TI.
- La Revisión Ejecutiva Mensual de 9 puntos, el Playbook de crisis, la matriz de KPIs y los documentos normativos no se modificaron salvo las referencias cruzadas listadas.

## Mapa de trabajo (día, semana, quincena, mes)

- La agenda del Analista y la cadencia del Gerente comparten un mismo componente, dibujado desde una fuente única (`agendaPlan`). Los títulos salen de `analystBlocks` y los rituales y controles del Gerente de `routineData`; no se copian.
- Solo se muestran horas donde ya están documentadas (control diario 9:30, decisión del Gerente antes de las 10:00). El resto son momentos del día, no horarios.
- La capacidad reservada (prioridades dinámicas y contingencias) se muestra aparte, sin hora.
- Cada entregable indica que el Gerente lo recibe antes de su ritual de ese día.
- Comprobación C36: el entregable de cada día coincide entre la agenda y `routineData`.

## Revisión de la auditoría propia

- El mapa devuelve el foco al control pulsado al cambiar de vista (C38).
- Los controles de detalle del mapa miden al menos 32 px de alto.
- El panel de la agenda no usa texto menor de 12 px (C39).
- Los momentos del día sin documentación se llaman «Después del control diario», «Al entregar el análisis» y «Al cerrar el día»; las tarjetas del cierre del día se marcan «Propuesta por validar».
- El día y las semanas de las actividades en el mapa se comparan con `analystBlocks` (C37).

## Mapa de trabajo: de «día» a una semana con el día de hoy abierto

- Las vistas son Semana, Quincena y Mes. La vista de día se integró en la semana: arriba, «Lo que se repite cada día» (control diario, decisión del Gerente antes de las 10:00, tickets, validación tras un despliegue y cierre) y debajo cinco filas, de lunes a viernes, con lo propio de cada día.
- El día de hoy aparece abierto (en fin de semana, el lunes); los demás se abren con un clic o con «Abrir todos los días».
- Quincena y mes marcan «Estás aquí» según la fecha de hoy.
- Las pruebas de P1.1 recorren la semana con todos los días abiertos, la quincena y el mes.

## Vista única de cadencia del Gerente y mejoras de la revisión previa

- **Vista única:** «Operación, Cadencia y Crisis → Cadencia & Roadmap» fusiona el mapa de trabajo y el detalle por cadencia. Pestañas Diaria, Semanal, Quincenal, Mensual y Trimestral; filtro de objetivo; Ver Analista, Gerente o Ambos; Detalle Completo o Resumido (Resumido por defecto en móvil). Cada fila muestra lo que hace el Analista y la tarjeta completa del Gerente; no se quitó ningún dato de `routineData`.
- **Qué decide:** cada ritual del Gerente declara explícitamente qué decide (`decide`). En la cadencia semanal, el «Qué decide» de la agenda del Analista sale de ese mismo campo.
- **Rituales por identificador:** cada ritual tiene `id` y `ancla` (momento, día, grupo de semanas o semana del mes). El mapa y la vista única los buscan por ese dato, no por su posición en la lista.
- **Semanas 1 y 3 de la quincena:** se agregó el ritual `q-campanas`, marcado «Propuesta por validar». Se redactó con las decisiones de los bloques B4 y B18; la pauta la ejecuta MKT Digital y el alta de sinónimos o productos, Catálogo y SEO. El propietario debe confirmarlo, ajustarlo o retirarlo.
- **Glosario:** se agregaron 19 términos de la operación diaria (Backlog, Benchmark, Bundling, Checkpoint, CRM, Cross-selling, Funnel/embudo, GA4, GTM, Microsoft Clarity, Negados, Nivel 1, P0/P1/P2/P3, PDP, Retro, Scorecard, SEO, Uptime y YoY), marcados «Por validar». Se redactaron con el texto del portal y con el uso estándar del sector.
- **Pruebas:** C40 a C49 (identificadores y anclas, «qué decide», independencia del orden, referencias de KPI, vista única completa, filtro, enlaces, detalle por defecto y glosario).

## Reglas de cadencia en lenguaje más claro

- La tarjeta «Reglas de cadencia» de la Agenda del Analista se reescribió como «Reglas para no pedir lo mismo dos veces». Cada tema tiene un lema y, en cada frecuencia, una pregunta que responde («¿Qué se hizo?», «¿Por qué no avanza lo que está detenido?», «¿Valió la pena?», etc.), lo que se hace y, en el seguimiento de acciones, lo que entrega.
- Se corrigió una imprecisión: la evaluación de campañas (B4) se aclara como actividad aparte del análisis de causas de los jueves (B5).
- El contenido se dibuja desde un solo arreglo (`reglasCadencia`) y los chips de actividad salen de `analystBlocks`. El significado de las reglas no cambió.

## Agenda del Analista sin información duplicada

- **Quitado de la Agenda y sustituido por un enlace:** la tabla 30/35/25/10 (ahora «Ver en Carga y Capacidad»), la tabla «Cadencia del Gerente alineada» («Ver cadencia completa del Gerente») y el párrafo de fronteras del rol («Ver Perfil»). El contenido sigue existiendo en el Perfil, en la vista del Gerente y en Carga y Capacidad.
- **Conservado:** la frase de que las actividades de categoría E dependen de otras áreas y que su acuerdo de servicio (SLA) está por acordar, que ahora vive en la tarjeta «Dependencia externa» del Perfil.
- **Reglas de cadencia:** quedan plegadas bajo «Reglas para no pedir lo mismo dos veces».
- **Introducción y título:** más cortos; el título deja de mencionar «día».
- **Una sola fuente:** la distribución 30/35/25/10 sale de `ANALYST_CAPACITY` (tabla del Perfil, Agenda, mapa y parámetros de P1.2), y el entregable de cada día sale de `agendaPlan` y se inserta en lo que recibe el Gerente (`{entregable}` en `routineData`).
- **Pruebas:** C50 a C52; C16 ahora busca el aviso de hipótesis en el Perfil.
- **Altura de la Agenda (semana abierta):** de 4,300 a 3,124 px en escritorio y de 7,611 a 4,843 px en móvil.

## Programación de las actividades en una sola fuente

- **Qué cambió:** cuándo se ejecuta cada bloque (periodicidad, día, semanas de la quincena o del mes) se escribe una sola vez en `programaBloques`. De ahí se generan, al cargar la página (`aplicarPrograma()`): la frecuencia, la ventana y el día de los 34 bloques; la ventana de las 36 actividades; el calendario del mapa (`agendaPlan.dias[].semanal`, `quincenal` y `mensual`); y la periodicidad que usa el dimensionamiento de P1.2 (`dimBloques`).
- **Qué se quitó:** los campos `freq`, `commitment` y `dia` de `analystBlocks`, y `commitment` y `window` de `analystTasksData`, que repetían ese dato. La frecuencia propia de cada actividad (`freq`) y los textos originales (`freqOriginal`, `commitmentOriginal`) se conservan.
- **Sin cambio visible:** el texto de los 34 bloques, de las 36 actividades y del mapa es idéntico al anterior (prueba C54). Lo comprobé comparando contra una copia de lo publicado antes de la unificación.
- **Cómo cambiar el día de una actividad:** editar su línea en `programaBloques` (por ejemplo, `dow: 2` a `dow: 3` en B4). La prueba C56 verifica que el cambio llega a la ficha, a la actividad original, al mapa y al cálculo de horas.
- **Pruebas:** C53 a C56. La prueba C37, que vigilaba que el mapa coincidiera con las fichas, deja de ser necesaria porque ya no hay dos copias, pero se conserva.

## Diseño visual de la sección del Analista

- **Qué cambió (solo presentación):** pestañas con subrayado en lugar de píldora rellena; una misma escala de títulos y de texto de introducción en las cuatro pestañas; texto mínimo de 12 px y cuerpo de 14 a 15 px; encabezado de Pilares más compacto; tarjetas de propósito, «lo que sí» y «lo que no» ajustadas a su contenido; color por categoría A–E y barras en la distribución 30/35/25/10; acento de categoría en las tarjetas de las 36 actividades; filtros en una fila deslizable en móvil; ecosistema con tarjetas de igual altura y el botón al fondo; encabezados de Agenda y Carga con una regla de acento.
- **Qué no cambió:** ningún texto, dato, orden ni sección.
- **Cómo se implementó:** reglas CSS acotadas a `#view-analista` y `#subnav-analista` en el bloque de estilos de `index.html`, y un pequeño script que agrega las barras y la categoría de cada tarjeta.
- **Accesibilidad, medida:** pruebas P20a y P20b de P1.2 en las cuatro pestañas y todas sus vistas, a 1280 y 390 px: sin desbordes, sin texto menor de 12 px, controles de al menos 24 px y contraste AA. Para lograrlo se oscurecieron los botones de acento (`teal-600` a `teal-700`), el texto gris secundario de la sección y las etiquetas de filtro, y se agrandó el área táctil de los enlaces de las tarjetas.

## Diseño visual de la sección del Gerente

- **Mismo diseño que el Analista, con acento índigo:** pestañas con subrayado, una escala común de títulos y textos de introducción, texto mínimo de 12 px, encabezado de Estrategia más compacto, tarjetas de pilares y de documentos con radios y sombras coherentes, tablas con más aire y color de acento por tipo de documento (PRO, POL, CHECK, FOR).
- **Qué no cambió:** ningún texto, dato, orden ni sección. La vista única de cadencia conserva su diseño.
- **Accesibilidad, medida:** pruebas P21a a P21c de P1.2 en las cinco pestañas y todas sus subvistas, a 1280 y 390 px: sin desbordes, sin texto menor de 12 px (antes había unos 200 elementos), controles de al menos 24 px y contraste AA. Para lograrlo se oscurecieron los textos grises secundarios y los acentos verde y azul claros sobre fondo claro, y se mantuvieron legibles los textos grises sobre fondos oscuros.

## Herramientas: marco del portal y navegación desde el Ecosistema

- **Marco del portal (solo `index.html`):** pestañas con subrayado (acento pizarra), títulos con la misma escala que Analista y Gerente, «Abrir en otra pestaña» como botón secundario, y el marco de cada tablero ocupa el alto disponible para que en escritorio haya un solo scroll.
- **Estados del marco:** «Cargando el tablero…» desde que se abre hasta que el tablero termina de cargar, y, si no carga en 12 segundos, un aviso con «Reintentar» y «Abrir en otra pestaña ↗».
- **Ecosistema del Analista:** cada herramienta con tablero propio ofrece «Ver en el portal →» (abre la herramienta dentro del portal) además del enlace a otra pestaña. En móvil, la pestaña elegida se desplaza a la vista.
- **No se tocó ninguno de los cinco tableros** ni sus datos, cálculos, Supabase o autenticación.
- **Pruebas:** P22a a P22e de P1.2 (accesibilidad del marco, un solo scroll, navegación desde el Ecosistema, estados de carga y aviso de fallo). Un control negativo sin el ajuste de alto ni la corrección de contraste hizo fallar P22a y P22b.
- **Queda fuera:** el modo incrustado dentro de los tableros (ocultar su encabezado propio para no repetir el título) y el cambio del acento azul de los tableros. Requieren autorización expresa por tocar los archivos de las herramientas.

## Revisión de redacción de Gerente y Analista

- **Erratas:** «Excel Operativo Control» ahora es «Excel Operativo de Control»; «interáreas» ahora es «entre áreas».
- **Códigos internos fuera de la interfaz:** se quitaron P1.1 y P1.2 de títulos, notas, cajones y trazabilidad; el texto remite a «Carga y Capacidad».
- **Voz de bitácora:** las secciones vigentes ya no hablan del cambio («ya no compromete», «ahora también», «valor del modelo vigente»); están en presente.
- **Conteos desde los datos:** las pestañas de Gobernanza muestran el número de filas reales (14 responsabilidades, 12 facultades, 9 fuentes de verdad). La etiqueta decía 15 y los datos tienen 14; el propietario debe confirmar si falta una fila.
- **Duraciones derivadas del modelo:** se eliminaron los textos fijos «Por medir…» y «Por estimar…». Bloques y actividades toman su duración de Carga y Capacidad; las documentadas (A1, B11, AN-27, AN-28, AN-32) conservan su texto.
- **Pruebas:** C57 (sin códigos, frases de bitácora ni erratas) y C58 (conteos y duraciones coinciden con los datos); C9 y C16 se adaptaron.

## Cadencia del Gerente: mejor uso del espacio y lectura

- **Encabezado y guía:** la introducción ocupa todo el ancho, las pestañas van en su propia fila y «Cómo leer esta sección» es una guía de tres pasos.
- **Filas:** columna del día más angosta y columna del Analista más ancha; se quitó «Entrega:» de la columna del día porque repetía «Queda» y «recibe». Los bloques se muestran en dos columnas en pantallas anchas.
- **Tarjeta del Gerente:** «Quién y qué recibe» incluye la línea «Lo recibe del Analista antes de su ritual de ese día» (antes era un bloque aparte). En la vista Resumido ahora se ve «Cómo sabes que salió bien».
- **Barra de controles:** cadencias, Objetivo, Ver y Detalle van en un solo bloque con borde.
- **Títulos de banner:** en minúscula tipo oración.
- **Sin cambio de datos.** Pruebas: P1.1 58/58, P1.2 52/52 (incluye accesibilidad, sin desbordes a 1280 y 390 px).

## Revisión de redacción, segunda parte

- **Títulos en minúscula tipo oración** en Estrategia, Hub, Cadencia, Operación, Procesos, KPIs, Perfil y Ecosistema (unas 50 cadenas). Se conservan en mayúscula los nombres propios: Master Dashboard, Excel Operativo de Control, Revisión Diaria, Revisión Ejecutiva, Ready to Sell, Order to Delivery.
- **Nombres de herramientas unificados:** «Deck de Insights» (antes Vivo, Continuo y PPT Vivo) y «Excepciones inmediatas» (antes también «de Respuesta Inmediata»).
- **Ecosistema:** las descripciones de Revisión Diaria, Tráfico y Conversión, Comercial y Demanda pasan de un párrafo de 55 a 91 palabras a bloques «Qué muestra / Cómo se carga» (y «Referencia» u «Orden de carga» donde aplica), con texto de 14 px. No se quitó contenido.
- **«Pilares»:** el Gerente conserva sus 4 pilares estratégicos; en el Analista ahora son «áreas de acción» (pestaña, título y «área funcional de referencia»).
- **No se hizo:** quitar las referencias numéricas (#n, A1) del texto de las actividades; son enlaces de trazabilidad y los números de actividad son su identificador.
- **Prueba C57** ampliada para vigilar los nombres anteriores.
- **Cadencia semanal y mensual, títulos de fila:** la columna izquierda muestra solo el día (o la semana), porque el tema repetía el título de la tarjeta del Analista. En la tarjeta del Gerente el título va primero y debajo los chips de objetivo; el chip con el nombre del día se quitó en la vista semanal por redundante.
- **Filtro de Objetivo quitado** de la cadencia del Gerente: es un mapa y el filtro ocultaba filas completas. Cada tarjeta conserva sus chips de objetivo. La barra queda con Cadencia, Ver y Detalle. La prueba C46 ahora verifica que no hay filtro y que se muestran todas las tarjetas con sus chips.

## Cadencia: «Antes de empezar» y consistencia con los perfiles

- **«Antes de empezar»:** cada fila de la cadencia del Gerente trae las preguntas que se hacen antes del ritual (39 en total), con objetivo, pilar, canal, fuente de verdad, bloque que la alimenta y qué se hace con la respuesta. Propuesta por validar; no crea tareas ni cambia títulos. La pregunta sobre WhatsApp y Llamadas diaria se marca «Por validar» y no se agregó a los 8 puntos documentados del control diario.
- **Indicadores enlazados a su tarjeta:** «Salud de catálogo» y «Competitividad de precios» al miércoles; «Búsquedas sin resultado» y «Desempeño de campañas» a la tarjeta quincenal. «Salud SEO» pasa de semanal a mensual para coincidir con la validación de indexación (D3).
- **Textos aclarados:** lunes (negados y Fill Rate vienen de Abasto, no del Analista), martes (incidencias vienen de TI), jueves (qué aporta el Analista según la semana del mes), miércoles y tarjetas mensuales (bloques que antes no tenían receptor). El bundling (C2) se declara trabajo del Analista con áreas dueñas, sin decisión del Gerente.
- **Fuentes de verdad:** se agrega «Disponibilidad (Uptime): por definir con TI».
- **Pruebas:** C59 (cada fila muestra el arranque; los bloques nombrados existen y están programados ese día) y C60 (enlaces de indicadores a su tarjeta). Documento de la propuesta: `docs/propuesta_revisiones_por_perfil.md`.

## Plan por día y decisiones del propietario sobre la propuesta de cadencia

- **Plan por día dentro de Cadencia y Roadmap** (no es una pestaña aparte): se usa el diseño de la cadencia (filas por día, Analista a la izquierda y Gerente a la derecha) con las tareas del plan por día. Cada día de la vista semanal suma el panorama del lunes, «Puede ocurrir este día» (A3, A4, C0, C1), los rituales quincenales y mensuales que caen ese día («Además este día, según la semana») y la línea «Antes de las 10:00: control diario y decisión de excepciones». Al pie, «Pendientes del propietario y cobertura» (plegado). Lo marcado «Propuesta» está por validar. No asigna duraciones.
- **Lunes, panorama completo:** el Analista lee el titular de Tráfico y Conversión y de Comercial además de Revisión Diaria, Demanda, Acciones y la bandeja (campo «entrada» de A2); «Antes de empezar» del lunes se reescribe como panorama y lista priorizada. De martes a jueves cada día cierra con el estado de los puntos de la lista del lunes; el viernes cierra el ciclo.
- **C5 pasa a la semana 3 (jueves)** con B17 y D3, para coincidir con la reunión de tecnología y datos. Se actualizaron la programación, el texto de las tarjetas, la prueba C54 y los documentos de agenda y matriz.
- **Revisión Ejecutiva:** su fila indica «propuesta: semana 1, después del día 4». **Trimestral:** el banner propone la semana 1 del primer mes del trimestre, después de la Revisión Ejecutiva.
- **Se revierte «Salud SEO» a semanal** (frecuencia documentada) y **Uptime** queda con fuente «Por definir», sin atribuirla a un área.
- **Pendientes visibles** (Cobertura y pendientes): Core Web Vitals, Uptime, RACI (14 filas; la etiqueta decía 15), SLA con áreas dueñas, Revisión Ejecutiva, trimestral, pregunta diaria de WhatsApp y Llamadas, decisión quincenal del viernes e indicadores propuestos.
- **Pruebas:** C62 (plan por día integrado en la cadencia, sin pestaña aparte), C63 (Salud SEO y Uptime).
- **«Antes de empezar» repartido por día y por tarea:** en la vista semanal, cada pregunta aparece debajo del bloque del Analista que la alimenta (A2, B1, A3…), y las que corresponden al Gerente o a otra área (negados con Abasto, incidencias de TI, la lista priorizada, el cierre del ciclo) van en la columna del Gerente. En las demás cadencias se separan por perfil. Ya no hay una sección única con todas las preguntas. Todas vienen plegadas y se abren con un clic.

## Revisión de concordancia de indicadores

- **Responsabilidades (`cubre`):** el miércoles cubre ahora «Catálogo» y «Competitividad de precios» (detección y solicitud); el viernes conserva solo «Rendición de cuentas», porque su propio texto dice que la detección de catálogo y precios ya ocurrió el miércoles. Sigue siendo 17 de 17 responsabilidades cubiertas.
- **Indicadores propuestos que faltaban** (borde punteado, por validar): Abandono de carrito y checkout en la salud del sitio (diario); Fill Rate en la decisión de incidencias y negados (diario); Ventas digitales y Cumplimiento de presupuesto el lunes; CR el jueves; Venta por categoría en planeación; Integridad de medición en tecnología y datos; Calidad de canales asistidos y Cumplimiento de acciones en gobernanza.
- **Prueba C64:** todo indicador citado en «Cómo sabes que salió bien» aparece en «Se mide con»; las 17 responsabilidades están cubiertas; los 36 indicadores miden al menos una responsabilidad; catálogo y precios se miden en la tarjeta que los cubre.
- **Por decidir del propietario:** tres indicadores tienen una responsabilidad asignada que no es la natural (Uptime mide «Roadmap tecnológico», Incidencias críticas mide «Gobernanza documental» y Tickets Nivel 1 mide «Diagnóstico»); Competitividad de precios y Cumplimiento de acciones son quincenales pero se miden en tarjetas semanales.

## Cajones desde la cadencia

- **Indicadores:** cada chip de «Se mide con» abre un cajón (como el de las tareas del Analista) con qué mide, las responsabilidades que mide, los rituales donde se revisa (enlazados) y un acceso a la pestaña KPIs.
- **Responsabilidades:** los chips «A · Estrategia comercial por canal», etc. abren un cajón con lo que incluye, los indicadores que la miden y los rituales que la cubren.
- **Bloques del Analista:** los identificadores de «Se mide con» y de la tabla de cobertura abren la ficha del bloque. La ficha suma «Antes de empezar» (sus preguntas) y «Dónde lo recibe el Gerente» (enlaces a los rituales).
- **Preguntas del Analista dentro de la ficha:** en la fila de la cadencia el bloque muestra solo «N preguntas antes de empezar, en la ficha»; las preguntas del Gerente siguen en su columna, plegadas.
- **Corrección:** el bloque A4 abría la ficha de la actividad AN-35 en lugar de la del bloque (la búsqueda por título coincidía con «GA4»). Ahora un identificador de bloque siempre abre el bloque.
- **Pruebas:** C59 ajustada y C65 (cajones de indicadores, responsabilidades y bloques).

## Tarjetas del Gerente y del Analista del mismo tamaño

- **Misma altura por fila:** la fila de la cadencia usa una rejilla de tres niveles (preguntas del Gerente, tarjetas principales, «Además este día»), de modo que la tarjeta del Analista y la del Gerente miden lo mismo en cada día (medido: 5 de 5 filas con alturas idénticas).
- **Tarjeta del Gerente compacta:** quién y qué recibe, qué decide, cómo sabes que salió bien y «Se mide con». «Qué se hace» y las responsabilidades pasan al nuevo cajón «Ver detalle» del ritual, que también trae sus indicadores y las preguntas de «Antes de empezar» del Gerente.
- **«Además este día»** (bloques quincenales y mensuales y «Puede ocurrir») y los rituales extra del Gerente quedan en desplegables bajo las tarjetas, uno por perfil.
- **Pruebas:** C44 adaptada (tarjeta compacta y cajón completo) y C65 (responsabilidades dentro del cajón del ritual).

## Indicadores de los rituales aprobados

- **Los indicadores que el especialista asignó a los rituales quedan fijos** (aprobación del propietario): ya no llevan el borde punteado ni la etiqueta «propuesto», y «Se mide con» no avisa «indicadores propuestos por validar». Se quitó el pendiente «Indicadores de las tarjetas sin indicador».
- Siguen por decidir los tres indicadores con una responsabilidad poco natural (Uptime, Incidencias críticas y Tickets Nivel 1) y las frecuencias de Competitividad de precios y Cumplimiento de acciones.

## Preguntas y «Cómo sabes que salió bien» dentro de los desplegables

- **Tarjeta del Gerente:** ya no muestra «Cómo sabes que salió bien»; queda en el cajón «Ver detalle», junto con las preguntas de «Antes de empezar» del Gerente. Fuera de la tarjeta ya no hay recuadro de preguntas.
- **Ficha del bloque del Analista:** las preguntas de «Antes de empezar» van justo debajo del objetivo.
- Las tarjetas siguen midiendo lo mismo en cada fila (5 de 5). Prueba C44 adaptada.

## «Se mide con» igual en los dos perfiles, con cajón de detalle

- **Gerente:** «Se mide con» pasa de chips con caja a una lista de líneas («Fill Rate · Referencia: ≥ 95 %»), igual a la del Analista. Cada indicador abre su cajón.
- **Analista:** el identificador sigue abriendo la ficha del bloque y el texto del indicador abre un cajón nuevo con qué mide, el bloque, cuándo, entregable, decisión que habilita, datos de donde sale, herramienta, el ritual donde lo recibe el Gerente y los indicadores oficiales de ese ritual.
- **Dónde lo recibe el Gerente** se deduce ahora de la programación del bloque (día, quincena, semana del mes), no solo del texto de las tarjetas.
- **Prueba C66:** los 34 indicadores de bloque abren su cajón; el «Se mide con» del Gerente es una lista clicable.

## Titular arriba de las tarjetas y «Se mide con» del Analista con indicadores oficiales

- **Titular y descripción de cada fila** (día, quincena, semana del mes, momento del día, trimestre) arriba de las tarjetas del Analista y del Gerente, ocupando todo el ancho. Ejemplo del lunes: «Lunes: Cierre semanal, venta vs. meta, demanda y continuidad de canales», con la pregunta del día, el entregable y lo que decide el Gerente. La columna izquierda con el nombre del día desaparece y las tarjetas ganan ancho.
- **«Se mide con» del Analista:** se mantiene como lista del indicador de cada bloque (identificador y texto clicables). Se descartó la propuesta de sumar los indicadores oficiales del Gerente en la tarjeta del Analista.
- **Pruebas:** C67 (titular en cada fila). Alturas de tarjetas iguales en las 5 filas de la vista semanal.

## Se quita el recuadro «Panorama completo del lunes»

- Se eliminó el recuadro amarillo de la fila del lunes. La lectura del titular de cada herramienta se conserva solo como preguntas de «Antes de empezar» de A2 y como parte de la entrada de A2 en su ficha.

## Indicadores del Gerente y del Analista con el mismo formato y cajón

- **Gerente:** «Se mide con» usa el mismo formato de línea que el Analista (nombre del indicador · meta o frecuencia). El nombre y la meta se pueden abrir en el cajón del indicador.
- **Analista:** el cajón de su indicador de resultado (que es un objetivo medible del bloque, no uno de los 36 oficiales) tiene la misma estructura que el del Gerente: qué mide (con una nota «Cómo leerlo»), responsabilidades que mide, dónde se revisa, indicadores oficiales relacionados, y el bloque con su entregable, decisión, datos y herramienta.
- **Prueba C66** ajustada a la nueva estructura. En pantallas angostas el nombre del indicador puede partirse en dos líneas para no desbordar.

## Los cambios de la vista semanal, aplicados a las cadencias diaria, quincenal, mensual y trimestral

- **Titular y descripción** en cada fila: diaria («9:30 · Control diario», «Antes de las 10:00 · Decisión de excepciones», «Todo el día · Incidencias y negados», «Tras un despliegue · Tracking», «Al cerrar el día · Acciones»), quincenal y mensual (grupo o semana del mes) y trimestral (el ritual con su descripción).
- **Tarjetas Analista y Gerente del mismo tamaño** en todas las cadencias. En la quincena de semanas 2 y 4, que tiene tres rituales, cada ritual se empareja con su bloque (B15, B5, B12) y los bloques sin ritual propio (B6, B9, C4) forman una pareja aparte que indica dónde los ve el Gerente. Cuando un lado no tiene tarjeta, el recuadro vacío se estira al alto de la otra.
- **«Se mide con» del Analista** también en la diaria (A5, A4, E1 y E2), la quincenal, la mensual y la trimestral. El trimestral tiene ahora una tarjeta del Analista con los insumos B13 y C5.
- **Preguntas en la ficha:** los bloques de la quincena, el mes y el trimestre indican «N preguntas antes de empezar, en la ficha», igual que en la semana.
- **Pruebas:** C68 (parejas de tarjetas, «Se mide con» y preguntas en todas las cadencias) y P23 de P1.2 (mismo alto a 1280 px con el CSS compilado).

## Decisiones del propietario: Tickets Nivel 1, anclas y Deck de Insights

- **Tickets Nivel 1 y escalamiento P0/P1** mide ahora «Gobernanza documental» (flujos de escalamiento) en lugar de «Diagnóstico». Uptime sigue con la fuente «Por definir».
- **Anclas aprobadas:** Revisión Ejecutiva en la semana 1, después del día 4; trimestral en la semana 1 del primer mes del trimestre, después de la Revisión Ejecutiva; rituales mensuales en el miércoles de la semana 2, el jueves de la semana 3 y el último viernes; decisión quincenal de las semanas 1 y 3 el viernes. Ya no llevan la marca «propuesta» y salieron de los pendientes del propietario.
- **Deck de Insights:** queda como la presentación viva para **cualquier insight** (un hallazgo con su recomendación, venga de un tablero, del Excel o de los canales). Los cuatro bloques de la pestaña Ecosistema son los insights base de cada ciclo, pero pueden sumarse otros. Se conserva en el campo «Herramienta» de los bloques que ya lo usaban; el seguimiento de las acciones sigue en Acciones.
- **Pendientes que siguen:** RACI (14 filas contra 15), Core Web Vitals, fuente de Uptime, SLA con las áreas dueñas y la pregunta diaria de WhatsApp y Llamadas. 
- **Prueba C69.**

## Canales asistidos: preguntas de WhatsApp y Llamadas

- **Control diario (tres preguntas, por validar, fuera de los 8 puntos documentados):** ¿funcionan WhatsApp y Llamadas?, volumen contra patrón y plan, y venta contra plan. Están en el cajón del ritual diario que les corresponde (incidencias críticas; venta contra presupuesto).
- **Lunes (cuatro preguntas, por validar):** conversión por canal (ficha de B1), dónde llegó y se transfirió el cliente, qué productos consultan y atención de llamadas (ficha de A3). Cada una indica el dato por confirmar. No se agregan umbrales ni metas numéricas.
- **Decisiones del propietario:** Tickets Nivel 1 se queda en «Gobernanza documental».
- **Prueba C70.**

## Canales asistidos ajustados a los datos que confirmó el responsable operativo

- **Existen:** contactos por día y pedidos por canal (se cargan en el reporte diario) y los productos comprados (Comercial). Las preguntas de volumen y de conversión indican ya su fuente.
- **En proceso:** el origen del cliente (la pregunta «Dónde» sigue marcada por validar).
- **Se registra solo en parte:** la atención de llamadas (cuántas no se atendieron); la de WhatsApp no. La pregunta de atención queda solo para Llamadas.
- **Cambio de pregunta:** «Qué consultan» pasa a «Qué compran» (productos o categorías comprados por WhatsApp y Llamadas, con Comercial), porque los consultados no se registran.
- **Se quita** la pregunta diaria «¿Funcionan WhatsApp y Llamadas?» porque nadie reporta la falla de canalización; el escenario sigue en el playbook de crisis. Quedan dos preguntas diarias: volumen y venta.
- El pendiente del propietario pasa a «Datos de canales asistidos» (origen, atención de WhatsApp y falla de canalización). Prueba C70 ajustada.

## Vista «Hoy»: actividades del día con la fecha del navegador

- **Cuarta vista del portal** (junto a Gerente, Analista y Herramientas) y la que abre por defecto de lunes a viernes; en fin de semana abre Gerente. Calcula con la programación del portal qué toca el día: diaria (lunes a viernes), semanal por día, quincenal por semana del mes (semanas 1 y 3 contra 2 y 4), mensual por semana, primer y último día del mes, día 3 y día 4, Revisión Ejecutiva (el día hábil siguiente al día 4) y trimestral (ese día en enero, abril, julio y octubre). En fin de semana no hay actividades y ofrece ir al próximo día hábil.
- **Lo quincenal, mensual y trimestral que toca hoy va marcado** con su etiqueta de color y con el aviso «Hoy toca además: N quincenal(es) / N mensual(es) / revisión trimestral».
- **Navegación:** «Anterior», «Hoy», «Siguiente» y un calendario para ver cualquier fecha.
- **Perfil:** «¿Quién eres? Gerente, Analista o Ambos» filtra las actividades y las acciones. No es un permiso: la clave de acceso es compartida. Se guarda solo en el navegador, igual que las casillas «hecho» y el nombre opcional con el que filtrar acciones.
- **Acciones (solo lectura):** usa la misma conexión y la misma clave compartida que el tablero de Acciones (la pide una vez y no modifica nada). Muestra vencidas, vencen hoy y próximos 7 días, sin las completadas; filtra por el perfil (el responsable es texto libre en Acciones: coincide con la palabra «Gerente» o «Analista», o con el nombre que se escriba) y permite «Ver todas». Cada actividad abre su ficha o cajón.
- **Pruebas:** C71 (reglas de calendario con 8 fechas), C72 (acciones con conexión simulada: pide la clave, rechaza la incorrecta, filtra por perfil y no escribe) y P24 de P1.2 (sin desbordes, texto de 12 px ni controles menores de 24 px a 1280 y 390 px). Con conexión real no se pudo probar desde este entorno; el flujo reproduce el del tablero de Acciones.
- **Decisiones del propietario:** «Hoy» como cuarta vista y por defecto entre semana; Acciones en lectura con la clave compartida y filtro por perfil; reglas del día 4, la Revisión Ejecutiva y el trimestral aceptadas; sin botón de día inhábil.

## Menú principal en pantallas angostas

- Con la cuarta vista «Hoy», los cuatro botones del menú principal (Gerente, Analista, Herramientas y Hoy) no cabían en una fila en el móvil: «Herramientas» se cortaba y se encimaba con «Analista». Ahora el menú móvil pone el ícono arriba y el nombre abajo en cada botón, con menos relleno, y los cuatro caben completos.

## Hoy: las actividades se ven como las tarjetas de la cadencia

- Cada actividad de «Hoy» usa ahora la misma tarjeta que la cadencia. **Analista:** entregable y con quién, decisión que habilita, «Se mide con» (clicable, abre el cajón del indicador), número de preguntas «antes de empezar» y «Ver detalle». **Gerente:** la tarjeta de la cadencia (quién y qué recibe, qué decide, «Se mide con» y «Ver detalle»).
- Cada tarjeta lleva arriba la casilla «Hecho» y la etiqueta de su cadencia (diaria, semanal, quincenal, mensual o trimestral); las quincenales, mensuales y trimestrales se resaltan.

## Hoy: tarjetas idénticas a las de la cadencia

- Las tarjetas del **Analista** en «Hoy» son las mismas de la cadencia: el control diario (A1) con «Para», «Queda», «Ver los 8 puntos» y «Se mide con»; el «Bloque protegido de análisis» del día, con la pregunta del día, el entregable, los bloques como chips (con su aviso de preguntas en la ficha) y «Se mide con»; y las tarjetas de los bloques quincenales y mensuales que tocan hoy. Reemplazan a las tarjetas propias que se habían hecho para «Hoy».
- Las del **Gerente** siguen siendo las de la cadencia. Arriba de cada una va la casilla «Hecho» (una por bloque en la tarjeta del bloque protegido) y la etiqueta de su cadencia.

---

# Agenda del Analista, Indicadores y Pilares con el mismo diseño

- **Analista → Agenda híbrida y cadencias** usa ahora el mismo componente que la Cadencia del Gerente: cinco frecuencias (diaria, semanal, quincenal, mensual, trimestral), «Ver» (por defecto Analista) y «Detalle». Su estado es independiente del de la Cadencia. Se conserva el panel «Lo que no se agenda: capacidad reservada». Sustituye al mapa anterior (semana/quincena/mes).
- **Gerente → Indicadores:** cada indicador (tarjeta o tabla) abre el cajón con las responsabilidades que mide, los rituales donde se revisa y, nuevo, los **indicadores relacionados** (comparten responsabilidad).
- **Analista → Pilares:** cada una de las 36 actividades muestra **«Cuándo toca»** (tomado de la programación de sus bloques, con enlace a la ficha) y **«Se mide con»** (indicador del bloque, abre su cajón). La tarjeta de catálogo se conserva.
- Pruebas: C73–C75 nuevas; C27, C38 y la lectura de la agenda adaptadas al nuevo componente. 75/75.

---

# Coherencia de «Antes de empezar» y desplegables más claros

- **Preguntas ajustadas a su bloque:** A3 pregunta ahora si los canales respondieron en la prueba del Analista; «Dónde» y «Qué compran» pasan de A3 a B1 (demanda por canal). Las tarjetas mensuales ganan una pregunta por cada bloque que no cubrían: C3 (tendencias de búsqueda), C5 (funcionalidades de la competencia), C4 (benchmark profundo) y C2 (inventario estancado). Se retiran de la pregunta de la semana 3 Core Web Vitals, tracking y conciliación (siguen como pendiente del propietario).
- **Desplegables (UX/UI/redacción):** «Además este día (n)» → «También puede tocar este [día] (n)», con una frase que explica que son actividades que tocan solo si la semana del mes coincide; chips con «cada 2 semanas: semanas 1 y 3» y «una vez al mes: …»; «Puede ocurrir este día, sin hora fija»; en el Gerente, «Solo en algunas semanas del mes (n)»; «n preguntas para arrancar» con una línea de uso («Léelas antes de abrir el tablero… se registra en Acciones»); «Qué se hace» → «Qué sigue»; «Ver los n indicadores restantes»; la etiqueta «Por validar» explica su significado al pasar el cursor.
- Pruebas: C59, C70 y los textos de C45/C59 adaptados. 75/75 y 54/54.

---

# Tarjetas en tres cajas y «Antes de empezar» como lista de verificación

- **Tarjetas (opción B):** el Analista muestra «Responde», «Entrega» y «Decide el Gerente»; el Gerente, «Recibe» y «Decide». Se quitó del titular del día la línea «Entregable del día / Decide el Gerente», que ahora está en las cajas.
- **«Antes de empezar» (opción A):** cada pregunta lleva una casilla solo visual, «Mira: <fuente>» y «Si algo falla: <qué sigue>». Se retiraron de la vista los chips de objetivo y pilar (quedan como texto al pasar el cursor). Aplica a la cadencia, a Hoy, a la ficha del bloque y a la del ritual.
- **ERP → Stratos:** el sistema se llama Stratos; se cambió en las fuentes de las preguntas, el playbook y los textos del portal. Las herramientas propias no se tocaron.
- Pruebas: 75/75 y 54/54 (se adaptaron las que leían «Quién y qué recibe», «Qué decide el Gerente» y «Qué sigue»).

---

# Tablero Comercial: venta por día en cada categoría (cambio autorizado en una herramienta)

- En **Categorías**, el desplegable de cada fila (clic en la categoría) muestra ahora **«Venta por día»**: una barra por día de la ventana (mínimo los últimos 7 días del corte; gris = fin de semana) y, debajo de cada barra, el **producto más vendido** de ese día en esa categoría, con su venta y unidades al pasar el cursor.
- Respeta el filtro de canal del tablero y usa los mismos registros que el resto de las cifras. Las filas son desplegables aunque no haya plan cargado (antes solo con meta).
- Archivos: `herramientas/Comercial.html` y el CSS compilado `herramientas/tailwind.css` (regenerado con `construir-css.sh`). Es la única herramienta modificada, con autorización expresa del propietario. C30 conserva el resguardo para las demás.

---

# Comercial → Categorías: venta por día compacta, con detalle al pasar el cursor

- La gráfica ya no crece con la ventana: **una barra por día que siempre cabe en el ancho** (incluso «Mes a la fecha»; en móvil se alternan las etiquetas de día para que no se encimen).
- Al **pasar el cursor, enfocar con teclado o tocar** una barra aparece el detalle del día: **venta, pedidos, clientes (pacientes: cliente_id distintos de las líneas de pedido, no usuarios de GA4) y el producto más vendido con su cantidad (unidades) y su venta**. Se quitó el texto del producto bajo cada barra.
- **Pedidos y clientes exactos** salen de las líneas de pedido guardadas en la nube (se consultan al abrir la categoría, con aviso «Cargando…»). Si no hay líneas (modo demostración o días cargados solo con totales), los pedidos se muestran como aproximados (≈, suma de los pedidos de cada producto de la categoría) y los clientes como «no disponible». No se creó ninguna función ni tabla nueva en Supabase: solo lectura de `comercial_lineas`.
- C76 actualizada (cabe en pantalla con mes a la fecha y el detalle trae venta, pedidos, clientes, producto y unidades). 76/76 y 54/54.

---

# Cajón de indicador más simple y Comercial: crecimiento con base visible y «desde cuándo»

- **Cajón de indicador (opción A):** tres cajas con lo esencial (Entrega, Decide el Gerente, Se revisa en; en el indicador del Gerente: Qué mide, Meta, Se revisa en) y el resto plegado («Indicadores relacionados», «Más detalle»). Aplica al indicador del bloque del Analista y al del Gerente. «Cómo leerlo» se acorta y pasa a «Más detalle».
- **Comercial → Categorías (opciones A + B):** las columnas «vs. benchmark» y «vs. año ant.» se reemplazan por **«Crecimiento»** y **«Desde cuándo»**.
  - **Comparar contra:** 28 días previos (benchmark, escalado a los mismos días), mes anterior (mismos días del mes previo) o año anterior (mismo día de la semana). Bajo cada % se ve el periodo y el monto de la base; el total usa la misma base.
  - **Desde cuándo:** cuántos bloques seguidos de 7 días (terminando en el corte) la categoría subió o bajó más de 1 % frente al anterior, y la fecha en que empezó («Crece desde 09/11 · 3 sem.»). Con menos de dos bloques con datos dice «Sin historial suficiente». Se puede ordenar por ambas columnas.
  - Se explica en «¿Cómo se calcula…?». Solo usa los registros ya cargados; no consulta la nube.
- Archivos de herramienta tocados: `herramientas/Comercial.html` y `herramientas/tailwind.css` (autorizado). Pruebas: 77/77 y 54/54.

---

# Demanda → Negados: accionables claros (cambio autorizado en una herramienta)

- **«Qué hacer esta semana»:** tres bloques con lo que hay que pedir a Abasto (prioridad alta y media, con las piezas por semana) y el estado de los pedidos (pendientes, solicitados, cubiertos).
- **Tabla de productos:** de diez columnas de cifras a seis: Producto, **Qué pasa**, **Qué hacer**, **Prioridad y por qué**, Cifras clave y Pedido. El diagnóstico sale solo de los datos ya cargados:
  - Constante en casi todas las sucursales → problema general de abasto: subir el pedido a Abasto y Planeación (y avisar a MKT Digital si el interés va en alza).
  - Concentrado en 1–2 sucursales → problema local: traspaso o revisión del surtido.
  - Empezó hace 1–3 semanas → quiebre reciente: confirmar la reposición.
  - Sin constancia → no reforzar, vigilar.
- **Ficha de Abasto en tres pasos:** Qué está pasando, **Qué hacer** (con responsable: Abasto/Planeación, MKT Digital, Analista) y **Cómo sabremos que funcionó**: al marcar «Cubierto», compara los negados de las semanas siguientes con los de las anteriores (meta propuesta por validar: bajar 50 % en 4 semanas). Debajo, el desglose de por qué la prioridad es alta, media o baja.
- **Texto para Abasto** en cuatro renglones: Situación, Impacto, Pedimos y Para cuándo (lo define Abasto). El resumen corrido se conserva para «Registrar acción» y para imprimir.
- Se mantiene el aviso de que el tablero no incluye existencias: «falta producto» se infiere de los negados.
- Archivos: `herramientas/Demanda.html` y `herramientas/tailwind.css` (autorizado por el propietario). C30 y P18 admiten estos archivos. Pruebas: 78/78 y 54/54.

---

# Demanda → Negados: lista por prioridad, fechas y meses, rachas y lectura de demanda

- **Lista por prioridad:** los productos se agrupan en «Prioridad alta · N productos», «media» y «baja» (esta última plegada). Cada encabezado resume piezas a cubrir, monto en riesgo y pedidos pendientes. Los grupos coinciden con «Qué hacer esta semana» (antes podían contar distinto). Dentro de cada grupo, de mayor a menor monto negado por semana; se pliegan con un clic.
- **Piezas negadas con fecha y mes:** cada barra lleva la fecha de inicio de su semana y la cifra; una franja arriba marca el mes. El detalle (semana, piezas, monto) sale al pasar el cursor. Un selector **Semanas / Meses** suma las barras por mes (* = mes con menos de 4 semanas).
- **Vistas de producto (GA4):** línea semanal (o barras por mes) con cifras y las mismas franjas de mes; la escala va del mínimo al máximo para que se vea la tendencia. GA4 por producto trae vistas y carritos; las sesiones son del sitio y por canal (Tráfico y Conversión).
- **Rachas:** «Negado N semanas seguidas», «Sube/Baja N semanas seguidas», «N meses seguidos con negados», y en GA4 «Al alza N semanas seguidas», «N meses seguidos al alza» y el cambio desde la primera semana.
- **Lectura de demanda:** combina negados y visitas en una acción adicional: demanda creciente no atendida (asegurar abasto y no frenar campañas), estable no atendida (subir el pedido base), interés en caída (reponer y recuperar visibilidad sin sobrepedir), posible pico nuevo (confirmar campaña o temporada) o quiebre reciente. Sin GA4 con historial suficiente, lo dice.
- **Más historial:** la ficha mira hasta 26 semanas si hay datos (negados: se cargan 26 semanas de la nube; GA4: se pide la serie larga). La prioridad sigue calculándose con las últimas 12. Con los datos de demostración solo hay 12 semanas.
- Archivos: `herramientas/Demanda.html` y `tailwind.css` (autorizado). Pruebas: 79/79 y 54/54.

---

# Demanda: cargar meses sin borrar lo anterior, ver lo cargado y borrar con control

- **Panel «Datos cargados»** arriba de Negados, Búsquedas y Productos (GA4), y las tres fuentes juntas en Configuración. Por fuente: rango cargado, filas, meses con su estado (completo ✓, parcial ⚠ con los días que trae, sin datos) y qué días faltan. Los meses son botones que abren la carga. Botones «＋ Agregar más datos» y «🗑 Borrar…» (antes la carga estaba solo en el menú «⋯»).
- **Cargar sin borrar lo anterior:** cada archivo reemplaza únicamente las fechas que trae (siempre fue así; ahora se explica en pantalla). Antes de confirmar aparece **«qué va a pasar»**: días nuevos que se agregan, días que se reemplazan y meses ya cargados que no se tocan, con el rango resultante. Casilla **«Solo agregar días nuevos»** cuando el archivo trae días ya cargados.
- **Borrar con control:** por mes, por rango de fechas o todo, de una sola fuente. Muestra el conteo exacto de filas, ofrece descargar un respaldo (.csv) y exige escribir «BORRAR». Borra también de la nube cuando hay conexión.
- La cobertura de la nube se consulta por mes (conteo y primer/último día); sin conexión se calcula con lo cargado en el navegador.
- Archivos: `herramientas/Demanda.html` y `tailwind.css` (autorizado). Pruebas: 80/80 y 54/54.

---

# Tráfico y Comercial: datos cargados, «solo agregar días nuevos» y borrado (Tráfico)

- **Tráfico y Conversión:** en Configuración aparece «Datos cargados» (rango, filas y meses con su estado: completo ✓, parcial ⚠ con los días que faltan, sin datos), con «＋ Agregar más datos» y «🗑 Borrar…». Al cargar un archivo se ve **«qué va a pasar»** (días nuevos, reemplazados y meses que no se tocan) y la casilla **«Solo agregar días nuevos»**. El borrado es por mes, rango o todo, con conteo exacto, respaldo (.csv) opcional y confirmación escrita; borra también de la nube.
- **Comercial:** ya tenía «Qué cambia esta carga» y «Borrar datos». Se agrega el panel **«Datos cargados»** en Configuración y la casilla **«Solo agregar días nuevos»** dentro de «Qué cambia esta carga»: con ella no se borra el rango del archivo en la nube, solo se agregan los días-canal que no estaban. El borrado existente no cambia.
- **Revisión Diaria:** sin cambios (guarda capturas manuales por mes; un borrado requiere un diseño aparte).
- Archivos: `Trafico_y_Conversion.html`, `Comercial.html` y `tailwind.css` (autorizado). C30 y P18 admiten los tres archivos de herramientas. Pruebas: 81/81 y 54/54.

---

# El patrón «qué hacer» en otras pestañas (Demanda, Comercial, Tráfico y Revisión Diaria)

Cada pestaña suma un bloque **«Qué hacer esta semana»** y una lista **agrupada por prioridad** con «Qué pasa», «Qué hacer» y «Prioridad y por qué». Todo se calcula con datos ya cargados; los umbrales son una **propuesta por validar** por el propietario. Las tablas y cifras originales se conservan debajo.

- **Demanda → Búsquedas:** Prioridad alta (sin resultado: pedir a Catálogo alta o sinónimo), Promover (en alza y con resultado), Prioridad media (producto con negados → Abasto) y baja. Botón «Registrar acción».
- **Demanda → Gente de siempre:** Reactivar con CRM (caída sostenida de clientes al día), Vigilar, Fidelizar (al día y base creciente) y Mantener.
- **Comercial → Categorías:** Recuperar, Vigilar, **Impulsar** (cumple, crece más de 10 % y tiene racha) y Sostener, con la meta de cierre, el crecimiento y la racha semanal. Aviso de inicio de mes.
- **Comercial → Estrella vs. ancla:** Proteger (anclas que bajan), Impulsar (promesas), Revisar (rezagados) y Mantener. **Sin movimiento:** qué hacer esta semana (bundling, confirmar existencia con Abasto).
- **Tráfico → Campañas:** Ajustar o pausar, **Escalar** y Mantener, con el perfil ya calculado, el cambio de conversión y la racha. **Funnel:** qué escalar a TI por dispositivo y etapa.
- **Revisión Diaria → «Qué decidir hoy»:** excepciones del corte por canal (Decidir ahora, Vigilar, Completar captura, En plan) con el gerente como decisor. No cambia el control diario de 15–20 minutos.
- Límites avisados en pantalla: no hay inventario ni gasto publicitario en los datos; los cruces con Negados son indicativos (Comercial no consulta Demanda).
- Archivos: `Demanda.html`, `Comercial.html`, `Trafico_y_Conversion.html`, `Tablero_de_Control_-_Revision_Diaria.html` y `tailwind.css` (autorizado). Pruebas: 82/82 y 54/54.

---

# Seguimiento antes y después, «Registrar acción» en las pestañas nuevas y glosario

- **Registrar acción** en cada renglón de Categorías, Estrella vs. ancla, Campañas, Funnel (por dispositivo y etapa), Gente de siempre, Búsquedas y «Qué decidir hoy» (Revisión Diaria). Negados y Búsquedas ya lo tenían.
- **Seguimiento antes y después:** la acción guarda una referencia al renglón y las cifras de ese día. Después, el mismo renglón muestra «Seguimiento: acción del 05/12 (En proceso). Cierre proyectado: 71 % → 78 % · +7 pp · mejora», con el estado de la acción. Mide: cierre y crecimiento (Categorías), cambio contra su ritmo normal (Productos), conversión (Campañas), pedidos perdidos por etapa (Funnel), clientes al día (Gente de siempre), búsquedas sin resultado o del término (Búsquedas) y venta contra plan (Revisión Diaria).
- Funciona con las acciones que ya existen (se guardan igual, con dos campos nuevos: referencia y cifras base) y, por vivir en `accesibilidad.js`, para todas las herramientas.
- **Glosario** (compartido): «Qué hacer esta semana y prioridad», «Recuperar, Vigilar, Impulsar y Sostener», «Racha» y «Seguimiento de una acción».
- Archivos de herramientas: las cuatro de siempre más `accesibilidad.js`, `glosario.js` y `tailwind.css` (autorizado). Pruebas: 83/83 y 54/54.

---

# Hoy: «Dónde mirar esta semana» (camino 1, solo portal)

- En la vista **Hoy**, debajo del encabezado y antes de las actividades, aparece un bloque plegable **«Dónde mirar esta semana»** con seis tarjetas: Revisión Diaria (Qué decidir hoy), Negados, Comercial → Categorías, Tráfico → Campañas y Funnel, Demanda → Búsquedas y Demanda → Gente de siempre.
- Cada tarjeta abre la herramienta directamente en esa pestaña (enlace `#vista=…`) y dice, según el perfil elegido, qué le toca: **Gerente** (decide), **Analista** (detecta, pide y valida) o ambos. No muestra cifras ni guarda nada: solo orienta.
- El bloque recuerda su estado (abierto o plegado) en el navegador.
- Solo toca `index.html` (portal); las herramientas no se modificaron. Pruebas: 84/84 y 54/54.

---

# Hoy: «Lo más importante esta semana» (camino 2: resumen guardado por cada herramienta)

- **Cada herramienta** (Revisión Diaria, Tráfico y Conversión, Comercial y Demanda) guarda en su configuración un **resumen de hasta 6 renglones** (`config.resumenHoy`) con lo más importante de sus pestañas nuevas: decidir hoy, pedir a Abasto, recuperar categorías, ajustar o escalar campañas, pedir a Catálogo, reactivar, impulsar, etc.
  - Se guarda solo con la nube conectada, con los filtros por omisión (últimos 7 días y consolidado) y fuera del modo demostración.
  - **Se escribe a lo mucho una vez cada 6 horas y solo si el resumen cambió**, usando el guardado que la herramienta ya tiene (con su control de versión).
- **Hoy** lo lee con las mismas Acciones (misma clave compartida, solo lectura) y muestra **«Lo más importante esta semana»**: Decidir hoy, Esta semana y Oportunidad, ordenado por prioridad, con la herramienta de origen, la fecha de actualización (⚠ si tiene más de 2 días), el filtro con que se calculó y un botón «Abrir ↗» a la pestaña. Se filtra por perfil (Gerente decide; Analista pide y valida).
- **Seguridad:** el texto que llega de la nube se escapa y los enlaces solo pueden apuntar a `herramientas/*.html`; cualquier otro destino se cambia por Acciones.
- Si una herramienta aún no guardó su resumen, lo dice («se guarda al abrir esa herramienta»). El bloque «Dónde mirar esta semana» (camino 1) se conserva debajo.
- Archivos: `index.html`, `Comercial.html`, `Demanda.html`, `Trafico_y_Conversion.html` y `Tablero_de_Control_-_Revision_Diaria.html` (autorizado). Pruebas: 85/85 y 54/54.

---

# Hoy: el «por qué», enlaces dentro de las tareas y correcciones (a partir de una captura del portal publicado)

- **«Por qué» en cada renglón de «Lo más importante esta semana»:** cada herramienta calcula, junto con el resumen, las cifras que explican el renglón y la causa principal.
  - Revisión Diaria: sesiones, conversión, ticket y pedidos contra su plan, y cuál pesa más (venta = sesiones × conversión × ticket). Ejemplo: «Sesiones −4 % · Conversión −41 % · Ticket +2 % · Pedidos −43 % → pesa más conversión».
  - Comercial: avance contra lo esperado, crecimiento, racha y brecha de cierre. Tráfico: eficiencia, conversión contra su normal, paso que más pierde y pedidos que no llegan. Demanda: constancia, sucursales y demanda no atendida (Negados); % sin resultado y racha (Búsquedas); clientes al día y faltantes (Gente de siempre).
- **«Dónde mirar esta semana»** deja de estar arriba: aparece solo como **respaldo plegado** cuando el resumen no puede mostrarse (acciones sin cargar o sin la clave).
- **Enlaces dentro de las tareas del día:** las tareas del Analista que se hacen en una herramienta muestran «Abrir en la herramienta» (A1 → Revisión Diaria y Negados; A2, B7, D1 y D2 → Comercial; B2–B5 → Tráfico; B9 y B10 → Comercial; B11–B13 → Acciones; B18 y C3 → Búsquedas; C2 → Sin movimiento). Solo aparece cuando esa tarea toca hoy.
- **Revisión Diaria — captura incompleta:** si la venta del día es menor a 30 % del plan, no se pide «Decidir ahora» sino «Validar la captura» (suele ser un dato incompleto y no una caída real).
- **Tráfico — texto de campañas:** una campaña que convierte por encima del promedio pero cae contra su propio normal ya no dice «convierte menos»; dice «Revisar la caída» y «Revisar qué cambió antes de escalar».
- Archivos: `index.html` y las cuatro herramientas (autorizado). Pruebas: 86/86 y 54/54.

---

# Revisión Diaria: la alerta se define por el pacing, no por umbral

- «Qué decidir hoy» ya no usa 90 %, 95 % ni 30 % del plan del día. Un canal entra en alerta cuando su **venta acumulada** (mes a la fecha, o la ventana elegida) va **por debajo del plan acumulado al corte** (pacing).
- **Decidir ahora:** en alerta y el día de corte también quedó bajo su plan. **Vigilar:** en alerta, pero el día de corte ya vendió en plan. **En pacing:** al día o por encima.
- Se retira la regla de «captura incompleta (<30 %)»; el día parcial se avisa con la integridad de captura que ya existe.
- «Por qué» se calcula con el acumulado (sesiones, conversión, ticket y pedidos contra su plan) y también viaja a «Hoy».
- Corrección de plurales («excepciones», «acciones»).


- **«Por qué» por drivers:** venta = sesiones × conversión × ticket. Si el canal va por debajo del pacing, se señalan los factores que están por debajo de su plan (uno, dos o los tres) y la brecha en pesos se reparte entre ellos. Ejemplo: «Conversión −3 % (−$293,909) · Ticket −1 % (−$66,965) → afectan: conversión y ticket». Los factores sobre el plan se muestran, pero no se cuentan como causa.

- **Semáforo por pacing (Revisión Diaria):** verde solo si el acumulado va en su plan acumulado al corte o por encima (100 % o más); rojo en cualquier otro caso, sin ámbar. Aplica a las tarjetas por canal, los KPI, la barra de pacing y las tablas. Cada canal muestra «Faltan $X para su pacing» o «+$X sobre su pacing». El glosario se actualizó. Pruebas: 87/87 y 54/54.

---

# Etapa 1 del rediseño: marco del portal con el sistema de diseño

- El portal carga `sistema-diseno/tokens.css` y `componentes.css`. El encabezado superior con emojis y selector en píldora se reemplaza por una **barra lateral** (en celular, pestañas horizontales): roles Gerente, Analista, Herramientas y Hoy; subpestañas del rol activo (5, 4 y 6); y el **Glosario** como acceso global.
- Se conservan todas las funciones del marco: cambio de rol y de pestaña, carga diferida de herramientas, entrada automática a Hoy entre semana, enlaces entre secciones y el botón de inicio. El estado activo se marca con `is-on` y `aria-current`.
- **Cajón lateral accesible** (para todas sus fichas): ahora anuncia su estado (`aria-hidden`, `role="dialog"`), mueve el foco al abrir, lo devuelve al cerrar y se cierra con Escape.
- Sin emojis en la navegación; íconos de línea. Se retiran los estilos antiguos de las pestañas.
- Los dos enlaces del apartado «Propósito» de Estrategia (Matriz RACI y Procesos y Políticas) pasan a 32 px de alto mínimo.
- Pruebas: 88/88 (P1.1, nueva C88), 54/54 (P1.2) y 21/21 (sistema de diseño). El contenido de las pestañas no cambia en esta etapa.

---

# Etapa 2 del rediseño: Hoy con el sistema de diseño

- **Hoy pasa de tarjetas altas a tablas**, con la misma información y las mismas funciones. La vista pasó de unos 3,400 px a unos 3,600 px con más contenido visible por pantalla y sin cajas dentro de cajas.
- **Encabezado:** fecha, marcas de la semana y la quincena, Anterior / Hoy / Siguiente, selector de fecha y perfil (Gerente, Analista, Ambos).
- **Cifras del día (nuevas):** Decidir hoy, Atender esta semana, Actividades del día con avance, y Acciones abiertas con las que vencen.
- **«Lo más importante esta semana»:** tabla por prioridad con «Por qué», fecha de actualización y enlace «Abrir». Sin emojis ni símbolos de aviso: el estado va en etiquetas con texto.
- **Actividades del Analista y del Gerente:** una tabla por perfil, agrupada por momento del día. Cada fila conserva la casilla «hecho», «Recibe», «Decide» (según Completo/Resumido), los indicadores («Se mide con», con «Ver los N indicadores restantes»), las fichas de actividad, de bloque y de ritual, «Ver los 8 puntos», «Ver ficha A1», las preguntas antes de empezar y «Abrir en la herramienta».
- **Acciones para hoy:** una sola tabla agrupada (vencidas, vencen hoy, próximos 7 días) y todos sus estados: cargar, cargando, clave, error con reintentar, lista, «Ver todas» y nombre.
- **En celular** las tablas se apilan: cada fila se convierte en una ficha con sus etiquetas.
- **Sistema de diseño:** se añaden `ds-table-stack`, `ds-list`, `ds-actions`, desplegable plano y la casilla de 24 px; los enlaces miden al menos 24 px de alto.
- Pruebas: 89/89 (P1.1, nueva C89), 54/54 (P1.2) y 21/21 (sistema de diseño).

---

# Etapa 3 del rediseño: las cinco pestañas del Gerente con el sistema de diseño

- **Estrategia y pilares:** encabezado sobrio (sin degradado ni tarjetas brillantes), «Qué decidir hoy» (lee el mismo resumen que Hoy), selectores de canal y de objetivo, los cuatro pilares con sus 17 frentes (acordeón exclusivo y «Expandir todos»), propósito y tablas de lo que sí y no hace.
- **Hub, gobernanza y equipo:** los tres clústeres como opciones seleccionables con su detalle, las tres matrices (responsabilidades, autoridad y datos) en tablas, equipo y simulador de escalamiento (9 incidencias) sin emojis.
- **Operación, cadencia y crisis:** sub-pestañas, «Cómo leer esta sección» desplegable, cadencias (frecuencia, perfil y detalle) con filas neutras, diagnóstico en 8 pasos en tabla, severidades y registro de 7 campos, playbook con filtros, búsqueda y vistas.
- **Procesos y políticas:** tabla de 9 documentos con filtro, búsqueda, Previsualizar y Descargar.
- **KPIs, éxito y glosario:** 36 indicadores con filtro por nivel, búsqueda y vista tarjetas o tabla, cobertura, cinco dimensiones, glosario con filtro y declaración final.
- Sin emojis; el color solo indica estado. En celular las tablas se apilan.
- **Transitorio:** las tarjetas interiores de la cadencia se adaptan con reglas acotadas y el módulo de Capacidad conserva su estilo hasta rehacerse con el Analista (etapa 4). El portal se fija en modo claro mientras se migran las vistas que faltan.
- **Corrección del sistema de diseño:** los reinicios de `.ds-root` usan `:where()`; antes anulaban el color de texto de los botones principales. Nueva prueba T6 (contraste del botón principal).
- Pruebas: 90/90 (P1.1, nueva C90), 54/54 (P1.2) y 22/22 (sistema de diseño).
- Las tarjetas del Gerente en la cadencia llevan la etiqueta «Gerente», igual que las del Analista.

---

# Etapa 4 del rediseño: el rol Analista y el cajón lateral con el sistema de diseño

- **Enfoque y áreas de acción:** encabezado sobrio, propósito y fronteras, modelo híbrido con categorías y capacidad objetivo (con barras), y la matriz de las 36 actividades con filtros por área, frecuencia y categoría, búsqueda y tres vistas (tarjetas, tabla y trazabilidad).
- **Ecosistema de herramientas:** selección de la herramienta y tabla de piezas con «Ver en el portal» y «Abrir en otra pestaña».
- **Agenda y cadencias:** guía, cadencias (la misma estructura que la del Gerente), reglas para no pedir lo mismo dos veces y enlaces a Carga, Gerente y Perfil.
- **Carga y capacidad:** conserva sus seis vistas dentro del marco nuevo.
- **Cajón lateral (todas las fichas):** estructura del sistema de diseño (cabecera, cuerpo y pie), apertura y cierre con `is-open`, foco y Escape. Las tarjetas interiores se adaptan con reglas acotadas.
- Se retiran los estilos antiguos del Analista y gran parte de los del Gerente (encabezados con degradado, bordes de color por categoría, acentos por tipo de documento) y los observadores que los pintaban. Se corrige una llave suelta en el CSS que anulaba reglas de contraste.
- **Pendiente de la etapa 5:** la vista Herramientas (guías y marcos). El portal sigue fijado en modo claro hasta entonces.
- Pruebas: 91/91 (P1.1, nueva C91), 54/54 (P1.2) y 22/22 (sistema de diseño).

---

# Etapa 5 del rediseño: la vista Herramientas, el pie de página y el modo oscuro

- **Herramientas:** los cinco paneles (Revisión Diaria, Tráfico y Conversión, Comercial, Demanda y Acciones) con encabezado, botón «Abrir en otra pestaña» y el marco de la herramienta del sistema de diseño. Los estados de carga, fallo y reintento conservan su lógica (12 s de espera) con el aspecto nuevo. Las herramientas en sí no se modificaron.
- **Guía de uso:** misma información, con la rutina diaria y 9 desplegables en el sistema de diseño. **Corrección de contenido:** el semáforo ya no dice «98 % / ámbar / 90 %»: ahora dice verde = en pacing o por encima, rojo = por debajo del pacing, gris = sin datos.
- **Pie de página** con el sistema de diseño.
- **Modo oscuro:** se retira el modo claro fijo. El portal sigue el tema del dispositivo; las tarjetas heredadas (cadencia, cajón y Carga) adaptan sus colores a los tokens.
- Se retiran los últimos estilos antiguos de la vista Herramientas.
- Pruebas: 92/92 (P1.1, nueva C92), 54/54 (P1.2) y 22/22 (sistema de diseño).

---

# Pacing por canal en Estrategia y rediseño de cadencia, Carga y cajón

- **Revisión Diaria publica el pacing por canal** (autorizado por el propietario): junto a su resumen guarda `pacingCanal` con corte, ventana y, por canal, % de pacing, venta y plan acumulados, estado y qué driver lo afecta. Se vuelve a guardar solo si cambia o pasan 6 horas. No cambia ningún cálculo ni pantalla de la herramienta.
- **Estrategia y pilares → Alcance sobre los 4 canales:** cada canal muestra su pacing (en pacing / fuera de pacing con lo que lo afecta / sin datos) con fecha de actualización; si falta la nube o aún no se publica, lo dice.
- **Cadencia, carga de trabajo (Carga) y cajón lateral rehechos** con los componentes del sistema de diseño: paneles `ds-box`, etiquetas `ds-tag` y `ds-tag-btn`, medidores `ds-progress`, botones, campos y tablas. Se retiran los ~24 reglas de adaptación de colores antiguos. El color queda solo para estado: las categorías y objetivos ya no llevan colores propios.
- Sistema de diseño: nuevos `ds-box`, `ds-tag` (variantes), `ds-tag-btn`, `ds-progress.is-lg` y utilidades de texto; documentados en la guía.
- Pruebas: 94/94 (P1.1, nuevas C93 y C94), 54/54 (P1.2) y 22/22 (sistema de diseño).

---

# Demanda → Negados: sustancia activa

- **Carga:** el archivo de negados acepta la columna opcional «Sustancia activa» (el machote ya la trae). Si un archivo posterior no la trae, se conserva la sustancia que ya tenía cada SKU. Base de datos: columna `sustancia` (texto, opcional) en `demanda_negados`.
- **Vista nueva «Ver negados por: Producto | Sustancia activa»:** agrupa lo negado por sustancia (todas las marcas y presentaciones): productos, sucursales, semanas con negados, veces, piezas, monto y productos de prioridad alta; despliega los productos de cada sustancia, agrupa lo que no trae sustancia como «Sin sustancia», muestra qué parte del monto tiene sustancia identificada y se descarga en CSV. La vista por producto no cambia.
- Autorizado por el propietario. Pruebas: 95/95 (nueva C95).

---

# Demanda: importación segura de GA4, búsquedas y negados

- **Causa del fallo reportado:** al cargar GA4 (735,556 registros) la base rechazó un lote (error 400) y, como la herramienta borraba primero el rango y luego insertaba, quedó solo una parte de los datos y el aviso decía «no se aplicó ningún cambio».
- **Reemplazo seguro:** se escriben primero las filas nuevas (con una marca de tiempo común, sobre su llave) y solo al final se borran las viejas del mismo rango. Si algo falla a medias, lo cargado antes sigue en la nube.
- **Filas rechazadas:** si la base rechaza una fila, se aísla, se importa el resto y se avisa cuál fue y por qué. Los valores inválidos (números fuera de rango o no finitos, caracteres nulos o sustitutos sueltos) se limpian antes de enviar.
- **Red:** los errores de conexión o de servidor se reintentan hasta 4 veces.
- **Mensaje de error:** muestra el motivo real y dice que los datos anteriores no se borraron.
- Autorizado por el propietario. Pruebas: 96/96 (nueva C96).

---

# Demanda: ventana «Mes a la fecha»

- El selector de ventana cambia «Últimos 28 días» por **«Mes a la fecha»**: del día 1 del mes de la fecha de corte hasta el corte. Se recalcula sola al cambiar el corte (día 18 = 18 días, día 1 = 1 día) y se guarda con la configuración; una configuración guardada con 28 días pasa a mes a la fecha.
- Las comparaciones siguen siendo contra la ventana anterior del mismo largo, y el esperado, el ruido normal y los benchmarks de 28 días no cambian.
- Autorizado por el propietario. Pruebas: 97/97 (nueva C97).

---

# Demanda: «Mes a la fecha» se compara contra el mismo periodo del mes anterior

- **Regla:** con la ventana «Mes a la fecha» (días 1 a N del mes del corte), la comparación es contra los días 1 a N del mes anterior; si el mes anterior tuvo menos días, contra el mes completo y el texto lo avisa; enero se compara contra diciembre. Las demás ventanas (día de corte, 7 y 14 días) siguen comparando contra la ventana anterior de la misma duración.
- **Dónde aplica:** Productos (GA4, unidades de Comercial y negados), fuentes de tráfico y búsquedas. Los textos y el encabezado de la columna («Mes anterior») lo dicen. No cambia el esperado ni el ruido normal de las alertas (4 semanas del mismo día de la semana).
- **Base de datos:** las funciones `demanda_productos`, `demanda_ga4_ventana` y `demanda_fuentes` aceptan opcionalmente el periodo de comparación (`p_prev_ini`, `p_prev_fin`); sin esos parámetros se comportan igual que antes. Mismos permisos que antes.
- Autorizado por el propietario. Pruebas: 98/98 (nueva C98).

---

# Hoy: datos del mes en curso, tareas clicables y B4 on-site

- **Lo más importante esta semana:** el resumen lo guarda cada herramienta con su último corte, por eso mostraba el mes anterior mientras no se carga la venta del mes en curso. Ahora Hoy consulta hasta qué fecha llegan los datos (Comercial, Tráfico y Negados) y, si van atrás de ayer, avisa «Los datos no están al día» con la fecha de cada fuente y, si todavía no hay venta del mes en curso, que lo mostrado se calculó con datos del mes anterior. Cada renglón muestra «datos al dd/mm».
- **Tareas clicables:** en Hoy, el título de cada actividad del Analista y del Gerente abre su ficha o detalle, y las tareas «Puede ocurrir hoy» (C0, C1, A3, A4) abren su ficha.
- **Corrección:** la lectura de las tarjetas de la cadencia que usa Hoy (título y cajas «Para qué / Entrega / Decide») dejó de funcionar al rediseñar la cadencia; se restituyó y se prueba.
- **B4, «Evaluación quincenal de banners y campañas on-site»:** ya no habla de pauta: se refiere a los banners y campañas dentro del sitio y la app (home, categorías, pop-ups y landings). Entregable y decisión: mantener, ajustar o retirar; indicador: CR de banners y campañas on-site contra objetivo (sin ROI de inversión). Se actualizó en la ficha, la cadencia quincenal, la tarjeta del Gerente, las preguntas de arranque y Hoy.
- Pruebas: 99/99 (nueva C99).

---

# Hoy → «Registrar acción» conectado con Acciones

- **Hoy:** cada actividad del Analista y del Gerente, y cada renglón de «Lo más importante esta semana», trae el botón «Registrar acción». Abre la herramienta Acciones con la tarea ya escrita (acción, detalle, responsable si lo capturaste en Hoy, referencia y la herramienta donde se guardaría: la de la tarea, o Revisión Diaria por omisión).
- **Acciones (autorizado por el propietario):** nuevo botón «Nueva acción» y formulario (acción, detalle, responsable, fecha compromiso, estatus, impacto y métrica opcionales y la herramienta donde se guarda). La acción se guarda en la lista de esa herramienta con su propio formato y con control de versión (si otra persona guardó antes, avisa y recarga), y aparece en Acciones y en Hoy junto con las demás. Guarda además la referencia de la tarea de origen.
- Pruebas: 100/100 (nueva C100).

---

# Hoy: sin datos del mes en curso, lo del mes anterior queda aparte

- Cada resumen se alimenta de una fuente (Revisión Diaria y Comercial: venta; Tráfico: tráfico; Demanda: negados). Si la última fecha de esa fuente es de un mes anterior al actual, el resumen se considera del mes anterior.
- **Lo más importante esta semana:** si no hay nada vigente, dice «Aún no hay datos de {mes}» con la instrucción de cargar la venta y abrir las herramientas; los resúmenes del mes anterior pasan a un desplegable cerrado «Cierre de {mes} (solo referencia)». Las fuentes que sí están al día se muestran normal.
- **No cuentan** en «Decidir hoy», en «Atender esta semana» ni en «Qué decidir hoy» del Gerente (que dice «Aún no hay datos del mes en curso»).
- Sin fecha de una fuente, no se oculta nada. El aviso de «datos no están al día» sigue igual.
- Pruebas: 101/101 (nueva C101).

---

# Demanda: rango de fechas y demanda por producto con prioridad

- **Rango de fechas:** el selector de ventana trae «Rango de fechas…» (desde y hasta, con atajos de 3 meses, 6 meses, año en curso y mes anterior; máximo 366 días, sin fechas futuras). Todo el tablero se calcula del inicio al fin y se compara contra el mismo número de días justo antes. Se guarda con la configuración. Las semanas de Negados y de las fichas siguen el rango (de 4 a 26) y los umbrales de constancia (reforzar una sucursal, demanda constante) se escalan en proporción a las 12 semanas de origen.
- **Demanda por producto (Productos):** lo pedido de cada producto en el periodo (vendido en Comercial más negado), con valor, % no atendida, semanas con demanda, tendencia y prioridad alta, media o baja, con filtros, el «por qué» de cada punto y descarga en CSV.
- **Prioridad:** 4 puntos: volumen (valor de la demanda en el cuartil alto), constancia (demanda en al menos el 75 % de las semanas), tendencia (+50 % o más contra el periodo anterior con al menos 30 piezas) y no atendida (más del 30 % de lo pedido se negó). Alta con 3 o 4, media con 2, baja con 0 o 1. Calibrado con los últimos 90 días reales (≈7 % alta, 20 % media, 73 % baja). Los umbrales se ajustan en Configuración.
- **Base de datos:** funciones `demanda_prioridad` (valida el dispositivo) y `demanda_prioridad_calculo` (cálculo, sin acceso directo).
- Autorizado por el propietario. Pruebas: 102/102 (nueva C102).

---

# Tráfico y Conversión: metodología de calidad del tráfico (Fase 0 y Fase 1)

- **Fase 0:** `docs/metodologia_calidad_trafico.md`: frontera de la evaluación, arquitectura de tres niveles, diccionario de indicadores y fórmulas, puntuación (TQS y CPS), referencias, bandas y decisiones, condiciones que prevalecen, suficiencia de datos, catálogo de acciones correctivas A–E, ficha del hallazgo, control económico, módulo App, protocolo y datos requeridos. Pesos, bandas y umbrales: propuesta por calibrar.
- **Fase 1:** nueva pestaña **«Calidad del tráfico»** en Tráfico y Conversión (autorizada por el propietario):
  - Solo tráfico de pago (búsqueda, social, display, shopping y afiliados). **Web y App por separado**, cada uno con su propia referencia (tráfico de pago del mismo canal de las 12 semanas previas, sin días de eventos).
  - Nivel 1 por plataforma (Meta Ads, Google Ads, TikTok Ads, Afiliados, Otras) y nivel 2 por campaña dentro de cada plataforma.
  - **TQS** (parcial: vistas de producto y carritos por sesión; sin engagement) y **CPS** (checkouts por carrito y pedidos por checkout), con puntos = peso × mín(1, resultado ÷ referencia), normalizados con las dimensiones que tienen muestra.
  - Estado por el menor de los dos scores; recomendación a Paid Media (escalar siempre «CPA sin validar»); condiciones que prevalecen: conversión final baja no escala, muestra insuficiente o preliminar, y tracking inconsistente suspende el diagnóstico.
  - Ficha por fila: indicadores contra la referencia, etapa débil (primera bajo 90 %), hipótesis, qué revisar y cómo accionar con responsable sugerido, plazo, validación y cierre, y situaciones de fuente contra campaña.
  - «Registrar acción» prellena título, detalle, responsable, fecha (7 días) y métrica, y guarda la línea base para el seguimiento antes y después.
- Límites de la Fase 1 declarados en pantalla: conteos de eventos de GA4, sin engagement ni costo (no se afirma rentabilidad). La Fase 2 requiere datos nuevos.
- Pruebas: 103/103 (nueva C103).

---

# Calidad del tráfico: valor sin costo, validación económica y prueba de escala

- **Ingresos en el export de GA4 (columna opcional «Ingresos»):** la carga la reconoce sin confundirla con Compras, se guarda en la nube (columna `ingresos` en `trafico_registros`, opcional), en el respaldo y en la caché local; el machote la trae. Si el archivo no la trae, la carga avisa y la pestaña lo indica.
- **Ingreso por sesión y ticket** por plataforma y campaña en «Calidad del tráfico», contra la referencia del mismo canal. Regla nueva: si un tráfico con score alto produce menos del 80 % del ingreso por sesión de la referencia, no se recomienda escalar («ticket bajo»).
- **Antes de escalar** (cuando la recomendación es candidato a escalar): checklist de validación económica (Paid Media confirma que el CPA está dentro del objetivo; estabilidad de 2 a 4 semanas; prueba de escala acotada; criterio de conversión en 90 % o más de la línea base y score sin caer más de 10 puntos; registro de la decisión) y botón «Registrar prueba de escala», que guarda la línea base para el seguimiento.
- Metodología actualizada (`docs/metodologia_calidad_trafico.md`): modo sin CPA y datos requeridos.
- Pruebas: 104/104 (nueva C104).

---

# Calidad del tráfico: orgánico, directo y CRM (Fase 1 de la metodología del tráfico no pagado)

- **Selector «Tipo de tráfico»** en la pestaña «Calidad del tráfico» (Tráfico y Conversión, autorizado por el propietario): Pago, Orgánico (SEO), Directo y CRM. Web y App siguen por separado. Metodología: `docs/metodologia_trafico_no_pago.md`.
- **Referencia propia:** orgánico, directo y CRM se comparan contra su propia historia de las 12 semanas previas, sin días de evento (no contra otros canales). Una campaña de CRM nueva usa la de su canal de mensaje; sin historia, «sin referencia».
- **Orgánico:** nivel 1 por buscador y nivel 2 por dispositivo (la página de destino llega con la Fase 2). TQS con volumen (sesiones por día), vistas de producto y carritos por sesión; CPS igual que en pago. Decisiones: proteger y crecer, mantener, corregir, investigar. **Alerta de visibilidad** cuando las sesiones llevan 2 semanas seguidas 20 % o más bajo su historia, sin importar el score. Catálogo S1 a S4 con responsables; la oportunidad (S4) es registrable.
- **Directo:** sin score; cuatro chequeos (estabilidad, conversión, valor y limpieza de atribución: picos sin evento registrado y más de 5 % de sesiones sin fuente). Decisiones: proteger, auditar el etiquetado, investigar la caída, corregir. Catálogo D1 a D3.
- **CRM:** nivel 1 por canal de mensaje (correo, SMS, push, WhatsApp) y nivel 2 por campaña. Decisiones: ampliar solo con prueba de control («incrementalidad sin validar»), mantener, optimizar, reducir frecuencia o pausar. Conversión por debajo de su propia historia = posible fatiga (C4). Checklist y botón «Registrar prueba de control» (grupo de control sugerido 10 % por 2 semanas; por validar). Sin datos de respuesta, bajas ni quejas (Fase 2).
- Todas las fichas traen hallazgo, hipótesis, qué revisar con responsable, plazo, validación y cierre, y guardan la línea base para el seguimiento antes y después.
- Pruebas: 105/105 (nueva C105).

---

# Tráfico y Conversión: causa raíz, benchmark por día de la semana, cruce tipo de tráfico × dispositivo e ingresos en riesgo

Fecha: 2026-12-06 · Rama `ccr-df3f4022-7hn55g`. Cambio de código solo en `herramientas/Trafico_y_Conversion.html` (herramienta protegida, autorizado por el propietario). Metodología: `docs/metodologia_calidad_trafico.md`, sección 15, y la skill `.claude/skills/ecommerce-cro-methodology/SKILL.md`.

**Skills del repositorio (`.claude/skills/`)**
- Quedan únicamente `cro`, `analytics`, `conversion-tracking` (de `coreyhaines31/marketingskills`, instaladas en `.agents/skills/` y enlazadas), `data-analyst` y `statistical-analyst` (de `borghei/Claude-Skills`; ese repositorio no tiene una skill llamada `data-analytics-skills`) y la propia `ecommerce-cro-methodology`. Las otras 48 skills de marketing se instalaron y se eliminaron para mantener ligero el repositorio; `skills-lock.json` quedó con las cinco que se conservan.
- `ecommerce-cro-methodology` tiene seis reglas. La sexta es la regla base: toda mejora, cálculo o análisis debe funcionar solo con las columnas base (`Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos`) sin exigir ni solicitar datos extra; las columnas opcionales solo enriquecen.

**Cambios en la herramienta**
- **Causa raíz (Pedidos = Sesiones × CR).** Cada alerta de fuente, campaña y dispositivo se clasifica contra su propio benchmark, con el umbral de alertas (10 % por defecto): *Crisis de tráfico* (las sesiones caen el umbral o más y el CR no), *Fuga de conversión* (el CR cae el umbral o más y las sesiones no) o *Doble impacto* (ambos). La pérdida se reparte exacta: por tráfico = (sesiones esperadas − sesiones reales) × CR normal; por conversión = (CR normal − CR real) × sesiones reales. **Alertas nuevas:** una caída de tráfico con CR estable ahora genera alerta (antes solo la generaba una caída de CR).
- **Benchmark por día de la semana.** Cada día de la ventana se compara contra los mismos días de la semana de los 28 días previos (un lunes contra los últimos lunes). Las fechas de la base se ponderan para reproducir la mezcla de días de la ventana; con 7 días y 4 semanas completas el peso es 1 y el resultado es el de antes. Respaldo: si algún día de la semana de la ventana tiene menos de 2 fechas en la base, se usa el promedio simple y el texto de ayuda lo avisa. Se mantienen la exclusión de eventos y el mínimo de sesiones por día.
- **Cruce tipo de tráfico × dispositivo.** Panel «Alertas por tipo de tráfico × dispositivo» en la pestaña Dispositivo (y en la lista del Resumen). Solo alerta si el problema está en un dispositivo y los demás dispositivos del mismo tipo de tráfico, evaluados en conjunto, siguen normales. Si el dispositivo ya tiene su alerta y el cruce no concentra la mitad de su pérdida, no se duplica. Consejos por patrón: móvil, escritorio, tablet, App y caída de tráfico (pauta, enlaces, UTM).
- **Ingresos en riesgo.** Pedidos perdidos × ticket. Ticket: ingresos ÷ pedidos del benchmark del segmento; si no hay ingresos, el del total; si tampoco, el campo nuevo «Ticket promedio (AOV, $)» de ⚙️ Alertas. Sin ninguno de los dos, la alerta muestra pedidos perdidos y no dinero (sin error).
- **Registrar acción desde una alerta.** El detalle trae el diagnóstico de causa raíz y el impacto; «Impacto estimado ($)» recibe los ingresos en riesgo. **Cambio de comportamiento:** en algunos flujos ese campo recibía antes pedidos perdidos; ahora recibe pesos. La métrica esperada depende de la causa («Sesiones por día», «CR sesión → pedido» o «Pedidos»).
- **Machote y demostración.** El machote usa los encabezados `Agregar_al_carrito` e `Inicio_de_pago` (se siguen aceptando `Carritos`, `Checkouts` y `Inicio de pago`). La demostración trae una crisis de tráfico (google / organic), un doble impacto (Newsletter semanal) y un cruce (pagado en Web · Móvil).
- Sin cambios: identidad visual, modo demostración, historial de 60 días, exportación a PDF, Excel y CSV, clave de acceso compartida.

**Qué cambia para quien usa la herramienta:** la lista de alertas puede traer más alertas (en la demostración pasa de 11 a 14; el Resumen sigue mostrando las 3 de mayor impacto) y cada una indica de dónde viene la pérdida y cuánto dinero representa.

**Pruebas:** ver `docs/P1.1/reporte_de_pruebas.md`, sección 7.


---

# Tráfico y Conversión: avisos de datos, Resumen con 6 tarjetas y homologación de umbral y moneda

Fecha: 2026-12-06. Cambio de código solo en `herramientas/Trafico_y_Conversion.html` (herramienta protegida, autorizado por el propietario). Regla base: todo funciona con `Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos`; las columnas y ajustes opcionales solo enriquecen. Antecedentes: correcciones de la auditoría (#138) y significancia al 95 % con mínimo de 20 pedidos esperados (#139).

**Avisos de calidad e integridad de datos (no bloquean)**
- **Funnel sin columnas opcionales.** Si el archivo no trae Agregar al carrito ni Inicio de pago, la pestaña Funnel muestra un aviso informativo (el análisis llega hasta la conversión final, no hace falta cargar nada más) y la matriz «¿Dónde está la brecha?» solo con el CR. Antes decía «Ninguna etapa cae por debajo del umbral», un falso consuelo. La tarjeta «Mayor fuga» del Resumen se omite.
- **Anomalías lógicas.** Filas con más Pedidos que Sesiones, o más Pedidos que Checkouts (solo si el archivo trae Checkouts): advertencia clara al inicio de la vista previa de importación y recuadro «Revisa la exportación de datos» en el Resumen y en el Funnel, con ejemplos. Las filas se importan tal cual y el análisis sigue. «Pedidos mayores que checkouts» dejó de contarse en el aviso suave de eventos fuera de orden.

**Resumen: máximo 6 tarjetas, de resultado a diagnóstico**
- Orden: Ingresos en riesgo → Pedidos (con pedidos perdidos contra lo normal) → CR sesión → pedido → Sesiones → Ticket promedio → Mayor fuga. Ingresos en riesgo y Pedidos usan el total neto (pedidos esperados − reales, un solo cálculo sin sumar alertas); si no hay ticket (ni Ingresos ni configurado) se omite Ingresos en riesgo, y sin Ingresos se omite Ticket.
- Las alertas quedan justo debajo de las tarjetas. «Valor del tráfico», la gráfica diaria y el benchmark pasan después, como detalle. «Tráfico de baja intención» sale del Resumen (sigue en Fuentes de tráfico).

**Homologación de configuración por defecto**
- **Umbral de caída: 10 % → 5 %**, igual que Comercial (misma estructura de configuración: umbral, impacto alto 1 %, impacto medio 0.3 %). La alerta alta (2 veces el umbral) queda en 10 %, como el rojo de Revisión Diaria (menos de 90 % del plan). Demanda usa pisos propios por canal. Quien ya guardó su umbral lo conserva. Simulación con significancia: falsas alarmas de 5 a 10 % por segmento y ventana de 7 días (con 10 % eran de 3 a 4 %).
- **Corte y canal por defecto:** sin cambio, ya coincidían (corte = ayer o el último día con datos del mes; canal Consolidado; ventana de 7 días).
- **Moneda:** una sola función (`fmtM`) con «$», separador es-MX, sin decimales, 2 decimales bajo $100 (ingreso por sesión) y negativos como «−$». Antes había tres formatos (0, 1 y 2 decimales según el lugar).

**Qué cambia para quien usa la herramienta:** con 5 % de umbral aparecen más alertas de tráfico y de conversión significativa; las caídas que pueden ser ruido siguen sin alertar. El Resumen se ve más corto arriba y deja las alertas a la vista.

**Pendiente:** `docs/metodologia_calidad_trafico.md` §15 sigue diciendo «10 % por defecto»; actualizar cuando se autorice.

## Tráfico y Conversión: navegación por pasos (4 vistas + Ajustes y datos)

Solo reorganiza dónde está cada cosa. No cambia ningún cálculo (análisis, causa raíz, significancia, ticket, benchmark) ni pide datos nuevos: sigue funcionando con las columnas base.

**Antes → Después**
- Las 8 pestañas pasan a 4 vistas secuenciales: **Inicio · Overview** (¿qué pasa?), **Paso 1 · Adquisición** (¿entra tráfico?), **Paso 2 · Conversión y Dispositivo** (¿convierte, en qué etapa y dónde?) y **Paso 3 · Plan de Acción** (¿qué hago y funcionó?).
- Paso 1 tiene navegación interna `Fuentes / medio | Campañas | Calidad del tráfico`; Paso 2 tiene `Embudo | Dispositivo | Tipo de tráfico × Dispositivo`. En celular las etiquetas se acortan y la navegación interna cabe a 390 px.
- **Inicio:** dos semáforos (Tráfico: «Crisis de tráfico» · Conversión: «Fuga de conversión») con sus alertas y el acceso al paso donde investigar; las mismas 6 tarjetas; **Top 3 alertas** con «Investigar →» (tráfico → Paso 1, conversión → Paso 2, doble impacto → Paso 1 primero); oportunidades. «Valor del tráfico» y «Comportamiento diario del mes» quedan en plegables cerrados al final (el PDF los abre siempre).
- «Tipo de tráfico × Dispositivo» pasa de ser un bloque dentro de Dispositivo a su propia sub-vista (`panel-cruce`).
- «Alertas y acciones» pasa a **Paso 3 · Plan de Acción**: cola completa de alertas, acciones registradas y un resumen de seguimiento (alertas por atender, acciones abiertas, vencidas y completadas con resultado).
- La leyenda «¿Cómo se calcula el Perfil?» se muestra una sola vez al pie (antes se repetía en Fuentes, Campañas y Dispositivo).
- **⚙ Ajustes y datos** reemplaza a la pestaña Configuración y al desplegable «⚙️ Alertas»: el mismo desplegable (umbral, sesiones mínimas, impacto, ticket) más un botón al estado de los datos. El chip 🩺 Datos abre el mismo panel, con «← Volver» a donde estaba el usuario.

**Compatibilidad**
- Los ids internos (`resumen, fuentes, campanas, calidad, funnel, dispositivo, acciones, config` y sus `#panel-<id>`) se conservan; `S.vista` sigue usando esos ids, así que las pruebas y los enlaces de `index.html` (`#vista=fuentes|funnel|campanas`) siguen válidos. Ahora la herramienta sí lee `#vista=` al abrir y al cambiar el hash, y también acepta `#vista=inicio|paso1|paso2|paso3|ajustes`; al cambiar de vista actualiza el hash.
- Sin cambios en `docs/P1.1/verificar_p1_1.js`: no hizo falta ajustar ningún selector (105 de 105 pruebas en verde; P1.2 54 de 54; sistema de diseño 22 de 22).

**Qué no se movió y por qué:** «¿Dónde está la brecha?» (matriz por dispositivo, fuente y campaña) se queda en Embudo porque también cubre fuentes y campañas. El seguimiento antes/después de las fichas de Calidad se queda en cada ficha (Paso 1 · Calidad); el Paso 3 enlaza a él pero no lo duplica.

## Tráfico y Conversión: pulido visual y de acabado

Solo cambia la forma. No cambia ningún cálculo, id, función ni dato requerido; sigue funcionando con las columnas base y sin dependencias remotas nuevas.

- **Íconos:** los emojis de la interfaz (marca, encabezado, menú ⋯, estado vacío, borrar, avisos, estado de la nube, exportar) pasan a íconos de línea de una sola familia, en un sprite SVG en línea (`ico('nombre')`, menos de 3 KB). Los mensajes de aviso usan marcadores `{ok}`, `{x}`, `{alert}`… que se dibujan como ícono. Las casillas del checklist de Calidad son un cuadro CSS.
- **Acabado:** dos radios (8 px tarjetas, 6 px controles) y la píldora; sin sombras (salvo menús desplegables); sin degradados; el azul es el único acento y sky, índigo y violeta pasan a neutros. Verde, rojo y ámbar quedan solo para estados.
- **Menos cajas dentro de cajas:** los paneles de alertas y oportunidades ya no llevan caja propia (cada alerta conserva la suya); «Qué hacer esta semana» usa tres columnas con una línea lateral en vez de tres cajas; «Valor del tráfico» pierde su tarjeta interior y su título repetido. Cajas anidadas medidas en la demo: 33 → 1 (la restante es del panel de Ajustes y datos, módulo compartido).
- **Tipografía:** `tabular-nums` en todo `main` y el encabezado; panel 16 px, cuerpo 13 px, etiquetas y chips 12 px, KPI 24 px; negritas 800 → 700 y 700 → 600.
- **Alertas:** el titular dice el hecho («El CR cae 17.7 % contra lo normal», «PDP → Carrito cae 11.6 %») y el encabezado trae los pedidos y el dinero; se quitan de la lista las líneas «Impacto» e «Ingresos en riesgo», que repetían el encabezado. El texto completo sigue en el detalle de la acción registrada.
- **Micro-copy:** recortados siete textos largos (Campañas por acción, reparto del funnel, nota del Plan de Acción, brecha, cruce, Valor del tráfico, subtítulo de Ingresos en riesgo). Los textos que validan las pruebas no se tocaron.
- **Estado de la nube:** la píldora «Modo local» ya no flota sobre el contenido: es una barra de estado al pie, solo con CSS de esta página.

**No se tocó:** `integridad.js` ni `accesibilidad.js` (compartidos con otras herramientas). Por eso el chip «Datos» conserva su 🩺, el panel de Ajustes y datos conserva su tamaño de 11 px, y el botón «?» sigue donde está.

**Pruebas:** P1.1 105 de 105, P1.2 54 de 54, sistema de diseño 22 de 22 (sin cambios en verificadores); navegador a 1280 y 390 px sin errores de consola ni desborde horizontal.

## Tráfico y Conversión: resumen ejecutivo, pacing, persistencia y efecto mezcla

Cuatro funciones de análisis y comunicación. Todas operan con las columnas base (Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos); las columnas opcionales (ingresos, carrito, pago) solo agregan datos al texto cuando existen. Sin librerías ni servicios remotos; no cambian las 4 vistas, los ids internos, el acabado visual ni los cálculos de las alertas.

- **Copiar resumen ejecutivo** (Inicio · Overview). Copia al portapapeles texto limpio de la ventana activa con la estructura Contexto → Problema → Evidencia → Acción: sesiones, pedidos, CR y ticket con su variación contra lo normal; estado de tráfico y de conversión; cierre de mes proyectado; pedidos perdidos e ingresos en riesgo; efecto mezcla si aplica; Top 3 alertas con causa raíz, impacto y persistencia; qué revisar primero y acciones abiertas (con las vencidas marcadas). Si el navegador no permite el portapapeles, usa una copia alternativa y avisa si tampoco funciona.
- **Cierre de mes proyectado** (Inicio). Acumulado a la fecha de corte más el promedio de cada día de la semana en los últimos 28 días con datos (sin días de evento) para los días que faltan. Muestra sesiones, pedidos y CR al cierre, y compara el promedio por día contra el mes anterior si está cargado completo (al menos 90 % de sus días); si no, lo dice. Solo aparece cuando el corte está dentro del mes y antes de su último día; con menos de 14 días con datos en los últimos 28 muestra un aviso en vez de una cifra. Es una estimación a ritmo constante, no un pronóstico.
- **Persistencia de las alertas** (bache puntual o racha). Cada día de la ventana se compara contra el promedio del mismo día de la semana del benchmark, en la métrica que explica la alerta: sesiones (crisis de tráfico), CR (fuga de conversión), ambas (doble impacto) o la tasa del paso (alertas del funnel). Un día cuenta cuando está por debajo de lo normal en al menos el umbral configurado. **Racha** = 3 o más días seguidos (indica si sigue en el corte); **bache puntual** = 1 o 2 días. Se muestra como una etiqueta en la alerta y queda en el detalle de la acción registrada. Con ventanas de menos de 3 días no se calcula. Es una lectura diaria, sin prueba de significancia: el día suelto de un segmento chico puede ser ruido.
- **Efecto mezcla** (Inicio y Paso 1 · Fuentes). Descompone el cambio del CR total en mezcla (cambio de peso de cada tipo de tráfico, o de Web contra App en Consolidado) y tasa (cambio del CR dentro de cada grupo). Avisa solo si el CR total cae de forma significativa, la mezcla explica al menos la mitad de la caída, equivale a por lo menos la mitad del umbral y un grupo de menor conversión ganó 2 puntos o más de peso. El texto da los pedidos que cuesta la mezcla y aclara que no es una falla de conversión.

**Pruebas:** P1.1 105 de 105, P1.2 54 de 54, sistema de diseño 22 de 22 (sin cambios en verificadores). Escenarios sintéticos verificados en navegador: mezcla (CR total −22.5 %, 100 % por mezcla, 438 pedidos), mismo CR sin mezcla (sin nota), bache de 2 días y mes con pocos datos. Vistas revisadas a 1280 y 390 px sin errores ni desborde. La skill `data-storytelling` quedó en `.claude/skills/` como guía de redacción del resumen.

## Revisión Diaria: pacing de la meta en cinco métricas y metodología propia (etapa 1: lógica)

Fecha: 2026-12-06 · Rama `claude/revision-diaria-pacing-metodologia`. Cambio de código solo en `herramientas/Tablero_de_Control_-_Revision_Diaria.html` (herramienta protegida, autorizado por el propietario). Metodología nueva: `docs/metodologia_revision_diaria.md` y skill `.claude/skills/revision-diaria-pacing/SKILL.md`.

- **Tabla «Pacing de la meta»** (reemplaza las 4 tarjetas KPI; conserva el id `kpi-cards-container`): venta, pedidos, tráfico, CR y ticket (AOV), cada una con real al corte, plan al corte, avance con el semáforo existente, cierre proyectado, meta del mes y falta por día. Antes el CR y el ticket competían por la cuarta tarjeta y solo la venta tenía cierre proyectado.
- **Cierre proyectado en pedidos y tráfico** con el mismo método del pronóstico de venta (la venta coincide con el pronóstico base existente, comprobado). CR y AOV salen del cociente de totales proyectados, nunca de promedios.
- **Consolidado:** el CR se muestra por canal, cada uno con su denominador; el tráfico agregado se rotula «Interacciones (referencia)».
- **Puente «Por qué falta venta»:** reparte la brecha de venta en tráfico, conversión y ticket con el método logarítmico; los efectos suman exactamente la brecha (comprobado con tolerancia 1e-6, en un canal y en consolidado). La parte sin captura y la parte sin base se muestran aparte. Incluye la causa (crisis de tráfico, fuga de conversión, doble impacto o pérdida de ticket) con materialidad del 1 %.
- **«Copiar resumen»** incluye las cinco métricas, el CR por canal y el puente.
- **Sin cambios:** motor de venta, semáforo (99.95 %), ids, pestañas, CSV, claves locales, Supabase, estructura de `pacingCanal` y `resumenHoy`.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22; revisión en navegador a 1280 y 390 px sin errores ni desborde; casos sin captura y sin plan sin `NaN`.
- **Pendiente (etapa 2):** acabado visual con el sistema de diseño (sombras, esquinas, emojis, color) y skill `impeccable`. Calibración de materialidad y mínimo de días en la metodología §10.

## Revisión Diaria: acabado visual con el sistema de diseño (etapa 2)

Fecha: 2026-12-06 · Rama `claude/revision-diaria-visual` (sobre la etapa 1, PR #144). Cambio de código solo en `herramientas/Tablero_de_Control_-_Revision_Diaria.html` (herramienta protegida, autorizado por el propietario). Skill `impeccable` (pasada «polish»).

- **Sin sombras en tarjetas y controles; una sola capa flotante** (modales, menú de datos y aviso) con la sombra del sistema de diseño.
- **Dos radios:** tarjetas y modales a 8 px; botones, campos y chips a 6 px; las píldoras se conservan.
- **Sin desenfoque decorativo** en el encabezado, la tabla ni los fondos de los modales.
- **Un solo acento:** el degradado índigo de «Qué decidir hoy» pasó a tarjeta lisa; índigo y morado se normalizan al acento azul del sistema.
- **Sin emojis como icono:** encabezado, menú de datos, pestaña Configuración, filtros móviles, opciones de filtro, etiquetas de racha, de captura parcial y de «Sin captura» usan iconos dibujados (lucide) o texto. Los avisos (toast) muestran un icono dibujado de éxito, alerta o error en lugar del emoji inicial, sin cambiar el texto de cada llamada. El estado de sincronización en la nube ya no lleva emoji. El texto de «Copiar resumen» ya no lleva emojis (se usa «[En ritmo]» o «[Bajo ritmo]»).
- **Sin cambios:** lógica, ids, textos que usan los verificadores, semáforo (▲ ▼) y `integridad.js`/`accesibilidad.js`.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22; revisión en navegador a 1280 y 390 px sin errores ni desborde.
- **Pendiente:** el chip «Datos: N avisos» sigue mostrando un emoji de estetoscopio porque lo genera `integridad.js`, que no se toca sin autorización. Etiquetas en mayúsculas con espaciado amplio y un diseño de tarjetas anidadas en la bitácora quedan para una segunda pasada si se aprueba.

## Revisión Diaria: recorrido en 4 pasos, etapa 1 de 4 (acabado)

Fecha: 2026-12-06 · Rama `claude/rd-etapa1-acabado`. Metodología: `.claude/skills/board-review-methodology/SKILL.md`. Cambio de código en `herramientas/Tablero_de_Control_-_Revision_Diaria.html` y, autorizado por el propietario, `herramientas/integridad.js` (chip de datos). Los verificadores P1.1 y P1.2 agregan `integridad.js` a su lista de archivos autorizados.

- **Sin etiquetas en mayúsculas con espaciado amplio** (se neutralizan `uppercase` y `tracking-*` en la herramienta) y `tabular-nums` en toda tabla.
- **Iconos dibujados en lugar de glifos:** orden de columnas (arriba, abajo, ambos), completo y parcial en la captura, leyenda y chips. Las opciones de filtro quedan en texto.
- **Chip de datos sin emoji** (`integridad.js`): «Datos al día» o «Datos: N avisos». Lo comparten Comercial, Tráfico y Revisión Diaria.
- **Menos cajas anidadas y menos texto:** «Qué decidir hoy» ya no va dentro de otra caja y la explicación de las excepciones pasó de cuatro frases a dos.
- **Sin cambios:** lógica, ids, semáforo (▲ ▼), suite QA y respaldos v8.1.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22.

## Revisión Diaria: recorrido en 4 pasos, etapa 2 de 4 (utilidades y captura)

Fecha: 2026-12-06 · Rama `claude/rd-etapa2-utilidades-captura` (sobre la etapa 1). Cambio de código solo en `herramientas/Tablero_de_Control_-_Revision_Diaria.html`.

- **Utilidades en el encabezado:** el menú «Datos / CSV» pasa a «Utilidades» y suma «Configuración e integridad» (además de PDF, Subir Excel o CSV, Machote, Excel, respaldo JSON y Pruebas QA de 28 casos). La pestaña Configuración sale de la barra (el elemento y `view-config` se conservan, y el chip de datos sigue abriéndola).
- **Captura rápida que prioriza lo manual:** los canales se ordenan Llamadas, WhatsApp, Ecommerce, App (los dos últimos marcados «Solo lectura», con sus campos ya bloqueados desde Comercial y Tráfico). Al abrir sin fecha ni canal manual elegido, empieza en el primer canal manual con días pendientes al corte.
- **Metas del día plegadas:** si la meta ya está cargada se muestra «ya cargadas» y el bloque queda cerrado; si falta, se abre solo y también se abre si el navegador marca un campo requerido.
- **Sin cambios:** ids, funciones, textos de los verificadores, suite QA y respaldos v8.1.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22; comprobado en navegador el orden de canales, el plegado de metas y el acceso a Configuración.


## Revisión Diaria: recorrido en 4 pasos, etapa 3 de 4 (navegación)

Fecha: 2026-12-06 · Rama `claude/rd-etapa3-pasos` (sobre la etapa 2). Cambio de código solo en `herramientas/Tablero_de_Control_-_Revision_Diaria.html`.

- **Cuatro pasos:** «1 · Hoy» (captura, qué decidir, KPIs, pacing y matriz de canales), «2 · Detalle» (gráfica y bitácora diaria), «3 · Patrones» y «4 · Cierre» (acciones).
- **Patrones fusiona «Por tipo de día» y «Semanas»** con un conmutador «Perfil de día | Semanas».
- **Alias heredados:** `cambiarVista` acepta `mtd`, `tipodia`, `semanal`, `acciones`, `config` y los nombres nuevos; los enlaces `#vista=…` siguen funcionando. `estadoApp.vista` conserva los valores heredados y `estadoApp.paso` guarda el paso.
- **Desde las excepciones:** botón «Ver detalle diario →».
- **Sin cambios:** cálculos, ids de secciones, suite QA y respaldos v8.1.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22; navegación comprobada a 1280 y 390 px.

## Revisión Diaria: recorrido en 4 pasos, etapa 4 de 4 (cierre)

Fecha: 2026-12-06 · Rama `claude/rd-etapa4-cierre` (sobre la etapa 3). Cambio de código solo en `herramientas/Tablero_de_Control_-_Revision_Diaria.html`.

- **Cierre: acciones primero y resumen después.** El paso «4 · Cierre» muestra la bitácora de acciones y debajo la tarjeta «Resumen ejecutivo del corte» con el texto listo y el botón «Copiar resumen».
- **Un solo constructor del texto:** `construirTextoResumenEjecutivo()` (devuelve `null` sin datos reales al corte); `copiarResumenEjecutivo()` lo reutiliza, así el texto copiado desde «Hoy» y desde «Cierre» es idéntico.
- **Sin cambios:** cálculos, suite QA y respaldos v8.1.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22; comprobado en navegador a 1280 y 390 px.

### Ajuste del encabezado en escritorio (etapa 4)

- Los selectores de ventana y canal salían a todo el ancho en escritorio porque `filtros-movil.js` les fija `width:100%` en línea. Se corrige en la página (`#hdr-filtros select{width:auto}` desde 640 px) sin tocar el script compartido.
- Encabezado: marca y acciones en la primera línea; corte, ventana y canal en una segunda línea.
- En móvil, el menú Utilidades se ancla al ancho del encabezado en vez de salirse por la izquierda.

## Revisión Diaria: paso «Hoy» fusionado (veredicto, drivers por canal)

Fecha: 2026-12-06 · Rama `claude/rd-hoy-fusion`. Cambio de código solo en `herramientas/Tablero_de_Control_-_Revision_Diaria.html`; sin cambios de cálculo.

- **«¿Cumplo la meta del mes?»:** franja con cierre proyectado, avance al corte, falta por día y últimos 7 días, más una línea de lectura (qué palanca explica la brecha). Sustituye al diagnóstico largo y a las tarjetas KPI en «Hoy» (el diagnóstico sigue calculándose y su texto vive en el paso «Cierre»).
- **Pacing de la meta con dos vistas en consolidado:** «Resultado» (venta, pedidos y ticket) y «Drivers por canal» (sesiones de Ecommerce y App, llamadas y mensajes, cada uno con su unidad y sin sumarse; CR y ticket por canal). Los encabezados distinguen «Plan al corte» (mide el avance) y «Meta del mes» (mide el cierre). En un canal solo se mantiene la tabla única.
- **Puente de brecha** junto a la tabla en escritorio.
- **Cierre, recuperación requerida y simulador What-If** quedan en un plegable («Cómo se compone el cierre…»); la nota de «Cómo se calcula» explica por qué la barra del mes no coincide con el avance.
- **Tarjetas por canal:** muestran la cadena tráfico × CR × ticket = venta (avance contra el plan al corte) y el botón «Capturar» cuando falta la venta del día de corte.
- **«Qué decidir hoy»** solo aparece si hay excepciones «Alta» o «Media» o acciones vencidas.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22; comprobado en navegador a 1280 y 390 px.

### Ajuste de «Hoy»: plan de lo capturado en un canal y distribución del ancho

- **Un solo canal con días sin captura:** el avance, el cierre y la brecha se miden contra el plan de los días capturados (igual que el consolidado parcial y que la tarjeta del canal). Antes se comparaba contra el plan de todo el mes corrido y daba, por ejemplo, 75.8 % en lugar de 102.8 %. El texto copiado del resumen usa la misma base. Se añade un aviso con los días por capturar.
- **Distribución:** con la vista «Drivers por canal» la tabla ocupa todo el ancho y el puente baja a su propia fila; en «Resultado» ambas tarjetas comparten la fila con la misma altura. Ya no queda columna vacía a la derecha.
- **Pruebas:** P1.1 105/105, P1.2 54/54, Sistema de Diseño 22/22.

## Hoy: «Señales por canal» y «Cifras del mes» (sin pestañas Resultado/Drivers)

- Se eliminan las pestañas Resultado/Drivers, la tabla de pacing y las tarjetas por canal. Hoy queda: veredicto «¿Cumplo la meta del mes?», matriz «Señales por canal» (venta, tráfico, conversión y ticket en su unidad, con «Qué revisar» ordenado por venta en riesgo y botón Capturar), puente full width y «Cifras del mes».
- «Cifras del mes» usa el selector de periodo existente. Desplegable 1: acumulado, **Plan del periodo**, delta y delta % por driver y canal. Desplegable 2: cierre proyectado y meta del mes de tráfico, pedidos y venta; sin filas de cierre de CR y ticket (son iguales al real por álgebra).
- El panel de ventana separado deja de mostrarse (lo cubre «Cifras del mes»). Sin insumos nuevos ni cambios de esquema; los cálculos reutilizan `calcularPacingMetas` y `repartirBrechaVenta`.

## Patrones: «Tendencia vs año anterior»

- Tercera opción del conmutador de Patrones (Perfil de día · Semanas · Tendencia vs año anterior). Una columna por canal, ordenadas de la venta más débil a la más fuerte; cada una con cuatro paneles (tráfico en su unidad, conversión, ticket y venta) acumulados día por día contra el mismo mes del año anterior.
- Comparación alineada por día de la semana y solo con días que tienen venta capturada en ambos años. Conversión y ticket salen de totales acumulados. Menos de 7 días comparables se marca «indicativo»; sin mes del año anterior muestra «Sin historial». Incluye «Lectura» generada y tabla alternativa.
- Sin insumos nuevos ni cambios de esquema: usa el histórico multi-mes que el tablero ya guarda.

## Pedidos de pacientes nuevos (opcional), tablas compactas en móvil y escala de Tendencia

- Esquema **v8.2**: campo opcional `pedidosNuevos` por día y canal (los pedidos de ese día que fueron de pacientes nuevos). Los archivos v7, v8 y v8.1 siguen siendo válidos y las llaves de almacenamiento no cambian.
- Captura rápida: campo «De ellos, pacientes nuevos» (vacío = no se captura; no puede superar los pedidos reales). Importar CSV/XLSX acepta la columna `Pedidos_Nuevos` (si el archivo no la trae se conserva lo capturado); el machote CSV y la exportación XLSX la incluyen.
- «Cifras del mes»: fila «De ellos, pacientes nuevos» con el acumulado y su % de los pedidos (solo de los días que tienen el dato). No es un driver del puente ni tiene plan, porque las sesiones no se separan en nuevas y recurrentes.
- Móvil: las tablas de «Cifras del mes» se quedan como tabla compacta (la pantalla pasa de ~8,500 a ~4,600 px de alto) y se oculta la columna Delta %.
- Tendencia vs año anterior: en conversión y ticket la escala cubre al menos ±10 % del valor, para no exagerar diferencias pequeñas.

## Pruebas: C85 estable y cobertura de lo nuevo

- El tablero ya no se queda a medias si no cargan las librerías externas: la suite QA del arranque está protegida y hay sustitutos vacíos de iconos y gráficas (con conexión normal no cambia nada).
- Verificador P1.1 (autorizado): C85 usa «hace unos segundos» en lugar de «hace 2 horas» (fallaba de 00:00 a 02:00) y se agregan C106 a C108 (Hoy sin pestañas, Tendencia vs año anterior, pacientes nuevos). Total: 108 de 108.

## Pedidos y clientes nuevos y recurrentes desde Comercial (se quita el campo manual)

- Nueva función de lectura en la nube `revision_nuevos_recurrentes(p_ini, p_fin)`: sobre las líneas de pedido que ya carga Comercial (`pedido_id`, `cliente_id`) devuelve, por canal y en total, pedidos nuevos y recurrentes y clientes únicos nuevos y recurrentes del periodo. Mismo control de acceso que las demás (`tablero_es_dispositivo_autorizado()`); no se tocó la función existente `comercial_nuevos_recurrentes`.
- Definición: cliente nuevo = su primera compra registrada cae en el periodo; el historial de Comercial empieza en enero de 2025, así que puede sobrestimar nuevos. Pedido nuevo = el de su primer día de compra; los demás son recurrentes. Los clientes se cuentan sin repetir dentro del periodo y no se suman entre canales (el total usa clientes distintos).
- «Cifras del mes» (desplegable 1) muestra cuatro filas con su % por canal y consolidado, con el periodo elegido. Sin conexión a la nube o sin `cliente_id` no aparecen.
- Se quita el campo manual «pacientes nuevos»: captura rápida, columna `Pedidos_Nuevos` del machote, importación y exportación. El esquema vuelve a v8.1 (los respaldos v8.2 ya exportados se siguen aceptando).

## Venta de clientes nuevos y recurrentes contra el año anterior (reemplaza las filas de pedidos y clientes)

- Para qué sirve: ver si la venta sube o cae por clientes nuevos o por recurrentes. Los pedidos siguen mostrándose solo como driver del método (Venta = Tráfico × CR × Ticket); se quitan las filas de pedidos y clientes nuevos y recurrentes de la versión anterior.
- La función de lectura `revision_nuevos_recurrentes(p_ini, p_fin, p_dias = 180)` ahora devuelve por canal y total: venta de clientes nuevos, venta de recurrentes, clientes de cada tipo y si hay historial suficiente. Se recreó (era de este mismo cambio; no se tocó `comercial_nuevos_recurrentes`).
- Definición: cliente nuevo = sin compras en los 180 días anteriores al inicio del periodo (incluye clientes que regresan); recurrente = compró en esos 180 días. La misma regla en los dos periodos evita el sesgo de que el historial empiece en enero de 2025. La venta de nuevos más la de recurrentes suma exacta la venta total.
- «Cifras del mes» agrega el desplegable «¿La venta cambia por clientes nuevos o recurrentes?»: venta, clientes y venta por cliente de cada tipo contra las mismas fechas del año anterior, delta y % del cambio total, con una lectura de una línea. Sin nube o sin historial suficiente no muestra cifras.

### Tendencia vs año anterior toma el año anterior de la nube

- Cuando el histórico del tablero no tiene el mes del año anterior, «Tendencia vs año anterior» lo arma con Comercial (venta y pedidos por día y canal) y Tráfico (sesiones de Web y App) ya cargados desde la nube. Ya no hace falta importar ese mes.
- WhatsApp y Llamadas no tienen sesiones en Tráfico: para esos canales se compara venta, pedidos y ticket, y la columna lo indica en lugar de inventar tráfico o conversión.
- Si hay un mes importado manualmente, tiene prioridad. Sin nube y sin historial, sigue el estado «Sin historial del año anterior».
- Sin cambios de base de datos ni insumos nuevos.

### Clientes nuevos y recurrentes visibles, y pedidos abiertos de inicio

- «¿La venta cambia por clientes nuevos o recurrentes?» deja de ser un desplegable cerrado: aparece siempre dentro de «Cifras del mes». Con la nube activa y mientras calcula muestra «Calculando…»; sin nube no aparece.
- «Acumulado, delta y plan por driver» (donde están los Pedidos) se abre de inicio. El cierre proyectado sigue en desplegable.
- C108 ahora comprueba que el bloque se vea sin abrir nada y que los pedidos queden abiertos de inicio.

### Clientes dentro del puente: «Y los clientes: ¿de dónde viene la venta?»

- Se retira el desplegable de clientes nuevos y recurrentes de «Cifras del mes» y el bloque aparte. Ahora todo vive en la tarjeta del puente («Por qué falta venta» / «Qué explica el excedente»), sin desplegables y a continuación de los drivers.
- Paso 1: tres barras de driver contra el plan (sin cambios). Paso 2: dos barras, clientes nuevos y recurrentes, con venta de este periodo contra el año anterior, número de clientes y el cambio total. Cierra con una frase en negritas con hipótesis y qué revisar primero.
- La frase cruza el driver más débil con el tipo de cliente que cae: tráfico con nuevos = falta adquisición; tráfico con recurrentes = se enfría la base; conversión con nuevos = llegan pero no compran; conversión con recurrentes = los que conocen la marca compran menos; ticket = compran menos por pedido; arriba del plan con nuevos al alza y recurrentes a la baja = crecimiento frágil. Las reglas quedan documentadas en «Cómo se calcula».
- Un cambio de clientes cuenta solo si es de al menos 1 % de la venta del año anterior; si no, dice «sin señal clara» y aclara que el hueco es contra el plan, no contra el año pasado.
- Funciona en consolidado y por canal, solo en mes a la fecha (puente y clientes deben cubrir el mismo periodo). Sin nube no aparece; sin historial dice «Sin base suficiente». Sin insumos nuevos.

### Tarjeta de Pedidos en Hoy; detalle por driver cerrado

- Nueva tarjeta «Pedidos» (consolidado o canal elegido): acumulado, plan del periodo y delta contra plan, visible sin abrir nada, entre el puente y «Cifras del mes».
- «Cifras del mes» queda como estaba; solo el desplegable «Acumulado, delta y plan por driver» empieza cerrado.
- C108 comprueba la tarjeta visible y el detalle cerrado.

### Tres ajustes finos de la Revisión Diaria

- **Captura Rápida:** el modal abre por defecto en **Llamadas** (antes elegía el canal pendiente o, con un canal activo, ese canal). Solo se respeta otro canal cuando se abre desde un día de un canal concreto (clic en una fila del detalle).
- **3 · Patrones:** una sola barra de sub-vistas (Perfil de día | Semanas | Tendencia vs año anterior) arriba del paso; se quita la copia que repetía cada sección. La barra solo se ve en Patrones y marca la sub-vista activa.
- **Configuración:** botón discreto «Configuración» en el encabezado, junto a Acciones. La barra de pasos queda solo con 1 · Hoy → 2 · Detalle → 3 · Patrones → 4 · Cierre. Sigue la entrada «Configuración e integridad» en Utilidades y el chip de datos.
- Sin cambios en cálculos, en la Suite QA de la página (28 de 28 casos, igual que antes) ni en el esquema JSON v8.1.

### Tráfico y Conversión · 1 · Adquisición sin tablas duplicadas

- **Campañas:** se quitan «Detalle por campaña», «Alertas por campaña», las cuatro tarjetas (campañas activas, mejor tipo, mejor campaña, campaña a revisar) y las dos tablas «Por tipo» y «Por intención». En su lugar: una línea de resumen (campañas, % de sesiones y % de pedidos), «Qué hacer esta semana», una sola tabla «Campañas por acción» y una tabla «Campañas agrupadas por» con selector Tipo | Intención.
- **Campañas por acción:** cada fila suma CR contra su normal, tendencia y eficiencia, una marca con el nivel de la alerta si la tiene y, al hacer clic, su alerta (causa raíz, dinero en riesgo, qué revisar, «+ Acción» con causa e impacto pre-llenados), la lectura del perfil, el funnel por paso y los dos números de pedidos. «Expandir todo» y «Contraer todo» disponibles. Las campañas con poco volumen se listan en un plegable en lugar de perderse.
- **Fuentes de tráfico:** las alertas y oportunidades pasan al detalle de la fila de su fuente. Una alerta sin fila en la tabla se muestra aparte, nunca se pierde.
- **Eficiencia:** el texto de ayuda deja de decir «de las campañas» (aparecía también en Fuentes y Dispositivo); ahora dice «del grupo que se compara». Sin cambio de cálculo.
- **Móvil:** el título y la nota de cada tabla ya no se aprietan a un renglón de ~100 px (ancho mínimo de 14 rem).
- Sin cambios en cálculos, reglas de alerta, perfiles, columnas del CSV ni exportaciones.
### Clientes contra el mes pasado y el año pasado; barra de Pedidos con meta

- **Clientes:** el bloque «Y los clientes» suma una tabla con clientes nuevos, recurrentes y en total: este periodo, mes pasado y año pasado, cada uno con su cambio en %. El mes pasado usa las mismas fechas un mes atrás (con el día ajustado si el mes tiene menos días) y la misma regla de 180 días. Si no hay datos del mes pasado, esa columna muestra «—» y un aviso, sin afectar lo demás. En celular cada cifra lleva su etiqueta.
- **Frase de lectura:** cuando los clientes nuevos bajan y los recurrentes suben con la venta arriba del plan, dice «el crecimiento es de recurrentes mientras los nuevos bajan: vigila la adquisición» en lugar de porcentajes negativos.
- **Tarjeta de Pedidos:** la barra ahora se llena (pedidos acumulados ÷ meta) y muestra con una marca dónde deberías ir hoy (plan al corte). Se nombra la meta: «Meta del mes» en mes a la fecha, «Plan del periodo» en otra ventana. Incluye el avance en % de la meta, el delta contra el plan al corte y el cierre proyectado. Mismos números de pacing de siempre; sin cambio de cálculo.

### Patrones → Semanas: la semana va de lunes a domingo

- La comparativa semanal ya no se limita a lunes a viernes: incluye sábado y domingo, y cada semana cierra el domingo. La primera y la última semana del mes pueden ser parciales. Ejemplo, diciembre de 2026: semana 1 del 12-01 (martes) al 12-06 (domingo), semana 2 del 12-07 al 12-13, … semana 5 del 12-28 al 12-31.
- Rótulos actualizados («lunes a domingo») y la fila indica «X de Y días capturados». La variación contra la semana anterior sigue comparando el promedio por día capturado.
- Sin cambios en el cálculo de las demás vistas ni en el esquema de respaldos.

### Hoy → «¿Cumplo la meta del mes?»: venta real observada y pacing visibles

- Quinta tarjeta «Venta real observada» (acumulado, % del presupuesto del mes y días con datos) junto a Cierre proyectado, Avance al corte, Falta por día y Últimos 7 días.
- Barra «Observado sobre presupuesto del mes: X % ($real de $meta)» con marca del plan acumulado al corte y las referencias 0, «Plan al corte (dónde deberías ir hoy)» y «Meta del mes».
- El desplegable de cómo se compone el cierre ya no repite esa tarjeta ni la barra; conserva días sin captura estimados, proyección de días futuros, pronóstico base, recuperación requerida y simulador What-If.
- Sin cambios de cálculo: se reutilizan las mismas cifras de pacing.

### Hoy → el veredicto sigue al periodo elegido (nueva opción «Personalizado»)

- El selector de periodo suma «Personalizado» con fechas desde/hasta y el atajo «Semana actual (lun–dom)».
- Con un periodo distinto de mes a la fecha, el bloque pasa a «¿Cumplo la meta del periodo?»: avance contra el plan del periodo, venta real del periodo (con su % del presupuesto del mes y días con datos), plan del periodo y comparación contra el periodo anterior de igual largo; la barra es «Observado sobre plan del periodo».
- Cierre proyectado y falta por día se muestran en una línea de «Contexto del mes», porque dependen de la meta mensual. Si hay días sin captura, el avance se calcula solo sobre los capturados y se avisa.
- Mes a la fecha queda igual. «Cifras del mes» y las excepciones también respetan el rango elegido. Sin cambios de cálculo de pacing.

### Hoy → «Plan del periodo» con el plan completo de las fechas, y corte oculto en «Personalizado»

- Corrección: la tarjeta «Plan del periodo» sumaba solo el plan de los días capturados, por lo que con canales pendientes quedaba por debajo del plan real de las fechas. Ahora muestra el plan completo del periodo (todos los días y canales) y, si faltan capturas, indica «de lo capturado: $X».
- Con días sin captura, el avance y la barra se rotulan «contra el plan de lo capturado» (comparan venta real contra el plan de los mismos días capturados, sin asumir cero en los pendientes) y la barra indica además el plan completo del periodo.
- En «Personalizado» se oculta el selector de corte (el periodo lo definen «Desde» y «Hasta»); el contexto del mes sigue usando el corte vigente. Sin cambios de cálculo de pacing.

### Hoy → veredicto por periodo: correcciones de la auditoría de pacing

- «Contra el periodo anterior» pasa a «Cumplimiento vs periodo anterior»: compara el cumplimiento (real ÷ plan de lo capturado) de ambos periodos en puntos porcentuales. Antes, con capturas faltantes, promediaba venta por día-canal entre canales de distinto tamaño.
- El «% del presupuesto del mes» solo se muestra cuando el rango cae completo dentro del mes activo (antes dividía rangos de otros meses entre el presupuesto del mes activo).
- Si «Hasta» es posterior al corte, el periodo se acota al corte y se indica «N por llegar»; los días futuros ya no suman plan ni se avisan como falta de captura.
- Con un solo día se avisa que la comparación es día contra día, sin ajuste por día de la semana. Sin cambios en los cálculos de pacing del mes.

### Hoy → proyección más realista: rango y ritmo mezclado con el plan

- El ritmo observado (real ÷ plan de lo capturado) ya no se aplica íntegro al resto del mes cuando hay pocos días: se mezcla con el plan (100 %) con peso = días capturados ÷ 10 (tope 1). Con 10 o más días capturados el cálculo es idéntico al anterior. Aplica a venta, pedidos y tráfico, y el pronóstico base del desplegable coincide con el cierre del veredicto.
- «Cierre proyectado» muestra un rango: piso/techo entre «el resto del mes exactamente al plan» y «al ritmo observado sin mezclar», con el peso del ritmo cuando es menor a 100 %. El desplegable indica el ritmo observado, el aplicado y el rango.
- La lectura del veredicto avisa cuando un solo canal explica más de la mitad del excedente o de la falta contra el plan.
- Motivo: con noviembre completo, el método anterior subestimó el cierre entre 4 % y 18 % según el día de corte, y con 6 días de diciembre un solo canal (Llamadas, 212 % del plan) llevaba la proyección a 133 % de la meta. Sin cambios en el cálculo de avance al corte ni en el esquema de respaldos.

### Comercial → recorrido en 4 pasos y Resumen para decidir qué se recupera, vigila, impulsa o sostiene

- Las 7 pestañas pasan a 4 pasos: 1 Resumen, 2 Dónde y por qué (Categorías, Estrella vs. ancla, Canales en un conmutador), 3 Oportunidades (Cross-selling, Sin movimiento +90 días) y 4 Acciones. Los ids de vistas y paneles no cambian. Configuración se mueve al encabezado, junto a Acciones.
- Resumen alineado al propósito del tablero (decidir qué categorías y productos se impulsan, se recuperan, se vigilan o se sostienen): «Qué hacer esta semana» con los mismos 4 grupos de Categorías (más promesas y anclas de productos), pesos en juego, etiqueta de confianza según los días del mes y enlace al detalle; «Brecha contra la meta, por categoría» (la suma es la brecha total; sin plan, cambio contra lo normal); «Mezcla y dependencia» (cambio de participación en pp y peso de las 3 mayores); y «Productos que sostienen la meta» con las parejas de cross-selling que suben el ticket.
- Sin insumos adicionales: todo sale de las ventas, el plan y las líneas ya cargadas. Sin cambios en cálculos, alertas, metas, exportaciones ni respaldos.

### Comercial → «Últimos 7/14 días» sin mezclar el mes anterior y gráfica diaria arriba

- «Últimos 7 días» y «Últimos 14 días» solo se activan cuando el mes ya lleva esos días capturados al corte. Antes, el 6 de diciembre incluía el 30 de noviembre ($12.24 M en lugar de $9.90 M). Mientras no alcance, las opciones aparecen deshabilitadas («desde el día 7») y el tablero usa «Mes a la fecha». El benchmark de 28 días previos no cambia.
- La gráfica «Venta diaria del mes» sube a continuación de las tarjetas, antes de «Qué hacer esta semana», porque responde al pulso del mes.
- Sin cambios en cálculos de metas, alertas, exportaciones ni respaldos.

### Comercial → pronóstico de cierre homologado con la Revisión Diaria

- Auditoría de Comercial, grupo 1. El pronóstico de cierre usaba el ritmo observado sin mezclar con el plan, mientras la Revisión Diaria ya lo mezcla mientras el mes lleve menos de 10 días con datos. Con el corte al 6 de diciembre: antes 130 % ($51.85 M), ahora 120.7 % ($47.93 M), con un rango de $42.04 M (resto del mes al plan) a $51.86 M (ritmo observado sin mezclar). El pronóstico por categoría y las alertas de meta heredan el cambio.
- El bloque de metas muestra el rango y explica el ritmo aplicado (ritmo observado, peso de la mezcla y días con datos).
- Día de corte incompleto: si es el último día con datos y vendió menos de la mitad de lo habitual de ese día de la semana (promedio de las 4 semanas previas), se avisa, la venta lo incluye y el pronóstico no lo cuenta como día completo para medir el ritmo (y suma lo que aún falta del día). Un domingo normal de poca venta no se marca: el 6 de diciembre ($304 mil, 68 pedidos) es un domingo normal, no un día incompleto.
- Se corrige el texto de la alerta de meta que mandaba a una pestaña que ya no existe y se retira el aviso de integridad contra la Revisión Diaria, que ya no aplicaba.
- Sin cambios en el plan, las exportaciones ni los respaldos.

### Comercial → clasificación más sólida (día de la semana, piso de volumen y conteo de grupos)

- Auditoría de Comercial, grupo 2. El «ritmo normal» (benchmark de 28 días previos) se escalaba con una regla de tres por número de días, sin considerar el día de la semana. Ahora la venta esperada de la ventana suma, para cada uno de sus días, lo que ese día de la semana vendió en promedio en el benchmark; el factor resultante se aplica a categorías, productos y canales. Ejemplo: una ventana de martes a domingo con domingos de poca venta ya no se compara contra el promedio de una semana completa. La variación normal de cada categoría usa la misma escala.
- Piso de volumen: una categoría que pesa menos de 1 % de la venta de la ventana queda «sin clasificar» (dentro de Sostener, con la etiqueta «Poco volumen») y no genera alertas de meta. El umbral es `CAT_UMBRAL.volMin`. Los demás umbrales (95, 92, 100 y 10 %) siguen siendo una propuesta; la base de reparto de la meta ya se prueba contra los 3 meses anteriores.
- «Qué hacer esta semana»: «Impulsar» y «Vigilar» cuentan solo categorías; las promesas y las anclas de producto van en un renglón aparte con las 3 de mayor venta. «Sostener» avisa cuántas categorías quedaron sin clasificar.
- Sin cambios en el plan, las exportaciones ni los respaldos.

### Comercial → acabado: filtros por grupo, tarjetas en móvil e iconos SVG

- Auditoría de Comercial, grupo 3. En Categorías y Estrella vs. ancla, los 4 recuadros de «Qué hacer esta semana» ahora son botones que filtran la lista de prioridad (se vuelve a todos con «ver todos»). La tabla «Venta y meta por categoría» queda plegada en «Cifras completas por categoría» y recuerda si se abrió.
- A 390 px las tablas de prioridad de Categorías y de Estrella vs. ancla pasan a tarjetas, con cada dato etiquetado y sin desplazamiento horizontal. En pantallas anchas no cambian.
- Las alertas del Resumen muestran las 3 de mayor impacto y un enlace «Ver todas (N) en Alertas y acciones» en lugar de repetir el resto en un desplegable.
- Los emojis y símbolos usados como icono (61) se reemplazan por iconos SVG de una sola familia en el encabezado, los menús, los botones y los avisos; los mensajes de estado quedan solo con texto.
- Sin cambios en cálculos, ids de vistas y paneles, exportaciones ni respaldos. Las pruebas C76, C77 y C82 abren la tabla plegada antes de leerla.

### Comercial → Sin movimiento con el total real

- Segunda pasada de la auditoría de Comercial, hallazgo 1. La pestaña pedía a la nube solo los 60 productos de mayor venta previa con 30 días o más sin vender y luego filtraba por el umbral configurado (90 días), así que mostraba 41 productos cuando la base tenía 2,573 (cerca del 40 % de los 6,468 SKU). Subir el umbral solo achicaba la lista.
- Cambio en Supabase (autorizado por el propietario): la función `comercial_sin_movimiento(p_corte, p_dias)` mantiene nombre, parámetros, permisos y control de dispositivo autorizado, pero `p_dias` ahora es el umbral real, ordena primero los detenidos hace menos de un año y agrega al final de cada fila `total_n`, `n_recientes` y `n_antiguos` (más de 365 días, probable descontinuado). Las seis columnas originales no cambian de nombre ni de orden, así que una versión anterior de la página sigue funcionando.
- El tablero envía el umbral configurado, vuelve a pedir los datos al cambiarlo y muestra «Se muestran 60 de N», cuántos llevan más de un año (con la etiqueta «Probable descontinuado»), el total en el bloque «Bundling» y en la alerta del Resumen. En modo local calcula el total completo en vez de recortar a 60.
- Con tus datos al 06/12: 2,573 productos con 90 días o más sin vender, 1,759 detenidos hace menos de un año y 814 con más de un año.
- Sin cambios en cálculos de venta, metas, exportaciones ni respaldos.

### Comercial → Cross-selling y Acciones

- Segunda pasada de la auditoría de Comercial, hallazgos 2 a 5. Cross-selling: columna «Evidencia» (Sólida = lift de al menos 1.5 y z de Poisson de 3 o más contra lo esperado por casualidad; el resto, «Poco volumen», al final de la lista), bloque «Qué hacer esta semana» (poner en carrito y ficha las parejas sólidas con su efecto estimado en la venta de la ventana, confirmar abasto, cómo medir el resultado), «Registrar acción» con el impacto en pesos prellenado (efecto por pedido × pedidos de la ventana) y aviso «Foto de hace N días» cuando el análisis es más viejo que una semana contra el corte. La tabla pasa a tarjetas en móvil.
- Acciones: contadores (vencidas, vencen en 7 días, abiertas, completadas), las vencidas y por vencer van arriba con su insignia y fecha, y las completadas quedan plegadas.
- Todo se calcula con el análisis de pedidos y las acciones ya existentes; sin insumos adicionales, sin cambios en respaldos ni exportaciones.

### Comercial → Configuración, Sin movimiento y confirmación

- Segunda pasada de la auditoría de Comercial, hallazgos 6 a 9. Alertas: resumen «Criterios vigentes» arriba del menú y aviso en rojo bajo cada campo con valor fuera de rango (por ejemplo Impacto Medio mayor o igual que el Alto), que dice qué valor se conserva; antes el valor se ignoraba sin avisar.
- Sin movimiento: el aviso de historial insuficiente ahora dice lo que el código exige (el umbral más 30 días; antes decía 90). El «combo sugerido» usa la pareja de mayor lift de Cross-selling cuando el producto está en una («Se compran juntos») y si no, el ancla de su categoría, rotulada. La tabla pasa a tarjetas apiladas a 390 px.
- Eliminar una acción abre un cuadro propio con el título de la acción, «Cancelar» y «Eliminar», en lugar del cuadro nativo del navegador.
- Sin insumos adicionales; sin cambios en respaldos ni exportaciones.

### Configuración e integridad y Seguimiento (módulos compartidos)

- Auditoría de `integridad.js` y `seguimiento.js`, hallazgos 1 a 4. Eventos comerciales: el texto ya no dice que se comparten con otros tableros (cada uno guarda su lista; la Revisión Diaria no los usa), cada evento muestra cuántos días excluye del comparativo, quitar un evento pide confirmación con ese aviso, y al agregar se avisa en el formulario si «Hasta» es anterior a «Desde» o si las fechas se traslapan con otro evento.
- Descarga de archivos con clientes: cuadro propio que pide el nombre (sin nombre no se descarga) en lugar de `confirm` y `prompt`; el registro se titula «Registro de descargas» y aclara que el nombre no se verifica.
- Ajustes de Configuración e integridad: un campo vacío o fuera de rango muestra el error y no guarda nada (antes un vacío se guardaba como 0); Comercial declara rangos para atraso máximo (0 a 30 días) y venta sin categoría (0 a 100 %); «Restablecer» pide confirmación. Las demás herramientas conservan su validación actual hasta que declaren rangos.
- `seguimiento.js` se agrega a la lista de archivos autorizados de las verificaciones P1.1 (C30) y P1.2 (P18). Sin cambios en respaldos ni cálculos. Quedan sin hacer los hallazgos 5 a 9 de la auditoría (zona horaria, conteo del chip, íconos y accesibilidad) y compartir una sola lista de eventos entre tableros.

### Configuración e integridad: acabado y accesibilidad

- Auditoría de `integridad.js`, hallazgos 5 a 9. Los caracteres usados como icono (`✓ ! ✕ i`, `⚙`, `↻`, `›` y el visto de la matriz de cobertura) pasan a iconos SVG de un solo trazo, con los mismos colores y etiquetas. El chip «Datos: N avisos» cuenta cada combinación mes-canal con huecos (antes todos los huecos sumaban un solo aviso). «Últimos 8 días» de Cobertura usa la fecha local, igual que las herramientas (antes UTC, que adelantaba un día después de las 18:00 hora de México). Los indicadores usan cifras tabulares, la subpestaña activa se anuncia como actual y cada campo de Ajustes queda asociado a su etiqueta.
- Sin insumos adicionales; sin cambios en cálculos, respaldos ni exportaciones. Queda pendiente la lista única de eventos entre tableros (requiere autorización).

### Eventos comerciales: una sola lista para Comercial, Tráfico y Demanda

- Hasta ahora cada herramienta guardaba su propia lista de eventos: con tus datos, solo Demanda tenía el Buen Fin (13 al 17 de noviembre), así que Comercial y Tráfico no excluían esos días de su comparativo. Ahora los tres leen y escriben la misma lista.
- Cambio en Supabase (autorizado por el propietario): tabla nueva `eventos_comerciales` (id, nombre, desde, hasta, creado_en; hasta no puede ser anterior a desde) con las mismas políticas que las demás tablas de estado (solo dispositivos autorizados leen, insertan, actualizan y borran). Se sembró con el Buen Fin que ya existía en Demanda. No se modificó ninguna tabla ni función existente.
- Al entrar a la nube cada herramienta lee la tabla; si está vacía, sube la lista local que ya tenía. Agregar y quitar un evento escriben primero en la tabla; si falla la conexión, la lista no cambia y se avisa. Sin nube (demostración o sin conexión) la lista sigue siendo local y el texto lo dice. La Revisión Diaria no usa eventos.
- La copia en la configuración de cada herramienta se conserva como respaldo local; no cambia el esquema de los respaldos.

### Comercial → Sin movimiento: corrección de la función y aviso de error

- Corrección en Supabase (reparación de un error mío en la función que el propietario autorizó cambiar): `comercial_sin_movimiento` fallaba con «column reference "dias" is ambiguous» desde el cambio que agregó los totales, así que la pestaña salía vacía con datos reales. Se renombró la columna interna (`d`); nombre, parámetros, columnas devueltas, permisos y control de dispositivo autorizado no cambian. Se probó la consulta con los datos reales: 2,573 productos con 90 días o más sin vender (1,759 recientes y 814 de más de un año).
- Tablero: un fallo de la consulta ya no se ve como «Ningún producto cumple el criterio». Ahora la tabla dice «Consultando…» mientras carga y «No se pudo consultar la lista» si la nube falla.

### Comercial → Estrella vs. ancla en un solo bloque

- La pestaña muestra primero «Qué hacer esta semana» y «Productos por acción»; la tabla completa queda plegada en «Todos los productos (N)». Las tarjetas Top 10 y Bottom 10 se fusionan en esa tabla como un orden rápido («Por venta», «Los que más aportan», «Los que más restan», 10 filas cada uno) con una columna nueva «Cambio en $»; se conserva la descarga del CSV y el aviso hacia Tráfico y Conversión.
- Corrección: los textos de «Productos por acción» decían «Cae NaN % contra su ritmo normal» porque la función leía el cambio de un campo que no existe; ahora lee el del producto.
- Sin cambios de cálculo ni insumos adicionales.

### Comercial → Resumen y Canales compactos

- Resumen: el orden queda lectura en texto, metas, indicadores, «Qué hacer esta semana», las 3 alertas de mayor impacto (con «Ver todas (N) en Alertas y acciones») y un bloque plegado «Por qué se movió la venta» con la brecha por categoría, qué movió la venta y los productos que sostienen la meta. Se quitan «Mezcla y dependencia» y «Oportunidades» del Resumen (siguen en Oportunidades y en Canales).
- Canales: la tabla muestra 8 columnas (Canal, Venta, Meta en la ventana, Cumpl. ventana, Cierre del mes, Brecha de cierre, vs. benchmark, vs. año ant.); meta del mes, avance, pedidos, ticket, integridad y share pasan a «Ver más columnas». A 390 px la tabla se convierte en tarjetas apiladas.
- El mapa de calor se llama «Dónde se mueve cada categoría» y «Cómo leerlo» queda plegado. Las alertas de cambio de mezcla no cambian.
- Sin cambios de cálculo ni insumos adicionales.

### Comercial → Alertas y Acciones

- El paso 4 muestra primero los indicadores y las acciones abiertas (vencidas arriba) y después las alertas, también en móvil.
- «Alertas por atender»: se ordenan por los pesos que tienen en juego (ahora Ticket, Pedidos y Meta del mes también llevan su monto), se ven las 3 primeras y el resto queda en «Ver las demás (N)».
- Los cambios de mezcla entre canales pasan a un bloque plegado aparte y salen de los conteos y del Resumen: no son una pérdida.
- Una alerta con acción ya registrada muestra «Acción registrada · estado» en lugar de «+ Acción» (se enlaza por el título de la acción).
- Nuevo botón «Copiar síntesis para la reunión»: texto plano con qué pasó, por qué, qué hacemos y qué decidimos, armado con los datos que ya tiene el tablero.
- Sin cambios de cálculo ni insumos adicionales.

### ADAC: plataforma de análisis, decisión y activación comercial (Comercial)

- Nuevo motor `herramientas/adac.js` (sin dependencias ni red) y documento `docs/ADAC/metodologia_adac.md` con fórmulas, criterios, recomendaciones y limitaciones.
- 2 · Dónde y por qué: nuevas vistas «Clasificación» (ganadores, alto potencial, en recuperación, estancados, críticos y sin evidencia, con periodo y evidencia, de categoría a producto) y «Diagnóstico» (hechos, señales, hipótesis y lo que falta).
- 3 · Estrategia (antes «Oportunidades»): «Prioridades y estrategia» con puntaje explicable y configurable, canal recomendado con justificación y «Crear plan de acción»; «Biblioteca» de 14 estrategias; Cross-selling y Sin movimiento siguen igual.
- 4 · Acciones: las acciones admiten un plan comercial opcional (etapa, estrategia, canal, objetivo, fechas, resultado esperado, presupuesto, KPI y evidencias) con aprobación del gerente; nueva vista «Evaluación» con antes y después contra el resto del negocio, historial de estrategias y conclusiones. Las acciones anteriores no cambian.
- Resumen: bloque «Prioridades comerciales» con las 3 primeras. Revisión Diaria: enlace a las prioridades y estrategia por producto y canal.
- Compatibilidad: `estatus` conserva sus tres valores; los campos nuevos viven en el mismo JSON de acciones y configuración, sin cambiar el esquema de Supabase. Se vuelve a compilar `tailwind.css` por las clases nuevas.
- Sin insumos adicionales: usa solo las ventas por producto, canal y día; negados y visitas por producto son opcionales y, si faltan, se dice y el análisis continúa.

## Cierre integral de ADAC (2026-12-08)

- Navegación: Revisión Diaria muestra «Abrir Inteligencia Comercial» (con explicación) en todos sus pasos salvo Configuración; Comercial muestra «Volver a la Revisión Diaria» con la relación y el recorrido. Sin duplicar funciones.
- Acciones canceladas: Comercial (lista y contadores «Canceladas») y Acciones.html («Cancelada» como estatus propio, sin selector ni «Actualizar», fuera de completadas, abiertas, vencidas, impacto y carga por responsable). El registro no se reescribe.
- Señales opcionales: verificación de cobertura de cada fuente antes de usarla (hallazgo real: las visitas por producto terminan el 2026-12-01).
- Responsive: dos desbordes comprobados a 390/320 px corregidos (Configuración de la Revisión Diaria: tarjetas «Lo que falta/sobra» y botones de la tabla; biblioteca: selector de objetivo a 320 px).
- Pruebas: C136, C137, C138; C135 ampliada.
