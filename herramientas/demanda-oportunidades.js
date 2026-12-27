/* Mapa de oportunidades de Demanda: junta SEO (Google), GA4, ventas y negados por producto.
   Todo se calcula con lo que ya está cargado; si falta una fuente, la fila se calcula con las demás y lo dice. UMD: navegador y Node. */
(function (root, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else root.DemandaOpor = fab(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const CFG_DEF = { minPerdidos: 3, minVis: 200, bajaConv: 0.5, minBase: 20, minVisConf: 50 };
    const TIPOS = {
        abasto: { n: 'Primero Abasto', resp: 'Abasto', base: 'real', color: 'bg-orange-100 text-orange-800 border-orange-300', accion: 'Pedir o cubrir las sucursales con patrón antes de traer más tráfico.' },
        capitalizar: { n: 'Capitalizar ya', resp: 'SEO / Contenido', base: 'estimado', color: 'bg-rose-100 text-rose-700 border-rose-200', accion: 'Mejorar título, descripción y contenido de la ficha para recuperar los clics que hoy se pierden en Google.' },
        interes: { n: 'Interés sin compra', resp: 'Comercial', base: 'proyectado', color: 'bg-violet-100 text-violet-700 border-violet-200', accion: 'Revisar ficha, precio y disponibilidad: lo ven mucho y lo compran menos que el resto.' }
    };
    const ORDEN = ['abasto', 'capitalizar', 'interes'];
    const cfgDe = c => Object.assign({}, CFG_DEF, c || {});
    const mediana = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
    const razon = (a, b) => b > 0 ? a / b - 1 : null;

    // E: { seo: análisis de DemandaSEO (con f.skus) | null, prod: [{sku,n,cat,uAct,uPrev,vAct,vPrev}] | null, ga4: [{sku,n,visAct,visPrev,carAct,compAct}] | null, neg: lista de serieNegados | null, semanas: semanas de la ventana }
    function analizar(E, cfgIn) {
        const cfg = cfgDe(cfgIn), sem = Math.max(1, E.semanas || 4), M = new Map();
        const get = (sku, n) => { let o = M.get(sku); if (!o) { o = { sku, n: n || sku, cat: '', seoPerd: 0, seoImpr: 0, seoClics: 0, consultas: [], vis: null, visVar: null, conv: null, uAct: null, uVar: null, ticket: null, neg: null }; M.set(sku, o); } if (n && (!o.n || o.n === sku)) o.n = n; return o; };
        (E.prod || []).forEach(x => { const o = get(x.sku, x.n); o.cat = x.cat || o.cat; o.uAct = x.uAct; o.uVar = razon(x.uAct, x.uPrev); o.ticket = x.uAct > 0 && x.vAct > 0 ? x.vAct / x.uAct : null; });
        (E.ga4 || []).forEach(x => { const o = get(x.sku, x.n); o.vis = x.visAct; o.visVar = razon(x.visAct, x.visPrev); o.conv = x.visAct >= cfg.minVisConf ? x.compAct / x.visAct : null; });
        (E.neg || []).forEach(x => { const o = get(x.sku, x.n); o.neg = { pri: x.pri, sem: x.sem, aCubrir: x.aCubrir || 0, mo: x.moCub > 0 ? x.moCub : null, pz: x.pzSem || 0 }; });
        if (E.seo && E.seo.filas) E.seo.filas.forEach(f => {
            if (!f.skus || !f.skus.length || f.cruce !== 'ok' || !['ya', 'abasto'].includes(f.grupo)) return;   // consultas generales o sin producto no se reparten
            f.skus.forEach(sku => { const o = get(sku); o.seoPerd += (f.perdidos || 0) / f.skus.length; o.seoImpr += (f.impr || 0) / f.skus.length; o.seoClics += (f.clics || 0) / f.skus.length; if (o.consultas.length < 3) o.consultas.push(f.consulta); });
        });
        const convs = [...M.values()].filter(o => o.vis !== null && o.vis >= cfg.minVis && o.conv !== null).map(o => o.conv), base = convs.length >= cfg.minBase ? mediana(convs) : null;
        const filas = [];
        M.forEach(o => {
            let tipo = null, dinero = null, por = '';
            if (o.neg && o.neg.pri === 'a') { tipo = 'abasto'; dinero = o.neg.mo; por = `Se niega con patrón en ${o.neg.sem} de las últimas semanas${o.neg.aCubrir ? ': cubrir ' + Math.round(o.neg.aCubrir) + ' pzs por semana' : ''}.${o.seoPerd >= cfg.minPerdidos ? ' Además Google ya le trae demanda: no empujar SEO hasta que haya producto.' : ''}`; }
            else if (o.seoPerd >= cfg.minPerdidos && !(o.neg && o.neg.pri === 'm')) { tipo = 'capitalizar'; if (o.conv !== null && o.ticket !== null) dinero = o.seoPerd * o.conv * o.ticket; por = `Pierde ≈ ${Math.round(o.seoPerd)} clics por semana en Google (consultas: ${o.consultas.join(', ')}).${dinero === null ? ' Sin conversión o ticket suficientes para estimar pesos.' : ''}`; }
            else if (base !== null && o.vis !== null && o.vis >= cfg.minVis && o.conv !== null && o.conv < base * cfg.bajaConv && !(o.neg && (o.neg.pri === 'a' || o.neg.pri === 'm'))) { tipo = 'interes'; if (o.ticket !== null) dinero = o.vis * (base - o.conv) * o.ticket / sem; por = `${Math.round(o.vis).toLocaleString('es-MX')} vistas y convierte ${(o.conv * 100).toFixed(1)} % contra ${(base * 100).toFixed(1)} % típico.${dinero === null ? ' Sin ticket para estimar pesos.' : ''}`; }
            if (tipo) filas.push(Object.assign(o, { tipo, dinero, por, resp: TIPOS[tipo].resp }));
        });
        filas.sort((a, b) => ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo) || (b.dinero === null) - (a.dinero === null) || (b.dinero || 0) - (a.dinero || 0) || (b.seoPerd - a.seoPerd) || ((b.vis || 0) - (a.vis || 0)));
        const resumen = {}; ORDEN.forEach(t => { const L = filas.filter(f => f.tipo === t); resumen[t] = { n: L.length, dinero: L.reduce((x, f) => x + (f.dinero || 0), 0), sinDinero: L.filter(f => f.dinero === null).length, base: TIPOS[t].base }; });
        const fuentes = { seo: !!(E.seo && E.seo.hayDatos && E.seo.conCruce), ga4: !!(E.ga4 && E.ga4.length), ventas: !!(E.prod && E.prod.length), negados: !!(E.neg && E.neg.length) };
        const lect = [];
        if (resumen.abasto.n) lect.push(`${resumen.abasto.n} producto${resumen.abasto.n === 1 ? '' : 's'} para pedir primero a Abasto${resumen.abasto.dinero ? ' (' + fm(resumen.abasto.dinero) + ' por semana negados, real)' : ''}`);
        if (resumen.capitalizar.n) lect.push(`${resumen.capitalizar.n} para capitalizar ya en Google${resumen.capitalizar.dinero ? ' (≈ ' + fm(resumen.capitalizar.dinero) + ' por semana, estimado)' : ''}`);
        if (resumen.interes.n) lect.push(`${resumen.interes.n} con interés sin compra${resumen.interes.dinero ? ' (≈ ' + fm(resumen.interes.dinero) + ' por semana, proyectado)' : ''}`);
        return { cfg, filas, resumen, fuentes, baseConv: base, nBase: convs.length, lectura: lect.length ? 'Hay ' + lect.join('; ') + '.' : '', hayDatos: filas.length > 0, faltan: Object.keys(fuentes).filter(k => !fuentes[k]) };
    }
    function fm(v) { return '$' + Math.round(v).toLocaleString('es-MX'); }
    return { analizar, TIPOS, ORDEN, CFG_DEF };
});
