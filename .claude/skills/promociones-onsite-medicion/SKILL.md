---
name: promociones-onsite-medicion
description: Reglas de medición de los banners y espacios del sitio en el tablero de Promociones onsite (herramientas/Promociones.html y promociones-calculo.js): base de 28 días ajustada por día de la semana, umbral contra el ruido, lectura por GA4, tabla por mes y filtros. Úsala al crear, modificar o auditar cómo se mide el resultado de un banner o espacio, qué se puede afirmar y qué no, y cómo se leen juntas la señal del canal y la del banner. Para ofertas de producto, resumen o calendario usa las skills de su familia.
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
- Dos promociones en el mismo espacio y fechas se marcan como traslape y su efecto se mezcla, pero solo si comparten canal: Web y App son plataformas distintas, así que el mismo espacio en una y otra no es traslape («Web y App» sí choca con cualquiera de las dos). Se avisa al registrar y en Hoy.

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

## Skills de la misma familia
Promociones es un tablero con varias vistas; cada una tiene su skill para cargar solo lo necesario:
- **Ofertas de producto** (pestaña «Ofertas de producto», `ofertas-calculo.js`, `promociones-ofertas.js`): `ofertas-producto-medicion`.
- **Resumen consolidado** (pestaña «Resumen», `resumen-calculo.js`, `promociones-resumen.js`): `resumen-promociones`.
- **Calendario comercial** (`Calendario.html`, `calendario-calculo.js`): `calendario-comercial-medicion`.
- **Verificar y publicar** cualquier cambio de estas herramientas: `verificacion-tableros` y `publicar-cambios-tableros`.

