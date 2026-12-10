---
name: promociones-onsite-medicion
description: Reglas de medición del tablero de Promociones onsite (herramientas/Promociones.html y promociones-calculo.js). Úsala al crear, modificar o auditar cómo se mide el resultado de un banner o espacio del sitio, su lectura por GA4, la tabla por mes o los filtros. Fija el método (base de 28 días ajustada por día de la semana, umbral contra el ruido), qué se puede afirmar y qué no, y cómo se leen juntas la señal del canal y la del banner.
---

# Medición de promociones onsite

Aplica a `herramientas/Promociones.html` y a `herramientas/promociones-calculo.js` (todo el cálculo vive en este archivo, sin dependencias, y lo ejecuta tanto el navegador como Node). Combínala con `dashboard-logic-auditor` (fórmulas y denominadores) y `board-review-methodology` (recorrido y acabado). Esta skill añade lo propio de promociones.

## Qué se mide y con qué

Dos lecturas independientes que se muestran **juntas** en cada promoción, nunca fusionadas en una sola cifra:

1. **Lectura del canal** (siempre disponible, sin insumos nuevos). Compara la venta del canal durante la vigencia contra lo esperado según los 28 días previos.
   - Venta y pedidos: `comercial_dia`, solo canales Web y App.
   - Sesiones: RPC `trafico_integridad` (iOS y Android suman como App).
   - Eventos: `eventos_comerciales`.
2. **Lectura del banner** (opcional). Totales de GA4 por banner, capturados al terminar la promoción: impresiones, clics, pedidos e ingresos atribuidos. Viven en `promo.ga4`.

Sin los totales de GA4 el tablero mide solo el canal y no bloquea nada.

## Método de la lectura del canal (no cambiarlo sin declararlo)

- **Base:** los 28 días anteriores a `desde`. Se excluyen los días con evento comercial y los días en que corría otra promoción que comparte canal. Se exigen al menos 14 días comparables; si no, el veredicto es «Sin base suficiente».
- **Esperado:** para cada día de la promoción, la media del mismo día de la semana en la base (si hay al menos 2 observaciones de ese día; si no, la media general). Compara semana con semana, no promedio plano.
- **Mínimo de promoción:** 3 días con datos. Con menos, «En curso: aún pocos días» o «Sin días suficientes».
- **Incremento:** venta real menos venta esperada, y su porcentaje sobre lo esperado.
- **Umbral del veredicto:** `max(5 %, 2 × CV de la venta diaria de la base / √n)`, con n los días de la promoción. «Funcionó» si el incremento supera el umbral, «No funcionó» si cae por debajo del negativo, «Sin efecto claro» en medio. Si la promoción sigue en curso se añade «(parcial)».
- **Reparto del incremento:** tráfico, conversión y ticket, en este orden, de modo que **suma exactamente el incremento**:
  `tráfico = (S1−S0)·cr0·t0`, `conversión = S1·(cr1−cr0)·t0`, `ticket = S1·cr1·(t1−t0)`. Si falta alguna base o algún real, se omite el reparto y no se inventa.

## Qué se puede afirmar y qué no

- Es una comparación antes y durante, **no una prueba causal**. El texto de la tarjeta lo dice siempre. Prohibido escribir «el banner generó», «gracias al banner» o similar a partir de la lectura del canal.
- La lectura del canal mide **todo el canal**, no solo lo que anuncia el banner. No se atribuye a SKU ni a categoría; el campo «SKUs o categorías» es informativo y no se cruza con ventas (decisión del propietario: sin medición de productos por ahora).
- Dos promociones en el mismo espacio y fechas se marcan como traslape y su efecto se mezcla. Se avisa al registrar y en Hoy.

## Lectura del banner (GA4)

- **CTR** = clics ÷ impresiones. **Pedidos por clic** = pedidos ÷ clics. **Ticket del banner** = ingresos ÷ pedidos, junto al ticket del canal.
- **CTR contra la mediana** de los demás banners con datos, solo cuando hay 3 o más. Con menos, se dice que falta base y no se compara.
- **Validaciones al capturar:** impresiones obligatorias y mayores que cero; clics no mayores que impresiones (se rechaza); pedidos mayores que clics (se guarda con advertencia); sin negativos.
- **Lo atribuido es un piso:** cuenta solo a quien hizo clic, no a quien vio el banner y compró después.
- **Cruce de lecturas:** si lo atribuido supera el incremento del canal, parte de esas compras habría ocurrido sin el banner; si cabe dentro, las lecturas son consistentes. Es el único juicio que se permite hacer entre ambas.
- **Pendiente de confirmar con el propietario:** qué columna de GA4 trae pedidos. El reporte de promociones internas puede dar artículos comprados en vez de pedidos; mezclarlos infla «pedidos por clic» y el ticket. No cargar datos reales sin resolver esto.

### Cómo se une el CSV de GA4 con el registro

- **Clave de unión:** el campo «Nombre o ID en GA4» de la promoción; si está vacío, su nombre. Se compara sin mayúsculas, sin acentos, con espacios colapsados y con «×» igual a «x». No hay coincidencia aproximada, a propósito: un empate dudoso es peor que uno rechazado.
- **Nombre repetido:** si dos promociones tienen la misma clave, ninguna se importa y el reporte lo dice. Se avisa también al registrar. Se resuelve dándole a una un «Nombre o ID en GA4» distinto.
- **Rango de fechas:** los totales de GA4 son por banner, no por día, así que el CTR solo vale si el archivo cubre exactamente la vigencia. El CSV puede traer columnas `Desde` y `Hasta` (`YYYY-MM-DD`, `YYYYMMDD` o `DD/MM/YYYY`); si no coinciden con la vigencia registrada, **la fila se rechaza** y se muestra la diferencia. Sin esas columnas se importa, pero el reporte advierte que no se pudo validar el rango.
- **Reporte:** toda importación termina con un diálogo que cuenta cuántas filas entraron y enumera, por motivo, las que no (rango distinto, nombre repetido, sin coincidencia, cifras o fechas inválidas, filas repetidas).
- Cada tarjeta muestra con qué clave se une y qué rango espera.

## Tabla por mes («cuánto promocionamos»)

Mide **exposición**, no inversión (no hay costo capturado). Por mes: promociones, días con al menos una promoción, cobertura, días por canal, espacios distintos y, con GA4, impresiones, CTR e ingresos.

- **Cobertura** = días del mes con al menos una promoción ÷ días considerados. El mes en curso cuenta hasta hoy; los meses futuros se marcan «programado» y cuentan completos.
- Una promoción de varios meses cuenta en cada mes que toca.
- **Los totales de GA4 son por banner, no por día**: se reparten entre meses por los días de calendario que la promoción cae en cada uno, y la pantalla lo declara. La columna «Con GA4» (terminadas con totales sobre terminadas) avisa cuando las cifras del mes están incompletas.

## Filtros

Texto, estado, canal, tipo, ubicación, responsable, mes, GA4 y veredicto, compartidos por Registro, Resultados y Por mes.

- En Por mes **no aplican** estado, mes ni veredicto (cambiarían el sentido de «cuánto se promocionó»).
- El veredicto solo aplica en Resultados; en el Registro se ignora.
- «Corre en Web» incluye las promociones de «Web y App».
- Toda vista filtrada muestra «Mostrando N de M» y un acceso a limpiar; con cero resultados ofrece limpiar, no una pantalla vacía.
- El CSV del Registro exporta lo filtrado y lo dice en el botón.

## Antes de dar por buena una modificación

1. Ejecuta el cálculo en Node con datos sintéticos de efecto conocido: el veredicto cuadra y el reparto suma exactamente el incremento. Ejemplo mínimo: `require('./herramientas/promociones-calculo.js')` y `medir(...)` con una base de 28 días planos y una promoción con +50 % de sesiones.
2. Casos límite: promoción futura, 2 días de datos, base de 10 días, promoción en curso, mismo día de la semana ausente de la base, sesiones en cero.
3. Si cambió un número visible, revisa también el CSV y la tabla por mes (una sola fuente de cifras, regla base de `board-review-methodology`).
4. El método está en `promociones-calculo.js`; si se cambia una constante o una regla, se declara aquí en la misma entrega.

## Ofertas de producto (vista «Ofertas de producto»)

Código: `herramientas/ofertas-calculo.js` (método y lectura del CSV, sin dependencias) y `herramientas/promociones-ofertas.js` (pantalla, sincronización y ejemplo). Se guarda en Turso (`ofertas_producto`, rutas `/ofertas` del Worker); las ventas se leen de `comercial_registros` por SKU y no se duplican.

- **Qué se mide:** unidades por día durante la oferta contra (1) los mismos días justo antes y (2) las mismas fechas del año pasado alineadas por día de la semana (364 días). Ventas del mes pasado, del mismo mes del año pasado y del mes de la oferta se muestran completas como referencia, nunca se comparan mes entero contra mes parcial.
- **Veredicto:** solo por unidades por día contra los días previos. Umbral `max(10 %, 2·√(1/u_oferta + 1/u_previo))`, tope 95 %. Hacen falta 3 días de oferta y 5 unidades en la base; si no, «Muy pocos días» o «Sin base suficiente».
- **Venta en pesos:** se muestra, pero no decide: un descuento puede subir unidades y bajar pesos. No hay costos, así que no se habla de margen.
- **Alertas que no se omiten:** evento comercial en la oferta o en los días de comparación, otra oferta del mismo SKU en esas fechas, comparación que cae antes de la primera venta cargada, y precio medio que no bajó al menos la mitad del descuento declarado.
- **SKU nuevo** (sin ventas el año pasado): «Sin base» contra el año pasado, nunca un porcentaje infinito.
- **Resumen:** se pondera sumando unidades por día, no promediando porcentajes; por categoría y por tramo de descuento.
- **Carga:** pegar de Excel o CSV (encabezados tolerantes; `%`, coma decimal, 0.2 = 20 %; fechas día/mes/año, año-mes-día o serie de Excel). Siempre hay revisión antes de guardar; el id sale de SKU + fecha, así que volver a cargar actualiza en vez de duplicar.
- Comparación antes y después, no causal. No se sube ningún resultado como si lo fuera.
- **Por qué no todas tienen veredicto:** hacen falta 3 días de oferta y 5 unidades en la base; con productos de baja rotación y pocos días casi ninguno llega (con 245 ofertas de 8 días solo 34 llegaron). La pantalla lo explica con el desglose (no han vendido nada / vendieron pero sin base / aún no inician) y **nunca debe esconder** cuántas quedaron sin medir. Los totales por categoría y descuento pueden **sumar las unidades** de las de poca venta (opción desactivada por defecto) y marcan «no concluyente» si el cambio no supera el umbral sobre el total.
- **Base de 28 días (productos de poca venta):** si en los mismos días previos hay menos de 5 unidades pero en los 28 días previos hay al menos 5, la base son esos 28 días (unidades por día) y el veredicto lleva «· base 28 d» y un aviso; el ruido se calcula con las unidades reales de la base. Solo aplica con menos de 28 días de oferta y se apaga con el interruptor de la pantalla (`ctx.baseAmpliada = false`). Nunca se presenta como igual de firme que la base normal.
- **Avisos que no se omiten:** una oferta con 7 días o más y cero ventas se separa en «vendía antes y dejó de vender» (acción: revisar publicación, stock y precio) y «no rotaba ni antes» (producto de muy baja rotación); descuento ≥20 % que no subió (con estimación del descuento otorgado = venta de la oferta × d ÷ (100 − d), solo donde el precio sí bajó, sin costos); y ≥10 ofertas que empiezan el mismo día (su cambio se mezcla: leer totales, no cada una).
- **Por mes de oferta:** descuento medio, diferencia en pp contra el mes anterior y el mismo mes del año pasado (con lo cargado) y el cambio de venta por mes. **CSV:** respeta filtros y orden; neutraliza fórmulas (`=+-@`).
- **Descuento vs. antes:** junto a cada oferta se muestra el descuento del mismo SKU en el mes calendario anterior y en el mismo mes del año pasado, si esas ofertas están cargadas, con la diferencia en puntos porcentuales; si no hay, dice «sin oferta». Una oferta se actualiza solo si coincide SKU y fecha de oferta; con otra fecha es una oferta nueva.
- **Borrado:** «Borrar las mostradas» (respeta los filtros) y «Borrar todas», siempre con diálogo de confirmación y conteo; en el ejemplo no toca la nube. Igual para promociones.

## Resumen consolidado (pestaña «Resumen» de Promociones; `resumen-calculo.js`, `promociones-resumen.js`)

Responde «en total, ¿las promociones suman o restan?». No pide datos nuevos: usa lo que ya miden Ofertas de producto y Resultados (banners).

- **Cambio en ofertas** = Σ unidades/día en oferta ÷ Σ unidades/día de la base − 1 (nunca promedio de porcentajes). **Unidades extra/día** y **venta extra** = sumas de las ofertas medidas.
- **Partes que cuadran:** subieron + bajaron + sin cambio claro = neto; categorías, tramos de descuento y meses también suman el total (las categorías menores se juntan en «Otras N»). Se verifica con prueba numérica (tolerancia 1e-6).
- **Cobertura** = ofertas con veredicto ÷ ofertas ya iniciadas. Sin base se dice «sin base», no un 0 %.
- **Banners:** Σ incremento ÷ Σ venta esperada. **Nunca se suman a las ofertas** (comparten venta y se contaría doble).
- **Por revisar:** «dejaron de vender» (venta diaria de los 28 días previos × días sin ventas) y «descuento alto sin efecto» (descuento estimado venta × d ÷ (100 − d), solo donde el precio bajó y d < 100); son dos cifras distintas y no se mezclan en una.
- **Lectura preliminar** si la mediana de días medidos es < 15; aviso de concentración si ≤15 % de las ofertas reúnen el 80 % de las unidades.
- **Calendario:** solo lee alertas de `/calc/temporada` y `/plan` (una vez por visita; no aparece en el ejemplo).
- Máximo 6 tarjetas. Si se agregan más, van a detalle.

## Calendario comercial (`herramientas/Calendario.html`, `calendario-calculo.js`)

Tablero de temporadas y plan. Todo el cálculo vive en `calendario-calculo.js` (sin dependencias salvo `ofertas-calculo.js`); lo verifica el Worker con `ejemplo-calendario.mjs`.

- **Estacionalidad:** venta por día de cada mes **completo**; se descuenta el crecimiento anual (mediana del cambio entre el mismo mes de años consecutivos; si hay menos de 3 pares no se corrige) y el índice es el mes entre el promedio de todos los meses (1.00 = típico). No se usa el mes en curso.
- **Honestidad sobre pocos años:** con 2 años cada mes tiene 1–2 observaciones. **Solo se marca pico o valle si se aleja ≥12 % y se repite en todos los años** (confianza media con 2, alta con 3 o más). Una sola observación o años que no coinciden = «?» atenuado, nunca un pico. No cambiar este criterio sin declararlo.
- **Productos con temporada:** mejor mes ≥1.5× su promedio mensual en más de un año. Ventana recomendada: 3 semanas antes del mes pico.
- **Avisos:** pico confiable sin plan (urgente si falta menos de 3 semanas), acción en un mes flojo, y dos acciones del mismo producto o categoría que se traslapan.
- **Exclusivas e-commerce:** unidades por día de Web+App contra los mismos días previos, descontando lo que le pasó a WhatsApp+Llamadas (control); mismo umbral `max(10 %, 2·√(1/e1+1/e0+1/c1+1/c0))`. Supone que el control no recibió la oferta; con poca base dice «Sin base» o «Sin canal de control». Solo se mide a nivel producto (con SKU).
- **Archivo de marketing:** se pega o sube; encabezados tolerantes (Mes, Categoría, Campaña, % Dcto, Canal…). Si solo trae el mes se toma el mes completo y, **sin año escrito, un mes que ya pasó (y no está ejecutada) se toma del año siguiente**, con aviso. El id sale de nivel·categoría·SKU·acción y fecha, así que reimportar actualiza y no duplica.
- Describe cuándo se vendió más; no prueba que una promoción lo haya causado. El modo ejemplo nunca escribe en la nube ni en el equipo.

## Al publicar cambios en los .js
Las páginas se sirven desde GitHub Pages con caché: un navegador puede mezclar un `promociones-ofertas.js` nuevo con un `ofertas-calculo.js` viejo (síntoma: «undefined» y «no concluyente» en todo). Por eso `Promociones.html` y `Calendario.html` cargan los .js con `?v=…`: **sube ese valor en cada cambio de un .js** y mantén la guarda al inicio de `promociones-ofertas.js`, que pide recargar (Ctrl+F5) si detecta un cálculo viejo.
