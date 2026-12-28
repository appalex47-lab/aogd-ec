---
name: calendario-comercial-medicion
description: Reglas del tablero Calendario comercial (herramientas/Calendario.html y calendario-calculo.js): estacionalidad por mes completo, picos y valles con confianza, productos con temporada, avisos sobre el plan, exclusivas e-commerce con canales de control e importación del archivo de marketing. Úsala al crear, modificar o auditar temporadas, el plan comercial o la medición de exclusivas.
---

# Calendario comercial

Aplica a `herramientas/Calendario.html` y `herramientas/calendario-calculo.js` (sin dependencias salvo `ofertas-calculo.js`; lo verifica el Worker con `ejemplo-calendario.mjs`).

Tablero de temporadas y plan. Todo el cálculo vive en `calendario-calculo.js` (sin dependencias salvo `ofertas-calculo.js`); lo verifica el Worker con `ejemplo-calendario.mjs`.

- **Estacionalidad:** venta por día de cada mes **completo**; se descuenta el crecimiento anual (mediana del cambio entre el mismo mes de años consecutivos; si hay menos de 3 pares no se corrige) y el índice es el mes entre el promedio de todos los meses (1.00 = típico). No se usa el mes en curso.
- **Honestidad sobre pocos años:** con 2 años cada mes tiene 1–2 observaciones. **Solo se marca pico o valle si se aleja ≥12 % y se repite en todos los años** (confianza media con 2, alta con 3 o más). Una sola observación o años que no coinciden = «?» atenuado, nunca un pico. No cambiar este criterio sin declararlo.
- **Productos con temporada:** mejor mes ≥1.5× su promedio mensual en más de un año. Ventana recomendada: 3 semanas antes del mes pico.
- **Avisos:** pico confiable sin plan (urgente si falta menos de 3 semanas), acción en un mes flojo, y dos acciones del mismo producto o categoría que se traslapan.
- **Exclusivas e-commerce:** unidades por día de Web+App contra los mismos días previos, descontando lo que le pasó a WhatsApp+Llamadas (control); mismo umbral `max(10 %, 2·√(1/e1+1/e0+1/c1+1/c0))`. Supone que el control no recibió la oferta; con poca base dice «Sin base» o «Sin canal de control». Solo se mide a nivel producto (con SKU).
- **Archivo de marketing:** se pega o sube; encabezados tolerantes (Mes, Categoría, Campaña, % Dcto, Canal…). Si solo trae el mes se toma el mes completo y, **sin año escrito, un mes que ya pasó (y no está ejecutada) se toma del año siguiente**, con aviso. El id sale de nivel·categoría·SKU·acción y fecha, así que reimportar actualiza y no duplica.
- Describe cuándo se vendió más; no prueba que una promoción lo haya causado. El modo ejemplo nunca escribe en la nube ni en el equipo.

## Qué podríamos vender en un mes

`vendiblesDelMes` (calendario-calculo.js) arma tres listas del mes con las filas de ventas por SKU: lo más vendido el mismo mes la última vez que estuvo completo (dato real, con comparación contra el año anterior solo si existe), los productos que suben ≥ 1.3 veces en ese mes sin ser ya de temporada del mes («firme» solo si se repite cada año), y los productos de mayor venta de las categorías en pico. No inventa comparaciones sin año anterior ni mezcla lo real con lo inferido: cada lista lo declara.

## Contexto externo del mes y lo promocionable

`calendario-contexto.js` guarda, por mes, puntos de contexto fuera de las ventas con su certeza (`verificado` con fuente y fecha de consulta, `general` o `hipotesis`) y las categorías relacionadas; el Calendario los cruza con `indicesPorAnio` y `lecturaAnios` (índice del mes por año y su lectura). Reglas: el contexto externo nunca se presenta como dato de ventas; una entrada «verificada» exige fuente; la alta especialidad y la prescripción no se sugieren para promocionar (se filtran con `PROMOCIONABLES`) y lo que toque prescripción lleva el aviso de validar con Regulatorio.

