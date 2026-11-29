# Propuesta: tablero «Actividades de hoy»

**Estado: propuesta por validar, con maqueta.** No modifica el portal publicado ni ningún tablero.

## 1. Qué es
Una vista que toma **la fecha del navegador** y muestra solo lo que le toca hacer al Analista y al Gerente **ese día**, más las **acciones del tablero de Acciones** como tareas adicionales de la jornada. No pide capturar nada: calcula con la programación que el portal ya tiene.

## 2. Qué muestra
| Zona | Contenido | De dónde sale |
|---|---|---|
| Encabezado | Fecha, semana del mes, quincena (semanas 1 y 3 o 2 y 4) y hitos del día (día 3 y 4 de cierre, último lunes o viernes del mes) | Fecha del navegador |
| Tema del día | Titular, pregunta, entregable y qué decide el Gerente | Agenda semanal |
| Analista | Control diario (A1), bloque protegido del día, bloques quincenales y mensuales que caen hoy, y «puede ocurrir hoy» (C0, C1, A3, A4) | Programación de los 34 bloques |
| Gerente | Decisión antes de las 10:00, durante el día, ritual del día, y rituales quincenales, mensuales o trimestrales que caen hoy | Las 22 tarjetas de la cadencia |
| Acciones | Vencidas, vencen hoy y próximos días, con origen, responsable, estatus y compromiso | Tablero de Acciones |
| Cada actividad | Casilla «hecho», y al abrirla: entregable, con quién, indicador, preguntas de «Antes de empezar» | Fichas y cajones existentes |

## 3. Cómo decide qué toca (reglas)
| Regla | Cálculo |
|---|---|
| Diaria | Lunes a viernes |
| Semanal | Día de la semana del bloque |
| Quincenal | Día de la semana **y** semana del mes impar (1, 3, 5) = grupo a; par (2, 4) = grupo b |
| Mensual por semana | Día de la semana y días 1–7, 8–14, 15–21 o 22–28 según la semana |
| Primer o último | Primer lunes (días 1–7); último lunes, miércoles o viernes del mes |
| Día 3 y día 4 (D1, B14) | Ese día del mes; si cae en fin de semana, el siguiente día hábil |
| Revisión Ejecutiva | El día hábil siguiente al día 4 (semana 1, después del día 4) |
| Trimestral | El día de la Revisión Ejecutiva de enero, abril, julio y octubre |
| Fin de semana | «No hay actividades programadas», con el próximo día hábil y las acciones vencidas |

La maqueta trae «Anterior», «Siguiente» y un calendario para probar cualquier fecha.

## 4. Acciones: cómo entrarían
Hoy el tablero de Acciones guarda sus datos en la nube (tablas por origen: Revisión Diaria, Tráfico y Conversión, Comercial y Demanda) y se abre con la clave de acceso compartida. Opciones:

| Opción | Qué implica | Recomendación |
|---|---|---|
| A. Lectura desde el portal | El tablero «Hoy» pide la misma clave una vez y **solo lee** las acciones | **Esta.** Es la que cumple «sumar lo que está en Acciones» |
| B. Solo enlace | Un botón «Abrir Acciones» | Más simple, pero no suma las acciones a la jornada |
| C. Lectura y escritura | Marcar como completada desde «Hoy» | Para una segunda fase; implica tocar la lógica de escritura de Acciones |

Filtros propuestos: **vencidas** (compromiso anterior a hoy y sin completar), **vencen hoy** y **próximos 7 días**. El responsable es texto libre en Acciones, así que se muestra tal cual y no se separa por perfil automáticamente.

## 5. Dónde viviría en el portal
Una vista nueva «Hoy» junto a Gerente, Analista y Herramientas. Propongo que sea la que abre por defecto de lunes a viernes. Las casillas «hecho» se guardan en el navegador de cada persona (no se comparten).

## 6. Límites y riesgos
- **Festivos:** la documentación no trae calendario de días inhábiles. Se propone un botón «hoy es inhábil» local.
- **Clave de acceso:** leer Acciones requiere la clave compartida; hay que decidir si se guarda en el navegador.
- **Reglas de calendario nuevas:** el día hábil siguiente al día 4 y el trimestral en el día de la Revisión Ejecutiva son una interpretación de las anclas aprobadas.
- **Datos de la maqueta:** las acciones de ejemplo no son reales.

## 7. Fases sugeridas
1. **Tablero del día** con la programación (sin Acciones).
2. **Acciones en solo lectura.**
3. **Opcional:** marcar acciones como completadas.

## 8. Decisiones que necesito
1. ¿La vista «Hoy» como cuarta vista del portal y entrada por defecto entre semana?
2. ¿Acciones con la opción A (lectura con la clave compartida)?
3. ¿Se aceptan las reglas del día 4 / Revisión Ejecutiva / trimestral de la sección 3?
4. ¿Hace falta el botón de día inhábil?

---
## Decisiones del propietario (aplicadas)
1. «Hoy» como cuarta vista y la que abre por defecto de lunes a viernes, marcando lo quincenal, mensual o trimestral que toca.
2. Acciones en solo lectura con la clave compartida, preguntando el perfil (Gerente, Analista o Ambos) para filtrar actividades y acciones.
3. Reglas del día 4, la Revisión Ejecutiva y el trimestral: aceptadas.
4. Botón de día inhábil: no.
