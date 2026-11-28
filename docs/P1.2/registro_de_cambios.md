# P1.2 · Registro de cambios

## Archivos modificados

- `index.html` (solo secciones de P1.2):
  - Nueva pestaña **Carga y Capacidad** en la vista del Analista (`an-panel-carga`) y nueva subpestaña **Capacidad del Analista** en Gerente → Operación (`op-view-capacidad`).
  - Modelo de dimensionamiento: `dimBloques`, `P12_DEFECTO`, `p12Bloques`, `p12Actividades`, `p12Resumen`, `p12Dias`, `p12Comparar`, `p12Analisis` y el componente `renderP12`.
  - `setOpSubTab` incluye la nueva subpestaña.
- `docs/P1.2/` (nuevo): documentación y script de pruebas.
- `docs/hoja_de_ruta.md` (nuevo): estado de las fases.

## Lo que no se modificó

Herramientas operativas, cálculos comerciales, Supabase, autenticación, integraciones, `analystTasksData` y `analystBlocks` (se leen, no se duplican). No se corrigieron defectos de P1.1: la auditoría no encontró ninguno que afectara el dimensionamiento.

## Decisiones de diseño

- El tiempo se modela por bloque para no contar dos veces lo que se ejecuta en una sola sesión.
- Los datos de día y semana para la carga diaria se leen de `agendaPlan` (fuente única del mapa de trabajo).
- Las eventualidades (A3, A4, C1) se modelan como carga variable sin frecuencia ni minutos.
- Los supuestos editados y las mediciones se guardan en `localStorage` del navegador; no se tocó Supabase.

## Periodicidad desde la programación única

- La periodicidad de cada ejecución de `dimBloques` ya no se escribe a mano: se toma de `programaBloques` (ver `docs/P1.1/registro_de_cambios.md`). `dimBloques` conserva solo la estimación (tamaño, minutos documentados y base del dato). Los resultados del dimensionamiento no cambiaron (42 de 42 pruebas).
