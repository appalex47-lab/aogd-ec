# P1.2 · Metodología, supuestos y fórmulas

## 1. Trazabilidad

`36 actividades (analystTasksData) → 34 bloques de agenda (analystBlocks) → ejecuciones por semana → horas semanales → capacidad`.

La **unidad de cálculo es el bloque**: es lo que se ejecuta en una sesión. Cuando varias actividades originales comparten bloque (por ejemplo, A1 reúne 6), el tiempo se cuenta **una sola vez**. El tiempo por actividad es una asignación a partes iguales del tiempo del bloque, para poder consultarlo; la suma de las 36 es igual a la suma de los bloques (prueba P5).

La preparación compartida de un bloque se contabiliza una vez. Las ejecuciones de un bloque pueden tener distinta periodicidad (por ejemplo C4: ligera quincenal y profunda mensual).

## 2. Frecuencias a equivalente semanal

La periodicidad de cada ejecución sale de la programación única de los bloques (`programaBloques`); este modelo no la define por separado.

Equivalente semanal = ejecuciones al año ÷ 52.

| Frecuencia | Ejecuciones al año | Por semana |
|---|---|---|
| Diaria | 260 (5 días hábiles) | 5 |
| Semanal | 52 | 1 |
| Quincenal | 26 | 0.5 |
| Mensual | 12 | 0.2308 |
| Trimestral | 4 | 0.0769 |
| Eventual | Sin frecuencia | Sin equivalente: carga variable, cubierta por la reserva de contingencias |

## 3. Tiempos

- **Horas semanales de un bloque** = Σ (minutos por ejecución × ejecuciones por semana ÷ 60).
- **Minutos por ejecución:** valor documentado (A1: 17.5 = punto medio de 15–20; B11: 30) o estimación inicial por tamaño: XS 10, S 20, M 40, L 75, XL 120 minutos. El tamaño de cada bloque y su criterio están en la matriz de bloques. Son supuestos editables, sin medición.
- **Componentes:** preparación 15%, análisis 50%, documentación 20% y seguimiento 15% del tiempo del bloque (reparto supuesto, editable).
- **Tipos de tiempo:** A. efectivo del Analista (el único que se suma); B. espera por otras áreas; C. ejecución de terceros; D. reducible por automatización. B y C se registran por separado y no se suman; D es un supuesto por nivel (alta 50%, media 25%).
- **Estados de la base del dato:** Documentado, Estimación inicial, Estimación inicial (editada), Medición real, Requiere medición, No aplica.

## 4. Capacidad

- Capacidad efectiva = jornada contractual × (1 − tiempo no disponible del escenario).
- Capacidad asignable = capacidad efectiva × (1 − 10% de contingencias).
- Utilización = horas comprometidas ÷ capacidad asignable.
- Estados (umbrales editables): sobrecarga > 100%; capacidad ajustada > 85%; capacidad no utilizada < 50%; capacidad suficiente en el resto.

Escenarios (supuestos iniciales editables): conservador 35% no disponible, base 25%, alta disponibilidad 15%.

## 5. Distribución de capacidad

Se conserva la hipótesis 30% control fijo, 35% análisis recurrente, 25% prioridades dinámicas y mejora, 10% contingencias. Se compara con la carga calculada por categoría y **no se ajusta** para que coincida. Control fijo: bloques A. Análisis recurrente: bloques B, D y E. Prioridades dinámicas: bloques C. C0 es la reserva, no demanda programada.

## 6. Prioridad, automatización y dependencias

- **Prioridad (regla):** Crítica = control fijo; Alta = análisis semanal y dependencias externas; Media = análisis quincenal o mensual; Dinámica = prioridades dinámicas; Baja = automatizables.
- **Automatización:** alta si la categoría principal es D; media si D es categoría secundaria; no evaluada en el resto.
- **Dependencia externa:** bloques con categoría E principal o secundaria en P1.1.

## 7. Responsabilidades

El Analista detecta, valida, analiza, documenta, recomienda y da seguimiento. El Gerente prioriza, decide, coordina, escala y evalúa resultados. Las áreas dueñas conservan la ejecución de sus procesos. El modelo no asigna al Analista ejecuciones de otras áreas: las esperas y el tiempo de terceros quedan fuera de sus horas.

## 8. Medición real

El Analista registra, por bloque y semana, minutos totales de trabajo efectivo, veces ejecutado, una causa de desviación opcional y una nota. El registro no incluye nombre ni hora del día; sirve para dimensionar procesos, no para evaluar a una persona. Se guarda solo en el navegador y se comparte exportando JSON/CSV. Con «Usar tiempos medidos cuando existan» el modelo sustituye la estimación por minutos reales/veces para los bloques con una sola ejecución programada. Se recomienda medir al menos 3 semanas.
