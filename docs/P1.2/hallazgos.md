# P1.2 · Hallazgos, riesgos y decisiones pendientes

Resultados con los supuestos por defecto (escenario base). Son **indicativos**: solo A1 y B11 tienen tiempo documentado.

## Hallazgos

1. **Cobertura de la información.** De 32 bloques programados, 2 tienen tiempo documentado y 30 usan una estimación inicial por tamaño. Hay carga eventual sin cuantificar (A3, A4, C1).
2. **Resultado del dimensionamiento.** Con las estimaciones iniciales, la demanda programada es de 13.65 h/semana frente a 27.00 h asignables en el escenario base: utilización 51% (capacidad suficiente). En el escenario conservador la utilización es 58% y en alta disponibilidad 45%.
3. **Por categoría (base).** Control fijo: 3.46 h de 9.00 h de referencia (capacidad no utilizada); Análisis recurrente: 9.35 h de 10.50 h de referencia (capacidad ajustada); Prioridades dinámicas y mejora: 0.84 h de 7.50 h de referencia (reserva disponible). El control fijo aparece con baja carga porque la atención continua de tickets e incidencias no tiene frecuencia fija y no está modelada; requiere medición.
4. **Mayor consumo.** A1 (1.46 h), B2 (1.25 h), B7 (1.25 h), A2 (0.67 h), A3 (0.67 h).
5. **Duplicidad potencial.** Bloques con varias actividades originales, contados una sola vez: A1 (6), B2 (3), B5 (3), B8 (2).
6. **Día con más carga (semana pico).** Miércoles. Por día: Lunes típica 1.96 h, pico 3.87 h; Martes típica 2.21 h, pico 2.88 h; Miércoles típica 2.54 h, pico 4.79 h; Jueves típica 0.96 h, pico 2.54 h; Viernes típica 1.13 h, pico 3.04 h.
7. **Automatización.** A4 (media), B14 (media), D1 (alta), D2 (alta), D3 (alta). El ahorro por nivel es un supuesto sin validar.
8. **Dependencias externas.** A1, A3, A5, B2, B3, B4, B6, B8, B15, B16, B18, C1, C2, C4, C5, D3, E1, E2: su espera y la ejecución de terceros no se suman a las horas del Analista y requieren medición.
9. **Requieren intervención del Gerente.** A1, A5, B4, B14, C1.

## Riesgos

- Las estimaciones por tamaño pueden estar por encima o por debajo de la realidad; no hay medición que las respalde.
- Una utilización baja en el modelo no demuestra capacidad ociosa: puede reflejar actividades eventuales no modeladas.
- Los supuestos de jornada y tiempo no disponible no están confirmados.
- Los supuestos y registros se guardan solo en un navegador; no hay sincronización entre personas.

## Decisiones pendientes del propietario

1. Confirmar la jornada contractual de referencia (40 h) y el escenario de planeación.
2. Aprobar o ajustar el tamaño asignado a cada bloque (o sustituirlo por estimaciones propias).
3. Autorizar el periodo inicial de medición (mínimo 3 semanas) y quién revisa el comparativo.
4. Decidir cómo se comparte el registro de tiempos entre Analista y Gerente (hoy: exportar e importar un archivo).
5. Validar los niveles de automatización y el ahorro supuesto con TI y BI.
6. Acordar con las áreas dueñas los tiempos de respuesta de las dependencias externas.

## Plan de optimización (priorizado)

### 1. La mayoría de los tiempos son estimaciones iniciales, no mediciones

- **Prioridad:** Alta
- **Evidencia:** 30 de 32 bloques programados sin dato documentado ni medido; solo A1 y B11 están documentados
- **Acción recomendada:** Registrar tiempo real durante un periodo inicial de medición (mínimo 3 semanas) y recalcular el modelo con los tiempos medidos
- **Impacto esperado:** Convierte el dimensionamiento en un dato verificable
- **Esfuerzo:** Bajo (unos minutos por bloque)
- **Responsable:** Analista registra; Gerente revisa el comparativo
- **Dependencia:** Definir fecha de inicio del periodo de medición

### 2. Varias actividades originales se ejecutan en un mismo bloque

- **Prioridad:** Media
- **Evidencia:** A1 (6 actividades), B2 (3 actividades), B5 (3 actividades), B8 (2 actividades)
- **Acción recomendada:** Mantener un solo entregable por bloque y no pedir la misma información en más de una rutina
- **Impacto esperado:** Evita contar y ejecutar dos veces el mismo análisis
- **Esfuerzo:** Bajo
- **Responsable:** Gerente y Analista
- **Dependencia:** Ninguna

### 3. Actividades con potencial de automatización sin cuantificar

- **Prioridad:** Media
- **Evidencia:** A4 (media), B14 (media), D1 (alta), D2 (alta), D3 (alta)
- **Acción recomendada:** Evaluar con TI y BI qué reportes pueden generarse o alertarse automáticamente; el Analista conserva la validación
- **Impacto esperado:** Hasta 0.3 h/semana con el supuesto de ahorro actual (por validar)
- **Esfuerzo:** Medio a alto
- **Responsable:** TI / BI (ejecución); Analista (validación)
- **Dependencia:** Capacidad de TI y definición del reporte

### 4. Actividades que dependen de otras áreas

- **Prioridad:** Media
- **Evidencia:** A1, A3, A5, B2, B3, B4, B6, B8, B15, B16, B18, C1, C2, C4, C5, D3, E1, E2
- **Acción recomendada:** Acordar tiempos de respuesta (SLA) con las áreas dueñas y medir la espera por separado del tiempo del Analista
- **Impacto esperado:** Reduce esperas y evita que se carguen al Analista
- **Esfuerzo:** Medio
- **Responsable:** Gerente
- **Dependencia:** Catálogo, Precios, Abasto, MKT/CRM y TI

### 5. El día con más carga en la semana pico es Miércoles

- **Prioridad:** Media
- **Evidencia:** 4.8 h estimadas ese día frente a 6.0 h efectivas por día en el escenario actual (indicativo)
- **Acción recomendada:** Revisar si alguna actividad quincenal o mensual puede moverse a un día con menos carga
- **Impacto esperado:** Reparte la carga sin cambiar la frecuencia
- **Esfuerzo:** Bajo
- **Responsable:** Gerente y Analista
- **Dependencia:** Mantener la secuencia entre días

