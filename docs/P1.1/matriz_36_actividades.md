# P1.1 · Trazabilidad: 36 actividades del Analista → bloques de agenda

Fuente: `index.html` (`analystTasksData` y `analystBlocks`). La vista equivalente está en el portal (Analista → Enfoque y Pilares → botón **Trazabilidad**).

**Categorías (naturaleza del trabajo):** A `control_fijo` · B `analisis_recurrente` · C `prioridades_dinamicas` · D `automatizables` · E `dependencias_externas`. Se conservan los 5 pilares funcionales como referencia. La categoría principal ordena la actividad; la secundaria indica un rasgo adicional.

**Tratamientos:** *Mantener* · *Consolidar* (su ejecución se une a la de otra actividad equivalente; ambas siguen identificadas) · *Dividir* (sus partes se ejecutan en bloques distintos) · *Reubicar* (cambia de día) · *Reclasificar* (cambia de categoría).

Resultado: **las 36 actividades se conservan** (ninguna eliminada) y se ejecutan en **34 bloques de agenda** (33 derivados de las actividades + 1 nuevo, C0, que reserva capacidad para prioridades dinámicas).

## 1. Las 36 actividades y su tratamiento

| # | Actividad | Pilar | Frecuencia original | Compromiso original | Cat. | Tratamiento | Bloque(s) de agenda | Justificación |
|---|---|---|---|---|---|---|---|---|
| 1 | Monitoreo ritmo de venta vs. Meta Mensual | Análisis de Datos | Diaria / Semanal | Pulso diario 9:30 + cada lunes (cierre de semana) | A+D | Dividir | A1, A2 | La parte diaria es parte del control fijo diario (A1); el cierre de los lunes se conserva como cierre semanal contra la meta (A2). Se anota potencial de automatización del monitoreo. |
| 2 | Insights accionables de canales y funnel | Análisis de Datos | Semanal | Todos los martes (Deck revisado en el checkpoint quincenal) | B | Consolidar | B2 | Misma revisión de Tráfico y Conversión que #4 y la detección de #20; se unifican en una revisión semanal de detección (martes). Conserva objetivo (mitigar caídas y mejorar ROI de canales) y KPI. |
| 3 | Reporte comparativo contra año anterior (YoY) | Análisis de Datos | Mensual | Día 3 de cada mes | D | Reclasificar | D1 | El comparativo YoY es un reporte que las herramientas ya pueden generar: se automatiza y el Analista solo valida y comenta. |
| 4 | Fuentes de tráfico y conversión (Calidad vs. Basura) | Análisis de Datos | Semanal | Cada jueves (dentro de la revisión de Tráfico y Conversión) | B+E | Consolidar | B2 | Calidad vs. baja intención de fuentes forma parte de la misma revisión semanal de tráfico y conversión; se mueve del jueves al martes. |
| 5 | Auditoría e interacción de catálogo | Catálogo y Contenido | Semanal | Cada miércoles | B+E | Consolidar | B8 | Auditoría de catálogo y validación de promociones detectan errores de lo publicado con el mismo método; se unifican como detección semanal (miércoles). |
| 6 | Auditoría de búsquedas sin resultado en buscador | Catálogo y Contenido | Quincenal | Viernes, semanas 1 y 3 | B+E | Reubicar | B18 | Se conserva como auditoría quincenal; pasa del viernes al jueves (buscador, UX y SEO). El Analista identifica y solicita; Catálogo/SEO ejecutan las altas. |
| 7 | Pruebas de canales asistidos (llamadas y WhatsApp) | Optimización UX | Semanal / Mensual | Cada lunes (+ alerta inmediata si falla) · scorecard en la semana 4 | A+E | Dividir | A3, B16 | La prueba semanal es control fijo (A3). El scorecard mensual se separa (B16) para respetar semanal (probar), quincenal (calidad, B15) y mensual (consolidar). |
| 8 | Validación de promociones activas y catálogo Top | Catálogo y Contenido | Semanal | Cada jueves (diaria mientras haya promociones activas) | B+A | Consolidar | B8, A1 | La detección semanal se une a la auditoría de catálogo (B8); la revisión diaria mientras haya promociones activas se atiende en el control diario (A1). |
| 9 | Validación de indexación SEO (Search Console) | Catálogo y Contenido | Mensual | Miércoles de la semana 3 de cada mes | D+E | Reclasificar | D3 | Reporte de indexación automatizable (Search Console); el Analista revisa excepciones y escala a SEO/TI. |
| 10 | Análisis de funnel (PDP → Carrito → Checkout) | Optimización UX | Quincenal | Jueves, semanas 2 y 4 (dentro de Tráfico y Conversión) | B | Consolidar | B5 | Análisis de funnel, dispositivo/navegador y causa raíz de alto tráfico/bajo CR se unifican en una investigación quincenal de causas (jueves). |
| 11 | Evaluación de abandono de carrito y checkout | Optimización UX | Semanal | Cada martes (+ alerta diaria de la herramienta) | B+A | Dividir | B3, A1 | La evaluación semanal de abandono se conserva (B3); la alerta diaria de la herramienta se atiende en el control diario (A1). |
| 12 | Análisis por dispositivo, navegador y canal | Optimización UX | Quincenal | Martes, semanas 1 y 3 | B | Consolidar | B5 | Detección de fricciones por dispositivo y navegador forma parte de la investigación quincenal de causas de conversión. |
| 13 | Insights de comportamiento (Microsoft Clarity) | Optimización UX | Mensual | Jueves de la semana 3 de cada mes | B | Mantener | B17 | Se conserva sin cambios de fondo (mensual, jueves de la semana 3). |
| 14 | Análisis de ventas por categoría, producto y canal | Estrategia Comercial | Semanal | Cada miércoles | B | Mantener | B7 | Se conserva sin cambios de fondo (semanal, miércoles). |
| 15 | Evaluación de desempeño de banners y campañas | Estrategia Comercial | Quincenal | Miércoles, semanas 1 y 3 | B+E | Reubicar | B4 | Se conserva como evaluación quincenal; pasa del miércoles al martes para quedar con el análisis de tráfico y campañas. MKT Digital ejecuta la pauta. |
| 16 | Productos estrella vs. ancla y retención | Estrategia Comercial | Mensual | Miércoles de la semana 2 de cada mes | B | Mantener | B10 | Se conserva (mensual, miércoles de la semana 2). |
| 17 | Análisis de share y contribución al segmento | Estrategia Comercial | Mensual | Día 12 del mes | D | Reclasificar | D2 | Contribución y share ya se calculan en Comercial (Categorías): se automatiza y el Analista valida. |
| 18 | Recomendaciones de Cross-selling | Estrategia Comercial | Quincenal | Miércoles, semanas 2 y 4 | B | Mantener | B9 | Se conserva (quincenal, miércoles). |
| 19 | Bundling para catálogo estancado (+90 días) | Estrategia Comercial | Mensual | Penúltimo viernes mes | C+E | Reclasificar | C2 | Depende del inventario estancado y de Abasto: se activa por prioridad de impacto, no por calendario fijo. |
| 20 | Monitoreo productos con alto tráfico y bajo CR | Estrategia Comercial | Semanal | Cada jueves (dentro de la revisión de Tráfico y Conversión) | B+C | Dividir | B2, B5 | La detección semanal de productos con alto tráfico y bajo CR se une a B2; la causa raíz (precio, ficha, velocidad) se investiga en B5. |
| 21 | Análisis de tendencias de búsqueda | Investigación Mercado | Mensual | Primer lunes del mes | C | Reclasificar | C3 | Investigación de mercado priorizada por impacto, mensual. |
| 22 | Evaluación comportamiento por segmento | Investigación Mercado | Quincenal | Martes, semanas 2 y 4 | B+E | Mantener | B6 | Se conserva (quincenal, martes). CRM ejecuta la personalización. |
| 23 | Variación de demanda por canal propio | Investigación Mercado | Semanal | Cada lunes | B | Mantener | B1 | Se conserva (semanal, lunes). |
| 24 | Benchmarking precios, envíos y beneficios rivales | Investigación Mercado | Quincenal / Mensual | Viernes, semanas 2 y 4 (ligero) · último viernes (profundo) | C+E | Reclasificar | C4 | Benchmark ligero y profundo como prioridad dinámica; se reubica del viernes al miércoles. Precios aprueba cualquier ajuste. |
| 25 | Alertas de competencia (envío gratis / promos) | Investigación Mercado | Inmediata | Ad hoc / Tiempo Real (se registra en el cierre semanal del viernes) | C+E | Mantener | C1 | Alerta inmediata: prioridad dinámica de reacción táctica; Precios y MKT Digital deciden la respuesta. |
| 26 | Monitoreo funcionalidades tech de competencia | Investigación Mercado | Mensual | Último viernes del mes | C+E | Reclasificar | C5 | Investigación tecnológica priorizada por impacto; TI evalúa y ejecuta. |
| 27 | Pulso diario: venta, alertas y salud del sitio | Análisis de Datos | Diaria | Todos los días 9:30 (15 a 20 min) | A | Consolidar | A1 | Pulso diario: núcleo del control diario obligatorio. Se unifica con #32, la parte diaria de #33 y la de #1. |
| 28 | Cierre semanal de acciones | Análisis de Datos | Semanal | Cada viernes (30 min) | B | Mantener | B11 | Se conserva con alcance semanal definido (ejecución, vencimientos y resultados inmediatos) sobre un único registro de acciones. |
| 29 | Checkpoint quincenal de insights y acciones | Análisis de Datos | Quincenal | Viernes de quincena (semanas 2 y 4) | B | Mantener | B12 | Se conserva con alcance quincenal definido (causas de bloqueo y decisión). |
| 30 | Insumos de la Revisión Ejecutiva Mensual | Análisis de Datos | Mensual | Día 4 de cada mes | B+D | Mantener | B14 | Se conserva (día 4); se arma desde las herramientas sin reconstruir reportes. |
| 31 | Retro mensual de acciones e impacto | Análisis de Datos | Mensual | Último viernes del mes | B | Mantener | B13 | Se conserva con alcance mensual definido (impacto acumulado y aprendizajes). |
| 32 | Ronda visual Web/App (banners, precios y promociones vigentes) | Optimización UX | Diaria | Todos los días (10 min dentro del Pulso) | A | Consolidar | A1 | Ronda visual de 10 minutos ya va dentro del pulso diario: se integra al único bloque diario. |
| 33 | Bandeja de tickets Nivel 1 y escalamiento P0/P1 | Análisis de Datos | Diaria / Semanal | Todos los días + corte cada viernes | A+E | Dividir | A1, A5 | La parte diaria (tickets, negados, escalamiento P0/P1) se integra al control diario (A1); el corte de los viernes pasa a A5. |
| 34 | Altas y correcciones de catálogo (solicitud al área dueña y validación de publicación) | Catálogo y Contenido | Semanal | Cada miércoles (después de la auditoría) | E | Dividir | E1, E2 | El original asignaba al Analista dar de alta y corregir catálogo. Se separa en solicitud de corrección (E1) y validación de publicación (E2); la ejecución es de Catálogo/Contenido y Precios. |
| 35 | Validación de etiquetado GTM/GA4 | Análisis de Datos | Semanal | Cada jueves + después de cada despliegue | A+D | Mantener | A4 | Control fijo (protege la medición). Se anota potencial de automatización de alertas de eventos. |
| 36 | Auditoría de calidad de llamadas | Optimización UX | Quincenal | Lunes, semanas 2 y 4 | B+E | Mantener | B15 | Se conserva (quincenal, lunes). El líder del canal ejecuta las mejoras. |

Actividades por categoría principal: A 6, B 21, C 5, D 3, E 1. Por tratamiento: Consolidar 8, Dividir 6, Mantener 13, Reclasificar 7, Reubicar 2.

## 2. Ficha de las 36 actividades (14 campos)

Las duraciones solo se indican cuando ya existían en el modelo vigente (#27: 15–20 min; #32: 10 min dentro del control diario; #28: 30 min). El resto figura como **«por estimar»**: no se inventaron tiempos.

### #1 · Monitoreo ritmo de venta vs. Meta Mensual

- **Categoría:** A · `control_fijo` (+D) · pilar de referencia: Análisis de Datos
- **Objetivo:** Detectar desviaciones diarias de forma temprana (parte del Control diario, A1) y cerrar cada lunes la semana contra la meta, con las acciones abiertas (A2), para reaccionar antes del cierre de mes.
- **Frecuencia:** Diaria / Semanal
- **Día o ventana:** Todos los días 9:30 · un único bloque + Lunes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (decide excepciones críticas); TI, Precios, Abasto y Pagos solo cuando se escala una incidencia
- **Entrada:** Revisión Diaria: venta de ayer contra el plan (diario) y corte semanal (lunes)
- **Herramienta:** Tablero Revisión Diaria (Master Dashboard · Salud del Negocio)
- **Entregable:** Diario: excepciones de venta dentro del registro del control diario. Lunes: Desviaciones y alertas priorizadas
- **Decisión que habilita:** Qué desviación requiere decisión hoy y cuáles necesitan plan de recuperación esta semana
- **Dependencia:** Datos de ayer cargados en las herramientas; acceso a Web y App; canal de escalamiento (Slack o correo); SLA con las áreas dueñas (por acordar)
- **Indicador de resultado:** % de cumplimiento de meta mensual
- **Bloque(s) de agenda:** A1, A2 · **Tratamiento:** Dividir

### #2 · Insights accionables de canales y funnel

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Análisis de Datos
- **Objetivo:** Detectar cada semana caídas e inflexiones en el flujo de usuarios y oportunidades de los canales digitales, para mitigar pérdidas y mejorar el ROI. La causa raíz se investiga en el ciclo quincenal (#10, #12, #20).
- **Frecuencia:** Semanal
- **Día o ventana:** Martes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; MKT Digital y CRM (ejecutan campañas y segmentos)
- **Entrada:** Tráfico y Conversión (fuentes, campañas, benchmark propio) y productos con alto tráfico y bajo CR
- **Herramienta:** Deck de Insights (PPT Vivo)
- **Entregable:** Diagnóstico inicial de oportunidades (martes)
- **Decisión que habilita:** Qué oportunidades y problemas se priorizan esta semana y cuáles pasan a investigación quincenal
- **Dependencia:** MKT Digital y CRM para campañas y segmentos; datos de GA4 hasta ayer
- **Indicador de resultado:** N.º de insights implementados / propuestos
- **Bloque(s) de agenda:** B2 · **Tratamiento:** Consolidar

### #3 · Reporte comparativo contra año anterior (YoY)

- **Categoría:** D · `automatizables` · pilar de referencia: Análisis de Datos
- **Objetivo:** Medir el crecimiento real del negocio aislando estacionalidad. Candidata a automatización: el tablero genera el comparativo y el Analista valida y comenta.
- **Frecuencia:** Mensual
- **Día o ventana:** Día 3 de cada mes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente
- **Entrada:** Revisión Diaria y Comercial (comparativos contra año anterior)
- **Herramienta:** Master Dashboard / Excel
- **Entregable:** Comparativo YoY generado por el tablero; el Analista solo valida y comenta
- **Decisión que habilita:** Si el crecimiento real, sin estacionalidad, confirma o cuestiona las estrategias
- **Dependencia:** Automatización del reporte en el tablero (por definir con BI/TI)
- **Indicador de resultado:** % de crecimiento YoY
- **Bloque(s) de agenda:** D1 · **Tratamiento:** Reclasificar

### #4 · Fuentes de tráfico y conversión (Calidad vs. Basura)

- **Categoría:** B · `analisis_recurrente` (+E) · pilar de referencia: Análisis de Datos
- **Objetivo:** Filtrar tráfico sin intención de compra para elevar el CR global y enfocar presupuesto; se revisa junto con #2 y #20 en la revisión semanal de tráfico y conversión (martes).
- **Frecuencia:** Semanal
- **Día o ventana:** Martes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; MKT Digital y CRM (ejecutan campañas y segmentos)
- **Entrada:** Tráfico y Conversión (fuentes, campañas, benchmark propio) y productos con alto tráfico y bajo CR
- **Herramienta:** Tráfico y Conversión (Master Dashboard)
- **Entregable:** Diagnóstico inicial de oportunidades (calidad de fuentes)
- **Decisión que habilita:** Qué fuentes se protegen, se ajustan o se pausan con MKT Digital
- **Dependencia:** MKT Digital y CRM para campañas y segmentos; datos de GA4 hasta ayer
- **Indicador de resultado:** CR por canal vs. benchmark propio
- **Bloque(s) de agenda:** B2 · **Tratamiento:** Consolidar

### #5 · Auditoría e interacción de catálogo

- **Categoría:** B · `analisis_recurrente` (+E) · pilar de referencia: Catálogo y Contenido
- **Objetivo:** Detectar errores de precios, fotos, descripciones y programas de lealtad para evitar pérdida de venta. Solo detecta: la solicitud (#34, E1) y la validación (#34, E2) son pasos separados.
- **Frecuencia:** Semanal
- **Día o ventana:** Miércoles
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Catálogo y Contenido, Precios y Abasto (áreas dueñas); Gerente
- **Entrada:** Catálogo publicado (precios, fotos, descripciones, lealtad), promociones activas y catálogo Top
- **Herramienta:** Excel Control (Pestaña A)
- **Entregable:** Lista de errores detectados con evidencia, por área dueña
- **Decisión que habilita:** Qué errores se solicitan corregir y con qué prioridad
- **Dependencia:** Los propietarios de precios, inventario y catálogo son otras áreas; el Analista solo detecta
- **Indicador de resultado:** % de SKUs sin errores detectados
- **Bloque(s) de agenda:** B8 · **Tratamiento:** Consolidar

### #6 · Auditoría de búsquedas sin resultado en buscador

- **Categoría:** B · `analisis_recurrente` (+E) · pilar de referencia: Catálogo y Contenido
- **Objetivo:** Dar de alta sinónimos o productos faltantes y recuperar ventas perdidas por 0 resultados.
- **Frecuencia:** Quincenal
- **Día o ventana:** Jueves, semanas 1 y 3
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Catálogo/Contenido y SEO (dan de alta sinónimos o productos)
- **Entrada:** Demanda (búsquedas) y buscador del sitio
- **Herramienta:** Excel Control (Pestaña B)
- **Entregable:** Lista priorizada de búsquedas sin resultado con propuesta de sinónimo o producto
- **Decisión que habilita:** Qué sinónimos o productos se solicitan a Catálogo y SEO
- **Dependencia:** Catálogo y SEO ejecutan las altas
- **Indicador de resultado:** Reducción % búsquedas con 0 resultados
- **Bloque(s) de agenda:** B18 · **Tratamiento:** Reubicar

### #7 · Pruebas de canales asistidos (llamadas y WhatsApp)

- **Categoría:** A · `control_fijo` (+E) · pilar de referencia: Optimización UX
- **Objetivo:** Probar como cliente la continuidad de los canales de venta asistida: 2 a 3 llamadas de prueba (IVR, tiempo de espera, resolución) y el flujo completo de WhatsApp. Si algo falla se escala al instante; cada mes los resultados se consolidan en un scorecard (B16).
- **Frecuencia:** Semanal / Mensual
- **Día o ventana:** Lunes (+ alerta inmediata si falla) + Último lunes del mes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Líder de los canales asistidos (atiende los hallazgos); Gerente
- **Entrada:** Guion de pruebas: 2 a 3 llamadas de prueba (IVR, tiempo de espera, resolución) y flujo completo de WhatsApp (menús, respuestas, derivación a asesor y tiempos)
- **Herramienta:** Guion de pruebas / Deck Insights / Alerta Inmediata
- **Entregable:** Semanal: resultado de las pruebas y alerta inmediata si falla. Mensual: scorecard consolidado y acuerdos con los responsables de los canales
- **Decisión que habilita:** Si los canales asistidos operan y qué falla se escala; qué acuerdos se formalizan cada mes
- **Dependencia:** Operación de llamadas y WhatsApp (el área dueña corrige); guion de pruebas vigente
- **Indicador de resultado:** % de pruebas de llamada y flujos de WhatsApp resueltos correctamente
- **Bloque(s) de agenda:** A3, B16 · **Tratamiento:** Dividir

### #8 · Validación de promociones activas y catálogo Top

- **Categoría:** B · `analisis_recurrente` (+A) · pilar de referencia: Catálogo y Contenido
- **Objetivo:** Confirmar que las mecánicas de descuento funcionen bien y que los SKUs Top estén disponibles. Se detecta semanalmente junto con la auditoría de catálogo (#5) y, mientras haya promociones activas, la revisión diaria se atiende en el control diario (A1).
- **Frecuencia:** Semanal
- **Día o ventana:** Miércoles + Todos los días 9:30 · un único bloque
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Catálogo y Contenido, Precios y Abasto (áreas dueñas); Gerente
- **Entrada:** Catálogo publicado (precios, fotos, descripciones, lealtad), promociones activas y catálogo Top
- **Herramienta:** Excel Control (Pestaña C) / PPT
- **Entregable:** Lista de errores de promociones y disponibilidad Top, con evidencia
- **Decisión que habilita:** Qué promociones o SKUs Top se solicitan corregir a Precios, Catálogo o Abasto
- **Dependencia:** Los propietarios de precios, inventario y catálogo son otras áreas; el Analista solo detecta
- **Indicador de resultado:** % de promociones sin errores
- **Bloque(s) de agenda:** B8, A1 · **Tratamiento:** Consolidar

### #9 · Validación de indexación SEO (Search Console)

- **Categoría:** D · `automatizables` (+E) · pilar de referencia: Catálogo y Contenido
- **Objetivo:** Confirmar que las páginas nuevas sean rastreadas e indexadas para captar tráfico orgánico sin costo. Candidata a automatización con alertas de Search Console; el Analista revisa excepciones.
- **Frecuencia:** Mensual
- **Día o ventana:** Jueves de la semana 3
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** SEO y TI (corrigen indexación)
- **Entrada:** Search Console (páginas nuevas y rastreo)
- **Herramienta:** Excel Control (Pestaña E)
- **Entregable:** Reporte de páginas nuevas indexadas, generado por la herramienta o alerta; el Analista revisa excepciones
- **Decisión que habilita:** Qué páginas no indexadas se escalan a SEO o TI
- **Dependencia:** SEO y TI ejecutan correcciones; automatización de alertas de Search Console
- **Indicador de resultado:** % de páginas indexadas correctamente
- **Bloque(s) de agenda:** D3 · **Tratamiento:** Reclasificar

### #10 · Análisis de funnel (PDP → Carrito → Checkout)

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Optimización UX
- **Objetivo:** Detectar en qué etapa exacta se pierden usuarios para eliminar pasos innecesarios; se investiga junto con #12 y #20 en una sola investigación quincenal de causas (jueves, semanas 2 y 4).
- **Frecuencia:** Quincenal
- **Día o ventana:** Jueves, semanas 2 y 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; TI y UX (ejecutan mejoras); Precios si la causa es precio
- **Entrada:** Hallazgos de B2 y B3, funnel PDP → Carrito → Checkout, conversión por dispositivo y navegador, productos con alto tráfico y bajo CR
- **Herramienta:** Tráfico y Conversión (Master Dashboard)
- **Entregable:** Fricciones e hipótesis de mejora (etapa de fuga del funnel)
- **Decisión que habilita:** Qué mejoras de UX o técnicas se priorizan en el backlog
- **Dependencia:** TI y UX ejecutan; datos de B2 y B3 como entrada
- **Indicador de resultado:** CR por etapa del funnel
- **Bloque(s) de agenda:** B5 · **Tratamiento:** Consolidar

### #11 · Evaluación de abandono de carrito y checkout

- **Categoría:** B · `analisis_recurrente` (+A) · pilar de referencia: Optimización UX
- **Objetivo:** Detectar patrones de abandono y proponer estrategias de rescate para incrementar cierres. La alerta diaria de la herramienta se atiende en el control diario (A1); aquí se evalúa la tendencia semanal.
- **Frecuencia:** Semanal
- **Día o ventana:** Martes + Todos los días 9:30 · un único bloque
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; TI (bugs); MKT Digital y CRM (rescate)
- **Entrada:** Tráfico y Conversión (checkout): % de abandono, tendencia semanal y patrones
- **Herramienta:** Master Dashboard (Checkout)
- **Entregable:** Semanal: tendencia de abandono y propuesta de rescate (dentro del Diagnóstico inicial de oportunidades). Diario: alerta atendida en el control diario
- **Decisión que habilita:** Qué patrón de abandono se corrige primero y a quién se le pide (TI o MKT/CRM)
- **Dependencia:** TI corrige errores; MKT Digital y CRM ejecutan el rescate
- **Indicador de resultado:** % de abandono y tendencia semanal
- **Bloque(s) de agenda:** B3, A1 · **Tratamiento:** Dividir

### #12 · Análisis por dispositivo, navegador y canal

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Optimización UX
- **Objetivo:** Encontrar bugs o fricciones técnicas que bloqueen la compra en dispositivos específicos; forma parte de la investigación quincenal de causas de conversión (con #10 y #20).
- **Frecuencia:** Quincenal
- **Día o ventana:** Jueves, semanas 2 y 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; TI y UX (ejecutan mejoras); Precios si la causa es precio
- **Entrada:** Hallazgos de B2 y B3, funnel PDP → Carrito → Checkout, conversión por dispositivo y navegador, productos con alto tráfico y bajo CR
- **Herramienta:** Master Dashboard (Checkout) / PPT
- **Entregable:** Fricciones e hipótesis de mejora (por dispositivo y navegador)
- **Decisión que habilita:** Qué incidencias técnicas se escalan a TI
- **Dependencia:** TI y UX ejecutan; datos de B2 y B3 como entrada
- **Indicador de resultado:** N.º incidencias detectadas y resueltas
- **Bloque(s) de agenda:** B5 · **Tratamiento:** Consolidar

### #13 · Insights de comportamiento (Microsoft Clarity)

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Optimización UX
- **Objetivo:** Detectar fricciones visuales o de usabilidad no evidentes en números para proponer mejoras.
- **Frecuencia:** Mensual
- **Día o ventana:** Jueves de la semana 3
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; UX y TI (ejecutan mejoras)
- **Entrada:** Microsoft Clarity (grabaciones, mapas de calor) y hallazgos de B5
- **Herramienta:** Deck de Insights (PPT Vivo)
- **Entregable:** Hallazgos de usabilidad con propuesta de mejora
- **Decisión que habilita:** Qué fricciones visuales se llevan al backlog
- **Dependencia:** UX y TI ejecutan
- **Indicador de resultado:** N.º hallazgos con acción implementada
- **Bloque(s) de agenda:** B17 · **Tratamiento:** Mantener

### #14 · Análisis de ventas por categoría, producto y canal

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Estrategia Comercial
- **Objetivo:** Identificar combinaciones con mayor potencial de volumen y conversión para impulsar segmentos.
- **Frecuencia:** Semanal
- **Día o ventana:** Miércoles
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; MKT Digital, CRM, Precios y Abasto (coordinación)
- **Entrada:** Comercial (Categorías, Productos y Canales, mezcla por canal)
- **Herramienta:** Comercial (Categorías y Canales) / Master Dashboard
- **Entregable:** Oportunidades comerciales y correcciones (entregable del miércoles)
- **Decisión que habilita:** Qué categorías y productos se impulsan, se corrigen o se vigilan esta semana
- **Dependencia:** Áreas dueñas ejecutan (MKT, CRM, Precios, Abasto)
- **Indicador de resultado:** Contribución % por categoría vs. meta
- **Bloque(s) de agenda:** B7 · **Tratamiento:** Mantener

### #15 · Evaluación de desempeño de banners y campañas

- **Categoría:** B · `analisis_recurrente` (+E) · pilar de referencia: Estrategia Comercial
- **Objetivo:** Determinar cuándo escalar, ajustar o pausar campañas y asegurar clics con intención real.
- **Frecuencia:** Quincenal
- **Día o ventana:** Martes, semanas 1 y 3
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; MKT Digital (ejecuta la pauta)
- **Entrada:** Tráfico y Conversión (pestaña Campañas), inversión y resultados por campaña
- **Herramienta:** Tráfico y Conversión (pestaña Campañas) / Excel Control (Pestaña F) / PPT
- **Entregable:** Recomendación por campaña: escalar, ajustar o pausar
- **Decisión que habilita:** Escalar, ajustar o pausar campañas (decide el Gerente con MKT Digital)
- **Dependencia:** MKT Digital ejecuta cualquier cambio de pauta; datos de inversión
- **Indicador de resultado:** ROI o CR de campaña vs. objetivo
- **Bloque(s) de agenda:** B4 · **Tratamiento:** Reubicar

### #16 · Productos estrella vs. ancla y retención

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Estrategia Comercial
- **Objetivo:** Visibilizar qué SKUs sostienen la meta y qué artículos generan recompra recurrente.
- **Frecuencia:** Mensual
- **Día o ventana:** Miércoles de la semana 2
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (planeación comercial de la semana 2)
- **Entrada:** Comercial (Estrella vs. ancla, recompra)
- **Herramienta:** Comercial (Estrella vs. ancla)
- **Entregable:** Ranking de productos que sostienen la meta y de los que generan recompra
- **Decisión que habilita:** Qué productos se protegen y cuáles se revisan en la planeación comercial
- **Dependencia:** Abasto para la disponibilidad de los productos que sostienen la meta
- **Indicador de resultado:** Ranking Top 10 / Bottom 10 contribución
- **Bloque(s) de agenda:** B10 · **Tratamiento:** Mantener

### #17 · Análisis de share y contribución al segmento

- **Categoría:** D · `automatizables` · pilar de referencia: Estrategia Comercial
- **Objetivo:** Identificar qué productos y segmentos aportan mayor crecimiento y contribución al canal. Candidata a automatización: Comercial ya calcula contribución y share; el Analista valida.
- **Frecuencia:** Mensual
- **Día o ventana:** Miércoles de la semana 2 (antes día 12)
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (planeación comercial)
- **Entrada:** Comercial (Categorías)
- **Herramienta:** Comercial (Categorías)
- **Entregable:** Share y contribución por segmento generados por la herramienta; el Analista valida
- **Decisión que habilita:** Qué segmentos aportan más al crecimiento para la planeación
- **Dependencia:** Automatización en Comercial
- **Indicador de resultado:** % de contribución por segmento
- **Bloque(s) de agenda:** D2 · **Tratamiento:** Reclasificar

### #18 · Recomendaciones de Cross-selling

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Estrategia Comercial
- **Objetivo:** Sugerir productos complementarios lógicos para elevar el Ticket Promedio (AOV) y UPT.
- **Frecuencia:** Quincenal
- **Día o ventana:** Miércoles, semanas 2 y 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; MKT Digital y CRM
- **Entrada:** Comercial (Cross-selling)
- **Herramienta:** Comercial (Cross-selling) / Excel Control (Pestaña F)
- **Entregable:** Parejas de productos con mayor potencial para elevar ticket y UPT
- **Decisión que habilita:** Qué parejas se promueven (bundle, adjunción o recomendación)
- **Dependencia:** MKT Digital y CRM ejecutan la mecánica
- **Indicador de resultado:** Variación del Ticket Promedio (AOV)
- **Bloque(s) de agenda:** B9 · **Tratamiento:** Mantener

### #19 · Bundling para catálogo estancado (+90 días)

- **Categoría:** C · `prioridades_dinamicas` (+E) · pilar de referencia: Estrategia Comercial
- **Objetivo:** Acelerar rotación de inventario rezagado combinándolo con productos ancla de alta demanda.
- **Frecuencia:** Mensual
- **Día o ventana:** Miércoles de la semana 4, cuando haya inventario estancado priorizado
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Abasto (inventario); Catálogo y MKT Digital
- **Entrada:** Comercial (Sin movimiento +90 días) y productos ancla
- **Herramienta:** Comercial (Sin movimiento +90 días) / Deck de Insights / PPT
- **Entregable:** Propuesta de bundles para inventario estancado
- **Decisión que habilita:** Qué bundle se propone a Abasto y MKT Digital
- **Dependencia:** Abasto es dueño del inventario; MKT Digital ejecuta
- **Indicador de resultado:** % de reducción de inventario estancado
- **Bloque(s) de agenda:** C2 · **Tratamiento:** Reclasificar

### #20 · Monitoreo productos con alto tráfico y bajo CR

- **Categoría:** B · `analisis_recurrente` (+C) · pilar de referencia: Estrategia Comercial
- **Objetivo:** Detectar cada semana productos con alto tráfico y bajo CR (se une a la revisión de tráfico y conversión, #2/#4) y diagnosticar su causa raíz (precio, ficha técnica, velocidad) en la investigación quincenal (#10/#12).
- **Frecuencia:** Semanal
- **Día o ventana:** Martes + Jueves, semanas 2 y 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; MKT Digital y CRM (ejecutan campañas y segmentos)
- **Entrada:** Tráfico y Conversión (fuentes, campañas, benchmark propio) y productos con alto tráfico y bajo CR
- **Herramienta:** Tráfico y Conversión (Perfil de segmentos) / PPT
- **Entregable:** Semanal: productos señalados en el Diagnóstico inicial de oportunidades. Quincenal: causa raíz dentro de Fricciones e hipótesis de mejora
- **Decisión que habilita:** Qué productos se corrigen (ficha, precio, velocidad) y con qué área
- **Dependencia:** MKT Digital y CRM para campañas y segmentos; datos de GA4 hasta ayer
- **Indicador de resultado:** N.º hipótesis validadas y accionadas
- **Bloque(s) de agenda:** B2, B5 · **Tratamiento:** Dividir

### #21 · Análisis de tendencias de búsqueda

- **Categoría:** C · `prioridades_dinamicas` · pilar de referencia: Investigación Mercado
- **Objetivo:** Anticiparse a necesidades del mercado para empujar categorías con demanda creciente.
- **Frecuencia:** Mensual
- **Día o ventana:** Primer lunes del mes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (planeación comercial); Catálogo
- **Entrada:** Excel Control (Pestaña G), búsquedas del sitio y tendencias
- **Herramienta:** Excel Control (Pestaña G)
- **Entregable:** Oportunidades de categorías con demanda creciente
- **Decisión que habilita:** Qué categorías se impulsan en la planeación del mes
- **Dependencia:** Datos de búsqueda disponibles
- **Indicador de resultado:** N.º oportunidades detectadas y evaluadas
- **Bloque(s) de agenda:** C3 · **Tratamiento:** Reclasificar

### #22 · Evaluación comportamiento por segmento

- **Categoría:** B · `analisis_recurrente` (+E) · pilar de referencia: Investigación Mercado
- **Objetivo:** Detectar cambios de interés en usuarios nuevos y recurrentes para personalizar oferta.
- **Frecuencia:** Quincenal
- **Día o ventana:** Martes, semanas 2 y 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; CRM (personaliza la oferta)
- **Entrada:** Demanda (gente de siempre), Comercial y Excel Control (Pestaña G)
- **Herramienta:** Excel Control (Pestaña G)
- **Entregable:** Variaciones de interés por segmento con recomendación para CRM
- **Decisión que habilita:** Qué segmento requiere una acción de CRM o de oferta
- **Dependencia:** CRM ejecuta la personalización y los segmentos
- **Indicador de resultado:** Variaciones de interés por segmento
- **Bloque(s) de agenda:** B6 · **Tratamiento:** Mantener

### #23 · Variación de demanda por canal propio

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Investigación Mercado
- **Objetivo:** Anticipar caídas o picos de demanda en canales propios para reaccionar a tiempo.
- **Frecuencia:** Semanal
- **Día o ventana:** Lunes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; Abasto y Planeación cuando hay riesgo de inventario
- **Entrada:** Demanda (sesiones, mensajes y llamadas contra lo esperado y contra el plan)
- **Herramienta:** Master Dashboard (Demanda)
- **Entregable:** Alertas de demanda por canal propio, dentro del entregable del lunes (Desviaciones y alertas priorizadas)
- **Decisión que habilita:** Si la demanda de cada canal pide reaccionar esta semana (campañas, inventario, capacidad de atención)
- **Dependencia:** Datos de los cuatro canales cargados; plan de la Revisión Diaria
- **Indicador de resultado:** Alertas emitidas sobre umbral definido
- **Bloque(s) de agenda:** B1 · **Tratamiento:** Mantener

### #24 · Benchmarking precios, envíos y beneficios rivales

- **Categoría:** C · `prioridades_dinamicas` (+E) · pilar de referencia: Investigación Mercado
- **Objetivo:** Detectar si la competencia ofrece mejor precio o política de entrega en SKUs clave.
- **Frecuencia:** Quincenal / Mensual
- **Día o ventana:** Miércoles, semanas 2 y 4 (ligero) · último miércoles (profundo)
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Precios (decide cualquier ajuste); Gerente
- **Entrada:** Precios, envíos y beneficios de rivales en SKUs clave
- **Herramienta:** Excel Control (Pestaña D)
- **Entregable:** Comparativo con recomendaciones para Precios (versión ligera quincenal, profunda mensual)
- **Decisión que habilita:** Qué ajustes se recomiendan a Precios
- **Dependencia:** Precios aprueba y ejecuta; el Analista solo recomienda
- **Indicador de resultado:** N.º de ajustes de precio recomendados
- **Bloque(s) de agenda:** C4 · **Tratamiento:** Reclasificar

### #25 · Alertas de competencia (envío gratis / promos)

- **Categoría:** C · `prioridades_dinamicas` (+E) · pilar de referencia: Investigación Mercado
- **Objetivo:** Reaccionar rápido ante movimientos agresivos del mercado sin esperar al ciclo quincenal.
- **Frecuencia:** Inmediata
- **Día o ventana:** Ad hoc (se registra en el cierre semanal del viernes)
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente; Precios y MKT Digital (deciden la respuesta)
- **Entrada:** Movimientos agresivos de la competencia detectados en el control o en el benchmark
- **Herramienta:** Notificación Directa (Slack / Correo)
- **Entregable:** Alerta con evidencia y propuesta de respuesta
- **Decisión que habilita:** Si se responde, cómo y quién (decide el Gerente con Precios o MKT Digital)
- **Dependencia:** Precios y MKT Digital ejecutan la respuesta
- **Indicador de resultado:** Tiempo de respuesta desde detección
- **Bloque(s) de agenda:** C1 · **Tratamiento:** Mantener

### #26 · Monitoreo funcionalidades tech de competencia

- **Categoría:** C · `prioridades_dinamicas` (+E) · pilar de referencia: Investigación Mercado
- **Objetivo:** Evaluar innovaciones digitales de competidores para proponer su inclusión en el roadmap.
- **Frecuencia:** Mensual
- **Día o ventana:** Jueves de la semana 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** TI (evalúa viabilidad); Gerente
- **Entrada:** Sitios y Apps de competidores
- **Herramienta:** Deck de Insights (PPT Vivo)
- **Entregable:** Funcionalidades evaluadas con propuesta para el roadmap
- **Decisión que habilita:** Qué funcionalidades se llevan al backlog del roadmap
- **Dependencia:** TI estima y ejecuta
- **Indicador de resultado:** N.º funcionalidades evaluadas para roadmap
- **Bloque(s) de agenda:** C5 · **Tratamiento:** Reclasificar

### #27 · Pulso diario: venta, alertas y salud del sitio

- **Categoría:** A · `control_fijo` · pilar de referencia: Análisis de Datos
- **Objetivo:** Revisar la venta de ayer contra el plan, atender las alertas de impacto alto o medio de Tráfico y Conversión, validar la salud de Web, App, checkout y medios de pago y los precios y promociones publicadas, e identificar incidencias, negados y tickets. Es el núcleo del control diario obligatorio (A1): se centra en excepciones.
- **Frecuencia:** Diaria
- **Día o ventana:** Todos los días 9:30 · un único bloque
- **Duración:** 15 a 20 min (valor del modelo vigente)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (decide excepciones críticas); TI, Precios, Abasto y Pagos solo cuando se escala una incidencia
- **Entrada:** Revisión Diaria (venta de ayer contra el plan, pacing), alertas de Tráfico y Conversión, bandeja Nivel 1 y navegación manual de Web y App
- **Herramienta:** Tablero Revisión Diaria + Tráfico y Conversión
- **Entregable:** Registro diario de excepciones, acciones registradas o actualizadas y escalamientos P0/P1
- **Decisión que habilita:** Qué excepción requiere decisión del Gerente hoy y qué se escala de inmediato
- **Dependencia:** Datos de ayer cargados en las herramientas; acceso a Web y App; canal de escalamiento (Slack o correo); SLA con las áreas dueñas (por acordar)
- **Indicador de resultado:** % de alertas de impacto alto atendidas el mismo día
- **Bloque(s) de agenda:** A1 · **Tratamiento:** Consolidar

### #28 · Cierre semanal de acciones

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Análisis de Datos
- **Objetivo:** Revisar la ejecución, los vencimientos y los resultados inmediatos de las acciones sobre un único registro y proponer las prioridades de la semana siguiente. No evalúa impacto acumulado (mensual) ni causas de bloqueo (quincenal).
- **Frecuencia:** Semanal
- **Día o ventana:** Viernes (30 min)
- **Duración:** 30 min (valor del modelo vigente)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (confirma prioridades); responsables de las acciones
- **Entrada:** Acciones (único registro de seguimiento): ejecución, vencimientos y resultados inmediatos
- **Herramienta:** Acciones (registro unificado) / Deck de Insights (PPT Vivo)
- **Entregable:** Cierre y prioridades de la siguiente semana: acciones implementadas, pendientes y nuevas prioridades
- **Decisión que habilita:** Qué se continúa, corrige o escala y cuáles son las prioridades de la semana siguiente
- **Dependencia:** Responsables de cada acción actualizan estatus y resultado en Acciones
- **Indicador de resultado:** Acciones implementadas / propuestas
- **Bloque(s) de agenda:** B11 · **Tratamiento:** Mantener

### #29 · Checkpoint quincenal de insights y acciones

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Análisis de Datos
- **Objetivo:** Investigar las causas de bloqueo de las acciones de las dos semanas y llegar a una decisión por acción. No repite el seguimiento semanal de ejecución.
- **Frecuencia:** Quincenal
- **Día o ventana:** Viernes, semanas 2 y 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (decide continuar, corregir, escalar o descartar); áreas con acciones bloqueadas
- **Entrada:** Acciones (acciones atoradas, causa de bloqueo) y Deck de Insights
- **Herramienta:** Acciones (registro unificado) / Deck de Insights (PPT Vivo)
- **Entregable:** Causa, responsable y decisión correctiva (continuar, corregir, escalar o descartar)
- **Decisión que habilita:** Continuar, corregir, escalar o descartar cada acción bloqueada
- **Dependencia:** Áreas que deben desbloquear; decisión del Gerente
- **Indicador de resultado:** N.º de acciones atoradas con causa identificada
- **Bloque(s) de agenda:** B12 · **Tratamiento:** Mantener

### #30 · Insumos de la Revisión Ejecutiva Mensual

- **Categoría:** B · `analisis_recurrente` (+D) · pilar de referencia: Análisis de Datos
- **Objetivo:** Preparar el material para los 9 puntos de la Revisión Ejecutiva Mensual, incluidas las acciones correctivas y los apoyos requeridos.
- **Frecuencia:** Mensual
- **Día o ventana:** Día 4 de cada mes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (presenta a Gerencia Sr.)
- **Entrada:** Herramientas vivas (Revisión Diaria, Comercial, Tráfico, Demanda, Acciones), comparativo contra año anterior (D1) y retro del mes anterior
- **Herramienta:** Master Dashboard / Acciones (registro unificado) / Deck de Insights
- **Entregable:** Material de los 9 puntos de la Revisión Ejecutiva, armado desde las herramientas (sin reconstruir reportes)
- **Decisión que habilita:** Qué mensajes, desviaciones y apoyos presenta el Gerente a Gerencia Sr.
- **Dependencia:** Cierre comercial del mes; D1 (YoY)
- **Indicador de resultado:** Material entregado antes del cierre comercial
- **Bloque(s) de agenda:** B14 · **Tratamiento:** Mantener

### #31 · Retro mensual de acciones e impacto

- **Categoría:** B · `analisis_recurrente` · pilar de referencia: Análisis de Datos
- **Objetivo:** Evaluar el impacto acumulado de las acciones del mes en ventas y conversión y documentar aprendizajes, sobre el mismo registro de acciones.
- **Frecuencia:** Mensual
- **Día o ventana:** Último viernes del mes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente
- **Entrada:** Acciones (impacto estimado y logrado, resultado observado), ventas y conversión del mes
- **Herramienta:** Acciones (registro unificado) / Deck de Insights (PPT Vivo)
- **Entregable:** Resultados, aprendizajes y acciones a continuar o descartar
- **Decisión que habilita:** Qué acciones se repiten, se escalan o se descartan el mes siguiente
- **Dependencia:** Acciones del mes con resultado capturado
- **Indicador de resultado:** % de acciones implementadas con impacto medido
- **Bloque(s) de agenda:** B13 · **Tratamiento:** Mantener

### #32 · Ronda visual Web/App (banners, precios y promociones vigentes)

- **Categoría:** A · `control_fijo` · pilar de referencia: Optimización UX
- **Objetivo:** Recorrer Web y App como cliente: banners vigentes, precios, promociones, buscador y checkout. Lo caído, vencido o incorrecto se levanta como ticket o se escala. Se ejecuta dentro del control diario (A1).
- **Frecuencia:** Diaria
- **Día o ventana:** Todos los días 9:30 · un único bloque
- **Duración:** 10 min dentro del control diario (valor del modelo vigente)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (decide excepciones críticas); TI, Precios, Abasto y Pagos solo cuando se escala una incidencia
- **Entrada:** Revisión Diaria (venta de ayer contra el plan, pacing), alertas de Tráfico y Conversión, bandeja Nivel 1 y navegación manual de Web y App
- **Herramienta:** Navegación manual Web/App / Bandeja de tickets
- **Entregable:** Hallazgos visuales del día dentro del registro de excepciones
- **Decisión que habilita:** Qué hallazgo visual se levanta como ticket y cuál se escala
- **Dependencia:** Datos de ayer cargados en las herramientas; acceso a Web y App; canal de escalamiento (Slack o correo); SLA con las áreas dueñas (por acordar)
- **Indicador de resultado:** % de hallazgos visuales corregidos en 24 h
- **Bloque(s) de agenda:** A1 · **Tratamiento:** Consolidar

### #33 · Bandeja de tickets Nivel 1 y escalamiento P0/P1

- **Categoría:** A · `control_fijo` (+E) · pilar de referencia: Análisis de Datos
- **Objetivo:** Levantar y dar seguimiento a tickets operativos, negados e incidencias; filtrar lo menor y escalar de inmediato los bloqueos críticos (P0/P1). La parte diaria se ejecuta en el control diario (A1); el viernes se hace el corte de abiertos y vencidos (A5).
- **Frecuencia:** Diaria / Semanal
- **Día o ventana:** Todos los días 9:30 · un único bloque + Viernes
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Gerente (decide excepciones críticas); TI, Precios, Abasto y Pagos solo cuando se escala una incidencia
- **Entrada:** Revisión Diaria (venta de ayer contra el plan, pacing), alertas de Tráfico y Conversión, bandeja Nivel 1 y navegación manual de Web y App
- **Herramienta:** Bandeja de tickets / Notificación Directa (Slack / Correo)
- **Entregable:** Diario: tickets y escalamientos dentro del control diario. Viernes: corte de tickets abiertos, vencidos y escalados
- **Decisión que habilita:** Qué incidencias vencidas necesitan que el Gerente destrabe con el área dueña
- **Dependencia:** Datos de ayer cargados en las herramientas; acceso a Web y App; canal de escalamiento (Slack o correo); SLA con las áreas dueñas (por acordar)
- **Indicador de resultado:** Tickets abiertos y vencidos; tiempo de escalamiento de P0/P1
- **Bloque(s) de agenda:** A1, A5 · **Tratamiento:** Dividir

### #34 · Altas y correcciones de catálogo (solicitud al área dueña y validación de publicación)

- **Categoría:** E · `dependencias_externas` · pilar de referencia: Catálogo y Contenido
- **Objetivo:** Canalizar a las áreas dueñas (Catálogo/Contenido, Precios) la corrección de lo detectado, con evidencia y fecha compromiso (E1), y validar que quedó publicado (E2). El Analista no da de alta ni corrige: no es dueño de precios, inventario ni de la ejecución comercial.
- **Frecuencia:** Semanal
- **Día o ventana:** Miércoles (después de la detección) + Jueves
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Catálogo y Contenido y Precios (áreas dueñas)
- **Entrada:** Lista de errores de B8 y búsquedas sin resultado de B18
- **Herramienta:** Gestor de catálogo / Bandeja de tickets
- **Entregable:** Solicitudes registradas como ticket con área dueña y fecha compromiso (miércoles) y confirmación de publicación o reapertura (jueves)
- **Decisión que habilita:** Prioridad y área dueña de cada corrección; si lo publicado es correcto o se reabre
- **Dependencia:** SLA con Catálogo y Precios (por acordar); la corrección la ejecuta el área dueña, no el Analista
- **Indicador de resultado:** Altas y correcciones cerradas / detectadas
- **Bloque(s) de agenda:** E1, E2 · **Tratamiento:** Dividir

### #35 · Validación de etiquetado GTM/GA4

- **Categoría:** A · `control_fijo` (+D) · pilar de referencia: Análisis de Datos
- **Objetivo:** Verificar que los eventos clave (vista de producto, carrito, checkout, pedido) y las campañas lleguen bien a GA4. Una ruptura de medición se escala al Gerente y a TI.
- **Frecuencia:** Semanal
- **Día o ventana:** Jueves + después de cada despliegue
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** TI (corrige código o GTM); Gerente (recibe la ruptura de medición)
- **Entrada:** GTM Preview, GA4 DebugView y Tráfico y Conversión
- **Herramienta:** GTM Preview / GA4 DebugView / Tráfico y Conversión
- **Entregable:** Resultado de la validación de eventos clave (vista de producto, carrito, checkout, pedido) y campañas; ruptura de medición escalada
- **Decisión que habilita:** Si la medición es confiable para decidir esa semana o si se escala a TI
- **Dependencia:** Aviso de despliegues de TI; accesos a GTM y GA4
- **Indicador de resultado:** % de eventos clave llegando correctamente
- **Bloque(s) de agenda:** A4 · **Tratamiento:** Mantener

### #36 · Auditoría de calidad de llamadas

- **Categoría:** B · `analisis_recurrente` (+E) · pilar de referencia: Optimización UX
- **Objetivo:** Escuchar una muestra de 5 grabaciones y calificar guion, trato, datos del cliente, cierre y venta perdida. Los hallazgos van al líder del canal y al scorecard mensual.
- **Frecuencia:** Quincenal
- **Día o ventana:** Lunes, semanas 2 y 4
- **Duración:** Por estimar (pendiente de medición en P1.2)
- **Responsable:** Analista
- **Participantes o áreas involucradas:** Líder del canal de llamadas (recibe los hallazgos); Gerente
- **Entrada:** Muestra de 5 grabaciones y guion de evaluación
- **Herramienta:** Grabaciones de llamadas / Guion de evaluación
- **Entregable:** Calificación de la muestra y hallazgos para el líder del canal
- **Decisión que habilita:** Qué mejora de guion, trato o cierre se acuerda con el líder del canal
- **Dependencia:** Acceso a grabaciones; el líder del canal ejecuta mejoras
- **Indicador de resultado:** Calificación promedio de calidad y % de llamadas con venta perdida
- **Bloque(s) de agenda:** B15 · **Tratamiento:** Mantener

## 3. Los 34 bloques de agenda

| Bloque | Nombre | Cat. | Frecuencia | Día o ventana | Entregable | Actividades que cubre |
|---|---|---|---|---|---|---|
| A1 | Control diario obligatorio (excepciones, 15–20 min) | A+E | Diaria | Todos los días 9:30 · un único bloque | Registro diario de excepciones: desviaciones relevantes, incidencias y negados, acciones registradas o actualizadas y escalamientos P0/P1 realizados al momento | #27, #32, #33, #1, #11, #8 |
| A2 | Cierre semanal: venta vs. meta y continuidad de canales | A | Semanal | Lunes | Desviaciones y alertas priorizadas (entregable del lunes) | #1 |
| A3 | Pruebas semanales de canales asistidos (llamadas y WhatsApp) | A+E | Semanal | Lunes (+ alerta inmediata si falla) | Resultado de las pruebas de llamadas y WhatsApp; alerta inmediata si algo falla | #7 |
| A4 | Validación de etiquetado GTM/GA4 (semanal y tras cada despliegue) | A+D | Semanal | Jueves + después de cada despliegue | Resultado de la validación de eventos clave (vista de producto, carrito, checkout, pedido) y campañas; ruptura de medición escalada | #35 |
| A5 | Corte semanal de tickets Nivel 1 y escalamientos | A+E | Semanal | Viernes | Corte semanal de tickets abiertos, vencidos y escalados | #33 |
| B1 | Variación semanal de demanda por canal propio | B | Semanal | Lunes | Alertas de demanda por canal propio, dentro del entregable del lunes (Desviaciones y alertas priorizadas) | #23 |
| B2 | Tráfico y conversión semanal: desviaciones y oportunidades | B+E | Semanal | Martes | Diagnóstico inicial de oportunidades (entregable del martes) | #2, #4, #20 |
| B3 | Evaluación semanal de abandono de carrito y checkout | B+E | Semanal | Martes | Tendencia de abandono, patrones y propuesta de rescate, dentro del entregable del martes | #11 |
| B4 | Evaluación quincenal de banners y campañas | B+E | Quincenal | Martes, semanas 1 y 3 | Recomendación por campaña: escalar, ajustar o pausar | #15 |
| B5 | Investigación quincenal de causas de conversión | B | Quincenal | Jueves, semanas 2 y 4 | Fricciones e hipótesis de mejora (entregable del jueves): etapa de fuga, fricciones por dispositivo y causa raíz de productos con alto tráfico y bajo CR | #10, #12, #20 |
| B6 | Comportamiento por segmento (nuevos y recurrentes) | B+E | Quincenal | Martes, semanas 2 y 4 | Variaciones de interés por segmento con recomendación para CRM | #22 |
| B7 | Análisis semanal de ventas por categoría, producto y canal | B | Semanal | Miércoles | Oportunidades comerciales y correcciones (entregable del miércoles) | #14 |
| B8 | Detección semanal de errores de catálogo, precios y promociones publicados | B+E | Semanal | Miércoles | Lista de errores detectados con evidencia, clasificada por área dueña | #5, #8 |
| B9 | Recomendaciones quincenales de cross-selling | B | Quincenal | Miércoles, semanas 2 y 4 | Parejas de productos con mayor potencial para elevar ticket y UPT | #18 |
| B10 | Productos estrella vs. ancla y retención | B | Mensual | Miércoles de la semana 2 | Ranking de productos que sostienen la meta y de los que generan recompra | #16 |
| B11 | Seguimiento semanal de acciones y evaluación de resultados inmediatos | B | Semanal | Viernes (30 min) | Cierre y prioridades de la siguiente semana: acciones implementadas, pendientes y nuevas prioridades (entregable del viernes) | #28 |
| B12 | Checkpoint quincenal de bloqueos y decisiones | B | Quincenal | Viernes, semanas 2 y 4 | Causa, responsable y decisión correctiva de cada acción bloqueada o desviación (continuar, corregir, escalar o descartar) | #29 |
| B13 | Retro mensual de impacto acumulado y aprendizajes | B | Mensual | Último viernes del mes | Resultados, aprendizajes y acciones a continuar o descartar (impacto acumulado en ventas y conversión) | #31 |
| B14 | Insumos de la Revisión Ejecutiva Mensual | B+D | Mensual | Día 4 de cada mes | Material de los 9 puntos de la Revisión Ejecutiva, armado desde las herramientas (sin reconstruir reportes) | #30 |
| B15 | Auditoría quincenal de calidad de llamadas (muestra de grabaciones) | B+E | Quincenal | Lunes, semanas 2 y 4 | Calificación de la muestra y hallazgos para el líder del canal | #36 |
| B16 | Scorecard mensual de canales asistidos y acuerdos | B+E | Mensual | Último lunes del mes | Scorecard mensual consolidado y acuerdos con los responsables de los canales | #7 |
| B17 | Insights de comportamiento (Microsoft Clarity) | B | Mensual | Jueves de la semana 3 | Hallazgos de usabilidad con propuesta de mejora | #13 |
| B18 | Auditoría quincenal de búsquedas sin resultado | B+E | Quincenal | Jueves, semanas 1 y 3 | Lista priorizada de búsquedas sin resultado con propuesta de sinónimo o producto | #6 |
| C0 | Prioridades dinámicas y mejora (capacidad reservada) | C | Semanal | Prioridades definidas el lunes con el Gerente; se atienden durante la semana | Investigación o mejora cerrada: hallazgo, recomendación y decisión (ejecutar por el área dueña, posponer o descartar) | Nuevo |
| C1 | Alertas de competencia (envío gratis / promociones) | C+E | Inmediata | Ad hoc (se registra en el cierre semanal del viernes) | Alerta con evidencia y propuesta de respuesta | #25 |
| C2 | Bundling para catálogo estancado (+90 días) | C+E | Mensual | Miércoles de la semana 4, cuando haya inventario estancado priorizado | Propuesta de bundles para inventario estancado | #19 |
| C3 | Análisis de tendencias de búsqueda | C | Mensual | Primer lunes del mes | Oportunidades de categorías con demanda creciente | #21 |
| C4 | Benchmark de precios, envíos y beneficios de la competencia | C+E | Quincenal / Mensual | Miércoles, semanas 2 y 4 (ligero) · último miércoles (profundo) | Comparativo con recomendaciones para Precios (versión ligera quincenal, profunda mensual) | #24 |
| C5 | Monitoreo de funcionalidades tecnológicas de la competencia | C+E | Mensual | Jueves de la semana 4 | Funcionalidades evaluadas con propuesta para el roadmap | #26 |
| D1 | Comparativo contra año anterior (YoY) — automatizable | D | Mensual | Día 3 de cada mes | Comparativo YoY generado por el tablero; el Analista solo valida y comenta | #3 |
| D2 | Share y contribución al segmento — automatizable | D | Mensual | Miércoles de la semana 2 (antes día 12) | Share y contribución por segmento generados por la herramienta; el Analista valida | #17 |
| D3 | Validación de indexación SEO (Search Console) — automatizable | D+E | Mensual | Jueves de la semana 3 | Reporte de páginas nuevas indexadas, generado por la herramienta o alerta; el Analista revisa excepciones | #9 |
| E1 | Solicitud de corrección de catálogo y precios | E | Semanal | Miércoles (después de la detección) | Solicitudes registradas como ticket, con evidencia, área dueña responsable y fecha compromiso | #34 |
| E2 | Validación de publicación de correcciones | E | Semanal | Jueves | Confirmación de publicación correcta o reapertura del ticket | #34 |

Cada bloque tiene su propia ficha de 14 campos en el portal (clic en el bloque dentro de la agenda).
