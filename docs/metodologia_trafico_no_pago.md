# Calidad del tráfico no pagado: orgánico (SEO), directo y CRM

Complemento de `docs/metodologia_calidad_trafico.md` (tráfico de pago). Misma arquitectura, mismas reglas de honestidad con los datos, pero **preguntas, referencias, decisiones y dueños distintos**, porque estos tres tráficos no se compran: se construyen, se heredan o se envían. Versión operativa (Fase 0). Pesos, bandas y umbrales: **propuesta por calibrar**.

## 1. Por qué no se evalúan como el tráfico de pago

| Rasgo | Pago | Orgánico (SEO) | Directo | CRM |
|---|---|---|---|---|
| Qué es | Se compra | Se gana (visibilidad en buscadores) | Se hereda (marca, recompra) y se mezcla con tráfico sin etiquetar | Se envía a clientes propios |
| Dueño de las decisiones | Paid Media | SEO / Contenido | Nadie lo controla directamente | CRM |
| ¿Se puede «escalar»? | Sí, con presupuesto | Se **crece** con contenido y SEO técnico | No: se **protege** y se **limpia** su atribución | Sí, ampliando audiencia o frecuencia, con cuidado |
| Referencia natural | Promedio del pago del mismo canal | **Su propia historia** y el mismo periodo del año anterior | Su propia historia y los eventos comerciales | Su historia y un **grupo de control** |
| Control económico | CPA / ROAS | No hay CPA: ingreso por sesión y dependencia del canal | No hay CPA: ingreso por sesión y atribución limpia | Ingreso por mensaje y guardas de salud de la base (bajas, quejas) |
| Riesgo principal | Pagar por tráfico malo | Perder visibilidad sin notarlo | Creer que el directo es marca cuando es tráfico mal etiquetado | Atribuir al mensaje ventas que habrían ocurrido igual |

**Frontera (igual que en pago):** Ecommerce diagnostica con datos de comportamiento on-site y recomienda; **SEO, Marketing y CRM deciden y ejecutan**. No se audita el contenido de los mensajes, ni la estrategia de palabras clave, ni la segmentación.

## 2. Arquitectura común

| Nivel | Qué evalúa |
|---|---|
| 1. Fuente / canal | Orgánico: buscador (Google, Bing…). Directo: el canal completo. CRM: canal de mensaje (correo, SMS, push, WhatsApp) |
| 2. Detalle | Orgánico: página de destino o categoría. Directo: página de destino y picos por fecha. CRM: campaña o automatización (boletín, carrito abandonado, recompra, promoción) |
| 3. Diagnóstico y acción | Hallazgo → causa probable → acción → responsable → plazo → validación (misma ficha que en pago) |

Web y App se evalúan por separado. Las dos puntuaciones se conservan donde aplican: **calidad/respuesta** y **conversión (CPS)**, con los mismos indicadores post-clic (vistas de producto y carritos por sesión, checkouts por carrito, pedidos por checkout, CR e ingreso por sesión). Cambian la referencia y el vocabulario de la decisión.

## 3. Orgánico (SEO)

**Pregunta central:** ¿el tráfico orgánico crece o se sostiene, trae usuarios con intención y convierte?

### Indicadores
| Indicador | Fórmula | Para qué |
|---|---|---|
| Volumen vs referencia | sesiones del periodo ÷ promedio de sesiones equivalentes de las 12 semanas previas (y mismo periodo del año anterior, si existe) | ¿Crece o cae la visibilidad? |
| Intención de producto | vistas de producto ÷ sesiones | ¿Llega a fichas? |
| Intención transaccional | carritos ÷ sesiones | ¿Quiere comprar? |
| Avance y conversión | checkouts ÷ carritos y pedidos ÷ checkouts (CPS) | ¿Convierte? |
| Valor | ingreso por sesión y ticket | ¿Cuánto vale cada sesión orgánica? |
| Dependencia | % de sesiones y de ingresos del sitio que vienen de orgánico | ¿Qué tan expuesto está el negocio a un cambio del buscador? |

### Puntuación propuesta
- **Salud del tráfico orgánico (0–100):** volumen vs referencia 20, intención de producto 15, intención transaccional 25 (si falta una dimensión, se normaliza con las disponibles).
- **Conversión (CPS):** checkouts por carrito 20 y pedidos por checkout 20, igual que en pago.
- Estado por el menor de los dos. Puntos = peso × mín(1, resultado ÷ referencia), con el volumen limitado a 1 también por arriba (crecer no compensa un problema de conversión).

### Decisiones (no son «escalar o detener»)
| Estado | Decisión |
|---|---|
| 85–100 | **Proteger y crecer:** ampliar contenido en lo que ya convierte |
| 70–84 | **Mantener** y vigilar |
| 50–69 | **Corregir:** atender la etapa débil |
| 0–49 | **Investigar:** descartar problema técnico o de tracking antes de actuar |

### Reglas que prevalecen
1. **Caída de volumen:** si las sesiones orgánicas bajan 20 % o más contra la referencia durante 2 semanas seguidas, se abre una **alerta de visibilidad** sin importar el score (la caída es el hallazgo).
2. **Eventos:** cambios en el buscador, migraciones o rediseños se registran como eventos y se excluyen de la referencia.
3. **Suficiencia:** igual que pago (300 sesiones y 20 pedidos para decidir; menos, preliminar).
4. **Tracking:** si orgánico cae pero el total no, primero se descarta que la etiqueta haya cambiado.

### Catálogo de acciones
| Situación | Qué revisar | Responsable sugerido |
|---|---|---|
| **S1. Caída de visibilidad** | Indexación y robots, migraciones, errores de rastreo, velocidad (LCP, INP, CLS), canibalización entre páginas | SEO / Desarrollo |
| **S2. Tráfico sin intención** | Que la página corresponda a lo que se busca, contenido que responde la búsqueda, enlazado a categorías y fichas | SEO / Contenido |
| **S3. Intención sin conversión** | Precio, disponibilidad, ficha de producto, buscador interno | Ecommerce / Catálogo |
| **S4. Oportunidad** | Páginas con alta conversión y poco tráfico: más contenido, enlaces y datos estructurados | SEO / Contenido |

**Datos:** hoy se pueden medir las sesiones por buscador y su embudo. Para llegar al nivel de página y a marca contra no marca hace falta la **página de destino** en el export de GA4 y los datos de **Search Console** (impresiones, clics, posición).

## 4. Directo

**Pregunta central:** ¿es demanda real de marca y recompra, o es tráfico mal etiquetado que se está atribuyendo a «directo»?

El directo es un residual: incluye usuarios que escriben la dirección o usan un favorito, enlaces de aplicaciones sin etiqueta, campañas sin UTM y redes oscuras. Por eso **no tiene score de calidad ni «escalar»**: se evalúa con cuatro chequeos.

| Chequeo | Cómo se mide | Alerta |
|---|---|---|
| Estabilidad | sesiones por día contra su historia de 12 semanas, sin días de evento | Cambio de 20 % o más sin explicación |
| Conversión | CR contra su propia referencia | Menos del 80 % |
| Valor | ingreso por sesión contra su referencia | Menos del 80 % |
| Limpieza de atribución | picos de directo en las fechas de campañas o envíos, y % de sesiones sin fuente «(not set)» | Pico sin evento registrado, o más de 5 % sin fuente |

### Decisiones
- **Proteger:** los cuatro chequeos sanos. Es la señal de fuerza de marca y recompra.
- **Auditar el etiquetado:** pico sin evento o crecimiento de directo mientras cae otro canal. Revisar que las campañas de CRM, redes, afiliados, códigos QR y aplicaciones lleven UTM.
- **Investigar:** caída de directo (marca, recompra, enlaces profundos de la App, medios fuera de línea).

### Catálogo de acciones
| Situación | Qué revisar | Responsable sugerido |
|---|---|---|
| **D1. Pico sin evento** | Campañas activas sin UTM, enlaces de correo y SMS, QR, redes sociales, afiliados | Analítica / Marketing / CRM |
| **D2. Caída de directo** | Presencia de marca, recompra, enlaces profundos de App, cambios en el sitio que rompan favoritos | Ecommerce / Marketing |
| **D3. Baja conversión** | Si es tráfico de recompra o de visitantes nuevos: separar y revisar la experiencia | Ecommerce / UX |

**Datos:** hoy se pueden medir sesiones, embudo, ingreso por sesión y el % «(not set)», y cruzarlos con los eventos comerciales ya registrados. Para detectar fugas de etiquetado en detalle hace falta la **página de destino** y la separación de usuarios **nuevos y recurrentes**.

## 5. CRM (correo, SMS, push y WhatsApp)

**Pregunta central:** ¿los mensajes llevan tráfico que compra, y ese resultado es **adicional** o habría ocurrido igual?

### Indicadores
| Indicador | Fórmula | Fuente |
|---|---|---|
| Respuesta | clics ÷ entregados (y sesiones ÷ envíos) | Plataforma de CRM (no está hoy) |
| Calidad post-clic | vistas de producto y carritos por sesión | GA4 (sí) |
| Conversión (CPS) | checkouts por carrito y pedidos por checkout | GA4 (sí) |
| Valor | ingreso por sesión, ticket e ingreso por mensaje | GA4 y CRM |
| Fatiga | tendencia del CR y de la respuesta de una campaña que se repite | GA4 (sí) |
| Salud de la base | % de bajas y quejas | Plataforma de CRM (no está hoy) |

### Puntuación propuesta
- **Respuesta y calidad (0–100):** respuesta 20, intención de producto 20, intención transaccional 25 (sin datos de CRM, se normaliza sin la respuesta y se declara).
- **Conversión (CPS):** igual que en pago.

### Decisiones
| Estado | Decisión |
|---|---|
| 85–100 | **Ampliar** (audiencia o frecuencia) **solo con prueba de control** |
| 70–84 | **Mantener** |
| 50–69 | **Optimizar** |
| 0–49 | **Reducir frecuencia o pausar** |

### El control que hace falta: ingreso incremental
La atribución por último clic **sobrestima** al CRM: muchos clientes habrían comprado sin el mensaje. Por eso, el equivalente a la prueba de escala del pago es una **prueba con grupo de control**: un porcentaje de la audiencia (sugerido 10 %) no recibe el mensaje durante 2 semanas, y se compara su compra contra la del grupo que sí lo recibió. Sin esa prueba, toda recomendación de ampliar se marca **«incrementalidad sin validar»**.

### Reglas que prevalecen
1. Si la conversión final está por debajo del 80 % de su referencia, no se recomienda ampliar.
2. Si la campaña es una **automatización** (carrito abandonado, recompra), se evalúa contra su propia historia, no contra boletines de difusión.
3. Si las bajas o quejas suben, se frena cualquier ampliación aunque el score sea alto.
4. Suficiencia y tracking: igual que en pago.

### Catálogo de acciones
| Situación | Qué revisar | Responsable sugerido |
|---|---|---|
| **C1. Poca respuesta** | Segmentación, asunto, horario y frecuencia (lo decide CRM; Ecommerce solo evidencia) | CRM |
| **C2. Respuesta alta, poca intención** | Que la página de destino sea coherente con la promesa del mensaje | CRM / Ecommerce |
| **C3. Carrito alto, checkout bajo** | Costo de envío visible, cupones, errores del carrito | Ecommerce / Desarrollo |
| **C4. Fatiga** | Caída sostenida de CR en una campaña repetida: rotar contenido o reducir frecuencia | CRM |
| **C5. Sin incrementalidad probada** | Diseñar la prueba con grupo de control antes de ampliar | CRM / Analítica |

## 6. Qué se puede hacer hoy y qué falta

| Dato | Orgánico | Directo | CRM | ¿Lo carga hoy la herramienta? |
|---|---|---|---|---|
| Sesiones, embudo y CR por fuente y campaña | Sí | Sí | Sí | Sí |
| Ingresos por compras | Sí | Sí | Sí | Sí, si el export trae la columna |
| Eventos comerciales para excluir de la referencia | Sí | Sí | Sí | Sí |
| Mismo periodo del año anterior | Sí | Sí | Sí | Solo con 13 meses de GA4 cargados |
| Página de destino | Nivel 2 | Fugas de etiquetado | Coherencia con el mensaje | No |
| Nuevos y recurrentes | — | Separar recompra | Útil | No |
| Search Console (impresiones, clics, posición) | Marca / no marca | — | — | No |
| Envíos, entregados, clics, bajas y quejas | — | — | Respuesta y salud de la base | No |
| Grupo de control del CRM | — | — | Incrementalidad | No |

## 7. Plan de implementación

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Este documento | Hecho |
| 1 | Selector «Tipo de tráfico» en la pestaña Calidad del tráfico (Pago, Orgánico, Directo, CRM). Reutiliza el motor de puntuación con referencia propia y vocabulario de decisión de cada tipo; para directo, los cuatro chequeos; fichas con su catálogo de acciones. El nivel 2 de orgánico y directo es el dispositivo, porque la página de destino llega con la Fase 2 | Hecho |
| 2 | Página de destino, nuevos y recurrentes, Search Console y datos de la plataforma de CRM; ingreso incremental con grupo de control | Pendiente de datos |
