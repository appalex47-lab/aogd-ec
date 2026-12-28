// Espejo de Demanda hacia Turso (Fase 1: ver docs/turso_demanda_fase0.md).
// Supabase sigue siendo la fuente de verdad: este módulo solo COPIA a Turso (vía el Worker `demanda-api`) lo que
// Demanda ya guardó en Supabase. Desde la Etapa 1 el modo por defecto es 'turso'; para apagarlo en este navegador abre la página con ?backend=supabase (queda guardado). Un fallo del espejo nunca bloquea la herramienta.
const TURSO = (() => {
    const API = 'https://demanda-api.appalex47.workers.dev', KEY = 'aogd_demanda_backend', LOTE = 500;
    let getToken = null, version = null, cola = Promise.resolve();
    // Modos: 'turso' (por defecto desde la Etapa 1), 'supabase' (apagado: ?backend=supabase), 'doble' (Supabase + copia en Turso) y 'turso' (copia + los cálculos se leen del Worker; si falla, se usa Supabase).
    const modo = () => { try { const q = new URLSearchParams(location.search).get('backend'); if (q) localStorage.setItem(KEY, q === 'turso' ? 'turso' : q === 'doble' ? 'doble' : 'supabase'); const m = localStorage.getItem(KEY); return m === 'doble' || m === 'supabase' ? m : 'turso'; } catch (e) { return 'turso'; } };
    const activo = () => !!getToken && modo() !== 'supabase';
    let bloqueo = null;   // aviso de la base cuando Turso bloquea las lecturas por el límite del plan; se borra con la primera respuesta buena
    async function llamar(metodo, ruta, cuerpo) {
        const jwt = await getToken(); if (!jwt) throw new Error('sin sesión');
        const r = await fetch(API + ruta, { method: metodo, headers: { authorization: 'Bearer ' + jwt, 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
        const d = await r.json().catch(() => ({})); if (!r.ok) { if (r.status === 503 && /límite mensual/.test(d.error || '')) bloqueo = d.error; const e = new Error(d.error || ('HTTP ' + r.status)); e.estado = r.status; throw e; } bloqueo = null; return d;
    }
    const avisar = (que, e) => { console.error('Espejo Turso:', que, e); try { toast('⚠️ La copia en Turso falló (' + que + '). Tus datos en Supabase están bien.'); } catch (x) {} };
    // En cola: las operaciones del espejo se aplican una tras otra, en el orden en que ocurrieron.
    const encolar = (que, fn) => { if (!activo()) return Promise.resolve(); cola = cola.then(fn).then(() => console.info('Espejo Turso OK:', que), e => avisar(que, e)); return cola; };
    return {
        modo, activo, bloqueado: () => bloqueo,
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
        // Comercial: tras subir ventas a Supabase, relee ese rango (día por día) y lo copia a Turso; lo que sobre en Turso en esas fechas/canales se borra.
        // cli = cliente de Supabase. Corre en la cola, sin bloquear la carga. En modo 'supabase' no hace nada.
        espejoComercial(cli, a, z, canales) {
            return encolar('ventas ' + a + ' a ' + z, async () => {
                const T = { registros: ['canal', 'sku'], lineas: ['id'] }, dia = d => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
                for (const tipo of Object.keys(T)) {
                    const t0 = new Date().toISOString(), tabla = 'comercial_' + tipo;
                    for (let d = a; d <= z; d = dia(d)) for (let p = 0; ; p++) {
                        let q = cli.from(tabla).select('*').eq('fecha', d).in('canal', canales); T[tipo].forEach(c => { q = q.order(c); });
                        const { data, error } = await q.range(p * 1000, p * 1000 + 999); if (error) throw error;
                        for (let i = 0; i < data.length; i += LOTE) await llamar('POST', '/lote/' + tipo, { t0, registros: data.slice(i, i + LOTE) });
                        if (data.length < 1000) break;
                    }
                    await llamar('POST', '/limpiar/' + tipo, { a, z, t0, canales });
                }
            });
        },
        // Tráfico: relee de Supabase los días afectados, agrega por día, canal y fuente (como la réplica) y los copia a Turso.
        espejoTrafico(cli, a, z) {
            return encolar('tráfico ' + a + ' a ' + z, async () => {
                const t0 = new Date().toISOString(), dia = d => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
                for (let d = a; d <= z; d = dia(d)) {
                    const m = new Map();
                    for (let p = 0; ; p++) {
                        const { data, error } = await cli.from('trafico_registros').select('*').eq('fecha', d).order('canal').order('fuente').order('campana').order('dispositivo').range(p * 1000, p * 1000 + 999); if (error) throw error;
                        data.forEach(r => { const k = r.canal + '|' + r.fuente, o = m.get(k) || { fecha: r.fecha, canal: r.canal, fuente: r.fuente, sesiones: 0, pedidos: 0 }; o.sesiones += Number(r.sesiones) || 0; o.pedidos += Number(r.pedidos) || 0; m.set(k, o); });
                        if (data.length < 1000) break;
                    }
                    const filas = [...m.values()]; for (let i = 0; i < filas.length; i += LOTE) await llamar('POST', '/lote/fuentes', { t0, registros: filas.slice(i, i + LOTE) });
                }
                await llamar('POST', '/limpiar/fuentes', { a, z, t0 });
            });
        },
        espejoBorrarComercial(a, z) { return encolar('borrado ventas', async () => { for (const t of ['registros', 'lineas']) await llamar('POST', '/borrar/' + t, { a, z }); }); },
        espejoBorrar(tipo, a, z) { return encolar('borrado ' + tipo, () => llamar('POST', '/borrar/' + tipo, { a, z })); },
        // Cálculo: mismo contrato que NUBE.client.rpc (devuelve {data, error}). Solo usa el Worker en modo 'turso'; ante cualquier fallo cae a Supabase.
        async calc(nombre, params, respaldo) {
            if (!getToken || modo() !== 'turso') return respaldo();
            try {
                const b = {}; for (const k in params) b[k.replace(/^p_/, '')] = params[k];
                return { data: await llamar('POST', '/calc/' + nombre.replace(/^demanda_/, '').replace(/_/g, '-'), b), error: null };
            } catch (e) { console.warn('Cálculo en Turso falló (' + nombre + '), uso Supabase:', e); return respaldo(); }
        },
        // Productos por campaña: solo existe en Turso (no hay copia en Supabase). Estas llamadas esperan el resultado y lanzan el error al llamador.
        disponible() { return !!getToken && modo() !== 'supabase'; },
        async importar(tipo, registros, a, z, solo) {
            const t0 = new Date().toISOString(); let rech = [];
            for (let i = 0; i < registros.length; i += LOTE) rech = rech.concat((await llamar('POST', '/lote/' + tipo, { t0, registros: registros.slice(i, i + LOTE) })).rechazadas);
            if (!solo) await llamar('POST', '/limpiar/' + tipo, { a, z, t0, canales: [...new Set(registros.map(r => r.canal).filter(Boolean))] });
            return rech;
        },
        cobertura(tipo) { return llamar('POST', '/cobertura/' + tipo, {}); },
        contar(tipo, a, z) { return llamar('POST', '/contar/' + tipo, { a, z }); },
        async existentes(tipo, dias, canales) { const out = []; for (let i = 0; i < dias.length; i += 400) out.push(...(await llamar('POST', '/existentes/' + tipo, { dias: dias.slice(i, i + 400), canales })).dias); return out; },
        borrar(tipo, a, z) { return llamar('POST', '/borrar/' + tipo, { a, z }); },
        async filas(tipo, a, z) { const out = []; for (let d = 0; ; d += 1000) { const r = (await llamar('POST', '/filas/' + tipo, { a, z, desde: d, limite: 1000 })).filas; out.push(...r); if (r.length < 1000) break; } return out; },
        // Lectura directa de un cálculo del Worker (sin respaldo en Supabase). Devuelve null si no hay conexión o falla.
        async leer(nombre, params) { if (!this.disponible()) return null; try { return await llamar('POST', '/calc/' + nombre, params); } catch (e) { console.warn('Cálculo en Turso falló (' + nombre + '):', e); return null; } },
        conteos() { return llamar('GET', '/conteos'); }   // para comparar contra Supabase durante la migración
    };
})();
