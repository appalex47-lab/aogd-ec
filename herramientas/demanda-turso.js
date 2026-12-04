// Espejo de Demanda hacia Turso (Fase 1: ver docs/turso_demanda_fase0.md).
// Supabase sigue siendo la fuente de verdad: este módulo solo COPIA a Turso (vía el Worker `demanda-api`) lo que
// Demanda ya guardó en Supabase. Está APAGADO por defecto. Para activarlo en este navegador abre Demanda.html con
// ?backend=doble (queda guardado); para apagarlo, ?backend=supabase. Un fallo del espejo nunca bloquea la herramienta.
const TURSO = (() => {
    const API = 'https://demanda-api.appalex47.workers.dev', KEY = 'aogd_demanda_backend', LOTE = 500;
    let getToken = null, version = null, cola = Promise.resolve();
    // Modos: 'supabase' (por defecto), 'doble' (Supabase + copia en Turso) y 'turso' (copia + los cálculos se leen del Worker; si falla, se usa Supabase).
    const modo = () => { try { const q = new URLSearchParams(location.search).get('backend'); if (q) localStorage.setItem(KEY, q === 'turso' ? 'turso' : q === 'doble' ? 'doble' : 'supabase'); const m = localStorage.getItem(KEY); return m === 'turso' || m === 'doble' ? m : 'supabase'; } catch (e) { return 'supabase'; } };
    const activo = () => !!getToken && modo() !== 'supabase';
    async function llamar(metodo, ruta, cuerpo) {
        const jwt = await getToken(); if (!jwt) throw new Error('sin sesión');
        const r = await fetch(API + ruta, { method: metodo, headers: { authorization: 'Bearer ' + jwt, 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
        const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || ('HTTP ' + r.status)); e.estado = r.status; throw e; } return d;
    }
    const avisar = (que, e) => { console.error('Espejo Turso:', que, e); try { toast('⚠️ La copia en Turso falló (' + que + '). Tus datos en Supabase están bien.'); } catch (x) {} };
    // En cola: las operaciones del espejo se aplican una tras otra, en el orden en que ocurrieron.
    const encolar = (que, fn) => { if (!activo()) return Promise.resolve(); cola = cola.then(fn).then(() => console.info('Espejo Turso OK:', que), e => avisar(que, e)); return cola; };
    return {
        modo, activo,
        init(fnToken) { getToken = fnToken; },
        espejoEstado(acciones, config) {
            return encolar('estado', async () => {
                if (version === null) version = (await llamar('GET', '/estado')).version;
                try { version = (await llamar('PUT', '/estado', { acciones, config, version })).version; }
                catch (e) { if (e.estado !== 409) throw e; version = (await llamar('GET', '/estado')).version; version = (await llamar('PUT', '/estado', { acciones, config, version })).version; }
            });
        },
        espejoImport(tipo, registros, a, z, solo) {
            return encolar('importación ' + tipo, async () => {
                const t0 = new Date().toISOString(); let rech = 0;
                for (let i = 0; i < registros.length; i += LOTE) rech += (await llamar('POST', '/lote/' + tipo, { t0, registros: registros.slice(i, i + LOTE) })).rechazadas.length;
                if (!solo) await llamar('POST', '/limpiar/' + tipo, { a, z, t0, canales: [...new Set(registros.map(r => r.canal).filter(Boolean))] });
                if (rech) console.warn('Turso rechazó', rech, 'filas de', tipo);
            });
        },
        espejoBorrar(tipo, a, z) { return encolar('borrado ' + tipo, () => llamar('POST', '/borrar/' + tipo, { a, z })); },
        // Cálculo: mismo contrato que NUBE.client.rpc (devuelve {data, error}). Solo usa el Worker en modo 'turso'; ante cualquier fallo cae a Supabase.
        async calc(nombre, params, respaldo) {
            if (!getToken || modo() !== 'turso') return respaldo();
            try {
                const b = {}; for (const k in params) b[k.replace(/^p_/, '')] = params[k];
                return { data: await llamar('POST', '/calc/' + nombre.replace(/^demanda_/, '').replace(/_/g, '-'), b), error: null };
            } catch (e) { console.warn('Cálculo en Turso falló (' + nombre + '), uso Supabase:', e); return respaldo(); }
        },
        conteos() { return llamar('GET', '/conteos'); }   // para comparar contra Supabase durante la migración
    };
})();
