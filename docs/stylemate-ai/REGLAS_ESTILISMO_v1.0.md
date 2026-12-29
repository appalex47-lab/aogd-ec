# STYLEMATE AI — Reglas de estilismo v1.0

- **Estado:** Línea base para aprobación (Fase 0)
- **Base:** [PRD_v1.0.md](PRD_v1.0.md) §7, §8, §9, §10 · [MODELO_DATOS_v1.0.md](MODELO_DATOS_v1.0.md) §7 · [UX_UI_v1.0.md](UX_UI_v1.0.md)
- **Alcance:** especificación del **motor de estilismo local y determinista**. La IA no decide ninguna regla de este documento (PRD §15.5).
- **Versión de reglas:** `rules_version = 1.0.0` (se guarda en `outfit.engine_version`)
- **Fecha:** 2026-12-12

**Advertencia de honestidad.** Estas reglas codifican convenciones de estilismo ampliamente aceptadas, no verdades universales. Todos los umbrales, pesos y tablas son **parámetros iniciales configurables** que se calibran con pruebas de estilismo y usuarios (PRD §7.7). Ninguna cifra de este documento es un resultado medido.

---

## 1. Arquitectura del motor

```
Entradas: armario disponible · contexto (ocasión, ánimo, imagen deseada, clima, experimentación, ancla)
          perfil (estilos, colores favoritos/evitados, ajuste, comodidad) · historial

  ① Filtros duros (por pieza)        → descarta piezas inválidas para este contexto
  ② Generación de candidatos          → ensambla outfits por plantillas de composición
  ③ Filtros duros (por outfit)        → descarta combinaciones prohibidas
  ④ Puntuación (8 criterios, 0–1)     → total ponderado + desglose
  ⑤ Selección diversa                 → 3–5 propuestas distintas entre sí
  ⑥ Explicación (plantilla / IA opc.) → solo sobre el outfit ya decidido
  ⑦ Revalidación final                → mismas reglas ①③ sobre el resultado final
```

Propiedades obligatorias:
- **Determinismo:** mismas entradas + misma semilla ⇒ mismo resultado. La variación entre "Regenerar" usa una semilla nueva registrada.
- **Verificabilidad:** cada exclusión y cada puntuación produce un motivo con código (`reason_code`) consultable en modo depuración.
- **Los filtros duros nunca se compensan con puntuación** (PRD §7.7).
- **La IA no entra en ①–⑤ ni ⑦.** Solo en ⑥ (opcional) y su salida se revalida contra los IDs del outfit.

## 2. Modelo de color

### 2.1 Representación
Cada color se guarda en sRGB y **CIELAB D65** (`L*`, `a*`, `b*`). Para razonar sobre armonías se deriva **LCh** (`C* = √(a²+b²)`, `h° = atan2(b,a)` en 0–360°). Se usa Lab/LCh para distancias perceptuales (ΔE 2000) y la rueda de color de matiz LCh para armonías.

### 2.2 Clasificación de cada color de prenda
En el orden siguiente (la primera regla que se cumple define la clase):

| Clase | Condición (parámetros iniciales) |
| --- | --- |
| **Negro** | `L* ≤ 18` y `C* ≤ 12` |
| **Blanco** | `L* ≥ 92` y `C* ≤ 8` |
| **Gris** | `C* ≤ 10` (entre negro y blanco) |
| **Neutro cálido** (beige, crema, camel, café claro, caqui, arena) | `C* ≤ 35`, `h° ∈ [40°, 100°]`, `L* ≥ 35` |
| **Neutro profundo** (azul marino, café oscuro, verde oliva oscuro, vino muy oscuro) | `L* ≤ 35` y `C* ≤ 40` |
| **Denim** | Prenda con material `DENIM` y `h° ∈ [250°, 290°]` — se trata como neutro-acento (ver §4.2) |
| **Cromático** | Todo lo demás |

Cada color cromático se nombra y se asigna a una **familia de matiz** (rojo, naranja, amarillo, verde, azul, morado, rosa…) por el catálogo `named_colors` (Modelo §7).

### 2.3 Atributos derivados
- **Temperatura:** cálido `h° ∈ [0°–110°] ∪ [330°–360°]`; frío `h° ∈ [150°–290°]`; ambiguo en los intervalos restantes. Los neutros son neutros térmicos.
- **Saturación (croma relativo):** `S = C* / C*max(L*, h°)` normalizada 0–1; baja `< 0.35`, media `0.35–0.65`, alta `> 0.65`.
- **Luminosidad:** oscuro `L* < 35`, medio `35–70`, claro `> 70`.
- **Intensidad visual:** `I = 0.6·S + 0.4·(|L* − 50|/50)`.

## 3. Armonía cromática (criterio de 20 %)

### 3.1 Colores considerados
Del outfit se toman los **colores dominantes de cada pieza** (primario; secundarios con peso reducido según `position`: 1.0 / 0.4 / 0.2). Se excluye el calzado y los accesorios de metal de la regla de armonía principal y se evalúan aparte (§3.5).

Se separan en **neutros** (§2.2) y **cromáticos** (acentos). La armonía se evalúa sobre los cromáticos; los neutros son comodines sujetos a reglas de contraste.

### 3.2 Reconocimiento de esquemas
Sea `H = {h₁…hₙ}` los matices de los cromáticos distintos (se fusionan colores con `Δh < 15°`).

| Esquema | Condición | Puntuación base |
| --- | --- | --- |
| **Neutros puros** | Sin cromáticos | 0.85 |
| **Neutros + 1 acento** | 1 matiz cromático | 0.95 |
| **Monocromático / tonal** | 1 matiz con ≥ 2 variaciones de `L*` (ΔL* ≥ 12) | 0.90 |
| **Análogo** | 2–3 matices dentro de 60° | 0.88 |
| **Complementario** | 2 matices a 180° ± 25° | 0.85 |
| **Complementario dividido** | 1 matiz + dos a 150°/210° ± 20° | 0.80 |
| **Triádico** | 3 matices a 120° ± 20° | 0.70 |
| **Sin esquema reconocible** | Cualquier otra combinación de ≥ 2 matices | 0.35 – ajuste por §3.3 |

Los puntos son **base**; se modifican con los ajustes de §3.3 y con el nivel de experimentación (§9).

### 3.3 Ajustes
Se suman y se acota a [0, 1]:

| Condición | Ajuste |
| --- | --- |
| ≥ 4 matices cromáticos distintos | −0.30 |
| 2 cromáticos de **alta saturación** juntos (ambos `S > 0.65`) y no complementarios | −0.20 |
| Todos los cromáticos de **alta saturación** y esquema triádico | −0.15 |
| Cromático saturado sobre neutros (acento) | +0.05 |
| Mezcla de temperatura cálida y fría en cromáticos sin neutro puente | −0.10 |
| Presencia de neutro puente (negro, blanco, gris, denim, beige) entre cromáticos | +0.05 |
| Contraste de luminosidad adecuado entre superior e inferior (§3.4) | +0.05 |
| Color en lista **AVOID** del perfil | **Filtro duro** (§6) |
| Color en lista **FAVORITE** | +0.04 por pieza, máx. +0.10 (se contabiliza en preferencias, no aquí, para no duplicar) |

### 3.4 Contraste
`ΔL*` entre la prenda superior y la inferior (o entre capa exterior y prenda interior):

| ΔL* | Lectura | Efecto |
| --- | --- | --- |
| `< 8` | Muy bajo (tonal) | Neutral; correcto en tonal intencional, penaliza −0.05 si el esquema no es tonal |
| `8 – 25` | Bajo–medio | +0.00 |
| `25 – 55` | Medio–alto | +0.05 |
| `> 55` | Muy alto | Neutral; en formal se prefiere medio; −0.05 si formalidad ≥ 4 |

El contraste prenda–calzado se evalúa en §3.5.

### 3.5 Calzado y accesorios
- **Calzado:** compatible si es **neutro** o repite un color del outfit (ΔE2000 ≤ 15) o es contraste deliberado (análogo/complementario a un acento). Calzado cromático saturado con ≥ 2 cromáticos más en el outfit: −0.15.
- **Cinturón–calzado:** si ambos son de cuero o similar, deben **coincidir en familia de color** (ΔE2000 ≤ 20), salvo que alguno sea negro/blanco con el otro de neutro formal. Si no coinciden y la formalidad ≥ 3: −0.20 (no filtro duro).
- **Metales** (relojes, joyería): preferir un solo tono de metal por outfit (plateado o dorado). Mezcla de tonos: −0.05, salvo que el estilo sea `CREATIVO`/`BOHEMIO`.
- **Bolsas/mochilas:** tratadas como pieza cromática secundaria con peso 0.5.

### 3.6 Fórmula
```
color_score = clamp( base_esquema + Σ ajustes_3.3 + ajuste_contraste_3.4 + ajuste_calzado_3.5 , 0, 1 )
```
Todos los componentes se devuelven en el desglose.

## 4. Compatibilidad de categorías y composición

### 4.1 Plantillas de composición
Un outfit es una instancia de alguna **plantilla** (las categorías no obligan a separar superior e inferior, PRD §7.6):

| Plantilla | Piezas obligatorias | Capas / complementos opcionales |
| --- | --- | --- |
| **A. Clásica** | TOP + BOTTOM + FOOTWEAR | OUTERWEAR, 0–4 ACCESORIOS |
| **B. Prenda completa** | FULL_BODY + FOOTWEAR | OUTERWEAR, 0–4 ACCESORIOS |
| **C. Capa sobre prenda completa** | FULL_BODY + OUTERWEAR + FOOTWEAR | 0–4 ACCESORIOS |
| **D. Doble capa superior** | TOP + (TOP de capa ligera: chaleco/suéter) + BOTTOM + FOOTWEAR | OUTERWEAR, ACCESORIOS |

Prendas de la subcategoría `Conjunto` o `Traje` cuentan como FULL_BODY o como pareja TOP+BOTTOM fija según el catálogo (se marcan `matches_with` en la subcategoría).

### 4.2 Reglas de compatibilidad (filtro duro de outfit)
| Código | Regla |
| --- | --- |
| C-01 | Exactamente 1 FOOTWEAR (la "falta de calzado" solo se admite si el usuario lo desactiva) |
| C-02 | No FULL_BODY junto con BOTTOM o con TOP de capa base |
| C-03 | A lo sumo 1 pieza por rol, salvo ACCESSORY (máx. 5) y capa ligera de plantilla D |
| C-04 | Máximo **1 accesorio por categoría** (no dos relojes, dos cinturones…); joyería hasta 3 piezas si el estilo lo permite |
| C-05 | **Prenda ancla** (si el usuario la fija) aparece en el outfit |
| C-06 | Una pieza de la lista de **colores evitados** en su color primario se descarta (§6) |
| C-07 | No más de 1 capa exterior |
| C-08 | `Shorts` + `OUTERWEAR` pesado (abrigo) incompatible por clima/lógica; se resuelve vía reglas de clima (§7) |
| C-09 | Estampado: no más de **2 estampados no lisos** por outfit |
| C-10 | Calzado `SANDALS` incompatible con ocasión formal ≥ 4 y con lluvia (§7), pero **no** se prohíbe en general |

### 4.3 Reglas de patrones y texturas (parte del criterio de materiales/texturas, 10 %)
- Dos estampados: deben diferir **claramente en escala** (aprox. proporción 3:1) o compartir un color; si no: −0.15. Dos estampados de la misma escala y tipo (p. ej. rayas + rayas): −0.25.
- Estampado + liso: sin penalización.
- **Texturas:** mezcla de texturas contrastadas (liso + punto grueso, cuero + algodón) suma +0.05 hasta dos contrastes; más de tres texturas muy distintas: −0.10.
- **Materiales y época:** lino/algodón ligero con lana pesada en el mismo outfit: −0.10 (el clima ajusta el resto).
- **Brillo:** `SHINY` + `SHINY`: −0.10, salvo ocasión `PARTY`/`FORMAL_EVENT` (neutral).
- Material desconocido (`NULL`) se trata como neutro: 0.6 en la subpuntuación de materiales, sin penalizar ni premiar.

## 5. Formalidad y adecuación a la ocasión (20 %) y coherencia de estilo (15 %)

### 5.1 Escala de formalidad
`1` deportivo/muy informal · `2` casual · `3` smart casual / business casual · `4` formal · `5` etiqueta.

Cada pieza tiene `formality` (usuario o IA); si es `NULL`, se **infiere** del catálogo de subcategorías (`default_formality`) y se marca como inferida. El outfit tiene una **formalidad efectiva** = mediana ponderada de sus piezas con pesos: superior/completa 1.0, inferior 1.0, calzado 0.8, capa exterior 0.7, accesorios 0.3.

### 5.2 Tabla de ocasiones
`min`/`max` definen la **banda aceptable**; fuera de `[min−1, max+1]` se aplica filtro duro; dentro de la banda ampliada pero fuera de `[min, max]` se penaliza.

| Ocasión | Banda de formalidad | Restricciones adicionales |
| --- | --- | --- |
| WORK | 3–4 | Sin shorts ni calzado deportivo/sandalias (duros si formalidad ≥ 4 pedida) |
| OFFICE | 3–4 | Mismas que WORK; se admite nivel 2 con código de vestimenta casual |
| MEETING | 3–4 | — |
| INTERVIEW | 4–4 (3 en entornos creativos) | Sin estampados llamativos; sin tenis deportivos; calzado cerrado preferido |
| DATE | 3–4 | Sin ropa deportiva (formalidad 1) |
| CASUAL_OUTING | 1–3 | — |
| DINNER | 3–4 | Sin calzado deportivo si ≥ 4 |
| PARTY | 2–4 | Mayor tolerancia a brillo, contraste y estampados |
| WEDDING | 4–5 | Sin blanco total (convención; **sugerencia**, no filtro duro), sin shorts, sin tenis deportivos |
| FORMAL_EVENT | 4–5 | Sin jeans salvo estilo declarado; sin shorts; calzado cerrado |
| TRAVEL | 1–3 | Prioriza comodidad (peso de comodidad ×1.5) |
| SPORT | 1–1 | Solo prendas con subcategoría deportiva; clima prioriza transpirabilidad |
| OUTDOOR | 1–2 | Calzado cerrado o botas; capas por clima |
| EVERYDAY | 1–3 | — |
| CUSTOM | Definida por el usuario (slider) | — |

**Ajuste por formalidad solicitada** (S-30): si el usuario mueve el control, la banda se centra en su valor ±1.

### 5.3 Puntuación de ocasión
```
ocasión_score = 1.0                                         si formalidad_efectiva ∈ [min, max]
              = 1.0 − 0.35 · distancia_a_banda               si ∈ [min−1, max+1]   (distancia en niveles)
              = descartado                                    si fuera de banda ampliada
        × factor_restricciones (cada restricción adicional incumplida: ×0.6, si es suave)
```

### 5.4 Coherencia interna de formalidad
`spread = max(formality_i) − min(formality_i)` entre piezas principales (superior, inferior, calzado, capa):

| spread | Efecto en coherencia de estilo |
| --- | --- |
| 0–1 | sin penalización |
| 2 | −0.20 |
| ≥ 3 | −0.50 (p. ej. traje con tenis deportivos) |

Se admiten **excepciones declaradas**: mezcla intencional de formal + casual (blazer + jeans + tenis blancos) se trata como **smart casual** si: el calzado es un tenis `minimalista` (no deportivo), el outfit no incluye más de 1 prenda de formalidad 4+ y el resto es ≥ 2. En ese caso `spread = 1` efectivo.

### 5.5 Coherencia de estilo (15 %)
Cada estilo del catálogo `style_definitions` define atributos típicos:

| Estilo | Formalidad típica | Rasgos favorecidos | Rasgos penalizados |
| --- | --- | --- | --- |
| CASUAL | 1–3 | Denim, punto, tenis | Sastrería rígida |
| SMART_CASUAL | 2–4 | Blazer + denim oscuro, mocasines | Deportivo |
| BUSINESS_CASUAL | 3–4 | Camisa, chinos, mocasines | Shorts, estampados gráficos |
| EJECUTIVO | 4 | Sastrería, tonos neutros profundos | Denim claro, estampados |
| FORMAL | 4–5 | Traje, calzado de vestir | Casual, deportivo |
| ELEGANTE | 3–5 | Telas con caída, líneas limpias, neutros y tonos profundos | Logos grandes, deportivo |
| MINIMALISTA | 2–4 | Neutros, ≤ 3 colores, sin estampado | Estampados, > 3 colores |
| STREETWEAR | 1–2 | Oversize, sudaderas, tenis, gráfico | Sastrería formal |
| DEPORTIVO | 1 | Técnicas, transpirables | Cuero, sastrería |
| CLÁSICO | 3–4 | Colores tradicionales, cortes regulares | Cortes extremos |
| CREATIVO | 1–4 | Mezclas de color/estampado, accesorios | — (más tolerancia) |
| ROMÁNTICO | 2–4 | Tonos suaves, telas fluidas, florales | Looks rígidos |
| URBANO | 1–3 | Oscuros, capas, botas | — |
| BOHEMIO | 1–3 | Texturas, estampados, tonos tierra | Sastrería rígida |
| CONTEMPORÁNEO | 2–4 | Siluetas actuales, mezcla de proporciones | — |

`estilo_score = max_s( afinidad(outfit, s) × peso_perfil(s) )` sobre los estilos del perfil (peso 1–5 normalizado), con `afinidad ∈ [0,1]` = fracción de piezas dentro de los rasgos favorecidos, menos penalizaciones de rasgos penalizados. Sin estilos aún evaluados, se usa el estilo implícito de la ocasión.

## 6. Filtros duros (resumen normativo)

**Por pieza (etapa ①):**
- `availability ≠ AVAILABLE` o `deleted_at IS NOT NULL` ⇒ excluida (AC-07).
- Color primario del perfil en `AVOID` ⇒ excluida.
- Formalidad fuera de banda ampliada de la ocasión (§5.2).
- Subcategoría prohibida por ocasión (§5.2) o por clima (§7).
- Estacionalidad: si la prenda tiene temporada definida que **no incluye** la temporada efectiva del clima ⇒ excluida; sin temporada definida ⇒ pasa.

**Por outfit (etapa ③):** C-01…C-10 (§4.2), formalidad (§5.2), clima (§7), ancla (C-05).

El desglose registra el código de cada exclusión para poder explicar "no pude armar outfits porque…" (UX/UI S-32 vacío).

## 7. Clima (10 %)

### 7.1 Entradas y banda de temperatura
Se usa **sensación térmica** `T_f` como referencia; si falta, `T` actual; si falta todo el clima, el criterio se omite (peso redistribuido proporcionalmente, indicado en el desglose y UX).

| Banda | `T_f` (°C) | Requerimientos |
| --- | --- | --- |
| Muy caluroso | ≥ 30 | Sin OUTERWEAR (filtro duro, excepto capa ligera si hay A/C en ocasión OFFICE con aviso); materiales ligeros preferidos; manga larga aceptada solo si ligera |
| Caluroso | 24–29 | Capa exterior opcional ligera; evitar lana y punto grueso (penalización) |
| Templado | 17–23 | Plantilla libre; sugerir capa removible si `T_min ≤ 14` |
| Fresco | 10–16 | OUTERWEAR o suéter recomendado |
| Frío | 3–9 | OUTERWEAR obligatorio (filtro duro) y capa intermedia o prenda de lana/punto; sin shorts ni sandalias |
| Muy frío | < 3 | OUTERWEAR pesado + capa intermedia obligatoria; calzado cerrado; accesorios de abrigo sugeridos |

Los valores son parámetros iniciales y se ajustan por usuario según confort declarado (`comfort_level`) con ±2 °C.

### 7.2 Variación del día
Si `T_max − T_min ≥ 10 °C`: se valora **capa removible** (+0.10 si hay OUTERWEAR/chaleco ligero cuando es opcional; si es frío por la noche y la ocasión se extiende al anochecer, es recomendada).

### 7.3 Lluvia y viento
| Condición | Regla |
| --- | --- |
| Prob. lluvia ≥ 0.5 | Calzado de ante/suede/tela o sandalias: filtro duro; gamuza y cuero claro: −0.20; recomendar chamarra impermeable si existe; aviso "lleva paraguas" |
| Prob. lluvia 0.3–0.5 | Mismas penalizaciones a la mitad; aviso opcional |
| Viento ≥ 30 km/h | Faldas/vestidos amplios y sombreros: −0.10; capa exterior recomendada si `T_f < 20` |
| Radiación solar alta / `T ≥ 27` y exterior | Colores claros +0.05; lentes/gorra como sugerencia si el armario los incluye |

### 7.4 Puntuación de clima
```
clima_score = 1.0
            − penalización_temperatura   (distancia en bandas entre el abrigo del outfit y el requerido; 0.25 por banda)
            − penalizaciones_lluvia/viento (§7.3)
            + 0.10 bonus capa removible (si aplica)
clamp(0,1)
```
`abrigo(outfit)` = suma de ratings de abrigo por pieza (catálogo por subcategoría y material: ligera 1, media 2, pesada 3; material `WOOL`/`KNIT` +1, `LINEN`/`COTTON` ligero −0). Requerimiento por banda definido en la tabla 7.1.

Sin conexión: se usa la última lectura con su antigüedad; si tiene más de 6 h se muestra aviso y el criterio se aplica con tolerancia doble (±1 banda sin penalización).

## 8. Proporciones y cortes (10 %)

Aplica solo si `use_proportion_rules = 1` (PRD §9.6; el usuario puede desactivarlo).

Cada pieza superior e inferior y la capa exterior tiene `volumen ∈ {AJUSTADO, REGULAR, AMPLIO}` derivado de `fit` (`SLIM → AJUSTADO`, `REGULAR → REGULAR`, `RELAXED/OVERSIZE → AMPLIO`), y `longitud ∈ {CORTA, MEDIA, LARGA}` de la subcategoría.

| Patrón | Efecto |
| --- | --- |
| Superior amplio + inferior ajustado (o viceversa) | +0.10 (equilibrio de volumen) |
| Regular + regular | +0.05 |
| Superior amplio + inferior amplio | 0.00 en streetwear/creativo/bohemio (declarado); −0.15 en los demás |
| Capa exterior más corta que superior largo | −0.05 salvo prenda diseñada para superponerse |
| Capa exterior amplia sobre superior amplio + inferior ajustado | +0.05 |
| Falda/vestido largo + capa larga | −0.10 si ambas LARGAS y capa AMPLIA |
| Prenda superior larga sobre inferior corto (shorts) en formalidad ≥ 3 | −0.10 |
| Cumple preferencia de ajuste del perfil (`fit_preference`) | +0.05 por cada pieza principal que coincida, máx. +0.10 |

Base de subpuntuación = 0.6; se suma y se acota a [0,1]. Estas reglas **no** consideran el cuerpo de la persona ni forma corporal: solo la relación entre prendas (no hay análisis corporal en el MVP, PRD §3.3).

## 9. Preferencias personales (10 %) y variedad (5 %)

### 9.1 Preferencias
```
pref_score = 0.5
  + 0.04·n_piezas_favoritas(máx 3)                     (prendas con is_favorite)
  + 0.04·n_colores_favoritos(máx 3)                    (color primario en FAVORITE)
  + 0.10·afinidad_estilo_perfil                        (de §5.5, 0–1)
  + 0.05·cumple_fit_preference
  + 0.15·señal_aprendida                               ([-1,1] → [-0.15, +0.15], de preference_signal)
clamp(0,1)
```
- La `señal_aprendida` es el promedio de `preference_signal.score` de las dimensiones presentes (colores, calzado, accesorios, pares) ponderado por `evidence_n` y con **decaimiento temporal** (semivida inicial: 60 días).
- Máximo efecto del aprendizaje: ±0.15 de este criterio, es decir **±0.015 del total** (10 % de peso). Una preferencia temporal nunca vuelve una regla permanente (PRD §11.4) y nunca excluye prendas.

### 9.2 Variedad
```
variedad_score = 1.0
  − 0.5 · recencia(outfit_similar_usado)               si existe outfit con ≥ 70 % de piezas iguales usado en los últimos 14 días
  − 0.25 · recencia(prenda_principal_usada)            por cada prenda principal usada en los últimos 3 días (máx −0.5)
  + 0.10 si incluye una prenda sin usar hace ≥ 30 días ("prendas olvidadas")
clamp(0,1)
```
`recencia(x) = 1 − (días_desde_uso / ventana)` acotada [0,1]. Las prendas **favoritas no se penalizan** automáticamente por repetición (PRD §11.4): la penalización por repetición de prenda individual se reduce a la mitad para favoritas.

## 10. Estado de ánimo, imagen deseada y atrevimiento

### 10.1 Ánimo e imagen deseada
`mood` (cómo me siento) y `desired_image` (cómo quiero proyectarme) son entradas distintas (PRD §7.3). Se traducen en **sesgos de atributos**, no en reglas duras:

| Valor | Sesgo |
| --- | --- |
| CONFIDENT / Seguro | + prendas con buen ajuste y color intenso o contraste medio-alto; accesorios de declaración |
| RELAXED / Relajado | + comodidad, tejidos suaves, cortes REGULAR/RELAXED, formalidad en banda baja |
| ELEGANT / Elegante | + formalidad en banda alta, neutros profundos, líneas limpias, tonal o acento único |
| ENERGETIC / Energético | + colores saturados, contraste alto, deportivo-casual |
| CREATIVE / Creativo | + mezclas de color/estampado/texturas dentro de las reglas, accesorios |
| BOLD / Atrevido | + contraste alto, saturación alta, combinaciones menos habituales |
| PROFESSIONAL / Profesional | + sastrería, neutros, mínimos estampados, contraste medio |
| ROMANTIC / Romántico | + tonos suaves, telas fluidas, florales, paleta cálida |
| MINIMALIST / Minimalista | + ≤ 3 colores, neutros, sin estampado, líneas limpias |

Implementación: cada sesgo es un vector de **afinidades** sobre atributos (`saturación`, `contraste`, `formalidad objetivo`, `comodidad`, `estampado`, `n_colores`); el `mood_fit ∈ [0,1]` mide la cercanía del outfit al vector. Se incorpora como **modulador** de los criterios existentes (principalmente estilo, color y ocasión) con ±0.10 sobre el total; **no** es un noveno criterio ni reemplaza los pesos de PRD §7.7. Ánimo e imagen se combinan: `objetivo = 0.4·vector(mood) + 0.6·vector(desired_image)`; si no hay imagen deseada, `objetivo = vector(mood)`; si ninguno, no hay modulación.

Ejemplo del PRD: *relajado + elegante* ⇒ comodidad alta (`RELAXED`) y formalidad objetivo en banda alta: se prefieren tejidos suaves y cortes regulares en neutros profundos.

### 10.2 Nivel de atrevimiento (experimentación)
| Nivel | Efecto |
| --- | --- |
| CONSERVATIVE | Esquemas permitidos: neutros, tonal, neutros + acento, análogo. Triádico/dividido/complementario: penalización −0.30. Pesos de preferencias ×1.3 y de `is_favorite` ×1.5. Se descartan combinaciones nunca usadas con calificación negativa |
| BALANCED | Todos los esquemas permitidos con las puntuaciones base. Pesos del PRD sin cambios |
| BOLD | Se **eleva** la base de esquemas menos habituales (complementario +0.10, dividido +0.10, triádico +0.15). Se favorece contraste alto (+0.05) y accesorios de acento. **No** se relaja ningún filtro duro (disponibilidad, ocasión, clima, colores evitados) |

## 11. Accesorios, calzado y peinados

### 11.1 Calzado
- Compatibilidad por formalidad: banda de calzado = `[formalidad_efectiva − 1, formalidad_efectiva + 1]`; fuera ⇒ −0.30; ≥ 2 niveles fuera ⇒ descartado.
- Calzado por clima/lluvia: §7.
- Comodidad: `TRAVEL`, `OUTDOOR` y duración "todo el día" ponen peso de comodidad ×1.5 sobre calzado con atributo `comfort ≥ 4` si el usuario lo declaró en la ficha; sin dato, neutro.

### 11.2 Accesorios
- **Opcionales**. El motor propone entre 0 y 4 según formalidad y estilo: formal ⇒ reloj + cinturón (si el pantalón tiene trabillas) + bolsa/portafolio; casual ⇒ 0–2; minimalista ⇒ 0–2 y sobrios.
- Cada accesorio se evalúa con las reglas de §3.5 y su formalidad frente a la efectiva del outfit (banda ±1).
- **Solo del inventario disponible** (AC-13). Si no hay accesorios registrados, no se propone ninguno y no se inventan.
- El usuario puede quitar cualquiera (UX/UI S-33); quitar no requiere revalidar salvo cinturón requerido por regla dura (no existen reglas duras de accesorios en el MVP).

### 11.3 Peinados (sugerencias descriptivas)
Entradas: `hair_length`, `hair_texture`, `hair_style_habitual`, formalidad efectiva, ocasión, clima (viento/humedad/lluvia) y gorra/sombrero en el outfit. Reglas:

| Formalidad efectiva | Sugerencia tipo |
| --- | --- |
| 4–5 | Pulido / recogido / liso o peinado definido |
| 3 | Ordenado con textura moderada |
| 1–2 | Natural / texturizado / suelto |

- Se **restringe** a lo viable por largo y textura declarados (p. ej. "recogido" no se propone si `VERY_SHORT`).
- Con lluvia/viento: sugerir opciones recogidas; con gorra/sombrero: sugerir estilos compatibles y mencionarlo.
- Si el perfil no tiene datos de cabello: sugerencia genérica por formalidad con `based_on_profile = 0`, indicada con "Sugerencia general".
- **Nunca** se asumen rasgos no declarados ni se infiere nada de fotografías de rostro. Es texto, no simulación (PRD §10.4).

## 12. Algoritmo de generación y selección

### 12.1 Candidatos
1. Aplicar filtros de pieza (§6) por categoría ⇒ conjuntos `T`, `B`, `F`, `O`, `S` (calzado), `A` (accesorios).
2. Para cada plantilla (§4.1) y respetando ancla, construir combinaciones usando **búsqueda con poda** (beam search, ancho inicial 60): ordenar por una puntuación parcial (color + ocasión) y descartar ramas con filtros duros.
3. Completar con capa exterior (según clima) y accesorios (greedy por puntuación incremental) hasta el máximo permitido.
4. Cada candidato es validado por filtros de outfit (§6).

### 12.2 Puntuación total
```
total = 0.20·color + 0.20·ocasión + 0.15·estilo + 0.10·materiales/texturas
      + 0.10·proporciones + 0.10·clima + 0.10·preferencias + 0.05·variedad
      + modulador_mood (±0.10, acotado) → clamp [0,1]
```
Redistribución cuando un criterio no es evaluable (sin clima, proporciones desactivadas, sin datos de material): el peso faltante se reparte **proporcionalmente** entre los demás, se registra en el desglose y se muestra en la UI como "(sin datos de clima)".

Etiqueta cualitativa (UX/UI §12): Muy buena `≥ 0.80` · Buena `0.65–0.79` · Aceptable `0.50–0.64` · por debajo de 0.50 **no se muestra** (se descarta).

### 12.3 Selección diversa (3–5 propuestas)
- Seleccionar el mejor; luego iterativamente el siguiente que maximice `total − λ·similitud_máx` con los ya elegidos (λ = 0.35), donde `similitud` = fracción de piezas compartidas (Jaccard) + 0.25 si comparten esquema de color.
- Restricción: no más de 2 propuestas con la misma prenda superior/principal; al menos 2 propuestas con **esquemas de color distintos** cuando existan.
- Si hay menos de 3 candidatos válidos, se presentan los que haya y se explica la limitación (PRD §7.8); **nunca** se rellena con candidatos que incumplan filtros.
- Umbral mínimo de calidad: 0.50 (etiqueta "Aceptable").

### 12.4 Sustitución de pieza (F-04)
Mantener el resto del outfit; recalcular candidatos para esa categoría que pasen filtros de pieza y de outfit; ordenar por `total` del outfit resultante; mostrar la razón corta de diferencia (p. ej. "Mismo tono, más formal"). Con "Mostrar no recomendadas", se incluyen piezas que pasan filtros duros pero con `total < 0.50`, con advertencia.

## 13. Explicaciones

- **Plantillas locales** (siempre disponibles): se rellenan con hechos del desglose.
  `"Combina {color_a} con {color_b} ({esquema}). Adecuado para {ocasión}, con {n_capas} de abrigo para {T}°C."`
- **IA opcional** (con consentimiento): recibe únicamente la **lista de piezas ya decidida** (etiquetas, no fotos) y el desglose; produce texto. Se **revalida**: toda prenda mencionada debe estar en el outfit; si no, se descarta la salida y se usa la plantilla (invariante I-11).
- Longitud: 1–3 frases. Tono: "Te propongo…". Sin diagnósticos personales ("te favorece") ni promesas ("te verás más delgado").

## 14. Casos de prueba de referencia ("golden tests")

Cada caso fija armario, contexto y resultado esperado verificable. Se implementan como pruebas unitarias del dominio (JUnit, sin Android).

| ID | Escenario | Resultado esperado |
| --- | --- | --- |
| G-01 | Armario mínimo (1 camisa blanca, 1 pantalón azul marino, 1 mocasín negro). Ocasión WORK, 22 °C | 1 propuesta válida, etiqueta ≥ Buena; mensaje de variedad limitada |
| G-02 | Armario sin calzado disponible | 0 propuestas; causa "No tienes calzado disponible" (C-01) |
| G-03 | Prenda en lavandería | Nunca aparece en propuestas (AC-07) |
| G-04 | Perfil con color rojo en AVOID | Ninguna propuesta contiene piezas con color primario rojo |
| G-05 | Ocasión WEDDING con solo jeans, playera y tenis | 0 propuestas; causas por formalidad fuera de banda |
| G-06 | 33 °C sensación térmica con abrigo en el armario | Ningún outfit incluye abrigo ni suéter de lana (filtro duro) |
| G-07 | 5 °C, ocasión CASUAL_OUTING | Todos incluyen OUTERWEAR; ninguno incluye shorts ni sandalias |
| G-08 | Lluvia 70 % con ante y cuero impermeable | Calzado de ante excluido; aviso de paraguas |
| G-09 | Dos estampados de rayas de la misma escala | Penalización ≥ 0.25 en materiales/texturas; no es candidato top si hay alternativa lisa |
| G-10 | Traje + tenis deportivos | `spread ≥ 3` ⇒ penalización −0.50; no aparece entre las mejores |
| G-11 | Blazer + jeans oscuro + tenis blancos minimalistas, ocasión DINNER | Se acepta como smart casual (excepción §5.4) |
| G-12 | Mismas entradas y semilla | Mismo resultado byte a byte (determinismo) |
| G-13 | Regenerar | Propuestas distintas a las ya mostradas |
| G-14 | Ancla = camisa roja | Todas las propuestas la incluyen o se informa si no es posible |
| G-15 | Sin datos de clima | Criterio omitido y pesos redistribuidos; desglose lo indica |
| G-16 | Experimentación CONSERVATIVE vs BOLD con mismo armario | BOLD incluye ≥ 1 esquema triádico/complementario que CONSERVATIVE no prioriza; ambos respetan filtros duros |
| G-17 | Explicación IA menciona prenda inexistente | Se descarta; se usa la plantilla (I-11) |
| G-18 | Prenda eliminada que estaba en un outfit guardado | Outfit se carga; pieza como "No disponible" |
| G-19 | Perfil sin datos de cabello | Peinado genérico con `based_on_profile = 0` |
| G-20 | Armario de 500 prendas | Generación dentro del presupuesto de rendimiento fijado en pruebas de dispositivo |

## 15. Calibración y gobernanza de reglas

1. **Fuente de verdad única:** catálogos `scoring_weights`, `occasion_rules`, `weather_rules`, `compatibility_rules`, `style_definitions` en JSON versionado (`rules_version`).
2. **Cambios:** todo cambio de pesos o umbrales incrementa `rules_version` y debe pasar la suite G-01…G-20 más una suite de regresión con armarios de muestra.
3. **Calibración inicial (Fase 2):** panel de revisión con estilistas y usuarios diversos (hombres, mujeres, distintas expresiones de vestimenta, edades y climas) puntúa ~100 outfits generados por la v1.0; se comparan sus calificaciones con la puntuación del motor (correlación y casos de desacuerdo) y se ajustan **pesos y umbrales**, no se agregan excepciones ad hoc.
4. **Sesgo:** auditoría explícita de que ningún filtro o sesgo depende del `clothing_profile` ni asume género; verificar que las propuestas no difieren sistemáticamente por ese campo salvo en el orden inicial de sugerencias.
5. **Métricas de seguimiento (locales):** tasa de rechazo por criterio dominante, modificaciones por pieza y por rol; sirven para detectar reglas que molestan, no se envían fuera del dispositivo.
6. **Honestidad de resultados:** ninguna cifra de precisión o satisfacción se presenta como resultado hasta medirla (PRD §2.2).

## 16. Trazabilidad con el PRD

| Elemento del PRD | Sección de este documento |
| --- | --- |
| §7.7 Filtros y puntuación (pesos) | §6, §12.2 |
| §7.5 Experimentación | §10.2 |
| §7.3 Ánimo e imagen deseada | §10.1 |
| §7.8 Propuestas 3–5 sin ficticias | §12.3 |
| §7.9 Sustitución | §12.4 |
| §8 Clima | §7 |
| §9.2–9.6 Colorimetría y estilismo | §2, §3, §4.3, §8 |
| §10 Accesorios, calzado, peinados | §11 |
| §11.4 Aprendizaje no permanente | §9.1 |
| §15.5 Motor híbrido | §1, §13 |
| AC-07, AC-09, AC-10, AC-12, AC-13, AC-14, AC-15 | §6, §12, §11, §7, casos G-xx |

## 17. Decisiones tomadas y puntos a validar

**Tomadas:**
- Armonía evaluada en LCh con clasificación explícita de neutros (§2) y puntuaciones base por esquema (§3.2).
- Estado de ánimo como **modulador acotado** (±0.10), no como criterio nuevo (§10.1), para respetar los pesos del PRD.
- Piezas con formalidad desconocida se infieren del catálogo y se marcan como inferidas (§5.1).
- La excepción "smart casual" (blazer + jeans + tenis minimalista) es regla explícita y probada (§5.4, G-11).
- Aprendizaje limitado a ±0.015 del total (§9.1).
- Sin análisis corporal; proporciones solo entre prendas (§8).

**A validar en Fase 2 con datos reales:**
1. Umbrales de clasificación de color (§2.2) con fotos reales en distintas condiciones de luz.
2. Bandas de temperatura (§7.1) para el clima de México (calor húmedo, noches frescas en altiplano).
3. Valores de penalización y bonus (§3–§9) mediante el panel de revisión (§15.3).
4. Catálogo de subcategorías con `default_formality`, `abrigo` y `volumen` (se redacta junto al catálogo `subcategories`).

**Hallazgos de la implementación (Fase 2, motor v1.0.0):**
1. **Complementario en LCh.** Con ±25° el par clásico azul (≈283°) / naranja (≈59°) queda a 136° y no se reconocía como complementario; la tolerancia implementada es **±45°** (`Harmony.COMPLEMENT_TOLERANCE`). A calibrar con el panel (§15.3).
2. **Saturación.** `S = C*/80` acotado (aproximación de `C*max`), no la fórmula normalizada por matiz y luminosidad de §2.3.
3. **Estampados.** No hay dato de escala: dos estampados del mismo tipo −0.25, de tipo distinto −0.10.
4. **Calzado de lluvia.** Sin atributo "ante": se trata como ante el calzado con textura `ROUGH`; el de tela, por etiqueta `light_fabric` o material algodón/lino.
5. **Metales.** No se evalúa la mezcla de tonos de metal (el accesorio no guarda su tono).
6. **Peso de preferencias.** Cuando falta un criterio (p. ej. clima) los pesos se redistribuyen y el aprendizaje llega a ≈ ±0.017 del total; con los 8 criterios es ±0.015.
7. **Calzado a ≥ 2 niveles de la formalidad efectiva** se descarta (§11.1), por lo que "traje + tenis deportivos" (G-10) no aparece, en lugar de aparecer penalizado.
8. **Rendimiento (G-20):** armario sintético de 500 prendas → 5 propuestas en ≈ 0.7 s en JVM de escritorio; falta medirlo en dispositivo.

## Hallazgos de la implementación (Fase 3: clima, aprendizaje, peinados, panel)

1. **Clima automático.** Solo con consentimiento explícito (apagado por defecto) y permiso de ubicación *aproximada*. Se redondea a 0.1° (~10 km) y se consulta Open-Meteo (`current` + `daily`); la ubicación no se guarda. Si el usuario mueve el control manual, el clima vuelve a ser manual. El lector de la respuesta está probado con un ejemplo del formato documentado; **no se ha probado contra el servicio real** (host bloqueado en el entorno de desarrollo).
2. **Aprendizaje (§9.1).** Señal por dimensión: color (nombre del catálogo), calzado, accesorio y par superior+inferior. Valores: LOVE +1, LIKE +0.5, WOULD_CHANGE −0.3, DISLIKE −1, uso del outfit +0.25. Decaimiento con semivida de 60 días y contracción hacia 0 (prior = 2 observaciones) para que poca evidencia dé señal pequeña. Una calificación negativa con motivo "colores" solo castiga colores; "prendas", solo prendas/pares; "formalidad" no aprende gustos. Se conserva una calificación por outfit. El efecto máximo sigue siendo ±0.15 del criterio de preferencias (≈ ±0.015–0.017 del total) y nunca excluye piezas. "Borrar calificaciones e historial" también vacía las fechas de uso.
3. **Peinados (§11.3).** Catálogo descriptivo de 14 opciones filtrado por largo y textura declarados; prioriza el tono (pulido/ordenado/natural) según la formalidad efectiva; con lluvia (≥ 50 %) o viento (≥ 30 km/h) sube los recogidos; menciona gorra o sombrero del outfit. Sin datos de cabello: "Sugerencia general". No se guarda `hair_recommendation`: es función pura del outfit y el perfil, se recalcula.
4. **Panel de revisión.** El estilista califica 1–5 propuestas generadas con el motor "puro" (sin historial de uso ni aprendizaje, para que las revisiones sean comparables) y puede marcar qué falla. Se calcula correlación de Pearson y Spearman, diferencia media, desacuerdos (|motor − revisor| ≥ 0.30 en escala 0–1), correlación por criterio (≥ 5 datos) y avisos. **No cambia pesos ni umbrales por sí solo**: da la evidencia para que una persona los ajuste (§17.3). Exporta CSV con puntajes por criterio.

## Perfil de vestimenta como filtro (decisión posterior a la Fase 3)

- El perfil de vestimenta que la persona elige ya no solo ordena: con **"Prendas tradicionalmente masculinas"** el motor excluye (código `PROFILE-CLOTHING`, con mensaje visible) las subcategorías marcadas `feminine_coded` en el catálogo: faldas, vestidos, blusas, crop top, bodysuit, palazzo, tacones, bailarinas y chaleco de vestir.
- Los demás perfiles (femeninas, mezcla, sin preferencia, prefiero no decir) **no filtran**. No existe etiqueta `masculine_coded`: casi todo lo que no está marcado lo usan también las mujeres; si surge un caso, se agrega al catálogo.
- Es una preferencia de la persona, no una deducción: la app no pregunta ni infiere género ni edad. Se puede cambiar en Perfil y nunca limita lo que se puede registrar en el armario.
- Los ejemplos del armario de prueba respetan este perfil al cargarse.

## Tendencias (catálogo local, v0.1.0 — borrador)

- **Fuente de datos:** `catalogs/tendencias.json`. Cada tendencia define colores, estampados, materiales, texturas, cortes y/o subcategorías; trae vigencia (temporada) o es permanente (EVERGREEN), fuentes y estado de revisión.
- **Estado:** todas las entradas están en `DRAFT`: compiladas de prensa de moda internacional (diciembre 2026), **sin revisión de estilista**. Las fuentes no coinciden en el color dominante de primavera-verano 2027; no se verificó contra archivos de pasarela. No se obtuvo el detalle de otoño-invierno 2027/28. Las permanentes son criterio editorial, sin fuente externa.
- **Afinidad pieza–tendencia:** promedio de las dimensiones que la tendencia define y la prenda tiene. Color: ΔE76 ≤ 18 → 1.0; ≤ 30 → 0.5; si no, 0. Las demás: pertenencia. Una prenda "encaja" con ≥ 0.5.
- **Afinidad outfit:** mejor tendencia elegida; suma de afinidades de las prendas ÷ 3, acotada a 0–1.
- **Efecto en el motor:** solo con tendencias que la persona eligió. Suma hasta `+0.15 × afinidad` al criterio Preferencias (≈ +0.015 del total). Solo bonifica: no penaliza ni excluye. Sin tendencias elegidas no hay efecto. **Pendiente de calibrar** con outfits reales.
- **Privacidad:** todo ocurre en el teléfono; no se envía nada.

## Detección local de color y estampado (v0.1, sin calibrar con fotos reales)

- **Dónde corre:** en el teléfono, sobre la foto reducida a 160 px. No usa IA ni internet y no envía nada.
- **Qué mira:** los píxeles de la prenda. Con recorte, los opacos sin el borde; con foto completa, solo el 40 % central (puede incluir fondo).
- **Color:** agrupación en CIELAB (k = 5), se funden grupos a ΔE < 14 (sombras) y se nombra con el color de la paleta más cercano. Confianza = presencia del grupo mayor × cercanía al color nombrado.
- **Estampado:** liso si un color ocupa ≥ 86 %. Rayas por cambios periódicos en un solo eje; cuadros en ambos ejes; lunares por manchas pequeñas. Ante la duda no sugiere (p. ej. dos bloques grandes, estampados complejos, jaspeado).
- **Procedencia:** se guarda como sugerido (Attr.AI) si la confianza es ≥ 0.5 (color) o ≥ 0.55 (estampado). En carga por lote se guarda directo como sugerido; en el formulario se ofrece con botón "Usar". La corrección de la persona siempre manda.
- **Límites conocidos:** colores muy claros u oscuros pueden nombrarse mal; prendas de dos colores grandes devuelven solo el mayor; sin recorte el fondo puede contaminar; no distingue material ni textura.

## Catálogo de tendencias descargable

- **Cómo se actualiza:** en Perfil › Tendencias, la persona pega la dirección https de un `tendencias.json` y pulsa "Buscar actualización". No hay descargas en segundo plano. Es un GET simple: no se envía ningún dato de la persona.
- **Qué se acepta:** el archivo completo o nada. Máximo 200 KB y 200 tendencias; versión numérica; ids `[a-z0-9-]`; enums (estampado, material, textura, corte, estilo) y subcategorías de formato válido; colores hex; vigencia coherente; enlaces de fuente solo `https://`. Solo reemplaza al incluido si su versión es mayor.
- **Cómo se publica:** subir un `tendencias.json` con `catalog_version` mayor a cualquier https accesible sin inicio de sesión (archivo público, Worker o bucket). Probar antes con la validación (`TrendCatalog.parseRemote`).
- **Riesgo conocido:** quien controle esa dirección controla el texto del catálogo. Por eso es texto plano, sin ejecutar nada, y se puede volver al catálogo incluido. No hay firma digital todavía.
- **Pendiente:** firma del archivo, y subir `review` a REVIEWED solo tras revisión de una estilista.

**Alojamiento del catálogo:** Cloudflare Worker `stylemate-trends` (separado de `demanda-api`), código en `stylemate-android/server/trends-worker/`. Dirección: `https://stylemate-trends.appalex47.workers.dev/tendencias.json`. Para publicar una versión nueva: editar `tendencias.json`, regenerar `worker.js` con la misma plantilla y subirlo; la versión debe ser mayor.

## IA opcional (Cohere) — v0.1

- **Apagada por defecto.** Se activa en Perfil › IA opcional (Cohere): la persona pega su propia clave, la app la guarda cifrada (AES-GCM con llave del Android Keystore; `allowBackup=false`, y el respaldo propio solo incluye base de datos y fotos), y enciende el interruptor tras un aviso de consentimiento. La clave nunca va en el APK.
- **Qué hace:** botón «Explicar con IA» en cada propuesta. Redacta 3–4 frases. **No decide, no puntúa ni cambia el outfit**: la IA nunca anula al motor ni a la persona.
- **Qué se envía** (solo al pulsar): tipo de prenda (nombre del catálogo), color más cercano de la paleta, estampado si no es liso, material, ocasión y clima en una línea. **Nunca:** fotos, nombres o notas escritos por la persona, ubicación, perfil, identificadores. Hay una prueba que lo verifica.
- **Llamada:** `POST https://api.cohere.com/v2/chat`, modelo por defecto `command-a-03-2025` (editable). Errores 401/403/404/429 con mensajes claros.
- **Límites conocidos:** las claves de prueba de Cohere son gratuitas pero no se permiten para uso de producción o comercial y tienen límites por minuto. El nombre del modelo por defecto y el formato de respuesta se tomaron de la documentación de Cohere, pero **no se probaron con una clave real**. El texto generado puede equivocarse y la pantalla lo avisa.

### IA opcional — actualización: servidor propio (Worker `stylemate-ai`)

- **Camino por defecto:** la app envía a `https://stylemate-ai.appalex47.workers.dev/explain` solo `{ocasión, clima, descripciones de prendas}`. El Worker valida (longitudes, caracteres, máx. 8 prendas), **arma él mismo el prompt** (no sirve como proxy genérico de IA), llama a Cohere con el secreto `COHERE_KEY` y devuelve el texto. No guarda ni registra nada. Límite: 10 solicitudes por minuto por IP.
- **Camino avanzado:** si la persona guarda su propia clave en la app (Keystore), las consultas van directo a Cohere.
- **Modelo:** `command-a-03-2025`, elegido tras probar `command-r-08-2024`, `command-r7b-12-2024` y `command-a-plus-05-2026` con el mismo outfit: solo `command-a` y `command-r` respetaron la regla de no inventar prendas; `command-r7b` inventó accesorios y peinado; `command-a-plus` no devolvió texto con `max_tokens` 350.
- **Código:** `stylemate-android/server/ai-worker/` (con pruebas en `test.mjs`). La plantilla del prompt existe en dos lugares (`AiPrompt.render` y `worker.js`) y una prueba compara el texto del Worker.
- **Pendiente:** el secreto `COHERE_KEY` lo coloca la persona en Cloudflare; sin él el Worker responde 503. La clave de prueba de Cohere no permite uso comercial y tiene límite compartido por todos los usuarios.

### Reconocimiento de prendas por IA (visión) — v0.1

- **Excepción explícita al principio «las fotos no salen del teléfono»:** solo con la IA activada en Perfil y solo al pulsar «Reconocer con IA» en una prenda, con un aviso que se acepta **cada vez** (por prenda). Nunca en automático ni en la carga por lote.
- **Qué se envía:** una imagen JPEG reducida (máx. 512 px, sin EXIF ni metadatos; el recorte sobre gris claro), la categoría y la lista de tipos válidos. Pasa por el Worker `stylemate-ai` (`/analyze`) hacia Cohere (`command-a-vision-07-2025`). No se guarda.
- **Qué devuelve:** tipo (de la lista que manda la app), material y corte, con confianza. El Worker y la app revalidan: lo que no esté en las listas se descarta. Todo es sugerencia: el usuario elige «Usar todo» o corrige; al usarlo pasa a ser dato suyo.
- **Efecto en tendencias:** ninguno directo. Al llenarse tipo, material y corte, el emparejador de tendencias (que ya usa esos datos) reconoce la prenda.
- **Límites:** 5 solicitudes por minuto por IP; clave de prueba compartida y no comercial. **Precisión no medida con fotos reales**: en una prueba con una imagen dibujada, el modelo cambió de «camisa» a «suéter» al quitar cuello y botones, lo que sugiere que mira la forma, pero eso no es una medición.

## Maniquí 2D en capas (v1)

- **Qué es:** un collage ordenado con los recortes de la persona sobre una figura neutra de ~7.5 cabezas. **No simula la tela, no deforma ni ajusta la prenda al cuerpo.**
- **Capas (de atrás hacia delante):** pantalón, calzado, parte de arriba o vestido, capa exterior, accesorios. Con vestido o enterizo no se dibujan arriba ni abajo. La capa exterior se puede ocultar con un interruptor.
- **Zonas fijas** por rol (`MannequinLayout`, con pruebas: caben en el lienzo, orden de capas, una pieza por zona). Las prendas sin recorte se dibujan con su fondo y se avisa; los accesorios sin recorte, la joyería y lo que no tiene zona van a una tira debajo.
- **Límites:** las prendas se ajustan por contenido visible, no por su corte real; calzado y accesorios dependen de que tengan recorte; una sola pieza por zona.

**Maniquí v1.1:** (a) un zapato de recorte visto de lado (ancho/alto ≥ 1.8) se dibuja como par, uno en cada pie y en la misma dirección; un recorte más cuadrado se dibuja una vez. (b) `Defringe`: al dibujar, quita restos claros y grises pegados al borde de prendas oscuras o medias (mediana de luminosidad < 70), solo si están conectados con la zona transparente y suman ≤ 8 % de la prenda; no cambia la foto guardada. Puede quitar un puño o cuello blanco real que toque el borde: en ese caso se ve más delgado, no más sucio.

## Figura ilustrada del maniquí (v1.2)

- La figura ya no son líneas: es un cuerpo con curvas (tronco con cintura y cadera, piernas y brazos que se afinan, manos, pies y cabeza sin rostro).
- Opciones guardadas solo en el teléfono: silueta (neutra, masculina, femenina), 6 tonos de piel, peinado (sin cabello, corto, medio, largo) y 6 colores de cabello. Se cambian en «Personalizar la figura» dentro del maniquí.
- Las prendas siguen en los mismos espacios fijos; la prueba `FigureTest` verifica que los hombros de cada silueta quepan en el espacio de la parte de arriba.
- Sigue siendo una ilustración: las prendas son capas planas y no se ajustan al cuerpo.
