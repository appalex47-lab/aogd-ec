# AOGD · Evolución integral: auditoría, arquitectura y Centro de Dirección

Fecha: 2026-12-13. Estado: **parcialmente validado** (ver «Pruebas» y «Limitaciones»). Sin commits ni publicación hasta autorización expresa.

## 1. Qué se encontró (auditoría del código real, no de la documentación)

| Tema | Hallazgo |
|---|---|
| Tecnología | Sitio estático (GitHub Pages): `index.html` (portal con marco de roles) y 8 herramientas en `herramientas/` dentro de iframes. Datos en Supabase (anónimo + dispositivo autorizado por RLS) y, para promociones/calendario, Turso mediante un Worker. Cero backend nuevo en este trabajo. |
| Módulos | Los cinco tableros existen y funcionan: Revisión Diaria, Tráfico y Conversión, Comercial, Demanda y Acciones; además Promociones onsite y Calendario comercial (no mencionados en el encargo; se conservan). |
| Integración previa | Ya existía un canal de integración: cada herramienta publica en su `config` un **resumen de «qué decidir»** (`resumenHoy`) y la Revisión Diaria publica el **pacing por canal** (`pacingCanal`); el portal las lee en «Hoy» y «Qué decidir hoy». Faltaba una lectura ejecutiva única que las junte con las acciones. |
| Tráfico y Conversión | Ya clasifica las fuentes en cuatro perfiles (Motor, Escalable, Fuga de tráfico, Marginal) con benchmark derivado de los datos (peso ≥ 1/n de las sesiones; eficiencia = CR de la fuente ÷ CR del conjunto), «Poco volumen» cuando no llega al mínimo, y estima pedidos que no llegan. El punto 7.3 A del encargo **ya estaba cubierto**; no se duplicó. |
| Comercial | Ya tiene categorías, estrella/ancla/sin movimiento, AOV/UPT/AUR, cross-selling, canal y la capa ADAC (clasificación, diagnóstico, estrategia, impulsor de ticket). |
| Acciones | Registro central de las cuatro herramientas con estatus, responsable, compromiso, resultado y cancelación. |
| Inconsistencia corregida | El portal (Hoy / chip de acciones) trataba una acción **cancelada** de Comercial como pendiente y no traía el resultado escrito. Se corrigió en el portal (`hoyNormalizar`, `hoyAccionesAbiertas`). |
| Seguridad | Ver sección 6. |

## 2. Arquitectura anterior y final

Antes: portal con vistas por rol (Gerente, Analista, Herramientas, Hoy) y herramientas independientes que compartían un resumen.

Ahora (Nivel 1 → 4):

1. **Centro de Dirección Comercial** (nuevo; primera pestaña del Gerente y vista inicial) — lectura ejecutiva.
2. **Módulos de inteligencia**: Revisión Diaria, Tráfico y Conversión, Comercial, Demanda (sin cambios de lógica).
3. **Acciones**: repositorio único; el Centro lo lee, no crea ni duplica registros.
4. **Áreas ejecutoras**: se reconocen por el origen y el responsable de cada acción; el portal no les asigna permisos.

Flujo: datos existentes → indicadores de cada herramienta → resumen publicado → Centro → navegación a la herramienta de origen → acción → resultado.

## 3. Centro de Dirección: qué muestra y de dónde sale

| Bloque | Contenido | Fuente (ya existente) | Regla |
|---|---|---|---|
| A. Resultado comercial | Venta real acumulada, plan al corte, cumplimiento, brecha | `pacingCanal` de la Revisión Diaria | Σ real ÷ Σ plan de los canales con dato (no promedio de porcentajes). Es lo **observado**; no proyecta. Dice cuántos canales tienen dato. |
| B. Productividad por canal | Real, plan, cumplimiento, brecha, estado por canal; Web/App como responsabilidad directa y WhatsApp/Llamadas como influencia | ídem | Cada canal contra su propio plan. No compara conversiones entre canales. |
| C. Riesgos y desviaciones | Hallazgos de las 4 herramientas con nivel Crítica/Alta/Media/Informativa y enlace a la herramienta | `resumenHoy` de cada herramienta | El nivel sale de la clasificación que la herramienta ya hizo (decidir + alta = Crítica; alta; media; resto). **No inventa montos**: si la herramienta no publica impacto en pesos, el nivel es cualitativo. Un resumen de un mes anterior no se mezcla. |
| D. Oportunidades | Hallazgos marcados como oportunidad | ídem | Separados de los riesgos. |
| E. Decisiones y acciones | Abiertas, vencidas, concluidas (con resultado escrito), sin responsable, prioritarias, por origen | Registro de acciones de las 4 herramientas | Cancelada ≠ abierta. Concluida ≠ impacto confirmado. |

Perfil: el selector **Gerente · resumen / Analista · detalle** cambia la profundidad (más filas, evidencia por hallazgo, causa por canal, tabla por origen) sobre la misma base; no hay dos tableros. No es un control de acceso.

Cálculo en `herramientas/centro-calculo.js` (una sola fuente, con prueba numérica); pintado en `index.html` (`renderCentro`).

### 3.1 Segunda ronda (2026-12-14): proyección, impacto y persistencia

- **Las herramientas publican más al resumen compartido** (sin campos ni capturas nuevas; todo sale de lo que ya calculan):
  - Revisión Diaria: cierre proyectado por canal (`proy`: cierre, piso, techo, meta; mismo método del tablero), impacto observado de cada hallazgo (`imp` = plan − real acumulado).
  - Comercial: impacto proyectado de las categorías por recuperar (`imp` = brecha de cierre contra su meta).
  - Tráfico y Demanda: estimados en su propia unidad (`est`: pedidos que no llegan, piezas por semana por cubrir); no se convierten a pesos.
  - Las cuatro: `desde`, la fecha en que el hallazgo se publicó por primera vez y se conserva mientras siga publicado.
- **Una sola fuente de cifras (regla del propietario):** el Centro **no recalcula** el mes ni la proyección. La Revisión Diaria publica (`mesHoy`) lo que muestran sus tarjetas, calculado con las mismas funciones y los mismos registros (venta real, plan comparable, cumplimiento, brecha, cierre proyectado con piso y techo, meta y el puente tráfico · conversión · ticket), tanto del consolidado como de cada canal. El Centro y la ficha de canal de Estrategia pintan esas cifras tal cual. Una prueba (`centro-publicacion.js`) comprueba que lo publicado aparece en la pantalla de la Revisión Diaria y que cada canal coincide con su tarjeta. El **ritmo reciente** de cada canal (la ventana de pacing) es otra lectura y se rotula así para no confundirla con el mes.
- **Centro:** muestra el cierre proyectado publicado (rotulado como estimación), el impacto de cada hallazgo (pesos observados o proyectados, o el estimado en su unidad, o «sin cifra publicada»), ordena por nivel y, dentro del nivel, por impacto en pesos, y explica por qué cada hallazgo tiene su nivel («Por qué este nivel» en la vista Analista).
- **Alertas unificadas:** nivel Crítica/Alta/Media/Informativa según prioridad de la herramienta, decisión pedida, impacto y persistencia. Regla propia del Centro: una prioridad media con 3 días o más publicada sube a Alta; nunca a Crítica por persistencia. El impacto no se suma entre hallazgos (RD observa la brecha acumulada y Comercial proyecta el cierre; pueden traslaparse).
- **Perfil:** el Gerente solo ve los hallazgos cuyo rol incluye `g`; el Analista ve todos.
- **Se quitó «Qué decidir hoy» de Estrategia y pilares:** era el mismo contenido que ahora vive en el Centro y esa pestaña es informativa del perfil.

## 4. Matriz perfil–módulo

| Módulo | Gerente | Analista |
|---|---|---|
| Centro de Dirección | Lectura principal | Vista de detalle y evidencia |
| Revisión Diaria | Excepciones y decisiones | Captura, validación, desviaciones, tendencia |
| Tráfico y Conversión | Prioridades de crecimiento | Diagnóstico por fuente, dispositivo y embudo |
| Comercial | Categorías y productos a impulsar | Evidencia cuantitativa, ADAC |
| Demanda | Riesgos de disponibilidad y recurrencia | Negados, búsquedas, recurrentes |
| Acciones | Pendientes, vencidas, bloqueadas | Seguimiento, antes y después |

Quién detecta, analiza, decide, ejecuta y valida: con los campos actuales (origen, responsable, estatus, compromiso, resultado) se distingue **origen** (quien detecta: la herramienta) y **responsable** (quien ejecuta o da seguimiento). Decide y valida no tienen campo propio; **limitación documentada, sin agregar campos**. Un hallazgo no se asigna al Analista solo por haberlo detectado.

## 4.1 Consistencia de cifras entre tableros (verificada con datos reales, 2026-12-14)

Comparación de noviembre completo y diciembre al día 10, por canal, contra la base:

| Cifra | Revisión Diaria | Comercial | Tráfico | Resultado |
|---|---|---|---|---|
| Venta (4 canales) | lee de Comercial | `comercial_dia` | no la usa | **Idénticas al peso** en los dos meses |
| Pedidos (4 canales) | lee de Comercial | `comercial_dia` | — | **Idénticos** |
| Sesiones Web y App | lee de Tráfico | — | `trafico_registros` | **Idénticas** |
| Plan del mes | `tablero_estado` | lo lee de `tablero_estado` | — | Misma fuente |
| Cumplimiento, cierre proyectado, piso, techo y meta | `calcularMetricasCalendarioMTD` | copia de la fórmula (`calcularMes`) | — | **Iguales** con los mismos datos (prueba `consistencia-tableros.js`, cortes 10 y 20 de noviembre) |
| Pedidos de Web y App | los de Comercial | los suyos | **compras de GA4** | **No coinciden**: App +38.6 % (5,025 contra 3,625) en noviembre y +40.2 % en diciembre; Web +7.1 % en noviembre y −1.5 % en diciembre |

Consecuencias y lectura:

- La conversión de la Revisión Diaria (pedidos de Comercial ÷ sesiones) y la de Tráfico (compras de GA4 ÷ sesiones) **no son la misma cifra** en App: es una diferencia de definición (GA4 no descuenta cancelaciones y puede contar eventos que el sistema de ventas no), no un error de cálculo. Tráfico ya la mide en su panel de integridad con tolerancia de 8 %: Web queda dentro y App sale como diferencia grave. Para decisiones de plan y de venta se usa la conversión de la Revisión Diaria; la de Tráfico sirve para comparar fuentes y dispositivos entre sí (misma fuente de pedidos y sesiones).
- Ticket promedio: Comercial y Revisión Diaria lo calculan con venta ÷ pedidos del sistema de ventas; Tráfico usa los ingresos de GA4 si el archivo los trae (hoy están vacíos en la base) o el ticket configurado. No se compararon entre sí.
- Con captura incompleta (días o canales sin dato) la Revisión Diaria compara contra el **plan de lo capturado**, y Comercial muestra el cumplimiento contra el plan completo al corte. Con captura completa coinciden; con huecos dicen un porcentaje distinto. Hoy no hay huecos en la base. Queda como diferencia conocida.
- No se comparó con datos reales Demanda ni Promociones/Calendario; ambos leen la venta de `comercial_dia`.

### 4.2 Conversión en dos versiones (2026-12-14)

Los pedidos de GA4 y los de Comercial no coinciden (App ≈ +40 %, Web dentro de 8 %), y es esperado: GA4 no descuenta cancelaciones. En vez de esconder la diferencia, los dos tableros que cruzan ambas fuentes muestran las dos conversiones sobre **las mismas sesiones y fechas**:

- **Conv. real** = pedidos de Comercial ÷ sesiones. Es la que cuadra con venta y meta; se usa para decidir.
- **Conv. GA4** = compras de GA4 ÷ sesiones. Sirve para comparar fuentes y dispositivos, donde solo GA4 tiene detalle.
- Diferencia en puntos porcentuales y en % de pedidos; se marca «revisar medición» solo si pasa la tolerancia de pedidos (8 %, la misma del panel de integridad).

Dónde: Tráfico y Conversión (bloque «Valor del tráfico», `#conv-doble`) y Revisión Diaria (tabla del pacing, por canal Web y App; usa los pedidos que ya trae `trafico_integridad`, sin consulta nueva). El Centro de Dirección sigue mostrando solo la real. Por fuente o dispositivo queda solo GA4, porque Comercial no trae ese nivel. Sin datos nuevos ni cambios en la base.

Pruebas: `navegador/conversion-doble.js` y `navegador/conversion-doble-rd.js`.

### 4.3 Excepciones del corte: por qué van arriba y pacientes (2026-12-14)

En la Revisión Diaria, tabla «Excepciones del corte, por prioridad»:

- **Canales en o sobre su pacing** ahora explican por qué van arriba, igual que los de abajo explican por qué faltan: «Por qué: Llamadas +20 % ($) · Conversión +33 % ($) · Ticket +20 % ($) · Pedidos +60 % → impulsan: conversión, llamadas y ticket». Los factores se reparten con el mismo método logarítmico de la brecha, así que los $ suman la diferencia contra el plan.
- **Nombres del canal:** el factor de volumen se llama como el canal (Sesiones en Ecommerce y App, **Llamadas** en Llamadas, **Mensajes** en WhatsApp), en el «Por qué» y en «afecta/impulsan».
- **Pacientes nuevos y recurrentes** en cada canal (no en los de captura pendiente): cantidad y venta de cada grupo, % de la venta que viene de recurrentes y, si hay historial suficiente, el cambio contra el año anterior. Usa la misma consulta (`revision_nuevos_recurrentes`) y la misma ventana que el puente de la Revisión Diaria, sin datos nuevos. «Nuevo» = sin compras en los 180 días previos al inicio del periodo (incluye reactivados).

Prueba: `navegador/hoy-por-que-pacientes.js`.

### 4.4 Tráfico y Conversión · Resumen más claro (2026-12-14)

El Resumen pasa de 14 bloques a 6, sin perder información: cada cifra aparece una sola vez y lo que antes se repetía se fusionó.

1. **Cómo vamos** (Sesiones × CR = Pedidos × Ticket, más Ingresos en riesgo). Los dos semáforos son ahora el veredicto de Sesiones y de CR. Si el total está por encima de lo normal en más del umbral dice «Mejora de conversión, no es fuga» (o «Mejora de tráfico, no es crisis»), en verde, con «Ver qué la impulsa en Paso 2 · Conversión» y la nota de las alertas de segmentos que haya dentro. Si el total baja, sigue diciendo «Fuga de conversión» e «Investigar». La tarjeta «Mayor fuga» vive dentro de CR («Dónde se concentra la fuga»; se titula «Fuga solo en un segmento · el total no cae» cuando el total del paso no baja). La tarjeta de CR se rotula «· GA4» porque compara GA4 contra GA4. Los pedidos perdidos aparecen una sola vez, en Pedidos. Las cinco casillas miden lo mismo: el veredicto va abajo de cada una y lo que lo explica («Dónde se concentra la fuga», segmentos con fuga dentro de un total que mejora) va en una banda de ancho completo debajo, para que ninguna casilla se estire. La banda solo muestra lo que aporta: si el total del paso no cae, dice «el total no cae», el paso donde se concentra y únicamente los segmentos con fuga (sin guiones vacíos); la frase del total solo sale cuando el total sí cae.
2. **Comportamiento diario del mes**, siempre visible. Al poner el cursor sobre cualquier día salen las dos cifras, sesiones y CR.
3. **Valor del tráfico**, en una sola franja de cuatro cifras: conversión real (con «lo normal», su cambio y la **meta de la Revisión Diaria** de los días de la ventana: el plan se hizo con pedidos reales de Comercial, así que su CR se compara con la real y no con la de GA4; muestra «vas X pp arriba/abajo»), y la de GA4 con su tolerancia, ingreso por sesión, pedidos y venta de clientes recurrentes. No repite el ticket.
4. **Cierre de mes proyectado**: Sesiones (con mes anterior, mismo mes del año anterior si hay al menos 90 % de sus días, y el plan del mes de la Revisión Diaria con lo que falta por día) y Pedidos (mes anterior y año anterior; sin plan, porque el plan es de pedidos reales de Comercial y GA4 cuenta más). Se quitó la tarjeta de CR al cierre.
5. **Alertas**: siempre desplegadas (son buenas o malas, pero hay que verlas). Dicen cuántas hay en total y cuántas son de tráfico y de conversión, para casar con los veredictos de arriba; muestran las 3 de mayor impacto y lo que rinde por encima de su benchmark.
6. **Pie**: «Ver advertencias de datos (n)» y «¿De dónde sale el benchmark?», cerrados.

Se corrigió también que en modo demostración «Valor del tráfico» se quedara en «Cruzando con Comercial…». Prueba: `navegador/trafico-resumen-claro.js`.

### 4.5 Tráfico y Conversión · Usuarios de GA4 (2026-12-14)

Con la columna opcional «Usuarios» del archivo (sin pedir nada nuevo), el Resumen suma, sin sección aparte:

- **Casilla Sesiones:** «≈ N usuarios por día · F sesiones por usuario (normal G)».
- **Qué mueve las sesiones** (banda bajo «Cómo vamos»): reparte el cambio de sesiones por día entre usuarios y frecuencia con logaritmos, de modo que las dos partes suman exactamente el cambio (sesiones = usuarios × sesiones por usuario).
- **Valor del tráfico:** «Pedidos por usuario (real)» = pedidos de Comercial ÷ usuarios de las mismas fechas y canal, contra lo normal.
- **Cierre de mes proyectado:** a lo que faltan por día para el plan de sesiones se le agrega «Eso equivale a ≈ N usuarios por día a F sesiones por usuario (ritmo normal: ≈ M)», con la frecuencia de los últimos 28 días sin eventos.
- **Resumen ejecutivo copiable:** una línea de usuarios.

Límites: los usuarios del archivo son la **suma de sus filas** (un usuario que llega por dos fuentes el mismo día cuenta dos veces, y en «Total» una persona web y app cuenta en ambos), así que sirven para comparar contra lo normal y no como cifra absoluta de personas únicas. Sin la columna, o con ella en menos del 95 % de las sesiones de la ventana o de su base, no se calcula ni se muestra nada. Usuarios nuevos contra recurrentes de GA4 no vienen en el archivo y no se usan.

### 4.6 Tráfico y Conversión · Web y App al mismo tiempo (2026-12-15)

Solo con el canal en **Total** (con Web o App solos no cambia nada):

- **Línea «Web | App» dentro de las casillas** de Sesiones, CR, Pedidos y Ticket: valor y cambio contra lo normal de cada canal, con la misma ventana y su propio benchmark. El CR sale de las sesiones y pedidos de cada canal; el ticket del total es el ponderado por pedidos. Ingresos en riesgo no se parte: cada alerta ya mide su segmento. Si Web y App no suman el total (hay otro canal), no se muestra.
- **Aviso en la banda de detalle**, solo cuando aporta. Sentidos opuestos: un canal sube y el otro baja y cada uno se mueve al menos el umbral (el de Ajustes, 5 % por defecto) en pedidos: «El total esconde una diferencia: Web sube X %, App baja Y %». Concentración: van en el mismo sentido, el total se mueve al menos el umbral y un canal explica el 70 % o más del cambio. Parejos: no sale nada. Con un canal con poco volumen dice «App con poco volumen: no se compara Web contra App».
- **Reparto exacto:** el cambio de pedidos del total contra lo normal = el de Web + el de App. El aviso lo muestra y trae «Ver solo App/Web», que cambia el filtro de canal.

- **Los enlaces llevan a lo que hay que investigar, no al tablero completo.** «Investigar» de un veredicto y «Ver solo App/Web» llevan a la vista de la causa con la fila del segmento **abierta y resaltada**: si el veredicto va mal, a la alerta de mayor impacto de esa causa (en tráfico, primero una fuente o campaña, que se abre en el Paso 1); si mejora, a lo que más rinde por encima de su normal (o al funnel o las fuentes si no hay). «Ver solo App/Web» cambia el canal y elige tráfico o conversión según cuál pesa más en ese canal. El botón «Investigar →» de cada alerta también lleva con foco a su segmento. Si la causa es un paso del funnel o un cruce, llega a la vista correcta y la deja arriba.

Prueba: `navegador/web-app-juntos.js`.

### 4.7 Tráfico y Conversión · Canal y segmento con usuarios (2026-12-15)

Todo sale de las mismas columnas del archivo (la de Usuarios sigue siendo opcional; sin ella o con menos de 95 % de cobertura, esto se oculta sin avisos de error).

- **Conversión real contra su meta, por canal** (en «Valor del tráfico», solo con el canal en Total): Web y App por separado, con sus pedidos de Comercial, sus sesiones, lo normal de cada una y la meta del plan de **su** canal en la Revisión Diaria (Web = ecommerce, App = app). «vas X pp arriba/abajo» = conversión real − meta. Sin plan del canal dice «Sin meta de Revisión Diaria para este canal»; no inventa nada.
- **Usuarios por segmento:** columnas «Usuarios» (usuarios por día y sesiones por usuario) y «Ped./usuario» (pedidos de GA4 ÷ usuarios de GA4, contra su propia normal) en Fuentes y Dispositivo; en Campañas, una línea bajo las sesiones. Los usuarios del archivo son suma de filas, no personas únicas: se compara solo contra lo normal.
- **Aviso «Mucha frecuencia, poca compra»:** un segmento con al menos 1.3 veces las sesiones por usuario del total y un CR de 70 % o menos del CR del total (con volumen suficiente). Es un aviso: no entra a los veredictos de tráfico ni de conversión y solo sale si el segmento no tiene ya una alerta propia.
- **Datos propios de cada canal:** el aviso de Web y App trae «Ver iOS y Android» (App) o «Ver fuentes y campañas de Web» (Web): cambia el canal y abre esa vista.
- **Se dejó fuera** usuarios nuevos contra recurrentes de GA4: pide una columna nueva que el archivo no trae.

Prueba: `navegador/canal-segmento-usuarios.js`.

### 4.8 Tráfico y Conversión · Usuarios nuevos y recurrentes (2026-12-15)

Columna **opcional** nueva del archivo de GA4: `Usuarios nuevos` (también `Usuarios_nuevos`, `New users`). Sin ella, o con menos de 95 % de las sesiones con dato en la ventana o en la base, no sale nada y todo queda como antes. Debe ir con la columna `Usuarios`.

- **Recurrentes = usuarios − nuevos.** El cambio de usuarios por día contra lo normal = el de nuevos + el de recurrentes (suma exacta; en la banda de «Cómo vamos»: «Quién trae los usuarios»). La línea sale cuando los usuarios cambian 1 % o más, o la mezcla se mueve 2 puntos o más.
- **% de nuevos contra lo normal** en la casilla de Sesiones, en las columnas de usuarios de Fuentes y Dispositivo, en la línea de Campañas y en el resumen ejecutivo.
- **Cuidado al leer:** los usuarios del archivo son suma de filas, no personas únicas; sirven para comparar contra lo normal. «Nuevo» de GA4 (primer visita al sitio o app) no es el «nuevo» de Comercial (primera compra del cliente): no se mezclan ni se dividen entre sí.
- **Validación al cargar:** una fila con más nuevos que usuarios (o nuevos sin usuarios) se importa sin el dato de nuevos y con aviso. «Usuarios nuevos» no se confunde con «Usuarios».
- **Base de datos:** la tabla `trafico_registros` necesita la columna `usuarios_nuevos` (entero, admite vacío). El tablero solo la envía en las filas que traen el dato; hasta crear la columna, no se debe cargar un archivo con ella.
- **Respaldo y machote:** ambos incluyen `Usuarios_nuevos`; el respaldo se puede volver a cargar.

Prueba: `navegador/usuarios-nuevos.js`.

### 4.9 Revisión Diaria · de la señal a la causa (2026-12-15)

Sin datos ni columnas nuevas. Todo sale del plan y lo real por día y canal que el tablero ya captura.

- **«Qué revisar» lleva a donde se investiga.** Si la palanca que más pierde de un canal pasa la materialidad (1 % del plan de ese canal): tráfico o conversión de Ecommerce y App → Tráfico y Conversión con el canal ya puesto (`#vista=fuentes|funnel&canal=Web|App`); ticket → Comercial (categorías). Llamadas y WhatsApp no tienen tablero de tráfico: se dice quién lo revisa y no se pone enlace.
- **Aviso estricto de fuga escondida** sobre la tabla «Señales por canal». Sale solo si la venta consolidada va igual o arriba del plan **y** un canal pierde más del 1 % de su propio plan en una palanca (la misma materialidad de la tabla). Nombra el mayor caso y cuántos más hay. Con el total por debajo del plan no sale (no hay nada escondido), ni con pérdidas menores al 1 %.
- **Ticket en la tarjeta de pedidos:** ticket promedio (venta ÷ pedidos) contra el plan del mismo periodo y, en mes a la fecha, cierre proyectado y meta del ticket.
- **Tráfico y Conversión** acepta `&canal=Web|App` en el enlace (inicio y cambio de hash).
- Se descartó, por repetir lo que la tabla ya muestra, una matriz de canal × palanca en pesos; y fusionar las tarjetas de venta y pedidos, que habría perdido «Falta por día», «Últimos 7 días» y el rango del cierre.

Prueba: `navegador/revision-diaria-fuga.js`.

### 4.10 Comercial · ¿unidades o precio? (2026-12-15)

Sin datos ni columnas nuevas: usa la venta y las unidades por categoría que Comercial ya trae.

- **Cada categoría reparte su cambio de venta contra lo normal entre unidades y precio por unidad** (logaritmos; los dos efectos suman exacto el cambio de la categoría). El «precio por unidad» (venta ÷ unidades) incluye el cambio de mezcla de productos dentro de la categoría: no se puede separar con estos datos.
- **No se reparte** con poco volumen (menos de 1 % de la venta de la ventana), sin base o sin unidades en la ventana o en la base, ni con un cambio menor a 2 % de su venta normal.
- **Categorías por prioridad:** «Qué pasa» suma la línea «Pierde por unidades / por precio / por unidades y precio» (o «Crece …») con los dos montos. Cuando los dos factores van en sentidos opuestos y están parejos, el título dice cuál compensa al otro.
- **«Qué hacer» de recuperación cambia con la causa:** unidades → disponibilidad y negados (enlace a Demanda · Negados); precio → promociones, descuentos y cambio de mezcla (enlace a Estrella vs. ancla); ambos → las dos cosas; sin causa calculable queda el texto de siempre. En «Impulsar», si el alza viene de precio y el volumen casi no se mueve, avisa que se confirme que no es menos promoción que luego frene piezas.
- **Tarjeta «Cambio contra lo normal: unidades y precio»** en «Por qué se movió la venta»: las seis categorías que más cambian, con una barra para unidades y otra para precio, y el total.

Prueba: `navegador/comercial-unidades-precio.js`.

### 4.11 Demanda · qué fuente explica cada alerta (2026-12-15)

- Las alertas de Web y App ahora traen el bloque «Qué fuente explica la baja (o el alza)», con la tabla «Origen del tráfico» que Demanda ya leía: antes, ahora, cambio y parte de la baja o del alza. Las partes suman 100 % de los cambios en esa dirección; las fuentes que van en sentido contrario se marcan «compensa».
- Compara contra la ventana anterior, mientras que la alerta compara contra lo esperado; el bloque lo rotula y no reparte dinero por fuente.
- WhatsApp y Llamadas no tienen fuentes: no muestran el bloque. Sin fuentes cargadas o sin cambios en esa dirección, tampoco (sin error).
- Resumen: el aviso dice la fuente principal («Web −23 % (sobre todo google / cpc)»). Canales propios: columna «Parte de las bajas o alzas del canal» y enlace a Tráfico y Conversión con el canal filtrado. La acción registrada lleva la fuente en el detalle.
- Sin datos nuevos ni cambios en Supabase o Turso. Prueba: `demanda-fuentes.js`.

### 4.12 Acciones · seguimiento (2026-12-15)

- **Pendientes que no arrancan:** acciones en «Pendiente» con más de 14 días desde que se crearon. Distinto de «vencidas». No hay historial de estatus, así que la antigüedad cuenta desde la creación.
- **¿Qué herramienta genera acciones que sí funcionan?** Por herramienta: propuestas, cumplimiento, estimado contra logrado (solo completadas con ambos montos) y porcentaje con resultado. Menos de 5 acciones: «poca base». Se muestra con dos o más herramientas.
- **Acciones abiertas repetidas:** aviso cuando dos abiertas tienen el mismo título (sin acentos ni mayúsculas). No detecta descripciones distintas del mismo tema.
- Los bloques no aparecen si no hay nada que mostrar. La vista por responsable ya existía (filtro y tabla). Sin datos nuevos. Prueba: `acciones-seguimiento.js`.

### 4.13 Centro · alertas altas contra acciones abiertas (2026-12-15)

- Dentro de «Riesgos y desviaciones por atender», un bloque por herramienta: alertas Alta o Crítica (el nivel que ya muestra el Centro, con la subida por persistencia), acciones abiertas y estado: **Sin acción**, **Acción vencida** (todas las abiertas con compromiso pasado), **Con acción** o **Sin alertas altas**. Completadas y canceladas no cuentan como abiertas.
- El cruce es **por herramienta**, no por alerta: una acción abierta de la herramienta cuenta como atención aunque sea de otro tema. El pie del bloque lo dice.
- «Registrar acción» (solo en «Sin acción») abre Acciones con el hallazgo principal prellenado (título, detalle, impacto si hay y referencia). El Gerente ve el resumen; el Analista, además, los títulos de las alertas.
- Sin lectura de acciones el bloque lo dice y no muestra ceros. No cambia lo que publican las herramientas ni agrega datos. Se descartó por ahora agrupar por canal: solo Revisión Diaria publica hallazgos por canal y Demanda no publica sus alertas por canal.
- Pruebas: `calculo-centro.js` (cobertura) y `centro-cobertura.js`.

### 4.14 Hoy · estado de actualización (2026-12-15)

- Engrane arriba a la derecha de Hoy. Si algo está con retraso o atrasado, lleva un número con el total (ámbar o rojo); abre, dentro de Hoy, el tablero «Estado de actualización de los tableros» (con «Volver a Hoy»).
- **Datos por herramienta:** hasta qué fecha llega la venta capturada (corte de la Revisión Diaria), la venta diaria de Comercial, sesiones y pedidos de Tráfico, y negados y búsquedas de Demanda, con el día de la semana. Días desde el dato: 0 o 1 = Al día; 2 a 4 = Con retraso; 5 o más = Atrasado. Sin fecha: «Sin lectura», que no cuenta como alerta.
- **Resúmenes:** cuándo publicó cada herramienta el resumen que alimenta Hoy y el Centro (vigente, desactualizado o de un mes anterior).
- Solo lee fechas que Hoy ya consultaba (se agregó la última fecha de búsquedas); no hay capturas ni cambios en las herramientas. Promociones y Calendario no están incluidos. Un fin de semana sin captura se ve como retraso.
- Cálculo en `centro-calculo.js` (`actualizacion`); pruebas: `calculo-centro.js` y `hoy-estado-actualizacion.js`.

### 4.15 Tráfico y Conversión · brief para la agencia (2026-12-15)

- **Criterios escritos:** en Campañas, el desplegable «Cómo se clasifica una campaña y a quién se le pide» explica con la misma regla para toda campaña los estados (Caída: conversión baja el umbral configurado, hoy 5 %, o más contra sus 28 días previos; Fuga de tráfico; Marginal; Base estable; Escalable; Motor; Poco volumen) y quién actúa.
- **Quién corrige un paso del funnel:** se compara la caída del paso en la campaña contra el mismo paso en el resto del tráfico de su canal (mismo benchmark). Si el resto no cae (menos de la mitad del umbral): **campaña** (calidad o promesa del tráfico, agencia). Si el resto cae el umbral o más y la campaña no cae más del doble: **sitio** (Ecom y TI; a la agencia solo se le avisa). Si cae más en la campaña pero también en el resto: **mixto**. Sin embudo, sin un paso claro o sin base para comparar: «no se puede separar sitio de tráfico» y se revisan ambos. Una alerta de frecuencia suma la petición de revisar frecuencia y exclusiones.
- **Botón «Brief para la agencia»** (campañas por ajustar o escalar): texto copiable con campaña, periodo, estado, qué vemos, lectura (siempre como hipótesis), qué se pide a la agencia (respuesta en 3 días hábiles), qué hacemos nosotros y cómo se medirá. «Registrar acción con este brief» prellena la acción (el detalle se recorta a 600 caracteres; el brief completo se copia desde el botón).
- **Meta (propuesta, constantes en el código):** con caída, la mitad de la brecha a los 14 días y su normal a los 28; sin caída, llegar a 0.7× el promedio de campañas en 28 días; revisión a los 7 días.
- No hay gasto, CPC ni ROAS en los datos: el brief le pide a la agencia gasto, CPC, CTR y las ubicaciones o productos con más clics. No se inventan.
- Fase 2 pendiente: cargar en Demanda el export de GA4 con campaña y producto, para que el brief nombre los productos de cada campaña (requiere tabla y endpoint nuevos en Turso y el Worker, con aprobación).
- Prueba: `brief-agencia.js`.

### 4.16 Demanda y Tráfico · productos por campaña (2026-12-15)

- **Qué entra:** el export de GA4 o Looker con una fila por día, producto y campaña de la sesión (fecha, plataforma, ID y nombre del artículo, campaña, vistas, carritos, compra iniciada, compras, ingresos). No necesita el grupo de canales. iOS y Android cuentan como App.
- **Dónde vive:** solo en Turso (tabla `demanda_ga4_campanas`, clave fecha-canal-campaña-SKU) por el Worker; no hay copia en Supabase. Sin conexión o en modo ejemplo, Demanda lo dice y no guarda nada local. Se carga en Demanda → Productos («Productos por campaña»), con la misma pantalla de revisión, «qué va a pasar» y borrado con control que las otras fuentes.
- **Carga diaria:** cada archivo reemplaza solo las fechas que trae; con «Solo agregar días nuevos» no toca los días ya cargados. Recargar el mismo archivo no duplica filas.
- **Qué calcula el Worker:** `/calc/campanas-productos` devuelve los 5 productos con más vistas de cada campaña en el periodo del brief y excluye las campañas sin nombre de pago («(direct)», «(organic)», «(not set)», «(referral)»).
- **En el brief para la agencia:** si hay archivo que cubre el periodo, el brief nombra esos productos con vistas, carritos y compras, y marca los que agregan al carrito menos de la mitad que el conjunto (con al menos 30 vistas). Si el archivo termina antes del corte, lo dice.
- **Equivalencia de nombres:** el nombre en GA4 no siempre es el de Tráfico. Si coincide ignorando mayúsculas y símbolos, se une solo; si no, el brief ofrece las campañas más parecidas y una persona confirma «Es esta campaña». La elección se guarda en la configuración de Tráfico y se puede quitar. Sin confirmación, el brief sale sin productos como antes.
- **Límites:** sin gasto, CPC ni ROAS; los productos son por campaña (Web y App juntas) y la lectura sigue siendo una hipótesis. Pruebas: `demanda-campanas.js`, `brief-productos.js` y `worker: campanas`.
- **Producción:** la tabla se crea con el bloque nuevo de `worker/schema.sql` y después se despliega el Worker (orden: esquema, Worker, tableros).

**Grupo de canales de la sesión (opcional).** El archivo de productos por campaña puede traer la columna «Grupo de canales predeterminados de la sesión» (también *Session default channel group*). Si la trae, se guarda en la columna `grupo` de `demanda_ga4_campanas`, que entra en la llave (fecha, canal, grupo, campaña, producto): el mismo producto en Paid Search y en Email son dos filas. El Worker (`/calc/campanas-productos`) deja fuera los grupos sin pago (Direct, Organic, Referral, Email, SMS, Push, Unassigned y sus nombres en español) y devuelve `grupos` por campaña; el brief de Tráfico lo nombra («grupo de canales de la sesión: Paid Search»). Sin la columna todo funciona como antes y el cargador avisa que es opcional.

**Migración en producción (con aprobación).** Cambiar la llave obliga a recrear la tabla. Si está vacía: `DROP TABLE demanda_ga4_campanas;` y crear la nueva con `worker/schema.sql`. Si ya tiene datos: crear `demanda_ga4_campanas_nueva` con el esquema nuevo, `INSERT INTO ... SELECT fecha, canal, '', campana, sku, producto, vistas, carritos, checkouts, compras, ingreso, actualizado_en FROM demanda_ga4_campanas`, borrar la vieja, renombrar la nueva y recrear `ix_ga4c_campana_fecha`; después se despliega el Worker con `keep_bindings`.

### 4.17 Perfiles del equipo

**Qué es.** Una sección nueva del portal, «Perfiles del equipo», con su submenú en la barra lateral: Inicio, Gerente, Analista, Procesos y flujos, Tableros y herramientas, y Documentación. Presenta a la Gerencia y al Analista en tres niveles: portada ejecutiva (dos perfiles y el flujo Analista → Entregable → Gerencia → Resultado → Retroalimentación), perfil individual de 10 bloques con índice lateral, e información operativa. Usa los componentes y los colores del portal (`sistema-diseno/`).

**Arquitectura.** Todo se pinta en la misma página, sin marco ni copia del contenido. `perfiles/portal.js` se carga después del script principal de `index.html` y lee directo sus arreglos (`fourPilarsData`, `routineData`, `analystTasksData`, `analystBlocks`, `processDocsData`, `kpisData`, `raciRows`, `glossaryTerms`…) y, para el texto que vive en el HTML de las pestañas del Gerente y del Analista, lo lee de esos mismos elementos. Si cambia un texto del portal, cambia aquí sin regenerar nada. Las pestañas interactivas de Gerente, Analista, Herramientas y Hoy no se tocaron. Enlaces profundos: `index.html#ir=perfiles/<sección>`, `#ir=gerente/<pestaña>`, `#ir=analista/<pestaña>`, `#ir=herramientas/<id>`, `#ir=hoy`.

**Conservación.** La prueba `perfiles-equipo.js` verifica que aparecen todas las actividades (36), bloques de trabajo (34), indicadores (36), RACI (14), glosario (18), procesos (9), pilares y tareas de rutina (22), y que no desborda en móvil.

**Textos «Por validar».** Son propuestas mías, marcadas en pantalla: «Existe para» (Gerente y Analista), la línea de margen y rentabilidad fuera del alcance del Gerente, el alcance B de calidad de datos del Analista, la medición de resultados de acciones y el criterio adicional de acciones medidas.

**Hallazgos de la auditoría resueltos.** (1) «Gobernanza de datos» del Gerente ahora dice «validación funcional de lo que TI implementa en Data Layer, GTM y GA4»; la validación UAT se queda porque el proceso de TI la asigna a la Gerencia. (2) 36 actividades y 34 bloques no son un error: el bloque es la unidad de carga y capacidad, y varias actividades comparten bloque; se explica en Documentación. (3) «Gerencia» es el área y «Gerente» el puesto; se aclara en el perfil. (4) El portal abre en la portada de Perfiles del equipo; «Hoy» y los demás módulos quedan a un clic en la barra lateral.

**Límites.** No hay datos nuevos ni servicios nuevos. Gerente y Analista aparecen dos veces en el menú: como roles con pestañas interactivas y como perfiles de lectura; se pueden fusionar más adelante.

**Tráfico · «Dos números, dos preguntas» (aclaración de lectura).** La brecha contra el promedio de las fuentes se muestra como «referencia, no es pérdida» y con el texto «pedidos de brecha». Solo una fuente con perfil Fuga de tráfico conserva «pedidos que no llegan». El cálculo no cambia: (CR promedio − CR de la fuente) × sesiones. Motivo: un orgánico casi siempre convierte menos que pago y directo, y la brecha no es una caída.

**Productos por campaña · filas sin ID del producto.** Si una fila no trae ID (vacío o `(not set)`) pero sí el nombre del producto, se guarda identificada por el nombre (`nombre:<nombre en minúsculas>`) en vez de omitirse; el brief de Tráfico muestra el nombre. Esas filas no se cruzan con ventas por ID. Las que no traen ni ID ni nombre se omiten y el aviso de la carga dice cuántas son y da ejemplos.

**Tráfico · pares del mismo tipo.** En el perfil de las fuentes, la eficiencia (CR de la fuente ÷ CR promedio de sus pares) y los «pedidos de brecha» se calculan contra las otras fuentes de su mismo tipo (Pagado, Orgánico, Directo, Correo / CRM, Social, Referido), sin contar la propia fuente. Si no hay al menos un par con volumen y pedidos, se compara contra el total del canal. El perfil (Motor, Escalable, Fuga de tráfico, Marginal) usa esa eficiencia; el peso sigue midiéndose contra todo el tráfico.

**Productos por campaña · cruce con Comercial por nombre.** Para los productos que entraron sin ID (se guardan como `nombre:<nombre>`), `/calc/campanas-productos` busca el nombre en Comercial: exacto después de quitar acentos, mayúsculas y espacios repetidos. Si coincide con un solo SKU de Comercial, el brief agrega las piezas y la venta de ese producto en el periodo (todo el sitio, no solo la campaña). Si el nombre coincide con varios SKU, no se suma nada y se dice; si no coincide, también se dice. Los productos con ID no se tocan. El cruce se calcula en cada consulta, fuera de la caché, para que siga a los datos de Comercial. Es una referencia por nombre, no una cifra de la campaña.

**Tráfico · sesiones contra el mes pasado y el año pasado (Paso 1).** Cada fuente / medio compara sus sesiones por día contra los mismos días de la ventana un mes atrás y un año atrás (mes a la fecha 1–17 dic → 1–17 nov y 1–17 dic del año anterior; el mismo día del mes, ajustado al último día si no existe). Usa el historial ya cargado: si el periodo comparado trae menos de 90 % de sus días, dice «Sin dato». Menos del umbral de alertas (5 %) es «Estable»; con muy pocas sesiones, «Poco volumen»; sin sesiones en el periodo anterior, «Nueva». Si el periodo comparado incluye días de evento (Hot Sale, Buen Fin…) se avisa. El detalle de cada fuente trae el bloque «Sesiones» y arriba de la tabla hay un resumen (cuántas fuentes pierden y ganan, y las que más sesiones pierden, con enlace a su detalle). Es una referencia de tráfico: no genera alertas ni acciones por sí sola.

### Hoy · «Tu parte de hoy» (analista y asesor)

- Nuevo bloque arriba de Hoy (`hoyPanelAsesor`, `hoyParte`): pendientes de antes (acciones vencidas primero, luego las que vencen hoy o en 2 días), máximo 3 hallazgos en «Necesita tu atención» (más «otros N»), va bien, no se puede saber, una decisión con lo que se gana y se pierde, y borradores para copiar. Botón «Copiar» con el parte en texto plano.
- Se arma solo con lo que Hoy ya recibe (resúmenes de cada herramienta, acciones y fechas de los datos): sin servicios nuevos ni cifras nuevas. Dueño, fecha y frase de «Lo que haría yo» son una propuesta por regla (decidir hoy: Gerente, para hoy; esta semana: Analista, mañana si es prioridad alta o el viernes); se confirman al «Registrar acción».
- La decisión y su recomendación son una regla (prioridad alta: actuar hoy; si no, esperar con fecha), no un análisis. Los borradores no se envían.
- El detalle anterior («Lo más importante esta semana») queda plegado debajo; no se quitó nada. Prueba: `hoy-asesor.js`.
- «Solo vigilar» (referencia, no es pérdida): las herramientas lo publican en su resumen con `tipo: 'vigilar'` (Tráfico: brecha de una fuente contra sus pares del mismo tipo, desde ≈ 10 pedidos, máximo 2, sin Fuga de tráfico). Hoy lo muestra solo en el parte; no cuenta como riesgo, pendiente ni «Decidir hoy», y el Centro lo ignora. Pruebas: `solo-vigilar.js`, `hoy-asesor.js`.

### Promociones y Calendario publican su resumen para Hoy

- Misma metodología que Revisión Diaria, Tráfico, Comercial y Demanda: lo que falla (decidir hoy), lo que hay que revisar (esta semana), lo que se puede mejorar (oportunidad) y lo que solo se vigila. Máximo 4 renglones y 2 de contexto por herramienta.
- Promociones (`RC.hallazgosHoy`, en `resumen-calculo.js`): ofertas que llevan 7 días o más sin una sola venta y antes vendían (decidir, alta); descuento alto sin efecto (media); banners que no funcionaron (media); lo que funcionó (oportunidad); lectura preliminar y sin base (vigilar). Lo estimado va rotulado como estimado, nunca como observado.
- Calendario (`CC.hallazgosHoy`, en `calendario-calculo.js`): pico sin plan dentro de las 3 semanas de preparación (alta); plan en el mes más flojo y acciones traslapadas (media); picos con tiempo (vigilar). Sin plan cargado no se marcan picos como «sin plan»: se dice que no se puede saber. Las exclusivas quedan fuera de esta primera versión.
- Se publican al abrir cada herramienta con la nube conectada (`publicar-resumen.js`), en las tablas `promociones_estado` y `calendario_estado` (`docs/supabase_resumen_promociones_calendario.sql`, mismo formato y reglas de acceso que `comercial_estado`). Hoy no se rompe si la tabla aún no existe. Sus acciones se registran en Comercial.
- Pruebas: `calculo-hallazgos-hoy.js` y la ampliación de `hoy-asesor.js`.

### Menú del portal: Centro de Dirección como inicio

- Menú principal: 1 Centro de Dirección (pantalla de inicio; el logo también lleva ahí), 2 Hoy, 3 Perfiles, 4 Herramientas. El Glosario queda hasta abajo, aparte, y abre el mismo panel de siempre.
- Gerente y Analista pasan a vivir dentro de Perfiles: cada uno se despliega con «Perfil y alcance» (la página de perfil) y las pestañas de su espacio de trabajo. Solo se despliega el grupo abierto.
- «Inicio» de Perfiles ya no está en el menú (el menú lateral cumple ese papel). La vista general sigue existiendo y se abre desde las páginas de perfil («Volver a la vista general») y con `#ir=perfiles/inicio`.
- Los enlaces viejos siguen funcionando: `#ir=gerente/…`, `#ir=analista/…`; `gerente/centro` abre el Centro. Perfiles abre en Gerente → Perfil y alcance.
- Se conservan los ids y funciones de las vistas (`view-gerente`, `view-analista`, `setManagerTab`, `setAnalystTab`). Prueba: `menu-principal.js`; actualizadas `centro-direccion.js` y `perfiles-equipo.js`.

### Menú: «Tableros y herramientas» y sección «Consulta»

- El cuarto elemento del menú pasa de «Herramientas» a «Tableros y herramientas». Abre el catálogo «Todos los tableros» (las 8 tarjetas con su descripción y su uso en el catálogo del Analista), y debajo siguen los tableros uno por uno.
- Perfiles queda solo con Gerente y Analista. «Procesos y flujos» y «Documentación» salen de Perfiles y viven en una sección «Consulta» al pie del menú, junto al Glosario.
- `#ir=perfiles/tableros` y `#ir=perfiles/procesos|documentacion` siguen funcionando (el primero abre el catálogo).
- `Migrar_Demanda_a_Turso.html` es una utilidad de un solo uso y no es un tablero: no entra al catálogo.

### Acciones: eliminar una acción

- En el cuadro de edición de una acción hay un botón «Eliminar». Pide confirmación en el mismo cuadro («Sí, eliminar» / «No, conservar») y avisa que no se puede deshacer; si la acción solo ya no aplica, se sugiere «Cancelada».
- Se quita de la lista de su herramienta (Revisión Diaria, Tráfico, Comercial o Demanda) con el mismo control de versión que el resto de los cambios: si otra persona guardó antes, se recarga y se avisa; si ya no existe, lo dice.
- Prueba: `acciones-eliminar.js`.

### Hoy solo ejecuta; el Centro de Dirección decide

- **Hoy** queda con lo que se hace hoy: cifras del día (actividades hechas, acciones que vencen hoy, vencidas, próximas 7 días), las actividades del Analista y del Gerente, y las acciones programadas que vencen hoy o ya vencieron. Un aviso de una línea lleva al Centro.
- Las alertas detectadas automáticamente ya no aparecen junto a las acciones programadas. «Tu parte de hoy» (con borradores) y el detalle «Lo más importante esta semana» se mudaron al **Centro de Dirección**, que ahora los separa en «Decisiones para hoy», «Para atender esta semana» y «Seguimiento y lo que va bien» (incluye «solo vigilar»). Las acciones vencidas o por vencer no se repiten ahí: están en Hoy.
- Si de una alerta se decide actuar, se registra la acción (igual que antes) y aparece en Hoy el día de su compromiso.
- Los ids se conservaron (`hoy-asesor`, `hoy-detalle`, `hoy-resumen`); ahora viven dentro de `#centro-raiz`.
- Menú: el botón «Perfiles» vuelve a abrir el perfil de Gerente o Analista (no se queda en Procesos o Documentación), y las pestañas de trabajo (Estrategia, Hub, etc.) abren su vista aunque se pulsen desde Perfiles.

### Demanda · negados: la prioridad dice qué hacer con Abasto

- **Alta = pedir abasto:** el producto se repite (semanas negado ≥ el umbral de «frecuente») y las piezas por semana a cubrir llegan al mínimo.
- **Media = avisar, sin reforzar inventario:** el problema ocurre (se repite o hay interés en alza) pero las piezas por cubrir no llegan al mínimo.
- **Baja = sin refuerzo.**
- El mínimo es «Piezas por semana mínimas para pedir abasto» (10 por omisión), en Configuración. Antes la prioridad sumaba puntos (constancia, monto, interés) y un producto de 3 piezas por semana podía quedar «Alta»; el puntaje se conserva solo para ordenar dentro de cada prioridad.
- «Pedido por sucursal (CSV)» y el seguimiento de pedidos consideran solo la prioridad alta.
- La pestaña «Alertas y acciones» pasa a «Acciones» y ya no repite las alertas: viven en «Alertas tempranas» (y en el Resumen), y desde cada una se registra una acción.
- Prueba: `demanda-negados-prioridad.js`. Pendiente: revisión por sustancia activa, sección de SEO y homologar Resumen y Canales propios.

### Demanda · negados por sustancia activa

- **Una sola sustancia:** las variantes de escritura (acentos, mayúsculas, espacios de más, combinaciones «A + B» o «B/A») se cuentan juntas. Se muestra el nombre que más se repite en el archivo.
- **Pedir y avisar:** cada sustancia indica cuántos de sus productos son prioridad alta (pedir abasto, con las piezas por semana a cubrir) y cuántos son media (avisar, sin reforzar), con una línea de lectura.
- **Orden y tendencia:** se ordena por el monto negado por semana (promedio de las últimas 4), igual que la vista por producto, y muestra si las piezas suben o bajan contra las 4 semanas previas (con menos de 8 semanas no se calcula).
- **Detalle:** cada producto muestra sus piezas por cubrir y abre su ficha de Abasto.
- **CSV:** conserva las columnas anteriores y agrega productos en prioridad media, piezas por cubrir y tendencia.
- No dice si hay una marca sustituta: sin existencias ni ventas de las otras marcas no se puede saber. Prueba: `demanda-sustancia.js`.

### Demanda · Resumen, Canales propios y Alertas tempranas homologados

- **Misma apertura:** las tres vistas empiezan con la misma frase de lectura (qué canales están fuera de rango, sobre qué fuente y el cierre contra el plan).
- **Gráfica una sola vez:** la demanda diaria contra lo esperado vive en «Resumen»; «Canales propios» ya no la repite.
- **Alertas sin duplicar:** el detalle y «Registrar acción» viven solo en «Alertas tempranas». «Resumen» muestra una línea por alerta con enlace a esa pestaña.
- **Mismas etiquetas:** Real, Esperado, Variación, Umbral, Vs. plan, Valor vs. esperado y Estado, en tarjetas y tabla; «Cierre del mes: X % del plan» en la tarjeta. El piso de alerta se llama «Umbral mínimo de alerta (piso)».
- No cambia ninguna fórmula. Prueba: `demanda-homologada.js`. Pendiente: sección de SEO.

### Demanda · negados: el mínimo para pedir abasto, a la vista

- El «mínimo para pedir abasto» (10 pzs/sem por omisión) ahora se edita en la misma pantalla de negados, junto a la lista, y dice cuántos productos que se repiten pasan a prioridad alta con ese valor.
- Si ningún producto llega a prioridad alta, la pantalla lo avisa, explica por qué (cuántos se repiten y cuántas piezas por semana juntan como máximo) y deja probar otros mínimos (5, 3, 2, 1) con un clic, mostrando cuántos productos pasarían.
- No cambia la regla: alta = se repite y las piezas por semana a cubrir (en sucursales con negado constante) llegan al mínimo. Solo hace visible el umbral para ajustarlo con los datos reales.

### Demanda · negados: regla de «pedir abasto» corregida con datos reales

- **Qué fallaba:** el mínimo de 10 pzs/sem (puesto sin ver datos) dejaba en prioridad media a productos que «Qué hacer» ya mandaba a «Subir el pedido a Abasto y Planeación» (por ejemplo, 2 pzs/sem por cubrir en 6 sucursales). Con volúmenes por producto de 1 a 20 pzs/sem y venta negada de miles de pesos por semana, 10 era demasiado.
- **Regla vigente:** Alta = el producto se repite (5 o más de 12 semanas) y en las sucursales donde se niega con constancia (6 o más de 12 semanas) hay al menos el mínimo de piezas por semana por cubrir. El mínimo por omisión es **1 pz/sem** (se edita en la pantalla de negados y en Configuración). La comparación usa las piezas sin redondear.
- Si el producto se repite pero ninguna sucursal tiene negado constante, o no llega al mínimo, es **Media**: avisar a Abasto y Planeación, sin reforzar.
- «Qué hacer» ahora coincide con la prioridad: ya no dice «Subir el pedido» en un producto de prioridad media.
- Quien tenía guardado el mínimo anterior (10) pasa a 1 una sola vez; cualquier otro valor se respeta.

### Demanda · pestaña SEO con Search Console (entrega 1)

- **Datos:** export de Looker Studio con una fila por fecha, consulta y página (clics, impresiones, posición; el CTR no hace falta). Se guarda **por semana** (lunes a domingo) en Turso (`demanda_seo`), ignorando filas con menos de 3 impresiones por semana. Las semanas incompletas en los bordes del archivo no se guardan (pisarían a la semana completa). Cada archivo reemplaza solo las semanas que trae. Solo Web y Google; no hay copia en Supabase.
- **Cálculo** (`herramientas/demanda-seo.js`, endpoint `/calc/seo-oportunidades`): KPIs con pesos reales (CTR = Σ clics ÷ Σ impresiones; posición ponderada por impresiones) contra las 4 semanas previas y el año anterior (364 días). CTR esperado por posición = el que muestran tus propios datos (consultas que no son de marca), quitando el aporte de la consulta evaluada; clics perdidos = impresiones por semana × (CTR esperado − CTR real), **estimado**.
- **Prioridad por consulta, con razones:** Optimizar ya (demanda, posición 4–20 y clics perdidos sobre el mínimo), Demanda emergente (sube y está lejos de la posición 20), Vigilar (pierde clics y posición), Optimizar después, Defender (posición 1–3 o marca) y No optimizar. Mínimos editables en Configuración (50 impresiones/sem, 5 clics/sem, +30 %); lista de palabras de marca en la pestaña.
- **Producción:** tabla `demanda_seo` creada en Turso y Worker desplegado con `keep_bindings`.
- **Pendiente (entrega 2):** cruce con productos (Comercial/GA4), candado de Abasto con negados, contraste con búsquedas del sitio y alerta temprana de caída de clics.
- Pruebas: `calculo-seo.js`, `ejemplo-seo.mjs` (Worker con SQLite) y `demanda-seo.js` (navegador).

### Demanda · SEO entrega 2: cruce con productos, candado de Abasto y alertas

- **Cruce consulta ↔ producto, solo por nombre** (y sustancia activa), sin datos nuevos: se usan los productos de Comercial y los de negados que la herramienta ya tiene. Una consulta coincide con un producto cuando todas sus palabras (sin acentos ni plural ni palabras vacías) están en el nombre. Si no nombra un producto, queda «sin producto identificado»; si coincide con más de 12, es una consulta general y no se juzga su abasto.
- **Candado de Abasto:** si una consulta cae en «Optimizar ya», «después» o «emergente» y **todos** sus productos tienen prioridad alta de abasto (negados), pasa al grupo **Primero Abasto**: no tiene sentido traer más tráfico a lo que no hay para vender. Cada fila muestra sus productos y su estado de negado.
- **Búsquedas del sitio:** las búsquedas internas del mismo periodo que no aparecen entre las consultas de Google (con al menos 10 veces) se listan como demanda que ninguna página orgánica captura, con cuántas salieron sin resultado.
- **Alertas tempranas de SEO** (pestaña Alertas): caída de clics total contra las semanas previas (por omisión −15 %; «Actuar» desde el doble), con la causa probable según impresiones y CTR, y consultas con demanda que pierden posición y clics. Cada una tiene «Registrar acción» pre-llenada. El umbral se edita en Configuración. Con menos de 30 clics previos no hay alerta.
- Pruebas: ampliadas `calculo-seo.js` y `navegador/demanda-seo.js`.

### Demanda · negados: metodología con cuatro estados (persistencia, magnitud y tendencia)

- **Tres señales por producto**, todas con datos ya cargados: **persistencia** (semanas seguidas hasta el corte y semanas repetidas de 12), **magnitud** (piezas por semana a cubrir donde hay constancia, o dinero negado por semana) y **tendencia** (negados de las últimas 4 semanas contra las 4 previas, junto con vistas de GA4 y unidades vendidas cuando existen, la misma lectura de la ficha).
- **Cuatro estados:** *Pedir a Abasto* (persistente, con negado constante en alguna sucursal y piezas por cubrir ≥ el mínimo, o dinero ≥ el umbral); *Avisar: pasa, pero repartido* (persistente y material, sin una sucursal con constancia: revisar el surtido central); *Avisar: se está formando* (aún no persistente, pero sube o las vistas suben, y es material); *Vigilar* (ocasional, poco impacto o ya sin negados en las últimas 2 semanas).
- **Persistente:** 3 o más semanas seguidas, o 5 o más de 12. **Umbral de dinero:** sugerido = percentil 75 del negado semanal de los propios productos; se edita junto al mínimo de piezas. Rescata productos con pocas piezas y mucho valor.
- Cada producto explica su estado en una línea; «Qué hacer», acciones, CSV y resumen usan el mismo estado (la prioridad alta/media/baja interna se conserva: alta = pedir, media = avisar, baja = vigilar).
- **Dinero alto = pedido central:** si el producto es persistente y activo y su negado semanal supera el umbral, es «Pedir» aunque ninguna sucursal tenga constancia; se pide el total repartido (Hyrimoz, Beyfortus, Resotrans, Lenzetto en los datos reales).
- **Validación con datos reales** (negados 1 sep–17 dic, GA4 hasta el 1 dic, ventas de Comercial): 2,265 productos → 93 Pedir, 32 Avisar por repartido, 63 Avisar por formarse y 2,077 Vigilar. La validación encontró dos problemas de datos que ya se corrigen: (1) desde el 2 de diciembre el archivo de negados trae SKU con sufijo «AA» o «AB» (719 con AA; 453 de 453 pares tienen el mismo nombre y nunca coinciden el mismo día y sucursal), lo que partía la historia y rompía el cruce con GA4 y ventas: se une con el SKU base al leer y al importar; (2) GA4 llega al 1 dic y el corte era el 17: las semanas que GA4 no cubre ya no cuentan como «cero vistas».
- Los productos que antes estaban en «Media» se reparten ahora entre avisar y vigilar: revisar los conteos.

### Demanda · negados: se cubre la sucursal, no el producto

- Regla de la gerencia: solo se pide cubrir una sucursal si **esa sucursal** tiene un patrón de negados **constante** (6 o más de 12 semanas) o **seguido** (3 o más semanas seguidas) y sigue negando en las últimas 2 semanas.
- «Pedir a Abasto» exige al menos una sucursal con patrón; las piezas y el dinero a cubrir son solo los de esas sucursales. Mucho dinero repartido entre sucursales sin patrón pasa a «Avisar: pasa, pero repartido» (revisar surtido central), no a «Pedir».
- La tabla por sucursal marca Constante, Frecuente, Seguida, Ocasional o «Ya no se niega», y «Total a cubrir» suma solo las sucursales con patrón. Esto reemplaza el «pedido central» de la nota anterior. La racha mínima por sucursal (3) vive en la configuración de abasto.

### Demanda · negados: SKU sin sufijo «AA» ni «AB»

- Los SKU numéricos con el sufijo «AA» o «AB» se leen y se importan solo con la cadena de números (al leer, al importar y en Turso). Así no se parte la historia ni se pierde el cruce con GA4 y ventas.

### SEO: carga mensual de Search Console

- El archivo puede traer una fila por **mes**, consulta y página (fecha como «Enero», «2026-01» o «Enero 2026»). Se guarda con la fecha del día 1 del mes en la misma tabla `demanda_seo`; sin cambios de esquema.
- Si la fecha trae solo el nombre del mes, el año sale del nombre del archivo (o del año actual) y se puede corregir en «Año del archivo».
- Por mes se ignoran las filas con menos de 10 impresiones (equivale a unas 2 por semana).
- Si todo lo guardado es mensual, el panel compara el último mes contra el mes anterior y contra el mismo mes del año anterior. Las ventanas se llevan a los mismos días (31 contra 30 o 28) para no inventar variaciones. No se mezcla con cargas semanales o diarias en la misma tabla.
- El Worker acepta `ya_ini` y `ya_fin` en `/calc/seo-oportunidades` para fijar el mismo mes del año anterior.

### Demanda: mapa de oportunidades (parte 1)

- Pestaña nueva «Oportunidades» (`herramientas/demanda-oportunidades.js`): junta Search Console cruzado con productos, GA4 por producto, ventas de Comercial y negados, con los mismos datos ya cargados.
- Tres tipos, un producto en uno solo (precedencia Abasto, luego Capitalizar, luego Interés, para no contar dos veces):
  - **Primero Abasto** (responsable Abasto): producto en «Pedir» de negados. Pesos = monto por semana de las sucursales con patrón. **Real.**
  - **Capitalizar ya** (SEO / Contenido): consultas «Optimizar ya» con cruce confiable (no «amplia», no producto en «avisar»). Clics perdidos por semana repartidos entre sus productos × conversión de la ficha (compras ÷ vistas de GA4) × ticket (venta ÷ unidades). **Estimado.**
  - **Interés sin compra** (Comercial): vistas ≥ 200 y conversión menor a la mitad de la mediana de productos con vistas suficientes (mínimo 20 productos de base). Pesos = vistas × (mediana − conversión) × ticket ÷ semanas. **Proyectado.**
- Si falta una fuente se calcula con las demás y se avisa cuál falta; sin ticket o conversión no se inventan pesos («sin estimar»).
- **Parte 2:** tres tipos más, ahora seis, con precedencia Abasto, Capitalizar, Emergente, Catálogo, Interés, Estrella:
  - **Demanda emergente** (SEO / Contenido, proyectado): consultas «emergente» de Search Console con producto en catálogo pero sin página que las cubra, con al menos 50 impresiones por semana. Pesos = impresiones × CTR de primera página (posiciones 5–10 de la curva propia) × conversión típica × ticket típico.
  - **Catálogo faltante** (Comercial, proyectado): búsquedas del sitio de tipo «catálogo» (≥ 5 sin resultado por semana) y consultas de Google sin producto que coincida (≥ 50 impresiones por semana, sin marca ni «Defender»); si el mismo tema viene de las dos fuentes es una sola fila. Pesos suponiendo que convertiría como una ficha típica.
  - **Estrella sin visibilidad** (SEO / Contenido, proyectado): producto en el cuartil alto de venta (mínimo 5 unidades, base de 20 productos) con menos de un cuarto de las impresiones de Google de un producto típico con venta. Puede ser también que sus consultas no coincidan con su nombre.
  - **Variantes de escritura:** «Wegovy 0,25» y «wegovy 0.25» (acentos, mayúsculas, coma o punto decimal, orden de palabras) cuentan como un solo término, en el mapa y en la pestaña Búsquedas.
- **Parte 3: seguimiento de las acciones del mapa.** Al registrar una acción desde una fila se guarda una referencia (`opo:<tipo>:<sku o tema>`) y una foto de lo que se mide de ese tipo (por semana):
  - Primero Abasto: piezas y monto negados (baja = mejora). Capitalizar ya: clics perdidos (baja) y clics de Google (sube). Demanda emergente y Estrella: clics e impresiones de Google (suben). Catálogo faltante: búsquedas sin resultado (baja) y búsquedas del sitio (suben). Interés sin compra: conversión de la ficha y vistas (suben).
  - Cada fila con acción muestra su «Seguimiento» (antes → ahora). Un panel debajo de las tarjetas lista las acciones del mapa con su lectura: si sigue o ya no es oportunidad y, con 4 semanas o más, el resultado del indicador principal. Con acciones maduras se resume «X de Y mejoraron» por tipo, para ver qué tipo de acción mueve la aguja.
  - Si ya hay una acción abierta para esa oportunidad, el botón dice «Ver acción» y no se duplica; con la acción completada se puede registrar otra.
  - Límites: las comparaciones usan la ventana elegida (por semana), así que cambiar de ventana cambia el «ahora». Un cambio en la demanda general (estacionalidad, promociones) puede mover el indicador sin que la acción tenga que ver; por eso se juzga con 4 semanas o más y se muestra la cifra, no solo el veredicto.

### Negados: mínimo de piezas automático y capacidad de Abasto
- **Mínimo para pedir abasto, automático por omisión.** Es la mediana de las piezas por cubrir (por semana) de los productos que ya se repiten, siguen negándose y tienen al menos una sucursal con patrón. Con menos de 5 productos así no hay base y se usa 1. Si escribes un valor queda «Manual» y se respeta; vaciar el campo o «Volver a automático» regresa al cálculo. El dinero mínimo sigue como estaba (percentil 75, editable).
- **Capacidad de Abasto (opcional, vacío = sin tope).** Cuántos productos puede llevar Abasto en «Pedir» a la vez. Los «Solicitado» ocupan lugar y lo liberan al pasar a «Cubierto»; los «Cubierto» y los ya pedidos nunca se mueven; los nuevos entran por dinero por cubrir y el resto queda **en cola** (pasa a «Avisar», con el texto «cumple para pedir, quedó en cola, lugar N» y su pérdida semanal). No se pierde ni se oculta ningún producto.
- **Prueba con tu historial.** Debajo de los campos: en cortes de 4 a 7 semanas atrás, de los productos que la regla habría puesto en «Pedir» (sin tope), cuántos siguieron negándose 3 o más de las 4 semanas siguientes. Mide si el problema persistía, no si pedir fue lo correcto; sin historia suficiente lo dice.
- **Límites.** Con unas 15 semanas de negados la calibración es débil: la mediana puede moverse de una semana a otra. Ninguna regla sabe qué productos son críticos para el negocio ni el costo de pedir; por eso la capacidad la fija una persona.

### Pestaña «Esta semana»: resumen semanal único
- Primera pestaña de Demanda. Junta en una sola lista lo de **Negados** (Primero Abasto y lo que quedó en cola por capacidad), el **Mapa de oportunidades** (SEO / Contenido y Comercial) y el estado de los **canales propios**, sin duplicar: cada producto aparece una sola vez, en el tipo que ya le asignó el mapa.
- Se agrupa por **responsable** (Abasto, SEO / Contenido, Comercial), con hasta 3 por área. Orden dentro de cada área: primero lo **real** (ya negado), luego lo **estimado** y al final lo **proyectado**; después, por pesos. Lo «Cubierto» y la cola van al final. «Ver N más» abre Oportunidades ya filtrada por esa área.
- Las tres cifras de arriba (real, estimado, proyectado) **no se suman**: real es un hecho; las otras son cálculos con supuestos.
- Cada línea permite «Registrar acción» con la misma referencia y foto de partida del mapa (si ya hay una abierta dice «Ver acción» y no se duplica) y muestra su antes y después si ya existe. Abajo, «Seguimiento»: acciones vencidas y acciones del mapa con 4 semanas o más, antes de abrir nuevas.
- «Copiar resumen para la junta» arma un texto plano (qué hay, por responsable, qué está vencido) sin emojis.
- No pide ningún dato nuevo: usa lo ya cargado y avisa qué falta (Search Console, GA4, negados, búsquedas) y qué parte deja de calcularse. La pestaña de inicio por omisión sigue siendo «Resumen».

### Negados: surtido mínimo
- Un producto que se niega varias semanas en las mismas sucursales (las que ya cuentan con patrón: 3 semanas seguidas o 6 de 12) y sigue negándose, pero con pocas piezas (por debajo del mínimo para pedir y del dinero material), ya no cae en «Vigilar»: pasa a **«Avisar: surtido mínimo»** (prioridad media).
- No es un pedido: el texto dice «tener al menos N piezas en [sucursales]», con N = piezas por semana de esa sucursal redondeadas hacia arriba y nunca menos de 1. Va en «Qué hacer esta semana», en el diagnóstico y en la razón corta.
- En «Esta semana» aparece como una línea de Abasto («N productos con surtido mínimo») que lleva a Negados; no pasa por el Mapa de oportunidades. Estos productos tampoco se proponen para «Capitalizar ya» porque siguen negándose.
- **Cliente en los negados (opcional).** Si el archivo de negados trae la columna «Cliente» (nombre o Id, una fila por negado), el tablero muestra cuántos clientes distintos piden cada producto y cuántos volvieron a pedirlo en otra semana; si un solo cliente lo pidió 3 veces o más, lo dice («puede ser una necesidad particular más que demanda general»). Es solo información: no cambia ninguna prioridad.
  - **Privacidad.** El nombre o Id nunca se guarda. El navegador solo lo normaliza (sin acentos, mayúsculas, títulos ni partículas, y sin importar el orden de las palabras) y lo manda al Worker, que lo convierte en un código de 16 caracteres con HMAC-SHA256 y una clave secreta (`CLIENTE_SAL`) que solo existe en el Worker. Solo ese código se escribe, en una tabla aparte de Turso (`demanda_negados_cli`). Sin la clave nadie puede comprobar con un nombre si aparece en la base; sin la clave configurada, el Worker se niega a guardar (503). El Worker solo devuelve conteos (`/calc/negados-clientes`); `/filas/negados_cli` está bloqueada y los códigos no entran en respaldos ni CSV. Al borrar negados por rango se borran también sus códigos. Si algún día se cambia la clave, los códigos anteriores dejan de coincidir: hay que volver a cargar los negados.
  - **Qué cuenta como cliente.** Vacío, genéricos («mostrador», «público en general», ceros, «N/A») y nombres de una sola palabra no cuentan: no identifican a nadie. Dos personas con el mismo nombre completo cuentan como una, y un error de captura cuenta como otra; es una aproximación y el aviso de la carga lo dice.
  - **Límites.** Solo hay clientes desde la primera carga con la columna (el texto dice «con datos de clientes desde…»). Para activarlo en producción hay que guardar el secreto `CLIENTE_SAL` en el Worker y desplegarlo (con `keep_bindings` no se conserva un secreto nuevo: se agrega por la API de Cloudflare), con aprobación.

### SEO: evolución del año

Arriba de la tabla de oportunidades de la pestaña SEO hay un bloque plegable «Evolución del año» con los últimos 12 meses de Search Console. Las oportunidades, emergentes y Abasto no cambian.

- **Clics, impresiones, CTR y posición promedio**, mes a mes, cada uno con una línea punteada gris con el mismo mes del año anterior y, arriba, la cifra del último mes completo con su variación (% en clics e impresiones, puntos porcentuales en CTR, posiciones ganadas o perdidas en la posición). Se pide al Worker un año más de historia (24 meses) para poder comparar.
- **Clics de marca y no marca**, con las palabras de marca que ya existen en la pestaña. Dice qué parte de los clics viene de gente que ya te busca por nombre. Sin palabras de marca muestra un aviso en lugar de la gráfica.
- **Impresiones por tramo de posición** (1–3, 4–10, 11–20, más de 20): parte de las impresiones de cada mes por la posición promedio de cada consulta ese mes; resume cuánto sale en primera página (1–10) contra hace un año.
- **Cifras honestas.** CTR y posición se calculan con pesos reales (Σ clics ÷ Σ impresiones, Σ posición×impresiones ÷ Σ impresiones), nunca promediando meses. Un mes sin datos cargados se ve como hueco, no como cero. Con cargas diarias o semanales, el mes en curso se dibuja más claro y no entra en las cifras grandes ni en las comparaciones. Sin año anterior, la línea gris no aparece y lo dice. Hay tabla alternativa y descripción en cada punto.
- **«Cómo estamos».** Arriba del bloque hay un resumen corto y específico, calculado solo con lo que muestran las gráficas (nada inventado), con botón «Copiar»: **Atención** (una caída contra el mes anterior de clics o impresiones desde el umbral de alerta de SEO, o una posición que empeora 0.5 o más, con las cifras exactas), **Va bien** (clics que suben, posición y parte de impresiones en 1–3 contra el primer mes), **Vigilar** (posición mejor con CTR plano), **No se puede saber** (mes incompleto, falta de año anterior, palabras de marca) y **Qué mirar primero** (conteos de «Optimizar ya» y «Primero Abasto»). Máximo 2 renglones por tema; si no hay nada que decir en un tema, no aparece.
- **Mes incompleto en export mensual.** Con un export mensual (todas las fechas en día 1) no hay forma de saber hasta qué día llega el último mes; se toma como incompleto mientras la fecha de hoy esté antes de su último día. Se dibuja más claro y no entra en las cifras grandes ni en las comparaciones.
- **Con los mismos datos.** Solo usa las columnas que ya se cargan (fecha, consulta, página, clics, impresiones, posición). Ruta nueva de solo lectura en el Worker: `/calc/seo-serie` (una fila por mes); no hay tablas nuevas.
- **Límites.** La posición de un tramo es el promedio mensual de cada consulta, no la posición de cada día. Con pocos meses cargados las gráficas se ven cortas; cargar el historial de 2025 completa la comparación sin cambiar nada más.

### SEO: oportunidades de todo el año (entrega 1)

La pestaña SEO tiene ahora un conmutador «Ahora · últimas semanas» / «Todo el año». «Ahora» es la vista de siempre (Cómo estamos, Evolución del año, oportunidades de las últimas semanas). «Todo el año» mira cada consulta con el año completo, para no quedarse solo con lo que crece hoy:

- **Dónde está el dinero:** tabla con las secciones, cuántas consultas tiene cada una, sus clics del año y lo que se juega, con la etiqueta **Real** o **Estimado**.
- **Cayendo:** clics por mes de los últimos 2 meses completos al menos 30 % debajo de los 3 anteriores, con 30 o más clics al mes antes de caer. Dice si perdió posición (1 o más posiciones) o si cae la demanda con la posición estable.
- **CTR bajo para su posición:** desde 20 mil impresiones, CTR por debajo del 60 % del que el propio sitio logra en esa posición y 300 o más clics por recuperar al año (estimado = impresiones × (CTR esperado − CTR real)).
- **Escalar a posición 1–3:** posiciones 4 a 10, desde 20 mil impresiones y 200 clics de techo; el techo supone llegar a la posición 3 y no es una promesa. Marca «poco clic» cuando el CTR es menor a 0.05 %.
- **Reglas.** Cada consulta aparece una sola vez, en la primera sección que cumple (cayendo, CTR bajo, escalar). La curva de CTR esperado sale de las consultas sin marca (palabras de marca de la pestaña), por posición entera, hereda la anterior con pocas impresiones (mínimo 20 mil) y nunca sube al alejarse de la posición 1. Las consultas de marca no entran a estas secciones. El último mes incompleto se deja fuera. Cada fila tiene «Registrar acción» prellenada.
- **Con los mismos datos y sin tablas nuevas.** Ruta nueva de solo lectura en el Worker: `/calc/seo-anual` (año por consulta con ventanas recientes y previas; devuelve las 6,000 consultas con más impresiones y los totales de todas). Si la lista no cubre todo, el texto dice qué porcentaje de los clics cubre.
- **Entrega 2:** se suman **Subir a primera página** (posiciones 11–20 con 10 mil impresiones o más; el techo supone llegar a la posición 10), **Defender** (posición menor a 3.5 y 2 mil clics o más en el año; es la única sección que incluye las consultas de marca, con su etiqueta; señala los clics por recuperar si el CTR está debajo de la curva), **Demanda emergente** (5 mil o más impresiones en los últimos 2 meses y no más de una cuarta parte de ese ritmo antes; sin tendencia, solo para revisarla pronto) y **Por tema**.
- **Por tema:** agrupa las consultas sin marca por su palabra clave principal (la más repetida de la lista; plurales juntos; se ignoran palabras genéricas como «precio» o «farmacia»). Pide 5 consultas y 1,000 clics al año. Muestra clics por mes antes → ahora, cambio, posición y si cae la demanda (posición estable) o perdió posición. Cruza las demás secciones y **no suma** con ellas.
- **Orden de asignación** (una consulta cuenta una vez): cayendo, demanda emergente, CTR bajo, escalar, primera página, defender.
- **Mazo de acciones (por diagnóstico):** cada fila trae su acción, quién la hace, con qué cifra se cierra y en cuántos días se revisa. Cayendo por posición → SEO revisa qué cambió (se cierra con la posición anterior + 0.5); cayendo por demanda → no es de SEO, va a Catálogo o Comercial; CTR bajo → reescribir título y descripción (se cierra con 80 % del CTR esperado) o descartar si la búsqueda no encaja; Escalar → prioridad alta si la demanda sube, y solo vigilar si baja o casi nadie hace clic; Primera página → una sola acción para todo el grupo; Defender → la marca solo se vigila cada semana, sin marca con CTR bajo se prueba un título 4 semanas; Emergente → confirmar producto, inventario y página y revisar en 4 semanas; Por tema → una acción para todo el tema (demanda → Catálogo; posición → SEO).
- **Reglas del mazo:** una acción por tema cuando varias consultas caen por demanda; máximo 5 acciones de SEO abiertas a la vez (la sexta pide cerrar una); «Descartar» registra una acción ya completada con su motivo y la consulta sale de las secciones y de la curva; las acciones abiertas muestran su seguimiento (cifra al registrar contra la de hoy). Todo con los mismos datos; la agrupación por página queda para otra entrega porque necesita cambiar el Worker.
- **Primero Abasto (cruce con negados):** si hay negados cargados, una consulta cuyos productos (por nombre o sustancia) se niegan todos con constancia pasa de CTR bajo, Escalar, Primera página o Emergente a la sección «Primero Abasto»: se pide abasto antes de optimizar, una sola acción por producto, 14 días, responsable Abasto. Si solo algunos productos se niegan, la consulta se queda en su sección con aviso «avisar a Abasto»; una consulta general (más de 12 productos) no se juzga. Sin negados cargados la sección no aparece y «Escalar» sigue pidiendo confirmar el inventario.
- **Por página:** el Worker devuelve, en `/calc/seo-anual`, la página que más impresiones recibe en cada consulta (en empate, la primera alfabéticamente). Las páginas con 2 o más consultas con acción de SEO (cayendo por posición, CTR bajo, escalar, defender sin marca, emergente) se atienden con una sola acción por página; cada fila lo avisa y la sección «Por página» lista las 10 con más clics. Las acciones de catálogo, abasto y marca no se agrupan por página. Si el servicio es el anterior y no trae la página, todo sigue como antes y la sección lo dice. La primera carga del año tarda unos 8 segundos con el volumen actual; después queda en caché.
- **Pendiente:** Estacionales (necesita 2 años: se activa al cargar 2025).

### Turso: menos lecturas y aviso claro cuando bloquea

El plan gratuito de Turso bloquea las lecturas al llegar a su límite mensual de filas leídas (las escrituras siguen). Cuando pasó (≈ 561 millones en diciembre), todo Demanda que lee de Turso falló con mensajes genéricos. Cambios:

- **El Worker reconoce el bloqueo** y responde 503 con un aviso claro; el tablero lo muestra en SEO («No se pudo leer Search Console», «año por consulta») y en «Datos cargados»: «Turso bloqueó las lecturas… se libera al iniciar el siguiente periodo de facturación o al subir de plan». Cualquier otro fallo de la base sigue siendo un error normal.
- **Menos filas leídas.** «Todo el año» lee la tabla de SEO una sola vez (antes 4 veces: consultas, totales, página principal y conteo). Las consultas de SEO ya no cuentan todas las filas solo para devolver la cobertura (`min` y `max` de fecha salen del índice). El tablero solo usa la fecha final de esa cobertura.
- **Caché.** Los cálculos ya se guardan hasta que cambian los datos de origen; no hay vencimiento por tiempo.
- **Cómo revisar el consumo:** panel de Turso, uso de la organización (filas leídas del periodo y fecha de fin del periodo). Regla para quien agregue consultas: evitar `count(*)` y recorridos repetidos sobre `demanda_seo` (≈ 646 mil filas); una consulta que recorre la tabla completa cuesta ese número de lecturas cada vez que no está en caché.

### Calendario desde Supabase y medición de lecturas de Turso

- **Calendario comercial y Resumen de Promociones leen el histórico de ventas de Supabase**, donde ya vive Comercial (`comercial_registros`), con las funciones `calendario_temporada` y `calendario_ventas_sku` (`docs/supabase_calendario_temporada.sql`). Devuelven el mismo formato que `/calc/temporada` y `/calc/ventas-sku`, así que el cálculo no cambia. Si la función no existe o falla, el tablero usa el Worker como antes; por eso se puede publicar el tablero antes o después de crearlas. Supabase no cobra por filas leídas y el calendario deja de depender del límite de Turso.
- **Sigue en Turso** (por ahora): el plan comercial, las ofertas y las promociones guardadas.
- **Medición de lecturas.** El Worker suma las filas que Turso informa haber leído en cada cálculo y las guarda por ruta y día (`demanda_cache`, claves `uso:ruta:día`). `GET /uso` las devuelve (llamadas, filas leídas, y la mayor lectura de una sola llamada). Sirve para decidir con números qué ruta aligerar. Es el desglose que Turso ya no ofrece.

### Calendario: «Lo que sí se mueve» en cada mes

En «¿Qué promocionamos en…?», sin mover lo que ya estaba (categorías, acciones del año pasado, productos de temporada), cada mes suma dos bloques, en este orden: **«Lo que sí se mueve»** (dato de tus ventas) y **«Posible por la temporada»** (para probar; ver la nota siguiente). El primero muestra tres listas con las mismas ventas ya cargadas (sin pedir datos nuevos):

- **Lo que más vendió el mismo mes del año pasado.** Dato real: los 10 de mayor venta en el último mes completo con ese nombre, con venta, unidades y el cambio contra el mismo mes del año anterior (si no hay año anterior, no se calcula).
- **También suben en el mes.** Productos que llegan a 1.3 veces su mes típico en ese mes y aún no son «de temporada» del mes (su mejor mes es otro, o solo subieron una vez). «Firme» = se repite en todos los años y sube 1.5 o más; si no, «se vio una vez».
- **Con qué aprovechar las categorías en pico.** Para cada categoría en pico del mes (hasta 4), sus 3 productos de mayor venta en ese mismo mes.

El calendario analiza hasta 1,000 productos (antes 400); al leer de Supabase no hay costo por filas leídas. Con solo dos años de historial, lo «firme» es una señal inicial: se fortalece conforme se acumulen años.

### Calendario: contexto del mes fuera de las ventas y solo lo promocionable

- **Solo lo que se puede promocionar.** «Qué podríamos vender» ya no sugiere alta especialidad ni prescripción por defecto: una casilla («Solo categorías que se pueden promocionar») limita las tres listas a venta libre y cuidado personal. La lista de categorías es un supuesto editable (`PROMOCIONABLES` en `calendario-contexto.js`, con los nombres como aparecen en Comercial). Endocrinología queda fuera de las listas porque solo algunos productos tienen indicación de control metabólico aprobada para publicidad y el sistema no sabe cuáles; aparece en el contexto con aviso.
- **«Posible por la temporada» (contexto de enero fuera de tus ventas).** Siete puntos del mes (temporada respiratoria, defensas y energía, piel seca, monitoreo en casa, alergias, digestivo, salud metabólica), cada uno con su nivel de certeza: *verificado con fuente* (con enlace y fecha de consulta), *criterio general* o *hipótesis por comprobar*, y con aviso de validar con Regulatorio donde aplica.
- **Contraste con tus ventas.** Bajo cada punto, el índice del mes en cada año de cada categoría relacionada (venta del mes ÷ promedio mensual de ese año; 1.00× = mes típico) y su lectura: subió todos los años, estuvo por debajo todos los años, sin diferencia, sin patrón (un año sí y otro no), una sola observación o sin ventas de esa categoría. El contexto externo propone una hipótesis; las ventas dicen si se cumple.
- **Para probar.** Debajo de cada categoría, ideas de principios activos, tipos de producto y marcas (nombre comercial) de conocimiento general del sector, marcando «ya tienes N» cuando el nombre aparece entre tus 1,000 productos de mayor venta. No están verificadas contra el catálogo, su disponibilidad ni su clasificación de venta libre: Comercial y Regulatorio las confirman. Endocrinología no lleva sugerencias. Estar presente cuenta aunque la categoría venda poco: lo flojo en ventas se lee como candidato a prueba, no como descarte.
- **Tendencia en «Qué podríamos vender».** «También suben» va de los que más suben a los que menos (primero los firmes), y en las categorías en pico se muestran los 3 productos que más venta ganaron contra el mismo mes del año anterior (diferencia en dinero, que no se infla con bases chicas); sin año anterior, por venta. «Lo que más vendió» sigue siendo por volumen, porque es dato real.
- **Mantenimiento.** El contexto vive en `herramientas/calendario-contexto.js` y se revisa cada trimestre; los demás meses se agregan con la misma estructura. No se consulta internet en vivo ni se usa ningún servicio nuevo.
- **Pendiente de confirmar.** El artículo exacto del Reglamento de la Ley General de Salud en materia de publicidad sobre medicamentos de prescripción; las fuentes consultadas son secundarias.

- **«Para copiar y pegar» (lista de trabajo con SKU).** Debajo de los dos bloques, una sola lista que junta, sin repetir SKU, los 10 productos de mayor venta de cada categoría promocionable en el mes de referencia y las ideas «Para probar» que aparecen en tus productos (coincidencia por nombre; se descartan los textos de `excluir`, p. ej. paracetamol con tramadol, Avène Cleanance, zinc en Stresstabs). Cada renglón trae SKU, venta del mes con unidades, **mes típico** (promedio de los 12 meses anteriores), venta del año anterior, último mes con venta, motivo y **evidencia**: *validado con tus ventas* (al menos 5 unidades y venta del mes 1.3 veces su mes típico o más), *en catálogo sin repunte*, *en catálogo sin ventas en el mes*, *sin ventas recientes* (3 meses) o *no está entre tus 1,000 de mayor venta*. Vienen marcados los que vendieron o están en catálogo sin aviso; los inactivos y las ideas sin SKU, no. Dos botones copian: **para Excel** (12 columnas separadas por tabulador, la última «Venta libre (Regulatorio)» vacía para que Regulatorio la llene) y **texto para la parrilla** (por categoría, una línea por producto; se puede ver antes en la vista previa). Solo usa las ventas por SKU ya cargadas (top 1,000): no pide datos nuevos ni escribe en ningún lado. Con 1 a 3 unidades por SKU ninguna diferencia concluye: la lista sirve para probar, no para demostrar; que sea de venta libre no se puede saber con los datos del tablero.

- **Relación activo → marca en «Para copiar y pegar».** Un producto del catálogo casi nunca dice su activo en el nombre (Redoxon no dice «vitamina C»), así que cada idea de tipo activo lleva también las marcas que lo contienen (p. ej. vitamina C → Redoxon, Cebión; paracetamol → Tempra, Tylenol, Panadol; ibuprofeno → Advil, Motrin; naproxeno → Flanax, Apronax; ambroxol → Mucosolvan; bromhexina → Bisolvon; loratadina → Clarityne; cetirizina → Zyrtec). Si el SKU se encontró solo por la marca, la fila avisa «Coincide por la marca (…): confirma que lleve el activo» y el aviso viaja en la columna Motivo del Excel. Son relaciones de conocimiento general del sector, no verificadas contra tu catálogo: Comercial las confirma. Los activos que no existen en tus ventas (p. ej. ambroxol, ibuprofeno, naproxeno, que dieron cero SKU) siguen saliendo como «No está entre tus 1,000 de mayor venta».

- **Catálogo completo y filtro de categorías en «Para copiar y pegar».** La búsqueda de ideas ahora respeta el filtro de categorías promocionables: un SKU de prescripción o alta especialidad (p. ej. Bedoyecta en Oncología, Mucosolvan ampolletas en Neumología, naproxeno 550 en Ortopedia) ya no se sugiere por coincidir en el nombre. Una consulta de solo lectura al catálogo completo (28/12/2026, ventas de 13 meses) permitió separar dos casos para las ideas sin SKU: **«Sin SKU con ventas en 13 meses · por agregar»** (el activo o marca no existe en tus ventas: ambroxol, bromhexina, guaifenesina, dextrometorfano, N-acetilcisteína, vitamina D, magnesio, melatonina, cetirizina, desloratadina, Vicks, Strepsils, Supradyn, Cebión, Robitussin, Panadol, entre otros; lista `SIN_VENTAS` en `calendario-contexto.js`, con fecha de consulta) y **«No está entre tus 1,000 de mayor venta»** (el resto). La lista `SIN_VENTAS` es una foto con fecha: se vuelve a consultar cuando cambie el catálogo. Se quitó Mejoral como marca del ácido acetilsalicílico (Mejoralito es pediátrico de paracetamol) y se excluyó «nasus/nasal» de ácido hialurónico.

- **Etiqueta «Pediátrico» en «Para copiar y pegar».** Los productos cuyo nombre indica uso pediátrico (PED, INF, infantil, PDA, bebé) llevan la nota «Pediátrico (por el nombre del producto)», también en la columna Motivo del Excel. Solo informa: no excluye ni desmarca nada, porque los pediátricos de venta libre se pueden promocionar y la temporada respiratoria de enero también les pega. Se detecta por el texto del nombre: un pediátrico con otro nombre no se etiqueta.

- **Búsqueda de las ideas en todo el catálogo y exclusiones de prescripción.** La lista «Para copiar y pegar» ya no depende solo de tus 1,000 productos de mayor venta (los productos de las ideas venden poco y no entraban). Al elegir el mes, el tablero pide a Supabase la función de lectura `calendario_ideas_sku` (SQL en `docs/supabase_calendario_ideas.sql`, **se aplica solo con aprobación**): devuelve las ventas por SKU y mes de los productos que coinciden por nombre con los activos y marcas del mes, con ventas en los últimos 13 meses y de categorías promocionables (máximo 400). Si la función no existe o falla, la lista sigue con el top 1,000 y lo avisa en pantalla. Con la búsqueda completa, una idea sin producto se etiqueta «Sin SKU con ventas en 13 meses · por agregar» sin depender de la foto fechada.
  **Exclusiones.** Algunos productos de prescripción o alta especialidad vienen con una categoría «promocionable» en los datos (Erleada, Clexane, Finatak, Traxacord, Palexia, Versatis, Ryaltris, Bacmune, Uromune). `EXCLUIR_SKU` y `EXCLUIR_PATRONES` en `calendario-contexto.js` (lista inicial, la valida Regulatorio; los inyectables y ampolletas se descartan por el nombre) los sacan de «Lo que sí se mueve», de las ideas y de la lista, y un detalle plegable dice cuántos se dejaron fuera y por qué. Pendiente de Regulatorio: revisar casos dudosos que no se excluyeron (p. ej. Hidroferol, Milda, Misdapre, nutrición enteral).

- **Banner de venta libre u oferta.** La lista «Para copiar y pegar» y «Lo que sí se mueve» proponen todo lo que dicten la tendencia, la demanda y el calendario, también la especialidad (ya no se filtra por categoría; el filtro «Ver solo venta libre» queda apagado y se puede encender). Cada producto lleva un tipo de comunicación: **Banner específico** (venta libre: OTC, dermatología, medición; los banners hablan del producto y la temporada) o **Solo oferta** (todo lo demás, incluidos los de prescripción mal clasificados en `EXCLUIR_SKU`/`EXCLUIR_PATRONES`: se dice que lo tenemos y lo vendemos, sin remedios ni claims). El tipo sale con la marca **OTC** (banner específico) o **No OTC** (solo oferta) en pantalla, en el Excel (columna «Tipo de comunicación») y en el texto para la parrilla. Pendiente de Regulatorio: validar la lista de categorías de venta libre (`PROMOCIONABLES`).

- **«Qué proponer en [mes]»: una sola sección por tema.** «Posible por la temporada» y «Para copiar y pegar» se fusionaron: cada tema del mes (con su certeza, su texto, su aviso de Regulatorio, la lectura de tus ventas por categoría y su fuente) abre un grupo, y debajo van sus productos con SKU, evidencia y la marca OTC / No OTC. Lo que no cae en ningún tema va al final en «Otros de mayor venta del mes». El Motivo ahora incluye **«Dónde»**: OTC → Banner onsite específico (Promociones onsite); No OTC → Oferta de producto (Ofertas de producto). Es una sugerencia por tipo, no un dato. Se conserva todo lo que traía la lista (venta del mes, mes típico, enero del año anterior, último mes con venta, avisos y notas, Excel y texto para la parrilla). Las ideas «Para probar» ya no son una línea aparte: son filas con SKU dentro de su tema.

**Parrilla del Home en «¿Qué promocionamos en…?».** La pestaña `¿Qué promocionamos en…?` ahora arma, para el mes elegido, qué va en cada espacio del Home de la tienda: hero de 3 slides, barra de 6 accesos, carruseles, banner doble 50/50 y banner de cierre institucional (módulo `calendario-parrilla.js`). La lista anterior pasó a la pestaña `Lista de trabajo del mes`. Reglas, revisadas en pantalla sobre lo que se dibuja en cada mes: 1) arriba (slides 1 y 2 y primer carrusel) solo base real (Top 10 del mes o crecimiento de 1.7× o más contra un mes típico), las apuestas de temporada van desde el slide 3; 2) nada «solo oferta» ni de prescripción en hero, banner doble ni carruseles; todo eso va a una bandeja de exclusiones y solo sale por el banner de cierre; 3) lo que no vendió en 13 meses va a «Por agregar al catálogo» y no se dibuja; 4) lenguaje sanitario sin «cura», «control», «remedio», «previene» ni «garantiza». Enero usa los textos y SKU curados por Comercial con las cifras vivas; los demás meses salen como borrador automático marcado «Revisar texto» (productos y cifras por regla; títulos desde los temas del mes, que hoy solo existen para enero). Imágenes y precios son marcadores: no están en los datos. Sin pedir datos nuevos ni tocar la base.

**Columna «Oferta / temporalidad» al copiar.** El Excel de «Qué proponer» ahora trae, junto a Categoría, el título de la oferta o temporalidad a la que pertenece cada producto (por ejemplo, Respiratorios y Analgésicos: «La temporada respiratoria sigue activa»); lo que no entra en un tema del mes dice «Otros de mayor venta del mes». El texto para la parrilla lo repite junto al nombre de cada categoría. Sale de los temas del mes que ya existen (`CX.temaDe`); no pide datos nuevos. El Excel pasa de 13 a 14 columnas.

**Fichas para pauta y redes.** En «¿Qué promocionamos en…?» (vista operativa) cada bloque del Home trae una ficha con dos partes. «Qué comunicar» es una propuesta de redacción: mensaje central, imagen sugerida, a quién, dónde va (Home, redes, pauta de prueba) y qué evitar; Comercial y Regulatorio la validan. «Por qué está aquí» sale de datos: la temporada del tema (con su certeza, fuente y fecha de consulta), la tendencia de la categoría contra un mes típico y lo que ya se vende en el mes, con cada cifra diciendo de qué mes es y contra qué se compara; «regular» solo si el producto vendió en el mes de este año y en el mismo mes del año anterior, y con menos de 5 unidades se avisa base baja. Hay botón «Copiar ficha» y «Copiar todas las fichas». El Excel de «Qué proponer» suma tres columnas: Mensaje central (propuesta), Dónde va (propuesta) y Por qué (temporada, tendencia y venta); pasa a 17 columnas. Los textos de las fichas hoy existen solo para enero; los demás meses salen con las cifras de ventas y dicen «Falta registrar la temporada de este mes». Sin datos nuevos.

**Calendario de 12 meses con el mismo método.** Los meses de febrero a diciembre ya traen temas de contexto, igual que enero: cada tema declara su certeza (verificado, general o hipótesis), su fuente con enlace y fecha de consulta cuando es «verificado», y su ficha de pauta y redes (propuesta). Fuentes consultadas el 30/12/2026: temporada de influenza (semana 40 a 20, SSA CDMX), polen (Semarnat vía Milenio y Posta), temporada de calor (semana 12 a 40, N+), lluvias y dengue (Milenio y UnoTV), calendario SEP 2026-2027 (inicio 31 de agosto), calendario de fechas de salud 2026 de la OPS (hipertensión 17 de mayo, diabetes 14 de noviembre, octubre cáncer de mama) y las medidas por frío de la SSA (El Universal). Las fechas comerciales (Hot Sale, Buen Fin) van como hipótesis con aviso de confirmarlas con Marketing, y las fiestas y regalos como criterio general sin fuente puntual. Con esto, la parrilla de cada mes sale como borrador con la temporada y la ficha completas; solo los textos y SKU curados siguen siendo de enero. Los temas de Gastroenterología, cáncer de mama y fiestas patrias van por el canal «validar» (solo lo de venta libre, con Regulatorio). Cuando se quiera actualizar, se revisan las fuentes cada trimestre.

**Ideas para probar en las categorías que no las tenían.** Sueros, Cuidado del Bebé, Cuidado Oral, Material de Curación y Bienestar Sexual ahora traen ideas (tipos de producto, principios activos y marcas), de conocimiento general del sector. Son propuestas: Comercial confirma si las tiene y Regulatorio su clasificación. Con esto, toda categoría de los temas públicos de los 12 meses tiene ideas para probar, y la búsqueda en todo el catálogo las encuentra igual que las demás (si no venden, salen «Sin SKU con ventas en 13 meses» o «Por agregar»).

**Parrilla de febrero a diciembre con el mismo formato que enero.** Cada mes trae ahora sus textos propuestos en el Home (hero, banner doble, títulos de carruseles y los 6 accesos rápidos), escritos a partir de los temas del mes, y ya no marca «Revisar texto» en cada bloque. Los productos y las cifras siguen saliendo de tus ventas por reglas. Un solo aviso arriba dice que es borrador: los textos son una propuesta y los validan Comercial y Regulatorio. Se agregó el tema «El calor sigue» a julio para que todos los meses tengan 4 temas públicos. Las pruebas exigen que cada mes tenga sus textos y que ninguno use palabras prohibidas. Enero conserva sus textos y SKU curados.

**Lista de trabajo de unos 230 SKU por mes, con festividades.** La lista «Para copiar y pegar» (y su Excel) pasa de los 10 de mayor venta por categoría más las ideas a una meta de unos 230 SKU por mes, como enero. Se completa en este orden: 1) productos que vendieron en el mes de referencia, primero los de las categorías de los temas del mes; 2) productos en catálogo que venden en otros meses. Nunca repite un SKU, no mete inactivos (sin ventas en 3 meses) y respeta la lista de exclusiones. Cada fila dice su bloque: «se vende hoy», «se vende y lo pide la temporada», «lo pide la temporada (posible)» o «por agregar al catálogo»; el Excel trae esa columna nueva antes de «Venta libre (Regulatorio)» (ahora 18 columnas). Con el tamaño real del catálogo (1,637 SKU con ventas en 13 meses en las 13 categorías promocionables) los 11 meses de febrero a diciembre llegan a la meta. Se agregaron 11 festividades y fechas de salud (Día de la Mujer, Semana Santa, Día Mundial de la Salud, Día del Maestro, Lactancia, Día de los Abuelos, Lavado de Manos, Halloween, Día de Muertos, Black Friday y Navidad) al final de los temas de cada mes, con su ficha; no mueven los textos del Home. Semana Santa y Black Friday son fecha móvil o comercial: salen como hipótesis con aviso.

## 5. Indicadores y fórmulas revisadas

Las definiciones viven en cada herramienta y en el glosario del portal; no se cambió ninguna fórmula. Revisado para el Centro: cumplimiento = Σ real ÷ Σ plan; brecha = real − plan; sin plan o sin venta → «sin datos» (nunca 0, NaN ni Infinity); nada se suma entre canales salvo venta y plan, que comparten unidad. Conversión, AOV, UPT y AUR no se agregan entre canales.

## 6. Auditoría de seguridad (con lo que el código hace de verdad)

- **No hay seguridad por roles.** El perfil Gerente/Analista solo filtra la vista; el acceso es una **clave compartida** que autoriza el dispositivo (RPC `tablero_es_dispositivo_autorizado`). Cualquier persona con la clave ve ambos perfiles. Está dicho en pantalla.
- Las claves del repositorio público son la **clave anónima de Supabase** (rol `anon`, pública por diseño; los datos los protege RLS). Los tokens de Turso viven solo como secretos del Worker, no en el repo.
- Preferencias del perfil, nombre y «hecho» de Hoy se guardan en `localStorage` del navegador; no contienen datos de clientes.
- Los enlaces que publican las herramientas se validan contra una lista (`herramientas/*.html#vista=…`); un enlace externo no se pinta (prueba incluida).
- Pendiente de decisión del propietario (no se tocó infraestructura): rotar la clave compartida, y valorar autorización real por usuario si se necesita separar perfiles.

## 7. Pruebas

Ver el informe de la sesión. Nuevas: `calculo-centro.js` (21 comprobaciones numéricas) y `navegador/centro-direccion.js` (bloques A–E, estados sin nube/vacío, enlace seguro, nivel Analista, sin errores y sin desborde propio a 1280, 390 y 320 px). Ambas están en `ejecutar.sh`.

## 8. Limitaciones conocidas

- El Centro muestra el mes, la proyección de cierre y el puente **tal como los publica la Revisión Diaria**; las metas por categoría siguen en Comercial. **Por verificar con datos reales:** que la proyección de cierre y las metas que muestra Comercial no contradigan a las de la Revisión Diaria (usan fuentes de venta distintas).
- Si la Revisión Diaria no se ha abierto con la nube conectada desde esta versión, el Centro avisa que el pacing está en formato anterior y no muestra el mes hasta que se publique.
- Solo Revisión Diaria y Comercial publican impacto en pesos; Tráfico y Demanda publican estimados en pedidos o piezas, y otros hallazgos no traen cifra. La persistencia cuenta días desde la primera publicación seguida: si un hallazgo desaparece y reaparece, reinicia.
- La regla de persistencia (3 días) es del Centro y no está respaldada por un histórico de las herramientas.
- Sin la clave compartida o sin nube, el Centro lo indica y no muestra cifras.
- A 320 px el portal ya tenía ~11 px de desborde horizontal por otros bloques (anterior a este cambio); el Centro no lo aumenta.
- No validado con datos reales ni con la clave de producción desde este entorno; las pruebas usan datos simulados en el navegador.
- Fuera de este alcance y **no implementado**: demás mejoras detalladas del encargo para Revisión Diaria (descomposición adicional), Tráfico (ingresos por sesión por fuente), Comercial (contribución por categoría ampliada) y Demanda (tres bloques separados), y vista de acciones por rol. Quedan como siguientes pasos; varias ya existen en parte (ver sección 1).

## 9. Archivos

Nuevos: `herramientas/centro-calculo.js`, `docs/AOGD/evolucion_integral.md`, `.claude/skills/verificacion-tableros/calculo-centro.js`, `.claude/skills/verificacion-tableros/navegador/centro-direccion.js`, `.claude/skills/verificacion-tableros/navegador/centro-publicacion.js`.
Modificados: `index.html`, las cuatro herramientas (solo su publicación al resumen), `herramientas/tailwind.css`, `.claude/skills/verificacion-tableros/ejecutar.sh`.

## 10. Conservado, corregido, mejorado

- Conservado: los cinco tableros, Promociones, Calendario, identificadores, importaciones y exportaciones, datos y esquema (cero cambios de datos).
- Corregido: acciones canceladas contadas como abiertas en el portal; resultado de la acción no disponible para el portal.
- Mejorado: lectura ejecutiva integrada (Centro de Dirección) y navegación contextual a cada herramienta de origen.

## 11. Demanda · Negados: aviso «Confirmar antes» con pocos clientes distintos (27/12/2026)

- **Qué cambia:** un producto en «Pedir» con datos de clientes y menos de 10 clientes distintos (últimas 12 semanas) muestra «Confirmar con Abasto antes de pedir» en «Qué hacer», la ficha y una etiqueta «Confirmar antes». Solo informa: no cambia la prioridad, el orden, el surtido mínimo ni el tope de capacidad. Sin datos de clientes no se marca nada.
- **Por qué:** prueba con historial (clientes del 19/ene al 20/dic, 32 cortes semanales, 493 casos «Pedir» de 111 productos; acierto = se siguió negando en al menos 3 de las 4 semanas siguientes). Con menos de 10 clientes acertó 13 de 53 (25%); con 10 o más, 336 de 440 (76%), igual en abr-ago y sep-nov. Con 1 solo cliente, 0 de 7.
- **Orden:** se probó ordenar por clientes dentro de «Pedir». La mejora fue chica (174 a 181 de 238 en la mitad alta) y dependía del tamaño de banda; además hundía productos de mucho dinero. No se aplicó: el orden sigue por dinero.
- **Limitaciones:** los casos se repiten entre semanas; más clientes suele ir con más piezas y no se separó ese efecto; los conteos son aproximados (homónimos cuentan como uno, errores de captura como otro); «acierto» es persistencia del negado, no resultado del pedido.
- **Datos:** sin tablas, endpoints ni fuentes nuevas; usa los conteos que el Worker ya devuelve. Solo conteos, nunca nombres ni códigos.
- **Archivos:** `herramientas/Demanda.html`, `.claude/skills/verificacion-tableros/navegador/demanda-clientes.js`, `docs/AOGD/evolucion_integral.md`.

## 12. Demanda · Negados: «Qué hacer esta semana» con lista completa y seguimiento de lo solicitado (27/12/2026)

- **Qué cambia:** las tres tarjetas resumen pasan a tres secciones con la lista completa. **1 · Pedir:** una fila por producto con razón, sucursales y piezas (`SUCURSAL: N pzs`), piezas a cubrir, dinero negado por semana, dinero por cubrir, clientes distintos y estado. **2 · Avisar:** separado por lo que se pide (en cola, surtido mínimo, repartido, formándose), con el dinero negado de cada grupo y los 6 primeros visibles. **3 · Dar seguimiento:** embudo (por solicitar, solicitados, vencidos, cubiertos), fecha de solicitud, días esperando, fecha prometida por Abasto (capturada por la persona) y estado en plazo, vencido o sin fecha.
- **Dinero:** «negado» es lo que se dejó de vender (real, o estimado con «~»); «por cubrir» es la parte negada en sucursales con constancia y es un **techo estimado de lo recuperable**, no una promesa: no todo cliente compra después.
- **Solicitado a Abasto:** el chip pasa a «Solicitado a Abasto · dd/mm» al marcarlo; cada fila tiene «Marcar solicitado» y «Cambiar estado…». El botón del bloque marca de una vez los «Pendiente» de Pedir, sin tocar los solicitados o cubiertos y dejando pendientes los de «Confirmar antes» (menos de 10 clientes); se puede deshacer mientras no se recargue la página.
- **Acciones:** «+ Acción» en cada fila abre la ventana de Acciones ya llena (`ref` `neg:<sku>`; si hay una abierta, abre esa y no duplica). «Una acción para Abasto con la lista» crea una sola (`ref` `neg-lote:<corte>`).
- **Datos cargados (solo Negados):** la tarjeta pasa a un chip con el rango y el aviso «faltan días»; abre un popup con las mismas funciones (rango, filas, meses, agregar y borrar).
- **Datos:** la fecha prometida se guarda como campo `p` en `config.pedidosAbasto`, el mismo registro que ya guardaba el estado. Sin tablas, endpoints ni fuentes nuevas; no cambia Turso, Supabase ni el Worker.
- **Límites:** el estatus y la fecha dependen de que la persona los capture; no se infieren. «Recuperable» es un techo. Con los negados reales al 20/12 salen 16 en Pedir y 123 en Avisar.
- **Archivos:** `herramientas/Demanda.html`, `.claude/skills/verificacion-tableros/navegador/demanda-semana-negados.js`, `docs/AOGD/evolucion_integral.md`.

## 13. Demanda · «Borrar…» de negados: negados y clientes juntos o ninguno (28/12/2026)

- **Problema:** al borrar un rango de negados, el tablero borraba los clientes de ese rango sin comprobar que los negados sí se hubieran borrado. Con la política de seguridad de Supabase (solo dispositivos autorizados pueden borrar), un borrado sin permiso devuelve 0 filas sin error, y el espejo en Turso iba en una cola sin esperar su resultado: los negados se quedaban y los clientes se iban.
- **Qué cambia:** se cuenta lo que borró Supabase; si fueron 0 filas se corta con un mensaje claro y no se toca Turso ni los clientes. Si borró, se espera el borrado en Turso y solo entonces se borran los clientes. El aviso final dice cuántas filas de negados y cuántos registros de clientes se borraron, y si falló un paso lo dice (no el genérico «no se aplicó ningún cambio»).
- **Revisado en solo lectura:** hoy Supabase y Turso tienen los mismos negados por mes (35,961 filas) y la política de borrado de `demanda_negados` exige dispositivo autorizado. No se probó el borrado contra datos reales.
- **Límite:** no es una transacción entre Supabase, Turso y clientes; si falla un paso intermedio queda dicho en el aviso y se repite desde «Borrar…».
- **Archivos:** `herramientas/Demanda.html`, `.claude/skills/verificacion-tableros/navegador/demanda-borrar-negados.js`, `docs/AOGD/evolucion_integral.md`.
