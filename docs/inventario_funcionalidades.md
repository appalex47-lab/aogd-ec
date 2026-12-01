# Inventario de funcionalidades del portal actual

Lista de todo lo interactivo que tiene hoy el portal, sacada del propio portal (botones, desplegables, filtros, campos, cajones y enlaces), y su estado en el prototipo nuevo.

**Cómo usarla.** La columna «Decisión» viene en «Conservar» para todo: el criterio es no perder ninguna funcionalidad. Si quieres simplificar o quitar algo, cámbialo aquí y lo hago explícito.

**Estado en el prototipo:** ✅ Está · ◐ Parcial (existe pero cambia) · ✗ Falta (hay que construirlo).


## G1 · Gerente · Estrategia y pilares

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `toggleAccordion` | Despliega o pliega el detalle de cada uno de los 17 frentes | 17 | Estrategia comercial por canal −; Optimización de conversión +; Estrategia de categorías y | ◐ Parcial — El prototipo despliega los frentes por pilar, no uno por uno | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `selectHeroChannel` | Selector de canal (Web, App, WhatsApp, Llamadas) que cambia el detalle y la etiqueta Directa/Influencia | 4 | 🌐 Web; 📱 App; 💬 WhatsApp | ◐ Parcial — Reemplazado por una tabla con los 4 canales visibles | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `selectHeroGoal` | Selector de objetivo (Vender, Mejorar venta, Prevenir caídas) que cambia la lista | 3 | Vender; Mejorar Venta; Prevenir Caídas | ◐ Parcial — Reemplazado por 3 columnas visibles | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setManagerTab` | Enlaces que saltan a otra pestaña del Gerente (RACI, Procesos) | 2 | Ver Matriz RACI →; Procesos y Políticas → | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `switchRoleView` | Cambia de rol (Gerente, Analista, Herramientas, Hoy) y enlaces entre roles | 1 | 1 Analista de E-commerce ↗ | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `toggleAllPilars` | «Expandir todos (17)» / «Contraer frentes» | 1 | + Expandir todos (17) | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |

## G2 · Gerente · Hub, gobernanza y equipo

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `simulateEscalation` | Simulador de escalamiento: 9 incidencias con responsable y ruta | 9 | 🖼️ Banner incorrecto; 🏷️ Error de catálogo; 💰 Diferencia de precio | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `selectCluster` | Selecciona un clúster del Hub y muestra su detalle (papel, áreas, inputs, resultado) | 6 | Clúster Comercial Activo Generación de demanda y clientes Comercial • ; Clúster Operativo  | ◐ Parcial — Reemplazado por una tabla con los 3 clústeres visibles | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `selectGovTab` | Pestañas de matrices: Responsabilidades, Autoridad, Gobernanza de datos | 3 | Responsabilidades (14); Autoridad y Regla (12); Gobernanza de Datos (10) | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `switchRoleView` | Cambia de rol (Gerente, Analista, Herramientas, Hoy) y enlaces entre roles | 1 | 📊 Abrir Workspace Completo del Analista → | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |

## G3 · Gerente · Operación, cadencia y crisis

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `openAnalystTaskDrawer` | Abre la ficha completa de una actividad o bloque (14 campos) | 88 | A2Cierre semanal: venta vs. meta y continuidad de canales (3 preguntas; B1Variación semana | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openKpiDrawer` | Abre la ficha de un KPI (definición, meta, frecuencia, frentes que lo miden) | 52 | Venta asistida: oportunidades transferidas y recuperadas; Semanal; Fill Rate | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openBlockKpiDrawer` | Abre los KPI de un bloque de agenda | 32 | % de cumplimiento de meta mensual; % de desviaciones con causa y respo; Alertas emitidas s | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `summary` | Desplegables «También puede tocar este lunes», «Ver los N indicadores restantes», «Ajustar supuestos», guías de lectura | 14 | También puede tocar este lunes (6); Ver los 2 indicadores restantes; Solo en algunas seman | ✗ Falta — No hay estos desplegables | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `showRegistryTooltip` | Muestra el significado de cada campo del registro de acciones (7 campos) | 7 | 1. Folio y Canal; 2. Descripción; 3. Severidad | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:number` | Supuestos de capacidad editables (jornada, % de reservas, distribución…) | 6 | 40; 35; 25 | ✗ Falta — Se guardan en el navegador | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setPlaybookCat` | Filtra el playbook de crisis por categoría (Plataforma, Precios, Abasto, Pagos, WhatsApp/Llamadas) | 6 | Todos (12); Plataforma/Tracking (4); Precios/Catálogo (2) | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setRoutineFreq` | Frecuencia de cadencia: diaria, semanal, quincenal, mensual, trimestral | 5 | Diaria antes de las 10 AM; Semanal lunes a viernes; Quincenal bloqueos | ◐ Parcial — En Operación sí; en Agenda del Analista el prototipo no incluye trimestral | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setOpSubTab` | Sub-pestañas de Operación: Cadencia, Ecuaciones y diagnóstico, Playbook, Capacidad | 4 | Cadencia & Roadmap; Ecuaciones & Diagnóstico; Playbook Crisis (P0–P3) | ◐ Parcial — Solo 2 de las 4 | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `p12Nav` | Módulos de Carga: Resumen, Matriz de las 36, Agenda dimensionada, Análisis y plan, Medición real, Método y supuestos | 4 | Resumen de capacidad; Análisis y plan; Medición | ✗ Falta — El prototipo solo muestra el resumen | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setCadRol` | Vista por rol en la cadencia: Analista, Gerente o Ambos | 3 | Analista; Gerente; Ambos | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `p12SetEsc` | Escenario de capacidad: Conservador, Base, Alta disponibilidad | 3 | Conservador; Base; Alta disponibilidad | ✗ Falta — Se muestran los 3 en una tabla, sin selector | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setCadDetalle` | Nivel de detalle: Completo o Resumido | 2 | Completo; Resumido | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setPlaybookViewMode` | Cambia el playbook entre cuadrícula y lista | 2 | ⊞; ☰ | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openRitualDrawer` | Abre el detalle de un ritual de cadencia | 1 | Ver detalle → | ◐ Parcial — El prototipo despliega el texto en la fila; no abre la ficha completa | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:checkbox` | Casilla (solo tiempo documentado / «Hecho» por actividad en Hoy) | 1 | on | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `p12Restablecer` | Restablece los supuestos de capacidad | 1 | Restablecer supuestos | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:text` | Campos de búsqueda (incidencias, documentos, KPI, glosario, tareas del Analista) | 1 | Buscar incidencia... | ✗ Falta — No hay búsquedas | ☑ Conservar ☐ Simplificar ☐ Quitar |

## G4 · Gerente · Procesos y políticas

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `setDocsFilter` | Filtro de documentos: Todos, Procesos, Políticas, Formatos | 4 | Todos (9); Procesos PRO-ECOM (3); Políticas POL-ECOM (3) | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:text` | Campos de búsqueda (incidencias, documentos, KPI, glosario, tareas del Analista) | 1 | Buscar código o nombre (ej. Ready to Sell, PRO-ECOM)... | ✗ Falta — No hay búsquedas | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openDocPreviewDrawer` | Previsualiza el documento completo (objetivo, alcance, responsabilidades, fases) | 1 | 👁️ Previsualizar | ✗ Falta — El botón existe pero no hace nada | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `downloadDocFile` | Descarga el documento | 1 | ⬇️ Descargar | ✗ Falta — El botón existe pero no hace nada | ☑ Conservar ☐ Simplificar ☐ Quitar |

## G5 · Gerente · KPIs, éxito y glosario

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `openKpiDrawer` | Abre la ficha de un KPI (definición, meta, frecuencia, frentes que lo miden) | 72 | Ver detalle del indicador Ventas digitales; Ver detalle del indicador Cumplimiento de pres | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `irARitual` | Desde un KPI, salta al ritual de cadencia donde se revisa («Se revisa en…») | 14 | Se revisa en: Diaria · Diario • < 10:00 AM ↗; Se revisa en: Mensual · Semana 1 • Cierre Co | ✗ Falta — Se muestra como etiqueta, sin enlace | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `filterKPIs` | Filtra los 36 KPI por nivel | 6 | Negocio (5); Productividad (9); Demanda (6) | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:text` | Campos de búsqueda (incidencias, documentos, KPI, glosario, tareas del Analista) | 2 | Buscar KPI (ej. AOV, GA4)...; Filtrar término... | ✗ Falta — No hay búsquedas | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setKPIViewMode` | Cambia los KPI entre cuadrícula y lista | 2 | ⊞; ☰ | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |

## A1 · Analista · Enfoque y áreas de acción

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `openAnalystTaskDrawer` | Abre la ficha completa de una actividad o bloque (14 campos) | 70 | A1; A2; Ver ficha completa (herramienta, KPI y más) → | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openBlockKpiDrawer` | Abre los KPI de un bloque de agenda | 33 | % de alertas de impacto alto atendidas el mismo día; tiempo de escalam; % de cumplimiento  | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openContextDrawer` | Abre cajones de contexto (Pilares del Gerente, Cierre mensual, Brief MKT, Catálogo…) | 28 | Ver Pilares del Gerente; Pilar A & D • Gerente; Pilar A • Estrategia | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setAnalystPillar` | Filtra las actividades por área (Datos, Catálogo, UX, Comercial, Mercado) | 6 | Todos (36); Datos (11); Catálogo (5) | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setAnalystFreq` | Filtra las actividades por frecuencia | 6 | Todas; Diaria; Semanal | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setAnalystCat` | Filtra por categoría de trabajo (A Control fijo … E Dependencias externas) | 6 | Todas (36); A · Control fijo (6); B · Análisis recurrente (21) | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setAnalystViewMode` | Vista cuadrícula, lista o Trazabilidad (en qué bloque de agenda se ejecuta) | 3 | ⊞; ☰; Trazabilidad | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:text` | Campos de búsqueda (incidencias, documentos, KPI, glosario, tareas del Analista) | 1 | Buscar tarea, día o KPI... | ✗ Falta — No hay búsquedas | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `clearAnalystSearch` | Limpia la búsqueda de actividades | 1 | ✕ | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |

## A2 · Analista · Ecosistema de herramientas

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `href` | Enlaces a las herramientas (abrir en otra pestaña, con vista profunda #vista=…) | 5 | Abrir tablero en otra pestaña ↗; Abrir registro en otra pestaña ↗ | ◐ Parcial — En el prototipo los enlaces no abren la herramienta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `selectEcosystemTool` | Selecciona una herramienta del ecosistema y muestra su detalle | 4 | Herramienta BI Master Dashboard Looker / Power BI (5 pestañas); Herramienta Cloud Excel Op | ◐ Parcial — Reemplazado por una tabla con todas visibles | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `verEnPortal` | Abre una herramienta dentro del portal | 1 | Ver en el portal → | ◐ Parcial — El botón existe pero no hace nada | ☑ Conservar ☐ Simplificar ☐ Quitar |

## A3 · Analista · Agenda y cadencias

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `openAnalystTaskDrawer` | Abre la ficha completa de una actividad o bloque (14 campos) | 94 | A2Cierre semanal: venta vs. meta y continuidad de canales (3 preguntas; B1Variación semana | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openKpiDrawer` | Abre la ficha de un KPI (definición, meta, frecuencia, frentes que lo miden) | 52 | Roadmap; Mensual; UAT | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openBlockKpiDrawer` | Abre los KPI de un bloque de agenda | 32 | % de cumplimiento de meta mensual; % de desviaciones con causa y respo; Alertas emitidas s | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `summary` | Desplegables «También puede tocar este lunes», «Ver los N indicadores restantes», «Ajustar supuestos», guías de lectura | 13 | También puede tocar este lunes (6); También puede tocar este martes (2); También puede toc | ✗ Falta — No hay estos desplegables | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setRoutineFreq` | Frecuencia de cadencia: diaria, semanal, quincenal, mensual, trimestral | 5 | Diaria antes de las 10 AM; Semanal lunes a viernes; Quincenal bloqueos | ◐ Parcial — En Operación sí; en Agenda del Analista el prototipo no incluye trimestral | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setCadRol` | Vista por rol en la cadencia: Analista, Gerente o Ambos | 3 | Analista; Gerente; Ambos | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setCadDetalle` | Nivel de detalle: Completo o Resumido | 2 | Completo; Resumido | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `setAnalystTab` | Enlaces que saltan a otra pestaña del Analista | 2 | Ver en Carga y Capacidad →; Ver Perfil → | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `switchRoleView` | Cambia de rol (Gerente, Analista, Herramientas, Hoy) y enlaces entre roles | 1 | Ver cadencia completa del Gerente → | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openRitualDrawer` | Abre el detalle de un ritual de cadencia | 1 | Ver detalle → | ◐ Parcial — El prototipo despliega el texto en la fila; no abre la ficha completa | ☑ Conservar ☐ Simplificar ☐ Quitar |

## A4 · Analista · Carga y capacidad

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `p12Nav` | Módulos de Carga: Resumen, Matriz de las 36, Agenda dimensionada, Análisis y plan, Medición real, Método y supuestos | 6 | Resumen de capacidad; Matriz de las 36; Agenda dimensionada | ✗ Falta — El prototipo solo muestra el resumen | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:number` | Supuestos de capacidad editables (jornada, % de reservas, distribución…) | 6 | 40; 35; 25 | ✗ Falta — Se guardan en el navegador | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `p12SetEsc` | Escenario de capacidad: Conservador, Base, Alta disponibilidad | 3 | Conservador; Base; Alta disponibilidad | ✗ Falta — Se muestran los 3 en una tabla, sin selector | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:checkbox` | Casilla (solo tiempo documentado / «Hecho» por actividad en Hoy) | 1 | on | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `summary` | Desplegables «También puede tocar este lunes», «Ver los N indicadores restantes», «Ajustar supuestos», guías de lectura | 1 | Ajustar los supuestos de capacidad | ✗ Falta — No hay estos desplegables | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `p12Restablecer` | Restablece los supuestos de capacidad | 1 | Restablecer supuestos | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |

## H · Herramientas

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `summary` | Desplegables «También puede tocar este lunes», «Ver los N indicadores restantes», «Ajustar supuestos», guías de lectura | 9 | Cómo leer lo que ves (aplica a todos)Ver; Revisión Diaria · ritmo de venta contra la metaV | ✗ Falta — No hay estos desplegables | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `href` | Enlaces a las herramientas (abrir en otra pestaña, con vista profunda #vista=…) | 5 | Abrir en otra pestaña ↗ | ◐ Parcial — En el prototipo los enlaces no abren la herramienta | ☑ Conservar ☐ Simplificar ☐ Quitar |

## T · Hoy

| Función | Qué hace | Controles | Ejemplos | Prototipo | Decisión |
|---|---|---|---|---|---|
| `openKpiDrawer` | Abre la ficha de un KPI (definición, meta, frecuencia, frentes que lo miden) | 18 | Ventas digitales; Diario / mensual; Cumplimiento de presupuesto | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `href` | Enlaces a las herramientas (abrir en otra pestaña, con vista profunda #vista=…) | 11 | 📅 Revisión Diaria · Qué decidir hoyGerente: Decide las excepciones de; 📦 Negados · Qué ped | ◐ Parcial — En el prototipo los enlaces no abren la herramienta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:checkbox` | Casilla (solo tiempo documentado / «Hecho» por actividad en Hoy) | 9 | Marcar como hecho: Control diario obligatorio (excepciones, 15–20 min); Marcar como hecho: | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openAnalystTaskDrawer` | Abre la ficha completa de una actividad o bloque (14 campos) | 8 | Ver ficha A1 ↗; A1; B2Tráfico y conversión semanal: desviaciones y oportunidades (2 pregun | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openBlockKpiDrawer` | Abre los KPI de un bloque de agenda | 4 | % de alertas de impacto alto atendidas el mismo día; tiempo de escalam; CR por canal contr | ✗ Falta — No existe el cajón de detalle | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `hoyIr` | Anterior / Hoy / Siguiente en la vista Hoy | 3 | ◀ Anterior; Hoy; Siguiente ▶ | ✗ Falta — La maqueta de Hoy es parcial | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `hoyElegirRol` | Filtra Hoy por rol (Gerente, Analista, Ambos) | 3 | Gerente; Analista; Ambos | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `summary` | Desplegables «También puede tocar este lunes», «Ver los N indicadores restantes», «Ajustar supuestos», guías de lectura | 3 | Dónde mirar esta semana · 6 herramientas con su «Qué hacer esta semana; Ver los 8 puntos;  | ✗ Falta — No hay estos desplegables | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `input:date` | Selector de fecha para ver otro día en Hoy | 1 | Elegir fecha | ✗ Falta — La maqueta de Hoy es parcial | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `openRitualDrawer` | Abre el detalle de un ritual de cadencia | 1 | Ver detalle → | ◐ Parcial — El prototipo despliega el texto en la fila; no abre la ficha completa | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `verEnPortal` | Abre una herramienta dentro del portal | 1 | Abrir Acciones → | ◐ Parcial — El botón existe pero no hace nada | ☑ Conservar ☐ Simplificar ☐ Quitar |
| `hoyAccionesCargar` | Reintenta cargar las acciones | 1 | Reintentar | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |

## C · Cajones laterales (fichas de detalle)

| Cajón | Contenido | Controles dentro | Prototipo | Decisión |
|---|---|---|---|---|
| Glosario global (botón superior) | «Glosario oficial (18 términos)» (3050 caracteres) | 4: closeContextDrawer ×3, input ×1 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Actividad del Analista (14 campos) | «Monitoreo ritmo de venta vs. meta mensual» (1761 caracteres) | 5: closeContextDrawer ×3, openAnalystTaskDrawer ×2 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Ficha de KPI | «Ventas digitales» (340 caracteres) | 16: closeContextDrawer ×6, openKpiDrawer ×5, summary ×3, openRespDrawer ×2 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Documento (previsualización) | «Proceso Ready to Sell (RoS)» (5223 caracteres) | 3: closeContextDrawer ×2, downloadDocFile ×1 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Responsabilidad de un frente | «Estrategia comercial por canal» (616 caracteres) | 7: closeContextDrawer ×5, openKpiDrawer ×2 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Ritual de cadencia | «Excepciones de venta contra presupuesto: revisar y decidir» (1507 caracteres) | 8: openKpiDrawer ×4, closeContextDrawer ×2, openRespDrawer ×2 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| KPI de un bloque de agenda | «% de alertas de impacto alto atendidas el mismo día; tiempo de escalam» (725 caracteres) | 25: openKpiDrawer ×10, closeContextDrawer ×6, openRespDrawer ×5, summary ×2, openAnalystTaskDrawer ×2 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Cierre comercial mensual | «Cierre Comercial y Revisión Ejecutiva» (762 caracteres) | 3: closeContextDrawer ×3 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Pilares del Gerente | «Los 4 pilares estratégicos de decisión» (562 caracteres) | 3: closeContextDrawer ×3 | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |

## G · Transversales

| Función | Qué hace | Prototipo | Decisión |
|---|---|---|---|
| Cambio de rol y de pestañas | Gerente, Analista, Herramientas y Hoy; subpestañas por rol | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Botón de glosario global | Abre el glosario oficial con búsqueda desde cualquier pantalla | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Entrada automática a «Hoy» | Entre semana, el portal abre en Hoy | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Persistencia en el navegador | Rol, nombre y «Dónde mirar» de Hoy (aogd_hoy_*), supuestos de capacidad (aogd_p12_params) y registro de tiempo (aogd_p12_medicion) | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Marcos de las herramientas | Carga diferida, aviso de carga y de fallo con reintento, alto ajustado a la pantalla | ◐ Parcial | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Enlaces profundos a las herramientas | Abrir una herramienta en una vista concreta (#vista=…) desde Hoy y desde las tareas | ◐ Parcial | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Impresión | Oculta la navegación y muestra todos los paneles al imprimir | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Botón «Subir» y pie de página | Control documental y volver arriba | ✗ Falta | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Accesibilidad | Roles de pestañas, foco visible, etiquetas accesibles, contraste verificado por las pruebas | ◐ Parcial | ☑ Conservar ☐ Simplificar ☐ Quitar |
| Responsivo | Móvil y escritorio sin desbordes | ✅ Está | ☑ Conservar ☐ Simplificar ☐ Quitar |

## Resumen

- Funciones distintas: 98 · ✅ 11 · ◐ 19 · ✗ 68
- Controles individuales en pantalla: 865 · ✅ 35 · ◐ 77 · ✗ 753
- Las pruebas automáticas actuales (87 y 54) quedan como red de seguridad: se reescriben para la nueva estructura y verifican que cada función de esta lista siga existiendo.
