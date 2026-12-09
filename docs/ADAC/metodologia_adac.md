# ADAC · Análisis, Decisión y Activación Comercial

Metodología y motor de inteligencia comercial del tablero **Comercial** (`herramientas/Comercial.html`, lógica en `herramientas/adac.js`). Convierte las ventas que el tablero ya tiene en hallazgos, diagnósticos, decisiones y acciones medibles.

**Regla base:** funciona solo con lo que el tablero ya tiene. No pide datos nuevos, no agrega campos de captura obligatorios y no depende de servicios nuevos. Lo que falta se declara; nunca se inventa.

## Datos que usa

| Dato | De dónde sale | Uso |
|---|---|---|
| Venta, unidades y pedidos por producto, categoría, canal y día | Ventas ya cargadas en Comercial (`comercial_registros`) | Todo el análisis |
| Días de evento | Lista de eventos compartida | Se excluyen de la base de comparación |
| Negados por producto (opcional) | `demanda_negados` (ya existe) | Señal de posible desabasto |
| Visitas y compras de la ficha en Web (opcional) | `demanda_ga4_productos` (ya existe) | Separar caída por tráfico de caída por conversión |
| Acciones y configuración | `comercial_estado` (JSON existente) | Planes, reglas y descartes |

No existen inventario, margen, precio de competencia ni campañas. El motor no los usa ni los supone: lo dice en cada diagnóstico («Información que falta»). Las señales opcionales se consultan solo para los productos candidatos; si no llegan, el diagnóstico sigue con ventas.

## Las siete etapas y dónde están

| Etapa | Pantalla | Qué hace |
|---|---|---|
| 1. Medir | Resumen, Categorías, Canales | Ventas, unidades, pedidos, ticket, participación, metas y cumplimiento; ventana de 1, 7, 14 días o mes a la fecha, y mes y corte elegibles. Periodos incompletos se avisan. |
| 2. Detectar | 2 · Clasificación | Clasifica productos y categorías en 6 clases con periodo y evidencia. |
| 3. Investigar | 2 · Diagnóstico | Hechos, señales, hipótesis, información faltante y cómo validarla. |
| 4. Priorizar | 3 · Prioridades y estrategia | Puntaje explicable y configurable; grupos Recuperar, Impulsar, Resolver antes de promocionar. |
| 5. Decidir | 3 · Prioridades y estrategia, Biblioteca | Estrategia, canal y justificación por cada elemento. |
| 6. Activar | «Crear plan de acción», 4 · Alertas y acciones | Plan con responsable, fechas, canal, KPI y aprobación del gerente. |
| 7. Evaluar | 4 · Evaluación | Antes y después contra el resto del negocio, veredicto e historial. |

## Comparación equivalente

Ventana actual (por ejemplo 14 días) contra los 28 días anteriores, **llevados a los mismos días** (`esc = días de la ventana ÷ días de la base`) y sin los días de evento. Se exigen al menos 7 días de base con datos. Todos los canales entran siempre, sin importar el filtro de canal. La pantalla muestra el periodo comparado.

## Clasificación (transparente y configurable)

Entradas por elemento: variación de ventas, unidades y pedidos (% contra la base escalada), peso en la venta total, contribución al cambio total (pp), tendencia de las últimas 4 semanas contra las 4 anteriores, días con venta, concentración del alza en una sola semana y comportamiento por canal.

| Clase | Regla (valores por defecto) |
|---|---|
| Sin evidencia suficiente | Pesa menos de 0.05% de la venta, o tiene menos de 3 días de venta, o no tiene base. **Evita que +300% sobre una base minúscula parezca una oportunidad.** |
| Crítico | Dejó de venderse con peso ≥ 0.3% de la base; o cae 25% o más con peso ≥ 0.3% y las últimas 4 semanas a la baja. |
| En recuperación | Cae 10% o más. |
| Ganador | Crece 10% o más, con unidades y pedidos al alza, peso ≥ 0.5% y sin que una sola semana concentre más del 60% del alza. |
| Alto potencial | Crece 10% o más pero con base pequeña, sin respaldo de unidades o pedidos, o con alza puntual. |
| Estancado | Se mueve menos de ±5% o tiene un cambio moderado. |

### Segmento transversal: «Impulsor de ticket»

No es una séptima clase excluyente: es un segmento que se cruza con las seis clases y responde a «¿qué impulsar para subir el ticket promedio y en qué canal?». Se calcula solo con datos que el tablero ya tiene (ventas y pedidos por producto y canal).

- **Ticket de referencia:** ventas ÷ pedidos del negocio en la misma ventana (Total) y de cada canal.
- **Impulsor:** valor por pedido del producto (ventas ÷ pedidos) igual o mayor a 1.25 veces el ticket promedio, clase Ganador, Alto potencial o Estancado, sin señal de desabasto y con al menos 8 pedidos.
- **Canal a impulsar:** el canal donde el valor por pedido del producto más supera el ticket de ese canal (con al menos 3 pedidos en ese canal).
- **Regulados:** aparecen como informativos, sin promoción ni afirmaciones terapéuticas.
- **Límite:** es una estimación; no demuestra que el cliente agregó el producto a un pedido más grande. Para eso haría falta el contenido de cada pedido, que el tablero no pide.

Los umbrales se editan en **3 · Prioridades y estrategia → Reglas de clasificación y prioridad** y se guardan en la configuración (`config.adac`); «Restablecer reglas» vuelve a los valores por defecto. La estacionalidad solo podría evaluarse con un año de historia; el tablero no lo garantiza, así que no se afirma.

## Diagnóstico

Hechos: el cambio de ventas se reparte exactamente (suma 100%, reparto logarítmico) en **pedidos × unidades por pedido × precio por unidad**. La componente dominante da la causa: menos pedidos, menos profundidad de compra o precio y mezcla.

Señales (patrones observados):
- **Un canal:** un canal explica ≥ 60% de la caída y no hay más de un canal con caída fuerte.
- **Generalizada:** cae en 3 o más canales, o en todos.
- **Contexto de categoría:** el producto cae mientras su categoría crece (rezago), o cae junto con ella.
- **Desabasto probable** (opcional): negados del producto ≥ 3 y al menos +50% contra su base.
- **Visibilidad o conversión** (opcional, Web): visitas a la ficha −10% o más con conversión estable indica exposición; visitas estables con conversión −10% o más indica fricción comercial.

Cada diagnóstico separa **hechos comprobados**, **señales observadas**, **hipótesis no comprobadas** e **información faltante con cómo validarla**. No presenta correlaciones como causas; la confianza es «media» como máximo con señales de ventas y no se afirma nada sobre inventario, precio de competencia ni campañas.

## Priorización

`Puntaje = 100 × (0.35·tamaño + 0.20·peso + 0.20·urgencia + 0.15·potencial − 0.10·esfuerzo)`

- **Tamaño:** |cambio en pesos| ÷ el mayor cambio de la lista.
- **Peso:** participación ÷ la mayor participación.
- **Urgencia:** en caídas, tendencia a la baja de 4 semanas (más peso si es crítico); en alzas, tendencia al alza.
- **Potencial:** lo perdido ÷ lo que vendía (caídas) o el alza ÷ 50% (crecimiento).
- **Esfuerzo:** de la estrategia (ninguno, bajo, medio, alto).

Los pesos se configuran. Cada tarjeta trae «Por qué aparece aquí» con sus cinco componentes. Los grupos son: **Recuperar** (en recuperación y críticos), **Impulsar** (ganadores y alto potencial), **Resolver antes de promocionar** (posible desabasto) y **Vigilar** (poco dinamismo o sin evidencia). Un producto con negados en alza o sin evidencia suficiente queda marcado **«No promocionar todavía»**.

## Recomendación de estrategia y canal

La biblioteca (`ADAC.ESTRATEGIAS`) tiene 14 estrategias, cada una con objetivo, cuándo usarla, qué resuelve, cómo ejecutarla, recursos, indicadores y riesgos. Selección por causa:

| Causa detectada | Estrategia |
|---|---|
| Menos visibilidad | Recuperar exposición en el sitio |
| Menor conversión, o precio y mezcla | Optimizar ficha y propuesta comercial (revisar precio, ficha, competencia y experiencia antes de invertir en tráfico) |
| Menos unidades por pedido | Paquetes y venta complementaria |
| Un canal | Corregir la ejecución del canal que cae |
| Generalizada o menos pedidos | Revisar posicionamiento y competitividad |
| Posible desabasto | Resolver el abasto antes de promocionar |
| Ganador / alto potencial | Aprovechar el ganador / validar y escalar |
| Estancado o sin evidencia | Monitorear sin intervenir |

**Canal:** se evalúa con las ventas por canal del propio producto (peso, cambio, aporte al cambio y precio por unidad) dentro de los canales que la estrategia admite. No se recomiendan todos los canales: hay un principal, un apoyo solo si pesa al menos 25% del principal, y la justificación con cifras. Ecommerce corresponde al canal Web de los datos. Sin ventas por canal, la recomendación es provisional y lo dice.

**Productos regulados** (categorías de medicamentos, farmacia, receta, antibióticos, controlados, insulinas, psicotrópicos y vacunas): solo «visibilidad informativa», sin descuentos, segmentación por salud ni afirmaciones terapéuticas. Las comunicaciones por App y WhatsApp requieren consentimiento.

## Activación y seguimiento

«Crear plan de acción» abre la acción existente con el plan prellenado (etapa «Pendiente de aprobación»). El gerente puede aprobar, modificar o descartar. **Nada se ejecuta ni se comunica externamente.**

Campos del plan (todos opcionales; las acciones sin plan funcionan exactamente igual): etapa, estrategia, canal, objetivo, fecha de inicio y de término, resultado esperado (% de ventas), presupuesto, KPI, evidencias, responsable y fecha compromiso.

Etapas: Pendiente de aprobación → Aprobada → Programada → En ejecución → En seguimiento → Completada, o Cancelada. Compatibilidad: el campo `estatus` conserva sus tres valores (Pendiente, En proceso, Completada) derivados de la etapa, así que Acciones.html, la Revisión Diaria y los respaldos siguen leyendo lo mismo. **Cancelada:** conserva `estatus = Completada` en el registro (no se reescribe nada histórico), pero la propiedad `etapa` prevalece al mostrarla: Comercial y Acciones.html la muestran como «Cancelada», aparte de las completadas, y no la cuentan como completada, pendiente, abierta ni vencida (los chips de «abiertas» de las herramientas ya la excluían porque su `estatus` es Completada). Las acciones antiguas sin `etapa` se comportan igual que antes.

## Evaluación y aprendizaje

Cada plan se compara contra los mismos días anteriores a su inicio y contra el resto del negocio en las mismas fechas. Mide ventas, unidades, pedidos, ticket y el **efecto neto** (cambio del alcance menos el del resto). Veredicto: **Funcionó** (efecto neto ≥ lo esperado), **Funcionó parcialmente** (≥ la mitad y mayor que 0), **No funcionó**, o **No puede evaluarse** (menos de 7 días desde el inicio, sin base o sin alcance). Es una comparación antes y después, no una prueba de causalidad. Al completar o cancelar un plan se guarda su evaluación para que el historial no cambie con datos futuros.

El historial cuenta resultados reales por estrategia, categoría y canal. **No es aprendizaje automático:** no cambia las recomendaciones ni los umbrales; muestra qué ha funcionado para que la persona decida.

## Pruebas

- `node docs/ADAC/verificar_adac.js`: 17 pruebas (las 14 del motor más el segmento de ticket, el buscador y los canales sin meta) del motor con datos controlados. Escenarios A (ganador), B (caída por tráfico), C (caída por conversión), D (sin inventario), E (categoría que crece con producto rezagado), F (un canal pierde), G (información incompleta) y H (acción evaluada), además de base pequeña, productos regulados, descomposición exacta, prioridad ordenada, datos vacíos e historial.
- `node docs/P1.1/verificar_p1_1.js`: C133 a C135, C139 y C140 prueban la interfaz (clasificación, diagnóstico, estrategia, reglas, biblioteca, plan de acción, aprobación, evaluación, señales opcionales y su fallo) con la demostración y con una consulta simulada.

## Limitaciones reales

- Sin inventario, margen ni precios de competencia: no se afirma disponibilidad, rentabilidad ni competitividad. El desabasto es una **señal** basada en negados.
- Las visitas por producto solo existen para Web; para App, WhatsApp y Llamadas el diagnóstico de tráfico y conversión no se puede separar.
- El tablero no tiene campañas: no se atribuye ningún resultado pasado a una campaña.
- La evaluación de acciones es antes y después contra el resto del negocio; otros factores simultáneos pueden influir.
- Validación de las señales opcionales (2026-12-08), separada por tipo:
  - **Real (consultas SQL contra la base, con acceso de administrador del entorno):** `demanda_negados` cubre 2026-01-01 a 2026-12-06 (340 días); `demanda_ga4_productos` cubre 2026-09-01 a 2026-12-01 (91 días) con canales Web y App. Con cinco SKU reales se comprobó que los agregados por ventana y base se calculan por SKU, que Web y App se separan y que la base de 28 días suma ~4 veces más que una ventana de 7 días (por eso se escala por días). Hallazgo: las visitas terminan antes que las ventas (hasta 2026-12-07), así que una ventana que llegue más allá del 2026-12-01 estaría incompleta.
  - **Simulada (cliente falso en `verificar_p1_1.js`, C135):** selección de candidatos, consulta con `in(sku)`, periodos, escalado, negados en alza → «Resolver antes de promocionar», fallo de tabla, cobertura parcial.
  - **No validada:** la ruta del navegador con la sesión anónima y el dispositivo autorizado del tablero (RLS) no se puede ejecutar desde este entorno; la consulta del cliente real solo la verifica quien abra el tablero autorizado.
  - **Corrección derivada:** antes de usar cada fuente se consulta su primera y última fecha; si no cubre toda la ventana y su base, esa señal no se usa y el diagnóstico lo dice («Cobertura incompleta…»). No se interpreta como cero ni como ausencia de problema.
- Corrección de WhatsApp y Llamadas sin información en Comercial (2026-12-09): la causa se reprodujo con un cliente simulado en modo real (una categoría sin meta en el canal producía `null.toFixed` y dejaba las pestañas en blanco); se corrigió y cada pestaña se renderiza ahora de forma aislada. **No se validó con la sesión real de la persona usuaria**: el sandbox no accede a ella.
