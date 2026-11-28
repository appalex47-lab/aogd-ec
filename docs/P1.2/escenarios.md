# P1.2 · Escenarios de capacidad

La demanda es la misma en los tres escenarios; cambia solo el tiempo no disponible (reuniones, descansos y administración). Jornada contractual de referencia: **40 h/semana (editable; confirmar con Recursos Humanos)**. Reserva de contingencias: 10% de la capacidad efectiva.

| Escenario | No disponible | Efectiva | Asignable | Comprometidas | Utilización | Diferencia | Estado |
|---|---|---|---|---|---|---|---|
| Conservador | 35% (14.00 h) | 26.00 h | 23.40 h | 13.65 h | 58% | +9.75 h | Capacidad suficiente |
| Base | 25% (10.00 h) | 30.00 h | 27.00 h | 13.65 h | 51% | +13.35 h | Capacidad suficiente |
| Alta disponibilidad | 15% (6.00 h) | 34.00 h | 30.60 h | 13.65 h | 45% | +16.95 h | Capacidad no utilizada |

## Comparación con la distribución acordada (30/35/25/10)

**Conservador**

| Categoría | Demanda calculada | Capacidad de referencia | Uso | Estado |
|---|---|---|---|---|
| Control fijo | 3.46 h | 7.80 h | 44% | Capacidad no utilizada |
| Análisis recurrente | 9.35 h | 9.10 h | 103% | Sobrecarga |
| Prioridades dinámicas y mejora | 0.84 h | 6.50 h | 13% | Reserva disponible |

**Base**

| Categoría | Demanda calculada | Capacidad de referencia | Uso | Estado |
|---|---|---|---|---|
| Control fijo | 3.46 h | 9.00 h | 38% | Capacidad no utilizada |
| Análisis recurrente | 9.35 h | 10.50 h | 89% | Capacidad ajustada |
| Prioridades dinámicas y mejora | 0.84 h | 7.50 h | 11% | Reserva disponible |

**Alta disponibilidad**

| Categoría | Demanda calculada | Capacidad de referencia | Uso | Estado |
|---|---|---|---|---|
| Control fijo | 3.46 h | 10.20 h | 34% | Capacidad no utilizada |
| Análisis recurrente | 9.35 h | 11.90 h | 79% | Capacidad suficiente |
| Prioridades dinámicas y mejora | 0.84 h | 8.50 h | 10% | Reserva disponible |

## Supuestos de cada escenario

- **Conservador:** 35% de tiempo no disponible. Más reuniones, tareas administrativas y tiempos de espera. Supuesto inicial.
- **Base:** 25% de tiempo no disponible. Reuniones, descansos y administración habituales. Supuesto inicial.
- **Alta disponibilidad:** 15% de tiempo no disponible. Pocas interrupciones. Supuesto inicial.

La distribución 30/35/25/10 es una hipótesis de planeación. No se ajustó para que coincida con la carga calculada.
