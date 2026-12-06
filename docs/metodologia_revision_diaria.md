# Metodología de Revisión Diaria: pacing de la meta

Metodología para revisar, cada día, si el mes va al ritmo de su meta en **dinero, pedidos, tráfico, conversión (CR) y ticket promedio (AOV)**, entender por qué y decidir qué hacer. Es el complemento de `docs/metodologia_calidad_trafico.md` (calidad del tráfico) para la herramienta `herramientas/Tablero_de_Control_-_Revision_Diaria.html`. Versión operativa. Los umbrales marcados como «propuesta» están por calibrar con el histórico.

**Regla base (cero insumos extra):** todo se calcula con lo que el tablero ya captura por día y canal: venta, pedidos y tráfico, real y plan. No se exige ninguna columna, archivo o ajuste nuevo. El CSV y las claves de almacenamiento local no cambian.

## 1. Propósito y frontera

**Pregunta central:** ¿vamos al ritmo de la meta del mes, a cuánto vamos a cerrar y qué palanca (tráfico, conversión o ticket) explica la diferencia?

**Sí hacemos**
- Medir el avance contra el plan acumulado al corte en las cinco métricas.
- Proyectar el cierre del mes al ritmo observado y calcular lo que falta por día.
- Repartir la brecha de venta entre tráfico, conversión y ticket, y nombrar la causa.
- Dejar el diagnóstico listo para decidir hoy (resumen copiable y acción registrable).

**No hacemos**
- Auditar campañas ni calidad de tráfico (eso es Tráfico y Conversión).
- Deduplicar clientes o pedidos entre canales: cada canal conserva su propio denominador.
- Pronosticar estacionalidad o eventos: el cierre asume que el resto del mes rinde igual que lo observado contra su plan.

## 2. Arquitectura de la revisión

| Nivel | Qué responde | Dónde se ve |
|---|---|---|
| 1. Estado | ¿Voy al ritmo? ¿A cuánto cierro? | Banner de diagnóstico y tabla «Pacing de la meta» |
| 2. Causa | ¿Por qué falta (o sobra) venta? | Puente «Por qué falta venta» y causa en una línea |
| 3. Acción | ¿Qué hago hoy y cuánto necesito por día? | «Recuperación requerida», simulador What-If, «Registrar acción» y «Copiar resumen» |

El canal elegido manda: con un canal se lee su CR y su tráfico propios; en **Consolidado** se suman dinero, pedidos y ticket, pero el CR se lee **por canal**.

## 3. Pacing de la meta en cinco métricas

Para cada métrica volumétrica (venta, pedidos, tráfico), con *real* = acumulado observado al corte:

| Concepto | Fórmula |
|---|---|
| Plan al corte | Σ plan de los días hasta el corte. Con captura parcial en consolidado, solo el plan de los canales y días capturados («plan de lo capturado») |
| Avance | real ÷ plan al corte |
| Ritmo observado | real ÷ plan de lo capturado |
| Cierre proyectado | real + ritmo × (plan no capturado hasta el corte + plan restante después del corte) |
| Meta del mes | Σ plan de todos los días del mes |
| Falta por día | máx(0, meta − real) ÷ días restantes después del corte |

El cierre de **venta** es el pronóstico de cierre base que el tablero ya tenía (cuatro componentes); pedidos y tráfico usan exactamente el mismo método.

**Tasas (nunca se promedian):**

| Métrica | Real | Plan | Cierre proyectado | Meta del mes |
|---|---|---|---|---|
| CR | Σ pedidos ÷ Σ tráfico | plan pedidos ÷ plan tráfico | pedidos proyectados ÷ tráfico proyectado | meta pedidos ÷ meta tráfico |
| AOV | Σ venta ÷ Σ pedidos | plan venta ÷ plan pedidos | venta proyectada ÷ pedidos proyectados | meta venta ÷ meta pedidos |

- El CR se compara en **puntos porcentuales (pp)**; el AOV en pesos y en %. Nunca se mezclan ambas escalas en una misma etiqueta.
- El «Falta por día» de CR y AOV es la **brecha actual** contra el plan, no una cuota: una tasa no se «recupera por día».

## 4. Puente de la brecha de venta

Venta = Tráfico × CR × Ticket. La brecha de venta contra el plan se reparte con el método logarítmico (LMDI):

- Sea L = (V₁ − V₀) ÷ (ln V₁ − ln V₀), donde V₀ es el plan y V₁ el real.
- Efecto tráfico = L × ln(S₁ ÷ S₀). Efecto conversión = L × ln(CR₁ ÷ CR₀). Efecto ticket = L × ln(AOV₁ ÷ AOV₀).
- **Los tres efectos suman exactamente la brecha** (sin residuo de interacción). Un efecto negativo es pérdida; uno positivo compensa.

Reglas:
- Se calcula **por canal con su propio denominador** y los efectos (en dinero) se suman. Así el consolidado no mezcla sesiones con llamadas ni mensajes.
- Se calcula sobre el plan de lo capturado. La parte de la brecha que corresponde a días o canales **sin captura** se muestra aparte («Días o canales sin captura»), para que el puente siempre cuadre con la brecha de la tarjeta.
- Si un canal tiene cero pedidos, cero sesiones o plan en cero, no hay base para repartir: su brecha va a «Sin base para repartir».

## 5. Causa de la brecha

Misma lógica de la sección 15.1 de `docs/metodologia_calidad_trafico.md`, con una cuarta causa. Un efecto cuenta como pérdida si es menor que −1 % del plan comparado (materialidad, propuesta).

| Causa | Condición |
|---|---|
| Crisis de tráfico | Pierde tráfico; la conversión se sostiene |
| Fuga de conversión | Pierde conversión; el tráfico se sostiene |
| Doble impacto | Pierden tráfico y conversión |
| Pérdida de ticket | Solo pierde el ticket |

La línea de causa solo aparece cuando la venta va **por debajo** del plan y nombra la palanca con la mayor pérdida.

**Cuidado al leer el consolidado:** una suma de canales puede ocultar un canal con fuga si otro la compensa. Revisa siempre el CR por canal.

## 6. Captura parcial y suficiencia de datos

- **Sin captura al corte:** las métricas se muestran como «Pendiente» o «Información insuficiente»; no se inventan ceros.
- **Captura parcial (consolidado):** el avance se compara contra el plan de los canales capturados y se avisa cuáles faltan. El cierre sigue proyectando el plan total con el ritmo de lo capturado.
- **Pocos días:** con menos de 3 días con captura el cierre se marca como indicativo (aviso, no bloqueo; propuesta).
- **Mes nuevo sin plan:** sin plan cargado no hay avance ni cierre; el tablero pide cargar o capturar el plan.
- **Semáforo:** verde desde 99.95 % del plan al corte, rojo por debajo, sin ámbar. Es un criterio compartido con otras herramientas y no cambia aquí.

## 7. Qué decisión cambia cada métrica

| Si… | Entonces… |
|---|---|
| Venta baja y tráfico baja | Revisar con Paid Media y SEO; abrir acción de tráfico |
| Venta baja y el CR baja | Revisar con Tráfico y Conversión (por dispositivo y etapa del embudo) y con Ecommerce/App (checkout, pagos, disponibilidad) |
| Venta baja y el ticket baja | Revisar mezcla de productos, promociones y envío mínimo con Comercial |
| El cierre proyectado ≥ 100 % de la meta | Mantener; no intervenir por el ritmo del mes |
| La cuota diaria requerida supera el plan futuro en más de lo razonable | Usar el simulador What-If para decidir cuánta palanca hace falta |

## 8. Protocolo diario

1. Elegir el mes y la fecha de corte; confirmar que hay captura de todos los canales (o ver cuáles faltan).
2. Leer el diagnóstico y la tabla «Pacing de la meta».
3. Si va por debajo, leer el puente y la causa; abrir el CR por canal.
4. Decidir: acción correctiva (registrar acción), simulación o seguir.
5. Copiar el resumen ejecutivo y compartirlo.

## 9. Diccionario de datos

Por día y canal: `ventaReal`, `ventaPlan`, `pedidosReal`, `pedidosPlan`, `sesionesReal` (sesiones, llamadas o mensajes según el canal) y `sesionesPlan`. El tablero ya los pide. Los denominadores del CR son distintos por canal y **no se deduplican** entre canales.

## 10. Pendientes de calibración

- Materialidad del 1 % para considerar un efecto como pérdida.
- Mínimo de 3 días con captura para quitar el aviso de cierre indicativo.
- El cierre proyectado asume que el resto del mes rinde igual contra su plan; no considera eventos ni estacionalidad dentro del mes.
- El puente del consolidado puede ocultar compensaciones entre canales.
- Sin pruebas con meses reales completos; solo datos de demostración y sintéticos.
