/* Publica el resumen de una herramienta para «Hoy» y el Centro: guarda sus renglones en config.resumenHoy de su tabla de estado.
   Lo usan Promociones y Calendario (las demás herramientas lo hacen con su propio guardado). Solo escribe si algo cambió o si pasaron más de 6 horas.
   Si la tabla no existe todavía, falla sin romper la herramienta (el llamador lo registra una sola vez). */
(function (root) {
    const hoyIso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const SEIS_HORAS = 6 * 3600e3, MAX = 4, MAX_VIGILAR = 2;
    // Tope por herramienta: 4 renglones y hasta 2 de contexto; conserva desde cuándo está publicado cada uno.
    function preparar(items, prev) {
        const L = Array.isArray(items) ? items : [], base = L.filter(i => i.tipo !== 'vigilar').slice(0, MAX).concat(L.filter(i => i.tipo === 'vigilar').slice(0, MAX_VIGILAR));
        return base.map(it => { const q = prev && Array.isArray(prev.items) ? prev.items.find(z => z.t === it.t) : null; return Object.assign({}, it, { desde: (q && q.desde) || hoyIso() }); });
    }
    async function publicar(o) {
        const { client, tabla, filtro } = o;
        const r = await client.from(tabla).select('*').eq('id', 'principal').maybeSingle(); if (r.error) throw r.error;
        const fila = r.data, prev = fila && fila.config && fila.config.resumenHoy, items = preparar(o.items, prev);
        const igual = !!prev && JSON.stringify(prev.items) === JSON.stringify(items), viejo = !prev || !prev.actualizado || (Date.now() - Date.parse(prev.actualizado)) > SEIS_HORAS;
        if (igual && !viejo) return 'igual';
        const config = Object.assign({}, fila && fila.config, { resumenHoy: { actualizado: new Date().toISOString(), filtro: filtro || '', items } });
        const w = fila ? await client.from(tabla).update({ config, version: (fila.version || 0) + 1, actualizado_en: new Date().toISOString() }).eq('id', 'principal')
            : await client.from(tabla).insert({ id: 'principal', acciones: [], config, version: 1 });
        if (w.error) throw w.error; return 'publicado';
    }
    const API = { publicar, preparar, MAX, MAX_VIGILAR };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PublicarResumen = API;
})(typeof window !== 'undefined' ? window : globalThis);
