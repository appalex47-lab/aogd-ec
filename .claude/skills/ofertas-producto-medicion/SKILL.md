---
name: ofertas-producto-medicion
description: Reglas de la pestaña «Ofertas de producto» de Promociones (herramientas/ofertas-calculo.js y promociones-ofertas.js): cómo se mide cada oferta contra los días previos y el año pasado, el umbral de ruido, base de 28 días, alertas de cero ventas y descuento alto sin efecto, carga por CSV o pegado, descuento contra el mes anterior, borrado en bloque y el modo ejemplo. Úsala al crear, modificar o auditar la medición de productos en oferta o su carga.
---

# Medición de ofertas de producto

Aplica a `herramientas/ofertas-calculo.js` (cálculo sin dependencias, también corre en Node) y `herramientas/promociones-ofertas.js` (vista). Combínala con `promociones-onsite-medicion` (método base), `dashboard-logic-auditor` y `verificacion-tableros`.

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
