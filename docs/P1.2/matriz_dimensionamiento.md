# P1.2 · Matriz de dimensionamiento de las 36 actividades

Generada desde el modelo de `index.html` con los supuestos por defecto (escenario base). Todas las horas son **estimaciones iniciales por tamaño** salvo A1 y B11 (documentadas). Ningún tiempo es una medición real.

- **Frecuencia:** periodicidades del bloque. **Ejec./sem:** ejecuciones por semana (ejecuciones al año ÷ 52).
- **h/sem:** horas efectivas semanales asignadas a la actividad; el tiempo de un bloque compartido se reparte a partes iguales y se cuenta una sola vez (la suma de las 36 es igual a la suma de los bloques).
- **Espera/terceros:** no se suman a las horas del Analista; requieren medición.

| # | ID | Actividad | Cat. | Frecuencia | Bloque(s) | Ejec./sem | h/sem | Prep · Anál. · Doc. · Seg. (min/sem) | Base | Responsable | Entregable | Espera y terceros | Automatización | Prioridad |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | AN-01 | Monitoreo ritmo de venta vs. Meta Mensual | A | Diaria + Semanal | A1, A2 (compartido) | 6.00 | 0.91 | 8 · 27 · 11 · 8 | Estimación inicial | Analista | Diario: excepciones de venta dentro del registro del control diario. Lunes: Desviaciones y alertas priorizadas | Requiere medición | No evaluada | Crítica |
| 2 | AN-02 | Insights accionables de canales y funnel | B | Semanal | B2 (compartido) | 1.00 | 0.42 | 4 · 13 · 5 · 4 | Estimación inicial | Analista | Diagnóstico inicial de oportunidades (martes) | Requiere medición | No evaluada | Alta |
| 3 | AN-03 | Reporte comparativo contra año anterior (YoY) | D | Mensual | D1 | 0.23 | 0.08 | 1 · 2 · 1 · 1 | Estimación inicial | Analista | Comparativo YoY generado por el tablero; el Analista solo valida y comenta | No aplica | alta | Baja |
| 4 | AN-04 | Fuentes de tráfico y conversión (Calidad vs. Basura) | B | Semanal | B2 (compartido) | 1.00 | 0.42 | 4 · 13 · 5 · 4 | Estimación inicial | Analista | Diagnóstico inicial de oportunidades (calidad de fuentes) | Requiere medición | No evaluada | Alta |
| 5 | AN-05 | Auditoría e interacción de catálogo | B | Semanal | B8 (compartido) | 1.00 | 0.33 | 3 · 10 · 4 · 3 | Estimación inicial | Analista | Lista de errores detectados con evidencia, por área dueña | Requiere medición | No evaluada | Alta |
| 6 | AN-06 | Auditoría de búsquedas sin resultado en buscador | B | Quincenal | B18 | 0.50 | 0.17 | 2 · 5 · 2 · 2 | Estimación inicial | Analista | Lista priorizada de búsquedas sin resultado con propuesta de sinónimo o producto | Requiere medición | No evaluada | Media |
| 7 | AN-07 | Pruebas de canales asistidos (llamadas y WhatsApp) | A | Semanal + Mensual + Eventual | A3, B16 | 1.23 | 0.82 | 7 · 25 · 10 · 7 | Estimación inicial | Analista | Semanal: resultado de las pruebas y alerta inmediata si falla. Mensual: scorecard consolidado y acuerdos con l | Requiere medición | No evaluada | Crítica |
| 8 | AN-08 | Validación de promociones activas y catálogo Top | B | Semanal + Diaria | B8, A1 (compartido) | 6.00 | 0.58 | 5 · 17 · 7 · 5 | Estimación inicial | Analista | Lista de errores de promociones y disponibilidad Top, con evidencia | Requiere medición | No evaluada | Alta |
| 9 | AN-09 | Validación de indexación SEO (Search Console) | D | Mensual | D3 | 0.23 | 0.08 | 1 · 2 · 1 · 1 | Estimación inicial | Analista | Reporte de páginas nuevas indexadas, generado por la herramienta o alerta; el Analista revisa excepciones | Requiere medición | alta | Baja |
| 10 | AN-10 | Análisis de funnel (PDP → Carrito → Checkout) | B | Quincenal | B5 (compartido) | 0.50 | 0.21 | 2 · 6 · 3 · 2 | Estimación inicial | Analista | Fricciones e hipótesis de mejora (etapa de fuga del funnel) | No aplica | No evaluada | Media |
| 11 | AN-11 | Evaluación de abandono de carrito y checkout | B | Semanal + Diaria | B3, A1 (compartido) | 6.00 | 0.91 | 8 · 27 · 11 · 8 | Estimación inicial | Analista | Semanal: tendencia de abandono y propuesta de rescate (dentro del Diagnóstico inicial de oportunidades). Diari | Requiere medición | No evaluada | Alta |
| 12 | AN-12 | Análisis por dispositivo, navegador y canal | B | Quincenal | B5 (compartido) | 0.50 | 0.21 | 2 · 6 · 3 · 2 | Estimación inicial | Analista | Fricciones e hipótesis de mejora (por dispositivo y navegador) | No aplica | No evaluada | Media |
| 13 | AN-13 | Insights de comportamiento (Microsoft Clarity) | B | Mensual | B17 | 0.23 | 0.15 | 1 · 5 · 2 · 1 | Estimación inicial | Analista | Hallazgos de usabilidad con propuesta de mejora | No aplica | No evaluada | Media |
| 14 | AN-14 | Análisis de ventas por categoría, producto y canal | B | Semanal | B7 | 1.00 | 1.25 | 11 · 38 · 15 · 11 | Estimación inicial | Analista | Oportunidades comerciales y correcciones (entregable del miércoles) | No aplica | No evaluada | Alta |
| 15 | AN-15 | Evaluación de desempeño de banners y campañas | B | Quincenal | B4 | 0.50 | 0.33 | 3 · 10 · 4 · 3 | Estimación inicial | Analista | Recomendación por campaña: escalar, ajustar o pausar | Requiere medición | No evaluada | Media |
| 16 | AN-16 | Productos estrella vs. ancla y retención | B | Mensual | B10 | 0.23 | 0.15 | 1 · 5 · 2 · 1 | Estimación inicial | Analista | Ranking de productos que sostienen la meta y de los que generan recompra | No aplica | No evaluada | Media |
| 17 | AN-17 | Análisis de share y contribución al segmento | D | Mensual | D2 | 0.23 | 0.08 | 1 · 2 · 1 · 1 | Estimación inicial | Analista | Share y contribución por segmento generados por la herramienta; el Analista valida | No aplica | alta | Baja |
| 18 | AN-18 | Recomendaciones de Cross-selling | B | Quincenal | B9 | 0.50 | 0.33 | 3 · 10 · 4 · 3 | Estimación inicial | Analista | Parejas de productos con mayor potencial para elevar ticket y UPT | No aplica | No evaluada | Media |
| 19 | AN-19 | Bundling para catálogo estancado (+90 días) | C | Mensual | C2 | 0.23 | 0.15 | 1 · 5 · 2 · 1 | Estimación inicial | Analista | Propuesta de bundles para inventario estancado | Requiere medición | No evaluada | Dinámica |
| 20 | AN-20 | Monitoreo productos con alto tráfico y bajo CR | B | Semanal + Quincenal | B2, B5 (compartido) | 1.50 | 0.63 | 6 · 19 · 8 · 6 | Estimación inicial | Analista | Semanal: productos señalados en el Diagnóstico inicial de oportunidades. Quincenal: causa raíz dentro de Fricc | Requiere medición | No evaluada | Alta |
| 21 | AN-21 | Análisis de tendencias de búsqueda | C | Mensual | C3 | 0.23 | 0.15 | 1 · 5 · 2 · 1 | Estimación inicial | Analista | Oportunidades de categorías con demanda creciente | No aplica | No evaluada | Dinámica |
| 22 | AN-22 | Evaluación comportamiento por segmento | B | Quincenal | B6 | 0.50 | 0.33 | 3 · 10 · 4 · 3 | Estimación inicial | Analista | Variaciones de interés por segmento con recomendación para CRM | Requiere medición | No evaluada | Media |
| 23 | AN-23 | Variación de demanda por canal propio | B | Semanal | B1 | 1.00 | 0.33 | 3 · 10 · 4 · 3 | Estimación inicial | Analista | Alertas de demanda por canal propio, dentro del entregable del lunes (Desviaciones y alertas priorizadas) | No aplica | No evaluada | Alta |
| 24 | AN-24 | Benchmarking precios, envíos y beneficios rivales | C | Quincenal + Mensual | C4 | 0.73 | 0.46 | 4 · 14 · 5 · 4 | Estimación inicial | Analista | Comparativo con recomendaciones para Precios (versión ligera quincenal, profunda mensual) | Requiere medición | No evaluada | Dinámica |
| 25 | AN-25 | Alertas de competencia (envío gratis / promos) | C | Eventual | C1 | — | — | — | Requiere medición | Analista | Alerta con evidencia y propuesta de respuesta | Requiere medición | No evaluada | Dinámica |
| 26 | AN-26 | Monitoreo funcionalidades tech de competencia | C | Mensual | C5 | 0.23 | 0.08 | 1 · 2 · 1 · 1 | Estimación inicial | Analista | Funcionalidades evaluadas con propuesta para el roadmap | Requiere medición | No evaluada | Dinámica |
| 27 | AN-27 | Pulso diario: venta, alertas y salud del sitio | A | Diaria | A1 (compartido) | 5.00 | 0.24 | 2 · 7 · 3 · 2 | Documentado | Analista | Registro diario de excepciones, acciones registradas o actualizadas y escalamientos P0/P1 | Requiere medición | No evaluada | Crítica |
| 28 | AN-28 | Cierre semanal de acciones | B | Semanal | B11 | 1.00 | 0.50 | 5 · 15 · 6 · 5 | Documentado | Analista | Cierre y prioridades de la siguiente semana: acciones implementadas, pendientes y nuevas prioridades | No aplica | No evaluada | Alta |
| 29 | AN-29 | Checkpoint quincenal de insights y acciones | B | Quincenal | B12 | 0.50 | 0.33 | 3 · 10 · 4 · 3 | Estimación inicial | Analista | Causa, responsable y decisión correctiva (continuar, corregir, escalar o descartar) | No aplica | No evaluada | Media |
| 30 | AN-30 | Insumos de la Revisión Ejecutiva Mensual | B | Mensual | B14 | 0.23 | 0.29 | 3 · 9 · 3 · 3 | Estimación inicial | Analista | Material de los 9 puntos de la Revisión Ejecutiva, armado desde las herramientas (sin reconstruir reportes) | No aplica | media | Media |
| 31 | AN-31 | Retro mensual de acciones e impacto | B | Mensual | B13 | 0.23 | 0.29 | 3 · 9 · 3 · 3 | Estimación inicial | Analista | Resultados, aprendizajes y acciones a continuar o descartar | No aplica | No evaluada | Media |
| 32 | AN-32 | Ronda visual Web/App (banners, precios y promociones vigentes) | A | Diaria | A1 (compartido) | 5.00 | 0.24 | 2 · 7 · 3 · 2 | Documentado | Analista | Hallazgos visuales del día dentro del registro de excepciones | Requiere medición | No evaluada | Crítica |
| 33 | AN-33 | Bandeja de tickets Nivel 1 y escalamiento P0/P1 | A | Diaria + Semanal | A1, A5 (compartido) | 6.00 | 0.58 | 5 · 17 · 7 · 5 | Estimación inicial | Analista | Diario: tickets y escalamientos dentro del control diario. Viernes: corte de tickets abiertos, vencidos y esca | Requiere medición | No evaluada | Crítica |
| 34 | AN-34 | Altas y correcciones de catálogo (solicitud al área dueña y validación de publicación) | E | Semanal | E1, E2 | 2.00 | 0.67 | 6 · 20 · 8 · 6 | Estimación inicial | Analista | Solicitudes registradas como ticket con área dueña y fecha compromiso (miércoles) y confirmación de publicació | Requiere medición | No evaluada | Alta |
| 35 | AN-35 | Validación de etiquetado GTM/GA4 | A | Semanal + Eventual | A4 | 1.00 | 0.33 | 3 · 10 · 4 · 3 | Estimación inicial | Analista | Resultado de la validación de eventos clave (vista de producto, carrito, checkout, pedido) y campañas; ruptura | No aplica | media | Crítica |
| 36 | AN-36 | Auditoría de calidad de llamadas | B | Quincenal | B15 | 0.50 | 0.63 | 6 · 19 · 8 · 6 | Estimación inicial | Analista | Calificación de la muestra y hallazgos para el líder del canal | Requiere medición | No evaluada | Media |

**Total de las 36 actividades: 13.65 h/semana** (igual a la suma de los 34 bloques, sin doble contabilización).

## Bloques (unidad de cálculo)

| Bloque | Nombre | Cat. | Actividades | Ejecuciones | Minutos por ejecución | Base | h/sem | Criterio |
|---|---|---|---|---|---|---|---|---|
| A1 | Control diario obligatorio (excepciones, 15–20 min) | A | 6 | diaria (documentado: 15–20 min; incluye 10 min de ronda visual) | 17.5 | Documentado | 1.46 | Valor del modelo vigente (punto medio del rango). |
| A2 | Cierre semanal: venta vs. meta y continuidad de canales | A | 1 | semanal | 40 | Estimación inicial | 0.67 | Cierre de la semana con dos tableros y un entregable. |
| A3 | Pruebas semanales de canales asistidos (llamadas y WhatsApp) | A | 1 | semanal + eventual (carga variable; se modela como reserva de contingencias, sin frecuencia inventada) | 40 / — | Estimación inicial | 0.67 | 2 a 3 llamadas de prueba y el flujo de WhatsApp; la alerta inmediata es eventual. |
| A4 | Validación de etiquetado GTM/GA4 (semanal y tras cada despliegue) | A | 1 | semanal + eventual (carga variable; se modela como reserva de contingencias, sin frecuencia inventada) | 20 / — | Estimación inicial | 0.33 | Validación puntual de etiquetas; la validación tras cada despliegue es eventual. |
| A5 | Corte semanal de tickets Nivel 1 y escalamientos | A | 1 | semanal | 20 | Estimación inicial | 0.33 | Corte de la bandeja Nivel 1. |
| B1 | Variación semanal de demanda por canal propio | B | 1 | semanal | 20 | Estimación inicial | 0.33 | Lectura de un tablero (Demanda). |
| B2 | Tráfico y conversión semanal: desviaciones y oportunidades | B | 3 | semanal | 75 | Estimación inicial | 1.25 | Reúne tres actividades originales sobre tráfico y conversión. |
| B3 | Evaluación semanal de abandono de carrito y checkout | B | 1 | semanal | 40 | Estimación inicial | 0.67 | Abandono de carrito y checkout. |
| B4 | Evaluación quincenal de banners y campañas | B | 1 | quincenal | 40 | Estimación inicial | 0.33 | Evaluación de banners y campañas. |
| B5 | Investigación quincenal de causas de conversión | B | 3 | quincenal | 75 | Estimación inicial | 0.63 | Reúne tres investigaciones de causas de conversión. |
| B6 | Comportamiento por segmento (nuevos y recurrentes) | B | 1 | quincenal | 40 | Estimación inicial | 0.33 | Comparación entre nuevos y recurrentes. |
| B7 | Análisis semanal de ventas por categoría, producto y canal | B | 1 | semanal | 75 | Estimación inicial | 1.25 | Cruce de categoría, producto y canal. |
| B8 | Detección semanal de errores de catálogo, precios y promociones publicados | B | 2 | semanal | 40 | Estimación inicial | 0.67 | Revisión de catálogo, precios y promociones. |
| B9 | Recomendaciones quincenales de cross-selling | B | 1 | quincenal | 40 | Estimación inicial | 0.33 | Recomendaciones de cross-selling. |
| B10 | Productos estrella vs. ancla y retención | B | 1 | mensual | 40 | Estimación inicial | 0.15 | Productos estrella contra ancla. |
| B11 | Seguimiento semanal de acciones y evaluación de resultados inmediatos | B | 1 | semanal (documentado: 30 min) | 30 | Documentado | 0.50 | Valor del modelo vigente. |
| B12 | Checkpoint quincenal de bloqueos y decisiones | B | 1 | quincenal | 40 | Estimación inicial | 0.33 | Checkpoint de bloqueos y decisiones. |
| B13 | Retro mensual de impacto acumulado y aprendizajes | B | 1 | mensual | 75 | Estimación inicial | 0.29 | Retro de impacto acumulado. |
| B14 | Insumos de la Revisión Ejecutiva Mensual | B | 1 | mensual | 75 | Estimación inicial | 0.29 | Insumos de la Revisión Ejecutiva. |
| B15 | Auditoría quincenal de calidad de llamadas (muestra de grabaciones) | B | 1 | quincenal | 75 | Estimación inicial | 0.63 | Escucha de una muestra de grabaciones. |
| B16 | Scorecard mensual de canales asistidos y acuerdos | B | 1 | mensual | 40 | Estimación inicial | 0.15 | Consolidación del scorecard de canales asistidos. |
| B17 | Insights de comportamiento (Microsoft Clarity) | B | 1 | mensual | 40 | Estimación inicial | 0.15 | Lectura de sesiones y mapas de Clarity. |
| B18 | Auditoría quincenal de búsquedas sin resultado | B | 1 | quincenal | 20 | Estimación inicial | 0.17 | Auditoría de búsquedas sin resultado. |
| C0 | Prioridades dinámicas y mejora (capacidad reservada) | C | 0 | reserva | — | No aplica (reserva) | — | Capacidad reservada para prioridades dinámicas: no es demanda programada. |
| C1 | Alertas de competencia (envío gratis / promociones) | C | 1 | eventual (carga variable; se modela como reserva de contingencias, sin frecuencia inventada) | — | Requiere medición (eventual) | 0.00 | Alerta inmediata cuando ocurre; sin frecuencia fija. |
| C2 | Bundling para catálogo estancado (+90 días) | C | 1 | mensual (solo cuando hay prioridad) | 40 | Estimación inicial | 0.15 | Condicionada a que el Gerente priorice inventario estancado. |
| C3 | Análisis de tendencias de búsqueda | C | 1 | mensual | 40 | Estimación inicial | 0.15 | Tendencias de búsqueda. |
| C4 | Benchmark de precios, envíos y beneficios de la competencia | C | 1 | quincenal (versión ligera) + mensual (versión profunda) | 20 / 75 | Estimación inicial | 0.46 | Dos versiones: ligera quincenal y profunda mensual. |
| C5 | Monitoreo de funcionalidades tecnológicas de la competencia | C | 1 | mensual | 20 | Estimación inicial | 0.08 | Monitoreo de funcionalidades de la competencia. |
| D1 | Comparativo contra año anterior (YoY) — automatizable | D | 1 | mensual | 20 | Estimación inicial | 0.08 | Comparativo anual; candidato a automatización. |
| D2 | Share y contribución al segmento — automatizable | D | 1 | mensual | 20 | Estimación inicial | 0.08 | Share y contribución; candidato a automatización. |
| D3 | Validación de indexación SEO (Search Console) — automatizable | D | 1 | mensual | 20 | Estimación inicial | 0.08 | Indexación SEO; candidato a automatización. |
| E1 | Solicitud de corrección de catálogo y precios | E | 1 | semanal | 20 | Estimación inicial | 0.33 | Registrar la solicitud con evidencia; la corrección la ejecuta el área dueña. |
| E2 | Validación de publicación de correcciones | E | 1 | semanal | 20 | Estimación inicial | 0.33 | Validar la publicación; la corrección la ejecuta el área dueña. |
