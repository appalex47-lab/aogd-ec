/* Mapa de oportunidades de Demanda: junta SEO (Google), búsquedas del sitio, GA4, ventas y negados.
   Todo se calcula con lo que ya está cargado; si falta una fuente, la fila se calcula con las demás y lo dice. UMD: navegador y Node. */
(function (root, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else root.DemandaOpor = fab(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const CFG_DEF = { minPerdidos: 3, minVis: 200, bajaConv: 0.5, minBase: 20, minVisConf: 50, minEmerImpr: 50, minCatImpr: 50, minCatBusq: 5, minUnidEstrella: 5, minBaseEstrella: 20 };
    const TIPOS = {
        abasto: { n: 'Primero Abasto', resp: 'Abasto', base: 'real', color: 'bg-orange-100 text-orange-800 border-orange-300', accion: 'Pedir o cubrir las sucursales con patrón antes de traer más tráfico.' },
        capitalizar: { n: 'Capitalizar ya', resp: 'SEO / Contenido', base: 'estimado', color: 'bg-rose-100 text-rose-700 border-rose-200', accion: 'Mejorar título, descripción y contenido de la ficha para recuperar los clics que hoy se pierden en Google.' },
        emergente: { n: 'Demanda emergente', resp: 'SEO / Contenido', base: 'proyectado', color: 'bg-sky-100 text-sky-700 border-sky-200', accion: 'Crear o reforzar una página que cubra este tema: Google ya lo busca cada vez más y hoy ninguna página lo atiende bien.' },
        catalogo: { n: 'Catálogo faltante', resp: 'Comercial', base: 'proyectado', color: 'bg-teal-100 text-teal-800 border-teal-200', accion: 'Pedir a Catálogo el alta del producto o un sinónimo: se busca y no hay resultado ni producto que lo cubra.' },
        interes: { n: 'Interés sin compra', resp: 'Comercial', base: 'proyectado', color: 'bg-violet-100 text-violet-700 border-violet-200', accion: 'Revisar ficha, precio y disponibilidad: lo ven mucho y lo compran menos que el resto.' },
        estrella: { n: 'Estrella sin visibilidad', resp: 'SEO / Contenido', base: 'proyectado', color: 'bg-amber-100 text-amber-800 border-amber-300', accion: 'Darle visibilidad: vende bien y casi no aparece en Google. Revisar título, contenido, enlaces internos y su lugar en el sitio.' }
    };
    const ORDEN = ['abasto', 'capitalizar', 'emergente', 'catalogo', 'interes', 'estrella'];
    const cfgDe = c => Object.assign({}, CFG_DEF, c || {});
    const mediana = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
    const razon = (a, b) => b > 0 ? a / b - 1 : null;
    // Llave de un término de búsqueda: sin acentos ni mayúsculas, coma decimal igual a punto, sin signos y con las palabras en orden. «Wegovy 0,25» y «wegovy 0.25» son el mismo.
    const llaveTermino = t => { const x = String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9.]+/g, ' ').split(' ').map(w => w.replace(/^\.+|\.+$/g, '')).filter(Boolean); return [...new Set(x)].sort().join(' '); };
    const fm = v => '$' + Math.round(v).toLocaleString('es-MX');

    // E: { seo: análisis de DemandaSEO (con f.skus) | null, prod, ga4, neg, busq: filas de analisisBusquedas (t, v, sr, pct, tipo, nVar) | null, semanas }
    function analizar(E, cfgIn) {
        const cfg = cfgDe(cfgIn), sem = Math.max(1, E.semanas || 4), M = new Map();
        const get = (sku, n) => { let o = M.get(sku); if (!o) { o = { sku, n: n || sku, cat: '', kind: 'producto', seoPerd: 0, seoImpr: 0, seoClics: 0, seoTot: 0, seoClicsTot: 0, consultas: [], vis: null, visVar: null, conv: null, uAct: null, uVar: null, vAct: null, ticket: null, neg: null }; M.set(sku, o); } if (n && (!o.n || o.n === sku)) o.n = n; return o; };
        (E.prod || []).forEach(x => { const o = get(x.sku, x.n); o.cat = x.cat || o.cat; o.uAct = x.uAct; o.vAct = x.vAct; o.uVar = razon(x.uAct, x.uPrev); o.ticket = x.uAct > 0 && x.vAct > 0 ? x.vAct / x.uAct : null; });
        (E.ga4 || []).forEach(x => { const o = get(x.sku, x.n); o.vis = x.visAct; o.visVar = razon(x.visAct, x.visPrev); o.conv = x.visAct >= cfg.minVisConf ? x.compAct / x.visAct : null; });
        (E.neg || []).forEach(x => { const o = get(x.sku, x.n); o.neg = { pri: x.pri, sem: x.sem, aCubrir: x.aCubrir || 0, mo: x.moCub > 0 ? x.moCub : null, pz: x.pzSem || 0 }; });
        const SF = (E.seo && E.seo.filas) || [];
        SF.forEach(f => {
            if (!f.skus || !f.skus.length || f.cruce !== 'ok') return;   // consultas generales o sin producto no se reparten
            f.skus.forEach(sku => { const o = get(sku); o.seoTot += (f.impr || 0) / f.skus.length; o.seoClicsTot += (f.clics || 0) / f.skus.length; });
            if (!['ya', 'abasto'].includes(f.grupo)) return;
            f.skus.forEach(sku => { const o = get(sku); o.seoPerd += (f.perdidos || 0) / f.skus.length; o.seoImpr += (f.impr || 0) / f.skus.length; o.seoClics += (f.clics || 0) / f.skus.length; if (o.consultas.length < 3) o.consultas.push(f.consulta); });
        });
        const prods = [...M.values()];
        const convs = prods.filter(o => o.vis !== null && o.vis >= cfg.minVis && o.conv !== null).map(o => o.conv), base = convs.length >= cfg.minBase ? mediana(convs) : null;
        const ticketTip = mediana(prods.filter(o => o.ticket !== null).map(o => o.ticket));
        // CTR de referencia para demanda que hoy no recibe clics: el observado en la primera página (posiciones 5–10) en la curva propia del sitio
        let ctrRef = null; const esp = E.seo && E.seo.curva && E.seo.curva.esp; if (esp) { const v = esp.slice(5, 11).filter(x => x !== null && x > 0); if (v.length) ctrRef = mediana(v); }
        const pesos = clicsSem => base !== null && ticketTip !== null && ctrRef !== null ? clicsSem * base * ticketTip : null;
        // Métricas actuales de cualquier tema (aunque ya no sea oportunidad), para medir el antes y el después
        const TM = new Map(), tm = k => { let o = TM.get(k); if (!o) { o = { impr: 0, clics: 0, busq: 0, busqSin: 0, sitio: false }; TM.set(k, o); } return o; };
        SF.forEach(f => { const k = llaveTermino(f.consulta); if (!k) return; const o = tm(k); o.impr += f.impr || 0; o.clics += f.clics || 0; if (!E.busq) { o.busq = Math.max(o.busq, f.busqSitio || 0); o.busqSin = Math.max(o.busqSin, f.busqSin || 0); } });
        (E.busq || []).forEach(b => { const k = llaveTermino(b.t); if (!k) return; const o = tm(k); o.busq += b.v / sem; o.busqSin += b.sr / sem; o.sitio = true; });
        const filas = [];
        M.forEach(o => {
            let tipo = null, dinero = null, por = '';
            if (o.neg && o.neg.pri === 'a') { tipo = 'abasto'; dinero = o.neg.mo; por = `Se niega con patrón en ${o.neg.sem} de las últimas semanas${o.neg.aCubrir ? ': cubrir ' + Math.round(o.neg.aCubrir) + ' pzs por semana' : ''}.${o.seoPerd >= cfg.minPerdidos ? ' Además Google ya le trae demanda: no empujar SEO hasta que haya producto.' : ''}`; }
            else if (o.seoPerd >= cfg.minPerdidos && !(o.neg && o.neg.pri === 'm')) { tipo = 'capitalizar'; if (o.conv !== null && o.ticket !== null) dinero = o.seoPerd * o.conv * o.ticket; por = `Pierde ≈ ${Math.round(o.seoPerd)} clics por semana en Google (consultas: ${o.consultas.join(', ')}).${dinero === null ? ' Sin conversión o ticket suficientes para estimar pesos.' : ''}`; }
            else if (base !== null && o.vis !== null && o.vis >= cfg.minVis && o.conv !== null && o.conv < base * cfg.bajaConv && !(o.neg && (o.neg.pri === 'a' || o.neg.pri === 'm'))) { tipo = 'interes'; if (o.ticket !== null) dinero = o.vis * (base - o.conv) * o.ticket / sem; por = `${Math.round(o.vis).toLocaleString('es-MX')} vistas y convierte ${(o.conv * 100).toFixed(1)} % contra ${(base * 100).toFixed(1)} % típico.${dinero === null ? ' Sin ticket para estimar pesos.' : ''}`; }
            if (tipo) filas.push(Object.assign(o, { tipo, dinero, por, resp: TIPOS[tipo].resp }));
        });
        // Estrella sin visibilidad: de lo que más vende (no en las demás listas), el que menos aparece en Google frente a los demás con venta
        if (E.seo && E.seo.hayDatos && E.seo.conCruce) {
            const usados = new Set(filas.map(f => f.sku)), conVenta = prods.filter(o => o.uAct >= cfg.minUnidEstrella && o.vAct > 0 && o.kind === 'producto');
            if (conVenta.length >= cfg.minBaseEstrella) {
                const vs = conVenta.map(o => o.vAct).sort((a, b) => a - b), p75 = vs[Math.floor(vs.length * 0.75)], medImpr = mediana(conVenta.map(o => o.seoTot));
                if (medImpr > 0) conVenta.forEach(o => {
                    if (usados.has(o.sku) || o.vAct < p75 || o.seoTot >= medImpr * 0.25 || (o.neg && (o.neg.pri === 'a' || o.neg.pri === 'm'))) return;
                    const brecha = medImpr - o.seoTot, clics = E.seo.kpi && E.seo.kpi.act && E.seo.kpi.act.ctr ? brecha * E.seo.kpi.act.ctr : null, dinero = clics !== null && o.conv !== null && o.ticket !== null ? clics * o.conv * o.ticket : null;
                    filas.push(Object.assign(o, { tipo: 'estrella', dinero, resp: TIPOS.estrella.resp, por: `Está entre lo que más vende (${Math.round(o.uAct)} unidades) y Google le muestra ${Math.round(o.seoTot)} impresiones por semana, contra ${Math.round(medImpr)} de un producto típico con venta. También puede ser que sus consultas no coincidan con su nombre.${dinero === null ? ' Sin conversión o ticket para estimar pesos.' : ''}` }));
                });
            }
        }
        // Temas (sin producto): demanda emergente y catálogo faltante
        const temas = new Map(), tema = (k, n) => { let o = temas.get(k); if (!o) { o = { sku: 'tema:' + k, n, cat: '', kind: 'tema', seoImpr: 0, busq: 0, busqSin: 0, vis: null, visVar: null, uAct: null, uVar: null, neg: null, consultas: [], g: null, cruceSin: false, emergente: false, catSitio: false }; temas.set(k, o); } return o; };
        SF.forEach(f => {
            if (f.marca) return; const k = llaveTermino(f.consulta); if (!k) return;
            if (f.grupo === 'emergente' && f.cruce !== 'sin' && (f.impr || 0) >= cfg.minEmerImpr) { const o = tema(k, f.consulta); o.emergente = true; o.seoImpr += f.impr || 0; o.busq += f.busqSitio || 0; o.consultas.push(f.consulta); o.por0 = f.por; }
            else if (f.cruce === 'sin' && (f.impr || 0) >= cfg.minCatImpr && f.grupo !== 'defender') { const o = tema(k, f.consulta); o.cruceSin = true; o.seoImpr += f.impr || 0; o.busq += f.busqSitio || 0; o.busqSin += f.busqSin || 0; o.consultas.push(f.consulta); }
        });
        (E.busq || []).forEach(b => { if (b.tipo !== 'catalogo' || (b.sr / sem) < cfg.minCatBusq) return; const k = llaveTermino(b.t); if (!k) return; const o = tema(k, b.t); o.catSitio = true; o.busqSin += b.sr / sem; o.busq = Math.max(o.busq, b.v / sem); o.nVar = b.nVar || 1; });
        temas.forEach(o => {
            if (o.catSitio || o.cruceSin) {
                const clics = (o.busqSin || 0) + (o.seoImpr && ctrRef !== null ? o.seoImpr * ctrRef : 0), dinero = base !== null && ticketTip !== null && clics > 0 && (o.catSitio || ctrRef !== null) ? clics * base * ticketTip : null;
                const partes = []; if (o.catSitio) partes.push(`${Math.round(o.busqSin)} búsquedas por semana sin resultado en el sitio`); if (o.cruceSin) partes.push(`${Math.round(o.seoImpr)} impresiones por semana en Google sin ningún producto que coincida`);
                filas.push(Object.assign(o, { tipo: 'catalogo', dinero, resp: TIPOS.catalogo.resp, por: `${partes.join(' y ')}.${dinero === null ? ' Sin conversión o ticket típicos para estimar pesos.' : ' Pesos suponiendo que convertiría como una ficha típica.'}${o.nVar > 1 ? ` Agrupa ${o.nVar} variantes de escritura.` : ''}` }));
            } else if (o.emergente) {
                const clics = ctrRef !== null ? o.seoImpr * ctrRef : null, dinero = clics !== null ? pesos(clics) : null;
                filas.push(Object.assign(o, { tipo: 'emergente', dinero, resp: TIPOS.emergente.resp, por: `${o.por0 || 'La demanda sube y ninguna página la cubre bien.'}${o.busq > 0 ? ' También se busca en el sitio (' + Math.round(o.busq) + ' por semana).' : ''}${dinero === null ? ' Sin conversión o ticket típicos para estimar pesos.' : ' Pesos suponiendo que llegaría a la primera página y convertiría como una ficha típica.'}` }));
            }
        });
        filas.sort((a, b) => ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo) || (b.dinero === null) - (a.dinero === null) || (b.dinero || 0) - (a.dinero || 0) || ((b.seoPerd || 0) - (a.seoPerd || 0)) || ((b.seoImpr || 0) - (a.seoImpr || 0)) || ((b.vis || 0) - (a.vis || 0)));
        const resumen = {}; ORDEN.forEach(t => { const L = filas.filter(f => f.tipo === t); resumen[t] = { n: L.length, dinero: L.reduce((x, f) => x + (f.dinero || 0), 0), sinDinero: L.filter(f => f.dinero === null).length, base: TIPOS[t].base }; });
        const fuentes = { seo: !!(E.seo && E.seo.hayDatos && E.seo.conCruce), ga4: !!(E.ga4 && E.ga4.length), ventas: !!(E.prod && E.prod.length), negados: !!(E.neg && E.neg.length), busquedas: !!(E.busq && E.busq.length) };
        const lect = [], pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
        if (resumen.abasto.n) lect.push(`${pl(resumen.abasto.n, 'producto', 'productos')} para pedir primero a Abasto${resumen.abasto.dinero ? ' (' + fm(resumen.abasto.dinero) + ' por semana negados, real)' : ''}`);
        if (resumen.capitalizar.n) lect.push(`${pl(resumen.capitalizar.n, 'para', 'para')} capitalizar ya en Google${resumen.capitalizar.dinero ? ' (≈ ' + fm(resumen.capitalizar.dinero) + ' por semana, estimado)' : ''}`);
        if (resumen.emergente.n) lect.push(`${pl(resumen.emergente.n, 'tema emergente', 'temas emergentes')} sin página que los cubra${resumen.emergente.dinero ? ' (≈ ' + fm(resumen.emergente.dinero) + ' por semana, proyectado)' : ''}`);
        if (resumen.catalogo.n) lect.push(`${pl(resumen.catalogo.n, 'búsqueda', 'búsquedas')} sin producto en catálogo${resumen.catalogo.dinero ? ' (≈ ' + fm(resumen.catalogo.dinero) + ' por semana, proyectado)' : ''}`);
        if (resumen.interes.n) lect.push(`${pl(resumen.interes.n, 'producto', 'productos')} con interés sin compra${resumen.interes.dinero ? ' (≈ ' + fm(resumen.interes.dinero) + ' por semana, proyectado)' : ''}`);
        if (resumen.estrella.n) lect.push(`${pl(resumen.estrella.n, 'estrella', 'estrellas')} sin visibilidad en Google${resumen.estrella.dinero ? ' (≈ ' + fm(resumen.estrella.dinero) + ' por semana, proyectado)' : ''}`);
        const entidad = sku => String(sku).startsWith('tema:') ? (TM.get(String(sku).slice(5)) || null) : (M.get(sku) || null);
        const metricaDe = ref => { const m = /^opo:([a-z]+):(.+)$/.exec(ref || ''); if (!m) return null; const e = entidad(m[2]); return e ? metricas(m[1], e, m[2].startsWith('tema:')) : null; };
        return { cfg, filas, resumen, fuentes, metricaDe, metricasDe: o => metricaDe('opo:' + o.tipo + ':' + o.sku), baseConv: base, nBase: convs.length, ticketTip, ctrRef, lectura: lect.length ? 'Hay ' + lect.join('; ') + '.' : '', hayDatos: filas.length > 0, faltan: Object.keys(fuentes).filter(k => !fuentes[k]) };
    }
    // Lo que se mide de cada tipo, antes y después de una acción. El primero es el principal; mejor = hacia dónde es mejor.
    const DEFS = {
        abasto: [{ k: 'pz', nombre: 'Piezas negadas por semana', mejor: 'bajo', fmt: 'n' }, { k: 'mo', nombre: 'Monto negado por semana', mejor: 'bajo', fmt: 'm' }],
        capitalizar: [{ k: 'perd', nombre: 'Clics perdidos por semana (estimado)', mejor: 'bajo', fmt: 'n' }, { k: 'clics', nombre: 'Clics de Google por semana', mejor: 'alto', fmt: 'n' }],
        emergente: [{ k: 'clics', nombre: 'Clics de Google por semana', mejor: 'alto', fmt: 'n' }, { k: 'impr', nombre: 'Impresiones por semana', mejor: 'alto', fmt: 'n' }],
        catalogo: [{ k: 'sr', nombre: 'Búsquedas sin resultado por semana', mejor: 'bajo', fmt: 'n' }, { k: 'busq', nombre: 'Búsquedas del sitio por semana', mejor: 'alto', fmt: 'n' }],
        interes: [{ k: 'conv', nombre: 'Conversión de la ficha', mejor: 'alto', fmt: 'pct', tol: 0.002 }, { k: 'vis', nombre: 'Vistas', mejor: 'alto', fmt: 'n' }],
        estrella: [{ k: 'clics', nombre: 'Clics de Google por semana', mejor: 'alto', fmt: 'n' }, { k: 'impr', nombre: 'Impresiones por semana', mejor: 'alto', fmt: 'n' }]
    };
    function metricas(tipo, e, esTema) {
        if (!e) return null;
        switch (tipo) {
            case 'abasto': return { pz: e.neg ? e.neg.pz : 0, mo: e.neg && e.neg.mo ? e.neg.mo : 0 };
            case 'capitalizar': return { perd: e.seoPerd, clics: e.seoClicsTot };
            case 'interes': return { conv: e.conv, vis: e.vis };
            case 'estrella': return { impr: e.seoTot, clics: e.seoClicsTot };
            case 'emergente': return esTema ? { clics: e.clics, impr: e.impr } : null;
            case 'catalogo': return esTema ? { sr: e.busqSin, busq: e.busq } : null;
        }
        return null;
    }
    return { analizar, TIPOS, ORDEN, CFG_DEF, DEFS, llaveTermino };
});
