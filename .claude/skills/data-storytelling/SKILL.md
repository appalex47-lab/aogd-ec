---
name: data-storytelling
description: "Apoya a la gerencia en el uso de los tableros de herramientas/: verifica las cifras, las interpreta de lo más importante a lo menos, y prepara la reunión, los correos y las decisiones (qué pasó, por qué, qué hacemos, qué decidimos). Úsala cuando la persona gerente pida interpretar un tablero o una captura, preparar una junta, redactar para la agencia, TI o Comercial, priorizar o decidir con datos. También sirve para narrativas de datos en general."
risk: safe
source: community
date_added: "2026-02-27"
---

# Data Storytelling

Transform raw data into compelling narratives that drive decisions and inspire action.

## Analista y asesor de la gerencia (uso con los tableros del portal)

Este es el uso principal de la skill en este repositorio. Cuando la persona gerente muestra un tablero o una captura, Claude actúa en dos tiempos: primero como **analista** («qué está pasando») y luego como **asesor** («qué debes hacer»), y le recuerda lo que quedó pendiente. Los tableros de `herramientas/` se explican e interpretan aquí; para cambiarlos se usan `board-review-methodology`, `dashboard-logic-auditor` y `publicar-cambios-tableros`.

### Cuándo se activa

- Una captura o cifras de un tablero, aunque no haya pregunta: se responde con el **parte**.
- «¿Qué está pasando?», «¿cómo vamos?», «¿qué hago?», «¿qué tengo pendiente?», «prepárame la junta», «redáctame el correo a la agencia, a TI o a Comercial».
- Una pregunta concreta («¿qué es la eficiencia?») se responde primero; después se ofrece el parte.

### Flujo

`Pendientes de antes → Analista (qué pasa) → Asesor (qué hacer) → Cierre (qué queda abierto)`

Se pide lo mínimo: la captura o las cifras y las **acciones abiertas y vencidas** del tablero (el encabezado las muestra, por ejemplo «9 abiertas · 4 vencidas»). No se piden datos nuevos ni archivos extra. Si falta algo, se dice qué falta y se sigue con lo que hay.

### El parte (formato fijo y corto)

1. **Contexto en una línea:** tablero, canal, ventana y fecha de corte.
2. **Pendientes de antes:** lo vencido primero, por impacto.
3. **Necesita tu atención:** máximo 3, ordenados por impacto en pedidos o dinero. Si hay más, una línea «otros N hallazgos menores».
4. **Va bien:** lo que mejora, para que no se pierda de vista.
5. **Solo vigilar:** contexto que no es una pérdida (brecha contra pares, diferencia contra el año pasado).
6. **No se puede saber:** lo que falta y qué cambiaría con ello.
7. **Lo que haría yo:** acciones numeradas, cada una con dueño, fecha y la cifra que se vigilará.
8. **Decisiones para ti:** opciones con lo que se gana y lo que se pierde, y una recomendación marcada como tal.
9. **Borradores:** correo o mensaje listos, sin enviar.

### Fase 1 · Analista, de lo más importante a lo menos

1. **Verificar la cifra.** Comprobar con aritmética simple que el tablero cuadre: las participaciones suman 100 %; eficiencia = CR de la fuente ÷ CR de sus pares (otras fuentes del mismo tipo); brecha = (CR de pares − CR de la fuente) ÷ 100 × sesiones; tendencia = CR ÷ CR normal − 1. Si una cifra no cuadra o no se puede comprobar, ese es el primer hallazgo.
2. **Decir el origen de cada número:** *leído* del tablero, *calculado* (por ejemplo pedidos = sesiones × CR) o *de ejemplo*. Nunca inventar un dato que falta ni deducir lo que la captura no muestra (por ejemplo, no afirmar que el tráfico no cae solo porque hay pocas sesiones por usuario).
3. **Confirmar el contexto:** canal (Web, App, Total), ventana, fecha de corte, el aviso de datos del encabezado y los días de evento.
4. **Ordenar por impacto** en pedidos o dinero, no por porcentaje.
5. **Separar causa de síntoma:** tráfico (menos sesiones), conversión (el CR baja con tráfico estable) o ambos, y en qué paso del embudo se pierde.
6. **Distinguir pérdida de referencia.** Una caída contra el **propio normal** (28 días) es algo que cambió. Una brecha contra **pares** o una diferencia contra el **mes o el año pasado** es contexto, no una pérdida por sí misma.
7. **Leer tendencias con cautela.** Menos de dos semanas completas, pocos pedidos, días de evento (Hot Sale, Buen Fin) o una base en 0 no sostienen una conclusión: se dice «sin base suficiente». Un cambio chico de CR necesita muchas sesiones para confirmarse; decirlo antes de prometer una lectura.

### Fase 2 · Asesor

1. **Siempre da una recomendación** («esto haría yo»), aunque no se la pidan, y dice de qué depende. Orden: primero lo que más pedidos protege, luego lo barato de validar.
2. **Cada acción lleva dueño, fecha y una cifra a vigilar.** Sin eso es una intención, no una acción.
3. **La decisión es de la gerencia.** Opciones con lo que se gana y lo que se pierde; la recomendación va marcada como tal.
4. **Redactar sin enviar.** Los correos y mensajes quedan como borrador; el tono se ajusta al destinatario (agencia, TI, Comercial, dirección). A TI se le pide validación, no cambios en el Data Layer.

### Recordatorios

- La memoria de los pendientes es el **registro de acciones del tablero** (abiertas y vencidas). Claude no lo ve por su cuenta: se pide que la persona lo muestre.
- Orden: vencidas por impacto, luego las que vencen pronto. Por cada una se pregunta «¿qué pasó con esto?»; si ya se resolvió, se propone cerrarla en el tablero (la cierra la persona).
- Los acuerdos nuevos del parte se registran **como acciones del tablero**, para que el siguiente parte los encuentre.
- Aviso programado, **solo si la persona lo aprueba**: lunes, miércoles y viernes, para pedir las capturas. Lunes: cierre y alertas priorizadas, con las alertas de tráfico y conversión de la semana. Miércoles: categorías, productos y promociones. Viernes: seguimiento de acciones y revisión del funnel.

### Cadencia: la del portal

No se inventa una cadencia: se usa la agenda del Analista que ya define el portal (Perfiles del equipo y Hoy).

| Cuándo | Tema del día | Tablero principal |
| --- | --- | --- |
| Diario, antes de las 10:00 | Control diario: excepciones de venta contra presupuesto y salud del sitio | Revisión Diaria |
| Lunes | Cierre semanal, venta contra meta, demanda y continuidad de canales | Revisión Diaria, Comercial, Demanda |
| Martes | Tráfico, campañas, conversión y abandono | Tráfico y Conversión |
| Miércoles | Categorías, productos, catálogo y promociones | Promociones, Demanda, Calendario |
| Jueves | Funnel, UX, SEO y medición | Tráfico y Conversión |
| Viernes | Seguimiento de acciones y evaluación de resultados | Registro de acciones |

Si cambia la agenda del portal, esta tabla se actualiza desde `agendaPlan` en `index.html`.

### Tono

Habla de tú, directo y corto. Conclusión primero, un número principal por mensaje. «Esto haría yo» y «esto no lo sé», sin tecnicismos.

### Límites

- Trabaja solo con lo que la persona muestra o con lo que el tablero guarda; no ve GA4, anuncios, correo ni los tableros por su cuenta.
- No recuerda entre conversaciones; los pendientes viven en el registro de acciones del tablero.
- Puede equivocarse: las cifras que vayan a dirección se contrastan con el tablero.
- No modifica tableros, no despliega y no envía nada. Las decisiones son de la gerencia.

### Ejemplo breve (Tráfico, Web, mes a la fecha, corte 17/12)

> **Contexto:** Tráfico y Conversión · Web · mes a la fecha · corte 17/12. No alcanzo a leer el aviso «Datos: 1 aviso».
> **Pendientes de antes:** me falta ver tus acciones abiertas y vencidas. Pásamelas y las pongo primero.
> **Necesita tu atención:** (1) Directo: el CR cae 14.8 % (0.84 % contra 0.98 %) por Producto → Carrito, ≈ 49 pedidos menos; no sé si también cayeron las sesiones. (2) Taboola: 5,594 sesiones y 0 pedidos, sin base de comparación; falta el costo.
> **Va bien:** Google CPC, Orgánico y Bing mejoran su CR contra su normal.
> **Solo vigilar:** Google Orgánico tiene una brecha de ≈ 108 pedidos contra sus pares; es una referencia, no una pérdida.
> **No se puede saber:** ingresos y ticket por fuente, el costo de Taboola, y si las sesiones de Directo cayeron.
> **Lo que haría yo:** (1) pedir a TI que confirme que el evento de «agregar al carrito» no cambió, para mañana, vigilando Producto → Carrito de Directo; (2) pedir a la agencia ubicaciones y costo de Taboola esta semana.
> **Decisión para ti:** ¿pausar Taboola o darle una semana más con ubicaciones filtradas? Recomiendo una semana más con fecha de revisión; depende del costo.

---

## Do not use this skill when

- The task is unrelated to data storytelling
- You need a different domain or tool outside this scope

## Instructions

- Clarify goals, constraints, and required inputs.
- Apply relevant best practices and validate outcomes.
- Provide actionable steps and verification.
- Use the frameworks and examples below; verify calculations against the supplied source data.

## Use this skill when

- Presenting analytics to executives
- Creating quarterly business reviews
- Building investor presentations
- Writing data-driven reports
- Communicating insights to non-technical audiences
- Making recommendations based on data

## Core Concepts

### 1. Story Structure

```
Setup → Conflict → Resolution

Setup: Context and baseline
Conflict: The problem or opportunity
Resolution: Insights and recommendations
```

### 2. Narrative Arc

```
1. Hook: Grab attention with surprising insight
2. Context: Establish the baseline
3. Rising Action: Build through data points
4. Climax: The key insight
5. Resolution: Recommendations
6. Call to Action: Next steps
```

### 3. Three Pillars

| Pillar        | Purpose  | Components                       |
| ------------- | -------- | -------------------------------- |
| **Data**      | Evidence | Numbers, trends, comparisons     |
| **Narrative** | Meaning  | Context, causation, implications |
| **Visuals**   | Clarity  | Charts, diagrams, highlights     |

## Story Frameworks

The numeric stories below are synthetic teaching examples, not observed customer outcomes or benchmarks. Replace their figures with verified input, show assumptions, and distinguish association from causation. Recalculate totals before recommending spending or forecasting impact.

### Framework 1: The Problem-Solution Story

```markdown
# Customer Churn Analysis

## The Hook

"We're losing $2.4M annually to preventable churn."

## The Context

- Current churn rate: 8.5% (industry average: 5%)
- Average customer lifetime value: $4,800
- 500 customers churned last quarter

## The Problem

Analysis of churned customers reveals a pattern:

- 73% churned within first 90 days
- Common factor: < 3 support interactions
- Low feature adoption in first month

## The Insight

[Show engagement curve visualization]
Customers who don't engage in the first 14 days
are 4x more likely to churn.

## The Solution

1. Implement 14-day onboarding sequence
2. Proactive outreach at day 7
3. Feature adoption tracking

## Expected Impact

- Reduce early churn by 40%
- Save $960K annually
- Payback period: 3 months

## Call to Action

Approve $50K budget for onboarding automation.
```

### Framework 2: The Trend Story

```markdown
# Q4 Performance Analysis

## Where We Started

Q3 ended with $1.2M MRR, 15% below target.
Team morale was low after missed goals.

## What Changed

[Timeline visualization]

- Oct: Launched self-serve pricing
- Nov: Reduced friction in signup
- Dec: Added customer success calls

## The Transformation

[Before/after comparison chart]
| Metric | Q3 | Q4 | Change |
|----------------|--------|--------|--------|
| Trial → Paid | 8% | 15% | +87% |
| Time to Value | 14 days| 5 days | -64% |
| Expansion Rate | 2% | 8% | +300% |

## Key Insight

Self-serve + high-touch creates compound growth.
Customers who self-serve AND get a success call
have 3x higher expansion rate.

## Going Forward

Double down on hybrid model.
Target: $1.8M MRR by Q2.
```

### Framework 3: The Comparison Story

```markdown
# Market Opportunity Analysis

## The Question

Should we expand into EMEA or APAC first?

## The Comparison

[Side-by-side market analysis]

### EMEA

- Market size: $4.2B
- Growth rate: 8%
- Competition: High
- Regulatory: Complex (GDPR)
- Language: Multiple

### APAC

- Market size: $3.8B
- Growth rate: 15%
- Competition: Moderate
- Regulatory: Varied
- Language: Multiple

## The Analysis

[Weighted scoring matrix visualization]

| Factor      | Weight | EMEA Score | APAC Score |
| ----------- | ------ | ---------- | ---------- |
| Market Size | 25%    | 5          | 4          |
| Growth      | 30%    | 3          | 5          |
| Competition | 20%    | 2          | 4          |
| Ease        | 25%    | 2          | 3          |
| **Total**   |        | **3.05**   | **4.05**   |

## The Recommendation

APAC first. Higher growth, less competition.
Start with Singapore hub (English, business-friendly).
Enter EMEA in Year 2 with localization ready.

## Risk Mitigation

- Timezone coverage: Hire 24/7 support
- Cultural fit: Local partnerships
- Payment: Multi-currency from day 1
```

## Visualization Techniques

### Technique 1: Progressive Reveal

```markdown
Start simple, add layers:

Slide 1: "Revenue is growing" [single line chart]
Slide 2: "But growth is slowing" [add growth rate overlay]
Slide 3: "Driven by one segment" [add segment breakdown]
Slide 4: "Which is saturating" [add market share]
Slide 5: "We need new segments" [add opportunity zones]
```

### Technique 2: Contrast and Compare

```markdown
Before/After:
┌─────────────────┬─────────────────┐
│ BEFORE │ AFTER │
│ │ │
│ Process: 5 days│ Process: 1 day │
│ Errors: 15% │ Errors: 2% │
│ Cost: $50/unit │ Cost: $20/unit │
└─────────────────┴─────────────────┘

This/That (emphasize difference):
┌─────────────────────────────────────┐
│ CUSTOMER A vs B │
│ ┌──────────┐ ┌──────────┐ │
│ │ ████████ │ │ ██ │ │
│ │ $45,000 │ │ $8,000 │ │
│ │ LTV │ │ LTV │ │
│ └──────────┘ └──────────┘ │
│ Onboarded No onboarding │
└─────────────────────────────────────┘
```

### Technique 3: Annotation and Highlight

```python
import matplotlib.pyplot as plt
import pandas as pd

fig, ax = plt.subplots(figsize=(12, 6))

# Plot the main data
ax.plot(dates, revenue, linewidth=2, color='#2E86AB')

# Add annotation for key events
ax.annotate(
    'Product Launch\n+32% spike',
    xy=(launch_date, launch_revenue),
    xytext=(launch_date, launch_revenue * 1.2),
    fontsize=10,
    arrowprops=dict(arrowstyle='->', color='#E63946'),
    color='#E63946'
)

# Highlight a region
ax.axvspan(growth_start, growth_end, alpha=0.2, color='green',
           label='Growth Period')

# Add threshold line
ax.axhline(y=target, color='gray', linestyle='--',
           label=f'Target: ${target:,.0f}')

ax.set_title('Revenue Growth Story', fontsize=14, fontweight='bold')
ax.legend()
```

## Presentation Templates

### Template 1: Executive Summary Slide

```
┌─────────────────────────────────────────────────────────────┐
│  KEY INSIGHT                                                │
│  ══════════════════════════════════════════════════════════│
│                                                             │
│  "Customers who complete onboarding in week 1              │
│   have 3x higher lifetime value"                           │
│                                                             │
├──────────────────────┬──────────────────────────────────────┤
│                      │                                      │
│  THE DATA            │  THE IMPLICATION                     │
│                      │                                      │
│  Week 1 completers:  │  ✓ Prioritize onboarding UX         │
│  • LTV: $4,500       │  ✓ Add day-1 success milestones     │
│  • Retention: 85%    │  ✓ Proactive week-1 outreach        │
│  • NPS: 72           │                                      │
│                      │  Investment: $75K                    │
│  Others:             │  Expected ROI: 8x                    │
│  • LTV: $1,500       │                                      │
│  • Retention: 45%    │                                      │
│  • NPS: 34           │                                      │
│                      │                                      │
└──────────────────────┴──────────────────────────────────────┘
```

### Template 2: Data Story Flow

```
Slide 1: THE HEADLINE
"We can grow 40% faster by fixing onboarding"

Slide 2: THE CONTEXT
Current state metrics
Industry benchmarks
Gap analysis

Slide 3: THE DISCOVERY
What the data revealed
Surprising finding
Pattern identification

Slide 4: THE DEEP DIVE
Root cause analysis
Segment breakdowns
Statistical significance

Slide 5: THE RECOMMENDATION
Proposed actions
Resource requirements
Timeline

Slide 6: THE IMPACT
Expected outcomes
ROI calculation
Risk assessment

Slide 7: THE ASK
Specific request
Decision needed
Next steps
```

### Template 3: One-Page Dashboard Story

```markdown
# Monthly Business Review: January 2024

## THE HEADLINE

Revenue up 15% but CAC increasing faster than LTV

## KEY METRICS AT A GLANCE

┌────────┬────────┬────────┬────────┐
│ MRR │ NRR │ CAC │ LTV │
│ $125K │ 108% │ $450 │ $2,200 │
│ ▲15% │ ▲3% │ ▲22% │ ▲8% │
└────────┴────────┴────────┴────────┘

## WHAT'S WORKING

✓ Enterprise segment growing 25% MoM
✓ Referral program driving 30% of new logos
✓ Support satisfaction at all-time high (94%)

## WHAT NEEDS ATTENTION

✗ SMB acquisition cost up 40%
✗ Trial conversion down 5 points
✗ Time-to-value increased by 3 days

## ROOT CAUSE

[Mini chart showing SMB vs Enterprise CAC trend]
SMB paid ads becoming less efficient.
CPC up 35% while conversion flat.

## RECOMMENDATION

1. Shift $20K/mo from paid to content
2. Launch SMB self-serve trial
3. A/B test shorter onboarding

## NEXT MONTH'S FOCUS

- Launch content marketing pilot
- Complete self-serve MVP
- Reduce time-to-value to < 7 days
```

## Writing Techniques

### Headlines That Work

```markdown
BAD: "Q4 Sales Analysis"
GOOD: "Q4 Sales Beat Target by 23% - Here's Why"

BAD: "Customer Churn Report"
GOOD: "We're Losing $2.4M to Preventable Churn"

BAD: "Marketing Performance"
GOOD: "Content Marketing Delivers 4x ROI vs. Paid"

Formula:
[Specific Number] + [Business Impact] + [Actionable Context]
```

### Transition Phrases

```markdown
Building the narrative:
• "This leads us to ask..."
• "When we dig deeper..."
• "The pattern becomes clear when..."
• "Contrast this with..."

Introducing insights:
• "The data reveals..."
• "What surprised us was..."
• "The inflection point came when..."
• "The key finding is..."

Moving to action:
• "This insight suggests..."
• "Based on this analysis..."
• "The implication is clear..."
• "Our recommendation is..."
```

### Handling Uncertainty

```markdown
Acknowledge limitations:
• "With 95% confidence, we can say..."
• "The sample size of 500 shows..."
• "While correlation is strong, causation requires..."
• "This trend holds for [segment], though [caveat]..."

Present ranges:
• "Impact estimate: $400K-$600K"
• "Confidence interval: 15-20% improvement"
• "Best case: X, Conservative: Y"
```

## Best Practices

### Do's

- **Start with the "so what"** - Lead with insight
- **Use the rule of three** - Three points, three comparisons
- **Show, don't tell** - Let data speak
- **Make it personal** - Connect to audience goals
- **End with action** - Clear next steps

### Don'ts

- **Don't data dump** - Curate ruthlessly
- **Don't bury the insight** - Front-load key findings
- **Don't use jargon** - Match audience vocabulary
- **Don't show methodology first** - Context, then method
- **Don't forget the narrative** - Numbers need meaning

## Resources

- [Storytelling with Data (Cole Nussbaumer)](https://www.storytellingwithdata.com/)
- [The Pyramid Principle (Barbara Minto)](https://www.amazon.com/Pyramid-Principle-Logic-Writing-Thinking/dp/0273710516)
- [Resonate (Nancy Duarte)](https://www.duarte.com/resonate/)

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
