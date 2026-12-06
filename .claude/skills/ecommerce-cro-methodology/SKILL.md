---
name: ecommerce-cro-methodology
description: Metodología avanzada de diagnóstico de tráfico, embudo y conversión para e-commerce. Úsala al desarrollar o auditar herramientas de analítica, tráfico y conversión en este repositorio.
---

# Metodología de Análisis de Tráfico y Conversión E-commerce

Al desarrollar o auditar herramientas de tráfico y conversión en este proyecto, aplica siempre estas reglas:

1. **Descomposición de Causa Raíz (Pedidos = Sesiones × CR):**
   - Clasifica automáticamente toda caída de pedidos en:
     a) *Crisis de tráfico*: Sesiones caen >= umbral%, CR estable.
     b) *Fuga de conversión*: Sesiones estables/suben, CR cae >= umbral%.
     c) *Doble impacto*: Ambos caen.

2. **Benchmark por Día de la Semana (DoW) y Significancia:**
   - Compara cada fecha contra el promedio móvil de los mismos días de la semana de las últimas 4 semanas (ej. lunes vs. últimos 4 lunes) para evitar falsas alarmas por estacionalidad semanal, manteniendo como respaldo el benchmark simple si hay pocos datos históricos.
   - Respeta el filtro de "Sesiones mínimas por día" (Poco volumen) para evitar ruido estadístico.

3. **Diagnóstico Cruzado (Canal × Dispositivo) y Reglas Heurísticas:**
   - Evalúa combinaciones de Canal + Dispositivo.
   - Genera diagnósticos automáticos accionables según el patrón (ej. si el tráfico se mantiene pero cae el CR solo en Mobile, sugerir revisión de velocidad de carga, UX móvil o pasarela de pago; si cae el tráfico en un canal específico, sugerir revisión de pauta, enlaces o rastreo UTM).

4. **Expansión Retrocompatible del Machote CSV:**
   - Mantén 100% compatible el machote actual (`Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos`) y cualquier lógica existente de calidad de tráfico.
   - Agrega soporte opcional para columnas adicionales de GA4 si vienen en el CSV: `Ingresos` (Revenue), `Agregar al carrito` (add_to_carts) y `Inicio de pago` (begin_checkout) para calcular AOV (Ticket Promedio) y tasas de paso del embudo.

5. **Traducción a Dinero y Flujo de Acciones:**
   - Calcula `Pedidos Perdidos` e `Ingresos en Riesgo ($)` (usando la columna de ingresos si existe, o un campo configurable de Ticket Promedio / AOV en la sección de Alertas).
   - Al hacer clic en "Registrar acción" desde una alerta, pre-llena automáticamente el campo "Origen / detalle" con el diagnóstico de causa raíz y el "Impacto estimado ($)".

6. **Cero insumos adicionales (regla base):**
   - Toda mejora, cálculo o análisis debe funcionar al 100 % usando únicamente las columnas base actuales del tablero (`Fecha, Canal, Fuente / medio, Campaña, Disp., Sesiones, Pedidos`).
   - Nunca exijas ni solicites al usuario columnas, archivos o datos extra para que una función trabaje.
   - Las columnas opcionales (`Ingresos`, `Agregar al carrito`, `Inicio de pago`, `Usuarios`, `Vistas de producto`) y los ajustes opcionales (ticket promedio configurable) solo enriquecen el resultado. Si faltan, la función se degrada sin error ni bloqueo: por ejemplo, las alertas muestran pedidos perdidos pero no ingresos en riesgo. Como máximo se muestra un aviso informativo.
   - Al diseñar una regla nueva, verifica primero que se pueda calcular con Sesiones y Pedidos por fecha, canal, fuente, campaña y dispositivo. Si no se puede, la regla no entra.
