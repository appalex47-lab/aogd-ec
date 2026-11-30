# P1.2 · Reporte de pruebas

Fecha: 2026-11-28. Script: `docs/P1.2/verificar_p1_2.js` (Playwright + Chromium). Para repetirlo: `NODE_PATH=<ruta de playwright> node docs/P1.2/verificar_p1_2.js` (con `P12_INDEX=<ruta>` se prueba otra copia).

**Resultado: 53 de 54 casos aprobados.** Fallidos: P18. No ejecutados: ninguno.

Cada caso declara el resultado esperado y el obtenido en la ejecución. Se usan datos de prueba (por ejemplo, minutos de prueba en B2) solo dentro de las pruebas; no forman parte del producto.

| ID | Prueba | Caso | Esperado | Obtenido | Resultado |
|---|---|---|---|---|---|
| P1 | Integridad de las 36 actividades | El modelo contiene las 36 actividades originales, sin repetidos y en orden | 36 actividades, AN-01 a AN-36, matriz de dimensionamiento de 36 filas | {"n":36,"unicos":36,"esperados":true,"dim":36,"ordenOk":true} | ✅ Aprobada |
| P2 | Integridad de identificadores | Todo bloque tiene definición de dimensionamiento y toda actividad apunta a bloques existentes | 34 bloques únicos; sin huérfanos en ningún sentido | {"bloques":34,"unicos":34,"dimSinBloque":[],"bloqueSinDim":[],"actSinBloque":[]} | ✅ Aprobada |
| P3 | Integridad de frecuencias | La frecuencia modelada de cada bloque contiene todas las periodicidades declaradas en analystBlocks | Sin discrepancias | Sin discrepancias | ✅ Aprobada |
| P4a | Conversión de periodicidades a carga semanal | Equivalentes semanales: diaria 5, semanal 1, quincenal 0.5, mensual 12/52, trimestral 4/52, eventual sin equivalente | 5; 1; 0.5; 0.2308; 0.0769; null | {"d":5,"s":1,"q":0.5,"m":0.23076923076923078,"t":0.07692307692307693,"e":null} | ✅ Aprobada |
| P4b | Conversión de periodicidades a carga semanal | Con 60 min por ejecución: semanal 1 h/sem, quincenal 0.5 h/sem, mensual 0.2308 h/sem; diaria de 12 min = 1 h/sem | A2 1; B4 0.5; D1 0.2308; A1 1 | {"A2":1,"B4":0.5,"D1":0.23076923076923078,"A1":1} | ✅ Aprobada |
| P5a | Ausencia de doble contabilización | La suma de las horas por actividad es igual a la suma de las horas por bloque y a la demanda del resumen | Σ actividades = Σ bloques = demanda | {"sb":13.650641025641022,"sa":13.650641025641026,"a1h":1.4583333333333333,"a1act":6,"demanda":13.650641025641026} | ✅ Aprobada |
| P5b | Ausencia de doble contabilización | A1 reúne 6 actividades originales y su tiempo (17.5 min × 5 días) se cuenta una sola vez | A1 = 1.4583 h/sem con 6 actividades | 1.4583 h con 6 | ✅ Aprobada |
| P5c | Ausencia de doble contabilización | La igualdad se mantiene al cambiar las estimaciones | Σ actividades = Σ bloques | {"sb":14.942307692307688,"sa":14.94230769230769} | ✅ Aprobada |
| P6 | Separación de horas efectivas y tiempos de espera | Registrar 11 h de espera y 5 h de terceros no cambia las horas comprometidas del Analista; se muestran por separado | demanda 13.651; espera 11; terceros 5 | {"demanda":13.650641025641026,"espera":11,"terceros":5,"ext":18} | ✅ Aprobada |
| P7 | Cálculo de capacidad disponible | Jornada 40 h: conservador 26/23.4; base 30/27; alta 34/30.6 (efectiva/asignable). Con jornada 36 h, base 27/24.3 | [26,23.4] [30,27] [34,30.6] [27,24.3] | {"c":[26,23.4],"b":[30,27],"a":[34,30.6],"j36":[27,24.3]} | ✅ Aprobada |
| P7b | Cálculo de capacidad disponible | Contractual − no disponible = efectiva; efectiva − reserva = asignable | 40 − 10 = 30; 30 − 3 = 27 | {"noDisp":10,"conting":3,"ef":30,"asig":27} | ✅ Aprobada |
| P8 | Cálculo de utilización | Utilización = comprometidas ÷ asignable y diferencia = asignable − comprometidas | util = dem/asig; dif = asig − dem | {"util":0.505579297245964,"dem":13.650641025641026,"asig":27,"dif":13.349358974358974} | ✅ Aprobada |
| P9a | Detección de sobrecarga | Con B2 = 3000 min por ejecución el sistema detecta sobrecarga global y exceso en análisis recurrente | Sobrecarga; categoría B en sobrecarga con exceso > 0 | {"e":"Sobrecarga","u":2.3111348528015205,"b":"Sobrecarga","ex":47.60256410256412} | ✅ Aprobada |
| P9b | Detección de sobrecarga | Con tiempos mínimos el sistema detecta capacidad no utilizada | Capacidad no utilizada | {"e":"Capacidad no utilizada","u":0.01467236467236467} | ✅ Aprobada |
| P9c | Detección de sobrecarga | Umbrales: 85% suficiente, 86% ajustada, 100% ajustada, 101% sobrecarga, 50% suficiente, 49% no utilizada | Suficiente, Ajustada, Ajustada, Sobrecarga, Suficiente, No utilizada | Capacidad suficiente, Capacidad ajustada, Capacidad ajustada, Sobrecarga, Capacidad suficiente, Capacidad no utilizada | ✅ Aprobada |
| P9d | Detección de sobrecarga | El análisis identifica el bloque con mayor consumo (cuello de botella potencial) | Un bloque identificado (A1 con 1.46 h) | {"top":"A1","esUnico":1} | ✅ Aprobada |
| P10a | Escenarios conservador, base y alta disponibilidad | La capacidad efectiva crece y la utilización baja de conservador a alta disponibilidad con la misma demanda | efectiva 26 < 30 < 34; utilización decreciente | [["conservador",26,58.3,"Capacidad suficiente"],["base",30,50.6,"Capacidad suficiente"],["alta",34,44.6,"Capacidad no utilizada"]] | ✅ Aprobada |
| P10b | Escenarios conservador, base y alta disponibilidad | Al elegir el escenario conservador la interfaz muestra 26.0 h de capacidad efectiva | Texto «26.0 h» tras elegirlo, «30.0 h» antes | antes 30.0 h: true; después 26.0 h: true | ✅ Aprobada |
| P10c | Escenarios conservador, base y alta disponibilidad | Cada escenario documenta sus supuestos en la interfaz y en el método | Descripción presente en los 3 | true | ✅ Aprobada |
| P11a | Registro de tiempos reales | Registrar B2, 120 min, 1 vez, miércoles 2026-12-02 guarda una línea con la semana del lunes 2026-11-30 | 1 registro; semana 2026-11-30 | [{"semana":"2026-11-30","bloque":"B2","minutos":120,"veces":1,"causa":"Espera de otra área","nota":""}] | ✅ Aprobada |
| P11b | Registro de tiempos reales | Un registro con 0 minutos se rechaza con un mensaje | 1 registro; mensaje de validación | {"n":1,"msg":"Completa la fecha, el bloque, los minutos totales y las veces ejecutadas (mayores que cero)."} | ✅ Aprobada |
| P11c | Registro de tiempos reales | El registro no incluye identificación de persona ni hora del día (solo semana, bloque, minutos, veces, causa y nota) | Solo esos 6 campos | true | ✅ Aprobada |
| P12a | Comparación estimado vs. real | B2 estimado 1.25 h/sem y real 2 h/sem dan una desviación de +60%, 1 semana (pocas semanas) y la causa registrada | est 1.25; real 2; +0.6; 1 semana; causa | {"est":1.25,"real":2,"dev":0.6,"semanas":1,"causa":"Espera de otra área","poca":true} | ✅ Aprobada |
| P12b | Comparación estimado vs. real | Con «usar tiempos medidos» B2 usa 120 min por ejecución y su base cambia a Medición real | 2 h/sem; Medición real | 2 h; Medición real | ✅ Aprobada |
| P12c | Comparación estimado vs. real | El comparativo sigue usando la estimación (no la medición) como referencia aunque se active el uso de tiempos medidos | 1.25 h | 1.25 | ✅ Aprobada |
| P12d | Comparación estimado vs. real | Exportar a JSON e importar restituye el registro (para que el Gerente consulte el comparativo) | 1 registro tras importar | 1 | ✅ Aprobada |
| P13a | Navegación y filtros | Las 6 vistas del Analista se muestran con contenido | 6 vistas con texto | {"resumen":2808,"matriz":9760,"agenda":3283,"analisis":5077,"medicion":2820,"metodo":3030} | ✅ Aprobada |
| P13b | Navegación y filtros | El filtro por categoría D muestra 3 actividades y «Todas» muestra 36 filas | 3 y 36 filas | 3 y 36 | ✅ Aprobada |
| P13c | Navegación y filtros | La opción «Mostrar todas las columnas» agrega las columnas de detalle | Más de 7 columnas | 19 | ✅ Aprobada |
| P13d | Navegación y filtros | La agenda dimensionada muestra los 5 días con sus horas | 5 días | 5 | ✅ Aprobada |
| P13e | Navegación y filtros | Al cambiar de vista con el teclado el foco permanece en el control pulsado | vista:matriz | vista:matriz | ✅ Aprobada |
| P13f | Navegación y filtros | Los supuestos editados persisten al recargar la página | 38 | 38 | ✅ Aprobada |
| P14a | Vista Gerente | La pestaña «Capacidad del Analista» muestra el resumen, el estado y las decisiones del Gerente y oculta la cadencia | visible, decisiones, estado | {"visible":true,"dec":true,"estado":true,"cadencia":true} | ✅ Aprobada |
| P14b | Vista Gerente | El Gerente no ve el formulario de registro, pero sí puede importar el comparativo | sin formulario; con importación | {"form":false,"importar":true} | ✅ Aprobada |
| P14c | Vista Gerente | El plan de optimización muestra problema, evidencia, acción, impacto, esfuerzo, responsable, dependencia y prioridad | Campos presentes | {"plan":true,"campos":true} | ✅ Aprobada |
| P15 | Vista Analista | La matriz muestra las 36 actividades, se abre la ficha desde una fila y la pestaña de medición trae el formulario | 36 filas; formulario presente | {"filas":36,"formVisible":true} | ✅ Aprobada |
| P16 | Sin tiempos inventados | Solo A1 y B11 figuran como documentados; las actividades eventuales no tienen frecuencia ni minutos; toda otra cifra se etiqueta como estimación inicial | Sin etiquetas indebidas; eventuales A3, A4 y C1 | {"mal":[],"ev":["A3","A4","C1"]} | ✅ Aprobada |
| P17 | Navegación y filtros | Todo lo anterior se ejecutó sin errores de JavaScript | 0 errores | 0 | ✅ Aprobada |
| P18 | Restricciones | No se modificaron las herramientas operativas ni configuración de Supabase | Sin cambios en herramientas/ ni Supabase | herramientas/Comercial.html, herramientas/tailwind.css | ❌ Fallida |
| P19a | Diseño responsive | A 390 px ninguna vista de P1.2 (Analista, Gerente, matriz completa) genera desplazamiento horizontal de la página | Todos false | {"a_resumen":false,"a_matriz":false,"a_agenda":false,"a_analisis":false,"a_medicion":false,"a_metodo":false,"a_matrizCompleta":false,"g_resumen":false,"g_analis | ✅ Aprobada |
| P19b | Diseño responsive | Ningún texto de P1.2 es menor de 12 px | 0 elementos | 0 elementos | ✅ Aprobada |
| P19c | Diseño responsive | Los controles de P1.2 miden al menos 24 px de alto | 0 controles menores | 0 controles | ✅ Aprobada |
| P20a | Diseño visual del Analista | En las 4 pestañas y todas sus vistas, a 1280 y 390 px, no hay desbordes, texto menor de 12 px ni controles menores de 24 px | Sin hallazgos | {"a":{"over":[],"small":0,"tap":[]},"b":{"over":[],"small":0,"tap":[]}} | ✅ Aprobada |
| P20b | Diseño visual del Analista | Todo el texto de la sección del Analista cumple el contraste AA (4.5, o 3 en texto grande) a 1280 y 390 px | Sin textos por debajo | {"a":[],"b":[]} | ✅ Aprobada |
| P21a | Diseño visual del Gerente | En las 5 pestañas del Gerente y todas sus subvistas, a 1280 y 390 px, no hay desbordes, texto menor de 12 px ni controles menores de 24 px | Sin hallazgos | {"a":{"over":[],"small":0,"tap":[]},"b":{"over":[],"small":0,"tap":[]}} | ✅ Aprobada |
| P21b | Diseño visual del Gerente | Todo el texto de la sección del Gerente cumple el contraste AA (4.5, o 3 en texto grande) a 1280 y 390 px | Sin textos por debajo | {"a":[],"b":[]} | ✅ Aprobada |
| P23 | Diseño visual de la cadencia | En las 5 cadencias, a 1280 px, la tarjeta del Analista y la del Gerente de cada pareja miden lo mismo | Sin parejas desiguales | {"pares":17,"distintos":[]} | ✅ Aprobada |
| P24 | Diseño visual de Hoy | En la vista Hoy, con cinco fechas y tres perfiles, a 1280 y 390 px, no hay desbordes, texto menor de 12 px ni controles menores de 24 px | Sin hallazgos | {"a":{"over":[],"small":[],"tap":[]},"b":{"over":[],"small":[],"tap":[]}} | ✅ Aprobada |
| P21c | Diseño visual del Gerente | Cada documento del repositorio normativo lleva su acento por tipo (PRO, POL, CHECK, FOR) | 9 de 9 | 9 de 9 | ✅ Aprobada |
| P22a | Marco de Herramientas | En las 6 pestañas de Herramientas, a 1280 y 390 px, el marco del portal no tiene desbordes, texto menor de 12 px ni controles menores de 24 px, y cumple el contraste AA | Sin hallazgos | {"a":{"over":[],"small":0,"contraste":[],"tap":[]},"b":{"over":[],"small":0,"contraste":[],"tap":[]}} | ✅ Aprobada |
| P22b | Marco de Herramientas | En escritorio (1280×900) el marco ocupa el alto disponible: la página no tiene un segundo scroll en ninguno de los 5 tableros | Alto de la página ≤ alto de la ventana | {"tablero":[900,900],"trafico":[900,900],"comercial":[900,900],"demanda":[900,900],"acciones":[900,900]} | ✅ Aprobada |
| P22c | Marco de Herramientas | Las 5 herramientas del Ecosistema ofrecen «Ver en el portal» además del enlace a otra pestaña, y el botón abre la herramienta correcta dentro del portal | 5 botones; abre tool-panel-tablero | {"lista":["tablero","trafico","acciones","comercial","demanda"],"enlaces":5,"vista":true,"panel":["tool-panel-tablero"]} | ✅ Aprobada |
| P22d | Marco de Herramientas | El marco muestra «Cargando el tablero…», un aviso con «Reintentar» y enlace a otra pestaña si no carga, y se oculta al terminar | Los 3 estados correctos | {"cargando":true,"fallo":true,"listo":true} | ✅ Aprobada |
| P22e | Marco de Herramientas | Al abrir una herramienta el marco inicia la carga y retira el aviso cuando el tablero termina de cargar | Aviso oculto tras cargar | {"antes":true,"despues":true} | ✅ Aprobada |

## Control negativo

Se ejecutó el script sobre una copia alterada (periodicidad quincenal 12 en lugar de 26, tiempo del bloque contado una vez por actividad y horas de espera sumadas a la demanda): fallaron P4a, P4b, P5a, P5c y P6, es decir, las pruebas detectan los errores de conversión, doble contabilización y mezcla de esperas.

## Regresión

El script de P1.1 (`docs/P1.1/verificar_p1_1.js`) se ejecutó sobre la misma versión: 39 de 39 aprobadas.

## No cubierto por las pruebas

- No se probó con lector de pantalla ni con el Tailwind real por CDN (se usó CSS compilado localmente).
- Las descargas de CSV/JSON se verificaron por la lógica de exportación, no abriendo el archivo en un programa externo.
- La pertinencia operativa de las estimaciones no puede verificarse sin medición real.
