# Demanda en Turso — Fase 0: diseño

Estado: **propuesta para aprobación**. No se modificó código, tableros ni Supabase.
Alcance: solo el tablero **Demanda** (`herramientas/Demanda.html`). Comercial, Tráfico, Hoy y la autorización de dispositivos siguen en Supabase.

## 1. Inventario de lo que Demanda usa hoy (medido en el proyecto `tablero-ecommerce`)

### 1.1 Tablas propias de Demanda

| Tabla | Filas | Clave primaria | Notas |
|---|---:|---|---|
| `demanda_ga4_productos` | 718,637 | fecha, canal, sku | vistas, carritos, checkouts, compras, ingreso. **La más grande.** |
| `demanda_negados` | 39,364 | fecha, sucursal, sku | veces, piezas, monto (opcional), sustancia (opcional) |
| `demanda_busquedas` | 0 | fecha, canal, termino | veces, sin_resultado |
| `demanda_estado` | 1 | id (`principal`) | `acciones` y `config` en JSONB, `version` para control optimista |
| `demanda_cache` | 9 | clave | resultados precalculados en JSONB |

### 1.2 Tablas de otros tableros que Demanda lee

| Tabla | Filas | Para qué la usa Demanda |
|---|---:|---|
| `comercial_lineas` | 241,132 | recurrencia y clientes en riesgo (pedido, cliente, sku) |
| `comercial_registros` | 164,650 | ventas por producto para prioridad y precio promedio |
| `comercial_dia`, `trafico_registros` | 2,770 / 113,277 | integridad y fuentes de tráfico |
| `tablero_estado`, `trafico_estado`, `comercial_estado` | 1 c/u | solo el chip de «Acciones» (leen `acciones`) |

### 1.3 Funciones SQL (todas `SECURITY DEFINER`, plpgsql/SQL de Postgres)

| Función | Tamaño (caracteres) | Lee |
|---|---:|---|
| `demanda_recurrencia` | 6,776 | `comercial_lineas` (nivel categoría y SKU) |
| `demanda_prioridad_calculo` | 3,553 | negados + comercial |
| `demanda_prioridad` | 1,026 | envoltorio con validación de dispositivo y caché |
| `demanda_clientes_riesgo` | 1,975 | `comercial_lineas` |
| `demanda_productos` | 1,629 | negados + comercial |
| `demanda_ga4_ventana` | 1,514 | `demanda_ga4_productos` |
| `demanda_fuentes` | 1,253 | `trafico_registros` |
| `demanda_producto_semanas` | 635 | negados + comercial |
| `demanda_ga4_semanas` | 648 | `demanda_ga4_productos` |
| `demanda_ga4_cobertura` | 493 | `demanda_ga4_productos` |

Parámetros típicos: fechas de corte y comparación (`date`), listas de canales y SKUs (`text[]`), umbrales (`numeric`).

### 1.4 Acceso y seguridad hoy

- El navegador usa la clave **anon** de Supabase (pública por diseño) + sesión anónima.
- La autorización real la hace la base: RLS activado en todas las tablas y las funciones validan `tablero_es_dispositivo_autorizado()`. El dispositivo se activa con `tablero_activar(codigo)`.
- Resultado: la clave pública del navegador no sirve sin un dispositivo autorizado.

## 2. Restricciones que impone Turso

1. **Sin RLS ni autenticación de navegador.** Turso se autentica con un token de base de datos. Un token dentro de `Demanda.html` quedaría público y daría lectura/escritura total. **Conclusión: el navegador nunca habla directo con Turso; hace falta un intermediario.**
2. **SQLite, no Postgres.** Sin plpgsql, sin arreglos (`text[]`), sin tipo `date` ni `numeric` exacto, sin `jsonb`.
   - Fechas → `TEXT` ISO (`YYYY-MM-DD`), comparables con `<`/`>=`.
   - Listas → `json_each(?)` con un parámetro JSON.
   - Dinero → `REAL`, o enteros en centavos si se exige exactitud (ver §6).
   - JSONB → `TEXT` con funciones `json_*`.
3. **Funciones de ventana y CTE sí existen** en SQLite moderno, lo que cubre la mayor parte de la lógica actual.
4. **Los cálculos que cruzan con Comercial** (`comercial_lineas`, `comercial_registros`) necesitan esos datos en Turso o que el intermediario los junte (ver §4).
5. Límites de tamaño, filas leídas y precio dependen del plan de Turso. **A verificar antes de la Fase 1** (§6); este documento no asume cifras.

## 3. Arquitectura propuesta

```
Navegador (Demanda.html)
   │  HTTPS + JWT corto de Supabase (sesión anónima ya existente)
   ▼
Intermediario (función serverless: p. ej. Cloudflare Worker, Vercel o Supabase Edge Function)
   │  1. valida el JWT y llama a tablero_es_dispositivo_autorizado() en Supabase
   │  2. ejecuta consultas parametrizadas en Turso (token guardado como secreto del servidor)
   ▼
Turso (libSQL)
```

Principios:

- **El intermediario expone endpoints con nombre** (no SQL libre): el navegador nunca manda SQL. Cada endpoint corresponde a una función de §1.3 o a una operación de importación.
- **Reutiliza la autorización actual**: no se crea otro sistema de claves; el intermediario valida contra `tablero_es_dispositivo_autorizado()` de Supabase con el JWT del usuario.
- **Token de Turso solo en el servidor.** Dos tokens: uno de **solo lectura** (endpoints de cálculo) y uno de **escritura** (importación, estado).
- En `Demanda.html` el cambio queda acotado a una capa `NUBE`/`DEMANDA_API` que reemplaza las llamadas `NUBE.client.rpc(...)` y `NUBE.client.from(...)` de Demanda, sin tocar la lógica de pantalla.

### Endpoints (1:1 con el código actual)

| Endpoint | Sustituye | Notas |
|---|---|---|
| `GET /estado` · `PUT /estado` | `demanda_estado` select/update | control optimista por `version`, igual que hoy |
| `POST /importar/{ga4,negados,busquedas}` | `upsert` por lotes + `delete` del rango no actualizado | transacción por lote |
| `GET /cobertura/{tipo}` · `DELETE /rango` | consultas de cobertura y borrado con control | |
| `POST /productos` | `demanda_productos` | |
| `POST /fuentes` | `demanda_fuentes` | lee tráfico (ver §4) |
| `POST /ga4/ventana` · `/ga4/semanas` · `/ga4/cobertura` | funciones `demanda_ga4_*` | |
| `POST /prioridad` | `demanda_prioridad` | + caché |
| `POST /producto-semanas` | `demanda_producto_semanas` | |
| `POST /recurrencia` · `/clientes-riesgo` | `demanda_recurrencia`, `demanda_clientes_riesgo` | los más pesados |

## 4. Decisión clave: datos de Comercial y Tráfico

Tres opciones; la recomendada es **A**.

| Opción | Qué implica | Pro | Contra |
|---|---|---|---|
| **A. Replicar en Turso solo lo que Demanda necesita** (`comercial_lineas`, `comercial_registros`, y agregados de tráfico para `fuentes`) con una sincronización desde Supabase | Demanda queda autocontenida y los cruces son SQL local | Rápido, sin dependencia en tiempo de consulta | Dos copias; la sincronización puede quedar desfasada |
| B. El intermediario consulta Supabase y Turso y cruza en JavaScript | Sin replicación | Un solo dueño de los datos de Comercial | Mucho tráfico entre servicios; lento con 240 mil líneas |
| C. Mover también Comercial a Turso | Una sola base | Sin duplicados | **Fuera de alcance**: toca Comercial y Hoy |

Para A, la sincronización puede ser un trabajo programado que copie el incremental por `actualizado_en` o por rango de fechas tras cada carga de Comercial, y que **registre filas y fecha máxima** para detectar desfases (el tablero mostraría «Comercial sincronizado hasta …»).

## 5. Esquema SQLite objetivo

```sql
CREATE TABLE demanda_ga4_productos (
  fecha TEXT NOT NULL, canal TEXT NOT NULL DEFAULT 'Web', sku TEXT NOT NULL,
  producto TEXT NOT NULL DEFAULT '', vistas INTEGER NOT NULL DEFAULT 0,
  carritos INTEGER NOT NULL DEFAULT 0, checkouts INTEGER NOT NULL DEFAULT 0,
  compras INTEGER NOT NULL DEFAULT 0, ingreso REAL,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, canal, sku)
) WITHOUT ROWID;
CREATE INDEX ix_ga4_sku_fecha ON demanda_ga4_productos (sku, fecha);

CREATE TABLE demanda_negados (
  fecha TEXT NOT NULL, sucursal TEXT NOT NULL DEFAULT '', sku TEXT NOT NULL,
  producto TEXT NOT NULL DEFAULT '', categoria TEXT NOT NULL DEFAULT 'Sin categoría',
  veces INTEGER NOT NULL DEFAULT 0, piezas REAL NOT NULL DEFAULT 0,
  monto REAL, sustancia TEXT,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, sucursal, sku)
) WITHOUT ROWID;
CREATE INDEX ix_neg_sku_fecha ON demanda_negados (sku, fecha);

CREATE TABLE demanda_busquedas (
  fecha TEXT NOT NULL, canal TEXT NOT NULL DEFAULT 'Web', termino TEXT NOT NULL,
  veces INTEGER NOT NULL DEFAULT 0, sin_resultado INTEGER NOT NULL DEFAULT 0,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (fecha, canal, termino)
) WITHOUT ROWID;

CREATE TABLE demanda_estado (
  id TEXT PRIMARY KEY CHECK (id = 'principal'),
  acciones TEXT NOT NULL DEFAULT '[]', config TEXT NOT NULL DEFAULT '{}',
  version INTEGER NOT NULL DEFAULT 1,
  actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE demanda_cache (
  clave TEXT PRIMARY KEY, calculado TEXT NOT NULL, datos TEXT NOT NULL
);

-- Réplica (opción A) — mismas columnas que en Supabase
-- comercial_lineas(fecha, canal, pedido_id, cliente_id, sku, producto, categoria, unidades, venta)
--   índices: (sku, fecha), (cliente_id, fecha)
-- comercial_registros(fecha, canal, sku, producto, categoria, unidades, venta, pedidos)
-- trafico_fuentes_dia(fecha, canal, fuente, sesiones)  -- agregado, no las 113 mil filas
```

Los CHECK de canal (`Web/App/WhatsApp/Llamadas`, `Web/iOS/Android`) se conservan en las tablas que los tienen hoy.

## 6. Riesgos y qué hay que confirmar antes de la Fase 1

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | Plan/límites de Turso (tamaño, lecturas de filas por mes): `recurrencia` escanea cientos de miles de líneas | Medir filas leídas por consulta en un prototipo; apoyarse en `demanda_cache` e índices; confirmar límites del plan vigente |
| R2 | Diferencias numéricas entre Postgres `numeric` y SQLite `REAL` | Comparar con tolerancia (±0.01) en la verificación de la Fase 2; centavos enteros si hace falta |
| R3 | Desfase de la réplica de Comercial | Registrar fecha máxima sincronizada y mostrarla en la pantalla |
| R4 | Latencia: navegador → intermediario → Turso (+ validación en Supabase) | Región del intermediario cercana a ambas bases; cachear la validación de dispositivo unos minutos |
| R5 | Escritura concurrente en `demanda_estado` | Mantener el `UPDATE ... WHERE version = ?` actual |
| R6 | Reescritura de lógica compleja (`recurrencia`, `prioridad_calculo`) | Portar función por función y compararla contra Supabase con los mismos parámetros antes de cambiar nada |
| R7 | Pérdida de datos en la migración | Exportar desde Supabase por rango de fechas, contar filas y sumas de control por mes en origen y destino |

## 7. Plan por fases

**Fase 1 — Estado e importaciones** (bajo riesgo)
- Crear base Turso y esquema de §5 (sin réplica de Comercial).
- Intermediario con `/estado`, `/importar/*`, `/cobertura/*`, `/rango`.
- Migrar `demanda_estado`, `negados`, `busquedas` y `ga4` con verificación de conteos y sumas por mes.
- Interruptor en `Demanda.html` (`DEMANDA_BACKEND = 'supabase' | 'turso'`) para volver atrás sin desplegar nada nuevo.

**Fase 2 — Cálculos**
- Réplica de Comercial (opción A) y sincronización incremental.
- Portar las 10 funciones, en este orden: `ga4_cobertura`, `ga4_ventana`, `ga4_semanas`, `productos`, `producto_semanas`, `fuentes`, `prioridad`, `clientes_riesgo`, `recurrencia`.
- Script de verificación que llame a Supabase y a Turso con los mismos parámetros y compare resultados (patrón de `docs/P1.2/verificar_p1_2.js`).

**Fase 3 — Corte y retiro**
- Ejecutar ambos en paralelo unos días, cambiar el interruptor a Turso, y retirar las tablas `demanda_*` y funciones de Supabase solo tras aprobación explícita.

## 8. Criterios de aceptación

- Todas las pantallas de Demanda (Productos, Negados, Búsquedas, Gente/recurrencia, Prioridad, Acciones, Cargar datos) funcionan igual con `DEMANDA_BACKEND = 'turso'`.
- Resultados de cada función idénticos a Supabase (tolerancia numérica documentada).
- Sin token de Turso en ningún archivo del repo ni del navegador.
- Un dispositivo no autorizado no obtiene datos del intermediario.
- Vuelta atrás a Supabase con un solo cambio de configuración durante las Fases 1 y 2.

## 9. Decisiones

| # | Decisión | Estado |
|---|---|---|
| 1 | Dónde corre el intermediario | **Resuelta: Cloudflare Workers** (`demanda-api.appalex47.workers.dev`) |
| 2 | Motivo de Turso | **Resuelto: costo y límites de Supabase** (ver §10) |
| 3 | Datos de Comercial (§4) | **Resuelta: opción A** (réplica en Turso; tablas ya creadas, aún vacías) |
| 4 | Cuenta y base de Turso | **Resuelta**: base `demanda` (AWS US West, Oregón) en la organización `appalex47-lab`. Tokens solo en secretos del Worker |

## 9.1 Estado de la Fase 1 (2026-12-04)

- Esquema de §5 aplicado en la base `demanda` (`worker/schema.sql`), incluida la réplica de Comercial.
- Worker `demanda-api` desplegado (`worker/`). Probado contra la base real: estado con control de versión, importación por lotes con rechazo de filas inválidas, cobertura, conteos, existentes, respaldo paginado, limpieza y borrado. Responde 401 sin sesión y 403 a una sesión anónima real de Supabase sin dispositivo autorizado.
- `Demanda.html` incluye `demanda-turso.js`: modo **«doble»**. Supabase sigue siendo la fuente de verdad y los cálculos siguen leyendo de ahí; lo que se guarda, importa o borra se **copia además** a Turso. Está **apagado por defecto**; se activa por navegador con `?backend=doble` y se apaga con `?backend=supabase`.
- Por qué «doble» y no un interruptor total: hasta la Fase 2 las funciones de cálculo viven en Supabase; si las importaciones fueran solo a Turso, los tableros leerían datos viejos.
- Migración del histórico: `herramientas/Migrar_Demanda_a_Turso.html` (se abre en un dispositivo autorizado, en el mismo sitio que `Demanda.html`). Copia GA4 (744 mil filas, 91 días), negados (39 mil, 335 días), búsquedas y el estado, y compara por mes el conteo exacto de Supabase, las filas leídas, las filas en Turso y las sumas. Probada de punta a punta con datos sintéticos contra la base real (y limpiada después). **Ejecutada con los datos reales (2026-12-04) y verificada:** GA4 744,367 filas, negados 39,364 filas (filas y sumas por mes idénticas a Supabase), búsquedas vacía en origen, estado igual. **Fase 1 cerrada.**
- Medido: un lote de 500 filas cuesta ~2 ms de CPU en el Worker, bajo el límite de 10 ms del plan gratuito.

- CORS del Worker fijado a `https://appalex47-lab.github.io` (`desplegar.sh` lo usa por defecto).
- Hallazgo de calidad en los datos de origen (no corregido): 3 filas de GA4 con carritos imposibles (2026-09-06 SKU 35664193294 = 2,147,483,647; 2026-10-19 SKU 5000456055116 = 1,000,196; 2026-09-18 SKU 7501168810799 = 140,395). Están igual en Supabase y en Turso.

## 9.2 Estado de la Fase 2 (2026-12-04)

Portadas al Worker (`POST /calc/{nombre}`, con caché en `demanda_cache` que se invalida al escribir datos):

| Función de Supabase | Endpoint | Verificación |
|---|---|---|
| `demanda_ga4_cobertura` | `ga4-cobertura` | idéntica (744,367 filas, 9,200 SKU, 91 días) |
| `demanda_ga4_ventana` | `ga4-ventana` | idéntica sobre toda la población (6,745 SKU, 6 sumas iguales). Con el límite de 3,000 filas puede variar el desempate de SKU con las mismas vistas |
| `demanda_ga4_semanas` | `ga4-semanas` | probada; semanas calculadas igual que la fórmula original |

Costo de lectura medido: una `ga4-ventana` de 28 días lee unas 460 mil filas la primera vez (≈1.9 s) y después sale de la caché hasta que se importen datos nuevos de GA4.

Verificadas contra Supabase con datos reales (corte 2026-11-28, anterior a la última recarga de Comercial):

| Función | Resultado |
|---|---|
| `productos` | idéntica en 4 canales y solo Web (1,500 filas, sumas y SKU líderes iguales) |
| `producto-semanas` | idéntica (16 filas, Σ unidades y venta) |
| `fuentes` | idéntica en dos ventanas, una con periodo previo explícito |
| `clientes_riesgo` (`clientes-riesgo`) | idéntica en tres casos (por SKU, por categoría con 1,822 clientes, y con umbrales distintos): clientes, ciclo, días sin comprar, venta y compras a 12 meses, conteos Perdido/En riesgo |
| `recurrencia` | idéntica en dos casos (SKU dentro de Endocrinología con umbrales no estándar, y categoría/SKU de Cardiología): filas, clientes, ciclo, intervalos, base/al día/atrasado/riesgo/perdido, mes en riesgo, serie semanal, canales y nuevos vs recurrentes. Con todas las categorías tarda ~10 s la primera vez (se calcula por lotes) y luego sale de caché |
| `prioridad` | idéntica en dos corridas, una con umbrales distintos a los de fábrica: filas, sumas, cada criterio, conteos alta/media/baja |

Réplicas de Comercial y tráfico copiadas y verificadas por mes: ventas por producto (164,650 filas), líneas de pedido (241,133) y tráfico por fuente (56,852 grupos). **La réplica envejece cada vez que se cargan ventas en Supabase**: la página de migración trae «Sincronizar Comercial y tráfico» (por rango de fechas; borra en Turso lo que ya no existe en origen). Falta decidir si se automatiza.

**Etapa 1 (modo `turso` por defecto):** desde aquí es el modo normal; `?backend=supabase` lo apaga en ese navegador. `Trafico_y_Conversion.html` también copia sola el tráfico (`TURSO.espejoTrafico`) tras cada carga o borrado. Se corrigieron en Supabase y Turso las 3 filas de GA4 con carritos imposibles (quedaron en max(checkouts, compras)) y se borró la base duplicada `aogd-demanda`. Detalle del mecanismo:

**Lectura desde el Worker:** `Demanda.html?backend=turso` hace que las 9 consultas de cálculo vayan al Worker (`TURSO.calc`); si el Worker falla, cae a Supabase. `?backend=doble` solo copia y `?backend=supabase` (por defecto) deja todo como estaba. `Comercial.html` copia a Turso por sí sola (registros y líneas) tras cada carga o borrado cuando el modo es `doble` o `turso` (`TURSO.espejoComercial`); el tráfico lo copia `Trafico_y_Conversion.html` igual.

**Pendiente de la Fase 2:** probar el modo `turso` en el navegador; medir el CPU de `clientes-riesgo` en el Worker real (el plan gratuito permite 10 ms por invocación; si da error 1102 hace falta Workers de pago, $5/mes); cambiar `Demanda.html` para leer los cálculos del Worker.

## 10. Costo y límites: Supabase hoy frente a Turso y Workers

### 10.1 Tamaño actual en Supabase (medido)

Base total: **377 MB**. Por tabla: `demanda_ga4_productos` 195 MB, `comercial_lineas` 76 MB, `comercial_registros` 49 MB, `trafico_registros` 25 MB, `demanda_negados` 19 MB, el resto menos de 1 MB.

- Lo que se movería con Demanda: ~215 MB propios + ~125 MB de la réplica de Comercial (opción A) ≈ **340 MB en Postgres**. En SQLite suele ocupar menos (sin la sobrecarga por fila de Postgres y con `WITHOUT ROWID`), pero es una estimación: se mide en la Fase 1.
- Dato clave: el plan gratuito de Supabase permite 500 MB por proyecto, y este proyecto ya usa 377 MB (75 %). No sé en qué plan está tu cuenta; confírmalo en Supabase → Billing.

### 10.2 Límites publicados (consultados el 2026-12-04; verificar antes de decidir)

| Servicio | Plan | Límites relevantes |
|---|---|---|
| Supabase | Free | 500 MB de base por proyecto; 5 GB de egress sin caché y 5 GB con caché al mes; los proyectos se pausan tras una semana sin actividad |
| Turso | Free | 5 GB de almacenamiento, 500 millones de filas leídas y 10 millones de filas escritas al mes. **Si se supera cualquier métrica, las bases se bloquean** |
| Turso | Developer ($5.99/mes) | 9 GB, 2,500 millones de filas leídas, 25 millones escritas; excedente: $1 por mil millones leídas, $1 por millón escritas, $0.75/GB |
| Cloudflare Workers | Free | 100,000 solicitudes/día, **10 ms de CPU por invocación**, 50 subsolicitudes externas por invocación |

Fuentes: [Turso pricing](https://turso.tech/pricing), [Supabase pricing](https://supabase.com/pricing), [límites de Workers](https://developers.cloudflare.com/workers/platform/limits/).

### 10.3 Lo que esto implica para el diseño

1. **Almacenamiento:** ~340 MB caben con holgura en los 5 GB de Turso Free.
2. **Filas leídas es la métrica que decide.** Turso cuenta cada fila que toca la consulta, no solo las que devuelve. Orden de magnitud: un recorrido completo de `comercial_lineas` lee 241 mil filas, así que 500 millones alcanzan para unos 2,000 recorridos completos al mes. Esto exige:
   - índices en toda consulta filtrada (las claves primarias ya empiezan por `fecha`; las de `sku` y `cliente_id` se añaden en §5);
   - usar `demanda_cache` para `recurrencia` y `prioridad`, que son las consultas caras;
   - medir filas leídas por pantalla en la Fase 1 y proyectarlas a un mes de uso real.
3. **Filas escritas:** una importación diaria de GA4 es pequeña frente a 10 millones/mes; una recarga histórica completa (718 mil filas más los índices) también cabe, pero conviene hacerla una sola vez.
4. **Bloqueo en el plan gratuito de Turso:** exceder una métrica bloquea las bases. Para un tablero que se usa a diario, recomiendo **Developer ($5.99/mes)** desde el inicio, o al menos una alerta de uso.
5. **Workers Free (10 ms de CPU):** reenviar consultas cabe. Procesar un lote grande de importación (parsear JSON de miles de filas) puede pasar de 10 ms. Se mitiga con lotes de ~500 filas; si no alcanza, Workers de pago ($5/mes) sube el límite de CPU.
6. **Costo total estimado a verificar:** Turso Developer + Workers Free ≈ $6/mes. Compáralo con tu plan actual de Supabase antes de migrar.

### 10.4 Alternativa que conviene descartar con datos

El 52 % de la base es `demanda_ga4_productos` (195 MB). Si el problema es el tope de 500 MB y no las filas leídas, otra vía sería conservar solo N meses de GA4 diario y agregar lo antiguo por semana en Supabase. Eso evitaría migrar. Lo dejo anotado como comparación, no como recomendación: depende de si necesitas el histórico diario por producto.
