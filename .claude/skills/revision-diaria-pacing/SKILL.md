---
name: revision-diaria-pacing
description: Metodología de pacing de la meta para la Revisión Diaria (venta, pedidos, tráfico, CR y AOV). Úsala al crear, modificar o auditar herramientas/Tablero_de_Control_-_Revision_Diaria.html o cualquier cálculo de avance contra meta, cierre proyectado, puente tráfico-CR-ticket o causa de brecha.
---

# Metodología de Revisión Diaria: pacing de la meta

Documento completo: `docs/metodologia_revision_diaria.md`. Aplica siempre estas reglas:

1. **Cero insumos extra.** Todo sale de venta, pedidos y tráfico, real y plan, por día y canal. No agregues columnas, archivos ni ajustes; el CSV y las claves locales no cambian.
2. **Cinco métricas con el mismo método.** Venta, pedidos, tráfico, CR y AOV: avance = real ÷ plan al corte; cierre = real + (real ÷ plan de lo capturado) × (plan no capturado + plan restante); falta por día = máx(0, meta − real) ÷ días restantes. El cierre de venta debe coincidir con el pronóstico base existente.
3. **Tasas con totales.** CR = Σ pedidos ÷ Σ tráfico; AOV = Σ venta ÷ Σ pedidos; su cierre sale de los totales proyectados. Nunca promedies tasas diarias ni de canales. CR en pp, AOV en pesos y %.
4. **Consolidado por canal.** Cada canal tiene su denominador (sesiones, llamadas, mensajes) y no se deduplica. El CR consolidado se muestra por canal; el tráfico agregado se rotula «Interacciones (referencia)».
5. **Puente que cuadra.** Venta = Tráfico × CR × Ticket, repartido con logaritmos (LMDI) por canal y sumado; los efectos suman exactamente la brecha. La parte sin captura y la parte sin base de reparto se muestran aparte; nunca se esconden.
6. **Causa con materialidad.** Crisis de tráfico, fuga de conversión, doble impacto o pérdida de ticket, con un efecto contado como pérdida solo si supera −1 % del plan. La causa solo aparece si la venta va por debajo del plan.
7. **Honestidad con los datos.** Sin captura o sin plan: «Pendiente» o «Información insuficiente», nunca ceros ni `NaN`. Con menos de 3 días capturados, el cierre es indicativo.
8. **Se conserva.** Semáforo (verde desde 99.95 %, sin ámbar), ids y pestañas, estructura de `pacingCanal` y `resumenHoy`, sincronización con Supabase. La herramienta es protegida: se modifica solo con autorización explícita.
9. **Verificación.** Probar con ceros, un día, canal sin captura y mes sin plan; comprobar que los efectos del puente suman la brecha (tolerancia 1e-6) y correr los verificadores P1.1, P1.2 y Sistema de Diseño.
