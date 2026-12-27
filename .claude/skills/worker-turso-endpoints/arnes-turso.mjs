// Arnés de pruebas del Worker demanda-api: monta worker/src/index.js real contra un SQLite en memoria (node:sqlite, Node 22+)
// que imita el protocolo Hrana de Turso. No toca Turso ni Supabase reales. Uso: ver ejemplo-promociones.mjs.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const celda = v => v === null ? { type: 'null' } : typeof v === 'number' ? (Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v }) : { type: 'text', value: String(v) };

export async function montar({ worker = path.join(raiz, 'worker/src/index.js'), esquema = path.join(raiz, 'worker/schema.sql'), autorizado = true } = {}) {
    // El repo no declara "type": "module": se copia el Worker a un .mjs temporal para poder importarlo.
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'arnes-worker-')), copia = path.join(tmp, 'worker.mjs');
    fs.copyFileSync(worker, copia);
    const W = (await import(pathToFileURL(copia).href)).default;
    const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(esquema, 'utf8'));
    globalThis.fetch = async (url, o) => {
        if (String(url).includes('/rest/v1/rpc/')) return new Response(JSON.stringify(autorizado), { status: 200 });   // RPC de Supabase
        const { requests } = JSON.parse(o.body), results = [];
        for (const r of requests) {
            if (r.type === 'close') { results.push({ type: 'ok', response: { type: 'close' } }); continue; }
            try {
                const st = db.prepare(r.stmt.sql), args = r.stmt.args.map(a => a.type === 'null' ? null : a.type === 'integer' ? Number(a.value) : a.value);
                let rows = [], cols = [], aff = 0;
                if (/^\s*(select|with)/i.test(r.stmt.sql)) { const raw = st.all(...args); cols = (raw[0] ? Object.keys(raw[0]) : st.columns().map(c => c.name)).map(name => ({ name })); rows = raw.map(x => Object.values(x).map(celda)); }
                else aff = Number(st.run(...args).changes);
                results.push({ type: 'ok', response: { type: 'execute', result: { cols, rows, affected_row_count: aff } } });
            } catch (e) { results.push({ type: 'error', error: { message: e.message } }); }
        }
        return new Response(JSON.stringify({ results }), { status: 200 });
    };
    const env = { TURSO_URL: 'https://turso.simulado', TURSO_READ_TOKEN: 'r', TURSO_WRITE_TOKEN: 'w', SUPABASE_URL: 'https://supabase.simulado', SUPABASE_ANON_KEY: 'k', ORIGENES: '*', CLIENTE_SAL: 'sal-de-prueba' };
    const llamar = async (metodo, ruta, cuerpo, { sesion = true } = {}) => {
        const r = await W.fetch(new Request('https://worker.simulado' + ruta, { method: metodo, headers: { ...(sesion ? { authorization: 'Bearer jwt' } : {}), 'content-type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }), env);
        return [r.status, await r.json()];
    };
    return { llamar, db, env, Worker: W };
}

// Pequeño registrador de resultados: ok('nombre', condición) y al final listo() devuelve true si todo pasó.
export function probador() {
    const T = [];
    return { ok(n, c) { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n); }, listo() { const t = T.every(Boolean); console.log(t ? `TODO OK (${T.length})` : 'HAY FALLAS'); return t; } };
}
