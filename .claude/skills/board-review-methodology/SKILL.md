---
name: board-review-methodology
description: Metodología de revisión operativa para cualquier tablero del repositorio (herramientas/*.html). Úsala al diseñar, auditar o rediseñar el recorrido de uso de un tablero de analítica, sus pestañas, su captura de datos y su acabado, simulando la sesión real de un experto desde la primera hasta la última interacción.
---

# Metodología de revisión de tableros

Todo tablero de analítica de este repositorio se diseña y audita simulando el recorrido real de un experto, **desde la primera hasta la última interacción**. La pregunta de cada pantalla es: ¿en qué interacción del recorrido sirve y qué decisión cambia? Lo que no sirve a ninguna interacción se fusiona, se mueve a una utilidad o se quita.

Combínala con `designing-ux-flows` (flujo y estados), `dashboard-logic-auditor` (fórmulas y denominadores), `impeccable` (acabado visual) y `data-storytelling` (síntesis ejecutiva).

## Reglas base

1. **Cero insumos adicionales.** Todo funciona al 100 % con las columnas y datos que la herramienta ya recibe (en la Revisión Diaria, los 4 canales con sus denominadores propios). Los datos opcionales solo enriquecen; si faltan, la función se degrada sin error ni bloqueo.
2. **Cero dependencias remotas nuevas.** Sin librerías ni servicios adicionales. Los tableros que guardan datos (Promociones, Calendario, Demanda) hablan solo con el Worker `demanda-api` mediante endpoints con nombre; nunca con SQL ni con Turso directamente, y un tablero nuevo no agrega otro servicio. Los tableros de solo lectura (Revisión Diaria, Tráfico) no tienen referencias a Turso ni a Cloudflare.
3. **Compatibilidad.** Se conservan ids, funciones y textos que usan los verificadores y la suite de pruebas de la herramienta, y el esquema de los respaldos (en la Revisión Diaria, JSON v8.1). Un cambio de estructura se declara antes de hacerse.
4. **Herramientas protegidas.** Un reporte de auditoría no modifica el HTML; se espera aprobación explícita antes de editar.
5. **Una sola fuente de cifras.** Cada KPI tiene una definición y se calcula una vez; las demás vistas la reutilizan.

## El recorrido: cinco interacciones

### Interacción 1: Apertura e integridad
Validar la fecha de corte y que los datos estén completos **en menos de 2 minutos y sin fricción**.
- Lo primero visible: mes, fecha de corte, filtro (canal o segmento) y un estado de integridad en una línea (qué falta y dónde completarlo con un clic).
- La captura faltante se resuelve desde ese estado, no buscando en otras pestañas.
- Nada que exija leer antes de saber si se puede confiar en las cifras.

### Interacción 2: Salud y pacing
Evaluar el acumulado del periodo y el ritmo de cierre frente a la meta.
- Un bloque único: real, plan al corte, avance, cierre proyectado y lo que falta por día, en las métricas clave.
- **Gestión por excepción:** si todo está en verde, el tablero lo dice y no exige navegación profunda. Si hay desviación, apunta directo a la interacción 3.
- Máximo 6 KPIs principales; cada uno responde «¿qué decisión cambia si sube o baja?».

### Interacción 3: Aislamiento de excepciones
Bajar al detalle diario o segmentado **solo** para diagnosticar la causa raíz de una desviación: volumen (tráfico) frente a conversión frente a ticket.
- El detalle se abre desde la excepción (con el segmento ya filtrado), no como una pestaña paralela.
- El reparto de la causa suma exactamente la desviación; lo que no se puede repartir se muestra aparte.

### Interacción 4: Patrones temporales
Contrastar el comportamiento por perfil de día (lunes a viernes, fin de semana, festivo) y la evolución semanal (semana contra semana) para distinguir ruido diario de tendencia.
- Una sola vista de patrones, con el perfil de día y la semana juntos o en un conmutador, sin vistas que repitan la tabla diaria.
- Nunca concluir una tendencia con menos de dos semanas completas; con poca base, decirlo.

### Interacción 5: Cierre y acción
Documentar compromisos, revisar el seguimiento de acciones previas y generar la síntesis ejecutiva para discutir con el equipo.
- Las acciones abiertas y vencidas se ven antes de crear nuevas; registrar una acción desde una excepción la pre-llena con la causa y el impacto.
- La síntesis (copiable o descargable) sigue la estructura de `data-storytelling`: qué pasó, por qué, qué hacemos y qué decidimos; en texto plano, sin emojis.

## Reglas de UX y acabado

1. **Pestañas.** Una pestaña por interacción que la necesite. Se eliminan las redundantes (las que repiten datos de otra) y las que no llevan a una acción. La navegación sigue el orden del recorrido.
2. **Utilidades.** Configuración, respaldos, importación, pruebas de calidad (QA) y ayuda viven en una utilidad del encabezado, no en el recorrido principal.
3. **Captura.** La captura manual prioriza los canales que no llegan por otra herramienta; los que se alimentan automáticamente se muestran de solo lectura.
4. **Iconografía.** Iconos SVG de una sola familia, trazo y tamaño uniformes. Prohibido usar emojis o glifos como icono (el estado se codifica con forma y texto, no solo con color).
5. **Cifras.** `tabular-nums` en toda cifra comparada; unidades visibles; variaciones en puntos porcentuales para tasas y en % para magnitudes.
6. **Cajas.** Sin cajas dentro de cajas, sin sombras ni degradados decorativos; dos radios y un acento, según `sistema-diseno/`.
7. **Micro-copy.** Textos cortos que nombran la acción o el hallazgo; sin etiquetas en mayúsculas con espaciado amplio sobre un encabezado; los errores nombran el problema y la recuperación.
8. **Móvil.** El recorrido completo funciona a 390 px sin desplazamiento horizontal; las tablas pasan a tarjetas apiladas.

## Recorrido de Promociones (banners, ofertas de producto y calendario)

La Revisión Diaria pregunta «¿cómo vamos contra la meta?». Promociones pregunta «¿qué corre, funcionó y qué hacemos?». Las cinco interacciones se adaptan así:

1. **Apertura e integridad.** Una línea fija: ventas de Comercial hasta qué fecha, cuántas ofertas y banners tienen veredicto, y si el calendario se leyó. Los avisos de datos no van sueltos por vista.
2. **Cómo vamos (pestaña Resumen).** Cambio neto de ofertas y de banners, lado a lado y sin sumarlos; máximo 6 tarjetas; lectura preliminar declarada cuando hay pocos días. Gestión por excepción: si nada requiere decisión, lo dice.
3. **Aislamiento de excepciones.** Desde una alerta del Resumen se llega a la vista de detalle ya filtrada («dejaron de vender», «descuento alto sin efecto», «bajaron»), no a una pestaña paralela. El reparto por categoría, descuento y mes suma el total.
4. **Patrones.** «Por mes» y «Por mes de oferta»: nunca concluir con menos de unos 15 días medidos; con poca base, decirlo.
5. **Cierre y acción.** Lectura y decisión por banner, y acciones abiertas antes de crear nuevas; la síntesis copiable sigue `data-storytelling` (qué pasó, por qué, qué hacemos, qué decidimos).

Pestañas actuales en orden: Hoy, Resumen, Resultados, Por mes, Ofertas de producto, Registro. Si una pestaña nueva repite datos de otra, se fusiona.

## Cómo auditar un tablero con esta skill

1. Recorrer cada interacción como un experto con un caso real: ¿dónde se frena?, ¿qué bloque satura el inicio?, ¿qué pestaña se repite?
2. Reportar por interacción: fricción, causa y propuesta, sin editar archivos protegidos.
3. Inventariar los elementos que los verificadores usan (ids, funciones, textos) y los formatos de respaldo, y marcar lo que debe quedar intacto.
4. Entregar un orden de implementación por riesgo (primero lo que no toca lógica) y esperar aprobación.

## Promociones: dos mediciones, un tablero

`Promociones.html` separa por sección lo que se mide distinto: **Banners y espacios** (venta del canal Web o App contra los 28 días previos; vistas Hoy, Resultados, Por mes y Registro), **Ofertas de producto** (unidades por día por SKU contra los días previos y el año pasado) y **Resumen**, que las pone lado a lado sin sumarlas. Cada sección trae una nota de una línea con su método (`SECCIONES` en el HTML). Una vista nueva se asigna a una sola sección; si necesita datos de las dos, va en el Resumen.
