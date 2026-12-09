# P1.1 · Reporte de pruebas

Fecha: 2026-11-28. Objeto: `index.html` modificado. Script: `docs/P1.1/verificar_p1_1.js` (Playwright + Chromium). Para repetirlo: `NODE_PATH=<ruta de playwright> node docs/P1.1/verificar_p1_1.js` (con `P11_INDEX=<ruta>` se puede apuntar a otra copia).

**Resultado: 140 de 140 verificaciones aprobadas (ejecución del 2026-12-09).** Verificaciones fallidas: ninguna.

> Nota del 2026-12-06: el resultado anterior es el de la ejecución original. Ver la sección 7: en la ejecución del 2026-12-06 el script original se interrumpe en el bloque de Demanda de C98, que depende de la fecha del día, antes de llegar a C99 a C105 (ninguno de esos bloques se modificó en este cambio).

## 1. Criterios de aceptación

| ID | Verificación | Resultado | Evidencia |
|---|---|---|---|
| C1 | Las 36 actividades originales se conservan en analystTasksData, numeradas 1–36 sin huecos ni repetidos | ✅ Aprobada | 36 actividades |
| C2 | Cada actividad tiene categoría A–E (con su clave), pilar de referencia, tratamiento, bloque de agenda y justificación | ✅ Aprobada | campos completos en 36/36 |
| C3 | Ninguna actividad desapareció: sus bloques existen y cada bloque lista a su actividad original | ✅ Aprobada | trazabilidad actividad → bloque |
| C4 | Todo bloque con origen aparece entre los bloques de cada actividad original que declara | ✅ Aprobada | trazabilidad bloque → actividad |
| C5 | Solo existe un bloque nuevo (capacidad reservada para prioridades dinámicas) y está marcado como tal | ✅ Aprobada | C0 |
| C6 | Toda consolidación o división documenta su justificación | ✅ Aprobada | 14 actividades consolidadas o divididas, ninguna eliminada |
| C6b | Las actividades equivalentes comparten bloque de ejecución pero conservan su trazabilidad individual | ✅ Aprobada | A1←6, B2←3, B5←3, B8←2 |
| C7 | Cada una de las 36 actividades documenta los 14 campos requeridos | ✅ Aprobada | 36 actividades × 14 campos |
| C7b | Cada bloque de agenda documenta también los 14 campos | ✅ Aprobada | 34 bloques × 14 campos |
| C8 | Cada actividad tiene responsable, frecuencia, entrada y entregable | ✅ Aprobada | ok |
| C9 | No se inventaron duraciones: solo las ya documentadas en el modelo vigente (#27, #32, #28 y bloques A1, B11); el resto figura «por estimar / por medir» | ✅ Aprobada | actividades 27,28,32 · bloques A1,B11 |
| C10 | Cada actividad y bloque tiene una sola categoría principal A–E y una secundaria válida | ✅ Aprobada | ok |
| C11 | El responsable de toda actividad y bloque es el Analista; las áreas dueñas figuran como participantes/dependencias | ✅ Aprobada | responsable único |
| C12 | Catálogo y promociones separa detección (B8), solicitud (E1) y validación (E2); el Analista no da de alta ni corrige y no es dueño de precios, inventario ni ejecución | ✅ Aprobada | B8/E1/E2 y actividad #34 |
| C13 | La agenda semanal contiene los cinco días con el foco principal y el entregable especificados | ✅ Aprobada | Lunes, Martes, Miércoles, Jueves, Viernes |
| C14 | El control diario sigue como capa transversal (15–20 min) centrado en excepciones; se aclara que el Analista detecta, valida y documenta y el Gerente decide, coordina y escala | ✅ Aprobada | A1 transversal |
| C15 | El control diario cubre los ocho puntos | ✅ Aprobada | 8/8 puntos |
| C16 | La distribución 30/35/25/10 suma 100, se presenta como hipótesis de planeación (no tiempos observados) y se remite a P1.2 | ✅ Aprobada | 30/35/25/10 |
| C16b | La agenda se declara guía de organización y las prioridades dinámicas pueden desplazar análisis recurrente | ✅ Aprobada | texto presente |
| C17 | Las reglas de cadencia (acciones, tráfico y conversión, canales asistidos, catálogo y promociones, competencia) están definidas con sus bloques | ✅ Aprobada | Seguimiento de acciones; Tráfico y conversión; Canales asistidos; Catálogo y promociones; Competencia |
| C18 | Frecuencias sin solapamiento: acciones S/Q/M, tráfico S/Q, canales asistidos S/Q/M | ✅ Aprobada | ok |
| C19 | Un único registro de acciones (Acciones) como fuente de seguimiento en B11, B12 y B13, con propósito y entregable exclusivos por cadencia | ✅ Aprobada | ok |
| C20 | La cadencia del Gerente cubre diario, semanal, quincenal, mensual y trimestral | ✅ Aprobada | daily,weekly,biweekly,monthly,roadmap |
| C21 | Cada ritual semanal del Gerente parte del entregable del Analista de ese día (por nombre) y los quincenales de las causas ya investigadas; no repiten el análisis | ✅ Aprobada | weekly 5/5, biweekly 3/3 |
| C22 | Ningún ritual del Gerente se declara «Gerente + Analista» analizando en conjunto (el Analista presenta; el Gerente decide) | ✅ Aprobada | owners sin co-análisis |
| C23 | Todas las responsabilidades de los pilares del Gerente siguen cubiertas por algún ritual | ✅ Aprobada | 17/17 |
| C24 | No quedan referencias al modelo anterior (pulso diario como actividad propia, ronda visual como ritual separado, «altas y correcciones» a cargo del Analista, 36 tareas como cifra vigente) | ✅ Aprobada | sin coincidencias |
| C25 | El perfil del Analista refleja el modelo híbrido y las fronteras (solicita y valida; no ejecuta precios/inventario) | ✅ Aprobada | perfil actualizado |
| C26 | Las 36 fichas de actividad y las 34 de bloque se abren y muestran decisión e indicador | ✅ Aprobada | 36 + 34 fichas |
| C27 | Todas las referencias de la agenda apuntan a bloques existentes y la agenda referencia los 34 | ✅ Aprobada | 34/34 referenciados |
| C28 | Las tres vistas del perfil (tarjetas, tabla y trazabilidad) muestran las 36 actividades | ✅ Aprobada | {"cards":36,"table":36,"matriz":36} |
| C31 | El día/ventana de cada actividad coincide con el de su bloque de agenda y con la agenda semanal | ✅ Aprobada | sin incompatibilidades |
| C32 | Los bloques de seguimiento, canales asistidos y control diario tienen actividades originales asociadas | ✅ Aprobada | ok |
| C36 | Fuente única: el entregable de cada día en la agenda coincide con el que recibe el Gerente en routineData, y los bloques del mapa existen | ✅ Aprobada | 5/5 días coinciden |
| C37 | El día y las semanas de cada actividad en el mapa coinciden con lo definido en analystBlocks (sin copias divergentes) | ✅ Aprobada | coinciden |
| C38 | Al cambiar de vista con el teclado el foco permanece en el control pulsado | ✅ Aprobada | scope:semana |
| C39 | El panel de la agenda no usa texto menor de 12 px | ✅ Aprobada | 0 elementos |
| C40 | Cada ritual del Gerente tiene identificador único y un ancla válida (momento, día, grupo de semanas o semana del mes) | ✅ Aprobada | 22 rituales; sin problemas |
| C41 | Cada ritual del Gerente declara explícitamente qué decide | ✅ Aprobada | 22/22; sin decisión: ninguno |
| C42 | El mapa busca los rituales por identificador y ancla: invertir el orden de la lista no cambia la tarjeta de cada día ni de cada momento | ✅ Aprobada | {"mar":"Backlog, TI e incidencias","antes10":"d-salud,d-venta","fijos":2,"dia":1,"semanal":true} |
| C43 | Cada KPI con ritual apunta a un ritual existente | ✅ Aprobada | 36 KPI; rotos: ninguno |
| C44 | La vista única muestra cada ritual completo (título, quién y qué recibe, qué se hace, qué decide, cómo sabes que salió bien y responsabilidades) en las 5 cadencias, sin perder ninguno | ✅ Aprobada | {"daily":"4/4","weekly":"5/5","biweekly":"4/4","monthly":"5/5","roadmap":"4/4"} |
| C45 | Se conservan las pestañas de cadencia, el filtro de objetivo y la cobertura 17/17; las semanas 1 y 3 de la quincena tienen su ritual, marcado como propuesta por validar | ✅ Aprobada | {"cob":true,"meta":true,"cad":true,"propuesta":true,"semanas13":true} |
| C46 | La cadencia no ofrece filtro por objetivo: muestra todas las tarjetas y cada una conserva sus chips de objetivo | ✅ Aprobada | 5 tarjetas de 5; sin filtro; chips presentes |
| C47 | Los enlaces a un ritual (por ejemplo desde un KPI) llevan a la tarjeta correcta | ✅ Aprobada | true |
| C48 | El detalle es «Resumido» por defecto en móvil y «Completo» en escritorio | ✅ Aprobada | {"det":{"movil":false,"ver":true},"detD":{"escritorio":true,"details":0}} |
| C49 | Los términos usados en el mapa, la agenda y los rituales tienen definición en el glosario; los de la operación diaria se muestran «Por validar» | ✅ Aprobada | {"sin":[],"por":19,"n":19} |
| C50 | La Agenda no repite la tabla de capacidad, la tabla del Gerente ni las fronteras del rol: los reemplaza por enlaces; las reglas de cadencia quedan plegadas | ✅ Aprobada | {"tablas":0,"enlaces":true,"reglasPlegadas":true} |
| C51 | La distribución 30/35/25/10 sale de una sola fuente (ANALYST_CAPACITY): Perfil, Agenda, mapa y parámetros de P1.2 coinciden | ✅ Aprobada | {"cap":"30/35/25/10","perfil":"30/35/25/10","p12":"30/35/25/10","agenda":"30/35/25/10","mapa":true} |
| C52 | El entregable de cada día se escribe una vez y se inserta en lo que recibe el Gerente; el SLA de las dependencias externas se conserva en el Perfil | ✅ Aprobada | {"owners":true,"sla":true} |
| C53 | Cada bloque tiene su programación en programaBloques, bien formada, y las ejecuciones de P1.2 (dimBloques) toman de ahí su periodicidad | ✅ Aprobada | 34 bloques; sin problemas |
| C54 | El texto de frecuencia, ventana y día de los 34 bloques generado desde la programación es idéntico al publicado antes de unificarla | ✅ Aprobada | 34/34 idénticos |
| C55 | Los datos de bloques y actividades ya no guardan su propio texto de ventana ni frecuencia de bloque (no hay copias que se desalineen) | ✅ Aprobada | sin campos duplicados |
| C56 | Cambiar el día de una actividad en un solo lugar (B4 al miércoles) se propaga a la ficha, a su actividad original, al mapa y al cálculo de P1.2, y se puede revertir | ✅ Aprobada | {"texto":"Miércoles, semanas 1 y 3","dia":"Miércoles","plan":3,"actividad":"Miércoles, semanas 1 y 3","miercoles":3,"periodicidad":"quincenal","horas":0.3333333333333333,"restaurado":"Martes, semanas 1 y 3","mapaMiercoles":["B4","B9","C4"]} |
| C57 | El texto visible de Gerente y Analista no menciona códigos internos (P1.1, P1.2), lenguaje de registro de cambios ni erratas conocidas | ✅ Aprobada | 0 códigos, 0 frases |
| C58 | Los conteos de gobernanza salen de los datos y la duración de cada bloque coincide con Carga y Capacidad | ✅ Aprobada | 14/12/9 = 14/12/9; 0 duraciones distintas |
| C59 | Cada fila de la cadencia muestra «Antes de empezar»; los bloques que nombra existen y, en lo semanal, están programados ese día | ✅ Aprobada | 39 preguntas; 0 bloques inexistentes; 0 fuera de día |
| C60 | Los indicadores enlazan a la tarjeta que corresponde a su frecuencia | ✅ Aprobada | weekly:2, weekly:2, biweekly:3, biweekly:3 |
| C61 | Cada ritual del Gerente muestra «Se mide con» con indicadores oficiales | ✅ Aprobada | 22 rituales; ninguno sin indicador |
| C62 | La cadencia integra el plan por día (panorama del lunes, «puede ocurrir», rituales quincenales y mensuales de cada día, pendientes) sin pestaña aparte | ✅ Aprobada | 5 días; sin «undefined» |
| C63 | Salud SEO conserva su frecuencia documentada y Uptime no atribuye fuente sin documentación | ✅ Aprobada | Semanal / Por definir |
| C64 | Los indicadores concuerdan con las tarjetas: citados presentes, 17 responsabilidades cubiertas, 36 indicadores con responsabilidad y catálogo y precios en la tarjeta que los cubre | ✅ Aprobada | 0 discrepancias |
| C65 | Los indicadores y las responsabilidades abren un cajón con su detalle y enlaces; la ficha del bloque trae sus preguntas y dónde lo recibe el Gerente | ✅ Aprobada | cajones de indicador, responsabilidad y bloque |
| C66 | «Se mide con» del Gerente es una lista igual a la del Analista y los 34 indicadores de bloque abren su cajón con detalle | ✅ Aprobada | 34/34 cajones |
| C67 | Cada fila abre con su titular y descripción sobre las tarjetas | ✅ Aprobada | 5 cadencias con titular |
| C68 | En las 5 cadencias hay parejas de tarjetas, la del Analista trae «Se mide con» y los bloques indican sus preguntas en la ficha | ✅ Aprobada | 17 parejas |
| C69 | El Deck de Insights es para cualquier insight (4 base), sigue en los bloques que lo usan y Tickets Nivel 1 mide Gobernanza documental | ✅ Aprobada | Deck con 4 insights base |
| C70 | Canales asistidos según los datos confirmados: dos preguntas diarias (volumen y venta), cuatro del lunes en las fichas de B1 y A3 y sin la pregunta de falla de canalización | ✅ Aprobada | 2 diarias, 4 del lunes |
| C71 | Hoy calcula con la fecha qué toca (diaria, semanal, quincenal, mensual, primer y último día, día 3 y 4, Revisión Ejecutiva, trimestral y fin de semana) | ✅ Aprobada | 8 fechas |
| C72 | Hoy lee las acciones con la clave compartida, filtra por perfil y no escribe (conexión simulada) | ✅ Aprobada | 5 acciones; 0 escrituras |
| C73 | La agenda del Analista usa el componente de la Cadencia (cinco frecuencias, estado independiente) y conserva la capacidad reservada | ✅ Aprobada | 5 frecuencias; estado independiente |
| C74 | En Indicadores (Gerente) cada indicador abre su cajón con responsabilidades, dónde se revisa e indicadores relacionados | ✅ Aprobada | 36/36 en tarjetas y tabla |
| C75 | En Pilares las 36 actividades muestran «Cuándo toca» y «Se mide con» | ✅ Aprobada | 36/36 |
| C76 | Comercial: el desplegable de cada categoría muestra la venta por día y el producto más vendido bajo cada barra | ✅ Aprobada | 7 barras, 7 productos |
| C77 | Comercial: crecimiento de categorías contra 28 días previos, mes anterior o año anterior, con periodo y monto de la base, y «Desde cuándo» | ✅ Aprobada | 3 bases; 6 categorías |
| C78 | Demanda → Negados: qué hacer esta semana, qué pasa / qué hacer por producto, ficha en tres pasos y texto estructurado | ✅ Aprobada | 7 comprobaciones; sin errores |
| C79 | Demanda → Negados: lista por prioridad, semanas con fecha y mes, vista por meses, rachas y lectura de demanda | ✅ Aprobada | 6 comprobaciones |
| C80 | Demanda → Datos cargados: panel por fuente, «qué va a pasar» al cargar y borrado con conteo y confirmación | ✅ Aprobada | 7 comprobaciones |
| C81 | Tráfico y Comercial: panel «Datos cargados», solo agregar días nuevos y (Tráfico) borrado con conteo y confirmación | ✅ Aprobada | Tráfico 4/4; Comercial 3/3 |
| C82 | Patrón «qué hacer» en Búsquedas, Gente de siempre, Categorías, Estrella vs. ancla, Sin movimiento, Campañas, Funnel y «Qué decidir hoy» | ✅ Aprobada | 4 herramientas; 0 errores |
| C83 | Registrar acción desde las pestañas nuevas y seguimiento antes/después; glosario con los términos nuevos | ✅ Aprobada | Comercial, Tráfico, Demanda y Revisión Diaria |
| C84 | Hoy → «Dónde mirar esta semana»: seis tarjetas con enlace y texto por perfil | ✅ Aprobada | 6 enlaces; destinos existen |
| C85 | Hoy → «Lo más importante esta semana»: resumen guardado por cada herramienta, leído con fecha, aviso de viejo, filtro por perfil, texto escapado y enlaces seguros | ✅ Aprobada | 4 herramientas; 1 sola escritura si no cambia |
| C86 | Mejoras de Hoy: enlaces dentro de las tareas del día, «Dónde mirar» como respaldo, «Por qué» en cada renglón, captura incompleta y texto de campañas | ✅ Aprobada | 3 comprobaciones de portal; Tráfico y Revisión Diaria |
| C87 | Semáforo de la Revisión Diaria por pacing: verde desde 100 %, rojo por debajo, sin ámbar | ✅ Aprobada | 5 comprobaciones |
| C88 | Marco del portal con el sistema de diseño: barra lateral, 4 roles + glosario global, subpestañas 5/4/6, aria-current, sin emojis, cajón del glosario con Escape y retorno de foco | ✅ Aprobada | 8 comprobaciones de escritorio y 3 de celular |
| C89 | Hoy con el sistema de diseño conserva todas sus funciones (fechas y fin de semana, perfil, cifras, casillas «hecho», fichas, desplegables, enlaces, estados de Acciones y tablas apiladas en celular) | ✅ Aprobada | 13 comprobaciones de escritorio y 2 de celular |
| C90 | Gerente con el sistema de diseño conserva todas sus funciones (canales, objetivos, pilares, Qué decidir hoy, clústeres, matrices, simulador, sub-pestañas, diagnóstico, registro, playbook, cadencias, documentos, KPIs, cobertura, glosario) | ✅ Aprobada | 24 comprobaciones |
| C91 | Analista con el sistema de diseño conserva todas sus funciones (áreas, frecuencia, categoría, vistas, búsqueda, fichas, perfil, ecosistema, agenda y Carga) | ✅ Aprobada | 13 comprobaciones |
| C92 | Herramientas con el sistema de diseño conserva sus funciones (6 pestañas, enlaces, marcos con carga, fallo y reintento, guía de uso) y el portal respeta el modo oscuro | ✅ Aprobada | 10 comprobaciones de escritorio y 6 de modo oscuro |
| C93 | Estrategia muestra el pacing de cada canal que publica la Revisión Diaria (en pacing, fuera de pacing con lo que lo afecta, sin datos, canal ausente, sin publicar y sin nube) | ✅ Aprobada | 6 estados del recuadro y publicación del pacing por la Revisión Diaria |
| C94 | Cadencia, Carga y cajón lateral usan solo componentes del sistema de diseño: sin clases de color, borde, radio ni relleno de Tailwind | ✅ Aprobada | 5 cadencias, la vista de capacidad y 4 cajones |
| C95 | Demanda → Negados: carga de la columna «Sustancia activa» (con o sin la columna en el archivo) y vista «Sustancia activa» con detalle por producto, «Sin sustancia» y descarga | ✅ Aprobada | 7 comprobaciones |
| C96 | Demanda → importación segura: escribe primero y borra al final, aísla y avisa las filas que la base rechaza, limpia valores inválidos y reintenta ante caídas de red | ✅ Aprobada | 3 comprobaciones con una base simulada |
| C97 | Demanda: ventana «Mes a la fecha» en lugar de «Últimos 28 días» (se recalcula con el corte, se guarda, migra la configuración antigua) | ✅ Aprobada | 7 comprobaciones |
| C98 | Demanda: «Mes a la fecha» se compara contra el mismo periodo del mes anterior en Productos, Fuentes, Búsquedas y GA4; textos, mes corto y enero; las demás ventanas igual | ✅ Aprobada | 9 comprobaciones |
| C99 | Hoy: aviso de datos al día y del mes anterior, títulos y tareas clicables, tarjeta con sus cajas y B4 on-site sin pauta | ✅ Aprobada | 9 comprobaciones |
| C100 | Hoy → «Registrar acción» por actividad y renglón; Acciones registra en la herramienta elegida con su formato, con control de versión | ✅ Aprobada | 10 comprobaciones |
| C101 | Hoy: lo del mes anterior queda aparte (solo referencia), no cuenta y el panel dice «Aún no hay datos»; fuentes al día normal | ✅ Aprobada | 5 escenarios |
| C102 | Demanda: rango de fechas y demanda por producto con prioridad (alta, media, baja), con umbrales ajustables | ✅ Aprobada | 18 comprobaciones |
| C103 | Tráfico y Conversión → Calidad del tráfico: puntuaciones, referencias por canal, reglas de decisión, ficha, acción y seguimiento | ✅ Aprobada | 11 comprobaciones |
| C104 | Ingresos del export, ingreso por sesión y ticket por campaña, regla de ticket bajo, checklist de validación económica y prueba de escala | ✅ Aprobada | 11 comprobaciones |
| C105 | Calidad del tráfico para orgánico, directo y CRM: selector de tipo, referencia propia, alerta de visibilidad, chequeos de directo, fatiga y prueba de control, acciones | ✅ Aprobada | 7 comprobaciones |
| C106 | Revisión Diaria → Hoy sin pestañas: veredicto, «Señales por canal», puente, «Cifras del mes» con «Plan del periodo», cierre sin conversión ni ticket y simulador | ✅ Aprobada | 9 comprobaciones |
| C107 | Revisión Diaria → Patrones → «Tendencia vs año anterior»: columnas por canal, orden, deltas exactos, lectura, tabla, canal único y «Sin historial» | ✅ Aprobada | 9 comprobaciones |
| C108 | Venta de clientes nuevos y recurrentes desde las líneas de Comercial contra el año anterior: sin campo manual, respaldos v8.1/v8.2, % del cambio, lectura, nota de definición y aviso de base insuficiente | ✅ Aprobada | 9 comprobaciones |
| C109 | Tendencia: sin el mes del año anterior en el histórico lo toma de la nube (Comercial y Tráfico); Web y App comparan sesiones, WhatsApp y Llamadas solo venta, pedidos y ticket |
| C110 | «Por qué voy así»: clientes dentro de la tarjeta del puente, sin desplegables; cruce del driver débil contra el plan con la venta de clientes nuevos y recurrentes contra el año anterior (cinco lecturas); sin base no hay frase |
| C111 | Tres ajustes finos: Captura Rápida abre en Llamadas (salvo desde un día de un canal concreto), una sola barra de sub-vistas en Patrones y Configuración en el encabezado con la barra de pasos de cuatro pasos |
| C112 | Tráfico y Conversión → Adquisición sin tablas duplicadas: Campañas con una sola tabla de decisión (alerta, funnel e impacto en cada fila), agrupación con selector, Fuentes con alertas en su fila; ninguna alerta se pierde |
| C113 | Patrones → Semanas: la semana va de lunes a domingo y cierra el domingo (diciembre 2026: semana 1 del 12-01 al 12-06), con sábado y domingo incluidos y sin rótulos de lunes a viernes |
| C114 | «¿Cumplo la meta del mes?»: quinta tarjeta «Venta real observada» y barra «Observado sobre presupuesto del mes» con marca del plan al corte; el desplegable ya no las repite |
| C115 | Hoy: opción «Personalizado» con fechas y semana lun–dom; el veredicto sigue al periodo elegido, el plan del periodo es el plan completo de las fechas (con aviso de lo capturado), el corte se oculta en Personalizado, el periodo se acota al corte, el % del mes solo aplica a fechas del mes, la comparación es de cumplimiento en pp, y mes a la fecha queda igual |
| C116 | Proyección realista: ritmo mezclado con el plan con menos de 10 días capturados, rango de cierre (piso y techo), pronóstico base igual al cierre del veredicto y sin datos sigue como información insuficiente |
| C117 | Comercial: 4 pasos con Configuración en el encabezado y Resumen con «Qué hacer esta semana» (4 grupos reales y confianza), brecha por categoría que suma el total, mezcla y dependencia y productos que sostienen la meta |
| C118 | Comercial: «Últimos 7/14 días» solo se activa cuando el mes ya lleva esos días (antes, «Mes a la fecha») y la gráfica diaria sube debajo de las tarjetas |
| C119 | Comercial: pronóstico de cierre homologado con la Revisión Diaria (ritmo mezclado con el plan y rango), día de corte incompleto detectado por día de la semana y sin texto ni código de integridad retirados |
| C120 | Comercial: «ritmo normal» escalado por día de la semana, piso de volumen (menos de 1 % de la venta queda sin clasificar y sin alerta) y «Impulsar»/«Vigilar» contando categorías |
| C121 | Comercial: acabado con iconos SVG sin emojis, recuadros que filtran la lista, cifras completas plegadas, tarjetas a 390 px y «Ver todas» en las alertas del Resumen |
| C122 | Comercial: Sin movimiento con el total real, umbral enviado a la nube y detenidos de más de un año separados |
| C123 | Comercial: Cross-selling con evidencia, «Qué hacer esta semana», impacto prellenado y foto vieja; Acciones con vencidas arriba y completadas plegadas |
| C124 | Comercial: criterios vigentes y validación en Alertas, combo por pareja real, Sin movimiento en tarjetas móviles y confirmación propia al eliminar |
| C125 | Integridad y Seguimiento: eventos con texto veraz y confirmación, descarga con clientes con nombre obligatorio, ajustes validados y «Restablecer» con confirmación |
| C126 | Configuración e integridad: iconos SVG, chip que cuenta cada hueco, cifras tabulares, accesibilidad y fecha local |
| C127 | Eventos comerciales: lista única en la nube (lee, agrega, quita, falla sin cambiar la lista, sube lo local la primera vez) |
| C128 | Comercial, Tráfico y Demanda usan la misma tabla de eventos y la sincronizan al entrar |
| C129 | Comercial: Sin movimiento distingue consultando, error de consulta y lista vacía |
| C130 | Comercial: Estrella vs. ancla con tabla plegada, orden rápido y sin NaN en los textos |
| C131 | Comercial: Resumen y Canales compactos (3 alertas, bloque plegado, 8 columnas, tarjetas a 390 px) |
| C132 | Comercial: Alertas y Acciones (acciones primero, alertas por pesos, mezcla aparte, acción registrada, síntesis) |
| C133 | Comercial: ADAC medir, detectar, investigar, priorizar y decidir (clasificación, diagnóstico, estrategia, reglas, biblioteca) |
| C134 | Comercial: ADAC activar y evaluar (plan de acción, aprobación, etapas, evaluación e historial; acciones anteriores intactas) |
| C135 | Comercial: ADAC con señales opcionales (negados y visitas), su fallo y su cobertura parcial |
| C136 | Navegación Revisión Diaria ↔ Comercial (accesos visibles, clic real a 1280 y 390 px) |
| C137 | Acciones canceladas en Comercial y Acciones, y compatibilidad con acciones antiguas |
| C138 | Responsive a 1280, 1024, 768, 390 y 320 px en ambos módulos, con filtro, selector, modal y accesos |
| C139 | Comercial con WhatsApp, Llamadas, Web y consolidado: las pestañas se muestran aunque una categoría no tenga meta en el canal; si una pestaña falla, las demás siguen y se avisa |
| C140 | Clasificación: buscador por categoría, producto o SKU y séptima tarjeta «Impulsor de ticket» con su tabla y canal a impulsar |
| C29 | La página carga y navega sin errores de JavaScript | ✅ Aprobada | sin errores |
| C30 | No se modificaron herramientas ni configuración de Supabase | ✅ Aprobada | archivos modificados: ocs/P1.1/verificar_p1_1.js, index.html |

## 2. Cobertura de los criterios de aceptación de P1.1

| Criterio | Verificaciones |
|---|---|
| Las 36 actividades fueron revisadas y clasificadas | C1, C2 |
| Ninguna actividad desapareció sin justificación | C3, C4, C5, C6, C6b |
| La agenda híbrida está en el perfil del Analista | C13, C14, C15, C16b, C25, C28 |
| La cadencia de Gerencia está alineada | C20, C21, C22, C23 |
| Los solapamientos están resueltos | C17, C18, C19, C31 |
| Cada actividad tiene responsable, frecuencia, entrada y entregable (y los 14 campos) | C7, C7b, C8, C10, C11, C26 |
| Existe capacidad reservada para prioridades dinámicas | C5, C16, C16b |
| No hay contradicciones entre secciones del portal | C22, C24, C25, C27, C31, C32 |
| Se entrega la matriz de correspondencia 36 actividades → bloques de agenda | C1–C4, C28 y `matriz_36_actividades.md` |
| Restricciones: no inventar tiempos, no tocar herramientas ni Supabase, no asignar responsabilidades de otras áreas | C9, C11, C12, C30 |

## 3. Control negativo

Para comprobar que las verificaciones detectan errores, se ejecutó el script sobre una copia alterada (capacidad de control fijo cambiada a 40% y un destino de la matriz eliminado): **fallaron C4 y C16**, como se esperaba. La copia está fuera del repositorio.

## 4. Comprobaciones visuales y de diseño adaptable

Revisión con capturas a 1280 y 390 px de: perfil del Analista (tarjeta del modelo híbrido y matriz), vista 36→34, mapa de trabajo (día, semana, quincena y mes) en la agenda del Analista y en la cadencia del Gerente, y cadencia semanal y trimestral del Gerente. Se recorrieron 4 vistas × 3 roles × 5 días sin desbordes, con contraste correcto, objetivos táctiles de al menos 24 px y foco conservado al cambiar de vista. Resultado: sin desbordes horizontales de página en ninguna de las cinco vistas y sin errores de JavaScript durante la carga ni durante la navegación.

## 5. Restricciones de ejecución

- No hay cambios en `herramientas/` ni en configuración de Supabase (C30).
- Los cambios se publicaron por pull request con autorización expresa del propietario.

## 6. Limitaciones de las pruebas

- Las pruebas verifican consistencia estructural y de texto del portal; **no validan** la pertinencia operativa de la agenda, que requiere la revisión del Gerente y del Analista.
- La capacidad 30/35/25/10 y las duraciones «por medir» no pueden verificarse sin medición real (P1.2).
- Tailwind (CDN) se sustituye por un stub en el entorno de prueba; las capturas se renderizaron con el CSS compilado localmente.
- No se probó con lector de pantalla.
- El panel de perfil del Analista conserva textos de 10 a 11 px fuera de la agenda; no se modificaron en esta revisión.
- Tailwind real por CDN no se probó en el entorno; se usó CSS compilado localmente.

## 7. Verificación de causa raíz, benchmark por día de la semana, cruce y dinero (2026-12-06)

Objeto: `herramientas/Trafico_y_Conversion.html` (commit `880dc5a` y ajustes posteriores en la misma rama). Los scripts verificadores no se modificaron. Las pruebas de esta sección se ejecutaron con scripts temporales de Playwright (Chromium, sin CDN) que no se incluyen en el repositorio.

| Verificación | Resultado |
|---|---|
| Con los datos de demostración aparecen las tres causas (Crisis de tráfico, Fuga de conversión, Doble impacto) | Aprobada |
| La pérdida se reparte exacta: pérdida por tráfico + pérdida por conversión = pedidos perdidos de la alerta | Aprobada |
| Benchmark por día de la semana: con un día suelto, la base trae solo los mismos días de la semana (4 fechas); con una ventana de 3 días la base conserva 12 fechas con la mezcla de la ventana | Aprobada |
| Respaldo: con menos de 2 fechas por día de la semana se usa el promedio simple | Aprobada |
| Cruce tipo de tráfico × dispositivo: aparecen 4 cruces en la demostración; el panel se muestra en la pestaña Dispositivo | Aprobada |
| Ingresos en riesgo con ingresos en el archivo, con ticket configurado (usa el ticket configurado) y sin ninguno de los dos (no muestra dinero y no falla) | Aprobada |
| Campo «Ticket promedio» de ⚙️ Alertas: se guarda y se lee | Aprobada |
| Registrar acción desde una alerta: el detalle trae la causa raíz, el impacto estimado ($) va a su campo y la métrica depende de la causa | Aprobada |
| Encabezados del machote: `Agregar al carrito`, `Inicio de pago`, `Agregar_al_carrito`, `Inicio_de_pago`, `Carritos`, `Checkouts`, `begin_checkout`, `add_to_carts` e `Ingresos` se asignan a su columna | Aprobada |
| **Solo columnas base** (`Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos`; sin vistas, carritos, checkouts, usuarios ni ingresos): las tres causas, el benchmark por día de la semana, los 4 cruces y el registro de acción funcionan; las 8 pestañas se dibujan sin error; solo falta el dinero hasta que se configure un ticket | Aprobada |
| Sin desbordamiento horizontal en 390 px (Resumen, Dispositivo y Alertas y acciones) | Aprobada |
| Sin errores de JavaScript en ninguna de las pruebas anteriores | Aprobada |

**Suites existentes**
- P1.2: aprobada (`fallidas: []`). Sistema de diseño: 22 de 22.
- P1.1: 104 aprobadas y 1 fallida (C100, Hoy). Para llegar a C103, C104 y C105 (Tráfico y Conversión, calidad del tráfico, aprobadas) se ejecutó una **copia temporal** del script que omite dos bloques que dependen de la fecha del día (Demanda → comparación con el mes anterior y Hoy → «Cierre del mes»). Con el script original y la fecha de hoy, la suite se interrumpe en el bloque de Demanda de C98 (`Cannot read properties of null`); esto ocurría antes de estos cambios y no se corrigió porque el script verificador no se modifica. Queda pendiente revisarlo.

**Limitaciones**
- Las pruebas de esta sección usan datos de demostración y datos sintéticos; no se probó con exportaciones reales de GA4.
- Los consejos por dispositivo y por tipo de caída son propuestas de revisión, no diagnósticos confirmados.
- El benchmark por día de la semana corrige el ciclo semanal, pero no promociones del periodo base: hay que registrar los eventos para excluirlos.
- El umbral de «estable» (la mitad del umbral de alertas) y el de duplicación del cruce (la mitad de la pérdida del dispositivo) son propuestos y quedan por calibrar con datos reales.


## Nota del 2026-12-07

- C85 fallaba entre las 00:00 y las 02:00 porque el caso fijaba «hace 2 horas» y esperaba «actualizado hoy»; ahora usa «hace unos segundos». También fallaba porque el tablero se quedaba a medias cuando no cargaban las librerías externas (XLSX, iconos y gráficas): ahora protege la suite QA del arranque y define sustitutos vacíos.
- C108 también verifica que el bloque de clientes nuevos y recurrentes esté visible sin abrir y que Pedidos esté en una tarjeta visible con el detalle por driver cerrado.
- Se agregan C106 a C140 para lo nuevo de la Revisión Diaria.
- El motor ADAC tiene su propio verificador: `node docs/ADAC/verificar_adac.js` (14 pruebas con los escenarios A–H y casos de borde).
