# P1.2 · Dimensionamiento de la carga operativa del Analista

**Estado: implementada y aprobada por el propietario para su publicación (2026-11-28).** Siguen pendientes las decisiones de `hallazgos.md`. No se avanzó a P1.3.

## Objetivo

Determinar si la carga del Analista Ecommerce es viable, cuánto tiempo requiere, qué conviene optimizar o automatizar y cuánta capacidad debe reservarse para prioridades dinámicas, con un modelo trazable desde las 36 actividades originales hasta la capacidad semanal.

## Alcance

- Modelo de dimensionamiento en `index.html` (pestaña **Analista → Carga y Capacidad** y pestaña **Gerente → Operación → Capacidad del Analista**).
- Matriz de las 36 actividades, resumen de capacidad, agenda dimensionada, análisis de carga, plan de optimización, escenarios e instrumento de medición real.
- Sin cambios en las herramientas operativas, cálculos comerciales, Supabase, autenticación ni integraciones.

## Archivos

| Archivo | Contenido |
|---|---|
| [`metodologia.md`](metodologia.md) | Metodología, supuestos y fórmulas |
| [`matriz_dimensionamiento.md`](matriz_dimensionamiento.md) | Matriz de las 36 actividades y de los 34 bloques |
| [`escenarios.md`](escenarios.md) | Escenarios conservador, base y alta disponibilidad |
| [`hallazgos.md`](hallazgos.md) | Hallazgos, riesgos, decisiones pendientes y plan de optimización |
| [`reporte_de_pruebas.md`](reporte_de_pruebas.md) | Pruebas ejecutadas con resultado esperado y obtenido |
| [`registro_de_cambios.md`](registro_de_cambios.md) | Qué se modificó |
| [`verificar_p1_2.js`](verificar_p1_2.js) | Script de pruebas (Playwright) |

## Qué hay que saber antes de leer los resultados

- Solo **A1** (15–20 min) y **B11** (30 min) tienen tiempo documentado. El resto usa una **estimación inicial por tamaño** (XS a XL), un supuesto editable sin medición.
- La jornada de referencia (40 h), el tiempo no disponible por escenario y la reserva de contingencias son supuestos editables que el propietario debe confirmar.
- Las esperas por otras áreas y el tiempo de terceros no se suman a las horas del Analista.
- Los supuestos editados y los registros de medición se guardan solo en el navegador de quien los captura; se comparten exportando e importando un archivo.
