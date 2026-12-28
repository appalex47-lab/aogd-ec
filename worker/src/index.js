// Intermediario de Demanda: navegador -> Worker -> Turso (docs/turso_demanda_fase0.md, §3).
// - El navegador nunca manda SQL: solo llama a endpoints con nombre.
// - Autoriza con el mismo JWT anónimo de Supabase del navegador, preguntando a
//   tablero_es_dispositivo_autorizado() (un dispositivo no autorizado no obtiene nada).
// - Los tokens de Turso viven solo aquí como secretos: TURSO_READ_TOKEN (lectura) y TURSO_WRITE_TOKEN (escritura).

const MAX_FILAS_LOTE = 1000;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Columnas permitidas por tipo. Tipos: f fecha · t texto · tn texto o nulo · i entero · r real · n real o nulo.
const TIPOS = {
    ga4: { tabla: 'demanda_ga4_productos', pk: ['fecha', 'canal', 'sku'], req: ['sku'], canal: true,
        cols: { fecha: 'f', canal: 't', sku: 't', producto: 't', vistas: 'i', carritos: 'i', checkouts: 'i', compras: 'i', ingreso: 'n' } },
    busquedas: { tabla: 'demanda_busquedas', pk: ['fecha', 'canal', 'termino'], req: ['termino'], canal: true,
        cols: { fecha: 'f', canal: 't', termino: 't', veces: 'i', sin_resultado: 'i' } },
    negados: { tabla: 'demanda_negados', pk: ['fecha', 'sucursal', 'sku'], req: ['sku'], canal: false,
        cols: { fecha: 'f', sucursal: 't', sku: 't', producto: 't', categoria: 't', veces: 'i', piezas: 'r', monto: 'n', sustancia: 'tn' } }
};
// Cliente de los negados (opcional, nombre o Id): el navegador manda el valor ya normalizado y el Worker lo convierte en un código con
// HMAC-SHA256 y una clave secreta (CLIENTE_SAL, solo existe en el Worker). Se guarda ÚNICAMENTE el código (16 caracteres): ni el nombre ni
// el Id se escriben en la base, y sin la clave nadie puede comprobar con un nombre si aparece. Sin la clave, el Worker se niega a guardar.
// Se lee únicamente por /calc/negados-clientes, que devuelve conteos por SKU; los códigos no salen del Worker ni entran a los respaldos.
TIPOS.negados_cli = { tabla: 'demanda_negados_cli', pk: ['fecha', 'sucursal', 'sku', 'cliente'], req: ['sku', 'cliente'], canal: false, privado: true,
    cols: { fecha: 'f', sucursal: 't', sku: 't', cliente: 't' } };
// Productos por campaña (export de GA4 con la campaña de la sesión). Solo vive en Turso; ver docs/AOGD/evolucion_integral.md §4.16.
// «grupo» es el grupo de canales predeterminados de la sesión (opcional: vacío si el archivo no lo trae).
TIPOS.campanas = { tabla: 'demanda_ga4_campanas', pk: ['fecha', 'canal', 'grupo', 'campana', 'sku'], req: ['campana', 'sku'], canal: true,
    cols: { fecha: 'f', canal: 't', grupo: 't', campana: 't', sku: 't', producto: 't', vistas: 'i', carritos: 'i', checkouts: 'i', compras: 'i', ingreso: 'n' } };
// Réplica de Comercial y tráfico (opción A): mismas columnas que en Supabase; ver docs/turso_demanda_fase0.md §4.
TIPOS.lineas = { tabla: 'comercial_lineas', pk: ['id'], req: ['id', 'sku', 'pedido_id'], canal: true,
    cols: { id: 'i', fecha: 'f', canal: 't', pedido_id: 't', cliente_id: 't', sku: 't', producto: 't', categoria: 't', unidades: 'r', venta: 'r' } };
TIPOS.registros = { tabla: 'comercial_registros', pk: ['fecha', 'canal', 'sku'], req: ['sku'], canal: true,
    cols: { fecha: 'f', canal: 't', sku: 't', producto: 't', categoria: 't', unidades: 'r', venta: 'r', pedidos: 'i' } };
// Search Console por semana (lunes), consulta y página. Ver worker/schema.sql.
TIPOS.seo = { tabla: 'demanda_seo', pk: ['fecha', 'consulta', 'pagina'], req: ['consulta'], canal: false,
    cols: { fecha: 'f', consulta: 't', pagina: 't', clics: 'i', impresiones: 'i', pos_imp: 'r' } };
TIPOS.fuentes = { tabla: 'trafico_fuentes_dia', pk: ['fecha', 'canal', 'fuente'], req: ['fuente'], canal: true,
    cols: { fecha: 'f', canal: 't', fuente: 't', sesiones: 'i', pedidos: 'i' } };
const SUMAS = { seo: ['clics', 'impresiones'], campanas: ['vistas', 'carritos', 'checkouts', 'compras', 'ingreso'], ga4: ['vistas', 'carritos', 'checkouts', 'compras', 'ingreso'], busquedas: ['veces', 'sin_resultado'], negados_cli: [], negados: ['veces', 'piezas', 'monto'], lineas: ['unidades', 'venta'], registros: ['unidades', 'venta', 'pedidos'], fuentes: ['sesiones', 'pedidos'] };
const DEFECTO = { canal: 'Web', sucursal: '', producto: '', categoria: 'Sin categoría' };

const _enc = new TextEncoder(); let _claveCli = null, _salCli = null;
async function codigoCliente(env, valor) {
    if (!env.CLIENTE_SAL) throw new Err(503, 'Falta la clave de protección de clientes en el Worker: no se guarda nada.');
    if (_salCli !== env.CLIENTE_SAL) { _claveCli = await crypto.subtle.importKey('raw', _enc.encode(env.CLIENTE_SAL), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); _salCli = env.CLIENTE_SAL; }
    const f = new Uint8Array(await crypto.subtle.sign('HMAC', _claveCli, _enc.encode('aogd-negados-v2|' + String(valor).trim().toLowerCase().slice(0, 300))));
    return [...f].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
class Err extends Error { constructor(estado, msg) { super(msg); this.estado = estado; } }

// ---------- Turso (HTTP, protocolo Hrana v2) ----------
const arg = v => v === null || v === undefined ? { type: 'null' }
    : typeof v === 'number' ? (Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v })
    : { type: 'text', value: String(v) };
const dec = c => c.type === 'null' ? null : c.type === 'integer' ? Number(c.value) : c.value;

const BLOQUEO_TURSO = 'Turso bloqueó las lecturas de la base: el plan llegó a su límite mensual. Se libera al iniciar el siguiente periodo de facturación o al subir de plan.';
async function sql(env, escribe, stmts) {
    const token = escribe ? env.TURSO_WRITE_TOKEN : env.TURSO_READ_TOKEN;
    const r = await fetch(env.TURSO_URL + '/v2/pipeline', {
        method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
        body: JSON.stringify({ requests: [...stmts.map(s => ({ type: 'execute', stmt: { sql: s.sql, args: (s.args || []).map(arg) } })), { type: 'close' }] })
    });
    if (!r.ok) { const txt = await r.text().catch(() => ''); if (/blocked|upgrade your plan/i.test(txt)) throw new Err(503, BLOQUEO_TURSO); throw new Err(502, 'La base no respondió (' + r.status + ')'); }
    const j = await r.json();
    return j.results.slice(0, stmts.length).map(x => {
        if (x.type === 'error' && /blocked|upgrade your plan/i.test(String(x.error && x.error.message))) throw new Err(503, BLOQUEO_TURSO);
        if (x.type === 'error') throw new Err(502, 'Error de base de datos: ' + String(x.error && x.error.message).slice(0, 200));
        const res = x.response.result; if (env._uso) { env._uso.consultas++; env._uso.leidas += Number(res.rows_read) || 0; }   // Turso informa las filas que leyó cada consulta
        return { filas: res.rows.map(row => Object.fromEntries(row.map((c, i) => [res.cols[i].name, dec(c)]))), afectadas: res.affected_row_count };
    });
}
// Uso de lecturas por ruta de cálculo y día (UTC): llamadas, filas leídas en total y la mayor de una sola llamada. Se guarda en demanda_cache con prefijo 'uso:' (no lo borra ninguna invalidación).
async function registrarUso(env, ruta, u) {
    if (!u.consultas) return;
    try { await uno(env, true, { sql: "INSERT INTO demanda_cache (clave, calculado, datos) VALUES (?, strftime('%Y-%m-%dT%H:%M:%fZ','now'), ?) ON CONFLICT(clave) DO UPDATE SET calculado = excluded.calculado, datos = json_set(datos, '$.llamadas', json_extract(datos, '$.llamadas') + 1, '$.filas', json_extract(datos, '$.filas') + ?, '$.max', max(json_extract(datos, '$.max'), ?))",
        args: ['uso:' + ruta + ':' + new Date().toISOString().slice(0, 10), JSON.stringify({ llamadas: 1, filas: u.leidas, max: u.leidas }), u.leidas, u.leidas] }); } catch (e) { /* medir nunca debe romper un cálculo */ }
}
const uno = async (env, escribe, s) => (await sql(env, escribe, [s]))[0];

// ---------- Autorización (Supabase) ----------
const autorizados = new Map();   // JWT -> expira (ms); solo dura lo que viva el aislado
async function autorizar(req, env) {
    const h = req.headers.get('authorization') || '', jwt = h.replace(/^Bearer\s+/i, '');
    if (!jwt) throw new Err(401, 'Falta la sesión.');
    const hasta = autorizados.get(jwt); if (hasta && hasta > Date.now()) return;
    const r = await fetch(env.SUPABASE_URL + '/rest/v1/rpc/tablero_es_dispositivo_autorizado', {
        method: 'POST', headers: { apikey: env.SUPABASE_ANON_KEY, authorization: 'Bearer ' + jwt, 'content-type': 'application/json' }, body: '{}'
    });
    if (!r.ok || (await r.json()) !== true) throw new Err(403, 'Dispositivo no autorizado.');
    if (autorizados.size > 200) autorizados.clear();
    autorizados.set(jwt, Date.now() + 5 * 60 * 1000);
}

// ---------- Validación de filas ----------
function limpia(tipo, f, t0) {
    const e = TIPOS[tipo], o = {};
    for (const [c, k] of Object.entries(e.cols)) {
        let v = f[c];
        if (v === undefined || v === null || v === '') v = (k === 'tn' || k === 'n') ? null : (k === 'i' || k === 'r') ? 0 : (DEFECTO[c] ?? '');
        if (k === 'f') { if (typeof v !== 'string' || !FECHA.test(v) || isNaN(Date.parse(v))) throw new Error('fecha inválida'); }
        else if (k === 't' || k === 'tn') { if (v !== null) v = String(v).replace(/\u0000/g, '').slice(0, 300); }
        else if (v !== null) { v = Number(v); if (!isFinite(v)) { if (k === 'n') v = null; else v = 0; } else if (k === 'i') v = Math.max(-2147483648, Math.min(2147483647, Math.round(v))); }
        o[c] = v;
    }
    for (const c of e.req) if (!o[c]) throw new Error('falta ' + c);
    o.actualizado_en = t0;
    return o;
}

// ---------- Endpoints ----------
const rangoOk = (a, z) => { if (!FECHA.test(a || '') || !FECHA.test(z || '')) throw new Err(400, 'Rango de fechas inválido.'); };
const tipoDe = t => { const e = TIPOS[t]; if (!e) throw new Err(404, 'Tipo desconocido.'); return e; };
const t0Ok = t => { if (typeof t !== 'string' || !/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(t)) throw new Err(400, 'Marca de tiempo inválida.'); return t; };

async function invalidarCobertura(env, tipo) { await uno(env, true, { sql: "DELETE FROM demanda_cache WHERE clave = ? OR clave LIKE ?", args: ['cobertura:' + tipo, 'calc:' + tipo + ':%'] });
    await uno(env, true, { sql: "DELETE FROM demanda_cache WHERE clave LIKE 'calc:multi:%'" }); }   // los cálculos que mezclan fuentes se descartan con cualquier cambio

// ---------- Cálculos (portados de las funciones SQL de Supabase) ----------
const sumaDias = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
const entero = (v, min, max, nombre) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new Err(400, 'Parámetro inválido: ' + nombre); return n; };
const fechaP = (v, nombre, opcional) => { if ((v === null || v === undefined) && opcional) return null; if (typeof v !== 'string' || !FECHA.test(v) || isNaN(Date.parse(v))) throw new Err(400, 'Parámetro inválido: ' + nombre); return v; };
async function conCache(env, tipo, nombre, params, fn) {   // los cálculos caros se guardan hasta que cambien los datos de origen
    const clave = 'calc:' + tipo + ':' + nombre + ':' + JSON.stringify(params), c = await uno(env, false, { sql: 'SELECT datos FROM demanda_cache WHERE clave = ?', args: [clave] });
    if (c.filas[0]) return c.filas[0].datos;   // se devuelve el texto tal cual: sin volver a convertir (ahorra CPU en respuestas grandes)
    const texto = JSON.stringify(await fn()); await uno(env, true, { sql: "INSERT OR REPLACE INTO demanda_cache (clave, calculado, datos) VALUES (?, strftime('%Y-%m-%dT%H:%M:%fZ','now'), ?)", args: [clave, texto] }); return texto;
}
function ventanas(b) {   // mismas reglas por defecto que las funciones de Supabase
    const corte = fechaP(b.corte, 'corte'), dias = entero(b.dias, 1, 400, 'dias');
    const pi = fechaP(b.prev_ini, 'prev_ini', true) || sumaDias(corte, -(2 * dias - 1)), pf = fechaP(b.prev_fin, 'prev_fin', true) || sumaDias(corte, -dias);
    return { corte, dias, ini: sumaDias(corte, -dias), pi, pf };   // actual: fecha > ini y <= corte; previa: entre pi y pf
}
const canalesP = v => { const c = Array.isArray(v) ? v.map(String).slice(0, 12) : []; if (!c.length) throw new Err(400, 'Parámetro inválido: canales'); return c; };
// Grupos de canales que NO son de pago (GA4 en inglés y en español). Una fila con grupo vacío (archivo sin esa columna) se conserva.
const GRUPO_SIN_PAGO = ['direct', 'directo', 'organic', 'organico', 'referral', 'referencia', 'email', 'correo', 'unassigned', 'sin asignar', 'sms', 'notific', 'push'];
const SQL_PAGO = `(grupo = '' OR NOT (${GRUPO_SIN_PAGO.map(g => `lower(grupo) LIKE '%${g}%'`).join(' OR ')}))`;
const CALC = {
    // Ventas agregadas por mes para el Calendario comercial: categoría por mes, canal por mes y los SKU de mayor venta por mes.
    async temporada(env, b) {
        const top = entero(b.top_skus ?? 400, 1, 1000, 'top_skus');
        return conCache(env, 'registros', 'temporada', { top }, async () => {
            const [rango, cat, can, sk] = await sql(env, false, [
                { sql: 'SELECT min(fecha) AS primera, max(fecha) AS ultima FROM comercial_registros' },
                { sql: 'SELECT categoria, substr(fecha, 1, 7) AS mes, SUM(venta) AS venta, SUM(unidades) AS unidades, COUNT(DISTINCT fecha) AS dias FROM comercial_registros GROUP BY categoria, mes' },
                { sql: 'SELECT canal, substr(fecha, 1, 7) AS mes, SUM(venta) AS venta, SUM(unidades) AS unidades FROM comercial_registros GROUP BY canal, mes' },
                { sql: `SELECT sku, substr(max(fecha || producto), 11) AS producto, substr(max(fecha || categoria), 11) AS categoria, substr(fecha, 1, 7) AS mes, SUM(unidades) AS unidades, SUM(venta) AS venta
                        FROM comercial_registros WHERE sku IN (SELECT sku FROM comercial_registros GROUP BY sku ORDER BY SUM(venta) DESC, sku LIMIT ?) GROUP BY sku, mes`, args: [top] }]);
            return { primera: rango.filas[0].primera, ultima: rango.filas[0].ultima, categorias: cat.filas, canales: can.filas, skus: sk.filas };
        });
    },
    // Ventas diarias por canal de unos SKU (para medir ofertas y exclusivas). Sin límite de fecha hacia atrás salvo el que se pida.
    async 'ventas-sku'(env, b) {
        const skus = Array.isArray(b.skus) ? [...new Set(b.skus.slice(0, 500).map(x => String(x).slice(0, 40)))] : [], desde = fechaP(b.desde, 'desde');
        if (!skus.length) return { filas: [] };
        return conCache(env, 'registros', 'ventas-sku', { skus, desde }, async () => ({ filas: (await uno(env, false, {
            sql: 'SELECT fecha, canal, sku, unidades, venta FROM comercial_registros WHERE sku IN (SELECT value FROM json_each(?)) AND fecha >= ? ORDER BY fecha, canal, sku LIMIT 60000', args: [JSON.stringify(skus), desde] })).filas }));
    },
    // Clientes distintos que pidieron cada producto en las últimas N semanas, y cuántos volvieron a pedirlo en otra semana. Solo conteos.
    async 'negados-clientes'(env, b) {
        const corte = fechaP(b.corte, 'corte'), semanas = entero(b.semanas ?? 12, 1, 60, 'semanas');
        return conCache(env, 'negados_cli', 'clientes', { corte, semanas }, async () => {
            const [rango, f] = await sql(env, false, [
                { sql: 'SELECT min(fecha) AS desde, max(fecha) AS hasta, count(*) AS n FROM demanda_negados_cli' },
                { sql: `WITH c AS (SELECT sku, cliente, count(DISTINCT CAST((julianday(?) - julianday(fecha)) / 7 AS INTEGER)) sem, count(*) n FROM demanda_negados_cli WHERE fecha > ? AND fecha <= ? GROUP BY sku, cliente)
                        SELECT sku, count(*) AS clientes, sum(CASE WHEN sem >= 2 THEN 1 ELSE 0 END) AS recurrentes, max(n) AS max_veces, sum(n) AS veces FROM c GROUP BY sku`, args: [corte, sumaDias(corte, -7 * semanas), corte] }]);
            return { desde: rango.filas[0].desde, hasta: rango.filas[0].hasta, n: rango.filas[0].n, filas: f.filas };
        });
    },
    async productos(env, b) {
        const w = ventanas(b), canales = canalesP(b.canales);
        return conCache(env, 'registros', 'productos', { ...w, canales }, async () => {
            const act = c => `COALESCE(SUM(CASE WHEN fecha > ? AND fecha <= ? THEN ${c} END), 0)`, prv = c => `COALESCE(SUM(CASE WHEN fecha BETWEEN ? AND ? THEN ${c} END), 0)`, A = [w.ini, w.corte], P = [w.pi, w.pf];
            return (await uno(env, false, {
                sql: `SELECT sku, substr(max(fecha || producto), 11) AS producto, substr(max(fecha || categoria), 11) AS categoria,
                      ${act('unidades')} AS un_act, ${prv('unidades')} AS un_prev, ${act('venta')} AS v_act, ${prv('venta')} AS v_prev, ${act('pedidos')} AS ped_act, ${prv('pedidos')} AS ped_prev
                      FROM comercial_registros WHERE ((fecha > ? AND fecha <= ?) OR fecha BETWEEN ? AND ?) AND canal IN (SELECT value FROM json_each(?))
                      GROUP BY sku ORDER BY max(COALESCE(SUM(CASE WHEN fecha > ? AND fecha <= ? THEN venta END), 0), 0) DESC, sku LIMIT 1500`,
                args: [...A, ...P, ...A, ...P, ...A, ...P, ...A, ...P, JSON.stringify(canales), ...A] })).filas;
        });
    },
    async 'producto-semanas'(env, b) {
        const corte = fechaP(b.corte, 'corte'), semanas = entero(b.semanas, 1, 60, 'semanas'), skus = Array.isArray(b.skus) ? b.skus.slice(0, 1500).map(String) : [];
        if (!skus.length) return [];
        return conCache(env, 'registros', 'semanas', { corte, semanas, skus }, async () => (await uno(env, false, {
            sql: `SELECT sku, (? - 1 - (CAST(julianday(?) - julianday(fecha) AS INTEGER) / 7)) AS sem, sum(unidades) AS unidades, sum(venta) AS venta FROM comercial_registros
                  WHERE sku IN (SELECT value FROM json_each(?)) AND fecha > ? AND fecha <= ? GROUP BY sku, sem`,
            args: [semanas, corte, JSON.stringify(skus), sumaDias(corte, -7 * semanas), corte] })).filas);
    },
    async recurrencia(env, b) {   // port de demanda_recurrencia: ciclo de recompra, estado semanal de la base de clientes y clientes nuevos vs recurrentes
        const corte = fechaP(b.corte, 'corte'), canales = canalesP(b.canales), nivel = b.nivel === 'sku' ? 'sku' : 'categoria', cat = typeof b.categoria === 'string' && b.categoria ? b.categoria.slice(0, 300) : null;
        const sem = entero(b.semanas ?? 16, 1, 60, 'semanas'), minBase = entero(b.min_base ?? 50, 0, 1e7, 'min_base'), minInt = entero(b.min_int ?? 30, 0, 1e7, 'min_int');
        const num = (v, d, nombre) => { const x = v === undefined || v === null ? d : Number(v); if (!isFinite(x) || x < 0 || x > 1e6) throw new Err(400, 'Parámetro inválido: ' + nombre); return x; };
        const riesgo = num(b.riesgo, 1.5, 'riesgo'), perdido = num(b.perdido, 2.0, 'perdido'), inactivo = num(b.inactivo, 4.0, 'inactivo');
        return conCache(env, 'lineas', 'recurrencia', { corte, canales, nivel, cat, sem, riesgo, perdido, minBase, minInt, inactivo }, async () => {
            const C = `'${corte}'`, K = nivel === 'sku' ? 'sku' : 'categoria', ini = sumaDias(corte, -365 - 7 * sem), d120 = sumaDias(corte, -120), fCat = cat ? ' AND categoria = ?' : '';
            const nl = n => Array(n).fill('NULL').join(', ');   // relleno para que todos los SELECT tengan las mismas 17 columnas
            const sqlLote = `WITH RECURSIVE nums(i) AS (SELECT 0 UNION ALL SELECT i + 1 FROM nums WHERE i < ${sem - 1}),
                ca AS (SELECT value AS c FROM json_each(?)),
                c0 AS (SELECT cliente_id c, ${K} k, fecha f, sum(venta) v, min(canal) ca FROM comercial_lineas
                       WHERE cliente_id <> '' AND venta > 0 AND canal IN (SELECT c FROM ca) AND fecha > '${ini}' AND fecha <= ${C}${fCat} AND ${K} IN (SELECT value FROM json_each(?)) GROUP BY cliente_id, ${K}, fecha),
                t AS (SELECT c, k, f, v, ca, LAG(f) OVER w prv, LEAD(f) OVER w nxt FROM c0 WINDOW w AS (PARTITION BY c, k ORDER BY f)),
                t2 AS (SELECT *, CAST(julianday(${C}) - julianday(f) AS INTEGER) df, CAST(julianday(${C}) - julianday(prv) AS INTEGER) dp, CAST(julianday(${C}) - julianday(nxt) AS INTEGER) dn FROM t),
                dd AS (SELECT k, dp - df d FROM t2 WHERE prv IS NOT NULL AND f > prv AND df < 365),
                rk AS (SELECT k, d, ROW_NUMBER() OVER (PARTITION BY k ORDER BY d) - 1 rn, COUNT(*) OVER (PARTITION BY k) cnt FROM dd),
                ci AS (SELECT lo.k k, lo.d + ((0.5 * (lo.cnt - 1)) - CAST(0.5 * (lo.cnt - 1) AS INTEGER)) * (COALESCE(hi.d, lo.d) - lo.d) ciclo, lo.cnt n
                       FROM rk lo LEFT JOIN rk hi ON hi.k = lo.k AND hi.rn = lo.rn + 1 WHERE lo.rn = CAST(0.5 * (lo.cnt - 1) AS INTEGER) AND lo.cnt >= ${minInt}),
                est AS (SELECT nums.i i, t2.k k, t2.df - 7 * nums.i age, (t2.prv IS NOT NULL AND t2.dp - 7 * nums.i < 365) rec
                        FROM t2 JOIN ci ON ci.k = t2.k JOIN nums ON nums.i >= (CASE WHEN t2.dn IS NULL THEN 0 ELSE t2.dn / 7 + 1 END) AND nums.i <= MIN(${sem - 1}, t2.df / 7)
                        WHERE t2.df - 7 * nums.i < 365),
                sm AS (SELECT est.i i, est.k k, ci.ciclo ciclo,
                       SUM(est.rec AND est.age <= ci.ciclo * ${inactivo}) base, SUM(est.rec AND est.age <= ci.ciclo) aldia,
                       SUM(est.rec AND est.age > ci.ciclo AND est.age <= ci.ciclo * ${riesgo}) atrasado,
                       SUM(est.rec AND est.age > ci.ciclo * ${riesgo} AND est.age <= ci.ciclo * ${perdido}) riesgo,
                       SUM(est.rec AND est.age > ci.ciclo * ${perdido} AND est.age <= ci.ciclo * ${inactivo}) perdido
                       FROM est JOIN ci ON ci.k = est.k GROUP BY est.i, est.k),
                v12 AS (SELECT c, k, SUM(v) v12 FROM t2 WHERE df < 365 GROUP BY c, k),
                ah AS (SELECT t2.k k, t2.c c, t2.f ult, t2.ca ca, t2.df df, ci.ciclo ciclo, COALESCE(v12.v12, 0) v12 FROM t2 JOIN ci ON ci.k = t2.k LEFT JOIN v12 ON v12.c = t2.c AND v12.k = t2.k
                       WHERE t2.nxt IS NULL AND t2.df < 365 AND t2.prv IS NOT NULL AND t2.dp < 365 AND t2.df <= ci.ciclo * ${inactivo}),
                nv0 AS (SELECT k, c, SUM(CASE WHEN df <= 27 THEN v END) va, SUM(CASE WHEN df <= 55 AND df > 27 THEN v END) vb,
                        MAX(df > 27 AND df < 392) pa, MAX(df > 55 AND df < 420) pb FROM t2 GROUP BY k, c),
                nv AS (SELECT k, COALESCE(SUM(CASE WHEN pa THEN va END), 0) rec_act, COALESCE(SUM(CASE WHEN NOT pa THEN va END), 0) nue_act,
                       COALESCE(SUM(CASE WHEN pb THEN vb END), 0) rec_prev, COALESCE(SUM(CASE WHEN NOT pb THEN vb END), 0) nue_prev FROM nv0 GROUP BY k),
                nom AS (SELECT k, substr(max(f || prod), 11) producto, substr(max(f || cat), 11) categoria
                        FROM (SELECT ${K} k, fecha f, producto prod, categoria cat FROM comercial_lineas WHERE cliente_id <> '' AND fecha > '${d120}' AND fecha <= ${C}${fCat}) GROUP BY k),
                fin AS (SELECT ci.k k, nom.producto producto, nom.categoria categoria, round(ci.ciclo, 1) ciclo, ci.n n, sm.base base, sm.aldia aldia, sm.atrasado atrasado, sm.riesgo riesgo, sm.perdido perdido,
                        round(COALESCE((SELECT SUM(a.v12) FROM ah a WHERE a.k = ci.k AND a.df > ci.ciclo * ${riesgo}), 0) / 12.0) mes_riesgo,
                        round(COALESCE((SELECT AVG(a.v12) FROM ah a WHERE a.k = ci.k), 0) / 12.0) gasto_mes,
                        round(COALESCE(nv.rec_act, 0)) rec_act, round(COALESCE(nv.nue_act, 0)) nue_act, round(COALESCE(nv.rec_prev, 0)) rec_prev, round(COALESCE(nv.nue_prev, 0)) nue_prev
                        FROM ci JOIN sm ON sm.k = ci.k AND sm.i = 0 LEFT JOIN nom ON nom.k = ci.k LEFT JOIN nv ON nv.k = ci.k WHERE sm.base >= ${minBase})
                SELECT 'F' tipo, k, producto p1, categoria p2, ciclo p3, n p4, base p5, aldia p6, atrasado p7, riesgo p8, perdido p9, mes_riesgo p10, gasto_mes p11, rec_act p12, nue_act p13, rec_prev p14, nue_prev p15 FROM fin
                UNION ALL SELECT 'S', sm.k, date(${C}, '-' || (7 * sm.i) || ' days'), sm.base, sm.aldia, sm.riesgo, sm.perdido, ${nl(10)} FROM sm JOIN fin ON fin.k = sm.k
                UNION ALL SELECT 'C', g.k, g.ca, g.base, g.aldia, ${nl(12)}
                          FROM (SELECT a.k k, a.ca ca, count(*) base, SUM(a.df <= a.ciclo) aldia FROM ah a JOIN fin ON fin.k = a.k GROUP BY a.k, a.ca) g`;
            // Turso se queda sin memoria con las 240 mil líneas de una vez: se agrupan las claves en lotes de ~60 mil líneas y se unen los resultados.
            const filtro = `cliente_id <> '' AND venta > 0 AND canal IN (SELECT value FROM json_each(?)) AND fecha > '${ini}' AND fecha <= ${C}${fCat}`, aF = [JSON.stringify(canales)].concat(cat ? [cat] : []);
            const [cuentas, mt] = await sql(env, false, [
                { sql: `SELECT ${K} AS k, count(*) AS n FROM comercial_lineas WHERE ${filtro} GROUP BY ${K}`, args: aF },
                { sql: `SELECT (SELECT count(*) FROM comercial_lineas WHERE cliente_id <> '') AS lineas, (SELECT count(DISTINCT cliente_id) FROM comercial_lineas WHERE ${filtro}) AS clientes, (SELECT min(fecha) FROM comercial_lineas) AS desde, (SELECT max(fecha) FROM comercial_lineas) AS hasta`, args: aF }]);
            const lotes = []; let actual = [], n = 0;
            for (const c of cuentas.filas) { if (actual.length && n + c.n > 60000) { lotes.push(actual); actual = []; n = 0; } actual.push(c.k); n += c.n; }
            if (actual.length) lotes.push(actual);
            const filas = [];
            for (const claves of lotes) { const res = await uno(env, false, { sql: sqlLote, args: [JSON.stringify(canales)].concat(cat ? [cat] : [], [JSON.stringify(claves)], cat ? [cat] : []) }); filas.push(...res.filas); }
            const por = new Map(); const M = { p1: mt.filas[0].lineas, p2: mt.filas[0].clientes, p3: mt.filas[0].desde, p4: mt.filas[0].hasta };
            for (const f of filas) {
                if (f.tipo === 'F') por.set(f.k, { k: f.k, producto: f.p1, categoria: f.p2, ciclo: f.p3, n_int: f.p4, base: f.p5, aldia: f.p6, atrasado: f.p7, riesgo: f.p8, perdido: f.p9, mes_riesgo: f.p10, gasto_mes: f.p11, serie: [], canales: [], nuevos: { rec_act: f.p12, nue_act: f.p13, rec_prev: f.p14, nue_prev: f.p15 } });
            }
            for (const f of filas) { const o = por.get(f.k); if (!o) continue; if (f.tipo === 'S') o.serie.push([f.p1, f.p2, f.p3, f.p4, f.p5]); else if (f.tipo === 'C') o.canales.push({ canal: f.p1, base: f.p2, aldia: f.p3 }); }
            por.forEach(o => { o.serie.sort((x, y) => x[0] < y[0] ? -1 : 1); });
            const lista = [...por.values()].sort((x, y) => y.mes_riesgo - x.mes_riesgo || (x.k < y.k ? -1 : 1));
            return { meta: { lineas: M.p1, clientes: M.p2, desde: M.p3, hasta: M.p4 }, corte, filas: lista, param: { riesgo, perdido, inactivo, min_base: minBase, min_int: minInt } };
        });
    },
    async 'clientes-riesgo'(env, b) {   // port de demanda_clientes_riesgo: clientes cuyo ritmo de recompra de un producto o categoría se rompió
        const corte = fechaP(b.corte, 'corte'), canales = canalesP(b.canales), nivel = b.nivel === 'sku' ? 'sku' : b.nivel === 'categoria' ? 'categoria' : null, clave = typeof b.clave === 'string' ? b.clave.slice(0, 300) : '';
        if (!nivel || !clave) throw new Err(400, 'Parámetro inválido: nivel o clave');
        const num = (v, d, nombre) => { const x = v === undefined || v === null ? d : Number(v); if (!isFinite(x) || x < 0 || x > 1e6) throw new Err(400, 'Parámetro inválido: ' + nombre); return x; };
        const riesgo = num(b.riesgo, 1.5, 'riesgo'), minInt = num(b.min_int, 30, 'min_int'), inactivo = num(b.inactivo, 4.0, 'inactivo'), ini = sumaDias(corte, -365), col = nivel === 'sku' ? 'sku' : 'categoria';
        return conCache(env, 'lineas', 'clientes-riesgo', { corte, canales, nivel, clave, riesgo, minInt, inactivo }, async () => {
            const C = `'${corte}'`;
            return (await uno(env, false, {
                sql: `WITH ca AS (SELECT value AS c FROM json_each(?)),
                base AS (SELECT cliente_id c, fecha f, venta, canal, producto, pedido_id, ROW_NUMBER() OVER (PARTITION BY cliente_id, fecha ORDER BY pedido_id) rn
                         FROM comercial_lineas WHERE cliente_id <> '' AND venta > 0 AND canal IN (SELECT c FROM ca) AND fecha > '${ini}' AND fecha <= ${C} AND ${col} = ?),
                compras AS (SELECT c, f, sum(venta) v, min(canal) ca, max(CASE WHEN rn = 1 THEN producto END) prod FROM base GROUP BY c, f),
                t AS (SELECT c, f, v, ca, prod, LAG(f) OVER (PARTITION BY c ORDER BY f) prv FROM compras),
                dd AS (SELECT CAST(julianday(f) - julianday(prv) AS INTEGER) d FROM t WHERE prv IS NOT NULL AND f > prv),
                rk AS (SELECT d, ROW_NUMBER() OVER (ORDER BY d) - 1 rn FROM dd),
                ciclo AS (SELECT (SELECT lo.d + (x.pos - CAST(x.pos AS INTEGER)) * (COALESCE(hi.d, lo.d) - lo.d) FROM (SELECT 0.5 * MAX(rn) pos FROM rk) x JOIN rk lo ON lo.rn = CAST(x.pos AS INTEGER) LEFT JOIN rk hi ON hi.rn = CAST(x.pos AS INTEGER) + 1) ciclo,
                          (SELECT count(*) FROM dd) n),
                por AS (SELECT c, max(f) ult, sum(v) v12, count(*) n12, substr(max(f || ca), 11) ca, substr(max(f || COALESCE(prod, '')), 11) prod FROM compras GROUP BY c),
                jd AS (SELECT por.*, CAST(julianday(${C}) - julianday(por.ult) AS INTEGER) dias, ciclo.ciclo, ciclo.n FROM por CROSS JOIN ciclo)
                SELECT c AS cliente_id, ? AS clave, prod AS producto, ult AS ultima_compra, round(ciclo, 1) AS ciclo_dias, dias AS dias_sin_comprar,
                       CASE WHEN dias > ciclo * 2 THEN 'Perdido' ELSE 'En riesgo' END AS estado, round(v12) AS venta_12m, n12 AS compras_12m, ca AS canal_ultima
                FROM jd WHERE n >= ${minInt} AND n12 >= 2 AND dias > ciclo * ${riesgo} AND dias <= ciclo * ${inactivo} ORDER BY v12 DESC, c LIMIT 20000`,
                args: [JSON.stringify(canales), clave, clave] })).filas;
        });
    },
    async prioridad(env, b) {   // port de demanda_prioridad_calculo: ventas + negados por SKU, cuatro criterios y prioridad alta/media/baja
        const w = ventanas(b), canales = canalesP(b.canales), num = (v, d, nombre) => { const x = v === undefined || v === null ? d : Number(v); if (!isFinite(x) || x < 0 || x > 1e9) throw new Err(400, 'Parámetro inválido: ' + nombre); return x; };
        const pctNo = num(b.pct_no, 0.30, 'pct_no'), tend = num(b.tend, 1.5, 'tend'), tendMin = num(b.tend_min, 30, 'tend_min'), cons = num(b.cons, 0.75, 'cons'), vol = num(b.vol, 0.75, 'vol'), min = num(b.min, 10, 'min');
        if (vol > 1) throw new Err(400, 'Parámetro inválido: vol');
        const vIni = sumaDias(w.corte, -w.dias + 1), vSem = Math.max(1, Math.ceil(w.dias / 7)), minSem = Math.ceil(Number((cons * vSem).toFixed(9)));
        return conCache(env, 'multi', 'prioridad', { ...w, canales, pctNo, tend, tendMin, cons, vol, min }, async () => {
            const C = `'${w.corte}'`, I = `'${vIni}'`, PI = `'${w.pi}'`, PF = `'${w.pf}'`;
            return (await uno(env, false, {
                sql: `WITH ca AS (SELECT value AS c FROM json_each(?)),
                v AS (SELECT sku, sum(unidades) u, sum(venta) m, substr(max(fecha || producto), 11) prod, substr(max(fecha || categoria), 11) cat FROM comercial_registros WHERE fecha BETWEEN ${I} AND ${C} AND canal IN (SELECT c FROM ca) GROUP BY sku),
                n AS (SELECT sku, sum(piezas) pz, sum(monto) mo, sum(CASE WHEN monto IS NULL THEN piezas ELSE 0 END) pz_sin, substr(max(fecha || producto), 11) prod, substr(max(fecha || categoria), 11) cat FROM demanda_negados WHERE fecha BETWEEN ${I} AND ${C} GROUP BY sku),
                vp AS (SELECT sku, sum(unidades) u FROM comercial_registros WHERE fecha BETWEEN ${PI} AND ${PF} AND canal IN (SELECT c FROM ca) GROUP BY sku),
                np AS (SELECT sku, sum(piezas) pz FROM demanda_negados WHERE fecha BETWEEN ${PI} AND ${PF} GROUP BY sku),
                sw AS (SELECT sku, count(DISTINCT wk) w FROM (SELECT sku, date(fecha, 'weekday 0', '-6 days') wk FROM comercial_registros WHERE fecha BETWEEN ${I} AND ${C} AND canal IN (SELECT c FROM ca)
                       UNION ALL SELECT sku, date(fecha, 'weekday 0', '-6 days') FROM demanda_negados WHERE fecha BETWEEN ${I} AND ${C}) GROUP BY sku),
                ks AS (SELECT sku FROM v UNION SELECT sku FROM n),
                b AS (SELECT ks.sku sku, COALESCE(v.prod, n.prod) prod, COALESCE(v.cat, n.cat) cat, COALESCE(v.u, 0) uv, COALESCE(n.pz, 0) un, COALESCE(v.u, 0) + COALESCE(n.pz, 0) du,
                      COALESCE(v.m, 0) + COALESCE(n.mo, 0) + COALESCE(n.pz_sin, 0) * CASE WHEN COALESCE(v.u, 0) > 0 THEN v.m / v.u ELSE 0 END dm,
                      COALESCE(vp.u, 0) + COALESCE(np.pz, 0) prev, COALESCE(sw.w, 0) w
                      FROM ks LEFT JOIN v ON v.sku = ks.sku LEFT JOIN n ON n.sku = ks.sku LEFT JOIN vp ON vp.sku = ks.sku LEFT JOIN np ON np.sku = ks.sku LEFT JOIN sw ON sw.sku = ks.sku),
                ranked AS (SELECT dm, ROW_NUMBER() OVER (ORDER BY dm) - 1 rn FROM b WHERE du >= ${min}),
                q AS (SELECT lo.dm + (x.pos - CAST(x.pos AS INTEGER)) * (COALESCE(hi.dm, lo.dm) - lo.dm) p FROM (SELECT ${vol} * MAX(rn) pos FROM ranked) x JOIN ranked lo ON lo.rn = CAST(x.pos AS INTEGER) LEFT JOIN ranked hi ON hi.rn = CAST(x.pos AS INTEGER) + 1),
                c AS (SELECT b.*, (b.dm >= q.p) a1, (b.w >= ${minSem}) a2, (b.prev > 0 AND b.du / b.prev >= ${tend} AND b.du >= ${tendMin}) a3, (b.du > 0 AND b.un / b.du > ${pctNo}) a4 FROM b CROSS JOIN q WHERE b.du >= ${min})
                SELECT sku, prod AS producto, cat AS categoria, uv AS un_vendidas, un AS un_negadas, du AS dem_u, dm AS dem_m, CASE WHEN du > 0 THEN un / du ELSE 0 END AS pct_no, w AS semanas, ${vSem} AS semanas_rango, prev AS dem_prev,
                       CASE WHEN prev > 0 THEN du / prev - 1 END AS tend, a1 AS pt_vol, a2 AS pt_cons, a3 AS pt_tend, a4 AS pt_no, a1 + a2 + a3 + a4 AS puntos,
                       CASE WHEN a1 + a2 + a3 + a4 >= 3 THEN 'alta' WHEN a1 + a2 + a3 + a4 = 2 THEN 'media' ELSE 'baja' END AS prioridad
                FROM c ORDER BY a1 + a2 + a3 + a4 DESC, dm DESC, sku LIMIT 3000`,
                args: [JSON.stringify(canales)] })).filas;
        });
    },
    // Search Console: una fila por consulta con su página principal, en la ventana actual, la previa y la del año anterior (364 días atrás: mismo día de la semana).
    // Los totales salen de TODAS las filas (no del top). La posición es el promedio ponderado por impresiones.
    async 'seo-oportunidades'(env, b) {
        const w = ventanas(b), top = entero(b.top ?? 3000, 1, 5000, 'top'), ya = b.ya_ini ? { ini: fechaP(b.ya_ini, 'ya_ini'), fin: fechaP(b.ya_fin, 'ya_fin') } : { ini: sumaDias(w.ini, -364), fin: sumaDias(w.corte, -364) };   // ya_ini/ya_fin: mismo mes del año anterior en los exports mensuales
        return conCache(env, 'seo', 'oportunidades', { ...w, top, ya }, async () => {
            // Las fechas ya pasaron por fechaP/sumaDias: son ISO válidas, así que se escriben directo en el SQL.
            const en = (c, a, z) => `COALESCE(SUM(CASE WHEN fecha > '${a}' AND fecha <= '${z}' THEN ${c} ELSE 0 END), 0)`, pr = c => `COALESCE(SUM(CASE WHEN fecha BETWEEN '${w.pi}' AND '${w.pf}' THEN ${c} ELSE 0 END), 0)`;
            const act = c => en(c, w.ini, w.corte), yaS = c => en(c, ya.ini, ya.fin);
            const donde = `(fecha > '${w.ini}' AND fecha <= '${w.corte}') OR (fecha BETWEEN '${w.pi}' AND '${w.pf}') OR (fecha > '${ya.ini}' AND fecha <= '${ya.fin}')`;
            const [tot, filas, cob] = await sql(env, false, [
                { sql: `SELECT ${act('clics')} AS clics_act, ${act('impresiones')} AS impr_act, ${act('pos_imp')} AS posimp_act, ${pr('clics')} AS clics_prev, ${pr('impresiones')} AS impr_prev, ${pr('pos_imp')} AS posimp_prev,
                        ${yaS('clics')} AS clics_ya, ${yaS('impresiones')} AS impr_ya, ${yaS('pos_imp')} AS posimp_ya, COUNT(DISTINCT CASE WHEN fecha > '${w.ini}' AND fecha <= '${w.corte}' THEN fecha END) AS semanas_act FROM demanda_seo WHERE ${donde}` },
                { sql: `WITH g AS (SELECT consulta, pagina, ${act('clics')} ca, ${act('impresiones')} ia, ${act('pos_imp')} pa, ${pr('clics')} cp, ${pr('impresiones')} ip, ${pr('pos_imp')} pp, ${yaS('clics')} cy, ${yaS('impresiones')} iy
                        FROM demanda_seo WHERE ${donde} GROUP BY consulta, pagina)
                        SELECT consulta, substr(max(printf('%012d', ia + ip) || pagina), 13) AS pagina, COUNT(*) AS paginas, SUM(ca) AS clics_act, SUM(ia) AS impr_act, SUM(pa) AS posimp_act, SUM(cp) AS clics_prev, SUM(ip) AS impr_prev, SUM(pp) AS posimp_prev, SUM(cy) AS clics_ya, SUM(iy) AS impr_ya
                        FROM g GROUP BY consulta ORDER BY SUM(ia) DESC, consulta LIMIT ${top}` },
                { sql: 'SELECT min(fecha) AS desde, max(fecha) AS hasta FROM demanda_seo' }]);
            return { ventana: { corte: w.corte, ini: w.ini, prev_ini: w.pi, prev_fin: w.pf, ya_ini: ya.ini, ya_fin: ya.fin }, total: tot.filas[0], filas: filas.filas, cobertura: cob.filas[0] };
        });
    },
    // Evolución mensual de Search Console: totales, la parte de marca (palabras que manda el tablero) y los tramos de posición por consulta y mes.
    // Solo lectura; devuelve una fila por mes. La posición es ponderada por impresiones (Σ pos_imp ÷ Σ impresiones), nunca un promedio de promedios.
    async 'seo-serie'(env, b) {
        const meses = entero(b.meses ?? 24, 1, 36, 'meses'), marca = (Array.isArray(b.marca) ? b.marca : []).slice(0, 20).map(x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 40)).filter(x => x.length >= 2);
        const hasta = b.hasta ? fechaP(b.hasta, 'hasta') : null;
        return conCache(env, 'seo', 'serie', { meses, marca, hasta }, async () => {
            const [cob] = await sql(env, false, [{ sql: 'SELECT min(fecha) AS desde, max(fecha) AS hasta FROM demanda_seo' }]);
            const fin = hasta || cob.filas[0].hasta; if (!fin) return { desde: null, hasta: null, meses: [], marca, cobertura: cob.filas[0] };
            const d = new Date(Date.UTC(+fin.slice(0, 4), +fin.slice(5, 7) - meses, 1)), ini = d.toISOString().slice(0, 10);
            const nq = "replace(replace(replace(replace(replace(replace(replace(lower(consulta),'á','a'),'é','e'),'í','i'),'ó','o'),'ú','u'),'ü','u'),'ñ','n')";
            const esMarca = marca.length ? `(${marca.map(() => `instr(${nq}, ?) > 0`).join(' OR ')})` : '0';
            const ban = (col, lo, hi) => `${col === 'q' ? 'count(CASE' : 'sum(CASE'} WHEN i > 0 AND p * 1.0 / i >= ${lo} AND p * 1.0 / i < ${hi} THEN ${col === 'q' ? '1 END)' : col + ' ELSE 0 END)'}`;
            const T = [['1', 0, 4], ['2', 4, 11], ['3', 11, 21], ['4', 21, 1e9]];
            const cols = T.map(([k, lo, hi]) => `${ban('i', lo, hi)} AS i_t${k}, ${ban('c', lo, hi)} AS c_t${k}, ${ban('q', lo, hi)} AS q_t${k}`).join(', ');
            const [ser, dias] = await sql(env, false, [
                { sql: `WITH q AS (SELECT substr(fecha, 1, 7) AS mes, consulta, sum(clics) AS c, sum(impresiones) AS i, sum(pos_imp) AS p, ${esMarca} AS m FROM demanda_seo WHERE fecha >= ? AND fecha <= ? GROUP BY 1, consulta)
                        SELECT mes, sum(c) AS clics, sum(i) AS impr, sum(p) AS posimp, sum(CASE WHEN m = 1 THEN c ELSE 0 END) AS clics_marca, sum(CASE WHEN m = 1 THEN i ELSE 0 END) AS impr_marca,
                        sum(CASE WHEN m = 1 THEN p ELSE 0 END) AS posimp_marca, count(*) AS consultas, ${cols} FROM q GROUP BY mes ORDER BY mes`, args: [...marca, ini, fin] },
                { sql: 'SELECT substr(fecha, 1, 7) AS mes, count(DISTINCT fecha) AS dias, max(fecha) AS ult FROM demanda_seo WHERE fecha >= ? AND fecha <= ? GROUP BY 1', args: [ini, fin] }]);
            const dm = new Map(dias.filas.map(r => [r.mes, r]));
            return { desde: ini, hasta: fin, marca, cobertura: cob.filas[0], meses: ser.filas.map(r => ({ ...r, dias: (dm.get(r.mes) || {}).dias || 0, ult: (dm.get(r.mes) || {}).ult || null })) };
        });
    },
    // Año de Search Console por consulta, con dos ventanas para comparar (recientes y previas), en meses completos. Solo lectura.
    // Devuelve las consultas con más impresiones (top) y los totales de TODAS, para saber cuánto cubre la lista.
    async 'seo-anual'(env, b) {
        const meses = entero(b.meses ?? 12, 3, 24, 'meses'), rec = entero(b.recientes ?? 2, 1, 6, 'recientes'), prev = entero(b.previos ?? 3, 1, 6, 'previos'), top = entero(b.top ?? 6000, 1, 8000, 'top');
        const mesP = (v, n) => { if (v === undefined || v === null || v === '') return null; if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(v))) throw new Err(400, 'Parámetro inválido: ' + n); return String(v); };
        return conCache(env, 'seo', 'anual', { meses, rec, prev, top, fin: b.mes_fin ?? null, v: 2 }, async () => {
            const [cob] = await sql(env, false, [{ sql: 'SELECT min(fecha) AS desde, max(fecha) AS hasta FROM demanda_seo' }]);
            const fin = mesP(b.mes_fin, 'mes_fin') || (cob.filas[0].hasta ? cob.filas[0].hasta.slice(0, 7) : null); if (!fin) return { mes_fin: null, filas: [], total: null, cobertura: cob.filas[0] };
            const mm = (k) => { const d = new Date(Date.UTC(+fin.slice(0, 4), +fin.slice(5, 7) - 1 - k, 1)); return d.toISOString().slice(0, 7); };
            const ini = mm(meses - 1), recIni = mm(rec - 1), prevIni = mm(rec + prev - 1);
            const en = (c, a, z) => `COALESCE(SUM(CASE WHEN substr(fecha, 1, 7) >= '${a}' AND substr(fecha, 1, 7) <= '${z}' THEN ${c} ELSE 0 END), 0)`;
            const prevFin = mm(rec);   // el mes justo antes de las recientes
            // Una sola lectura de la tabla: se agrupa por consulta, página y mes, y de ahí salen las consultas con más impresiones (con sus ventanas
            // reciente y previa), la página principal de cada una y los totales de TODAS. Las filas con t = 'T' son los totales.
            const [res] = await sql(env, false, [{ sql: `WITH w AS (SELECT consulta, pagina, substr(fecha, 1, 7) AS mes, SUM(clics) AS c, SUM(impresiones) AS i, SUM(pos_imp) AS p FROM demanda_seo
                        WHERE substr(fecha, 1, 7) >= '${ini}' AND substr(fecha, 1, 7) <= '${fin}' GROUP BY consulta, pagina, mes),
                    q AS (SELECT consulta, SUM(c) AS c, SUM(i) AS i, SUM(p) AS p,
                        COALESCE(SUM(CASE WHEN mes >= '${recIni}' AND mes <= '${fin}' THEN c END), 0) AS c_r, COALESCE(SUM(CASE WHEN mes >= '${recIni}' AND mes <= '${fin}' THEN i END), 0) AS i_r, COALESCE(SUM(CASE WHEN mes >= '${recIni}' AND mes <= '${fin}' THEN p END), 0) AS p_r,
                        COALESCE(SUM(CASE WHEN mes >= '${prevIni}' AND mes <= '${prevFin}' THEN c END), 0) AS c_p, COALESCE(SUM(CASE WHEN mes >= '${prevIni}' AND mes <= '${prevFin}' THEN i END), 0) AS i_p, COALESCE(SUM(CASE WHEN mes >= '${prevIni}' AND mes <= '${prevFin}' THEN p END), 0) AS p_p,
                        COUNT(DISTINCT mes) AS meses FROM w GROUP BY consulta ORDER BY i DESC, consulta LIMIT ${top}),
                    pg AS (SELECT w.consulta AS consulta, w.pagina AS pagina, SUM(w.i) AS pi FROM w JOIN q ON q.consulta = w.consulta GROUP BY w.consulta, w.pagina),
                    r AS (SELECT consulta, pagina, pi, ROW_NUMBER() OVER (PARTITION BY consulta ORDER BY pi DESC, pagina) AS rn FROM pg)
                    SELECT 'F' AS t, q.consulta AS consulta, q.c AS c, q.i AS i, q.p AS p, q.c_r AS c_r, q.i_r AS i_r, q.p_r AS p_r, q.c_p AS c_p, q.i_p AS i_p, q.p_p AS p_p, q.meses AS meses, r.pagina AS pagina, r.pi AS pag_i FROM q LEFT JOIN r ON r.consulta = q.consulta AND r.rn = 1
                    UNION ALL
                    SELECT 'T', NULL, SUM(c), SUM(i), SUM(p), COUNT(DISTINCT consulta), 0, 0, 0, 0, 0, COUNT(DISTINCT mes), NULL, 0 FROM w` }]);
            const T = res.filas.find(x => x.t === 'T') || {}, filas = res.filas.filter(x => x.t === 'F').map(x => { const o = { consulta: x.consulta, c: x.c, i: x.i, p: x.p, c_r: x.c_r, i_r: x.i_r, p_r: x.p_r, c_p: x.c_p, i_p: x.i_p, p_p: x.p_p, meses: x.meses, pagina: x.pagina || null, pag_pct: x.pagina && x.i > 0 ? x.pag_i / x.i : null }; return o; });
            const tot = { filas: [{ consultas: T.c_r || 0, clics: T.c || 0, impr: T.i || 0, posimp: T.p || 0, meses: T.meses || 0 }] };
            return { mes_fin: fin, ini, rec_ini: recIni, prev_ini: prevIni, prev_fin: prevFin, recientes: rec, previos: prev, filas, total: tot.filas[0], cobertura: cob.filas[0] };
        });
    },
    async fuentes(env, b) {
        const w = ventanas(b);
        return conCache(env, 'fuentes', 'fuentes', w, async () => {
            const act = c => `COALESCE(SUM(CASE WHEN fecha > ? AND fecha <= ? THEN ${c} END), 0)`, prv = c => `COALESCE(SUM(CASE WHEN fecha BETWEEN ? AND ? THEN ${c} END), 0)`, A = [w.ini, w.corte], P = [w.pi, w.pf];
            return (await uno(env, false, {
                sql: `SELECT fuente, CASE WHEN canal = 'Web' THEN 'Web' ELSE 'App' END AS canal, ${act('sesiones')} AS ses_act, ${prv('sesiones')} AS ses_prev, ${act('pedidos')} AS ped_act, ${prv('pedidos')} AS ped_prev
                      FROM trafico_fuentes_dia WHERE (fecha > ? AND fecha <= ?) OR fecha BETWEEN ? AND ? GROUP BY fuente, 2`,
                args: [...A, ...P, ...A, ...P, ...A, ...P] })).filas;
        });
    },
    // Los 5 productos con más vistas de cada campaña en un rango (campañas de pago: las de GA4 que empiezan con «(» y los grupos sin pago se excluyen).
    async 'campanas-productos'(env, b) {
        const desde = fechaP(b.desde, 'desde'), hasta = fechaP(b.hasta, 'hasta'); if (hasta < desde) throw new Err(400, 'Rango de fechas inválido.');
        const base = JSON.parse(await conCache(env, 'campanas', 'productos', { desde, hasta }, async () => {
            const [cob, f] = await sql(env, false, [
                { sql: 'SELECT min(fecha) AS desde, max(fecha) AS hasta FROM demanda_ga4_campanas' },
                { sql: `WITH g AS (SELECT campana, sku, substr(max(CASE WHEN producto <> '' THEN fecha || producto END), 11) AS producto, sum(vistas) AS vistas, sum(carritos) AS carritos, sum(checkouts) AS checkouts, sum(compras) AS compras,
                        count(DISTINCT fecha) AS dias FROM demanda_ga4_campanas WHERE fecha >= ? AND fecha <= ? AND campana NOT LIKE '(%' AND ${SQL_PAGO} GROUP BY campana, sku),
                        c AS (SELECT campana, group_concat(DISTINCT CASE WHEN grupo <> '' THEN grupo END) AS grupos FROM demanda_ga4_campanas WHERE fecha >= ? AND fecha <= ? AND campana NOT LIKE '(%' AND ${SQL_PAGO} GROUP BY campana),
                        r AS (SELECT g.*, ROW_NUMBER() OVER (PARTITION BY campana ORDER BY vistas DESC, sku) AS rn, SUM(vistas) OVER (PARTITION BY campana) AS vistas_campana FROM g)
                        SELECT r.campana, sku, producto, vistas, carritos, checkouts, compras, vistas_campana, c.grupos FROM r LEFT JOIN c ON c.campana = r.campana WHERE rn <= 5 ORDER BY r.campana, rn LIMIT 4000`, args: [desde, hasta, desde, hasta] }]);
            return { cobertura: cob.filas[0], filas: f.filas };
        }));
        // Filas sin ID (sku «nombre:…»): se cruzan con Comercial por nombre exacto normalizado. Va fuera de la caché para que siga a los datos de Comercial.
        const sinId = base.filas.filter(r => String(r.sku).startsWith('nombre:'));
        if (sinId.length) {
            const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
            const { filas: cm } = await uno(env, false, { sql: 'SELECT sku, producto, SUM(unidades) AS unidades, SUM(venta) AS venta FROM comercial_registros WHERE fecha >= ? AND fecha <= ? GROUP BY sku, producto LIMIT 50000', args: [desde, hasta] });
            const por = new Map();
            cm.forEach(r => { const k = norm(r.producto); if (!k) return; if (!por.has(k)) por.set(k, new Map()); const m = por.get(k), x = m.get(r.sku) || { sku: r.sku, unidades: 0, venta: 0 }; x.unidades += r.unidades || 0; x.venta += r.venta || 0; m.set(r.sku, x); });
            sinId.forEach(r => {
                const c = por.get(norm(r.producto || String(r.sku).slice(7)));
                if (!c) r.cruce = 'sin'; else if (c.size > 1) { r.cruce = 'ambiguo'; r.coincidencias = c.size; } else { r.cruce = 'nombre'; r.comercial = [...c.values()][0]; }
            });
        }
        return base;
    },
    async 'ga4-cobertura'(env) {
        return conCache(env, 'ga4', 'cobertura', {}, async () => {
            const { filas } = await uno(env, false, { sql: 'SELECT min(fecha) AS desde, max(fecha) AS hasta, count(*) AS filas, count(DISTINCT sku) AS skus, count(DISTINCT fecha) AS dias FROM demanda_ga4_productos' });
            return filas[0];
        });
    },
    async 'ga4-semanas'(env, b) {
        const corte = fechaP(b.corte, 'corte'), semanas = entero(b.semanas, 1, 60, 'semanas'), skus = Array.isArray(b.skus) ? b.skus.slice(0, 1500).map(String) : [];
        if (!skus.length) return [];
        return conCache(env, 'ga4', 'semanas', { corte, semanas, skus }, async () => (await uno(env, false, {
            sql: `SELECT sku, (? - 1 - (CAST(julianday(?) - julianday(fecha) AS INTEGER) / 7)) AS sem, sum(vistas) AS vistas, sum(carritos) AS carritos FROM demanda_ga4_productos
                  WHERE sku IN (SELECT value FROM json_each(?)) AND fecha > ? AND fecha <= ? GROUP BY sku, sem`,
            args: [semanas, corte, JSON.stringify(skus), sumaDias(corte, -7 * semanas), corte] })).filas);
    },
    async 'ga4-ventana'(env, b) {
        const w = ventanas(b);
        return conCache(env, 'ga4', 'ventana', w, async () => {
            const act = c => `COALESCE(SUM(CASE WHEN fecha > ? AND fecha <= ? THEN ${c} END), 0)`, prv = c => `COALESCE(SUM(CASE WHEN fecha BETWEEN ? AND ? THEN ${c} END), 0)`;
            const A = [w.ini, w.corte], P = [w.pi, w.pf];
            return (await uno(env, false, {
                sql: `SELECT sku, substr(max(CASE WHEN producto <> '' THEN fecha || producto END), 11) AS producto,
                      ${act('vistas')} AS vis_act, ${prv('vistas')} AS vis_prev, ${act('carritos')} AS car_act, ${prv('carritos')} AS car_prev, ${act('compras')} AS comp_act, ${prv('compras')} AS comp_prev
                      FROM demanda_ga4_productos WHERE (fecha > ? AND fecha <= ?) OR fecha BETWEEN ? AND ?
                      GROUP BY sku HAVING sum(vistas) >= 30 ORDER BY sum(vistas) DESC, sku LIMIT 3000`,
                args: [...A, ...P, ...A, ...P, ...A, ...P, ...A, ...P] })).filas;
        });
    }
};


// ---------- Promociones onsite (herramientas/Promociones.html) ----------
// Una fila por promoción; la imagen subida como archivo vive aparte para que la lista sea ligera. El navegador sigue sin mandar SQL.
const PROMO_TIPOS = ['Banner principal', 'Carrusel', 'Ventana emergente', 'Barra de aviso', 'Página de categoría', 'Página de campaña', 'Otro'];
const PROMO_CANALES = ['Web', 'App', 'Web y App'], PROMO_OBJETIVOS = ['Venta', 'Conversión', 'Ticket', 'Tráfico'];
const IMG_DATOS = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/, IMG_URL = /^https:\/\/[^\s"'<>]+$/i, MAX_IMG = 400000;
const txtP = (v, max) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max);
const numP = (v, nombre) => { if (v === null || v === undefined || v === '') return null; const n = Number(v); if (!isFinite(n) || n < 0 || n > 1e12) throw new Err(400, 'Valor inválido: ' + nombre); return n; };
const enLista = (v, L, nombre, vacioOk) => { if (!v && vacioOk) return ''; if (!L.includes(v)) throw new Err(400, 'Valor inválido: ' + nombre); return v; };
function promoLimpia(id, b) {
    if (!/^[A-Za-z0-9]{1,24}$/.test(id || '')) throw new Err(400, 'Identificador inválido.');
    const o = { id, nombre: txtP(b.nombre, 80), tipo: enLista(txtP(b.tipo, 40), PROMO_TIPOS, 'tipo'), espacio: txtP(b.espacio, 60), canal: enLista(txtP(b.canal, 20), PROMO_CANALES, 'canal'),
        desde: txtP(b.desde, 10), hasta: txtP(b.hasta, 10), objetivo: enLista(txtP(b.objetivo, 20), PROMO_OBJETIVOS, 'objetivo', true), oferta: txtP(b.oferta, 120), alcance: txtP(b.alcance, 120), ga4_nombre: txtP(b.ga4Nombre, 120), responsable: txtP(b.responsable, 40), lectura: txtP(b.lectura, 400) };
    if (!o.nombre || !o.espacio) throw new Err(400, 'Faltan el nombre o la ubicación.');
    for (const c of ['desde', 'hasta']) if (!FECHA.test(o[c]) || isNaN(Date.parse(o[c]))) throw new Err(400, 'Fecha inválida: ' + c);
    if (o.hasta < o.desde) throw new Err(400, '"Hasta" no puede ser anterior a "Desde".');
    const g = b.ga4 && typeof b.ga4 === 'object' ? b.ga4 : null;
    if (g) {
        const imp = numP(g.imp, 'impresiones'), clics = numP(g.clics, 'clics'), ped = numP(g.ped, 'pedidos'), ing = numP(g.ing, 'ingresos');
        if (!imp) throw new Err(400, 'Las impresiones deben ser mayores que cero.');
        if (clics !== null && clics > imp) throw new Err(400, 'Los clics no pueden ser más que las impresiones.');
        o.ga4_imp = imp; o.ga4_clics = clics; o.ga4_ped = ped; o.ga4_ing = ing; o.ga4_cap = FECHA.test(g.cap || '') ? g.cap : null;
    } else { o.ga4_imp = o.ga4_clics = o.ga4_ped = o.ga4_ing = o.ga4_cap = null; }
    return o;
}
const PROMO_COLS = ['nombre', 'tipo', 'espacio', 'canal', 'desde', 'hasta', 'objetivo', 'oferta', 'alcance', 'ga4_nombre', 'responsable', 'lectura', 'ga4_imp', 'ga4_clics', 'ga4_ped', 'ga4_ing', 'ga4_cap'];
const AHORA = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
const PROMOS = {
    async lista(env) {
        const { filas } = await uno(env, false, { sql: 'SELECT * FROM promociones ORDER BY desde DESC, nombre LIMIT 2000' });
        return { promos: filas.map(f => ({ id: f.id, nombre: f.nombre, tipo: f.tipo, espacio: f.espacio, canal: f.canal, desde: f.desde, hasta: f.hasta, objetivo: f.objetivo, oferta: f.oferta, alcance: f.alcance, ga4Nombre: f.ga4_nombre || '', responsable: f.responsable, lectura: f.lectura,
            img: f.img_url || '', tieneArchivo: !!f.tiene_archivo, act: f.actualizado_en, ga4: f.ga4_imp ? { imp: f.ga4_imp, clics: f.ga4_clics, ped: f.ga4_ped, ing: f.ga4_ing, cap: f.ga4_cap } : null })) };
    },
    async guardar(env, id, b) {
        const o = promoLimpia(id, b), cols = [...PROMO_COLS], vals = PROMO_COLS.map(c => o[c]), stmts = [];
        let imagen = null;   // undefined = no tocar; '' = quitar; URL https; o archivo en base64
        if (Object.prototype.hasOwnProperty.call(b, 'img')) {
            const v = typeof b.img === 'string' ? b.img : '';
            if (v === '') imagen = { url: null, archivo: null };
            else if (IMG_URL.test(v) && v.length <= 500) imagen = { url: v, archivo: null };
            else if (IMG_DATOS.test(v) && v.length <= MAX_IMG) imagen = { url: null, archivo: v };
            else throw new Err(400, 'Imagen inválida o demasiado pesada.');
            cols.push('img_url', 'tiene_archivo'); vals.push(imagen.url, imagen.archivo ? 1 : 0);
        }
        stmts.push({ sql: `INSERT INTO promociones (id, ${cols.join(', ')}, actualizado_en) VALUES (?, ${cols.map(() => '?').join(', ')}, ${AHORA}) ON CONFLICT(id) DO UPDATE SET ${cols.map(c => c + ' = excluded.' + c).join(', ')}, actualizado_en = ${AHORA}`, args: [id, ...vals] });
        if (imagen) stmts.push(imagen.archivo ? { sql: `INSERT INTO promociones_imagenes (id, datos, actualizado_en) VALUES (?, ?, ${AHORA}) ON CONFLICT(id) DO UPDATE SET datos = excluded.datos, actualizado_en = ${AHORA}`, args: [id, imagen.archivo] } : { sql: 'DELETE FROM promociones_imagenes WHERE id = ?', args: [id] });
        await sql(env, true, stmts);
        return { ok: true, act: (await uno(env, false, { sql: 'SELECT actualizado_en FROM promociones WHERE id = ?', args: [id] })).filas[0].actualizado_en };
    },
    async borrar(env, id) {
        if (!/^[A-Za-z0-9]{1,24}$/.test(id || '')) throw new Err(400, 'Identificador inválido.');
        await sql(env, true, [{ sql: 'DELETE FROM promociones_imagenes WHERE id = ?', args: [id] }, { sql: 'DELETE FROM promociones WHERE id = ?', args: [id] }]); return { ok: true };
    },
    async borrarVarias(env, ids) { const L = idsLote(ids); await sql(env, true, [{ sql: `DELETE FROM promociones_imagenes WHERE id IN (${marcas(L.length)})`, args: L }, { sql: `DELETE FROM promociones WHERE id IN (${marcas(L.length)})`, args: L }]); return { ok: true, borradas: L.length }; },
    async imagen(env, id) {
        if (!/^[A-Za-z0-9]{1,24}$/.test(id || '')) throw new Err(400, 'Identificador inválido.');
        const { filas } = await uno(env, false, { sql: 'SELECT datos FROM promociones_imagenes WHERE id = ?', args: [id] });
        if (!filas[0]) throw new Err(404, 'Sin imagen.'); return { img: filas[0].datos };
    }
};

// ---------- Ofertas de producto ----------
// Una fila por producto en oferta (SKU, % de descuento, fecha de inicio y fin opcional). Las ventas no se guardan aquí: el tablero las lee de Comercial.
const OFERTA_COLS = ['sku', 'producto', 'categoria', 'descuento', 'desde', 'hasta'];
function ofertaLimpia(b) {
    const id = txtP(b.id, 24); if (!/^[A-Za-z0-9]{1,24}$/.test(id)) throw new Err(400, 'Identificador inválido.');
    const o = { id, sku: txtP(b.sku, 40), producto: txtP(b.producto, 120), categoria: txtP(b.categoria, 60) || 'Sin categoría', descuento: Number(b.descuento), desde: txtP(b.desde, 10), hasta: txtP(b.hasta, 10) };
    if (!o.sku) throw new Err(400, 'Falta el SKU.');
    if (!isFinite(o.descuento) || o.descuento <= 0 || o.descuento > 100) throw new Err(400, 'El descuento debe estar entre 1 y 100.');
    if (!FECHA.test(o.desde) || isNaN(Date.parse(o.desde))) throw new Err(400, 'Fecha de oferta inválida.');
    if (o.hasta && (!FECHA.test(o.hasta) || isNaN(Date.parse(o.hasta)))) throw new Err(400, 'Fecha de fin inválida.');
    if (o.hasta && o.hasta < o.desde) throw new Err(400, 'La fecha de fin no puede ser anterior al inicio.');
    return o;
}
// Borrado en lote (hasta 500 ids por envío): evita una llamada por fila al limpiar la lista completa
const idsLote = ids => { if (!Array.isArray(ids) || !ids.length) throw new Err(400, 'No hay identificadores que borrar.'); if (ids.length > 500) throw new Err(400, 'Máximo 500 por envío.'); ids.forEach(id => { if (!/^[A-Za-z0-9]{1,24}$/.test(String(id))) throw new Err(400, 'Identificador inválido.'); }); return ids.map(String); };
const marcas = n => Array(n).fill('?').join(', ');
const OFERTAS = {
    async lista(env) {
        const { filas } = await uno(env, false, { sql: 'SELECT * FROM ofertas_producto ORDER BY desde DESC, sku LIMIT 5000' });
        return { ofertas: filas.map(f => ({ id: f.id, sku: f.sku, producto: f.producto, categoria: f.categoria, descuento: f.descuento, desde: f.desde, hasta: f.hasta, act: f.actualizado_en })) };
    },
    async guardar(env, lista) {
        if (!Array.isArray(lista) || !lista.length) throw new Err(400, 'No hay ofertas que guardar.');
        if (lista.length > 500) throw new Err(400, 'Máximo 500 ofertas por envío.');
        const os = lista.map(ofertaLimpia), stmts = os.map(o => ({ sql: `INSERT INTO ofertas_producto (id, ${OFERTA_COLS.join(', ')}, actualizado_en) VALUES (?, ${OFERTA_COLS.map(() => '?').join(', ')}, ${AHORA}) ON CONFLICT(id) DO UPDATE SET ${OFERTA_COLS.map(c => c + ' = excluded.' + c).join(', ')}, actualizado_en = ${AHORA}`, args: [o.id, ...OFERTA_COLS.map(c => o[c])] }));
        await sql(env, true, stmts); return { ok: true, guardadas: os.length };
    },
    async borrar(env, id) {
        if (!/^[A-Za-z0-9]{1,24}$/.test(id || '')) throw new Err(400, 'Identificador inválido.');
        await uno(env, true, { sql: 'DELETE FROM ofertas_producto WHERE id = ?', args: [id] }); return { ok: true };
    },
    async borrarVarias(env, ids) { const L = idsLote(ids); await uno(env, true, { sql: `DELETE FROM ofertas_producto WHERE id IN (${marcas(L.length)})`, args: L }); return { ok: true, borradas: L.length }; }
};

// ---------- Plan comercial (Calendario comercial) ----------
// Lo que se piensa promocionar y cuándo: por categoría, producto o fecha clave. Puede venir del archivo de marketing o capturarse a mano.
const PLAN_NIVELES = ['Categoría', 'Producto', 'Fecha clave'], PLAN_MECANICAS = ['Descuento', 'Cupón', 'Envío gratis', 'Paquete', 'Preventa', 'Precio web', 'Otra'];
const PLAN_CANALES = ['Todos', 'Web', 'App', 'Exclusivo e-commerce'], PLAN_ESTADOS = ['Idea', 'Planeado', 'Confirmado', 'Ejecutado', 'Cancelado'], PLAN_ORIGENES = ['marketing', 'propio'];
const PLAN_COLS = ['nivel', 'categoria', 'sku', 'producto', 'accion', 'mecanica', 'descuento', 'canal', 'desde', 'hasta', 'objetivo', 'responsable', 'estado', 'notas', 'origen'];
function planLimpio(b) {
    const id = txtP(b.id, 24); if (!/^[A-Za-z0-9]{1,24}$/.test(id)) throw new Err(400, 'Identificador inválido.');
    const o = { id, nivel: enLista(txtP(b.nivel, 20), PLAN_NIVELES, 'nivel'), categoria: txtP(b.categoria, 80), sku: txtP(b.sku, 40), producto: txtP(b.producto, 120), accion: txtP(b.accion, 160),
        mecanica: enLista(txtP(b.mecanica, 20), PLAN_MECANICAS, 'mecánica', true), descuento: b.descuento === null || b.descuento === undefined || b.descuento === '' ? null : Number(b.descuento), canal: enLista(txtP(b.canal, 30) || 'Todos', PLAN_CANALES, 'canal'),
        desde: txtP(b.desde, 10), hasta: txtP(b.hasta, 10), objetivo: txtP(b.objetivo, 80), responsable: txtP(b.responsable, 40), estado: enLista(txtP(b.estado, 20) || 'Planeado', PLAN_ESTADOS, 'estado'), notas: txtP(b.notas, 400), origen: enLista(txtP(b.origen, 20) || 'propio', PLAN_ORIGENES, 'origen') };
    if (!o.accion) throw new Err(400, 'Falta la acción o el nombre.');
    if (o.nivel === 'Categoría' && !o.categoria) throw new Err(400, 'Falta la categoría.');
    if (o.nivel === 'Producto' && !o.sku) throw new Err(400, 'Falta el SKU.');
    if (o.descuento !== null && (!isFinite(o.descuento) || o.descuento <= 0 || o.descuento > 100)) throw new Err(400, 'El descuento debe estar entre 1 y 100.');
    if (!FECHA.test(o.desde) || isNaN(Date.parse(o.desde))) throw new Err(400, 'Fecha de inicio inválida.');
    if (o.hasta && (!FECHA.test(o.hasta) || isNaN(Date.parse(o.hasta)))) throw new Err(400, 'Fecha de fin inválida.');
    if (o.hasta && o.hasta < o.desde) throw new Err(400, 'La fecha de fin no puede ser anterior al inicio.');
    return o;
}
const PLAN = {
    async lista(env) { const { filas } = await uno(env, false, { sql: 'SELECT * FROM plan_comercial ORDER BY desde, accion LIMIT 5000' }); return { plan: filas.map(f => ({ ...f, act: f.actualizado_en, actualizado_en: undefined })) }; },
    async guardar(env, lista) {
        if (!Array.isArray(lista) || !lista.length) throw new Err(400, 'No hay acciones que guardar.');
        if (lista.length > 500) throw new Err(400, 'Máximo 500 acciones por envío.');
        const os = lista.map(planLimpio), stmts = os.map(o => ({ sql: `INSERT INTO plan_comercial (id, ${PLAN_COLS.join(', ')}, actualizado_en) VALUES (?, ${PLAN_COLS.map(() => '?').join(', ')}, ${AHORA}) ON CONFLICT(id) DO UPDATE SET ${PLAN_COLS.map(c => c + ' = excluded.' + c).join(', ')}, actualizado_en = ${AHORA}`, args: [o.id, ...PLAN_COLS.map(c => o[c])] }));
        await sql(env, true, stmts); return { ok: true, guardadas: os.length };
    },
    async borrar(env, id) { if (!/^[A-Za-z0-9]{1,24}$/.test(id || '')) throw new Err(400, 'Identificador inválido.'); await uno(env, true, { sql: 'DELETE FROM plan_comercial WHERE id = ?', args: [id] }); return { ok: true }; }
};

// ---------- Fotos semanales del Resumen ----------
// Una fila por semana (lunes). Se vuelve a escribir durante la semana: queda la última lectura de esa semana.
const FOTO_CAMPOS = ['of_pct', 'of_extra_dia', 'of_extra_venta', 'of_total', 'of_medidas', 'of_subieron', 'of_bajaron', 'of_cobertura', 'of_revisar', 'of_dias', 'ban_pct', 'ban_incremento', 'ban_medidas'];
function fotoLimpia(semana, datos) {
    if (!FECHA.test(semana || '') || isNaN(Date.parse(semana)) || new Date(semana + 'T00:00:00Z').getUTCDay() !== 1) throw new Err(400, 'La semana debe ser un lunes (AAAA-MM-DD).');
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Err(400, 'Faltan los datos de la foto.');
    const o = {}; for (const k of FOTO_CAMPOS) { const v = datos[k]; if (v === null || v === undefined) { o[k] = null; continue; } if (typeof v !== 'number' || !isFinite(v)) throw new Err(400, 'El campo ' + k + ' debe ser un número.'); o[k] = v; }
    return o;
}
const FOTOS = {
    async lista(env) { const { filas } = await uno(env, false, { sql: 'SELECT semana, datos, actualizado_en FROM resumen_foto ORDER BY semana DESC LIMIT 52' }); return { fotos: filas.map(f => ({ semana: f.semana, datos: JSON.parse(f.datos), act: f.actualizado_en })) }; },
    async guardar(env, b) {
        const o = fotoLimpia(b.semana, b.datos);
        await uno(env, true, { sql: `INSERT INTO resumen_foto (semana, datos, actualizado_en) VALUES (?, ?, ${AHORA}) ON CONFLICT(semana) DO UPDATE SET datos = excluded.datos, actualizado_en = ${AHORA}`, args: [b.semana, JSON.stringify(o)] });
        return { ok: true };
    }
};

const RUTAS = {
    async estado_get(env) {
        await uno(env, true, { sql: "INSERT OR IGNORE INTO demanda_estado (id) VALUES ('principal')" });
        const { filas } = await uno(env, false, { sql: "SELECT acciones, config, version FROM demanda_estado WHERE id = 'principal'" });
        const d = filas[0]; return { acciones: JSON.parse(d.acciones), config: JSON.parse(d.config), version: d.version };
    },
    async estado_put(env, b) {
        const v = Number(b.version); if (!Number.isInteger(v) || v < 1) throw new Err(400, 'Versión inválida.');
        const acc = JSON.stringify(b.acciones ?? []), cfg = JSON.stringify(b.config ?? {});
        if (acc.length + cfg.length > 2e6) throw new Err(413, 'Estado demasiado grande.');
        const r = await uno(env, true, { sql: "UPDATE demanda_estado SET acciones = ?, config = ?, version = ?, actualizado_en = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = 'principal' AND version = ?", args: [acc, cfg, v + 1, v] });
        if (!r.afectadas) throw new Err(409, 'La versión cambió: otro dispositivo guardó antes.');
        return { version: v + 1 };
    },
    async lote(env, b, tipo) {
        const e = tipoDe(tipo), t0 = t0Ok(b.t0); let reg = Array.isArray(b.registros) ? b.registros : null;
        if (!reg || !reg.length || reg.length > MAX_FILAS_LOTE) throw new Err(400, 'Lote vacío o mayor a ' + MAX_FILAS_LOTE + ' filas.');
        const ok = [], rechazadas = [];
        if (e.privado) reg = await Promise.all(reg.map(async f => f && typeof f === 'object' && String(f.cliente ?? '').trim() ? { ...f, cliente: await codigoCliente(env, f.cliente) } : f));   // desde aquí solo existen códigos
        reg.forEach(f => { try { ok.push(limpia(tipo, f, t0)); } catch (x) { rechazadas.push({ fila: f, motivo: x.message }); } });
        if (ok.length) {
            const cols = [...Object.keys(e.cols), 'actualizado_en'], ph = '(' + cols.map(() => '?').join(',') + ')';
            const set = cols.filter(c => !e.pk.includes(c)).map(c => `${c} = excluded.${c}`).join(', ');
            await uno(env, true, { sql: `INSERT INTO ${e.tabla} (${cols.join(',')}) VALUES ${ok.map(() => ph).join(',')} ON CONFLICT(${e.pk.join(',')}) DO UPDATE SET ${set}`, args: ok.flatMap(o => cols.map(c => o[c])) });
            await invalidarCobertura(env, tipo);
        }
        return { escritas: ok.length, rechazadas };
    },
    async limpiar(env, b, tipo) {   // borra las filas viejas del rango que no se reescribieron en esta carga
        const e = tipoDe(tipo); rangoOk(b.a, b.z); const t0 = t0Ok(b.t0);
        let q = `DELETE FROM ${e.tabla} WHERE fecha >= ? AND fecha <= ? AND actualizado_en != ?`, args = [b.a, b.z, t0];
        if (e.canal && Array.isArray(b.canales) && b.canales.length) { q += ' AND canal IN (SELECT value FROM json_each(?))'; args.push(JSON.stringify(b.canales.map(String))); }
        const r = await uno(env, true, { sql: q, args }); await invalidarCobertura(env, tipo); return { borradas: r.afectadas };
    },
    async cobertura(env, b, tipo) {
        const e = tipoDe(tipo), c = await uno(env, false, { sql: 'SELECT datos FROM demanda_cache WHERE clave = ?', args: ['cobertura:' + tipo] });
        if (c.filas[0]) return JSON.parse(c.filas[0].datos);
        const { filas } = await uno(env, false, { sql: `SELECT substr(fecha,1,7) AS k, count(*) AS n, min(fecha) AS ini, max(fecha) AS fin, count(DISTINCT fecha) AS dias FROM ${e.tabla} GROUP BY k ORDER BY k` });
        const meses = {}; filas.forEach(f => { meses[f.k] = { n: f.n, ini: f.ini, fin: f.fin, dias: f.dias }; });
        const r = { filas: filas.reduce((s, f) => s + f.n, 0), desde: filas.length ? filas[0].ini : null, hasta: filas.length ? filas[filas.length - 1].fin : null, meses };
        await uno(env, true, { sql: "INSERT OR REPLACE INTO demanda_cache (clave, calculado, datos) VALUES (?, strftime('%Y-%m-%dT%H:%M:%fZ','now'), ?)", args: ['cobertura:' + tipo, JSON.stringify(r)] });
        return r;
    },
    async contar(env, b, tipo) {
        const e = tipoDe(tipo); rangoOk(b.a, b.z);
        const { filas } = await uno(env, false, { sql: `SELECT count(*) AS n FROM ${e.tabla} WHERE fecha >= ? AND fecha <= ?`, args: [b.a, b.z] }); return { n: filas[0].n };
    },
    async existentes(env, b, tipo) {   // de una lista de días, cuáles ya tienen datos
        const e = tipoDe(tipo), dias = (Array.isArray(b.dias) ? b.dias : []).filter(d => FECHA.test(d)).slice(0, 400); if (!dias.length) return { dias: [] };
        let q = `SELECT DISTINCT fecha FROM ${e.tabla} WHERE fecha IN (SELECT value FROM json_each(?))`, args = [JSON.stringify(dias)];
        if (e.canal && Array.isArray(b.canales) && b.canales.length) { q += ' AND canal IN (SELECT value FROM json_each(?))'; args.push(JSON.stringify(b.canales.map(String))); }
        const { filas } = await uno(env, false, { sql: q, args }); return { dias: filas.map(f => f.fecha) };
    },
    async filas(env, b, tipo) {   // para respaldos: páginas ordenadas por clave
        const e = tipoDe(tipo); if (e.privado) throw new Err(403, 'Este tipo no se exporta.'); rangoOk(b.a, b.z); const desde = Math.max(0, Number(b.desde) || 0), lim = Math.min(1000, Math.max(1, Number(b.limite) || 1000));
        const { filas } = await uno(env, false, { sql: `SELECT * FROM ${e.tabla} WHERE fecha >= ? AND fecha <= ? ORDER BY ${e.pk.join(',')} LIMIT ? OFFSET ?`, args: [b.a, b.z, lim, desde] }); return { filas };
    },
    async borrar(env, b, tipo) {
        const e = tipoDe(tipo); rangoOk(b.a, b.z);
        const r = await uno(env, true, { sql: `DELETE FROM ${e.tabla} WHERE fecha >= ? AND fecha <= ?`, args: [b.a, b.z] }); await invalidarCobertura(env, tipo); return { borradas: r.afectadas };
    },
    async resumen(env, b, tipo) {   // conteo y sumas por mes, para verificar la migración contra Supabase (lee toda la tabla: usar con mesura)
        const e = tipoDe(tipo), sumas = SUMAS[tipo].map(c => `, sum(${c}) AS ${c}`).join('');
        const { filas } = await uno(env, false, { sql: `SELECT substr(fecha,1,7) AS mes, count(*) AS n${sumas} FROM ${e.tabla} GROUP BY mes ORDER BY mes` }); return { meses: filas };
    },
    async conteos(env) {   // para comparar contra Supabase durante la migración
        const out = {};
        for (const [t, e] of Object.entries(TIPOS)) { const { filas } = await uno(env, false, { sql: `SELECT count(*) AS n, min(fecha) AS ini, max(fecha) AS fin FROM ${e.tabla}` }); out[t] = filas[0]; }
        return out;
    }
};

// ---------- Enrutador ----------
function cabeceras(req, env) {
    const lista = (env.ORIGENES || '*').split(',').map(s => s.trim()), o = req.headers.get('origin') || '';
    const permitido = lista.includes('*') ? '*' : lista.includes(o) ? o : lista[0];
    return { 'access-control-allow-origin': permitido, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store' };
}
const json = (d, estado, h) => new Response(JSON.stringify(d), { status: estado, headers: { ...h, 'content-type': 'application/json; charset=utf-8' } });

export default {
    async fetch(req, env) {
        const h = cabeceras(req, env);
        if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
        const ruta = new URL(req.url).pathname.replace(/\/+$/, '').split('/').filter(Boolean);
        try {
            if (ruta[0] === 'health') return json({ ok: true }, 200, h);
            await autorizar(req, env);
            let b = {}; if (req.method === 'POST' || req.method === 'PUT') { try { b = await req.json(); } catch (e) { throw new Err(400, 'Cuerpo inválido.'); } }
            const [r0, r1] = ruta;
            if (r0 === 'estado' && req.method === 'GET') return json(await RUTAS.estado_get(env), 200, h);
            if (r0 === 'estado' && req.method === 'PUT') return json(await RUTAS.estado_put(env, b), 200, h);
            if (r0 === 'calc' && req.method === 'POST' && CALC[r1]) { const uso = { consultas: 0, leidas: 0 }, e2 = Object.create(env); e2._uso = uso; let t; try { t = await CALC[r1](e2, b); } finally { await registrarUso(env, r1, uso); } return typeof t === 'string' ? new Response(t, { status: 200, headers: { ...h, 'content-type': 'application/json; charset=utf-8' } }) : json(t, 200, h); }
            if (r0 === 'uso' && req.method === 'GET') {   // filas leídas por ruta y día, para saber qué consume el plan de Turso
                const r = await uno(env, false, { sql: "SELECT clave, datos FROM demanda_cache WHERE clave LIKE 'uso:%' ORDER BY clave DESC LIMIT 600" });
                return json({ uso: r.filas.map(f => { const [, ruta, dia] = f.clave.split(':'), d = JSON.parse(f.datos); return { dia, ruta, llamadas: d.llamadas, filas: d.filas, max: d.max }; }) }, 200, h);
            }
            if (r0 === 'promociones') {
                if (r1 === 'borrar' && !ruta[2] && req.method === 'POST') return json(await PROMOS.borrarVarias(env, b.ids), 200, h);
                if (!r1 && req.method === 'GET') return json(await PROMOS.lista(env), 200, h);
                if (r1 && !ruta[2] && req.method === 'PUT') return json(await PROMOS.guardar(env, r1, b), 200, h);
                if (r1 && !ruta[2] && req.method === 'DELETE') return json(await PROMOS.borrar(env, r1), 200, h);
                if (r1 && ruta[2] === 'imagen' && req.method === 'GET') return json(await PROMOS.imagen(env, r1), 200, h);
            }
            if (r0 === 'ofertas') {
                if (r1 === 'borrar' && !ruta[2] && req.method === 'POST') return json(await OFERTAS.borrarVarias(env, b.ids), 200, h);
                if (!r1 && req.method === 'GET') return json(await OFERTAS.lista(env), 200, h);
                if (!r1 && req.method === 'PUT') return json(await OFERTAS.guardar(env, b.ofertas), 200, h);
                if (r1 && !ruta[2] && req.method === 'DELETE') return json(await OFERTAS.borrar(env, r1), 200, h);
            }
            if (r0 === 'plan') {
                if (!r1 && req.method === 'GET') return json(await PLAN.lista(env), 200, h);
                if (!r1 && req.method === 'PUT') return json(await PLAN.guardar(env, b.plan), 200, h);
                if (r1 && !ruta[2] && req.method === 'DELETE') return json(await PLAN.borrar(env, r1), 200, h);
            }
            if (r0 === 'resumen-foto') {
                if (!r1 && req.method === 'GET') return json(await FOTOS.lista(env), 200, h);
                if (!r1 && req.method === 'PUT') return json(await FOTOS.guardar(env, b), 200, h);
            }
            if (r0 === 'conteos' && req.method === 'GET') return json(await RUTAS.conteos(env), 200, h);
            if (req.method === 'POST' && r1 && ['lote', 'limpiar', 'cobertura', 'contar', 'existentes', 'filas', 'borrar', 'resumen'].includes(r0)) return json(await RUTAS[r0](env, b, r1), 200, h);
            throw new Err(404, 'Ruta no encontrada.');
        } catch (e) {
            if (e instanceof Err) return json({ error: e.message }, e.estado, h);
            console.error(e); return json({ error: 'Error interno.' }, 500, h);
        }
    }
};
