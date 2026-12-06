# Traffic Quality & Conversion Performance Framework

Metodología para evaluar la calidad del tráfico de pago que llega a Ecommerce y App, el comportamiento dentro de la plataforma y la conversión, y para convertir cada hallazgo en una acción verificable. Versión operativa (Fase 0). Las ponderaciones, bandas y umbrales son **propuestos y por calibrar** con el histórico real.

## 1. Propósito y frontera

**Pregunta central:** ¿el tráfico que compramos tiene calidad suficiente para generar comportamiento comercial y conversión dentro de Ecommerce y App? Y después: ¿qué evidencia necesitamos para clasificarlo como bueno, mejorable o escalable?

**Sí hacemos**
- Usar origen, fuente, medio y campaña para identificar qué tráfico convierte mejor dentro de Ecommerce y App.
- Diagnosticar en qué etapa del recorrido se pierde la oportunidad de compra.
- Proponer acciones correctivas con responsable, plazo y forma de validar.

**No hacemos**
- Auditar la configuración de campañas, creativos, segmentaciones, audiencias o pujas.
- Administrar presupuestos de Meta, Google, TikTok u otras plataformas.
- Evaluar la rentabilidad global de FESA.

**Reparto de responsabilidades:** Ecommerce diagnostica y demuestra el comportamiento del tráfico; **Paid Media decide y ejecuta** los cambios en las campañas. Por eso las decisiones de este documento se expresan como **recomendaciones a Paid Media**.

## 2. Arquitectura de evaluación

| Nivel | Qué evalúa | Pregunta que responde |
|---|---|---|
| 1. Fuente / plataforma | Todas las campañas de una misma plataforma (Meta Ads, Google Ads, TikTok Ads, Afiliados, Otras) | ¿Qué plataforma entrega mejores usuarios? |
| 2. Campaña | Cada campaña dentro de su plataforma | ¿Qué campañas generan tráfico que avanza por el embudo? Encuentra excepciones escondidas en el promedio de la plataforma |
| 3. Diagnóstico y acción | Hallazgo → causa probable → acción → responsable → plazo → validación | ¿Qué hacemos exactamente y cómo sabemos que funcionó? |

- La evaluación es **independiente para Ecommerce (Web) y para App**. Se pueden comparar después, pero nunca se mezclan sus tasas.
- No se toman decisiones de campaña con el promedio de su plataforma: una plataforma puede ir bien y tener campañas muy deficientes (y al revés).

## 3. Indicadores y fórmulas

Dos puntuaciones separadas, porque responden preguntas distintas:

- **Traffic Quality Score (TQS, 0–100):** ¿llegan buenos usuarios? Mide calidad e intención.
- **Conversion Performance Score (CPS, 0–100):** ¿nuestra plataforma consigue convertirlos? Mide avance transaccional y compra.

| Dimensión | Puntuación | Indicador (fórmula) | Peso |
|---|---|---|---|
| Calidad de llegada | TQS | Engagement rate = sesiones engaged ÷ sesiones | 15 |
| Intención de producto | TQS | View item rate = sesiones con `view_item` ÷ sesiones | 20 |
| Intención transaccional | TQS | Add to cart rate = sesiones con `add_to_cart` ÷ sesiones | 25 |
| Avance transaccional | CPS | Checkout rate = sesiones con `begin_checkout` ÷ sesiones con `add_to_cart` | 20 |
| Conversión | CPS | Purchase rate = sesiones con `purchase` ÷ sesiones con `begin_checkout` | 20 |

**Segundo indicador de control:** tasa de conversión de sesión a compra (CR = sesiones con `purchase` ÷ sesiones). No entra al score, pero debe verse siempre y puede bloquear una recomendación de escalar (sección 6).

**Unidad de análisis:** todos los indicadores se calculan con la misma unidad (sesiones) y la misma ventana. No se mezclan usuarios, eventos y sesiones.

### Aproximaciones de la Fase 1 (con los datos que hoy carga la herramienta)

La herramienta de Tráfico y Conversión carga **conteos de eventos** por día, canal, fuente/medio, campaña y dispositivo: sesiones, usuarios, vistas de producto, carritos, checkouts y pedidos. Por eso, en la Fase 1:

| Dimensión | Cómo se calcula hoy | Limitación |
|---|---|---|
| Calidad de llegada | **No se calcula** | No hay sesiones engaged |
| Intención de producto | vistas de producto ÷ sesiones | Es una razón de eventos, puede pasar de 100 % |
| Intención transaccional | carritos ÷ sesiones | Conteo de eventos, no de sesiones |
| Avance transaccional | checkouts ÷ carritos | Conteo de eventos |
| Conversión | pedidos ÷ checkouts | Conteo de eventos |
| CR de control | pedidos ÷ sesiones | — |

Consecuencias: el **TQS es parcial** (2 de 3 dimensiones, sin engagement) y el **CPS es completo**. Cada puntuación se normaliza a 100 con las dimensiones disponibles y la pantalla lo declara. La Fase 2 sustituye los conteos de eventos por sesiones con evento y agrega engagement.

## 4. Cómo se calcula la puntuación

Para cada indicador:

```
Puntos_i = Peso_i × min(1, Resultado_i ÷ Referencia_i)
```

Cada dimensión aporta como máximo su peso. Ejemplo: referencia de Add to Cart 12 %, resultado 9 %, peso 25 → 25 × 9/12 = 18.75 puntos.

Cada puntuación se normaliza con las dimensiones **disponibles y con muestra suficiente**:

```
TQS = suma de puntos de sus dimensiones válidas ÷ suma de pesos de esas dimensiones × 100
CPS = (ídem con avance transaccional y conversión)
```

Una dimensión es válida solo si su denominador alcanza el mínimo (sección 7) y existe referencia.

### Referencias

- **Fase 1:** promedio del **tráfico de pago del mismo canal** (Web o App, por separado) en las **12 semanas previas** a la ventana evaluada, sin días de eventos comerciales.
- **Referencias previstas** (Fase 3): histórico propio de 8–12 semanas, misma fuente, mismo tipo de dispositivo, estacionalidad y promociones, y mejor desempeño histórico comparable.
- No se usan benchmarks genéricos de Internet como criterio principal.

### Observaciones por calibrar

- El tope `min(1, …)` hace que varias fuentes empaten en 100 aunque una supere ampliamente la referencia. La pantalla muestra también la razón contra la referencia; se evalúa un tope en 1.2.
- Si la referencia es el promedio de la propia plataforma, una fuente solo es mala si está bajo ese promedio. Se completa con la referencia histórica.
- Las ponderaciones no son definitivas hasta construir la línea base de Web y de App.

## 5. Clasificación y decisiones

| Puntuación | Estado | Recomendación a Paid Media |
|---|---|---|
| 85–100 | Alto desempeño | Candidato a escalar |
| 70–84 | Desempeño saludable | Mantener |
| 50–69 | Desempeño débil | Optimizar |
| 0–49 | Desempeño crítico | Reevaluar / posible detención |

Con dos puntuaciones, el estado se toma de **la menor** (el factor limitante): una campaña con buen tráfico y mala conversión no es "saludable".

**El score no es rentabilidad.** Para declarar que algo es económicamente escalable hace falta contrastar el CPA con el CPA objetivo (sección 10). Mientras no haya inversión, toda recomendación de escalar se marca "CPA sin validar".

## 6. Condiciones que prevalecen sobre la puntuación

1. **Conversión final:** si el CR cae de forma significativa frente a su referencia (menos del 80 %), **no se recomienda escalar** aunque el score sea alto.
2. **Suficiencia de datos:** sin muestra suficiente no se emite una decisión definitiva (sección 7).
3. **Tracking:** si el tracking está incompleto o inconsistente (por ejemplo, más pedidos que checkouts, fuente "(not set)" o diferencias graves contra Comercial), **se suspende el diagnóstico** de ese segmento o de toda la evaluación.
4. No se detiene tráfico por una sola semana mala ni se escala por un solo día bueno.

## 7. Suficiencia de datos

| Muestra del segmento | Interpretación |
|---|---|
| Menos de 100 sesiones | Insuficiente para clasificar |
| 100 a 299 sesiones | Diagnóstico preliminar |
| 300 o más sesiones y 20 o más pedidos | Evaluación inicial para decidir |
| Más volumen y estabilidad de 2–4 semanas | Evidencia más sólida para escalar |

Además, cada dimensión exige un **mínimo de eventos en su denominador** (30 en la Fase 1) para contar en el score. No son garantías estadísticas: con pocas compras se puede ampliar la ventana sin mezclar periodos comerciales incomparables.

## 8. Catálogo de acciones correctivas

Primera etapa del embudo que cae bajo su referencia (razón menor a 0.90, con las anteriores sanas) = problema a atender. Cada problema trae qué revisar, cómo accionar y a quién.

### A. Calidad de llegada (requiere engagement; Fase 2)
Tráfico que llega pero no interactúa. Señales: engagement bajo la referencia, muchas sesiones sin interacción, diferencias entre dispositivos.

| Qué revisar | Cómo accionar | Responsable sugerido |
|---|---|---|
| Landing de destino | Que corresponda con la promesa del tráfico recibido | Ecommerce / UX |
| Velocidad de carga | Revisar LCP, INP y CLS, sobre todo en móvil | Desarrollo |
| Experiencia móvil | Carga, navegación, botones y errores visuales | UX / Desarrollo |
| Fuente y campaña | Reportar los segmentos deficientes | Paid Media |

Cierre: el engagement vuelve a la referencia sin deteriorar la conversión.

### B. Intención de producto
Navega pero no consulta productos. Señales: bajo `view_item`, mucho tráfico en home o páginas informativas.

| Qué revisar | Cómo accionar | Responsable sugerido |
|---|---|---|
| Landing page | Comparar destino con la intención comercial | Ecommerce |
| Navegación | Accesos a categorías y productos | UX |
| Buscador | Resultados, búsquedas sin resultado y relevancia | Ecommerce / Desarrollo |
| Catálogo | Fichas disponibles, imágenes y contenido | Catálogo / Comercial |

Cierre: aumenta la proporción de sesiones que llegan a una ficha de producto.

### C. Add to cart
Consulta productos pero no agrega al carrito.

| Qué revisar | Cómo accionar | Responsable sugerido |
|---|---|---|
| Precio | Precio visible y consistente | Comercial / Precios |
| Disponibilidad | Stock y restricciones de venta | Abasto / Catálogo |
| Ficha de producto | Información, presentación, imágenes y claridad | Ecommerce / UX |
| Botón de compra | Funcionamiento y visibilidad en móvil | Desarrollo |
| Variantes | Selección de presentación y cantidades | Desarrollo / Catálogo |

Cierre: recupera Add to Cart sin deteriorar la conversión posterior.

### D. Checkout
Agrega al carrito pero no inicia o no completa la compra.

| Qué revisar | Cómo accionar | Responsable sugerido |
|---|---|---|
| Carrito | Errores y disponibilidad de productos | Desarrollo |
| Envío | Costos y tiempos comunicados | Ecommerce / Operaciones |
| Métodos de pago | Disponibilidad y funcionamiento | Desarrollo / Finanzas |
| Formularios | Reducir fricción y errores de captura | UX / Desarrollo |
| Pasarela | Errores, rechazos técnicos y abandono | Desarrollo / Proveedor |
| Checkout móvil | Pruebas completas en distintos dispositivos | QA / Desarrollo |

Cierre: recupera el avance y la finalización del checkout.

### E. Conversión final
Tráfico con intención pero sin compras suficientes. Primero comprobar que `purchase` se registra bien (sin duplicados ni eventos perdidos); después conciliar GA4 contra pedidos reales, revisar errores de pago, cancelaciones y pedidos no confirmados, separar compras nuevas y recurrentes y comparar por fuente, dispositivo y plataforma.

Cierre: recupera la conversión y coinciden las compras registradas con los pedidos válidos.

### Acciones según el resultado de fuente y campaña

| Situación | Acción | Qué debe suceder |
|---|---|---|
| Fuente con alto score | Comunicar la oportunidad de crecimiento a Paid Media | Evaluar más volumen |
| Fuente con bajo score | Identificar qué campañas y dispositivos deterioran el promedio | Corregir los segmentos deficientes |
| Fuente saludable, campaña deficiente | Aislar la campaña y documentar la etapa afectada | No generalizar a toda la fuente |
| Fuente débil, campaña sobresaliente | Identificar qué la diferencia | Replicar las condiciones favorables (Paid Media) |
| Buen tráfico y mala conversión | Revisar landing, producto y checkout según la caída | Recuperar la conversión on-site |
| Buen score y CPA elevado | Informar que convierte bien pero no cumple el objetivo económico | No recomendar escalar hasta resolver la brecha |

## 9. Ficha obligatoria de cada hallazgo

Cada hallazgo se registra como una acción en la herramienta **Acciones**, con esta estructura:

1. **Segmento:** plataforma / campaña, canal (Web o App) y ventana.
2. **Puntuaciones:** TQS, CPS y CR, con su referencia.
3. **Hallazgo:** etapa débil, resultado contra referencia y pedidos que no llegan.
4. **Hipótesis a validar:** causa probable según el catálogo.
5. **Acción requerida:** qué revisar y cómo accionar.
6. **Responsables:** de la sección 8; Paid Media como área de consulta para el origen del tráfico.
7. **Plazo sugerido:** 5 días hábiles para diagnóstico y ejecución de las correcciones que correspondan.
8. **Validación:** comparar el indicador contra la línea base y verificar que la mejora no deteriore las etapas siguientes.

Una acción no se da por completada porque alguien modificó una página: se completa cuando se **mide su efecto**. La herramienta guarda la línea base al registrar la acción y muestra el seguimiento antes y después.

## 10. Control económico (Fase 2)

| Indicador | Qué responde |
|---|---|
| CPA por compra | Cuánto cuesta generar un pedido |
| CPA de cliente nuevo | Cuánto cuesta adquirir un comprador nuevo |
| Ingreso por sesión | Cuánto ingreso produce cada sesión |
| ROAS por fuente/campaña | Qué ingresos atribuidos corresponden a la inversión |
| CPA objetivo | Costo máximo aceptable definido por el negocio |

| Calidad on-site | CPA | Interpretación |
|---|---|---|
| Alta | Dentro del objetivo | Buen desempeño, candidato a escalar |
| Alta | Fuera del objetivo | Convierte bien pero es económicamente ineficiente |
| Baja | Dentro del objetivo | Pocas conversiones a costo aceptable: investigar volumen y estabilidad |
| Baja | Fuera del objetivo | Desempeño deficiente: reevaluar |

Sin inversión ni CPA objetivo se puede evaluar calidad y conversión, pero no afirmar rentabilidad.

### Modo sin CPA (lo que se hace mientras no haya costo)

El CPA lo tienen Paid Media o Finanzas. Mientras no esté en los datos, la evaluación sigue y la recomendación de escalar se marca **«CPA sin validar»**. Para no quedarse solo con la calidad:

1. **Ingreso por sesión y ticket por plataforma y campaña** (columna `Ingresos` del export de GA4, sin necesitar costo). Se compara con la referencia del mismo canal. Si un tráfico con score alto produce menos del 80 % del ingreso por sesión de la referencia, **no se recomienda escalar** (ticket bajo).
2. **Checklist de validación económica**, parte de toda recomendación de escalar: Paid Media confirma que el CPA está dentro del objetivo; el score se sostiene entre 2 y 4 semanas; la decisión de Paid Media y su fecha quedan registradas.
3. **Prueba de escala acotada:** Paid Media sube el volumen de la campaña candidata (sugerido +20 % durante 2 semanas, por validar) y se comprueba que la conversión se mantiene en 90 % o más de la línea base y que el score limitante no baja más de 10 puntos. Si cae, hay saturación y no se sigue escalando.
4. **No se inventa un CPA aproximado:** daría una falsa seguridad económica.

## 11. Módulo App (Fase 2)

No usa exactamente los indicadores de Ecommerce: añade activación.

| Dimensión | Indicador |
|---|---|
| Llegada | Sesiones de usuarios adquiridos y engagement |
| Activación | Usuarios que completan una primera acción comercial |
| Intención | View item ÷ usuarios o sesiones activas |
| Transacción | Add to cart ÷ usuarios o sesiones activas |
| Checkout | Begin checkout ÷ add to cart |
| Compra | Purchase ÷ begin checkout |

Se separan: instaló y nunca usó la App, abrió y navegó, consultó productos, agregó al carrito y compró. **Una instalación no es una conversión comercial.** La atribución de adquisición respeta la fuente y campaña originales del usuario (primera fuente) cuando la medición lo permite, distinta de las sesiones posteriores de usuarios recurrentes.

## 12. Protocolo de trabajo y ventanas

| Momento | Qué se hace |
|---|---|
| Monitoreo diario | Detectar anomalías: caídas de sesiones, errores de tracking, caídas bruscas de conversión, problemas de checkout. Sin decisiones de escalamiento por un solo día |
| Auditoría semanal | Evaluar fuentes, campañas, embudo, dispositivos y Ecommerce contra App; generar el diagnóstico y las acciones prioritarias |
| Validación de acciones | Comparar antes y después: indicador afectado, resultado inicial, acción, resultado posterior, variación y conclusión |
| Evaluación mensual | Fuentes ganadoras, campañas con mejor calidad, problemas recurrentes, mejoras logradas y oportunidades |

| Revisión | Periodo | Propósito |
|---|---|---|
| Operativa | Últimas 24 horas | Detectar anomalías |
| Semanal | Últimos 7 días | Identificar desviaciones |
| Decisión | Últimos 28 días | Clasificar desempeño |
| Referencia | 8–12 semanas | Construir referencias |

Los periodos se comparan con días equivalentes y considerando promociones, estacionalidad y cambios de inventario. Con una ventana menor a 28 días la herramienta marca la clasificación como preliminar.

## 13. Diccionario de datos requeridos

| Dato | Fase | Fuente | ¿Lo carga hoy la herramienta? |
|---|---|---|---|
| Sesiones, usuarios | 1 | GA4 | Sí |
| Vistas de producto, carritos, checkouts, pedidos (conteos de evento) | 1 | GA4 | Sí |
| Fuente/medio, campaña, dispositivo, canal (Web, iOS, Android) | 1 | GA4 | Sí |
| Pedidos reales para conciliar | 1 | Comercial | Sí (conciliación en Configuración) |
| Ingresos por compras (columna `Ingresos`) | 1 | GA4 | Opcional: sí, si el export la trae |
| Sesiones engaged | 2 | GA4 | No |
| Sesiones con `view_item`, `add_to_cart`, `begin_checkout`, `purchase` | 2 | GA4 (nivel sesión) | No |
| Primera fuente y campaña del usuario, activación | 2 | GA4 App | No |
| Costo por fuente, campaña y día; CPA objetivo | 2 | Plataformas de pauta / negocio | No |

## 14. Plan de implementación

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Este documento: diccionario, fórmulas, referencias, bandas, reglas y catálogo | Hecho |
| 1 | Pestaña «Calidad del tráfico» en Tráfico y Conversión: TQS parcial y CPS por plataforma y por campaña de pago, Web y App por separado, suficiencia, tracking, decisión sugerida, ficha con catálogo y acción registrable con seguimiento | Hecho (ver `docs/P1.1/registro_de_cambios.md`) |
| 1.5 | Ingreso por sesión y ticket por campaña, checklist de validación económica y prueba de escala (modo sin CPA) | Hecho |
| 1.6 | Alertas con causa raíz (tráfico o conversión), benchmark por día de la semana, cruce tipo de tráfico × dispositivo e ingresos en riesgo (ver sección 15). Funcionan solo con las columnas base | Hecho |
| 2A | Score completo: engagement y sesiones por evento (columnas opcionales, como `Ingresos`); módulo App (activación y primera fuente). La parte de software se puede preparar sin esperar los datos: se activa cuando el export las traiga | Pendiente de datos del export |
| 2B | Inversión: costo por fuente y campaña, CPA, ROAS y CPA objetivo. **Opcional:** mientras no exista, rige el modo sin CPA | Diferida (opcional) |
| 3 | Calibración con 8–12 semanas, ponderaciones y bandas definitivas, y panel de control | Pendiente |

Los tráficos que no se compran (orgánico, directo y CRM) tienen su propia metodología en `docs/metodologia_trafico_no_pago.md`.

## 15. Causa raíz, benchmark por día de la semana y cruce por dispositivo (alertas de Tráfico y Conversión)

Estas reglas viven en las alertas de la herramienta (no en el score de la sección 4). **Regla base:** todo se calcula con las columnas base del tablero (`Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos`). Las demás columnas y ajustes (`Ingresos`, carritos, checkouts, ticket promedio configurable) solo enriquecen: si faltan, la función sigue y solo se omite lo que depende de ellas (los ingresos en riesgo).

### 15.1 Causa raíz: Pedidos = Sesiones × CR
Para cada segmento (fuente, campaña, dispositivo) se compara la ventana actual contra su benchmark, con el umbral de alertas *u* (5 % por defecto, igual que Comercial; configurable en ⚙️ Alertas):
- Cambio en sesiones: Δs = (sesiones − sesiones esperadas) ÷ sesiones esperadas, donde las esperadas son las sesiones por día del benchmark × días de la ventana.
- Cambio en conversión: Δcr = (CR − CR del benchmark) ÷ CR del benchmark.

| Clasificación | Condición |
|---|---|
| Crisis de tráfico | Δs ≤ −*u* y Δcr > −*u* |
| Fuga de conversión | Δcr ≤ −*u* y Δs > −*u* |
| Doble impacto | Δs ≤ −*u* y Δcr ≤ −*u* |

Significancia: una caída del CR solo cuenta como «conversión» si es estadísticamente significativa y el segmento tiene muestra mínima. Se usa la prueba de dos proporciones con Sesiones y Pedidos de la ventana contra su benchmark (z ≤ −1.96, 95 % de confianza) y se exige que el segmento esperara al menos 20 pedidos a su ritmo normal en la ventana. Una caída que puede ser ruido no genera alerta ni aviso. La caída de sesiones se evalúa solo por el umbral.

Reparto exacto de la pérdida (con signo; un componente negativo es una ganancia que compensa al otro):
- Pedidos perdidos por tráfico = (sesiones esperadas − sesiones reales) × CR del benchmark.
- Pedidos perdidos por conversión = (CR del benchmark − CR real) × sesiones reales.
- La suma de ambos es el total de la alerta (pedidos esperados − pedidos reales; nunca negativo) (que ordena las alertas y define el nivel de impacto). Una caída de tráfico con CR estable genera alerta aunque el CR no baje; si el CR sube el umbral o más, no.

### 15.2 Benchmark por día de la semana
- Cada día de la ventana se compara contra los mismos días de la semana de los 28 días previos.
- Ponderación: con *nV(d)* fechas del día de la semana *d* en la ventana, *nB(d)* en la base y *N* = total de fechas de la base de los días usados, cada fila de la base de ese día pesa *w(d) = (nV(d) ÷ nV) × N ÷ nB(d)*. Así la base reproduce la mezcla de la ventana y conserva el número de días. Con 7 días y 4 semanas completas, *w = 1* (idéntico al promedio simple).
- Respaldo: si algún día de la semana de la ventana tiene menos de 2 fechas en la base, se usa el promedio simple de los 28 días y la herramienta lo indica.
- Se conservan la exclusión de días de evento y el filtro de sesiones mínimas por día («Poco volumen» no genera alerta).

### 15.3 Cruce tipo de tráfico × dispositivo
- Tipos de tráfico: Pagado, Orgánico, Directo, Correo / CRM, Social, Referido y Otros (a partir de `Fuente / medio`). Dispositivos: los de la herramienta (Web móvil, escritorio, tablet; App iOS y Android, móvil y tablet).
- Un cruce alerta solo si el dispositivo cae (conversión o sesiones, con el mismo umbral) y los demás dispositivos del mismo tipo de tráfico, evaluados en conjunto, siguen por encima de la mitad del umbral (estables).
- Si el dispositivo ya tiene su propia alerta y el cruce concentra menos de la mitad de su pérdida, se deja solo la del dispositivo.
- Qué revisar: móvil (velocidad de carga, experiencia móvil de ficha, carrito y checkout, pasarela de pago); escritorio (compatibilidad del checkout, errores de pasarela, cambios recientes); tablet (diseño adaptable y pago); App (versión, errores del checkout, pasarela); caída de tráfico (pauta o presupuesto, enlaces, redirecciones, deep links y etiquetas UTM).
- Las caídas de tráfico de una fuente, campaña o dispositivo traen el mismo consejo de pauta, enlaces y UTM.

### 15.4 Pedidos perdidos en dinero
- Ingresos en riesgo = pedidos perdidos × ticket. Ticket del segmento: ingresos ÷ pedidos del benchmark; si no hay ingresos, el del total; si tampoco, el «Ticket promedio (AOV)» configurado en ⚙️ Alertas. Sin ninguno, la alerta muestra pedidos perdidos y no dinero.
- «Registrar acción» desde una alerta pre-llena el detalle con la causa raíz y pasa los ingresos en riesgo al «Impacto estimado ($)».

### 15.5 Pendientes de calibración
- El nivel de confianza (95 %) y el mínimo de 20 pedidos esperados son propuestos. Con una ventana de 7 días y 200 sesiones por día se detecta cerca de la mitad de las caídas reales de 30 %; para segmentos chicos conviene ampliar la ventana.
- Los umbrales de «estable» (la mitad de *u*) y de duplicación del cruce (la mitad de la pérdida) son propuestos.
- No se corrigen promociones del periodo base: hay que registrar los eventos para excluirlos.
- Sin pruebas con exportaciones reales de GA4 hasta ahora; solo datos de demostración y sintéticos.

