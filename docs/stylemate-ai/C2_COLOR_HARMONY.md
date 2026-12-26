# C2 — Color Harmony Engine (motor de armonía cromática)

**Estado: C2 CERRADA Y CONGELADA TÉCNICAMENTE** (auditoría final tras R5; ver §19). Pendiente de integración en C5 y de la calibración estética con personas. Esta línea no significa validación en dispositivo ni con fotografías reales.

Código: `stylemate-android/core/model/src/main/kotlin/app/stylemate/core/model/color/` (`ColorHarmonyEngine.kt`, `HarmonyModels.kt`, `HarmonyInputs.kt`). Pruebas: `.../src/test/.../color/` (`ColorHarmonyEngineTest`, `ColorHarmonyCorrectionsTest`, `HarmonyCalibrationTest`, `HarmonyIndependenceTest`).

## 1. Responsabilidad del motor

Analiza **relaciones cromáticas** entre los colores de un conjunto de prendas y accesorios y las explica. No construye outfits, no elige prendas y no sustituye al generador (`engine/Harmony`, `Evaluator`, `OutfitEngine`), que no lo usa hasta C5. Son tres cosas distintas: la compatibilidad entre prendas, la armonía con la persona (C3) y la coherencia integral del outfit; C2 resuelve solo la primera, en su parte cromática.

## 2. Arquitectura

Kotlin puro en `core:model`: sin red, sin Android, sin reloj, sin azar, sin hilos, sin persistencia, sin dependencias nuevas. `HarmonyIndependenceTest` lo vigila por inspección estática (símbolos prohibidos, lista blanca de imports, ningún uso desde `engine/`, `app/` ni `data/`).

Flujo de `ColorHarmonyEngine.evaluate(items)`:
1. Orden canónico y validación de entradas (se excluye con motivo, nunca se corrige en silencio).
2. Pesos en enteros: `rol (milésimas) × proporción (millonésimas)`, con tope conjunto de accesorios (0.6).
3. Umbral del 4 % por **color** (mismo RGB sumado entre artículos), inclusivo y exacto, con desvanecimiento hasta el 7 %.
4. Clasificación cromática continua, rueda de moda, agrupación de matices, esquema, puntaje progresivo.
5. Contraste, proporciones, temperatura, parejas de tonos, cinturón/calzado.
6. Confianza, evaluabilidad, redondeo y rango; trazas y explicación.

## 3. Contratos de entrada y salida

- Entrada: `HarmonyItem(id, role, colors: List<WeightedColor>, label, notes)`; `WeightedColor(rgb, share, confidence, origin, shareAssumed)`. Adaptadores I-03 en `HarmonyInputs`.
- Salida: `HarmonyResult(compatibility: Double?, compatibilityRange, provisional, type, contrast, balance, temperature, mixedTemperature, strengths, conflicts, explanation, confidence, evaluability, missing, assumptions, items)`, con `ItemTrace` y `ColorTrace` (estado, motivo, peso original, peso efectivo, procedencia).
- **Contratos públicos de C2 que cambian en R3** (ninguno de C1, de persistencia ni del generador):
  - `compatibility` ya no lleva 3 decimales: va a 0.01 si la confianza es ≥ 0.75 y a 0.05 si es menor (sin falsa precisión).
  - `compatibilityRange` tiene una banda mínima de ±0.02 (antes 0 a confianza plena).
  - `Evaluability.FULL` pasa a exigir también confianza ≥ 0.75; `provisional` es exactamente «no FULL».
  - API nueva: `wheelHue(labHue)`, `chromaThreshold(metrics)`, `chromaticMilli(metrics)`, `COMPLEMENT_MIN`, `ANALOGOUS_MAX`.
  - Valores de `HarmonyType`, `ChromaClass`, `ExclusionReason` y códigos de hallazgos: sin cambios.

## 4. Modelo cromático adoptado

**Decisión: la medición y las distancias de color siguen siendo CIELAB/LCh (igual que C1 y que el generador histórico). Las relaciones angulares entre matices se leen en una *rueda de moda derivada del matiz Lab*: una deformación lineal por tramos del matiz Lab medido, con ocho anclas que son el matiz Lab real (calculado con `ColorLab`) de colores representativos de la rueda tradicional de 12 tonos.** No es HSV, no es RYB, y no se mezclan ángulos de modelos distintos: todo el motor usa esa única posición (0–360°).

| Ancla | Color | Matiz Lab medido | Posición en la rueda |
|---|---|---|---|
| rojo | FF0000 | 40.0° | 0° |
| naranja | FF8000 | 59.9° | 60° |
| amarillo | FFE000 | 94.2° | 120° |
| verde | 00A000 | 136.0° | 180° |
| azul verdoso | 00A0A0 | 196.4° | 210° |
| azul | 1F4FBF | 293.0° | 240° |
| violeta | 8000FF | 311.7° | 300° |
| rojo violáceo | C71585 | 347.9° | 330° |

`HarmonyCalibrationTest.rueda_lasAnclasSeRecalculanConLabYNoSeDesvian` recalcula las ocho anclas y falla si se desvían más de 0.06°.

### Por qué no HSV, LCh crudo ni RYB

| Caso | HSV | CIELAB/LCh crudo | RYB (Itten, referencia) | Rueda de moda (Lab) |
|---|---|---|---|---|
| Rojo + verde | 140.8° → OPEN | 116.6° → OPEN | 178.0° → COMPLEMENTARY | 169.5° → COMPLEMENTARY |
| Morado + amarillo | 119.8° → OPEN | 129.9° → OPEN | 147.0° → OPEN | 167.1° → COMPLEMENTARY |
| Azul + naranja | 169.3° → COMPLEMENTARY | 132.9° → OPEN | 173.1° → COMPLEMENTARY | 176.4° → COMPLEMENTARY |
| Amarillo + violeta | 139.9° → OPEN | 137.9° → OPEN | 159.8° → COMPLEMENTARY | 172.7° → COMPLEMENTARY |
| Rojo + rosa | 14.7° → ANALOGOUS | 26.4° → ANALOGOUS | 20.3° → ANALOGOUS | 15.2° → ANALOGOUS |
| Azul + azul verdoso | 38.9° → ANALOGOUS | 91.7° → OPEN | 19.4° → ANALOGOUS | 28.5° → ANALOGOUS |
| Verde + azul | 72.4° → OPEN | 135.0° → OPEN | 36.2° → ANALOGOUS | 50.0° → ANALOGOUS |
| Rosa pastel + azul pastel | 150.0° → OPEN | 121.2° → OPEN | 135.0° → OPEN | 119.3° → OPEN |
| Salvia + rosa empolvado | 89.2° → OPEN | 106.4° → OPEN | 149.2° → OPEN | 178.8° → COMPLEMENTARY |
| Marino + camel | 170.6° (sin matiz) | 152.1° (sin matiz) | 165.5° (sin matiz) | 151.2° (sin matiz) |
| Beige + gris frío | 172.0° (sin matiz) | 171.3° (sin matiz) | 149.1° (sin matiz) | 124.1° (sin matiz) |
| Negro + blanco | 0.0° (sin matiz) | 0.0° (sin matiz) | 0.0° (sin matiz) | 0.0° (sin matiz) |

*Criterio de este cuadro: el mismo para los cuatro modelos (≥ 155° complementarios, ≤ 60° vecinos). El motor final usa 145° y 70° sobre la rueda de moda (tolerancia ampliada para cubrir azul–camel ≈ 149°).*

- **HSV** reconoce azul–naranja (169°) pero no rojo–verde (141°), amarillo–violeta (140°), morado–amarillo (120°) ni salvia–rosa (89°), y separa verde–azul (72°). Es una rueda de pantalla (RGB), no una rueda de color de moda. Tampoco es una representación perceptual.
- **LCh crudo** es la mejor base perceptual, pero su círculo de matices no es uniforme para la moda: separa azul–naranja a 133° y azul–azul verdoso a 92° (azul y azul verdoso, vecinos, quedarían «sin esquema»). Reconoce menos pares clásicos que HSV.
- **RYB (tabla de Itten sobre el matiz HSV)** reconoce casi todos los pares clásicos, pero es una tabla sobre HSV, no sobre una medición perceptual; se usó solo como referencia conceptual (no es el modelo de Gosset–Chen) y falla morado–amarillo (147° con el criterio común).
- **Rueda de moda derivada de Lab**: reconoce los cuatro pares tradicionales (≥ 167°), los vecinos (≤ 50°), las tríadas de artista (huecos 128°/119°/112°; secundaria 126°/120°/114°), el complemento dividido (153°/134°/73°) y la tétrada rectangular (119°/112°/78°/50°), conservando la medición Lab.

**Esto no es «adoptar RYB para que rojo y verde sean complementarios».** HSV y Lab crudo también fallan morado–amarillo, amarillo–violeta, salvia–rosa y verde–azul; y Lab crudo falla azul–naranja, el par más clásico. La rueda de moda es el único de los cuatro modelos que acierta los doce casos obligatorios.

**Lo que no resuelve (límites declarados):**
- Rojo y verde son complementarios *por tradición*, no por percepción: en CIELAB están a ≈ 117° (los opuestos perceptuales del rojo están hacia el cian). El motor los llama «complementarios» pero la cifra no sube por eso (ver §7, §9).
- La deformación amplifica el ruido de matiz hasta **3.2 veces** en los tramos rojo→naranja y azul→violeta (pendiente medida: 3.21 grados de rueda por grado Lab). Con un ruido de ±3 por canal en el RGB, la posición de un café 6F4E37 varía ±32° y la de un marino vivo ±12° (HSV: ±6°). Se mitiga porque (a) los colores de croma bajo pesan poco como cromáticos (zona de transición), (b) la cifra de una pareja es gradual con la distancia y (c) las tolerancias son de ±25°–35°.
- El azul eléctrico puro `0000FF` cae en la franja azul-violeta (283°): a 138° del naranja, no a 180°. El motor lo trata como «casi complementario» (cifra graduada), no como par clásico.

## 5. Clasificación de neutros y colores cromáticos

`chromaClass(m)`: `NEUTRAL` si C* < 5; si no, `NEAR_NEUTRAL` si C* < umbral y `CHROMATIC` en otro caso. El umbral es **continuo** en luminosidad y matiz:

- base 15;
- familia beige/arena/caqui (matiz Lab 60°–110°, con 10° de transición a cada lado): 22;
- oscuros: sube hasta 28 entre L* 40 y L* 30.

Esto corrige un salto antiguo (el umbral cambiaba de golpe en L* 35 y en el matiz 60° y 110°). Los valores 15, 22 y 28 **no se cambiaron**: la matriz de 36 muestras (apéndice A) los confirma, y se añadió solo la continuidad.

Dentro de ±3 de C* alrededor del umbral, un color cuenta en parte como cromático y en parte como casi neutro (`chromaticMilli`), de modo que un ruido de ±3 en el RGB no cambia de golpe el esquema. Ejemplos medidos (apéndice A): café 6F4E37 (C* 22.0, umbral 24.3) cuenta 11 % como cromático; azul grisáceo 7A8CA3 (C* 14.3, umbral 15), 39 %.

Los nombres comerciales son solo etiquetas; la clasificación sale de valores.

## 6. Identificación de esquemas

Sobre la rueda de moda se agrupan los matices cromáticos (cadena de ≤ 20°). Solo los grupos con ≥ 12 % del peso fijan la etiqueta. Un grupo con neutros como base (≥ 50 %) es «neutros con un color» aunque el acento venga de varias piezas.

| Esquema | Criterio |
|---|---|
| Neutros | sin colores cromáticos |
| Neutros con un color | un matiz + neutros |
| Monocromática | un matiz, sin base neutra dominante |
| Análoga | distancia ≤ 70° (pareja) o extensión ≤ 70° |
| Complementaria | distancia ≥ 145° (pareja) |
| Complementaria dividida | tres matices con huecos ≈ 60°/150°/150° (± 25°) |
| Tríada | tres huecos ≈ 120° (± 25°) |
| Tétrada | cuatro huecos ≈ 90° o rectángulo 60°/120° (± 25°) |
| Abierta | cualquier otra combinación (no es un error) |
| Multicolor | seis o más matices |

**La etiqueta es discreta pero la cifra no:** con dos matices, el ajuste al esquema es gradual con la distancia (vecinos plenos hasta 60° y nulos desde 100°, transición de 40° centrada en 80°; complementarios nulos hasta 100° y plenos desde 145°). Para tres o más matices, el puntaje se construye sumando grupos del más pesado al más ligero con una rampa (4 % → 30 %), lo que suaviza los cambios de etiqueta.

El esquema es geométrico y no garantiza una cifra alta: una complementaria con un acento en conflicto baja a 0.72; un conjunto abierto de pasteles con neutros llega a 0.74. Los esquemas sin armonía clásica restan menos con colores suaves (se conserva el 35 % del recorte cuando la viveza es ≤ 0.20). **Desde R4 la viveza que cuenta es la del segundo color más intenso** (en un par, el menos vivo): para competir hacen falta dos colores vivos, y un café, un salvia o un caqui junto a un verde vivo compiten poco.

## 7. Contraste

`contraste = máx(ΔL*, 0.55·ΔE76)` entre los colores con ≥ 5 % del peso. `LOW` < 22, `MEDIUM` < 50, `HIGH` ≥ 50. `MEDIUM` suma +0.02. `LOW` resta hasta 0.04 con tres o más artículos (progresivo con el peso del tercero). El texto de la explicación nunca habla de «contraste marcado» si no es `HIGH`.

## 8. Proporciones

- Dominante, neutros y acento (`ColorBalance`); «sin dominante» resta hasta 0.10 con tres o más matices y neutros < 20 %, de forma progresiva.
- **Colores vivos** (viveza = C*/80, gradual de 0.55 a 0.75): dos vivos que compiten restan hasta 0.15 (no si son vecinos ni si son opuestos); dos vivos opuestos restan solo hasta 0.04 (`INTENSE_PAIR`); un tercero vivo, hasta 0.10. Todo mezclado según cuán complementarios o vecinos son, para evitar saltos.
- **Neutros como puente**: calman hasta la mitad de las penalizaciones de competencia (vivos, sin dominante, temperatura mezclada). **No suman por sí solos**: antes un bolso negro subía una complementaria de 0.850 a 0.909; ahora es 0.850.
- **Acento sobre neutros**: neutros solos = 0.85. Un acento solo gana hasta **+0.03** si está en la proporción clásica (15 %–40 % del conjunto; heurística, no medida); menor del 8 % o mayor del 65 %: nada. La etiqueta `NEUTRAL_ACCENT` ya no genera la bonificación automática de +0.07 (0.92) que tenía.
- Parejas de tonos casi iguales (`NEAR_MATCH`, ΔE 4–12, cada uno ≥ 6 %), cinturón/calzado (todas las parejas), prendas con varios colores (`BUSY`): todas progresivas con el peso.

## 9. Ponderación de accesorios

Pesos por rol: abrigo 0.8, calzado 0.5, bolsa 0.35, bufanda 0.30, gorra 0.25, cinturón 0.20, reloj/joyería/lentes 0.10 (torso y pantalón 1.0; cuerpo completo 1.6). Tope conjunto de accesorios: 0.6.

- El umbral del 4 % se aplica al peso total de cada **color** entre todos los artículos (varios accesorios del mismo color suman su presencia); un color recién por encima del 4 % entra con influencia 0 y llega a la plena en 7 %. Resolvió que agregar un 4.º accesorio rojo *subiera* la cifra de 0.44 a 0.52.
- Un accesorio pequeño no invalida el conjunto: reloj, joyería y lentes de cualquier color (< 4 %) no cambian nada; un cinturón rojo resta 0.06 sobre una base complementaria (0.85 → 0.79).
- Un accesorio importante sí influye: gorra roja 0.75, bufanda 0.72, bolsa 0.68, abrigo 0.41. La caída es **proporcional** al peso visual (≈ −0.017 por punto porcentual de rojo en el conjunto) y creciente con la proporción: el barrido de la bolsa (apéndice C) nunca sube más de 0.01 (el redondeo) y baja como máximo 0.04 por paso del 5 %.
- Un accesorio en conflicto genera una nota explicable (`ACCENT_CLASH`: «El acento rojo (11 % del conjunto) no encaja con el esquema principal.»).
- Un accesorio neutro no suma ni resta; los coordinados (bolsa camel con pantalón camel, bufanda azul con camisa azul) no generan conflicto. **No se les asigna bonificación numérica**: no hay evidencia de que mejoren el equilibrio.
- Las categorías se tratan según su peso, no con una penalización universal.

## 10. Confianza y evaluabilidad

La **confianza** (0–1) es la calidad de las mediciones de los artículos usados, ponderada por rol, multiplicada por la fracción del peso que se pudo usar (cobertura). Es certeza de la evaluación, no calidad estética, y **no cambia la compatibilidad central** (solo su redondeo, ≤ 0.025).

Política (continua en la confianza *c*; una sola variable):

| Confianza | Cifra | Redondeo | Estado | Provisional |
|---|---|---|---|---|
| c < 0.35 (artículo individual) | el artículo se excluye (compuerta de validez de la medición) | — | — | — |
| < 0.50 | no se muestra (`null`), sí el esquema | — | PARTIAL (o INSUFFICIENT si no queda nada que evaluar) | sí |
| 0.50 – 0.75 | se muestra con rango | a 0.05 | PARTIAL | sí |
| ≥ 0.75 con datos completos | se muestra | a 0.01 | FULL | no |

- `INSUFFICIENT`: menos de dos colores utilizables. `PARTIAL`: se evaluó pero faltan datos o la confianza es < 0.75. `FULL`: datos completos y confianza ≥ 0.75. `provisional ≡ no FULL`.
- El **rango** es una banda **heurística**, no un intervalo estadístico (no existe un modelo probabilístico): ±(0.02 + 0.28·(1 − c)), acotada a [0, 1], siempre contiene la cifra y su ancho no aumenta con la confianza.
- La compuerta de 0.35 es una validez de entrada, no una penalización: una medición menor de 0.35 no es utilizable. Cruzarla cambia el conjunto de colores evaluados, y por tanto la cifra puede cambiar de golpe (limitación declarada, §13).

Medición (conjunto azul + camel + negro, todos con la misma confianza):

| Confianza | Cifra | Rango (heurístico) | Ancho | Estado | Provisional | Cifra visible |
|---|---|---|---|---|---|---|
| 0.00 | — | — | — | INSUFFICIENT | true | no |
| 0.34 | — | — | — | INSUFFICIENT | true | no |
| 0.36 | — | — | — | PARTIAL | true | no |
| 0.45 | — | — | — | PARTIAL | true | no |
| 0.49 | — | — | — | PARTIAL | true | no |
| 0.50 | 0.850 | [0.690, 1.000] | 0.310 | PARTIAL | true | sí |
| 0.55 | 0.850 | [0.704, 0.996] | 0.292 | PARTIAL | true | sí |
| 0.59 | 0.850 | [0.715, 0.985] | 0.270 | PARTIAL | true | sí |
| 0.60 | 0.850 | [0.718, 0.982] | 0.264 | PARTIAL | true | sí |
| 0.74 | 0.850 | [0.757, 0.943] | 0.186 | PARTIAL | true | sí |
| 0.75 | 0.850 | [0.760, 0.940] | 0.180 | FULL | false | sí |
| 0.90 | 0.850 | [0.802, 0.898] | 0.096 | FULL | false | sí |
| 1.00 | 0.850 | [0.830, 0.870] | 0.040 | FULL | false | sí |

Política anterior (leída en el código y en las pruebas de la ronda previa): cifra a 3 decimales, banda ±0.30·(1 − c) sin mínimo (ancho 0 a confianza plena), y **tres umbrales sueltos** (0.5 muestra la cifra, 0.6 estado PARTIAL→FULL por la confianza individual del artículo, 0.75 provisional): un resultado con confianza 0.6–0.75 era a la vez FULL y provisional. *(Nota: el encargo de R3 menciona «provisional desde 0.60»; el código anterior usaba 0.75 para provisional y 0.60 para el estado.)*

## 11. Procedencia de los colores

Un solo sistema de procedencia (`Attr<T>` de C1); `ColorOrigin` es solo una etiqueta de salida. I-03: una fuente de color por artículo. Color confirmado por la persona (`USER_CONFIRMED`) prevalece y la medición no lo mezcla; sus colores secundarios declarados entran como `USER_DECLARED` con proporciones supuestas 70/30 y aviso; «no sé» (`Attr.userUnknown`) no aporta color; sin confirmación, el color medido (`MEASURED`), con secundarios; después el sugerido por IA (`AI_SUGGESTED`) con su confianza; si no, ninguno. Cada `ColorTrace` conserva origen y si la proporción fue supuesta.

## 12. Reglas de explicación

Formato: «Combinación {esquema}. Colores principales: a, b y c. Contraste {nivel}; {equilibrio}. {≤ 2 fortalezas} Atención: {≤ 2 conflictos} [No se muestra una puntuación: …] [Resultado provisional: …]». Reglas: el texto nombra el esquema detectado; no habla de «contraste marcado» salvo `HIGH`; «complementaria intensa» no es a la vez «vivos compitiendo»; «misma temperatura» solo si **todos** los colores cromáticos tienen la misma temperatura definida (un morado o un verde amarillento no la tienen); una pareja de tonos idénticos no es «tonos distintos»; la explicación no cita decimales de la cifra.

## 13. Limitaciones conocidas

1. Umbrales y pesos son **parámetros iniciales**: croma 5/15/22/28, rampas 4→30 %, viveza 0.55–0.75, tope 0.6, bono +0.03 en 15 %–40 %, conservación del 35 % del recorte en colores suaves. Salen de una tabla medida y de criterio de diseño, no de datos de armarios reales.
2. La caída por un acento (≈ −0.017 por punto porcentual) es defendible por proporcionalidad, pero su valor es una decisión estética pendiente de validar con personas.
3. Rojo–verde complementario por tradición (ver §4); la rueda amplifica el ruido de matiz hasta 3.2 veces en rojos/naranjas y azules/violetas.
4. Para tres o más matices la etiqueta de esquema (tríada, complemento dividido, tétrada) sigue siendo discreta con tolerancia ±25°; la cifra se suaviza por las rampas, pero no es continua en la geometría.
5. Cruzar la compuerta de validez de 0.35 de un artículo cambia el conjunto evaluado.
6. Dos reds ligeramente distintos (belt C0392B y bag B03A2E) no se suman bajo el umbral del 4 %: la suma es por RGB idéntico.
7. El contraste usa ΔE76 (suficiente para esta heurística; ΔE2000 queda para una fase posterior).
8. No hay validación con personas, con fotografías reales ni en dispositivo.
9. (R4, §17.8) Colores de croma bajo entre rojo y amarillo: incertidumbre de posición de ±10°–15° con ±3 por canal; Δ de cifra hasta 0.12 (±3) y 0.17 (±5).
10. (R4, §17.6.5) Por encima del tope conjunto de accesorios, añadir un accesorio conflictivo puede subir la cifra hasta +0.14 (el tope reparte una masa fija).

## 14. Pruebas

`./gradlew --offline :core:model:test` → **431 pruebas, 0 fallas** (15 de elegibilidad y tope R5, 39 originales de `ColorHarmonyEngineTest`, 62 de correcciones, 40 de calibración R3, 21 de estabilidad R4, 5 de independencia, más las de C1/otros del módulo). Cubren: matriz cromática, rueda y casos obligatorios, esquemas canónicos, umbrales, continuidad, pasteles/apagados/tierras, sensibilidad de accesorios (curvas), proporciones, confianza (fronteras 0, 0.34, 0.35, 0.36, 0.45, 0.49, 0.5, 0.55, 0.59, 0.6, 0.74, 0.75, 0.9, 1.0 y barrido de 101 valores: visibilidad, monotonía del rango, redondeo, estados), determinismo, permutaciones (200 órdenes), explicaciones, I-03, procedencia y validación de entradas. Las pruebas son JVM; no hay pruebas de dispositivo.

**Pruebas heredadas adaptadas en R3 (ninguna eliminada)**: `complementariaDividida`, `triadica`, `tetradica` y `matizCircularRojoCruzaElCero` construían sus colores con ángulos HSV; se rehicieron con colores de las posiciones clásicas de la rueda de moda, con el mismo tipo de afirmación (el esquema esperado). `m7_criteriosDeEstado` y `m7_margenYProvisional` cambiaron porque el criterio de confianza se unificó (FULL desde 0.75; banda mínima ±0.02).

## 15. Riesgos residuales

Calibración estética con personas; fotografías reales (ruido de medición de matiz: ver §4); tono de las explicaciones; peso de los accesorios en la vida real; combinaciones de cuatro o más matices; rendimiento no medido en dispositivo (cada evaluación es de microsegundos en JVM, no se ha medido en teléfono).

## 16. Restricciones de integración (C5)

- No usar C2 dentro del generador hasta C5, y entonces **no mezclar** la cifra de C2 con la de `Harmony` sin recalibrar los pesos del generador.
- No leer `compatibility` como probabilidad ni `compatibilityRange` como intervalo estadístico.
- Respetar I-03: construir las entradas solo con `HarmonyInputs`.
- `compatibility` puede ser `null`: la interfaz debe mostrar el esquema y la explicación, sin cifra.
- La sensibilidad del generador a empates cercanos es tema de C5 (ya registrado).

---

## Apéndice A — Matriz de colores de moda (36 muestras, 0 discrepancias)

Valores calculados con el código (`ColorMetrics`, `ColorLab`); el umbral y el peso cromático son los de `chromaThreshold` y `chromaticMilli`.

| Grupo | Muestra | RGB | L* | a* | b* | C* | Matiz Lab | Umbral C* | Peso cromático | Esperado | Observado | Justificación |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Neutros | Negro | `000000` | 0.0 | 0.0 | 0.0 | 0.0 | 0° | 5.0 | 0 % | neutro | neutro | sin croma |
| Neutros | Blanco | `FFFFFF` | 100.0 | -0.0 | 0.0 | 0.0 | 158° | 5.0 | 0 % | neutro | neutro | sin croma |
| Neutros | Blanco roto | `F5F0E6` | 94.9 | -0.0 | 5.4 | 5.4 | 90° | 22.0 | 0 % | casi neutro | casi neutro | tinte cálido muy leve |
| Neutros | Marfil | `FFFFF0` | 99.6 | -2.6 | 7.2 | 7.6 | 110° | 22.0 | 0 % | casi neutro | casi neutro | tinte amarillo leve |
| Neutros | Gris cálido | `B8B09F` | 72.1 | -0.1 | 9.7 | 9.7 | 91° | 22.0 | 0 % | casi neutro | casi neutro | gris con tinte |
| Neutros | Gris frío | `8C949C` | 60.9 | -1.2 | -5.2 | 5.3 | 257° | 15.0 | 0 % | casi neutro | casi neutro | gris con tinte azul |
| Neutros | Gris azulado | `8A98A8` | 62.2 | -1.5 | -10.0 | 10.2 | 261° | 15.0 | 0 % | casi neutro | casi neutro | gris con tinte azul |
| Neutros | Plateado | `C0C0C0` | 77.7 | -0.0 | 0.0 | 0.0 | 158° | 5.0 | 0 % | neutro | neutro | sin croma |
| Tierra | Beige | `D9C7A8` | 81.0 | 1.4 | 17.8 | 17.9 | 85° | 22.0 | 0 % | casi neutro | casi neutro | neutro de moda |
| Tierra | Camel | `C19A6B` | 66.1 | 8.4 | 30.2 | 31.3 | 74° | 22.0 | 100 % | cromático | cromático | color con identidad (C* 31 > 22) |
| Tierra | Arena | `E6D2B5` | 85.1 | 2.4 | 16.9 | 17.1 | 82° | 22.0 | 0 % | casi neutro | casi neutro | beige claro |
| Tierra | Caqui | `C3B091` | 72.7 | 2.0 | 18.4 | 18.5 | 84° | 22.0 | 0 % | casi neutro | casi neutro | tierra poco saturada |
| Tierra | Café | `6F4E37` | 36.2 | 10.9 | 19.1 | 22.0 | 60° | 24.3 | 11 % | casi neutro | casi neutro | marrón medio; en la frontera (peso cromático 11 %) |
| Tierra | Chocolate | `3B2418` | 16.8 | 9.3 | 12.5 | 15.6 | 53° | 28.0 | 0 % | casi neutro | casi neutro | marrón muy oscuro |
| Tierra | Terracota | `E2725B` | 60.7 | 41.6 | 32.8 | 53.0 | 38° | 15.0 | 100 % | cromático | cromático | naranja rojizo, claramente cromático |
| Pasteles | Rosa pastel | `F4C2C2` | 82.8 | 17.8 | 6.8 | 19.1 | 21° | 15.0 | 100 % | cromático | cromático | pastel con identidad (C* 19 > 15) |
| Pasteles | Rosa empolvado | `D9A6A6` | 72.7 | 18.8 | 7.3 | 20.1 | 21° | 15.0 | 100 % | cromático | cromático | rosa apagado con identidad |
| Pasteles | Azul pastel | `A7C7E7` | 78.9 | -3.5 | -19.4 | 19.7 | 260° | 15.0 | 100 % | cromático | cromático | pastel con identidad |
| Pasteles | Verde pastel | `B5EAD7` | 88.7 | -20.7 | 3.7 | 21.0 | 170° | 15.0 | 100 % | cromático | cromático | pastel con identidad |
| Pasteles | Lavanda | `B8A9D9` | 71.9 | 14.8 | -22.3 | 26.8 | 304° | 15.0 | 100 % | cromático | cromático | pastel con identidad |
| Apagados | Verde salvia | `9CAF88` | 69.1 | -13.7 | 17.9 | 22.5 | 128° | 15.0 | 100 % | cromático | cromático | verde apagado reconocible |
| Apagados | Azul grisáceo | `7A8CA3` | 57.6 | -1.1 | -14.3 | 14.3 | 265° | 15.0 | 39 % | casi neutro | casi neutro | azul muy apagado; en la frontera (peso cromático 39 %) |
| Apagados | Vino | `722F37` | 29.1 | 30.4 | 9.7 | 31.9 | 18° | 28.0 | 100 % | cromático | cromático | rojo oscuro con identidad (C* 32 > 28) |
| Apagados | Mostaza | `E1AD01` | 73.5 | 6.9 | 76.3 | 76.6 | 85° | 22.0 | 100 % | cromático | cromático | amarillo apagado pero intenso |
| Apagados | Verde oliva | `6B6B3A` | 44.2 | -7.9 | 27.4 | 28.5 | 106° | 22.0 | 100 % | cromático | cromático | verde amarillento reconocible |
| Intensos | Rojo | `FF0000` | 53.2 | 80.1 | 67.2 | 104.6 | 40° | 15.0 | 100 % | cromático | cromático | intenso |
| Intensos | Azul | `0000FF` | 32.3 | 79.2 | -107.9 | 133.8 | 306° | 25.0 | 100 % | cromático | cromático | intenso |
| Intensos | Verde | `00A000` | 57.2 | -60.8 | 58.7 | 84.5 | 136° | 15.0 | 100 % | cromático | cromático | intenso |
| Intensos | Amarillo | `FFFF00` | 97.1 | -21.6 | 94.5 | 96.9 | 103° | 22.0 | 100 % | cromático | cromático | intenso |
| Intensos | Naranja | `FF8000` | 67.1 | 42.8 | 74.0 | 85.5 | 60° | 22.0 | 100 % | cromático | cromático | intenso |
| Intensos | Morado | `8000FF` | 40.9 | 83.2 | -93.3 | 125.0 | 312° | 15.0 | 100 % | cromático | cromático | intenso |
| Límite | Marino | `1F2A44` | 17.3 | 3.9 | -17.8 | 18.3 | 282° | 28.0 | 0 % | casi neutro | casi neutro | oscuro casi neutro |
| Límite | Marino vivo | `1F2A5C` | 18.9 | 13.1 | -31.5 | 34.1 | 293° | 28.0 | 100 % | cromático | cromático | azul oscuro con identidad |
| Límite | Denim | `4A6FA5` | 46.4 | 3.2 | -33.0 | 33.2 | 275° | 15.0 | 100 % | cromático | cromático | azul medio con identidad |
| Límite | Lavanda muy pálida | `E6E6FA` | 91.8 | 3.7 | -9.7 | 10.3 | 291° | 15.0 | 0 % | casi neutro | casi neutro | casi blanco con tinte |
| Límite | Azul 2457B5 | `2457B5` | 38.8 | 18.0 | -54.6 | 57.5 | 288° | 16.6 | 100 % | cromático | cromático | intenso |

## Apéndice B — Los doce casos obligatorios

| # | Caso | Entrada (RGB · Lab · LCh) | Matiz usado (rueda de moda) | Esperado | Detectado | Puntuación (antes → ahora) | Contraste | Explicación | Limitaciones |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Rojo + verde | `C0392B` · Lab(44.7, 52.9, 39.2) · LCh(44.7, 65.9, 37°) · cromático<br>`2E8B57` · Lab(51.5, -39.7, 20.1) · LCh(51.5, 44.5, 153°) · cromático | 358.0° / 188.5° (distancia 169.5°) | COMPLEMENTARY | COMPLEMENTARY | 0.5 → 0.85 | HIGH | Combinación complementaria. Colores principales: verde y rojo. Contraste alto; un color dominante con apoyo. Colores opuestos en la rueda con contraste marcado. | Complementarios por tradición, no por percepción: en CIELAB rojo y verde distan ≈ 117° (no 180°). La rueda de moda los trata como opuestos; el par es de alta viveza y puede resultar navideño. |
| 2 | Morado + amarillo | `7B2D8E` · Lab(34.1, 48.2, -38.4) · LCh(34.1, 61.6, 321°) · cromático<br>`F4D03F` · Lab(84.3, -1.7, 72.1) · LCh(84.3, 72.1, 91°) · cromático | 308.1° / 115.1° (distancia 167.1°) | COMPLEMENTARY | COMPLEMENTARY | 0.4 → 0.81 | HIGH | Combinación complementaria. Colores principales: morado y amarillo. Contraste alto; dos colores intensos opuestos. Colores opuestos en la rueda con contraste marcado. Atención: los dos colores opuestos son muy intensos: el efecto es fuerte. | Opuestos de la rueda de moda (167°); en HSV (120°) y en Lab crudo (130°) no lo eran. |
| 3 | Azul + naranja | `2457B5` · Lab(38.8, 18.0, -54.6) · LCh(38.8, 57.5, 288°) · cromático<br>`E67E22` · Lab(63.2, 34.4, 62.5) · LCh(63.2, 71.3, 61°) · cromático | 238.5° / 62.2° (distancia 176.4°) | COMPLEMENTARY | COMPLEMENTARY | 0.81 → 0.81 | HIGH | Combinación complementaria. Colores principales: azul y naranja. Contraste alto; dos colores intensos opuestos. Colores opuestos en la rueda con contraste marcado. Atención: los dos colores opuestos son muy intensos: el efecto es fuerte. | Par clásico; el azul puro 0000FF cae más cerca del violeta (283°) y a 138° del naranja: «casi complementario» con puntaje graduado, no etiqueta. |
| 4 | Amarillo + violeta | `FFD400` · Lab(86.2, -0.4, 86.6) · LCh(86.2, 86.6, 90°) · cromático<br>`7F3FBF` · Lab(40.9, 51.6, -56.6) · LCh(40.9, 76.6, 312°) · cromático | 113.2° / 300.5° (distancia 172.7°) | COMPLEMENTARY | COMPLEMENTARY | 0.4 → 0.81 | HIGH | Combinación complementaria. Colores principales: morado y amarillo. Contraste alto; dos colores intensos opuestos. Colores opuestos en la rueda con contraste marcado. Atención: los dos colores opuestos son muy intensos: el efecto es fuerte. | Par tradicional (173° en la rueda de moda). |
| 5 | Rojo + rosa | `C0392B` · Lab(44.7, 52.9, 39.2) · LCh(44.7, 65.9, 37°) · cromático<br>`FFB6C1` · Lab(81.1, 28.0, 5.0) · LCh(81.1, 28.4, 10°) · cromático | 358.0° / 342.8° (distancia 15.2°) | MONOCHROMATIC (tonal | MONOCHROMATIC | 0.9 → 0.9 | MEDIUM | Combinación monocromática. Colores principales: rojo y rosa. Contraste medio; casi todo de un mismo color. Un mismo color en distintos tonos: se ve armónico. | Mismo matiz con distinta luminosidad: el motor lo llama monocromática (tonal). |
| 6 | Azul + azul verdoso | `2457B5` · Lab(38.8, 18.0, -54.6) · LCh(38.8, 57.5, 288°) · cromático<br>`1F8A8A` · Lab(52.2, -28.3, -8.4) · LCh(52.2, 29.5, 197°) · cromático | 238.5° / 210.1° (distancia 28.5°) | ANALOGOUS | ANALOGOUS | 0.9 → 0.9 | MEDIUM | Combinación análoga. Colores principales: turquesa y azul. Contraste medio; un color dominante con apoyo. Colores vecinos en la rueda: transición suave. Colores de temperatura fría: coherentes entre sí. | Lab crudo los separa 92° (OPEN), HSV 39°; la rueda de moda 28°. |
| 7 | Verde + azul | `2E8B57` · Lab(51.5, -39.7, 20.1) · LCh(51.5, 44.5, 153°) · cromático<br>`2457B5` · Lab(38.8, 18.0, -54.6) · LCh(38.8, 57.5, 288°) · cromático | 188.5° / 238.5° (distancia 50.0°) | ANALOGOUS | ANALOGOUS | 0.55 → 0.88 | HIGH | Combinación análoga. Colores principales: azul y verde. Contraste alto; un color dominante con apoyo. Colores vecinos en la rueda: transición suave. Colores de temperatura fría: coherentes entre sí. | Vecinos de la rueda (50°). HSV 72° y Lab 135° los tratan peor. |
| 8 | Rosa pastel + azul pastel | `F4C2C2` · Lab(82.8, 17.8, 6.8) · LCh(82.8, 19.1, 21°) · cromático<br>`A7C7E7` · Lab(78.9, -3.5, -19.4) · LCh(78.9, 19.7, 260°) · cromático | 349.0° / 229.7° (distancia 119.3°) | OPEN | OPEN | 0.5 → 0.77 | LOW | Combinación sin esquema clásico. Colores principales: azul claro y rosa. Contraste bajo; un color dominante con apoyo. Atención: los colores principales no forman un esquema clásico; no es un error, pero depende de las proporciones. | Sin esquema clásico (119°); los colores suaves compiten poco, por eso el puntaje es medio-alto y no 0.50 como antes. |
| 9 | Salvia + rosa empolvado | `9CAF88` · Lab(69.1, -13.7, 17.9) · LCh(69.1, 22.5, 128°) · cromático<br>`D9A6A6` · Lab(72.7, 18.8, 7.3) · LCh(72.7, 20.1, 21°) · cromático | 167.9° / 349.2° (distancia 178.8°) | COMPLEMENTARY (apagada | COMPLEMENTARY | 0.55 → 0.85 | LOW | Combinación complementaria. Colores principales: caqui y rosa. Contraste bajo; un color dominante con apoyo. Colores opuestos en la rueda, aunque de luminosidad parecida: el efecto es suave. | Complementarios apagados (179°) con contraste bajo: efecto suave, no vivo. |
| 10 | Marino + camel | `1F2A44` · Lab(17.3, 3.9, -17.8) · LCh(17.3, 18.3, 282°) · casi neutro<br>`C19A6B` · Lab(66.1, 8.4, 30.2) · LCh(66.1, 31.3, 74°) · cromático | sin matiz (neutro o casi neutro) | NEUTRALS/COMPLEMENTARY | NEUTRAL_ACCENT | 0.94 → 0.89 | MEDIUM | Combinación de neutros con un color. Colores principales: azul marino y camel. Contraste medio; base neutra con color de apoyo. Una base neutra con un solo color: sencillo y equilibrado. | El marino es casi neutro, así que no forma matiz; se lee como neutro con un acento. En la rueda marino vivo–camel serían ≈ 150°. |
| 11 | Beige + gris frío | `D9C7A8` · Lab(81.0, 1.4, 17.8) · LCh(81.0, 17.9, 85°) · casi neutro<br>`8C949C` · Lab(60.9, -1.2, -5.2) · LCh(60.9, 5.3, 257°) · casi neutro | sin matiz (neutro o casi neutro) | NEUTRALS | NEUTRALS | ? → 0.81 | LOW | Combinación de neutros. Colores principales: gris y beige. Contraste bajo; todo neutro. Todo en neutros y tonos casi neutros: combina con casi todo y se ve limpio. Atención: neutros de distinta temperatura: beige (cálido) y gris (frío). | Ambos casi neutros; el conflicto de temperatura de neutros se declara. |
| 12 | Negro + blanco | `1A1A1A` · Lab(9.3, -0.0, 0.0) · LCh(9.3, 0.0, 158°) · neutro<br>`F5F5F5` · Lab(96.5, -0.0, 0.0) · LCh(96.5, 0.0, 158°) · neutro | sin matiz (neutro o casi neutro) | NEUTRALS | NEUTRALS | 0.85 → 0.85 | HIGH | Combinación de neutros. Colores principales: negro y blanco. Contraste alto; todo neutro. Todo en neutros y tonos casi neutros: combina con casi todo y se ve limpio. | Neutros verdaderos; sin matiz. |

## Apéndice C — Curvas de sensibilidad de accesorios (antes → ahora)

Rojo C0392B. «Antes» = motor al inicio de la ronda R3; «ahora» = motor final.

### B1 — base complementaria (camisa azul 2457B5, pantalón camel C8A06E, calzado negro)

Sin accesorio: antes 0.850 → ahora 0.85.

**A. Mismo acento rojo C0392B (100 % del artículo) según el rol del accesorio**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| WATCH     peso=0.10 | 0.0 % | 0.850 | 0.85 | COMPLEMENTARY | — |
| JEWELRY   peso=0.10 | 0.0 % | 0.850 | 0.85 | COMPLEMENTARY | — |
| GLASSES   peso=0.10 | 0.0 % | 0.850 | 0.85 | COMPLEMENTARY | — |
| BELT      peso=0.20 | 7.4 % | 0.768 | 0.79 | COMPLEMENTARY | conflicto de acento |
| HEADWEAR  peso=0.25 | 9.1 % | 0.725 | 0.75 | COMPLEMENTARY | conflicto de acento |
| SCARF     peso=0.30 | 10.7 % | 0.680 | 0.72 | COMPLEMENTARY | conflicto de acento, vivos compitiendo, sin dominante |
| BAG       peso=0.35 | 12.3 % | 0.636 | 0.68 | OPEN | sin esquema, vivos compitiendo, sin dominante |
| OUTERWEAR peso=0.80 | 24.2 % | 0.352 | 0.41 | OPEN | sin esquema, vivos compitiendo, sin dominante, temperatura mezclada |

**B. Bolsa (peso 0.35) con proporción creciente de rojo**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| bolsa rojo=0% | 0.0 % | 0.909 | 0.85 | COMPLEMENTARY | — |
| bolsa rojo=20% | 0.0 % | 0.898 | 0.85 | COMPLEMENTARY | — |
| bolsa rojo=40% | 4.9 % | 0.858 | 0.85 | COMPLEMENTARY | — |
| bolsa rojo=50% | 6.1 % | 0.821 | 0.84 | COMPLEMENTARY | — |
| bolsa rojo=60% | 7.4 % | 0.784 | 0.79 | COMPLEMENTARY | conflicto de acento |
| bolsa rojo=70% | 8.6 % | 0.714 | 0.77 | COMPLEMENTARY | conflicto de acento |
| bolsa rojo=80% | 9.8 % | 0.679 | 0.74 | COMPLEMENTARY | conflicto de acento, vivos compitiendo |
| bolsa rojo=100% | 12.3 % | 0.636 | 0.68 | OPEN | sin esquema, vivos compitiendo, sin dominante |

**C. Abrigo (peso 0.80, pieza grande, referencia) con proporción creciente de rojo**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| abrigo rojo=0% | 0.0 % | 0.910 | 0.85 | COMPLEMENTARY | — |
| abrigo rojo=10% | 0.0 % | 0.910 | 0.85 | COMPLEMENTARY | — |
| abrigo rojo=25% | 6.1 % | 0.861 | 0.85 | COMPLEMENTARY | — |
| abrigo rojo=50% | 12.1 % | 0.690 | 0.70 | OPEN | puente de neutros, sin esquema, vivos compitiendo |
| abrigo rojo=75% | 18.2 % | 0.494 | 0.56 | OPEN | sin esquema, vivos compitiendo, recargado |
| abrigo rojo=100% | 24.2 % | 0.352 | 0.41 | OPEN | sin esquema, vivos compitiendo, sin dominante, temperatura mezclada |

**D. Accesorios rojos acumulados (cinturón, bolsa, bufanda, gorra): tope conjunto**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| 1 accesorio(s) rojo(s) | 7.4 % | 0.768 | 0.79 | COMPLEMENTARY | conflicto de acento |
| 2 accesorio(s) rojo(s) | 18.0 % | 0.480 | 0.55 | OPEN | sin esquema, vivos compitiendo, sin dominante |
| 3 accesorio(s) rojo(s) | 19.4 % | 0.444 | 0.52 | OPEN | sin esquema, vivos compitiendo, sin dominante, temperatura mezclada |
| 4 accesorio(s) rojo(s) | 19.4 % | 0.524 | 0.52 | OPEN | sin esquema, vivos compitiendo, sin dominante, temperatura mezclada |

### B2 — base neutra (blanco, marino, café)

Sin accesorio: antes 0.850 → ahora 0.85.

**A. Mismo acento rojo C0392B (100 % del artículo) según el rol del accesorio**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| WATCH     peso=0.10 | 0.0 % | 0.850 | 0.85 | NEUTRALS | — |
| JEWELRY   peso=0.10 | 0.0 % | 0.850 | 0.85 | NEUTRALS | — |
| GLASSES   peso=0.10 | 0.0 % | 0.850 | 0.85 | NEUTRALS | — |
| BELT      peso=0.20 | 7.4 % | 0.859 | 0.85 | NEUTRAL_ACCENT | — |
| HEADWEAR  peso=0.25 | 9.1 % | 0.864 | 0.85 | NEUTRAL_ACCENT | — |
| SCARF     peso=0.30 | 10.7 % | 0.868 | 0.85 | NEUTRAL_ACCENT | — |
| BAG       peso=0.35 | 12.3 % | 0.872 | 0.86 | NEUTRAL_ACCENT | — |
| OUTERWEAR peso=0.80 | 24.2 % | 0.904 | 0.87 | NEUTRAL_ACCENT | — |

**B. Bolsa (peso 0.35) con proporción creciente de rojo**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| bolsa rojo=0% | 0.0 % | 0.850 | 0.85 | NEUTRALS | — |
| bolsa rojo=20% | 0.0 % | 0.850 | 0.85 | NEUTRALS | — |
| bolsa rojo=40% | 4.9 % | 0.852 | 0.85 | NEUTRAL_ACCENT | — |
| bolsa rojo=50% | 6.1 % | 0.856 | 0.85 | NEUTRAL_ACCENT | — |
| bolsa rojo=60% | 7.4 % | 0.859 | 0.85 | NEUTRAL_ACCENT | — |
| bolsa rojo=70% | 8.9 % | 0.863 | 0.85 | NEUTRAL_ACCENT | — |
| bolsa rojo=80% | 10.1 % | 0.866 | 0.85 | NEUTRAL_ACCENT | — |
| bolsa rojo=100% | 12.3 % | 0.872 | 0.86 | NEUTRAL_ACCENT | — |

**C. Abrigo (peso 0.80, pieza grande, referencia) con proporción creciente de rojo**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| abrigo rojo=0% | 0.0 % | 0.850 | 0.85 | NEUTRALS | — |
| abrigo rojo=10% | 0.0 % | 0.850 | 0.85 | NEUTRALS | — |
| abrigo rojo=25% | 6.1 % | 0.856 | 0.85 | NEUTRAL_ACCENT | — |
| abrigo rojo=50% | 12.1 % | 0.872 | 0.86 | NEUTRAL_ACCENT | — |
| abrigo rojo=75% | 18.2 % | 0.888 | 0.87 | NEUTRAL_ACCENT | — |
| abrigo rojo=100% | 24.2 % | 0.904 | 0.87 | NEUTRAL_ACCENT | — |

**D. Accesorios rojos acumulados (cinturón, bolsa, bufanda, gorra): tope conjunto**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| 1 accesorio(s) rojo(s) | 7.4 % | 0.859 | 0.85 | NEUTRAL_ACCENT | — |
| 2 accesorio(s) rojo(s) | 18.0 % | 0.866 | 0.87 | NEUTRAL_ACCENT | — |
| 3 accesorio(s) rojo(s) | 19.4 % | 0.868 | 0.87 | NEUTRAL_ACCENT | — |
| 4 accesorio(s) rojo(s) | 19.4 % | 0.864 | 0.87 | NEUTRAL_ACCENT | — |

### B3 — base monocromática azul (azul claro 6F9BD6, marino vivo 1F2A5C, calzado blanco)

Sin accesorio: antes 0.880 → ahora 0.85.

**A. Mismo acento rojo C0392B (100 % del artículo) según el rol del accesorio**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| WATCH     peso=0.10 | 0.0 % | 0.880 | 0.85 | MONOCHROMATIC | tonal |
| JEWELRY   peso=0.10 | 0.0 % | 0.880 | 0.85 | MONOCHROMATIC | tonal |
| GLASSES   peso=0.10 | 0.0 % | 0.880 | 0.85 | MONOCHROMATIC | tonal |
| BELT      peso=0.20 | 7.4 % | 0.837 | 0.84 | MONOCHROMATIC | tonal |
| HEADWEAR  peso=0.25 | 9.1 % | 0.815 | 0.83 | MONOCHROMATIC | tonal |
| SCARF     peso=0.30 | 10.7 % | 0.795 | 0.82 | MONOCHROMATIC | tonal, conflicto de acento |
| BAG       peso=0.35 | 12.3 % | 0.775 | 0.81 | OPEN | sin esquema |
| OUTERWEAR peso=0.80 | 24.2 % | 0.593 | 0.73 | OPEN | sin esquema |

**B. Bolsa (peso 0.35) con proporción creciente de rojo**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| bolsa rojo=0% | 0.0 % | 0.880 | 0.85 | MONOCHROMATIC | tonal |
| bolsa rojo=20% | 0.0 % | 0.880 | 0.85 | MONOCHROMATIC | tonal |
| bolsa rojo=40% | 4.9 % | 0.869 | 0.85 | MONOCHROMATIC | tonal |
| bolsa rojo=50% | 6.1 % | 0.855 | 0.85 | MONOCHROMATIC | tonal |
| bolsa rojo=60% | 7.4 % | 0.839 | 0.84 | MONOCHROMATIC | tonal |
| bolsa rojo=70% | 8.9 % | 0.817 | 0.83 | MONOCHROMATIC | tonal |
| bolsa rojo=80% | 10.1 % | 0.803 | 0.82 | MONOCHROMATIC | tonal, conflicto de acento |
| bolsa rojo=100% | 12.3 % | 0.775 | 0.81 | OPEN | sin esquema |

**C. Abrigo (peso 0.80, pieza grande, referencia) con proporción creciente de rojo**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| abrigo rojo=0% | 0.0 % | 0.880 | 0.86 | MONOCHROMATIC | tonal |
| abrigo rojo=10% | 0.0 % | 0.880 | 0.85 | MONOCHROMATIC | tonal |
| abrigo rojo=25% | 6.1 % | 0.859 | 0.85 | MONOCHROMATIC | tonal |
| abrigo rojo=50% | 12.1 % | 0.791 | 0.81 | OPEN | sin esquema |
| abrigo rojo=75% | 18.2 % | 0.698 | 0.78 | OPEN | sin esquema |
| abrigo rojo=100% | 24.2 % | 0.593 | 0.73 | OPEN | sin esquema |

**D. Accesorios rojos acumulados (cinturón, bolsa, bufanda, gorra): tope conjunto**

| Escenario | Rojo en el conjunto (ahora) | Antes | Ahora | Esquema ahora | Hallazgos ahora |
|---|---|---|---|---|---|
| 1 accesorio(s) rojo(s) | 7.4 % | 0.837 | 0.84 | MONOCHROMATIC | tonal |
| 2 accesorio(s) rojo(s) | 18.0 % | 0.699 | 0.78 | OPEN | sin esquema |
| 3 accesorio(s) rojo(s) | 19.4 % | 0.678 | 0.77 | OPEN | sin esquema |
| 4 accesorio(s) rojo(s) | 19.4 % | 0.722 | 0.77 | OPEN | sin esquema |

## 17. Ronda R4 — estabilidad cromática y acumulación de accesorios

R4 resuelve dos observaciones que dejó R3: (1) la rueda de moda amplifica el ruido de matiz hasta 3.2×; (2) el salto 0.79 → 0.55 al pasar de uno a dos accesorios rojos. **No se rediseñó nada**: hay dos cambios de código mínimos, cada uno por una causa demostrada; donde la evidencia no justificaba tocar, se conservó y se documentó.

### 17.1 Metodología de perturbación RGB
- **23 colores** (tierra, azules, neutros y «otros»; RGB en el apéndice D), cada uno con perturbaciones de **±1, ±2, ±3 y ±5**.
- Por magnitud *m*: la **rejilla completa {−m, 0, +m}³** (26 vectores: canales independientes y simultáneos, no solo idénticos en los tres) más **40 vectores aleatorios con semilla fija** (`4242 + rgb·31 + m`). Se descartan las muestras fuera de 0–255 (por eso `0000FF` tiene menos muestras: sus canales en 0 y 255 no admiten todos los vectores). Total: 4 085 colores perturbados.
- Cada color perturbado se evalúa **en 4 contextos** (con azul `2457B5`, con naranja `E67E22`, con verde `27AE60`, y con camel `C8A06E` + negro) y se compara con el color original en el mismo contexto: más de 16 000 evaluaciones por corrida. Se registran RGB original y perturbado, L*, a*, b*, C*, matiz LCh, `wheelHue`, diferencia angular, clase cromática, esquema y compatibilidad (el CSV completo se generó en el área de trabajo de la sesión y no se versiona; es reproducible con la semilla indicada).
- Las pruebas `HarmonyStabilityTest` repiten el procedimiento (misma semilla) y fijan los umbrales medidos.
- Todo es **RGB sintético perturbado**: no son fotografías ni mediciones de C1 (para C1, ver 17.5).

### 17.2 Resultados de estabilidad (después de R4)
| Magnitud | Muestras | Δ rueda: media / p50 / p90 / p95 / p99 / máx | Cambia clase | …cromático↔no | Cambia esquema | Δ compat. máx / p95 | Δ > 0.05 | Δ > 0.10 |
|---|---|---|---|---|---|---|---|---|
| ±1 | 579 | 2.0° / 1.0° / 5.3° / 8.2° / 14.2° / 21.3° | 2.8 % | 0.5 % | 2.1 % | 0.03 / 0.01 | 0.0 % | 0.0 % |
| ±2 | 1 142 | 3.6° / 1.7° / 10.0° / 13.8° / 24.2° / 47.4° | 4.3 % | 1.6 % | 3.9 % | 0.07 / 0.01 | 0.2 % | 0.0 % |
| ±3 | 1 326 | 5.2° / 2.4° / 13.5° / 19.9° / 35.8° / 91.8° | 5.9 % | 2.3 % | 5.9 % | **0.12** / 0.02 | 0.8 % | **0.0 %** |
| ±5 | 1 414 | 9.1° / 4.0° / 23.6° / 33.1° / 67.4° / 125.1° | 8.5 % | 4.4 % | 9.7 % | **0.17** / 0.04 | 3.5 % | 0.4 % |

Antes de R4 (mismo motor de R3): Δ compatibilidad máxima ±1 0.06, ±2 0.15, **±3 0.22**, **±5 0.31**; Δ > 0.10: 0.0 / 0.0 / 0.2 / **1.7 %**. **Las columnas angulares no cambiaron: no se tocó la rueda ni las anclas.** Lo que cambió es cuánto de ese giro llega a la decisión.

**Ángulo vs decisión.** El giro angular grande (máx 125°) se concentra en neutros y casi neutros (blanco roto, gris cálido, negro azulado, chocolate), donde el matiz **no decide nada** (no forman grupo de matiz): la prueba `pert_losNeutrosNoCambianDeDecisionPorRuido` fija que, con el matiz girando > 60°, la compatibilidad se mueve ≤ 0.01 con ±3. El giro que sí llega a la decisión es el de los colores cromáticos de croma bajo y matiz entre rojo y amarillo.

Tabla por color (ΔLab = giro del matiz LCh medido; Δrueda = giro tras `wheelHue`; «antes → ahora» en la compatibilidad; «cambia clase» incluye neutro↔casi neutro, que no tiene efecto funcional):

| Grupo | Color | RGB | n | ΔLab media | Δrueda media | Δrueda p95 | Δrueda máx | Cambia clase | …cromático↔no | Cambia esquema | Δcompat. máx (antes → ahora) | Δcompat. p95 (antes → ahora) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **±3** |||||||||||||
| Tierra | Café | `6F4E37` | 57 | 4.2° | 9.8° | 24.8° | 32.1° | 21 % | 21 % | 45 % | 0.22 → **0.12** | 0.05 → 0.03 |
| Tierra | Chocolate | `3B2418` | 61 | 6.2° | 17.7° | 39.2° | 41.4° | 0 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Tierra | Camel | `C19A6B` | 64 | 2.6° | 4.6° | 9.4° | 12.1° | 0 % | 0 % | 9 % | 0.09 → **0.07** | 0.06 → 0.06 |
| Tierra | Beige | `D9C7A8` | 59 | 4.3° | 7.6° | 16.3° | 20.4° | 0 % | 0 % | 1 % | 0.06 → **0.03** | 0.00 → 0.00 |
| Tierra | Arena | `E6D2B5` | 60 | 4.3° | 7.5° | 15.7° | 21.6° | 0 % | 0 % | 0 % | 0.03 → **0.01** | 0.00 → 0.00 |
| Tierra | Caqui | `C3B091` | 62 | 4.1° | 7.2° | 15.5° | 20.3° | 0 % | 0 % | 8 % | 0.10 → **0.05** | 0.03 → 0.01 |
| Azules | Marino | `1F2A44` | 58 | 4.0° | 1.2° | 2.9° | 4.1° | 0 % | 0 % | 0 % | 0.02 → **0.02** | 0.00 → 0.00 |
| Azules | Azul eléctrico | `0000FF` | 13 | 0.0° | 0.1° | 0.3° | 0.3° | 0 % | 0 % | 0 % | 0.00 → **0.01** | 0.00 → 0.01 |
| Azules | Azul grisáceo | `7A8CA3` | 61 | 5.4° | 1.7° | 4.0° | 5.1° | 31 % | 31 % | 32 % | 0.03 → **0.03** | 0.01 → 0.01 |
| Azules | Azul pastel | `A7C7E7` | 59 | 3.8° | 1.2° | 2.5° | 3.5° | 0 % | 0 % | 1 % | 0.02 → **0.02** | 0.01 → 0.01 |
| Azules | Azul verdoso | `1F8A8A` | 63 | 2.9° | 1.1° | 2.7° | 3.3° | 0 % | 0 % | 2 % | 0.02 → **0.02** | 0.01 → 0.01 |
| Neutros | Gris cálido | `B8B09F` | 59 | 6.7° | 11.1° | 22.5° | 40.8° | 0 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Neutros | Gris frío | `8C949C` | 62 | 14.8° | 4.6° | 11.5° | 14.2° | 44 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Neutros | Gris azulado | `8A98A8` | 59 | 7.1° | 2.2° | 5.1° | 7.5° | 0 % | 0 % | 3 % | 0.01 → **0.01** | 0.00 → 0.00 |
| Neutros | Blanco roto | `F5F0E6` | 58 | 12.7° | 21.5° | 58.6° | 91.8° | 29 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Neutros | Negro azulado | `0B0F1A` | 62 | 7.4° | 2.5° | 8.3° | 13.3° | 5 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Otros | Rojo | `C0392B` | 62 | 0.9° | 0.5° | 1.2° | 1.2° | 0 % | 0 % | 0 % | 0.02 → **0.02** | 0.02 → 0.01 |
| Otros | Vino | `722F37` | 63 | 2.8° | 1.6° | 3.4° | 3.7° | 0 % | 0 % | 0 % | 0.07 → **0.08** | 0.04 → 0.02 |
| Otros | Verde salvia | `9CAF88` | 62 | 2.2° | 3.2° | 6.9° | 8.3° | 0 % | 0 % | 22 % | 0.11 → **0.04** | 0.06 → 0.03 |
| Otros | Verde oliva | `6B6B3A` | 62 | 2.3° | 3.3° | 8.3° | 8.6° | 0 % | 0 % | 3 % | 0.13 → **0.06** | 0.08 → 0.04 |
| Otros | Rosa empolvado | `D9A6A6` | 59 | 3.7° | 2.1° | 5.1° | 5.7° | 0 % | 0 % | 3 % | 0.08 → **0.03** | 0.05 → 0.02 |
| Otros | Amarillo mostaza | `E1AD01` | 43 | 0.9° | 1.6° | 3.8° | 3.9° | 0 % | 0 % | 2 % | 0.11 → **0.06** | 0.06 → 0.04 |
| Otros | Terracota | `E2725B` | 58 | 1.3° | 1.0° | 2.9° | 6.2° | 0 % | 0 % | 0 % | 0.10 → **0.07** | 0.03 → 0.03 |
| **±5** |||||||||||||
| Tierra | Café | `6F4E37` | 64 | 6.6° | 15.8° | 41.2° | 52.9° | 33 % | 33 % | 50 % | 0.31 → **0.17** | 0.12 → 0.06 |
| Tierra | Chocolate | `3B2418` | 64 | 10.3° | 25.6° | 46.5° | 56.2° | 0 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Tierra | Camel | `C19A6B` | 65 | 4.0° | 7.0° | 15.7° | 20.4° | 0 % | 0 % | 14 % | 0.16 → **0.11** | 0.07 → 0.06 |
| Tierra | Beige | `D9C7A8` | 65 | 6.6° | 11.5° | 23.6° | 35.9° | 5 % | 5 % | 14 % | 0.20 → **0.10** | 0.05 → 0.02 |
| Tierra | Arena | `E6D2B5` | 63 | 7.2° | 12.5° | 27.1° | 37.7° | 0 % | 0 % | 7 % | 0.12 → **0.07** | 0.01 → 0.01 |
| Tierra | Caqui | `C3B091` | 66 | 6.7° | 11.7° | 25.8° | 35.5° | 9 % | 9 % | 22 % | 0.26 → **0.12** | 0.10 → 0.05 |
| Azules | Marino | `1F2A44` | 65 | 6.6° | 2.3° | 6.1° | 11.5° | 0 % | 0 % | 1 % | 0.02 → **0.02** | 0.00 → 0.00 |
| Azules | Azul eléctrico | `0000FF` | 11 | 0.1° | 0.3° | 0.5° | 0.5° | 0 % | 0 % | 0 % | 0.01 → **0.01** | 0.01 → 0.01 |
| Azules | Azul grisáceo | `7A8CA3` | 65 | 8.4° | 2.6° | 5.9° | 9.1° | 42 % | 42 % | 38 % | 0.03 → **0.03** | 0.02 → 0.02 |
| Azules | Azul pastel | `A7C7E7` | 64 | 6.5° | 2.0° | 4.5° | 6.0° | 0 % | 0 % | 5 % | 0.03 → **0.03** | 0.02 → 0.02 |
| Azules | Azul verdoso | `1F8A8A` | 64 | 4.2° | 1.7° | 4.3° | 5.3° | 0 % | 0 % | 5 % | 0.03 → **0.03** | 0.02 → 0.02 |
| Neutros | Gris cálido | `B8B09F` | 65 | 13.2° | 22.0° | 56.3° | 88.3° | 2 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Neutros | Gris frío | `8C949C` | 64 | 25.6° | 8.7° | 23.6° | 34.5° | 31 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Neutros | Gris azulado | `8A98A8` | 64 | 11.6° | 3.6° | 8.1° | 12.8° | 2 % | 2 % | 12 % | 0.02 → **0.02** | 0.01 → 0.01 |
| Neutros | Blanco roto | `F5F0E6` | 66 | 23.0° | 40.9° | 124.9° | 125.1° | 32 % | 0 % | 0 % | 0.00 → **0.00** | 0.00 → 0.00 |
| Neutros | Negro azulado | `0B0F1A` | 64 | 20.1° | 10.1° | 30.8° | 53.4° | 25 % | 0 % | 0 % | 0.06 → **0.06** | 0.00 → 0.00 |
| Otros | Rojo | `C0392B` | 64 | 1.4° | 0.8° | 2.0° | 2.5° | 0 % | 0 % | 0 % | 0.04 → **0.03** | 0.02 → 0.02 |
| Otros | Vino | `722F37` | 66 | 4.2° | 2.4° | 5.6° | 6.2° | 6 % | 6 % | 3 % | 0.17 → **0.17** | 0.08 → 0.08 |
| Otros | Verde salvia | `9CAF88` | 65 | 3.3° | 4.8° | 12.0° | 14.2° | 0 % | 0 % | 23 % | 0.20 → **0.06** | 0.10 → 0.05 |
| Otros | Verde oliva | `6B6B3A` | 66 | 3.4° | 4.9° | 13.8° | 15.5° | 0 % | 0 % | 6 % | 0.22 → **0.10** | 0.10 → 0.07 |
| Otros | Rosa empolvado | `D9A6A6` | 65 | 5.9° | 3.4° | 8.3° | 10.1° | 0 % | 0 % | 7 % | 0.14 → **0.06** | 0.06 → 0.04 |
| Otros | Amarillo mostaza | `E1AD01` | 43 | 1.4° | 2.4° | 6.3° | 6.5° | 0 % | 0 % | 4 % | 0.18 → **0.09** | 0.09 → 0.06 |
| Otros | Terracota | `E2725B` | 66 | 2.1° | 2.5° | 10.9° | 13.5° | 0 % | 0 % | 0 % | 0.21 → **0.15** | 0.10 → 0.07 |

### 17.3 Sectores cromáticos sensibles y causa matemática
1. **Tramo rojo → naranja de la rueda (matiz Lab 40°–60°): pendiente 3.0.** Las anclas ponen 20° de matiz Lab en 60° de rueda; ahí caen los cafés, chocolates, terracotas y el camel. 1° en Lab son 3° en la rueda.
2. **Croma bajo (C* ≈ 15–30).** El ruido de matiz es ≈ ε/C*: con ±3 por canal, ε ≈ 1.9 unidades a*b* y el café (C* 22) gira ±5° en Lab (≈ ±15° en la rueda); un rojo (C* 66) gira ±1°.
3. **Frontera de clase.** Café (C* 22.0 frente a un umbral de 24.3), vino (31.9 frente a 28), azul grisáceo (14.3 frente a 15) y caqui están a ≤ 3 de su umbral: una variación pequeña los pasa de «silencioso» a «cromático». La transición ya era gradual (R3); es la fuente del salto café + verde de 0.22.
4. **Tramo vecinos → sin esquema (70°–90°).** La cifra de una pareja caía 0.53 en 20° (0.027 por grado): mostaza + verde, oliva + naranja y salvia + azul cambiaban 0.11–0.13 con solo 4°–8° de giro.

La causa **no** es LCh (el matiz medido es estable: ΔLab medio 4.7° con ±3 incluso en los colores problemáticos), ni la interpolación (lineal y continua), ni una ancla concreta: es la combinación **pendiente de la rueda × ruido de matiz de croma bajo × pendiente de la cifra de la pareja**. Por eso no se tocaron las anclas ni se retiró la rueda.

### 17.4 Correcciones de estabilidad (dos, mínimas)
| | Problema reproducido | Causa | Cambio mínimo | Justificación | Antes → después |
|---|---|---|---|---|---|
| **W1** | mostaza/oliva/salvia/rosa: con 4°–8° de giro la cifra se movía 0.11–0.22 | transición vecinos → abierto de 20° (0.027 por grado) | `neighbourliness`: transición de **40°** (plena ≤ 60°, nula ≥ 100°), mismo centro (80°). La etiqueta `ANALOGOUS` sigue en 70° | pendiente a la mitad; no mueve ningún caso clásico (vecinos ≤ 50°; no vecinos ≥ 119°) | Δ > 0.10 con ±5: salvia 3.5→0 %, mostaza 5.2→0 %, oliva 5.3→4.2 % |
| **W2** | café + verde: 0.88 ↔ 0.66 con ±3 | `soft()` escalaba el recorte con la viveza **media**: un color apagado cuya medición oscila entre «neutro» y «cromático» pasaba de «acento» a «competidor» | la viveza de `soft()` es la del **segundo color más intenso** (en un par, el menos vivo) | competir requiere dos colores vivos; es el mismo criterio que ya usa `VIVID_CLASH` | café ±3: máx 0.22→0.12, Δ>0.10 2.2→0.4 %; todos ±3: máx 0.22→0.12; ±5: 0.31→0.17 |

Efecto sobre los 12 casos obligatorios: sin cambios de esquema; una sola cifra cambia (rosa pastel + azul pastel 0.77 → 0.78). Los 395 tests anteriores pasan sin modificación.

**Cambios de clasificación que siguen ocurriendo** (después de R4):

| Color | Clase original → perturbada | Muestras (≈ de 4 contextos) | Ejemplo RGB | ¿Funcional? |
|---|---|---|---|---|
| Gris frío | NEAR_NEUTRAL → NEUTRAL | 73 | 8C949C → 8B959B | no: ambos son «silenciosos» (no forman matiz) |
| Azul grisáceo | NEAR_NEUTRAL → CHROMATIC | 63 | 7A8CA3 → 798BA4 | sí: entra/sale del cómputo cromático (con transición gradual) |
| Blanco roto | NEAR_NEUTRAL → NEUTRAL | 55 | F5F0E6 → F4EFE6 | no: ambos son «silenciosos» (no forman matiz) |
| Café | NEAR_NEUTRAL → CHROMATIC | 37 | 6F4E37 → 714C35 | sí: entra/sale del cómputo cromático (con transición gradual) |
| Negro azulado | NEAR_NEUTRAL → NEUTRAL | 20 | 0B0F1A → 0D1118 | no: ambos son «silenciosos» (no forman matiz) |
| Caqui | NEAR_NEUTRAL → CHROMATIC | 6 | C3B091 → BEB58C | sí: entra/sale del cómputo cromático (con transición gradual) |
| Vino | CHROMATIC → NEAR_NEUTRAL | 4 | 722F37 → 6D3437 | sí: entra/sale del cómputo cromático (con transición gradual) |
| Beige | NEAR_NEUTRAL → CHROMATIC | 3 | D9C7A8 → D9CCA3 | sí: entra/sale del cómputo cromático (con transición gradual) |
| Gris cálido | NEAR_NEUTRAL → NEUTRAL | 1 | B8B09F → B3ABA4 | no: ambos son «silenciosos» (no forman matiz) |
| Gris azulado | NEAR_NEUTRAL → CHROMATIC | 1 | 8A98A8 → 8593AD | sí: entra/sale del cómputo cromático (con transición gradual) |

**Mayores variaciones de compatibilidad que quedan** (después de R4):

| Color | Perturbación | Pareja | Esquema | Compat. original → perturbada | Δ |
|---|---|---|---|---|---|
| Café | ±5 (6F4E37 → 6F5332) | verde 27AE60 | NEUTRAL_ACCENT → OPEN | 0.880 → 0.710 | 0.17 |
| Vino | ±5 (722F37 → 6D343C) | camel C8A06E+negro | OPEN → NEUTRAL_ACCENT | 0.650 → 0.820 | 0.17 |
| Terracota | ±5 (E2725B → DD7756) | azul 2457B5 | OPEN → OPEN | 0.560 → 0.710 | 0.15 |
| Café | ±3 (6F4E37 → 725134) | verde 27AE60 | NEUTRAL_ACCENT → OPEN | 0.880 → 0.760 | 0.12 |
| Caqui | ±5 (C3B091 → BEB58C) | azul 2457B5 | NEUTRAL_ACCENT → OPEN | 0.890 → 0.770 | 0.12 |
| Vino | ±5 (722F37 → 6D343C) | azul 2457B5 | OPEN → OPEN | 0.680 → 0.800 | 0.12 |
| Camel | ±5 (C19A6B → C69570) | verde 27AE60 | OPEN → OPEN | 0.650 → 0.760 | 0.11 |
| Beige | ±5 (D9C7A8 → D4CCA3) | azul 2457B5 | NEUTRAL_ACCENT → OPEN | 0.890 → 0.790 | 0.10 |
| Verde oliva | ±5 (6B6B3A → 70663F) | azul 2457B5 | OPEN → OPEN | 0.670 → 0.770 | 0.10 |
| Caqui | ±5 (C3B091 → C8B08C) | verde 27AE60 | NEUTRAL_ACCENT → OPEN | 0.890 → 0.800 | 0.09 |

- Café, vino, caqui y beige junto a verde/azul son **realmente ambiguos** entre «neutro» y «color»: la clase cambia dentro de ±3 de croma de su umbral. Se conserva la lectura gradual de R3; con ±5 la cifra puede moverse hasta 0.17.
- El umbral de croma no se movió: no hay evidencia (la matriz de 36 muestras tiene 0 discrepancias) y mover un umbral para estabilizar una matriz concreta es lo que R4 prohíbe.

### 17.5 Robustez con datos de C1 (imágenes sintéticas)
Se generaron imágenes **sintéticas** de prenda (no son fotografías), se procesaron con `GarmentAnalyzer` de C1 (sin modificarlo) y la detección (`toDetection()` → `HarmonyItem.fromDetection`) se comparó con el RGB real: 16 colores × 9 condiciones × 3 conjuntos (432 comparaciones).

| Condición | n | ΔE76 del color medido: media / p95 / máx | Δ compat.: media / p95 / máx | Cambia esquema | Confianza C1 media |
|---|---|---|---|---|---|
| plana | 48 | 0.0 / 0.0 / 0.0 | 0.000 / 0.000 / 0.000 | 0.0 % | 0.88 |
| ruido σ=3 | 48 | 1.3 / 1.9 / 1.9 | 0.002 / 0.010 / 0.010 | 4.2 % | 0.94 |
| ruido σ=6 | 48 | 2.5 / 2.9 / 2.9 | 0.004 / 0.020 / 0.020 | 14.6 % | 0.93 |
| luz −15 % | 48 | 9.5 / 13.5 / 13.5 | 0.012 / 0.060 / 0.110 | 6.3 % | 0.87 |
| luz +12 % | 48 | 7.2 / 10.5 / 10.5 | 0.009 / 0.060 / 0.070 | 8.3 % | 0.81 |
| degradado de luz 0.8–1.15 | 48 | 3.3 / 4.6 / 4.6 | 0.005 / 0.020 / 0.060 | 6.3 % | 0.91 |
| sombra en un lado (0.7) | 48 | 0.0 / 0.0 / 0.0 | 0.001 / 0.010 / 0.030 | 2.1 % | 0.87 |
| ruido σ=4 + degradado | 48 | 4.0 / 5.9 / 5.9 | 0.005 / 0.040 / 0.060 | 8.3 % | 0.90 |
| rayas 75/25 con 2.º color | 48 | 0.0 / 0.0 / 0.0 | 0.010 / 0.020 / 0.020 | 0.0 % | 0.81 |

- Δ compatibilidad máxima **0.11** (vino con −15 % de luz, ΔE 6.1); p95 ≤ 0.06 en todas las condiciones. Los cambios de esquema son sobre todo `NEUTRAL_ACCENT` ↔ `NEUTRALS` en cafés/azules grisáceos (a ≤ 3 de croma del umbral) con Δ ≤ 0.07.
- **Confianza** (mismo color medido, confianza del artículo de 1.00 a 0.35): la cifra no cambia; solo se ensancha el rango (de ±0.02 a ±0.19). Por debajo de 0.35 el artículo se excluye (compuerta de validez): el esquema pasa de `COMPLEMENTARY` a `NEUTRAL_ACCENT` (límite conocido, §13).
- **Secundarios** (rayas 75/25 con un segundo color neutro): Δ ≤ 0.02 respecto de la prenda lisa.
- Las imágenes sintéticas no reproducen la dispersión de una fotografía real (fondos, texturas, balance de blancos): **sigue pendiente la validación con fotografías reales** (§15).

### 17.6 Sensibilidad y acumulación de accesorios
Escenarios A–L sobre **la misma base** (camisa azul `2457B5`, pantalón camel `C8A06E`, calzado negro `1A1A1A`; cifra base 0.85). «Pen. individuales» es la caída que provoca cada accesorio solo; «pen. conjunta», la de todos juntos:

| Escenario | Masa de accesorios | Compat. | Pen. individuales | Σ individuales | Pen. conjunta | Esquema | Hallazgos |
|---|---|---|---|---|---|---|---|
| A  sin accesorios | 0.0 % | 0.85 | — | 0.00 | 0.00 | COMPLEMENTARY | — |
| B  un cinturón rojo | 7.4 % | 0.79 | 0.06 | 0.06 | 0.06 | COMPLEMENTARY | conflicto de acento |
| C  cinturón + bolsa rojos idénticos | 18.0 % | 0.55 | 0.06+0.17 | 0.23 | 0.30 | OPEN | sin esquema, vivos compitiendo, sin dominante |
| E  cinturón rojo + bolsa verde (compiten) | 18.0 % | 0.71 | 0.06+0.14 | 0.20 | 0.14 | COMPLEMENTARY | conflicto de acento, sin dominante |
| F  cinturón camel + bolsa azul (coordinados con la ropa) | 18.0 % | 0.85 | 0.00+0.00 | 0.00 | 0.00 | COMPLEMENTARY | — |
| G  cinturón negro + bolsa gris (neutros) | 18.0 % | 0.85 | 0.00+0.00 | 0.00 | 0.00 | COMPLEMENTARY | cinturón-calzado |
| H  cinturón rojo + bolsa negra | 18.0 % | 0.83 | 0.06+0.00 | 0.06 | 0.02 | COMPLEMENTARY | — |
| I  cinturón rojo + bolsa camel (refuerza color presente) | 18.0 % | 0.83 | 0.06+0.00 | 0.06 | 0.02 | COMPLEMENTARY | — |
| K  3 conflictivos (rojo, verde, violeta) | 19.4 % | 0.75 | 0.06+0.14+0.05 | 0.25 | 0.10 | COMPLEMENTARY | conflicto de acento |
| L  4 conflictivos (+ gorra amarilla) | 16.4 % | 0.83 | 0.06+0.14+0.05+0.09 | 0.34 | 0.02 | COMPLEMENTARY | — |

Misma matriz sobre una base neutra (blanco `F5F5F5`, marino `1F2A44`, café `5C3A21`):

| Escenario | Masa de accesorios | Compat. | Pen. individuales | Σ individuales | Pen. conjunta | Esquema | Hallazgos |
|---|---|---|---|---|---|---|---|
| A  sin accesorios | 0.0 % | 0.85 | — | 0.00 | 0.00 | NEUTRALS | — |
| B  un cinturón rojo | 7.4 % | 0.85 | 0.00 | 0.00 | 0.00 | NEUTRAL_ACCENT | — |
| C  cinturón + bolsa rojos idénticos | 18.0 % | 0.87 | 0.00+-0.01 | -0.01 | -0.02 | NEUTRAL_ACCENT | — |
| E  cinturón rojo + bolsa verde (compiten) | 18.0 % | 0.85 | 0.00+-0.01 | -0.01 | 0.00 | NEUTRAL_ACCENT | — |
| F  cinturón camel + bolsa azul (coordinados con la ropa) | 18.0 % | 0.85 | 0.00+-0.01 | -0.01 | 0.00 | NEUTRAL_ACCENT | — |
| G  cinturón negro + bolsa gris (neutros) | 18.0 % | 0.85 | 0.00+0.00 | 0.00 | 0.00 | NEUTRALS | — |
| H  cinturón rojo + bolsa negra | 18.0 % | 0.85 | 0.00+0.00 | 0.00 | 0.00 | NEUTRAL_ACCENT | — |
| I  cinturón rojo + bolsa camel (refuerza color presente) | 18.0 % | 0.85 | 0.00+-0.01 | -0.01 | 0.00 | NEUTRAL_ACCENT | misma temperatura |
| K  3 conflictivos (rojo, verde, violeta) | 19.4 % | 0.82 | 0.00+-0.01+0.00 | -0.01 | 0.03 | NEUTRAL_ACCENT | — |
| L  4 conflictivos (+ gorra amarilla) | 16.4 % | 0.85 | 0.00+-0.01+0.00+0.00 | -0.01 | 0.00 | NEUTRAL_ACCENT | — |

**Hallazgos**
1. **Repetición vs competencia.** El motor suma la **masa** de un color en todos los artículos que lo llevan y evalúa **un** grupo cromático: dos accesorios rojos son un solo conflicto, de masa doble. `acum_repetirUnAcentoNoEsUnSegundoConflicto` lo fija: la misma masa roja en cinturón + gorra y en bolsa + reloj (0.45 de peso de rol en ambos) puntúa igual (±0.01), y dos cinturones valen lo mismo que cuatro relojes.
2. **Coordinados y neutros no se penalizan** (F, G, J: 0.85; H, I: 0.83 por el único cinturón rojo). Repetir un color ya presente en la ropa (cinturón y bolsa camel con pantalón camel; bufanda azul con camisa azul) no resta.
3. **Por qué 0.79 → 0.55 (B → C) está justificado.** Con un cinturón, el rojo es el 7.4 % del conjunto. Con cinturón y bolsa es el **18 %**: ya no es un acento, es un tercer color con peso propio junto al azul (33 %) y al camel (33 %). Desglose medido (copia de trabajo del motor con trazas, sin tocar el código de producción): recorte por falta de esquema −0.162 (tres matices a 87°/239°/358°), competencia entre vivos azul–rojo (119°, no opuestos) −0.060, sin dominante (nadie supera 45 %) −0.054, mezcla cálido-frío sin esquema −0.023, contraste medio +0.02 → 0.55. **La cifra depende de la masa roja y no del número de artículos:** una bolsa roja sola (12.3 %) da 0.68; cinturón + bolsa (18 %), 0.55; un abrigo rojo (24 %), 0.41. Pendiente medida ≈ −0.02 por punto porcentual entre 7 % y 18 %. Es proporcional al peso visual y continua; no hay un umbral artificial.
4. **¿Hay penalización duplicada?** Cada término mide una propiedad distinta (ajuste al esquema, competencia de intensidad entre los dos vivos, ausencia de dominante, mezcla de temperatura); ninguno cuenta dos veces el mismo hecho. El único acoplamiento es que la mezcla de temperatura solo pesa cuando ya falta un esquema (`openness`): es una regla de «sin esquema que lo justifique», no una duplicación. Por eso no se cambió. Lo que sí es discutible es la **magnitud** (≈ −0.3 en total): una decisión estética pendiente de validar con personas, no un defecto de conteo.
5. **Por encima del tope conjunto (0.6) la cifra puede *subir* al añadir accesorios conflictivos.** Medido sobre 6 400 pasos aleatorios (accesorios de colores conflictivos sobre 4 bases): **por debajo del tope, 4 138 pasos con 23 subidas > 0.02 y la mayor de +0.020; por encima del tope, 25 % de los pasos suben más de 0.02, hasta +0.14 (y bajan hasta −0.26).** Causa: el tope reparte un presupuesto fijo de masa (3 a 6 accesorios idénticos pesan lo mismo, 19.4 %: `acum_elTopeSeMantiene`); al añadir uno, los anteriores se diluyen y cada color queda entre 3 % y 7 %, donde el desvanecimiento del 4 %–7 % reduce su influencia. Ejemplo: 3 conflictivos (rojo, verde, violeta) 0.75; 4 (con gorra amarilla) 0.83, porque el cinturón rojo cae bajo el 4 % y sale del cómputo. **R5 corrigió la parte de elegibilidad (ver §18); lo que queda es el reparto del tope.** En R4 no se corrigió: acumular la masa de acentos en la rampa (probado y revertido en R4) no redujo las subidas (9.2 % → 9.6 % de los pasos); el único remedio efectivo sería quitar el desvanecimiento del 4 % (reabre la discontinuidad que corrigió R3) o cambiar el tope (fuera del alcance). Se fijó el alcance medido en una prueba (`acum_sobreElTopeElReparto_esUnaLimitacionAcotada`) y queda como limitación declarada y como tema de C5.
6. **Sin saltos por umbrales:** la curva de la bolsa por proporción de rojo baja como máximo 0.04 por paso del 5 % y no sube (`acum_curvaPorProporcionYPorDistanciaCromatica`); un color recién por encima del 4 % entra con influencia 0.
7. **Roles:** reloj, joyería y lentes (0.10) no cambian nada con ningún color; cinturón 0.79, gorra 0.75, bufanda 0.72, bolsa 0.68, abrigo 0.41 (rojo sobre la base complementaria). Sin bonos por etiqueta: ningún conjunto de accesorios sube la base complementaria por encima de su cifra ni la neutra por encima de +0.03 (`acum_sinBonosPorEtiqueta`, 300 combinaciones).
8. **Explicaciones:** `VIVID_CLASH` ahora nombra los colores que compiten («Hay 2 colores muy vivos compitiendo (azul, rojo); …»); antes decía solo «2 colores» y no se sabía cuáles. `acum_lasExplicacionesCoincidenConElResultado` lo verifica.

### 17.7 Justificación de los parámetros finales (R4)
| Parámetro | Valor | Qué cambió | Evidencia |
|---|---|---|---|
| Transición vecinos → abierto | 40° (60°–100°) | antes 20° (70°–90°) | pendiente de la cifra 0.027 → 0.013 por grado; en mostaza, oliva, salvia y rosa desaparece Δ > 0.10 |
| Viveza del recorte (`soft`) | 2.º color más intenso | antes: media ponderada | café ±3: 0.22 → 0.12; mismo criterio que `VIVID_CLASH` |
| Umbrales de croma 5 / 15 / 22 / 28 | sin cambios | — | matriz de 36 muestras con 0 discrepancias; sin evidencia para moverlos |
| Anclas de la rueda | sin cambios | — | recalculadas con `ColorLab` en cada corrida; mover una para estabilizar una matriz está prohibido |
| Tope conjunto 0.6, umbral 4 %, desvanecimiento 4 %–7 % | sin cambios | — | ver 17.6.5 |

### 17.8 Limitaciones (R4)
- La posición en la rueda de colores de croma bajo (< 30) entre rojo y amarillo tiene una incertidumbre de ±10°–15° con ±3 por canal; la decisión se amortigua pero no se elimina (Δ hasta 0.12 con ±3 y 0.17 con ±5).
- Los colores a ≤ 3 de su umbral de croma (café, vino, azul grisáceo, caqui, beige) cambian de esquema con frecuencia (37 % de las muestras sintéticas de café); la cifra se mueve ≤ 0.07 en C1 sintético.
- Por encima del tope de accesorios, añadir un accesorio conflictivo puede subir la cifra hasta +0.14.
- Las pruebas con datos de C1 usan imágenes sintéticas, no fotografías.
- Lo estético (magnitud de la penalización de un acento, bono +0.03, política de confianza) sigue sin validar con personas.

### 17.9 Riesgos residuales (R4)
Fotografías reales (dispersión de matiz mayor que ±3 por canal), validación estética con personas, tope de accesorios con 4 o más accesorios en la vida real, rendimiento en teléfono (no medido) y los puntos de 17.8. Ninguno es un defecto de determinismo, de independencia del generador ni de contratos públicos.

## Apéndice D — Colores de la matriz de perturbación (RGB)
Tierra: Café `6F4E37`, Chocolate `3B2418`, Camel `C19A6B`, Beige `D9C7A8`, Arena `E6D2B5`, Caqui `C3B091`. Azules: Marino `1F2A44`, Azul eléctrico `0000FF`, Azul grisáceo `7A8CA3`, Azul pastel `A7C7E7`, Azul verdoso `1F8A8A`. Neutros: Gris cálido `B8B09F`, Gris frío `8C949C`, Gris azulado `8A98A8`, Blanco roto `F5F0E6`, Negro azulado `0B0F1A`. Otros: Rojo `C0392B`, Vino `722F37`, Verde salvia `9CAF88`, Verde oliva `6B6B3A`, Rosa empolvado `D9A6A6`, Amarillo mostaza `E1AD01`, Terracota `E2725B`.

## 18. Ronda R5 — elegibilidad estable bajo el tope de accesorios

**Objetivo único:** resolver o justificar la anomalía «por encima del tope conjunto (0.6) añadir un accesorio conflictivo puede subir la cifra». Sin rediseño: no se tocó la rueda, los umbrales de croma, C1 ni el generador. **Resultado: se corrigió el defecto de elegibilidad (exclusiones inducidas por el tope); queda una consecuencia matemática del tope que se demuestra y se mide, no se declara resuelta.**

### 18.1 Reproducción (misma base: camisa azul `2457B5`, pantalón camel `C8A06E`, calzado negro; solo cambian los accesorios)
Cinturón rojo, bolsa verde, bufanda violeta y gorra amarilla, en ese orden. Peso sin tope = rol × proporción; «tras tope» = × 0.6/Σ roles cuando Σ > 0.6; «% del total» = parte del conjunto tras el tope.

| Accesorios | Σ roles | Factor del tope | Cinturón rojo: tras tope / % total / influencia | Cifra (R4) |
|---|---|---|---|---|
| 1 | 0.20 | 1.00 | 0.200 / 7.4 % / 1.00 | 0.79 |
| 2 | 0.55 | 1.00 | 0.200 / 6.6 % / 0.85 | 0.71 |
| 3 | 0.85 | 0.706 | 0.141 / 4.6 % / 0.18 | 0.75 |
| 4 | 1.10 | 0.545 | 0.109 / **3.5 % / 0 → DISCARDED (BELOW_MIN_WEIGHT)** | **0.83** |

Con 4 accesorios, **quitar** cualquiera de los cuatro **bajaba** la cifra (contribución de cada uno +0.02 … +0.08): cada accesorio «mejoraba» el conjunto. Con tres cinturones rojos y tres accesorios neutros el cinturón se descartaba y la cifra volvía a 0.85. Trazas completas por artículo (peso original, tras tope, % , influencia, estado, motivo, contribución): `r5_diag_antes.txt` / `r5_diag_despues.txt` en el área de trabajo; no se versionan.

### 18.2 Causas, analizadas por separado (variantes en una copia del motor, sin tocar producción)
Muestra reproducible de **6 400 pasos** (4 bases × 400 secuencias de 1–4 accesorios de colores conflictivos, semilla 77; el accesorio «conflictivo» es el que, solo, resta ≥ 0.03):

| Variante | Subidas > 0.02 | Mayor subida | Subidas «artificiales» | Pasos con exclusión nueva |
|---|---|---|---|---|
| R4 (tope proporcional + elegibilidad sobre peso con tope) | 576 (9.0 %) | +0.14 | 157 | 20 (10 con subida) |
| A. sin tope (solo diagnóstico, no es una opción) | 130 (2.0 %) | +0.05 | 12 | 0 |
| C. elegibilidad sin tope (sin desvanecimiento por reparto) | 440 (6.9 %) | +0.13 | 138 | **0** |
| D. sin umbral del 4 % ni desvanecimiento | 430 (6.7 %) | +0.13 | — | 0 |
| E. tope por prioridad de peso de rol (lo ligero se descarta) | 165 (2.6 %) | **+0.18** | 33 | 0 con elegibilidad estable (314 sin ella) |

Conclusión por causa:
- **A. Tope.** Es la causa mayor: sin tope las subidas bajan de 576 a 130. Bajo el tope (Σ roles ≤ 0.6) no hay redistribución: 4 138 pasos, 23 subidas, mayor +0.020 (igual antes y después de R5).
- **B. Redistribución.** Al añadir un accesorio, los anteriores se multiplican por S/(S + w) y el nuevo recibe 0.6·w/(S + w): la masa total de accesorios no cambia, se **reparte**.
- **C/D/E/F. Umbral del 4 %, desvanecimiento y exclusión.** **Defecto de implementación:** el 4 % y el desvanecimiento hasta el 7 % se medían sobre el peso **ya repartido por el tope**, de modo que un accesorio más empujaba a otro bajo el 4 % (el cinturón de arriba) y lo sacaba del cálculo, y reducía la influencia de los que quedaban en 4 %–7 %. Eso es lo que producía la «mejora por expulsión». Afectaba a 20 de 6 400 pasos con exclusión directa y a unas 136 subidas más por pérdida de influencia.
- **G. Competencia cromática.** No es la causa: las penalizaciones por competencia se evalúan sobre las masas que entran; solo reflejan el reparto.
- **H. Orden de entrada.** No influye: el motor ordena de forma canónica y las pruebas barajan 100 veces (`independienteDelOrden_conSeisAccesoriosSobreElTope`).

### 18.3 Alternativas evaluadas
| | Fórmula | Ventajas | Desventajas / casos límite | Resultado en los escenarios | Contratos | Complejidad |
|---|---|---|---|---|---|---|
| **A. Tope proporcional global** (R4) | peso' = peso · 0.6/Σ, elegibilidad sobre peso' | sencillo, conserva la importancia relativa | elegibilidad inestable: más accesorios ⇒ pesos menores ⇒ exclusiones | 576 subidas, +0.14, 20 exclusiones inducidas | sin cambios | mínima |
| **B. Elegibilidad previa y estable** (elegida) | peso' = peso · 0.6/Σ para el puntaje; elegibilidad e influencia sobre `peso/Σpeso sin tope` | conserva el tope, la importancia relativa y el resultado bajo el tope (idéntico); elimina las exclusiones inducidas; trazable | no elimina el reparto de masa del tope | 440 subidas (6.9 %), +0.13, **0 exclusiones inducidas**; escenarios A–L iguales salvo L (0.83 → 0.80) | sin cambios | ~10 líneas |
| **C. Contribución marginal acotada** | compat = base + Σ(compat(base + i) − base), piso 0 | monótona por construcción (0 subidas, máx +0.010) | pierde las interacciones entre colores (rojo + verde compiten entre sí) y no aplica el tope: difiere del motor hasta 0.33 (media 0.017; > 0.10 en 3.5 % de los pasos); cinturón + bolsa rojos 0.62 frente a 0.55 | descarta la lógica de masa conjunta que justificó R4 | cambia el significado de la cifra | alta (n + 1 evaluaciones) |
| E. Tope por prioridad (variante de A, medida) | los de mayor rol llenan 0.6; el resto 0 | concentra la masa (menos subidas: 2.6 %) | los accesorios ligeros pierden todo el peso (cambia la importancia relativa), mayor subida +0.18 | peor máximo | exclusiones nuevas | media |

Se eligió **B**: es la única que corrige el defecto sin cambiar la semántica cromática ni el contrato, y no cambia nada bajo el tope. No se eligió por suavidad de curvas (E es más suave en conteo y peor en el máximo).

### 18.4 Fórmula final
- Peso sin tope de un color: `raw(c) = rol(milésimas) · proporción(c)`; `rawTotal = Σ raw` de todos los artículos válidos; `gate(rgb) = Σ raw de ese RGB / rawTotal` (mismo RGB sumado entre artículos).
- **Elegibilidad:** un color entra si `gate ≥ 4 %`; si no, se descarta con `BELOW_MIN_WEIGHT` (el artículo se excluye solo si todos sus colores se descartan).
- **Desvanecimiento:** influencia `= ramp(gate; 4 %, 7 %)` (0 en 4 %, 1 desde 7 %), multiplica la masa del color.
- **Masa que entra al puntaje (sin cambios):** `units = raw · min(1, 0.6/Σ roles de accesorios)`; todos los repartos, rampas de acento, neutros y contraste siguen usando esa masa con tope.
- Con Σ roles de accesorios ≤ 0.6 el factor del tope es 1 y `gate` coincide con la parte del conjunto: el resultado es idéntico al de R4. Es lo que verifican las 416 pruebas anteriores, sin modificar ninguna.
- Trazabilidad: `originalWeight` = raw, `effectiveWeight` = masa con tope (0 si se descarta), `status/reason` por color y por artículo.

### 18.5 Resultados antes / después (motor real, misma muestra de 6 400 pasos)
| | R4 | R5 |
|---|---|---|
| Subidas > 0.02 | 576 (9.0 %) | **440 (6.9 %)** |
| Bajadas > 0.02 | 1 348 | 1 420 |
| Mayor subida / mayor bajada | +0.14 / −0.26 | +0.13 / −0.26 |
| Subidas «artificiales» (nuevo accesorio que solo resta ≥ 0.03) | 157 | 138 |
| Pasos con exclusión provocada por añadir un accesorio | 20 (10 con subida) | **0** |
| Bajo el tope: subidas / mayor | 23 / +0.020 | 23 / +0.020 |
Escenarios de 18.1: 0.85 · 0.79 · 0.71 · 0.75 · **0.80** (antes 0.83). Cuatro rojos 0.52, tres rojos 0.52, dos 0.55: no mejoran al repetir. Cinturón rojo con 3 neutros: 0.85; el cinturón queda `USED` (trazable), pero con el tope su masa es 3.5 % del conjunto y la rampa de acento (4 %–30 %) le da influencia 0, así que su efecto sigue siendo nulo: **la exclusión formal desapareció, la dilución por el tope no** (ver 18.6). Escenarios A–L de R4: idénticos excepto L.

### 18.6 Lo que queda: reparto de masa bajo un presupuesto fijo (limitación acotada, no resuelta)
Siguen existiendo 440 subidas, hasta +0.13. Sin tope serían 130 (+0.05), así que ≈ 310 se deben al tope. **Demostración de que es consecuencia del tope y no de un error de conteo:** sea Σ roles = S > 0.6, masas `m_i = 0.6·w_i/S`. Al añadir un accesorio de peso `w`, cada masa anterior se multiplica por `S/(S+w)` y la nueva recibe `0.6·w/(S+w)`; la masa total no cambia. La penalización de un acento crece con su masa (rampa 4 %–30 %, convexa cerca del umbral), así que la penalización total `P = Σ f(m_c)` cambia en `f(m_nuevo) − Σ[f(m_c) − f(m_c·S/(S+w))]`. Si la masa que ceden los anteriores vale más que lo que aporta el nuevo (porque f es convexa: repartir una masa fija entre más matices la reduce), `P` baja y la cifra sube. Ejemplo reproducible (K → L): cinturón rojo 4.6 %, bolsa verde 8.0 %, bufanda violeta 6.8 % (cifra 0.75) pasan a 3.5 %, 6.2 % y 5.3 % al añadir la gorra amarilla (4.4 %): la cifra sube a 0.80.

Esto **no es una exclusión ni una bonificación por etiqueta**, pero **tampoco es una proporcionalidad completa** con la masa cromática real. Por eso no cumple por entero el criterio 3 de cierre. Decisiones posibles (no tomadas; requieren aprobación):
1. aceptarla como propiedad del presupuesto fijo, ya acotada por prueba (6.9 % de pasos, ≤ +0.13);
2. cambiar la semántica del tope (por ejemplo, por prioridad: la medida E sube el máximo a +0.18 y borra los accesorios ligeros);
3. tratarla en C5 con el uso real del generador.

### 18.7 Pruebas (`HarmonyCapEligibilityTest`, 15)
Uno a cuatro accesorios conflictivos y que el cuarto no expulse al cinturón; zonas < 4 %, 4 %–7 % y ≥ 7 %; elegibilidad independiente de los demás accesorios; suma de roles inferior, igual y superior al tope (0.45, 0.60, 0.90); seis accesorios; colores repetidos; coordinados; neutros en cuatro bases; pesos distintos; varios del mismo rol; exclusiones trazables; independencia del orden (100 mezclas); determinismo; y la muestra de 6 400 pasos (0 exclusiones inducidas; bajo el tope ≤ +0.020; alcance medido ≤ 7.5 %, ≤ +0.135, ≥ −0.27).
Se ejecutaron en JVM (`:core:model:test`: **431 pruebas, 0 fallas**; `:core:data:testDebugUnitTest`: **23, 0 fallas**; `:app:assembleDebug` correcto, sin caché). No hay validación en dispositivo.

### 18.8 Riesgos residuales
Reparto de masa bajo el tope (18.6); el umbral de 0.35 de confianza del artículo; ruido de matiz en croma bajo (§17); estética sin validar con personas; fotografías reales y dispositivo pendientes.

## 19. Cierre y congelación técnica

**Estado: C2 CERRADA Y CONGELADA TÉCNICAMENTE.**

> La redistribución de masa cromática derivada del tope de accesorios de 0.6 puede producir variaciones de compatibilidad cuando se añaden nuevos accesorios. La elegibilidad previa al tope de R5 elimina las exclusiones artificiales inducidas por redistribución, pero no elimina todos los efectos no lineales de la ponderación. Esta limitación se acepta para el cierre técnico de C2 y se evaluará en C5 con datos del generador y outfits reales. No se autoriza modificar la fórmula de C2 durante C3.

**La limitación no desapareció:** con la muestra reproducible de R5 (6 400 pasos) quedan 440 subidas > 0.02 (6.9 %), la mayor de +0.13; bajo el tope, 23 y +0.020; 0 exclusiones inducidas. Decisión sobre R5: la elegibilidad medida sobre el peso sin tope y el tope proporcional de 0.6 se aceptan; no se vuelve a experimentar con el tope ni se introduce otra alternativa.

### 19.1 Auditoría final (sobre el estado actual, sin modificar el motor)
| # | Control | Resultado | Evidencia |
|---|---|---|---|
| 1 | La fórmula R5 está implementada | Sí | `rawTotal`/`gateShare` en `evaluate`; `gate` en `analyze` (inspección de código y §18.4) |
| 2 | Las pruebas de R5 ejercitan el motor de producción | Sí | `HarmonyCapEligibilityTest` llama a `ColorHarmonyEngine.evaluate` |
| 3 | Sin mocks que oculten el comportamiento | Sí | ningún uso de mockk/mockito en `.../color/` (búsqueda) |
| 4 | Determinista | Sí | 200 mezclas + repetición idénticas (sondeo) y pruebas |
| 5 | El orden de entrada no cambia el resultado | Sí | ídem; `independienteDelOrden_conSeisAccesoriosSobreElTope` (100 mezclas) |
| 6 | Ningún id duplicado se acepta en silencio | Sí | todos los que comparten id quedan `EXCLUDED/DUPLICATE_ID` y se declaran en «faltan» |
| 7 | NaN, negativos, infinitos y confianza inválida | Sí | `share` NaN/−1/+∞ → `INVALID_SHARE`; confianza NaN/1.5/−0.2 → `INVALID_CONFIDENCE`; < 0.35 → `LOW_CONFIDENCE`; sin colores → `NO_COLOR` |
| 8 | Exclusiones con motivo explícito | Sí | `ItemTrace.reason` / `ColorTrace.reason`; prueba `exclusionesTrazables` |
| 9 | Confianza y evaluabilidad reflejadas | Sí | confianza < 0.5 sin cifra; 0.5–0.75 parcial/provisional; ≥ 0.75 y completo = FULL (sondeo y pruebas) |
| 10 | Declarado por la persona vs medición | Sí | `ColorOrigin` (confirmado manda; declarado y sugerido no se mezclan con mediciones); pruebas `i03_*` |
| 11 | Accesorios repetidos coherentes | Sí | masa conjunta por color; 2 cinturones rojos 0.65, 1 bolsa roja 0.68 |
| 12 | Neutros sin armonías cromáticas falsas | Sí | blanco/negro/gris = `NEUTRALS` 0.85 |
| 13 | Independencia del generador | Sí | `HarmonyIndependenceTest` y búsqueda: sin referencias a `ColorHarmonyEngine`/`HarmonyInputs` fuera de `color/` |
| 14 | C1 conserva sus hashes | Sí | `ColorMetrics`, `ColorDetectionRules`, `GarmentAnalyzer`, Room y migraciones sin cambios desde el inicio de R4 |
| 15 | Sin dependencias nuevas | Sí | `core:model` solo usa `kotlinx.serialization.json`; sin cambios en `gradle`/`toml` |
No se encontró ningún defecto crítico. La auditoría no modificó código.

### 19.2 Referencia de la fórmula y parámetros (valores del código)
- **Peso de rol:** parte superior 1.0, parte inferior 1.0, prenda completa 1.6, capa exterior 0.8, calzado 0.5; accesorios: bolsa 0.35, bufanda 0.30, gorra/sombrero 0.25, cinturón 0.20, reloj 0.10, joyería 0.10, lentes 0.10; color suelto 1.0.
- **Peso de un color:** `rol × proporción` (proporciones normalizadas a 100 % por artículo).
- **Tope de accesorios:** si Σ pesos de accesorios > 0.6, la masa de cada accesorio se multiplica por 0.6/Σ.
- **Elegibilidad (R5):** `gate = peso sin tope del color (sumado por RGB) / peso sin tope total`; entra si `gate ≥ 4 %`; influencia = rampa 4 % → 7 %.
- **Confianza:** artículo < 0.35 no se usa (`LOW_CONFIDENCE`); < 0.6 se declara «medición poco fiable»; sin cifra si la confianza del conjunto < 0.5; cifra a 0.05 si 0.5–0.75 (provisional); a 0.01 si ≥ 0.75; rango = cifra ± (0.02 + 0.28·(1 − confianza)). La confianza no cambia la compatibilidad.
- **Exclusión:** `NO_COLOR`, `INVALID_SHARE`, `INVALID_CONFIDENCE`, `DUPLICATE_ID`, `LOW_CONFIDENCE` (artículo) y `BELOW_MIN_WEIGHT` (color).
- **Neutros:** croma Lab < 5 acromático; zona casi neutra y rampas de croma ±3; ancla de la rueda: 8 matices medidos (`WHEEL_LAB` → `WHEEL_POS`).
- **Esquemas:** `COMPLEMENT_MIN` 145°, `ANALOGOUS_MAX` 70°, transición de vecinos 60°–100°, `MERGE_HUE` 20°, `TOLERANCE` 25°; grupo estructural ≥ 12 %; acento: rampa 4 % → 30 %.
- Resto de fórmulas y justificaciones: §§4–10, 17 y 18.

### 19.3 Resultados de pruebas (reproducidos sobre el estado actual, sin caché)
`:core:model:test` **431 pruebas, 0 fallas** (ColorHarmonyEngineTest 39, ColorHarmonyCorrectionsTest 62, HarmonyCalibrationTest 40, HarmonyStabilityTest 21, HarmonyCapEligibilityTest 15, HarmonyIndependenceTest 5, C1 y otros); `:core:data:testDebugUnitTest` **23, 0 fallas** (Robolectric sin red); `:app:assembleDebug` correcto (APK 28 266 256 bytes). Son pruebas JVM, Robolectric offline y compilación: **no hay validación en dispositivo**.

### 19.4 Dependencias y contratos públicos
- Dependencias: biblioteca estándar de Kotlin y los tipos de `core:model` (`ColorLab`, `NamedColors`, `Garment`, `Accessory`, `Source`). Sin Android, Compose, Room ni red.
- Contrato público congelado: `ColorHarmonyEngine.evaluate/evaluatePair/evaluateColors`; `HarmonyItem`, `WeightedColor`, `HarmonyRole`, `HarmonyResult`, `ItemTrace`, `ColorTrace`, `ExclusionReason`, `ColorOrigin`, `HarmonyType`, `HarmonyInputs`.

### 19.5 Archivos congelados (md5 al cierre)
| Archivo | md5 |
|---|---|
| `ColorDetectionRules.kt` | `c9d7e85483915e5a5e91fe93f1b538a4` |
| `ColorHarmonyEngine.kt` | `dacb3fd1ec56a5397c2e201d086faa73` |
| `ColorMetrics.kt` | `b8cf51562b77585f81a55732808ab2b4` |
| `HarmonyInputs.kt` | `7b68aea495e256d8c80267cef65c1760` |
| `HarmonyModels.kt` | `2df48a6fe1bb40c95746c26ed177f47b` |
| `ColorDetectionRulesTest.kt` | `2ea510d4bb60fb214e7255a32f620671` |
| `ColorDetectionTest.kt` | `0357b99549d6c43eddc9a32ea021c53f` |
| `ColorHarmonyCorrectionsTest.kt` | `9e059e932217fb04f02fc0fa8fe9ac10` |
| `ColorHarmonyEngineTest.kt` | `0bad7e2bfb0622d9e31ce8c1755deebd` |
| `CompatibilityContractTest.kt` | `d167f998b91ecf0168b9d532a0023e6c` |
| `HarmonyCalibrationTest.kt` | `857db930acaae421983ace45a5686191` |
| `HarmonyCapEligibilityTest.kt` | `73bbb381a314939ee9102c01a3fef57c` |
| `HarmonyIndependenceTest.kt` | `b245b329e92b4608a5dc8e9aa3378f4f` |
| `HarmonyStabilityTest.kt` | `a69bbe75f3b4be4428278fb09d649e3e` |
| `OfflineGuardTest.kt` | `aabcbf5799188eba1ba47f6bcc910cd9` |

### 19.6 Reglas de congelación y condiciones para reabrir
- **No** modificar `ColorHarmonyEngine`, `HarmonyModels` ni `HarmonyInputs`; no cambiar umbrales, pesos, la semántica de accesorios ni el contrato público; no añadir armonías; no modificar pruebas existentes salvo para reparar una falla real y justificada.
- C2 solo se reabre en una fase autorizada por la persona responsable y con evidencia de: (a) un defecto de corrección, seguridad o determinismo; (b) la evaluación de C5 con el generador y outfits reales que muestre un efecto del tope que justifique un cambio; o (c) un cambio necesario de contrato, justificado antes de tocarlo.
- Lo que sigue **pendiente y fuera del cierre técnico:** calibración estética con personas, validación con fotografías reales, validación en dispositivo y la evaluación de la limitación del tope en C5.
