# Propuesta: revisiones de arranque derivadas de los perfiles del Gerente y del Analista

**Estado: propuesta por validar; decisiones del propietario aplicadas en el portal (ver sección 9).** No modifica ninguna tarea, título, bloque ni tarjeta del portal. No propone duraciones ni capacidades: cualquier tiempo se mide en «Carga y Capacidad». Lo único que sí propone corregir son las **inconsistencias** de la sección 6.

## 1. Cómo se construyó

Se leyeron, tal como están en el portal: los 3 objetivos, los 4 canales, los 4 pilares (17 responsabilidades), los 3 clústeres del Hub con sus áreas, las matrices de responsabilidades (14), autoridad (12) y fuentes de verdad (9), las 6 reglas «no podrá», el diagnóstico en 4 dimensiones, la rendición de cuentas (8 campos), los 36 indicadores, el playbook de crisis (12 escenarios), las 36 actividades y los 34 bloques del Analista, y las 22 tarjetas del Gerente.

## 2. Marco que usa toda revisión

| Eje | Contenido (del portal) |
|---|---|
| Objetivos | **V** Vender · **M** Mejorar la venta · **P** Prevenir caídas y recuperar |
| Canales | Web y App (responsabilidad directa) · WhatsApp y Llamadas (comercial / influencia: se **solicitan acciones** al responsable operativo) |
| Pilares | **A** Dirección comercial, crecimiento y conversión · **B** Orquestación operativa y continuidad comercial · **C** Evolución tecnológica, experiencia y SEO · **D** Performance de canales y gobernanza de resultados |
| Clústeres | Comercial (Comercial, MKT Digital, MKT Tradicional, CRM, Lealtad) · Operativo (Planeación, Abasto, Precios, Catálogos, Sucursales) · Producto y Tech (Diseño, UX/UI, TI, Arquitectura, BI, responsables de WhatsApp y Llamadas) |
| Diagnóstico | Toda desviación se analiza en: Demanda · Conversión · Valor por transacción · Continuidad comercial |
| Rendición | Resultado, desviación, causa (confirmada o hipótesis), impacto, acción correctiva, área responsable, fecha compromiso, resultado de la intervención |
| Límites del Gerente | No aprueba precios, inventarios, inversión publicitaria ni arquitectura; no da instrucciones jerárquicas a otras gerencias; no sustituye aprobaciones. Por eso toda respuesta «sí» termina en **decide** (dentro de sus facultades), **solicita/recomienda** al área dueña o **escala**. |

## 3. Qué se propone (y por qué por día)

**Revisión de arranque = una lista corta de preguntas que el especialista se hace antes de empezar el día o el periodo.** Cada pregunta declara objetivo, canal, pilar, fuente de verdad, bloque existente que la alimenta y a quién va el resultado. No crea tareas nuevas: ordena lo que ya está programado y muestra qué falta.

Mi preferencia es **una revisión de arranque cada día** (no solo el lunes), porque cada día tiene un tema distinto y un objetivo dominante distinto; el lunes se amplía a «arranque de semana». El control diario (A1) ya es el arranque del día a día y aquí se conserva tal cual.

Leyenda de las tablas: **Obj** = V/M/P · **Fuente** = fuente de verdad del portal · **Bloque** = bloque del Analista que ya alimenta la pregunta · **«Sí» →** qué se hace con la respuesta.

## 4. Revisiones por cadencia

### 4.1 Diaria (antes de las 10:00)

Base: control diario A1 (8 puntos), AN-27, AN-32, AN-33 y las 4 tarjetas diarias del Gerente.

| # | Pregunta | Obj | Canal | Pilar | Fuente | Bloque | «Sí» → |
|---|---|---|---|---|---|---|---|
| D1 | ¿La venta de ayer va al ritmo del plan, por canal? | V | Todos | A, D | ERP / Revisión Diaria | A1 (punto 1) | Gerente decide si requiere acción hoy |
| D2 | ¿Qué desviaciones se salen de lo normal y en cuál de las 4 dimensiones están? | P | Todos | D | Revisión Diaria | A1 (punto 2) | Se registra en Acciones con responsable |
| D3 | ¿Hay caídas o picos de tráfico y conversión sin explicar? | M, P | Web, App | A, C | GA4 | A1 (punto 3) | Gerente decide con TI/MKT |
| D4 | ¿Web y App están arriba? | P | Web, App | C | Navegación manual | A1 (punto 4), AN-32 | Escala a TI |
| D5 | ¿Se puede comprar y pagar? | P | Web, App | B, C | Sistema transaccional | A1 (punto 5) | P0: escalamiento inmediato (playbook) |
| D6 | ¿Lo publicado (precios, promociones, banners) es lo correcto? | P | Web, App | B | Navegación manual | A1 (punto 6), AN-32 | Solicita a Precios / Catálogo / MKT |
| D7 | ¿Hay incidencias, negados o tickets críticos abiertos? | P | Web, App | B | ERP (inventario) | A1 (punto 7), AN-33 | Gerente escala y retroalimenta a Planeación y Abasto |
| D8 | ¿Qué acciones siguen pendientes o requieren escalar (P0/P1)? | P | Todos | D | Acciones | A1 (punto 8) | Gerente decide y escala |
| D9 | **Nueva, por validar:** ¿hay falla de canalización en WhatsApp o Llamadas? | P | WhatsApp, Llamadas | A (venta asistida) | Responsable operativo del canal | Hoy no hay bloque diario (A3 es semanal) | Gerente solicita acción al responsable operativo (playbook: ambas son P1) |

Observación: los 8 puntos de A1 cubren Web y App, pero **ningún punto del control diario nombra WhatsApp ni Llamadas**; D9 cierra ese hueco con un escenario que el playbook ya define.

### 4.2 Semanal (un arranque por día)

**Lunes: arranque de semana** (objetivo dominante: V, con P de continuidad)

| # | Pregunta | Obj | Canal | Pilar | Fuente | Bloque | «Sí» → |
|---|---|---|---|---|---|---|---|
| L1 | ¿Cerramos la semana contra la meta, por canal? | V | Todos | A, D | ERP / Revisión Diaria | A2 | Gerente fija prioridades comerciales y planes de recuperación |
| L2 | ¿La demanda de algún canal se salió de su patrón o del plan? | V, P | Web, App, WhatsApp, Llamadas | A, B | GA4 / ERP | B1 | Si hay riesgo de inventario, retroalimenta a Abasto y Planeación |
| L3 | ¿Los canales asistidos siguen atendiendo bien? | P | WhatsApp, Llamadas | A (venta asistida) | Pruebas del Analista | A3 | Solicita acción al responsable operativo |
| L4 | **Con Abasto, sin bloque del Analista:** ¿qué productos están negados y cómo van Fill Rate (≥ 95 %) y cancelaciones? | P | Web, App | B (Abasto y demanda) | ERP | A1 punto 7 (diario); no hay bloque semanal | Gerente retroalimenta a Planeación y Abasto |
| L5 | ¿Qué prioridades dinámicas fija para el Analista (C0)? | V, M, P | — | A | — | C0 | Gerente decide |

También pueden tocar el lunes: B15 (quincenal, semanas 2 y 4), C3 (mensual, primer lunes), B16 (mensual, último lunes).

**Martes** (objetivo dominante: M)

| # | Pregunta | Obj | Canal | Pilar | Fuente | Bloque | «Sí» → |
|---|---|---|---|---|---|---|---|
| M1 | ¿Qué se movió en tráfico y campañas, y qué fuentes traen calidad y cuáles basura? | M | Web, App | A, D | GA4 | B2 | MKT Digital y CRM ejecutan; Gerente prioriza |
| M2 | ¿Dónde abandona el cliente en carrito y checkout? | M, P | Web, App | A, C | GA4 / Clarity | B3 | TI (bugs), MKT y CRM (rescate) |
| M3 | ¿Qué del diagnóstico inicial entra al backlog con TI? | M | Web, App | C (roadmap) | — | B2 + B3 → Diagnóstico inicial de oportunidades | Gerente prioriza con TI; MKT/CRM por su lado |
| M4 | ¿Hay incidencias abiertas y entregables UAT por validar? | P | Web, App | C | Proceso de incidencias, UAT y despliegues | **No lo alimenta el Analista** (su corte de tickets es el viernes, A5) | Gerente con TI |

También pueden tocar: B4 (quincenal, semanas 1 y 3), B6 (quincenal, semanas 2 y 4).

**Miércoles** (objetivo dominante: M y P de catálogo y precio)

| # | Pregunta | Obj | Canal | Pilar | Fuente | Bloque | «Sí» → |
|---|---|---|---|---|---|---|---|
| X1 | ¿Qué categorías, productos y canales mueven la venta y el ticket (AOV, UPT, AUR)? | M | Todos | A (categorías, conversión) | ERP | B7 | Gerente decide qué se impulsa; coordina con MKT y CRM |
| X2 | ¿Hay errores de catálogo, de precio o en promociones publicadas? | P | Web, App | B (catálogo, competitividad) | Navegación manual / monitoreo de precios | B8 | Se registra la solicitud (E1) |
| X3 | ¿La solicitud de corrección quedó registrada con evidencia? | P | Web, App | B | Acciones | E1 | Precios / Catálogo / Abasto aprueban y ejecutan (el Analista no) |

También pueden tocar: B9 y C4 versión ligera (quincenal, semanas 2 y 4), B10 y D2 (mensual, semana 2), C2 y C4 versión profunda (mensual, semana 4).

**Jueves** (objetivo dominante: M y P de medición y experiencia)

| # | Pregunta | Obj | Canal | Pilar | Fuente | Bloque | «Sí» → |
|---|---|---|---|---|---|---|---|
| J1 | ¿El etiquetado GTM/GA4 está midiendo bien? | P | Web, App | C (gobernanza de datos) | GA4 / Data Layer | A4 | TI corrige; Gerente prioriza la ruptura |
| J2 | ¿Las correcciones pedidas el miércoles ya se publicaron? | P | Web, App | B | Navegación manual | E2 | Área dueña ejecuta; Gerente destraba |

Lo que además respalda el jueves **según la semana del mes** (calendario real de los bloques):

| Semana del mes | Quincenal | Mensual |
|---|---|---|
| 1 | B18 (búsquedas sin resultado) | — |
| 2 | B5 (funnel: causas de conversión) | — |
| 3 | B18 | B17 (Clarity), D3 (indexación SEO) |
| 4 | B5 | C5 (monitoreo de funcionalidades de la competencia) |

**Viernes: rendición de cuentas** (objetivo dominante: P, y D de gobernanza)

| # | Pregunta | Obj | Canal | Pilar | Fuente | Bloque | «Sí» → |
|---|---|---|---|---|---|---|---|
| F1 | ¿Qué acciones avanzaron, cuáles se bloquearon y qué sigue? | P | Todos | D (rendición) | Acciones | B11 | Gerente confirma prioridades de la semana siguiente |
| F2 | ¿Qué tickets siguen abiertos, vencidos o escalados? | P | Web, App | D | Bandeja Nivel 1 | A5 | Gerente destraba con el área dueña |

También pueden tocar: B12 (quincenal, semanas 2 y 4), B13 (mensual, último viernes).

### 4.3 Quincenal

| Grupo | Pregunta de arranque | Obj | Pilar | Bloque | Tarjeta del Gerente hoy |
|---|---|---|---|---|---|
| Semanas 1 y 3 | ¿Qué campañas se escalan, ajustan o pausan? ¿Qué búsquedas sin resultado piden sinónimos o productos? | M | A, B | B4, B18 | «Campañas y búsquedas sin resultado» (propuesta por validar, sin día) |
| Semanas 2 y 4 | ¿Cómo va la calidad de las llamadas y qué se acuerda con el líder del canal? | P | A (venta asistida) | B15 (lunes) | «Calidad de llamadas y canales asistidos» |
| Semanas 2 y 4 | ¿Qué desviaciones llegan analizadas en las 4 dimensiones y qué acción correctiva toca? | M, P | D | B5 (jueves) | «Diagnóstico de desviaciones en 4 dimensiones» |
| Semanas 2 y 4 | ¿Qué acciones están bloqueadas: continuar, corregir, escalar o descartar? | P | D | B12 (viernes) | «Bloqueos de acciones» |
| Semanas 2 y 4 | ¿Cómo se comportan los segmentos nuevos y recurrentes? ¿Qué cross-selling se recomienda? ¿Cómo está la competencia (versión ligera)? | M | A | B6, B9, C4 ligera | **Sin tarjeta del Gerente** |

### 4.4 Mensual (arranque por semana del mes + Revisión Ejecutiva)

| Semana | Pregunta de arranque | Obj | Pilar | Bloques del Analista | Tarjeta del Gerente hoy |
|---|---|---|---|---|---|
| 1 · Cierre comercial | ¿Cerramos el mes contra presupuesto y contra el año anterior, y qué desviaciones se diagnostican? | V | A, D | C3 (primer lunes), D1 (día 3), B14 (día 4) | «Cierre comercial y resultados por canal» (nombra B14 y D1) |
| 2 · Planeación | ¿Qué productos sostienen la meta, qué share tiene cada segmento, qué categorías y eventos se priorizan? | V, M | A | B10, D2 | «Planeación comercial y eventos» (no nombra B10 ni D2) |
| 3 · Tech y datos | ¿Qué fricciones no muestran los números? ¿Cómo está la indexación, Core Web Vitals, tracking y conciliación? | M, P | C | B17, D3 | «Evolución tecnológica, SEO y datos» (no nombra B17 ni D3) |
| 4 · Gobernanza | ¿Qué impacto acumulado hubo, qué se aprende, qué canales asistidos cumplen? ¿Qué política o SLA se actualiza? | P | B, D | B13, B16, C2, C4 profunda, C5 | «Gobernanza, POL-ECOM, SLA…» (nombra B13 y B16; **C2, C4 y C5 sin receptor**) |
| Cierre | Los 9 puntos de la Revisión Ejecutiva: ventas y presupuesto, canales, impulsores, pérdidas, conversión y ticket, incidencias, roadmap, acciones correctivas, decisiones y apoyos | V, M, P | D | B14, B13, B16 | «Revisión Ejecutiva mensual (9 puntos)» |

### 4.5 Trimestral (estrategia y roadmap)

Las 4 tarjetas trimestrales son del Gerente con TI y la Gerencia Sr.; **ninguna nombra una entrada del Analista**. Preguntas de arranque propuestas, usando solo insumos que ya existen:

| # | Pregunta | Pilar | Insumo existente |
|---|---|---|---|
| T1 | ¿Qué aprendimos en los 3 meses (resultados, aprendizajes, acciones a continuar o descartar)? | D | B13 (retros mensuales) |
| T2 | ¿Qué hizo la competencia en funcionalidades que deba evaluarse en el roadmap? | C | C5 (monitoreo mensual) |
| T3 | ¿Qué iniciativas del backlog son RUN, GROW o TRANSFORM, y en qué orden según los 8 criterios? | C | Tarjetas trimestrales 1 y 2 |
| T4 | ¿Qué avanzó del plan de implementación por fases con las áreas involucradas? | B, D | Tarjeta trimestral 4 |

## 5. Mapa de cobertura (lo que la revisión muestra)

| Hallazgo | Detalle |
|---|---|
| **App** | Se nombra solo en el control diario (AN-27, AN-32, AN-33). En los análisis semanales y quincenales el canal es «por canal» genérico, aunque el portal la define como responsabilidad directa con «medición y evolución». |
| **WhatsApp y Llamadas** | Cubiertos por A3 (semanal), B15 (quincenal) y B16 (mensual), más AN-23 (demanda). **No hay revisión diaria** (propuesta D9). |
| **Mejorar la venta × WhatsApp/Llamadas** | No hay un bloque que lo trate; CRM/Lealtad aparece solo en el clúster Comercial. |
| **Pilar B · Abasto y demanda** | Solo el control diario (negados, A1 punto 7) y B1 (demanda). Fill Rate y cancelaciones no tienen bloque semanal que las produzca. |
| **Pilar C · Gobernanza de datos** | A4 (semanal) y tarjeta diaria de integridad de medición: cubierto. |
| **Pilar D · Rendición de cuentas** | B11 (semanal), B12 (quincenal), B13 (mensual): cubierto. |

## 6. Inconsistencias que sí hay que ajustar

Estas son correcciones de consistencia, no de propósito. Las marcadas **A** son claras; las marcadas **B** requieren decisión del propietario.

| # | Tipo | Inconsistencia | Corrección propuesta |
|---|---|---|---|
| 1 | A | El indicador «Salud de catálogo» (semanal) enlaza a la tarjeta del **viernes**, pero esa tarjeta dice que la detección de catálogo y precios «ya ocurrió el miércoles» (B8 y E1). | Enlazar a la tarjeta del miércoles. |
| 2 | A | «Competitividad de precios» (quincenal) también enlaza a la tarjeta del viernes, por el mismo motivo. | Enlazar a la tarjeta del miércoles. |
| 3 | A | «Búsquedas sin resultado» (quincenal) enlaza a una tarjeta **semanal** (viernes), existiendo la tarjeta quincenal «Campañas y búsquedas sin resultado». | Enlazar a la tarjeta quincenal. |
| 4 | A | «Desempeño de campañas» (quincenal) enlaza a una tarjeta **semanal** (miércoles), existiendo la tarjeta quincenal anterior. | Enlazar a la tarjeta quincenal. |
| 5 | B | «Salud SEO» se define como **semanal**, pero la validación de indexación (AN-09, D3) es **mensual**. | Decidir cuál es correcta; ajustar el indicador o el bloque. |
| 6 | B | Lunes: la tarjeta del Gerente describe negados, inventario y Fill Rate como si salieran del entregable del Analista; no hay bloque del lunes que los produzca. | Redactar que provienen de Abasto / ERP, no del Analista. |
| 7 | B | Martes: la tarjeta revisa incidencias abiertas, pero el corte de tickets del Analista (A5) es el viernes. | Aclarar que las incidencias del martes vienen de TI. |
| 8 | B | Jueves: la tarjeta dice «SEO, Clarity y embudo», pero SEO y Clarity solo ocurren en la semana 3, el embudo en las semanas 2 y 4 y búsquedas sin resultado en las semanas 1 y 3. | Reflejar en el texto qué toca cada semana (tabla de 4.2). |
| 9 | B | Siete bloques del Analista sin receptor nombrado: B6, B9, C4 ligera, C3, C2, C4 profunda, C5 (y B10, D2, B17, D3 solo por tema). | Para cada uno: asignarlo a una tarjeta existente o declararlo «solo del Analista». |
| 10 | B | «Uptime ≥ 99.9 %» no tiene fuente de verdad definida (la ronda visual solo verifica lo visible). | Definir la fuente en la matriz de fuentes de verdad. |
| 11 | B | La etiqueta de Responsabilidades decía 15 y hay 14 filas. | Confirmar si falta una. |

## 7. Qué NO se propone

No se cambian títulos, tareas ni orden; no se agregan bloques; no se asignan duraciones; no se mueve ninguna actividad de día. Las preguntas de la sección 4 son una **lectura ordenada** de lo ya programado, y D9, L4 y M4 son las únicas que señalan algo que hoy no tiene bloque.

## 8. Decisiones que necesito del propietario

1. ¿Se adopta la revisión de arranque **por día** (mi preferencia) o solo por semana?
2. ¿Se corrigen ya las inconsistencias **A** (1 a 4)?
3. Para cada inconsistencia **B** (5 a 11): qué lado se corrige.
4. ¿Se agrega D9 (falla de canalización en WhatsApp y Llamadas) al control diario?
5. ¿Dónde se muestran estas revisiones en el portal? (por ejemplo, como un bloque «Antes de empezar» al inicio de cada fila de la cadencia, o como una pestaña aparte).

## 9. Decisiones del propietario y qué se aplicó

1. Revisión de arranque **por día**: aplicada como «Antes de empezar» al inicio de cada fila de la cadencia (39 preguntas), abierta en la vista Completo y cerrada en Resumido. Cada pregunta enlaza a su bloque.
2. Inconsistencias 1 a 4: «Salud de catálogo» y «Competitividad de precios» enlazan al miércoles; «Búsquedas sin resultado» y «Desempeño de campañas» a la tarjeta quincenal.
3. Inconsistencias 5 a 10 (criterio del asistente): «Salud SEO» pasa a mensual (como su bloque D3); textos del lunes, martes y jueves aclaran qué viene del Analista; los bloques B6, B9 y C4 ligera se nombran en la tarjeta del miércoles, B10, D2 y C3 en la de planeación, B17, D3 y C5 en la de tecnología, C4 en la de gobernanza y C2 se declara «solo del Analista con Abasto, Catálogo y MKT Digital»; «Disponibilidad (Uptime)» entra a las fuentes de verdad como «Por definir con TI».
4. D9 (falla de canalización en WhatsApp y Llamadas): se muestra como pregunta «Por validar» en el arranque diario; **no se agregó a los 8 puntos documentados del control diario** (15–20 min).
5. Pendiente del propietario: la inconsistencia 11 (14 vs. 15 filas de Responsabilidades) y confirmar si D9 pasa al control diario.

---
**Actualización:** el propietario aprobó las propuestas del especialista. Quedaron aplicadas en el portal dentro de Cadencia y Roadmap (C5 a la semana 3; panorama completo del lunes; cierre del ciclo el viernes; Revisión Ejecutiva y trimestral con ancla propuesta; «Salud SEO» y «Uptime» sin cambios no documentados). Los pendientes del propietario están en Cadencia y Roadmap → «Pendientes del propietario y cobertura».

**Indicadores:** el propietario aprobó los indicadores asignados a los rituales; quedaron fijos en el portal.
