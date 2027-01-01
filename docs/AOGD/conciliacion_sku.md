# Centro de conciliación de SKU · diseño, migraciones propuestas y planes

**Estado:** lógica, pantalla en Comercial y pruebas listas en la rama `claude/conciliacion-sku` (sin publicar). **No hay tablas creadas y no se aplicó ninguna equivalencia.** La pantalla está apagada por omisión: solo aparece con `?conciliacion=1` en la dirección de Comercial o con `localStorage.comercial_conciliacion_sku = '1'`. Mientras no exista la migración, las propuestas se guardan solo en el navegador (`comercial_conciliacion_v1`). Las migraciones de abajo son una propuesta para aprobar; no se ejecutaron.

## Qué resuelve
Hay SKU que llegan en notación científica (por ejemplo `7.50108E+12`): la hoja de cálculo borró dígitos y el código no se puede recuperar. Hoy el Calendario los trata como «ambiguos» y no los une al historial. El centro de conciliación permite, **sin tocar las ventas originales**, relacionar cada uno con un SKU del catálogo maestro cuando hay evidencia suficiente, o dejarlo pendiente.

## Reglas que el módulo impone (`herramientas/conciliacion-sku.js`)
1. **Unidad de trabajo = SKU original + nombre normalizado.** El mismo texto truncado puede cubrir varios productos; no se unen por texto.
2. **Sugerir no es aplicar.** La sugerencia (número compatible + nombre idéntico) nunca se aplica sola. Si el cotejo (nombre, marca, presentación, concentración, contenido, laboratorio) tiene una contradicción, no se aprueba; si falta información, queda pendiente.
3. **Regulatorio prevalece.** Un SKU excluido, un ambiguo cuyo código truncado es compatible con uno excluido, o un nombre con patrón de exclusión (p. ej. inyectable) queda «pendiente de Regulatorio» y no se puede proponer ni aprobar, ni por pantalla ni por carga masiva. Un maestro excluido tampoco se puede habilitar. Las listas vienen de `calendario-contexto.js` (`EXCLUIR_SKU`, `EXCLUIR_PATRONES`); no se cambiaron.
4. **Sin identidad verificada no hay decisiones.** Aprobar, rechazar y revertir exigen identidad verificada con permiso. Hoy no existe: el módulo solo permite **proponer** y deja constancia del nombre declarado como «(no verificado)». El verificador real se conecta después sin cambiar el módulo.
5. **Todo o nada por lote.** Si algo falla a mitad, el lote completo se cancela. Las filas inválidas no impiden aplicar las válidas, y sus errores quedan en el lote.
6. **Reversible y auditable.** Cada lote guarda autor, fecha, filas aplicadas y errores; revertirlo conserva el registro y su historial. Cada operación escribe un evento consecutivo.
7. **Capa independiente sobre las ventas.** `aplicarEquivalencias` devuelve líneas nuevas (SKU maestro + SKU original + ID de equivalencia) sin modificar la entrada, sin duplicar unidades ni monto y de forma reproducible. Si la equivalencia se desactiva o se revierte, las ventas vuelven a su estado original.

## Flujo para Comercial (pantalla en `herramientas/conciliacion-sku-ui.js`)
1. Cargar el **catálogo maestro** (plantilla con columnas: SKU maestro, Nombre, Marca, Presentación, Concentración, Contenido, Laboratorio, Estado). Se guarda con versión, origen y fecha. No se completan datos que no vengan.
2. Ver la **bandeja**: total, pendientes, en revisión, corregidos, rechazados, conflictos y pendientes de Regulatorio, con búsqueda y filtros.
3. **Exportar** (CSV que abre Excel; los códigos largos van protegidos como texto) → completar acción y SKU maestro → **importar**.
4. La importación muestra una **vista previa** (válidas, inválidas, bloqueadas, motivos) y no cambia nada hasta confirmar.

## Plantilla de importación y exportación
`ID registro · SKU original · Nombre original · Marca · Presentación · Concentración · Contenido · Laboratorio · SKU maestro sugerido · Nombre maestro sugerido · Acción · Estado · Comentarios · Instrucciones`. El ID es estable y no depende del orden. Acciones: `proponer`, `aprobar`, `rechazar`, `dejar_pendiente`. Se aceptan columnas adicionales (se ignoran con aviso); faltan «ID registro» o «Acción» → se rechaza el archivo.

## Decisiones pendientes de negocio (no inventadas)
- Valores válidos de «Estado» del catálogo: hoy `activo` e `inactivo`. Confirmar si hay más.
- Tolerancia de nombres: hoy el nombre debe coincidir tras quitar acentos, mayúsculas y signos; una diferencia se trata como contradicción. Si Comercial quiere aceptar abreviaturas, se decide una regla explícita.
- Qué atributos (marca, presentación…) se capturan en la exportación: las ventas no los traen, así que Comercial los llena; sin ellos el cotejo queda «insuficiente».
- Regulatorio: confirmar el trato de los 9 códigos truncados compatibles con SKU excluidos y los formatos ambiguos.

## Propuesta de migración de Supabase (NO aplicada · requiere aprobación)
El proyecto hoy no tiene tablas de catálogo ni equivalencias. Todas las políticas existentes usan el dispositivo autorizado (`tablero_es_dispositivo_autorizado()`); no hay roles por persona. Propuesta, con el mismo patrón y solo lectura/escritura para dispositivos autorizados:

```sql
-- 1. Catálogo maestro (cada carga es una versión; no se edita una versión cargada)
create table conciliacion_catalogo_version (
  id bigint generated always as identity primary key,
  version text not null, origen text not null, cargado_en timestamptz not null default now(),
  cargado_por_declarado text, identidad_verificada boolean not null default false,
  filas integer not null, activa boolean not null default false,
  unique (version)
);
create table conciliacion_catalogo (
  version_id bigint not null references conciliacion_catalogo_version(id),
  sku text not null, nombre text not null, marca text, presentacion text, concentracion text, contenido text, laboratorio text,
  estado text not null default 'activo' check (estado in ('activo','inactivo')),
  primary key (version_id, sku)
);
-- 2. Lotes de importación (auditables y reversibles)
create table conciliacion_lote (
  id text primary key, creado_en timestamptz not null default now(), origen text, autor_declarado text, identidad_verificada boolean not null default false,
  filas integer not null, aplicadas integer not null, errores jsonb not null default '[]', estado text not null default 'aplicado' check (estado in ('aplicado','revertido')),
  revertido_en timestamptz, catalogo_version_id bigint references conciliacion_catalogo_version(id)
);
-- 3. Equivalencias: nunca se borran ni se editan; los cambios son filas nuevas o cambios de estado con historial
create table conciliacion_equivalencia (
  id text primary key, registro_id text not null, sku_original text not null, nombre text not null, sku_maestro text,
  estado text not null check (estado in ('propuesta','activa','rechazada','reemplazada','revertida')),
  version integer not null, lote_id text not null references conciliacion_lote(id), motivo text,
  autor_declarado text, identidad_verificada boolean not null default false, creado_en timestamptz not null default now(), historial jsonb not null default '[]'
);
create unique index on conciliacion_equivalencia (registro_id) where estado = 'activa';   -- una sola activa por registro
-- 4. Auditoría append-only
create table conciliacion_auditoria (n bigint generated always as identity primary key, en timestamptz not null default now(), evento text not null, lote_id text, registro_id text, datos jsonb);
-- RLS: las cuatro con RLS activo y políticas «autorizados …» (tablero_es_dispositivo_autorizado()) como las demás; auditoría: solo insert y select.
-- Aprobar/rechazar: la política de update de conciliacion_equivalencia exigirá una función de identidad verificada que NO existe todavía; hasta entonces solo se insertan propuestas.
```
No toca `comercial_registros` ni `comercial_lineas`. Reversión de la migración: `drop table` de las cuatro tablas (no tienen datos de otras herramientas).

## Plan de despliegue (no ejecutado)
1. Aprobar el diseño y la migración. 2. Aplicar la migración en una rama de Supabase o en un proyecto de prueba y correr las pruebas. 3. Agregar la pantalla en Comercial detrás de una bandera apagada. 4. Revisión de Regulatorio con la bandeja real (solo lectura). 5. Publicar. 6. Encender la bandera solo para proponer. 7. Habilitar decisiones únicamente cuando exista identidad verificada.
## Plan de reversión
Apagar la bandera (la pantalla desaparece; las ventas no cambian). Revertir lotes desde la bandeja. Si hace falta, `drop` de las cuatro tablas.

## Aplicación al Calendario
El módulo expone `aplicarEquivalencias(lineas, equivalencias, reglas)`. El Calendario de Portal B puede llamarla antes de unir el historial, como capa independiente de `calendario-sku.js` (que no cambia). No se conectó: no hay equivalencias reales.

## Pruebas
`.claude/skills/verificacion-tableros/calculo-conciliacion-sku.js` (55): escenarios 1–22 del encargo, volumen (20 000 registros), transacciones, protección regulatoria, permisos, auditoría, reversión y consolidación sin duplicar. Se comprobó con mutaciones que las pruebas detectan: identidad sin verificar, bloqueo regulatorio, rollback, maestro excluido, repetición, filas inválidas, auto-aplicación, contradicciones, duplicar ventas y borrar en la reversión.

## Correcciones de la revisión visual (ronda 2)
- **Móvil (menos de 768 px):** la bandeja y la vista previa se muestran como tarjetas; desde 768 px se conservan las tablas.
- **Columnas coherentes:** el archivo exportado trae «SKU maestro sugerido» y «Nombre maestro sugerido» (informativos, los calcula el sistema) y «SKU maestro» (lo llena Comercial). El importador reconoce exactamente las mismas columnas, así que un archivo recién exportado ya no avisa de «columnas extra». Si «SKU maestro» está vacío se usa el sugerido y se avisa. La plantilla del catálogo es otro archivo, con su propio «Estado» (activo o inactivo).
- **Cuatro resultados por fila:** «Válida y aplicable», «Válida, pero requiere identidad verificada», «Inválida» y «Bloqueada por Regulatorio» (además de «Válida, sin cambios» si ya estaba registrada). Los motivos regulatorios y los de datos (por ejemplo, el nombre contradice al maestro) se muestran por separado.
- **Conteos antes de confirmar:** `simularImportacion` ejecuta la importación sobre una copia del almacén y anticipa cuántas filas se aplicarán, cuántas requieren identidad, cuántas no cambian, cuántas son inválidas y cuántas están bloqueadas. Son los mismos números que se obtienen al confirmar.
- **Sin lotes vacíos:** si no hay ningún cambio efectivo (todo repetido, solo decisiones sin identidad verificada, solo «dejar_pendiente», solo errores) no se registra lote ni auditoría; el botón queda desactivado.
- **Sin datos comerciales:** el Centro ya no queda debajo del aviso «Todavía no hay datos comerciales» y explica que no necesita el CSV de Comercial.
- **Archivos:** botones «Elegir archivo» y nombre del archivo en español.
- Sin cambios: aprobar, rechazar y revertir siguen sin habilitarse sin identidad verificada; no se tocan ventas ni servicios externos.

