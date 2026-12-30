# Calendario Maestro Comercial de E-commerce y App FESA 2027

Alcance: solo E-commerce (sitio) y App. No incluye pauta, CRM, correo, WhatsApp promocional ni redes sociales. Sin margen, precio promedio ni disponibilidad.

## F0. Diagnóstico (antes de cambiar nada)
- Arquitectura: `Calendario.html` (vista) + `calendario-calculo.js` (estacionalidad), `calendario-contexto.js` (temas, fichas, textos del Home), `calendario-copiar.js` (lista «Para copiar y pegar», Excel), `calendario-parrilla.js` (Home). Datos: RPC de Supabase de ventas por SKU y mes (pesos y unidades).
- Se conserva: los 12 meses, la parrilla, la lista de hasta ~230 SKU, los bloques «se vende / lo pide la temporada / por agregar», las reglas 80/20 y sanitarias.
- Se modifica: las fichas «para pauta y redes» pasan a fichas de activación onsite; las fechas de 2026 usadas como si fueran de 2027.
- Se agrega: auditoría de fechas, prioridad P1/P2/P3, ficha de decisión por SKU, matriz regulatoria, indicadores.
- Se elimina: instrucciones de redes y pauta (con inversión) de las fichas.

## F1. Especificación (reglas de cálculo, versión auditada)
**Variaciones.** Absoluta = actual − previo. Porcentual = ((actual ÷ previo) − 1) × 100. Siempre el mismo mes contra el mismo mes del año anterior. Sin dato, sin base (previo 0), cero en ambos o mes sin cobertura de datos: la celda queda vacía y la «Nota de cálculo» dice la razón («No calculable con los datos disponibles»). La ausencia de dato nunca se convierte en cero ni en crecimiento.

**Mes típico del SKU.** Promedio de los 12 meses previos al mes de referencia. Si hay menos de 12 meses con datos, no hay mes típico ni repunte (antes dividía entre 12 y todo parecía repunte). Un mes anterior sin cobertura de datos es «sin dato», no cero. Con menos de 3 meses con venta en esa ventana tampoco hay mes típico: es un producto nuevo o relanzado. El mismo código de barras con y sin cero inicial (UPC de 12 dígitos y EAN de 13) se suma como un solo SKU y se anota en la nota de cálculo.

**Clasificación A/B/C/D** (orden de lectura A, B, C, D; D nunca coexiste con A, B o C):
- A demanda comprobada: ≥5 unidades en el mes, no inactivo, y tiene antecedente válido (vendió el mismo mes del año anterior al menos 5 unidades, el mismo piso que B; de 1 a 4 unidades es un rastro y no cuenta), o repunta ≥1.3× su mes típico completo, o (si el año anterior no tiene datos, como en diciembre) vende con regularidad (venta en al menos 3 de los meses previos), marcado «un solo año, sin comparación». No cuenta como A el mes que reúne más del 80 % de lo vendido en 13 meses sin haber vendido ese mes el año anterior (compra puntual o lanzamiento), ni el producto con menos de 3 meses con venta.
- Caída: si las unidades bajan 20 % o más contra el mismo mes del año anterior (base de al menos 5 unidades), conserva A pero no recibe espacio principal hasta entender la causa.
- B crecimiento: ≥5 unidades en ambos años, pesos ≥ +20 % y unidades que no bajan. Si suben los pesos pero bajan las unidades se dice «precio o mezcla» y no cuenta. Un SKU nuevo o con cambio de SKU no tiene año anterior: no puede ser B.
- C oportunidad estacional: idea del mes con justificación documentada del tema.
- D desarrollo: solo sin A, B ni C y con justificación (poca venta en el mes, o vende en otros meses). Por agregar = D con hipótesis por validar.
- Información insuficiente: sin evidencia, o SKU inactivo sin otro respaldo. No se fuerza una categoría.
Cada fila explica el porqué y lo que falta.

**Cuatro niveles que no se mezclan** (columna «Evidencia, potencial y faltantes»): crecimiento histórico observado (con su comparación y «no es una proyección»); oportunidad comercial identificada; potencial estimado («No calculable con los datos disponibles»: no se proyecta); hipótesis pendiente de validación.

**Prioridad por tema.** Base: índice estacional del Calendario (venta por día de cada mes completo, sin el crecimiento anual, entre el promedio de todos los meses; 1.00 = mes típico; meses incompletos excluidos). P1 = pico confirmado (índice ≥1.12 en ≥2 años que coinciden) en una categoría relevante: entre las que suman el 80 % de la venta de las categorías que se pueden promover en el sitio (con todas las categorías, el 80 % lo ocupan cuatro de especialidad y nunca habría P1). P2 = índice de 1.12 o más sin patrón confirmado (un solo año, confianza baja), pico en una categoría de menor peso, o temporada con fuente verificada sin datos. P3 = lo demás, incluido un índice de 1.00 a 1.11 (se da por azar en la mitad de los meses). Con un solo año de historia no hay P1. Cada prioridad trae su justificación. Límite: el índice es de categoría, no de SKU, y no mide margen. Todos los temas que comparten categoría heredan su prioridad (por ejemplo, «Día de Muertos» y «Buen Fin» salen P1 por el pico de noviembre de Cuidado Personal): la prioridad es de la categoría, no de la festividad.

**Exposición por SKU.** Principal solo con evidencia propia (A o B, ≥5 unidades), tema P1, producto de venta libre sin restricción regulatoria; la prioridad o la fecha por sí solas no bastan. Secundaria con A, B o C con venta firme. Táctica con poca base. Sin exposición: «solo oferta» y «por agregar». Cada recomendación dice canal (ambos, porque no hay datos que justifiquen separarlos), periodo, objetivo, evidencia y faltantes. Un hero sin P1 se marca «espacio principal sin pico confirmado».

**Matriz regulatoria.** La clasificación es la regla interna del equipo, no una clasificación sanitaria; no autoriza nada. Tipos: 1 potencialmente permitida, sujeta a revisión · 2 informativa · 3 de servicio · 4 requiere revisión regulatoria · 5 no elegible para comunicación promocional pública. Estatus: Pendiente de revisión, Requiere revisión regulatoria (categoría sensible o tema «validar»), No elegible para comunicación promocional pública («solo oferta»; no implica prescripción), Información insuficiente. La familia por categoría es informativa. Decide Regulatorio.

**Indicadores.** Disponibles: venta, unidades, variaciones, categoría y SKU. Requieren instrumentación: sesiones, conversión, clics, interacción. Pendientes: venta atribuida al módulo, incrementalidad y efecto causal. Un aumento junto a una activación es correlación.

## F2. Implementación
`calendario-contexto.js` (FECHAS, prioridadTema, objetivoTema, INDICADORES), `calendario-copiar.js` (variacion, clasificar, exposicion, regulatorioDe, evidenciaTxt; Excel de 36 columnas), `calendario-parrilla.js` (ficha onsite), `Calendario.html` (prioridad y fecha en cada tema; ficha onsite).

## Matriz de fechas 2027 (consulta: 30 dic 2026)
| Mes | Evento | Fecha anterior | Fecha 2027 | Certeza | Fuente / nota |
|---|---|---|---|---|---|
| Feb | Día del Amor y la Amistad | 14 feb | 14 feb 2027 | Calculable | Fecha fija |
| Mar | Día de la Mujer | 8 mar | 8 mar 2027 | Calculable | Fecha fija |
| Mar | Semana Santa | 21–28 mar (hipótesis) | 21–28 mar 2027 | Calculable | Domingo de Pascua 28 mar. Vacaciones SEP difieren entre fuentes: confirmar en DOF |
| Abr | Día Mundial de la Salud / Día del Niño | 7 y 30 abr | igual | Calculable | Fecha fija |
| May | Madres, Maestro, Hipertensión | 10, 15, 17 may | igual | Calculable | Fecha fija |
| May | Hot Sale | sin fecha | Pendiente | Pendiente de publicación oficial | 2026: 25 may–2 jun. Tiendas citan 24 may 2027; sin anuncio de la AMVO |
| Jun | Día del Padre | 3.er domingo | 20 jun 2027 | Calculable | Calendario |
| Jul | Fin de ciclo escolar 2026-2027 | — | 9 jul 2027 | Confirmada por fuente oficial | DOF, Acuerdo 07/07/26 (15 jul 2026); receso de Semana Santa 22 mar–3 abr 2027 |
| Ago | Regreso a clases | 31 ago **2026** | Pendiente (ciclo 2027-2028) | Pendiente; referencia 2026 | SEP aún no publica. **Corregido**: ya no se presenta como verificado para 2027 |
| Ago | Lactancia / Abuelos | 1–7 y 28 ago | igual | Calculable | Fecha fija |
| Sep | Patrias / Corazón | 15–16 y 29 sep | igual | Calculable | Fecha fija |
| Oct | Inicio de influenza | semana 40 | alrededor del 4 oct 2027 | Estimada | Regla SSA (sem. 40–20); sin informe 2027 |
| Oct | Cáncer de mama, Lavado de manos, Halloween | oct, 15, 31 | igual | Calculable | Fecha fija |
| Nov | Muertos, Diabetes | 1–2 y 14 nov | igual | Calculable | Fecha fija |
| Nov | Buen Fin | sin fecha | Pendiente | Pendiente de publicación oficial | 2026: 13–17 nov |
| Nov | Black Friday / Cyber Monday | fin de nov | 26 y 29 nov 2027 | Calculable | 4.º jueves = 25 nov |
| Dic | Navidad y Año Nuevo | 24 y 31 dic | igual | Calculable | Fecha fija |
| Todos | Calor, lluvias, polen, dengue, frío | fuentes 2025–2026 | — | Estimada | Dependen del clima; sin dato oficial 2027 |

## Validación con datos reales (30 dic 2026; consulta de solo lectura autorizada)
**Qué se consultó.** Solo lectura de `comercial_registros`: SKU, categoría, mes, pesos y unidades de enero 2025 a diciembre 2026 (174,160 filas, 8,179 SKU, 31 categorías). Sin datos de clientes. Nada se modificó ni se exportó fuera del proyecto. En el repositorio no hay SKU ni cifras reales: las pruebas usan series sintéticas con los mismos patrones.

**Cobertura.** Datos continuos de enero 2025 a diciembre 2026. Diciembre 2026 llega al día 28: el Calendario lo excluye (mes incompleto), así que la referencia para planear diciembre 2027 es diciembre 2025, que no tiene diciembre 2024 con quién compararse. En diciembre 2026 el catálogo pasó de 2,458 a 3,772 SKU con venta: 88 de los 197 SKU con 5 unidades o más no tienen venta previa.

**Calidad de datos.** 242 filas con venta negativa y 235 con unidades negativas (devoluciones; se netean). 2,097 filas con unidades y sin pesos (probablemente bonificaciones: las unidades las incluyen, no se pueden separar sin tocar la fuente). 653 filas en cero. 54 filas sin categoría. Cero filas duplicadas por SKU, día y canal.

**SKU duplicados por cero inicial.** 86 productos aparecen con dos SKU (172 SKU, 0.6 % de la venta, 61 con venta desde octubre 2026), todos de la misma categoría. Sin unificar, el año anterior queda partido y el producto parece nuevo (un producto de medición pasó de «sin año anterior» a −31 % en unidades).

**Muestra por SKU (16 SKU, enero, octubre y diciembre; serie mensual real).** Los nombres y las cifras por SKU no se guardan en el repositorio. Lo que se corrigió:
- Dos SKU de nutrición y material de curación caían 39 % y 75 % en unidades contra el año anterior y salían con exposición principal: ahora secundaria con la causa por validar.
- Tres SKU de bebé, dermocosméticos y nutrición vendían una o dos unidades al mes y de pronto cientos en un mes (en un caso ese mes reunía el 92 % de sus 13 meses). Salían «A, subió hasta 1,608×»: ahora D, producto nuevo, relanzado o con compra puntual.
- En diciembre (un solo año de datos), un SKU de nutrición que vende más de mil unidades al mes salía «D táctica»: ahora A «un solo año, sin comparación».
- Un producto de medición con dos SKU (con y sin cero inicial) pasa de «sin año anterior» a −31 % en unidades al sumarlos.

**Toda la población (SKU con 5 unidades o más en el mes; conteos de SQL con los mismos criterios).**

| Mes de referencia | SKU con ≥5 u. | Vendió el mismo mes del año anterior | Repunte ≥1.3× | De ellos, con <3 meses con venta | Caen ≥20 % en unidades | Cumplen B |
|---|---|---|---|---|---|---|
| Enero 2026 | 129 | 68 | 98 | 22 | 11 | 15 |
| Marzo 2026 | 153 | 89 | 125 | 11 | 8 | 22 |
| Julio 2026 | 149 | 102 | 108 | 2 | 10 | 36 |
| Octubre 2026 | 153 | 93 | 109 | 9 | 10 | 32 |
| Diciembre 2026 | 197 | 79 | 61 | 12 | 11 | 21 |

Entre 2 y 22 SKU por mes se llamaban «repunte» solo por casi no haber vendido antes, y entre 8 y 13 por mes caían 20 % o más en unidades.

**Prioridades con los datos reales (66 temas de 2027).** Antes: 7 P1, 45 P2, 14 P3. Después de corregir: 7 P1, 37 P2, 22 P3. Los P1: «Piel y labios todavía resecos» (febrero) y «Protección solar para el calor» (abril), por Dermocosméticos (1.15×, 2 años); «Ya en clases: botiquín y defensas» (septiembre), por Vitaminas (1.15×, 2 años); y los cuatro temas de noviembre, por Cuidado Personal (1.23×, 2 años). Hay 17 picos confirmados en 13 categorías.

**Defectos de las reglas corregidos con estos datos.**
1. La relevancia se medía sobre todas las categorías: Endocrinología pesa 51 % y cuatro de especialidad suman 79 %. Ninguna categoría promocionable era «relevante» y P1 no existía. Ahora se mide entre las promocionables (`CX.relevantes`).
2. P2 bastaba con índice ≥1.00 (45 de 66 temas). Ahora pide ≥1.12, el mismo umbral de pico del Calendario.
3. SKU con y sin cero inicial se sumaban por separado.
4. «Repunte» sin historia mínima (menos de 3 meses con venta) o con un mes que concentra más del 80 % de la venta.
5. Con un solo año de datos (diciembre) ningún SKU podía ser A.
6. Un SKU en caída fuerte recibía espacio principal.
7. Una base negativa (devoluciones) daba porcentajes sin sentido: ahora no hay porcentaje.

**Criterios de juicio (no los fija un dato oficial).** Los cuatro viven ahora en `herramientas/calendario-config.js` (ver «Parametrización»). Todos hacen la regla más exigente, no más favorable. Comercial debe revisarlos: con otros valores cambian las listas. No se probó su sensibilidad.

**No validado con estos datos.**
- Que la exposición recomendada genere más venta: no hay medición de incrementalidad ni de venta atribuida al módulo.
- Que A, B, C o D predigan la venta de 2027: no hay 2024 ni 2027 para contrastar.
- La prioridad de cada festividad: el índice es de categoría; una festividad que cae en un mes de pico hereda la etiqueta.
- La clasificación regulatoria por SKU: no existe catálogo regulatorio; solo la regla interna.
- La relación entre unidades y bonificaciones (2,097 filas sin pesos).
- La sensibilidad de los umbrales de juicio.

## Parametrización de las reglas comerciales
Archivo único: `herramientas/calendario-config.js`. Lo cargan `Calendario.html` (antes que el resto) y, en las pruebas, `require`. `calendario-copiar.js` y `calendario-contexto.js` leen los valores con `CFG.valor('NOMBRE')` en el momento de calcular; la parrilla y la pantalla los reciben a través de ellos. Ningún otro archivo repite estos valores (una prueba lo verifica).

### Las cuatro capas
| Capa | Qué es | Dónde vive | Quién la cambia |
|---|---|---|---|
| 1. Reglas estructurales del motor | Cómo se calcula: variación contra el mismo mes, mes típico de 12 meses, jerarquía A/B/C/D, exposición principal solo con A o B + P1 + sin límite regulatorio, «solo oferta» sin exposición, sin pesos ni porcentajes con base inválida, límites regulatorios. También sus cifras fijas: ≥5 unidades, repunte ≥1.3×, inactivo tras 3 meses sin venta, B con pesos ≥+20 %, relevancia del 80 % entre promocionables, pico a 12 % sobre lo típico, lista de 230 SKU. | El código (`calendario-copiar.js`, `calendario-contexto.js`, `calendario-calculo.js`) | Desarrollo, con pruebas |
| 2. Parámetros comerciales configurables | Los cuatro valores de la tabla siguiente. | `calendario-config.js` | Comercial valida; Desarrollo cambia el archivo y corre la suite |
| 3. Clasificaciones derivadas de los datos | A/B/C/D, P1/P2/P3, nivel de exposición, «producto nuevo o relanzado», «compra puntual», «caída». Salen de aplicar 1 y 2 a las ventas. | Se calculan en cada pantalla; no se guardan | Nadie a mano |
| 4. Decisiones que requieren validación | Si los umbrales son los correctos (Comercial); qué se puede comunicar al público y con qué texto, y la clasificación regulatoria de cada SKU (Regulatorio); fechas pendientes de anuncio oficial. | Fuera del sistema | Comercial y Regulatorio |

### Parámetros
| Nombre técnico | Valor predeterminado | Rango válido | Unidad | Valida |
|---|---|---|---|---|
| `MESES_MIN_CON_VENTA` | 3 | 1 a 12 (entero) | meses con venta en los 12 previos | Comercial |
| `CONCENTRACION_COMPRA_PUNTUAL_PCT` | 80 | 50 a 100 | % de lo vendido en 13 meses | Comercial |
| `CAIDA_UNIDADES_PRINCIPAL_PCT` | 20 | 1 a 100 | % menos unidades que el mismo mes del año anterior | Comercial |
| `INDICE_MIN_P2` | 1.12 | 1 a 3 | × el mes típico de la categoría | Comercial |

**`MESES_MIN_CON_VENTA`** (3).
- Qué controla: cuántos meses con venta hacen falta para hablar de «mes típico» de un SKU. Con menos es un producto nuevo o relanzado: no hay repunte y no es A.
- Cómo se aplica: se cuentan los meses con venta mayor que cero dentro de los 12 previos al mes de referencia. Si son menos que el valor, la razón de repunte queda nula y el SKU no puede ser A por repunte ni por «vende de forma regular».
- Subirlo: más SKU quedan como nuevos o relanzados (D) y menos como A. Más cautela y menos espacio principal.
- Bajarlo: un SKU con uno o dos meses sueltos de venta recibe «mes típico» y puede aparecer como repunte de miles de veces.
- Módulos: `calendario-copiar.js` (evidencia, clasificación, exposición), parrilla (etiqueta «Subió X×» y base real), lista y Excel de `Calendario.html`.

**`CONCENTRACION_COMPRA_PUNTUAL_PCT`** (80).
- Qué controla: cuánto de lo vendido en 13 meses puede reunir un solo mes antes de tratarlo como compra puntual o lanzamiento.
- Cómo se aplica: venta del mes ÷ (venta del mes + venta de los 12 meses previos) × 100. Si es **mayor** que el valor (igual no cuenta) y el SKU no tiene antecedente válido en ese mismo mes del año anterior (al menos 5 unidades; ver «Antecedente válido»), no es A: pasa a D con la explicación. Si sí vendió ese mes antes, sigue siendo A.
- Subirlo: se acepta más concentración como demanda real; entran como A (y con espacio principal) SKU con un golpe aislado.
- Bajarlo: se castiga más; SKU con un mes fuerte pero con historia pasan a D.
- Módulos: `calendario-copiar.js` (evidencia, clasificación, exposición).

**`CAIDA_UNIDADES_PRINCIPAL_PCT`** (20).
- Qué controla: desde qué caída en unidades un SKU deja de recibir espacio principal.
- Cómo se aplica: si la variación de unidades contra el mismo mes del año anterior es **menor o igual** a −valor % (igual sí restringe) y el año anterior tuvo al menos 5 unidades, el SKU conserva A o B pero baja a exposición secundaria, con la causa por validar.
- Subirlo: se tolera más caída antes de restringir. Bajarlo: se restringe antes.
- Módulos: `calendario-copiar.js` (clasificación y exposición) y la columna «Exposición recomendada y por qué» del Excel y de la ficha.

**`INDICE_MIN_P2`** (1.12).
- Qué controla: el índice estacional mínimo para que un tema sin pico confirmado sea P2 («oportunidad por validar»). Debajo es P3. No afecta a P1, que exige pico confirmado en una categoría relevante.
- Cómo se aplica: índice del mes de la categoría (venta por día ÷ promedio de todos los meses, sin el crecimiento anual) **mayor o igual** al valor y sin pico confirmado → P2.
- Subirlo: menos temas P2 y más P3. Bajarlo: más P2; con 1.00 casi la mitad de los meses lo cumple por azar.
- Módulos: `calendario-contexto.js` (prioridad), parrilla (prioridad de cada bloque), chip y justificación en `Calendario.html`.

### Antecedente válido (regla estructural, no configurable)
Un mes del año anterior con **al menos 5 unidades** (y venta mayor que cero) es un antecedente válido. Es el mismo piso que exige B y que usa la regla de caída. Cifra fija en el código (`UNIDADES_MIN`).
- **Con antecedente válido:** el SKU conserva A por «vendió también el mismo mes del año anterior». Esto **no depende** de `MESES_MIN_CON_VENTA` ni de `CONCENTRACION_COMPRA_PUNTUAL_PCT`: un SKU que ya vendió 5 o más unidades ese mismo mes del año pasado muestra demanda de temporada, aunque su mes típico sea corto o este mes concentre la venta.
- **Sin antecedente válido** (sin venta, de 1 a 4 unidades, o con pesos pero sin unidades registradas): esa venta previa no sostiene A ni exime de la revisión de compra puntual. El SKU solo puede ser A si tiene historia suficiente (`MESES_MIN_CON_VENTA`) y repunta 1.3× su mes típico, o si el año anterior no tiene datos y vende de forma regular. Si no, es D («producto nuevo, relanzado o con compra puntual») cuando la compra está concentrada o la historia es corta. El texto de la fila explica que el año anterior no alcanzó las 5 unidades.
- **Consistencia:** B exige el mismo piso, por lo que todo SKU con B tiene antecedente válido y por tanto A. Una prueba revisa 800 series aleatorias con 7 configuraciones, incluidas las extremas.
- **Límite:** un mes anterior con exactamente 5 unidades basta y uno con 4 no. Con datos de unidades incompletos el antecedente no se puede verificar y no cuenta.

### Clave de SKU única y exclusión regulatoria independiente del formato
Una sola función, `claveSku`, vive en `herramientas/calendario-sku.js` (se carga antes del resto en `Calendario.html`). La usan por igual la unificación de historiales (`evidencia`), la lista de exclusión (`excluido`, `comunicacion`), el filtro de la lista, la lista de excluidos para Regulatorio y la regla de la parrilla que vigila el Home. Ninguna otra parte repite la normalización (una prueba lo verifica).
- **Qué normaliza:** espacios en los extremos, el sufijo «.0» y los ceros iniciales. `X`, `0X`, `X.0`, `0X.0`, ` X ` y el número `X` son el mismo SKU.
- **Qué conserva:** los códigos originales. La fila muestra el código del último mes con venta y la evidencia guarda todos los unidos (`skusUnidos`). No se pierde ni se duplica venta al unir.
- **Qué no hace:** no une SKU distintos. `123`, `1230` y `12` conservan claves distintas. Por la regla del sufijo, `1.0` y `1` sí son el mismo.
- **Efecto:** un SKU excluido no puede volver a ser candidato a banner, oferta o comunicación por escribirse distinto. La parrilla además comprueba cada SKU del Home contra la lista de exclusión directamente, aunque no tenga ventas. La lista no cambió (9 SKU) ni la exclusión por nombre (inyectables).

### Coherencia entre clasificación y explicación
El «por qué» (`lineaVenta`, que alimenta el Excel y las fichas) usa el mismo antecedente válido que la clasificación. «Vende en ambos meses (regular)» solo aparece con al menos 5 unidades el mismo mes del año anterior. Con menos, el texto da las unidades y dice que no se toma como antecedente ni como venta regular; con pesos sin unidades registradas dice «sin dato de unidades».

### Unidades vacías no son cero
`evidencia` distingue «sin dato de unidades» de un cero real. Una fila con unidades vacías, nulas, ausentes o con solo espacios no suma como 0: si en el mes (actual o del año anterior) no hay ningún dato de unidades, las unidades quedan en «sin dato» y los textos dicen «sin dato de unidades» (nunca «0 unidades»). Un 0 real sigue siendo 0. Si el mes tiene varias filas (por ejemplo dos códigos del mismo producto), se suman las que sí traen dato. Un SKU sin ninguna fila en un mes con datos sigue contando como 0 de venta y de unidades.
- **Efecto:** solo cambian los textos y las celdas (el Excel deja vacía la celda sin dato y explica «sin dato de unidades» en la nota). La clasificación A/B/C/D, la exposición, el antecedente de 5 unidades, los umbrales y la venta en pesos no cambian: sin dato de unidades no se cumple el mínimo de 5 unidades, igual que antes.
- **Límite:** si faltan las unidades pero hay pesos, el SKU no puede ser A por antecedente ni B, y la exposición no pasa de táctica cuando falta el dato del mes actual.

### Textos: singular, plural y porcentajes
Se escribe «1 unidad» y «1 mes previo». Un porcentaje no se redondea hacia 100 (99.7 % se muestra «99.7 %») y no se muestra por debajo de lo que decide la regla (una concentración de 80.4 % se muestra «80.4 %» porque la regla pide «más de 80 %»). Solo cambia la presentación: las comparaciones de la regla conservan la precisión del cálculo, con una tolerancia técnica de 1e-6 (un millonésimo) para evitar el ruido de punto flotante; el umbral de 80 % y la regla no cambian.

### Cómo se cambia un valor
1. Comercial define el nuevo valor y su justificación. 2. Desarrollo edita `valor` en `calendario-config.js` (el rango válido lo protege: un valor fuera de rango lanza un error, no se corrige en silencio). 3. Actualiza esta tabla (una prueba exige que el documento nombre cada parámetro con su valor inicial), corre `bash herramientas/version.sh` y la suite completa. Las pruebas de frontera usan los valores con `CFG.usar(...)` y los restablecen; no dependen del valor inicial.

### Garantías verificadas por pruebas (`calculo-calendario-config.js`)
- Valores iniciales: 3, 80, 20 y 1.12. Validación de rangos, tipos y enteros; si un valor es inválido no cambia ninguno.
- Fronteras de cada parámetro con el valor inicial y con otros valores (debajo, igual y encima del umbral), incluido el redondeo de punto flotante.
- Fuente única: ningún módulo conserva constantes antiguas ni valores repetidos; cada parámetro lo lee un módulo del motor; `Calendario.html` carga el archivo antes que el resto.
- 81 combinaciones de los extremos válidos × 120 casos: sin D junto a A/B/C, sin espacio principal sin A o B, sin P1 ni regulación válida, sin caída fuerte con espacio principal, sin «solo oferta» expuesta, sin B sin base, sin Excel con `NaN`; P1 siempre exige pico confirmado y categoría relevante.

### Limitaciones
- No hay pantalla para cambiar los valores: se cambian en el archivo. No hay valores por usuario ni guardados en la nube.
- Los valores se leen al calcular. La evidencia se recalcula en cada render; `clasificar` aplica los valores vigentes aunque la evidencia ya exista, pero el índice `razon` y el nivel «validado» de la evidencia se fijan cuando se arma.
- Las cifras de la capa 1 (≥5 unidades, repunte 1.3×, B con +20 %, 80 % de relevancia, pico a 12 %, 230 SKU, `UMBRAL_BASE` 1.7 de la parrilla) siguen en el código; son candidatas a la configuración si Comercial las quiere revisar.
- `INDICE_MIN_P2` y el umbral de pico (12 %) nacieron iguales y hoy son dos valores: una prueba verifica que el inicial sea coherente con el pico, pero si se cambia solo uno pueden separarse; no es una contradicción (P1 usa el pico, P2 usa este valor).
- Los umbrales no se probaron con sensibilidad: cambiar un valor cambia las listas sin que haya un dato oficial que diga cuál es el correcto.

### Pendientes y limitaciones documentadas (sin decisión de Comercial)
Estos puntos salieron de las auditorías del PR #294. No se corrigieron ni se decidieron; quedan como deuda técnica o decisión pendiente.
1. **Exposición principal ante repuntes extremos desde una base de 5 unidades.** El antecedente de 5 unidades exime por completo de la revisión de compra puntual y de la historia mínima. Con 5 unidades el año anterior y 300 este año (60 veces, 98 % de concentración, un solo mes con venta), el SKU sale A+B con exposición principal. Es lo acordado; Comercial puede querer un tope de proporción. No hay decisión tomada.
2. **Prioridad distinta entre la lista y la parrilla.** La lista usa `prioridadTema` (pico confirmado en categoría relevante, o índice mínimo). La parrilla marca P1 cuando el bloque tiene base real (Top 10 o razón ≥ 1.7), sin pico ni categoría relevante. Un mismo tema puede salir P1 en una y P2 o P3 en la otra.
3. **Inversión de prioridades con `INDICE_MIN_P2` alto.** Con el valor máximo permitido (3), un pico de 1.13× en categoría relevante es P1 y un índice de 2.9× sin pico es P3. Con 1.12 no ocurre.
4. **Evidencia parcialmente congelada.** `razon`, el nivel y `pocaHistoria` se fijan al armar la evidencia; si se baja `MESES_MIN_CON_VENTA` con la evidencia ya armada, la razón sigue nula. La pantalla rearma la evidencia en cada vista y la configuración se cambia solo en el archivo.
5. **Cobertura de «fuente única».** Las pruebas verifican que ningún módulo repita los valores y que los módulos comparten la configuración y `claveSku`, pero no impiden que la parrilla o la pantalla agreguen reglas propias.
6. **Documentación de prioridades incompleta.** Falta detallar que P2 también sale de un pico en categoría no relevante y de una temporada con fuente verificada.
7. **`CFG.usar()` no acumula.** Reemplaza toda la configuración: `usar({ INDICE_MIN_P2: 1.5 })` devuelve los otros tres a su valor inicial, y `usar(null)` restablece todo.
8. **Formatos especiales de SKU.** No se normalizan la notación científica (`7.5E+12`), «.00», comillas ni signos. Un SKU que llegue así no se une ni se reconoce como excluido. La limpieza del código debe hacerse en el origen de los datos.

## F3. Validación
Pruebas nuevas en `calculo-calendario-copiar.js` (variaciones y casos límite, oportunidad, exposición, regulatorio, Excel de 32 columnas, fechas 2027, prioridad, alcance sin pauta/redes, indicadores) y actualización de las de navegador. Auditoría posterior: prueba de propiedades con 6,000 combinaciones; cobertura de datos; ver el informe de auditoría.

## Datos faltantes y límites
- Ventas 2025/2026 en pesos y unidades salen en vivo del Calendario; esta entrega no corrió consultas nuevas ni cargó cifras fijas.
- Clics, sesiones y conversión por módulo requieren instrumentación; la venta atribuida a un módulo no existe.
- Clasificación sanitaria por SKU: solo la regla del equipo; no hay clasificación oficial cargada.
- Hot Sale, Buen Fin y regreso a clases 2027: pendientes de anuncio oficial.
- Las fichas de aterrizaje por canal (App contra sitio) no se diferencian: no hay datos que justifiquen diferencias.
