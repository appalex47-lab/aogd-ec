# Centro de conciliación de SKU · guía de operación

**Estado:** preparado localmente, **no aprobado para operar**. La pantalla sigue apagada por omisión y hoy guarda solo en el navegador. Lo que falta para operar con datos reales está en la sección 4 («Lista de salida a producción»).

## 1. Guía para Comercial

**Para qué sirve.** Algunos SKU llegan de la hoja de cálculo como `7.50108E+12`: el programa borró dígitos y el código original no se puede recuperar. El Centro te deja relacionar cada uno con el SKU correcto del catálogo maestro, sin unir productos por parecido de nombre.

**Cómo se usa** (la pantalla aparece con `?conciliacion=1`):

1. **Carga el catálogo maestro.** Usa la plantilla que baja el botón «Plantilla». No se completan datos que no vengan en tu archivo.
2. **Consulta la bandeja.** Muestra los SKU dañados con su nombre, cuántas ventas tocan y el motivo por el que están en revisión. Puedes buscar y filtrar por estado.
3. **Descarga el archivo de trabajo** con «Exportar». Trae el SKU original, el nombre y, cuando hay un candidato claro, una sugerencia. **Una sugerencia no se aplica sola.**
4. **Corrige en Excel.** Llena «Acción» y «SKU maestro». Acciones: `proponer`, `aprobar`, `rechazar`, `dejar_pendiente`. Hoy solo `proponer` se puede aplicar (ver sección 3).
5. **Importa el archivo.** Verás una vista previa: cuántas filas son válidas, inválidas o bloqueadas por Regulatorio, y qué cambia en cada una. **Todavía no se cambió nada.**
6. **Descarga los errores** con «Descargar errores»: un archivo con cada fila que no se aplicará y su motivo. Corrígelas y vuelve a importar.
7. **Confirma.** Marca la casilla y pulsa «Aplicar». Se aplican solo las filas válidas; si algo falla a mitad, no se aplica nada del lote.
8. **Revisa el resultado** en el mensaje del lote. Puedes reintentar lo que falló: lo que ya se aplicó no se repite.

**Cómo leer los resultados de cada fila**

| Resultado | Qué significa | Qué hacer |
|---|---|---|
| Válida | Cumple las reglas; se aplicará al confirmar | Nada |
| Inválida | Falta un dato, el SKU maestro no existe, hay duplicados en el archivo o el nombre contradice al maestro | Corrige esa fila y reimporta |
| Bloqueada por Regulatorio | El SKU (o un código compatible) está en la lista de exclusión | No se puede corregir aquí; consulta a Regulatorio |
| Requiere identidad verificada | Aprobar o rechazar son decisiones definitivas | Hoy no se aplican (sección 3) |
| Sin cambios | La corrección ya estaba registrada | Nada |

**Lo que el Centro nunca hace:** cambiar ventas, unir SKU por parecido de nombre, convertir un código en número (los ceros iniciales se conservan) ni habilitar una operación comercial prohibida por una corrección de identidad.

## 2. Guía para Administración y Soporte

**Arquitectura actual (lo que existe y funciona).**

| Capa | Archivo | Estado |
|---|---|---|
| Lógica pura (reglas, validación, lotes, reportes) | `herramientas/conciliacion-sku.js` | Probada: 77 verificaciones |
| Pantalla | `herramientas/conciliacion-sku-ui.js` | Apagada por omisión; probada en 3 anchos |
| Lectura de SKU ambiguos | tabla `comercial_registros` de Supabase, solo lectura | Real |
| Guardado de propuestas | `localStorage` del navegador (clave `comercial_conciliacion_v1`) | **Solo un navegador; no es respaldo ni evidencia** |
| Guardado en la nube | `docs/AOGD/sql/conciliacion_sku_v1.sql` | **Propuesto y probado en un PostgreSQL local; no aplicado** |

**Identidad y permisos.** Hoy no hay identidad verificada: las 145 sesiones de Supabase son anónimas, ninguna tiene correo, y el permiso que existe (`tablero_es_dispositivo_autorizado()`, 46 dispositivos) autoriza equipos, no personas. Una sesión anónima nunca se presenta como identidad verificada. El modelo propuesto exige una sesión **no anónima** dada de alta en `conciliacion_operador` con uno de cuatro niveles: `consulta` < `prepara` < `aplica` < `admin`. Quién recibe cada nivel lo decide la gerencia; el repositorio no inventa usuarios.

**Persistencia propuesta** (`conciliacion_sku_v1.sql`):

- Tablas: `conciliacion_operador`, `conciliacion_operacion`, `conciliacion_equivalencia`, `conciliacion_auditoria`.
- Nada se escribe directo: solo las funciones `conciliacion_aplicar` y `conciliacion_revertir`, que revisan el rol.
- **Idempotencia:** cada lote lleva una clave única; repetirla devuelve el resultado original sin duplicar.
- **Cambios concurrentes:** cada fila trae la versión que tenía al exportarse; si cambió, se rechaza como «obsoleta».
- **Sobrescritura:** reemplazar una corrección vigente exige marcarla expresamente.
- **Trazabilidad:** quién, cuándo, motivo (obligatorio), versión previa y nueva, filas aplicadas y falladas. La auditoría no admite edición ni borrado.
- **Reversión de un lote** solo si ninguna corrección posterior lo reemplazó.
- Pruebas: `.claude/skills/verificacion-tableros/pruebas-pg/conciliacion-sku-pg.sh` (35 verificaciones contra PostgreSQL real local, incluida una carrera de dos sesiones). Una mutación deliberada del SQL hace fallar 8.

**Manejo de errores.** Un lote es todo o nada en memoria; si falla, la casilla de confirmación se consume y hay que marcarla otra vez. Errores por fila quedan listados con motivo. Mensajes en lenguaje llano; el detalle técnico va a la consola.

**Configuración necesaria antes de operar** (no existe hoy): proveedor de inicio de sesión con identidad por persona en Supabase, alta de operadores con su nivel, aplicar la migración y conectar la pantalla a las funciones (pendiente técnico, sección 4).

**Recuperación.** Apagar la pantalla (quitar la bandera) no cambia ventas. Revertir lotes desde la bandeja. Revertir la migración: `docs/AOGD/sql/conciliacion_sku_v1_rollback.sql` (antes, exportar `conciliacion_auditoria` y `conciliacion_operacion`).

**Despliegue y reversión.** Ver `publicar-cambios-tableros`: subir `?v=` con `herramientas/version.sh`, regenerar `tailwind.css`, correr la suite, PR. GitHub Pages publica desde `main`: no fusionar sin decisión expresa.

## 3. Límites actuales que hay que conocer

- **Aprobar y rechazar no funcionan** hasta que exista identidad verificada. `proponer` sí.
- **Las propuestas no salen del navegador.** Otra persona u otro equipo no las ve.
- **La pantalla aún no avisa antes de sobrescribir** una corrección vigente ni detecta un archivo viejo. Esas dos protecciones existen en la base propuesta (y están probadas ahí), no en la pantalla.
- **El Calendario no usa las equivalencias todavía** (`aplicarEquivalencias` existe y está probada, pero no está conectada).
- **Datos reales medidos en la nube (solo lectura):** 463 líneas de venta con SKU ambiguo, 134 códigos distintos y 361 combinaciones código + nombre.
- **La lista de exclusión regulatoria** (9 SKU y 1 patrón de nombre) la armó el equipo «para validar» y **Regulatorio no la ha validado**.

## 4. Lista de salida a producción

Nada de esto se ha hecho. Cada punto requiere a una persona.

| # | Requisito | Quién decide o hace | Estado |
|---|---|---|---|
| 1 | Definir quién es cada operador y su nivel (consulta, prepara, aplica, admin) | Gerencia de e-commerce | Pendiente de aprobación |
| 2 | Habilitar inicio de sesión por persona (no anónimo) en Supabase | Quien administra Supabase | Pendiente de configuración |
| 3 | Aprobar el modelo y aplicar `conciliacion_sku_v1.sql` primero en una rama de pruebas de Supabase | Gerencia + Supabase | Pendiente de aprobación |
| 4 | Conectar la pantalla a `conciliacion_aplicar` y `conciliacion_revertir` y probar con dos usuarios reales | Desarrollo | Pendiente técnico |
| 5 | Validar la lista de exclusión y el trato de los 9 códigos compatibles con SKU excluidos | Regulatorio / Legal | Pendiente de aprobación |
| 6 | Confirmar los estados válidos del catálogo (hoy `activo`, `inactivo`) y la regla de nombres | Comercial | Pendiente de aprobación |
| 7 | Cargar el catálogo maestro real | Comercial | Pendiente de aprobación |
| 8 | Ensayo con un lote pequeño, revisión de la auditoría y ensayo de reversión | Comercial + Soporte | Pendiente |
| 9 | Decidir el orden de fusión de los PR y fusionar | Gerencia | Pendiente de aprobación |
| 10 | Conectar las equivalencias activas al Calendario | Desarrollo + Comercial | Pendiente técnico |

## 5. Matriz de reglas

«Validador» es quien debe confirmar que la regla refleja la política real. **Ninguna regla regulatoria está aprobada por Legal o Regulatorio.**

| Regla | Fuente | Comportamiento esperado | Prueba | Validador | Aprobada |
|---|---|---|---|---|---|
| Unidad de trabajo = SKU original + nombre normalizado | Diseño del módulo | No se unen productos distintos por texto | `calculo-conciliacion-sku.js` (agrupación) | Comercial | No |
| Sugerir no es aplicar | Diseño | Una sugerencia nunca se aplica sola | idem (escenarios 1–22) | Comercial | No |
| Contradicción de cotejo impide aprobar | Diseño | Nombre, marca, presentación, concentración, contenido o laboratorio distintos → no se aprueba | idem | Comercial | No |
| Regulatorio prevalece | Lista en `calendario-contexto.js` (9 SKU + 1 patrón) | Excluido, compatible con excluido o nombre con patrón → «pendiente de Regulatorio», no se propone ni aprueba | idem + prueba de pantalla | **Regulatorio / Legal** | **No** |
| Maestro excluido no se asigna | Diseño | Corregir una identidad no habilita un producto excluido | idem | **Regulatorio / Legal** | **No** |
| Sin identidad verificada no hay decisiones | Hallazgo de identidad | Aprobar, rechazar y revertir se rechazan | idem + `conciliacion-sku-pg.sh` | Gerencia | No |
| Todo o nada por lote | Diseño | Falla a mitad → se cancela el lote | idem | Comercial | No |
| Ceros iniciales se conservan | Requisito de la misión | El SKU es texto; nunca número | idem (reporte) + `conciliacion-sku-pg.sh` | Comercial | No |
| Sin duplicados ni doble aplicación | Requisito de la misión | Misma clave o mismo maestro → sin cambios | `conciliacion-sku-pg.sh` | Soporte | No |
| Archivo obsoleto se rechaza | Requisito de la misión | Versión esperada ≠ vigente → «obsoleta» | `conciliacion-sku-pg.sh` | Soporte | No |
| Sobrescribir exige marca expresa | Requisito de la misión | Reemplazar una corrección vigente sin marca se rechaza | `conciliacion-sku-pg.sh` | Comercial | No |
| Estados válidos del catálogo | Supuesto de Comercial | `activo`, `inactivo` | prueba de catálogo | Comercial | No |
