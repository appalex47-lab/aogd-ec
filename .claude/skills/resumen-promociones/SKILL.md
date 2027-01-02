---
name: resumen-promociones
description: Reglas de la pestaña «Resumen» de Promociones (herramientas/resumen-calculo.js y promociones-resumen.js): cambio neto de ofertas y banners, partes que cuadran con el total, venta en riesgo, lectura preliminar y alertas de calendario. Úsala al crear, modificar o auditar el resumen consolidado de promociones o cualquier KPI que junte ofertas y banners.
---

# Resumen consolidado de promociones

Aplica a `herramientas/resumen-calculo.js` (cálculo sin dependencias salvo `ofertas-calculo.js`) y `herramientas/promociones-resumen.js` (vista). Depende de `ofertas-producto-medicion` y `promociones-onsite-medicion`; no redefine sus métodos, los junta.

Responde «en total, ¿las promociones suman o restan?». No pide datos nuevos: usa lo que ya miden Ofertas de producto y Resultados (banners).

- **Cambio en ofertas** = Σ unidades/día en oferta ÷ Σ unidades/día de la base − 1 (nunca promedio de porcentajes). **Unidades extra/día** y **venta extra** = sumas de las ofertas medidas.
- **Partes que cuadran:** subieron + bajaron + sin cambio claro = neto; categorías, tramos de descuento y meses también suman el total (las categorías menores se juntan en «Otras N»). Se verifica con prueba numérica (tolerancia 1e-6).
- **Cobertura** = ofertas con veredicto ÷ ofertas ya iniciadas. Sin base se dice «sin base», no un 0 %.
- **Banners:** Σ incremento ÷ Σ venta esperada. **Nunca se suman a las ofertas** (comparten venta y se contaría doble).
- **Por revisar:** «dejaron de vender» (venta diaria de los 28 días previos × días sin ventas) y «descuento alto sin efecto» (descuento estimado venta × d ÷ (100 − d), solo donde el precio bajó y d < 100); son dos cifras distintas y no se mezclan en una.
- **Lectura preliminar** si la mediana de días medidos es < 15; aviso de concentración si ≤15 % de las ofertas reúnen el 80 % de las unidades.
- **Calendario:** solo lee alertas de `/calc/temporada` y `/plan` (una vez por visita; no aparece en el ejemplo).
- Máximo 6 tarjetas. Si se agregan más, van a detalle.

## Piezas de apoyo
- **Iconos de estado:** SVG con texto al lado (nunca glifos ▲ ▼ ● como icono); el color solo no basta.
- **`formato.js`:** decimales, signos y nombres de mes de la familia Promociones (Ofertas y Resumen). Los `*-calculo.js` no lo usan, para seguir corriendo solos en Node. Un formato nuevo se agrega ahí, no se copia.
- **Copiar resumen:** `ResumenCalculo.texto()` arma la síntesis en texto plano (qué pasó, por qué, qué hacemos, qué decidimos; sin emojis) con las mismas cifras de la pantalla; «qué decidimos» queda para completar en la reunión.
- **Glosario:** los términos de Promociones (veredicto, base de comparación, umbral de ruido, unidades extra por día, cobertura, lectura preliminar, ofertas por revisar) viven en `glosario.js`, compartido con los demás tableros; un término nuevo se agrega ahí.

## Orden y diseño de la pestaña (lo que dejó la revisión de diseño)
- **Orden:** una línea de veredicto → 4 tarjetas (ofertas, banners, por revisar, cobertura) → «Qué hacer primero» → «Por qué» (partes que cuadran visibles; categoría, descuento y mes plegados) → banners → «Mirando adelante» → «Cómo se calcula». Lo accionable va antes que el detalle.
- **«Mirando adelante» es solo un enlace** al mes siguiente y a los 12 meses del Calendario comercial. El Calendario decide qué promocionar; el Resumen mide lo ya publicado, así que no repite las alertas del Calendario ni lee su histórico ni su plan. Prueba: `navegador/resumen-calendario.js`.
- **Meses y tramos de descuento conservan su orden natural** (meses del más reciente al más antiguo; tramos por rango); solo las categorías se ordenan por impacto con «Otras N». `topConResto(grupos, n, { ordenar: false })`.
- **Lectura débil:** una fila cuyo cambio no supera el ruido muestra «no concluyente» (misma regla que Ofertas de producto).
- **Unidades y venta pueden apuntar en sentido contrario** (el descuento baja el precio medio); cuando pasa en algún grupo, la pantalla lo explica.
- No se muestran ceros sin sentido («$0 (0 dejaron…)»): solo lo que existe.
- **Demo determinista:** la fixture de Ofertas siembra el azar con el día relativo (no la fecha absoluta) para que las pruebas no cambien cada día.

## Tendencia semanal (fotos)

- Al abrir el Resumen con datos reales se guarda **una foto por semana** (lunes) en la tabla Turso `resumen_foto`, vía `PUT /resumen-foto`; `GET /resumen-foto` devuelve las últimas 52. Se vuelve a escribir durante la semana: queda la última lectura.
- Solo se guarda con la lectura estándar (sin «incluir poca venta»), con al menos una oferta con veredicto y fuera del modo ejemplo. Son 13 números (`ResumenCalculo.foto`); el Worker rechaza lunes inválidos y campos no numéricos.
- El bloque «Tendencia semanal» (`ResumenCalculo.tendencia`) muestra hasta 8 semanas con el cambio en puntos porcentuales contra la semana anterior que tiene dato. Los porcentajes se guardan como fracción (0.12 = 12 %). Cada semana mide una lista de ofertas distinta: se lee la dirección, no el decimal.
- Pruebas: `calculo-resumen.js` (lunesDe, foto, tendencia), `worker-turso-endpoints/ejemplo-resumen.mjs` y `navegador/resumen-calendario.js`.

## Línea de integridad

- Arriba del veredicto, `ResumenCalculo.integridad(dias, ultima, hoy)` revisa la venta de Comercial (Web y App) de los 28 días que terminan en la última fecha con venta. Si todo está completo y el atraso es de 1 día o menos: una línea gris «Datos al día». Si no: aviso ámbar con la última fecha, el atraso y los días sin dato por canal. Con datos incompletos las ofertas se ven más flojas de lo real.
- Usa solo `comercial_dia`, que ya se lee. Un día sin fila se reporta como «sin dato», no como «sin ventas». No aparece en modo ejemplo.

## De la alerta a la acción

- Cada punto de «Qué hacer primero» (Resumen) y de «Qué decidir» (Hoy) trae el botón **Registrar acción**: abre `Acciones.html#nueva=1&o=co&titulo=…&detalle=…&ref=Promociones · …&impacto=…` con el formulario prellenado. No guarda nada hasta que la persona lo confirme en Acciones; el título y el responsable se pueden editar.
- El impacto estimado ($) se manda solo cuando la alerta trae un monto (venta que dejó de entrar, descuento entregado, venta bajo lo esperado). Acciones lo redondea a pesos y descarta negativos; la métrica se recorta a 120 caracteres.
- En modo ejemplo el botón no aparece, para no registrar acciones inventadas. Prueba: `navegador/acciones-enlace.js` y el chequeo de enlaces en `navegador/resumen-calendario.js`.
