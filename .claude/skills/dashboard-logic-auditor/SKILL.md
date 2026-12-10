---
name: dashboard-logic-auditor
description: Reglas para formular y auditar la lógica de cualquier tablero HTML de este repositorio (herramientas/*.html). Úsala al crear, modificar o revisar un tablero, sus KPIs, fórmulas, alertas o exportaciones. Verifica exactitud matemática, claridad ejecutiva, cero insumos extra y homologación entre herramientas.
---

# Auditor de lógica de tableros

Esta skill es solo de revisión y formulación. No modifica archivos por sí sola: entrega hallazgos y, si se pide, propone el cambio. Al terminar, reporta cada regla como **Cumple**, **No cumple** o **No aplica**, con el archivo y la función donde se verificó.

## 1. Exactitud matemática

1. **Pesos reales.** Toda tasa o promedio se calcula con sumas totales antes de dividir: CR = Σ pedidos ÷ Σ sesiones, ticket = Σ ingresos ÷ Σ pedidos. Nunca promediar tasas diarias o por segmento. Un promedio de tasas solo es válido si se declara y se justifica.
2. **División entre cero.** Todo denominador se protege (`> 0`). Si no hay dato, el resultado es «sin dato» o «n/d», nunca `0`, `NaN`, `Infinity` ni una variación falsa.
3. **Descomposiciones que cuadran al 100 %.** Cuando una pérdida, variación o participación se reparte en partes (tráfico + conversión, nuevo + recurrente, canal por canal), la suma de las partes debe igualar el total (tolerancia 1e-6 en cálculo; redondeo solo al mostrar). Si hay un residuo o una interacción, se muestra como parte aparte.
4. **Mismas ventanas.** Una tasa se divide entre datos de la misma ventana y el mismo filtro (canal, dispositivo, fecha). No dividir un total del periodo entre un dato parcial, ni comparar ventanas de distinto largo sin normalizar por día.
5. **Comparaciones con base suficiente.** Toda comparación contra un benchmark respeta el volumen mínimo configurado. Con poca base se muestra «Poco volumen», no una alerta.
6. **Variaciones.** Porcentaje relativo (`(a−b)/b`) para magnitudes y puntos porcentuales (pp) para tasas. No mezclar ambos en la misma etiqueta.
7. **Redondeo.** Se redondea solo en la presentación. Totales y subtotales mostrados deben cuadrar entre sí; si el redondeo los descuadra, se indica.

## 2. Claridad ejecutiva

1. **Máximo 6 KPIs principales** en el resumen superior. Si hay más, los extra van en secciones de detalle.
2. **Jerarquía visual:** resumen → diagnóstico → acción. Primero cómo vamos, luego por qué, luego qué hacer.
3. **Sin métricas de vanidad.** Cada KPI visible debe poder responder «¿qué decisión cambia si sube o baja?». Si no tiene acción asociada (alerta, umbral, responsable o paso siguiente), se mueve a detalle o se quita.
4. Cada KPI trae su comparación (benchmark o periodo anterior), su unidad y su definición accesible.
5. El estado se codifica con forma además de color (etiqueta, ícono o texto), y el texto es comprensible sin conocer el código.
6. Las alertas se ordenan por impacto (pedidos perdidos, ingresos en riesgo) y no solo por porcentaje.

## 3. Cero insumos extra (regla base)

1. Toda fórmula, filtro o alerta debe funcionar únicamente con los datos y columnas que la herramienta ya recibe. Para Tráfico y Conversión, los insumos base son `Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos`. No exigir cargas manuales, archivos o columnas adicionales.
2. Insumos base de las demás herramientas: **Promociones, Ofertas y Resumen** usan la venta diaria por canal de Comercial (Web y App), las sesiones de Tráfico y Conversión, la lista de promociones u ofertas que el usuario registra (SKU, descuento, fecha de oferta; fecha fin opcional) y las ventas por SKU de Comercial. **Calendario** usa el histórico mensual por categoría y el plan que el usuario carga (opcional). Una vista nueva no puede exigir más columnas.
3. Los datos opcionales solo enriquecen el resultado. Si faltan, la función se degrada sin error ni bloqueo (por ejemplo, alertas sin dinero en riesgo) y, como máximo, muestra un aviso informativo.
4. Antes de aprobar una fórmula nueva, comprobar que se pueda calcular con las columnas base de esa herramienta. Si no se puede, no entra.
5. Revisar que los machotes CSV y los modos de demostración no pidan más columnas que las ya documentadas, y que los nombres antiguos sigan aceptándose.

## 3 bis. Reglas aprendidas en Promociones

1. **No sumar lo que se solapa.** Banners y ofertas de producto comparten venta; se muestran lado a lado, nunca en un total único. Antes de sumar dos métricas, preguntar si miden las mismas compras.
2. **Ruido contra efecto.** Un cambio solo se llama «subió» o «bajó» si supera un umbral que depende del volumen (en ofertas `max(10 %, 2√(1/u_oferta + 1/u_base))`); lo demás es «sin cambio claro». Sin base mínima, «sin base», no un porcentaje.
3. **Partes que cuadran, con prueba numérica.** Todo reparto (subieron + bajaron + igual; categorías; tramos; meses; «Otras N») suma el total a 1e-6 y tiene su prueba en `verificacion-tableros`.
4. **Lectura preliminar.** Con una mediana de menos de ~15 días medidos, la pantalla lo dice y no afirma tendencia.
5. **Cada cifra de dinero dice qué es.** «Venta que dejó de entrar» y «descuento estimado sin efecto» son conceptos distintos y no se mezclan en una sola cifra.
6. **Cuando se crea o cambia un cálculo, sale con su prueba** (`verificacion-tableros`) y con el `?v=` subido (`publicar-cambios-tableros`).

## 4. Homologación entre herramientas y contra la documentación

Comparar todas las herramientas de `herramientas/` y reportar cualquier diferencia no justificada en:

1. **Criterios:** definición de cada KPI (sesión, pedido, CR, ticket, venta, demanda), umbrales de alerta, volúmenes mínimos y nombres de las métricas. Incluir los de Promociones: base de 28 días, mínimo de 3 días de oferta y 5 unidades de base, umbral mínimo de 10 %, y los nombres «veredicto», «sin base» y «sin cambio claro».
2. **Fechas:** fecha de corte, zona horaria, inicio de semana, definición de «mes a la fecha» y de las ventanas (7, 14, 30 días), formato de fecha mostrado y exportado.
3. **Moneda:** moneda única (MXN), símbolo, separadores de miles y decimales, y si el monto lleva IVA o no, consistente entre herramientas y exportaciones.
4. **Canales:** mismos nombres y agrupaciones (Web, App, Marketplace u otros) y misma regla de «Total» o «Consolidado» en todas las herramientas.
5. **Contra la documentación:** contrastar lo que el código ejecuta con el documento metodológico de la herramienta (para Tráfico y Conversión, `docs/metodologia_calidad_trafico.md`): fórmulas, umbrales, ventanas, mínimos de muestra y reglas que prevalecen. Reportar cada diferencia como «el documento dice / el código hace».
6. **Cruces con otras fuentes:** cuando se divide un dato de una herramienta entre un dato de otra (por ejemplo, venta de Comercial ÷ sesiones de Tráfico), ambos deben cubrir exactamente las mismas fechas, canales y exclusiones. Una base ponderada o filtrada en un lado no puede dividirse entre una base sin filtrar del otro.
7. **Conservación:** al cambiar un criterio compartido, listar todas las herramientas afectadas. Un cambio solo se aplica a una herramienta cuando el propietario lo autoriza, porque las herramientas protegidas se modifican solo con autorización explícita.

## Procedimiento sugerido

1. Listar las herramientas y funciones de cálculo involucradas (`grep` de `/`, `reduce`, `avg`, `promedio`, `tasa`).
2. Probar en modo demostración con ceros, un solo día, datos faltantes y una ventana sin historia.
3. Verificar cuadres (regla 1.3) con una prueba numérica, no a ojo.
4. Entregar la tabla: regla → estado → evidencia → corrección propuesta.
