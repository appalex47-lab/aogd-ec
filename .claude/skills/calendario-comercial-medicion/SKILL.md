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

## Lista «Para copiar y pegar»

`calendario-copiar.js` (`CalendarioCopiar`) arma la lista de trabajo con SKU: `evidencia` (por SKU: venta y unidades del mes de referencia, mes típico = promedio de los 12 meses previos, año anterior, último mes con venta y nivel validado/bajo/sinmes/inactivo), `topPorCategoria` (10 por categoría), `coincidencias` (ideas «Para probar» contra nombres de producto, con `excluir` para falsas coincidencias), `combinar` (sin SKU repetidos; marca por defecto lo que vendió y no tiene aviso), `paraExcel` (12 columnas, «Venta libre (Regulatorio)» vacía) y `paraParrilla`. Validado exige al menos 5 unidades y 1.3 veces el mes típico; con pocas unidades no concluye. Solo usa las ventas por SKU ya cargadas (top 1,000); una idea que no aparece se dice «no está entre tus 1,000 de mayor venta», no «sin SKU». Cualquier idea nueva con falsa coincidencia conocida lleva su `excluir` en `calendario-contexto.js`. Pruebas: `calculo-calendario-copiar.js` y `navegador/calendario-vender.js`.

Las ideas de tipo activo en `calendario-contexto.js` se declaran con `a(nombre, propios, excluir, marcas)`: `propios` es el nombre del activo y `marcas` las marcas que lo contienen (conocimiento general, sin validar contra el catálogo). `coincidencias` busca con ambos y, si el SKU salió solo por la marca, devuelve `nota` («Coincide por la marca (…)»), que la lista y el Excel muestran. Una marca nueva debe ser de un producto que de verdad lleve el activo; si hay una falsa coincidencia conocida, va a `excluir`.

`calendario_ideas_sku(buscar, excluir, categorias)` (docs/supabase_calendario_ideas.sql, solo lectura) trae las ventas por SKU y mes de los productos que coinciden por nombre con las ideas del mes; `unirFilas` las suma al top 1,000 sin duplicar y `coincidencias(..., completo=true)` marca «ausente» toda idea sin producto. El filtro de sugerencias recibe categoría y producto: `CX.excluido(sku, producto)` devuelve el motivo de exclusión (`EXCLUIR_SKU`, `EXCLUIR_PATRONES`) y se aplica en «Lo que sí se mueve» y en la lista. Cualquier SKU de prescripción que aparezca bajo una categoría promocionable se agrega a `EXCLUIR_SKU` con su motivo; la lista la valida Regulatorio.

La lista propone todo lo que dicte el calendario; `CX.comunicacion(categoria, sku, producto)` decide el tipo: «banner» (categoría de venta libre y fuera de las exclusiones) o «oferta» (lo demás, sin claims). El filtro `soloPromo` está apagado por defecto. Todo producto nuevo propuesto debe llevar su tipo en pantalla, Excel y parrilla.

«Posible por la temporada» y «Para copiar y pegar» son una sola sección («Qué proponer en [mes]»): `encabezadoTema` + filas por tema en `bloqueCopiar`; `CX.temas(mm)` define los grupos y lo demás va a «Otros de mayor venta». `CP.dondeEtq(fila)` da el lugar sugerido por tipo (OTC → banner onsite; No OTC → oferta de producto) y entra al Motivo en pantalla y en el Excel.

## Parrilla del Home («¿Qué promocionamos en…?»)

- Módulo `herramientas/calendario-parrilla.js`: `armar(mes, ctx)` devuelve hero, carruseles, banner doble, cierre y bandejas; `reglas(parrilla, ctx)` revisa las 4 reglas de negocio sobre lo que se dibuja.
- Enero es curado (textos y SKU de Comercial, cifras vivas); los otros meses son borrador automático con «Revisar texto». Los temas de contexto solo existen para enero: sin tema, el borrador usa títulos genéricos.
- Zona alta = solo base real. «Solo oferta» y prescripción nunca entran al Home; van a la bandeja de exclusiones. Sin ventas en 13 meses = «Por agregar al catálogo».
- Pruebas: `calculo-calendario-parrilla.js` y `navegador/calendario-parrilla.js`.
- Fichas para pauta y redes: `CP.lineaVenta` / `CP.tendenciaCat` (el «por qué», con cifras fechadas) y `PA.ficha` / `PA.fichaTexto`; el mensaje, la imagen, a quién y dónde son propuesta (`CX.fichaTema`) y se marcan así. Sin tema del mes, la ficha dice qué falta y no inventa la temporada.
- Los 12 meses traen temas (`CONTEXTO` en `calendario-contexto.js`): enero curado con sus textos; febrero a diciembre con el mismo formato y fuentes consultadas el 30/12/2026. Un tema «verificado» exige fuente con enlace y fecha; «hipótesis» exige aviso. Las fechas comerciales (Hot Sale, Buen Fin) son hipótesis. Revisar las fuentes cada trimestre.
- Toda categoría promocionable de los temas públicos debe tener ideas en `SUGERENCIAS` (hay prueba que lo exige); al agregar un tema con una categoría nueva, agrega también sus ideas.

## Lista de unos 230 SKU por mes y festividades
- La meta de la lista «Para copiar y pegar» es `CP.CONST.META_SKU` (230). `CP.completar` suma, tras los 10 de mayor venta por categoría y las ideas del mes: primero SKU que vendieron en el mes de referencia (categorías de los temas del mes antes), luego SKU en catálogo que venden en otros meses. Sin SKU repetidos, sin inactivos, con el filtro de exclusiones. Si el catálogo no alcanza, la lista queda más corta; no se inventan filas.
- Cada fila lleva su bloque (`CP.bloqueDe`): se vende hoy, se vende y lo pide la temporada, lo pide la temporada (posible) o por agregar. El Excel tiene 18 columnas: «Bloque» va antes de «Venta libre (Regulatorio)», que sigue siendo la última y va vacía.
- Las festividades y fechas de salud van en `FESTIVIDADES` de `calendario-contexto.js`, al final de los temas del mes (no cambian los 4 primeros, que alimentan el Home). Fecha conocida = `general`; fecha móvil o comercial = `hipotesis` con aviso; toda festividad lleva ficha y categorías promocionables.


## Calendario maestro 2027 (E-commerce y App)
- Alcance: solo sitio y App. Las fichas son de **activación onsite** (sin pauta, redes, correo, CRM ni WhatsApp promocional). No hay margen, precio ni disponibilidad en el modelo.
- Fechas: `CX.FECHAS` (certeza: confirmada, calculable, estimada, pendiente, referencia 2026). Nunca reutilizar fechas de 2026 como si fueran de 2027.
- Prioridad: un solo contrato en `calendario-contexto.js` (`prioridadTema` para el tema, `prioridadFila` para la lista y el Excel, `prioridadBloque` para la parrilla); ninguna vista calcula P1/P2/P3 por su cuenta. `CX.prioridadTema` (P1 solo con pico confirmado en ≥2 años en una categoría del 80 % de la venta; con un año nunca hay P1). Ficha por SKU: `CP.variacion`, `clasificar` (A/B/C/D, D nunca junto a A/B/C), `exposicion` (principal solo con A o B + P1 + sin límite regulatorio), `regulatorioDe` (regla interna, no sanitaria). Sin venta previa o sin cobertura de datos no hay porcentaje; con menos de 12 meses de historia no hay mes típico. Excel de 36 columnas: en pruebas buscar por nombre de columna.
- Detalle y matriz de fechas: `docs/AOGD/calendario_maestro_2027.md`.
- Validación con datos reales (30 dic 2026): `evidencia` suma los SKU con y sin cero inicial; sin al menos 3 meses con venta en la ventana no hay mes típico (producto nuevo o relanzado); un mes con más del 80 % de las ventas de 13 meses sin vender ese mes el año anterior es compra puntual, no A; caída de 20 % o más en unidades no da espacio principal; con un solo año (diciembre) A exige venta regular; la relevancia 80 % se mide entre categorías promocionables (`CX.relevantes`); P2 sin patrón exige índice ≥1.12; base negativa no da porcentaje. Detalle en `docs/AOGD/calendario_maestro_2027.md`.
- Parámetros comerciales centralizados en `herramientas/calendario-config.js` (`MESES_MIN_CON_VENTA` 3, `CONCENTRACION_COMPRA_PUNTUAL_PCT` 80, `CAIDA_UNIDADES_PRINCIPAL_PCT` 20, `INDICE_MIN_P2` 1.12): se leen con `CFG.valor()`, nunca se repiten en otro archivo, un valor fuera de rango lanza error. Para cambiarlos: validar con Comercial, editar el archivo, actualizar la tabla del documento maestro y correr la suite (`calculo-calendario-config.js` cubre fronteras). Las cifras estructurales (≥5 unidades, 1.3×, +20 % de B, 80 % de relevancia) siguen en el código.
- Antecedente válido: el mismo mes del año anterior necesita al menos 5 unidades (piso de B) para sostener A y eximir de la revisión de compra puntual; no es configurable. La exclusión regulatoria de SKU se compara con `claveSku` (sin cero inicial ni «.0»). Pruebas en `calculo-calendario-antecedente.js`.
- `claveSku` vive solo en `herramientas/calendario-sku.js` y la usan evidencia, temporada, vendibles, unión de filas, categoría por SKU, parrilla y exclusiones. Unifica formatos equivalentes (espacios, ceros iniciales, «.0» y «.00», comillas simétricas); los ambiguos (notación científica, signos, decimales distintos de cero, comillas sueltas) no se interpretan. Nunca convertir un SKU a número. La evidencia declara sus meses y la configuración usada (`CP.traza`, `CP.vigente`); `CFG.usar()` sustituye y no acumula. El «por qué» (`lineaVenta`) usa el mismo antecedente válido que `clasificar`. Pendientes sin decisión: ver «Estado de cada hallazgo y decisiones pendientes» del documento maestro.
