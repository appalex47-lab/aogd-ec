# Centro de conciliación de SKU · informe de la misión «de PR a herramienta operativa»

Fecha de corte: 1 de enero de 2027 (UTC). Rama de trabajo: `claude/conciliacion-sku`. No se hizo push, fusión, despliegue, migración productiva ni escritura en bases de datos productivas.

## Veredicto

**El Centro de SKU no está listo para entregarse a Comercial en operación real.** La lógica y la pantalla funcionan y están probadas; lo que falta es identidad por persona, guardado en la nube y validación regulatoria, y ninguna de las tres depende solo del código.

## 1. Inventario (Fase 0)

| Tipo | Elemento | Evidencia |
|---|---|---|
| Existe y funciona | Detección de SKU ambiguos, agrupación por SKU + nombre, cotejo contra catálogo, sugerencias, bloqueo regulatorio | `calculo-conciliacion-sku.js` (77 verificaciones) |
| Existe y funciona | Exportar, importar, vista previa, paginación, confirmación de un solo uso, lote todo o nada, reversión en memoria | pruebas de lógica y de navegador (ver sección 5) |
| Existe y funciona | Lectura real de SKU ambiguos en Supabase (solo lectura) | 463 líneas, 134 códigos, 361 combinaciones código + nombre |
| Nuevo en esta misión | Descarga de errores de la vista previa y reporte del lote | 5 verificaciones de lógica + `comercial-conciliacion-errores.js` (13) |
| Nuevo en esta misión | Modelo de guardado con roles, idempotencia, versión por fila, auditoría y reversión | `docs/AOGD/sql/conciliacion_sku_v1.sql`, 35 verificaciones contra PostgreSQL real local |
| Incompleto | Guardado: solo `localStorage` de un navegador | no sirve como evidencia ni se comparte entre personas |
| Incompleto | Pantalla sin aviso de sobrescritura ni detección de archivo viejo | esas protecciones solo existen en la base propuesta |
| Incompleto | Historial consultable y resultado del lote descargable desde la pantalla | `reporteLote` existe en lógica, sin botón |
| Simulado | Aprobar y rechazar (`puedeDecidir` nunca es verdadero) | hoy solo `proponer` se aplica |
| Simulado | Nombre del autor: «Tu nombre (no verificado)» | texto libre |
| No existe | Identidad por persona: 145 sesiones de Supabase, todas anónimas, 0 con correo | consulta de solo lectura |
| No existe | Tablas `conciliacion_*` en Supabase | `list_tables`: ninguna |
| No existe | Conexión de las equivalencias con el Calendario | `aplicarEquivalencias` sin usar |
| No validado | Lista de exclusión regulatoria (9 SKU y 1 patrón) | «la valida Regulatorio» en el código |

**Autenticación real hoy.** Supabase abre sesión anónima y la función `tablero_es_dispositivo_autorizado()` revisa si ese usuario anónimo está en `tablero_dispositivos` (46 equipos). Autoriza equipos, no personas. El Worker repite esa misma revisión con el token de la sesión. Los permisos de escritura sobre `comercial_registros` también son por equipo: cualquiera de los 46 puede hoy insertar, actualizar o borrar ahí. Eso no se tocó.

**Dependencias.** `conciliacion-sku.js` usa `calendario-sku.js` (clave de SKU) y la lista de exclusión de `calendario-contexto.js`. La pantalla depende de `tailwind.css` y de `?v=` compartido en Comercial.

## 2. Integración de #294 y #295 (Fase 1)

| Pregunta | Respuesta |
|---|---|
| ¿Se pueden fusionar sin perder cambios? | Sí. Una fusión de prueba (en una copia temporal, sin tocar ninguna rama) tiene **un solo conflicto textual**: la línea de pruebas de cálculo de `ejecutar.sh`, donde cada PR agrega nombres distintos |
| ¿Cómo se resuelve? | Unir ambas listas: la de #294 más `calculo-conciliacion-sku`. El resultado pasa la revisión de sintaxis (111 OK) |
| Archivos en común | `ejecutar.sh` (conflicto), `Calendario.html` (líneas distintas, se unen solos), `calendario-sku.js` (idéntico en ambas) |
| ¿`tailwind.css` fusionado es correcto? | Sí: es idéntico byte a byte al regenerado desde `tailwind.in.css`, así que ninguna clase de #294 queda sin estilo |
| ¿Conflicto funcional aunque GitHub diga que se puede fusionar? | No se encontró. `calendario-sku.js` es el mismo archivo en ambas ramas |
| Pruebas del resultado fusionado | **89 de 91.** Fallan `hoy-asesor` y `hoy-estado-actualizacion` (ver abajo); `demanda-seo-anual` y `calendario-catalogo` pasan |
| Checks en GitHub de #295 | «Sintaxis, cálculo y Worker»: correcto. «Navegador (Playwright)»: **falla** en `demanda-seo-anual` (en mi corrida local también en `calendario-catalogo`) |
| ¿Por qué falla ese check en #295? | Esa prueba depende de la fecha real y falla desde el 31 de diciembre de 2026. **#294 ya la corrige** fijando el reloj de la prueba. No es regresión de #295 |

**Orden recomendado: #294 primero, luego #295.** #294 trae la corrección del reloj; #295 queda verde al actualizarse contra `main`, con el conflicto de `ejecutar.sh` por resolver una sola vez. No hace falta extraer una dependencia compartida.

**Hallazgo nuevo que afecta a cualquier fusión:** desde el 1 de enero de 2027 también fallan en `main` `hoy-asesor` y `hoy-estado-actualizacion` (Portal A, dependen de la fecha). Con ellas en rojo, el CI de cualquier PR y el de `main` fallarán, y **la publicación en GitHub Pages sale de `main`**. Se recomienda corregir esas dos pruebas en un PR aparte, antes de fusionar. No se tocaron aquí porque no son de esta misión y requieren tu autorización.

## 3. Lo que se construyó y lo que no (Fases 2 a 6)

| Fase | Resultado |
|---|---|
| 2 Identidad y permisos | Modelo de cuatro niveles basado en una sesión **no anónima** registrada por un administrador; las funciones rechazan sesiones anónimas, no registradas y roles insuficientes (probado). **No se activó nada** y no se inventaron usuarios. Falta el inicio de sesión por persona, que es configuración externa |
| 3 Persistencia | Modelo con clave de operación única, versión por fila, motivo obligatorio, auditoría que no se edita ni se borra, reversión y script de retorno. Probado con PostgreSQL real, incluida una carrera de dos sesiones. **No aplicado** en Supabase |
| 4 Módulo de corrección masiva | Cubierto: consultar, exportar, corregir, importar, validar, vista previa, errores descargables, confirmación, aplicar solo válidas, ceros iniciales, sin unión por parecido, reintento sin repetir. **Falta en la pantalla:** conexión a la base, aviso de sobrescritura, archivo obsoleto, resultado descargable e historial |
| 5 Reglas | Matriz en `conciliacion_sku_operacion.md`, sección 5. Ninguna regla regulatoria aparece aprobada |
| 6 Experiencia de uso | Pantalla responsive probada a 390 y 1280 px, con paginación y selección conservada; botón nuevo «Descargar errores» |

## 4. Tabla de estado por requisito

| Requisito | Estado | Evidencia |
|---|---|---|
| Consultar SKU por revisar y ambiguos con su motivo | LISTO | pruebas de lógica y navegador |
| Exportar archivo con SKU y nombre | LISTO | `comercial-conciliacion` |
| Corregir, importar y validar estructura, tipos, duplicados y registros inexistentes | LISTO | lógica (77) |
| Vista previa con diferencias y descarga de errores | LISTO | `comercial-conciliacion-errores` |
| Confirmación explícita y lote todo o nada | LISTO | `comercial-conciliacion-confirmacion` (33) |
| Ceros iniciales y sin unión por parecido de nombre | LISTO | lógica y `conciliacion-sku-pg.sh` |
| Bloqueo regulatorio en la lógica | LISTO (técnico) | lógica; la lista **no está validada** (ver abajo) |
| Idempotencia, versión por fila, auditoría y reversión | LISTO como diseño probado; **no activo** | `conciliacion-sku-pg.sh` (35) |
| Conectar la pantalla a la base y consultar historial | PENDIENTE TÉCNICO | sin conexión ni pruebas con dos usuarios |
| Aviso de sobrescritura y archivo obsoleto en la pantalla | PENDIENTE TÉCNICO | solo en la base |
| Resultado del lote descargable y botón de historial | PENDIENTE TÉCNICO | `reporteLote` sin botón |
| Conectar equivalencias con el Calendario | PENDIENTE TÉCNICO | `aplicarEquivalencias` sin usar |
| Pruebas de sesión vencida y dos usuarios simultáneos en la pantalla | PENDIENTE TÉCNICO | solo en la base, con sesiones simuladas |
| Inicio de sesión por persona en Supabase | PENDIENTE DE CONFIGURACIÓN | 0 usuarios con correo |
| Aplicar la migración y probarla en una rama de Supabase | PENDIENTE DE CONFIGURACIÓN | requiere tu aprobación |
| Alta de operadores y sus niveles | PENDIENTE DE APROBACIÓN | decide la gerencia |
| Validar la lista de exclusión y los 9 códigos compatibles | PENDIENTE DE APROBACIÓN | Regulatorio / Legal |
| Estados del catálogo, regla de nombres y catálogo real | PENDIENTE DE APROBACIÓN | Comercial |
| Orden de fusión, publicación y activación para usuarios | PENDIENTE DE APROBACIÓN | tú |
| Activar para usuarios reales | **NO APROBADO** | requiere todo lo anterior |

## 5. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Lógica de conciliación | 77 OK |
| Guardado en PostgreSQL real local (roles, idempotencia, versión, concurrencia, reversión, auditoría, rollback) | 52 de 52 (tras quitar el nivel «prepara» y agregar altas y bajas de operadores); con el SQL mutado fallan 8 y 12 en dos rondas |
| Navegador del Centro: funcional, visual, paginación, confirmación, caché, errores | 0 fallas |
| Revisión de sintaxis | 108 OK |
| Fusión de prueba #295 + #294 (suite completa) | 89 de 91; 2 fallas de Portal A por fecha, también presentes en `main` |
| Suite completa del árbol de trabajo (solo #295 + esta misión) | **80 de 84.** Las 4 fallas dependen de la fecha y ocurren igual en `main`: `demanda-seo-anual` y `calendario-catalogo` (las corrige #294), `hoy-asesor` y `hoy-estado-actualizacion` (sin corrección todavía) |

Las pruebas contra PostgreSQL usan un servidor local temporal, datos sintéticos y un esquema `auth` simulado. **No se probó contra Supabase.** Las políticas reales de Supabase (`auth.uid()`, claims) pueden comportarse distinto; por eso la migración debe probarse primero en una rama de pruebas.

## 6. Decisiones que necesito de ti

1. **¿Quién opera y con qué nivel?** Sin esa lista no se puede activar ningún permiso. Recomendación: empezar con dos personas de Comercial en nivel `aplica` y una en `admin`.
2. **¿Se habilita inicio de sesión por persona en Supabase?** Sin él, aplicar correcciones reales es imposible por diseño. Recomendación: correo con enlace de un solo uso, solo para operadores dados de alta.
3. **¿Se autoriza probar la migración en una rama de Supabase?** Es la única forma de validar las políticas reales. Recomendación: sí, en una rama desechable.
4. **¿Quién de Regulatorio valida la lista de exclusión?** Mientras no lo haga, el bloqueo es una protección prudente, no una regla aprobada.
5. **¿Autorizas corregir en un PR aparte las dos pruebas de Portal A ligadas a la fecha?** Sin eso, ningún PR pasa el CI desde el 1 de enero. Recomendación: sí, antes de fusionar #294 y #295.
6. **Publicar el trabajo de esta misión:** queda en **un commit local** sobre `claude/conciliacion-sku`, sin push. Para que entre a #295 hace falta tu autorización de subir la rama.
