// Demanda · SEO · Oportunidades de todo el año (Search Console): cálculo por consulta con el año completo.
// Entrega 1: «Cayendo», «CTR bajo para su posición» y «Escalar a posición 1–3». Cada consulta aparece en UNA sola sección
// (en este orden), así los mismos clics no se cuentan dos veces. Las consultas de marca no entran: son para defender, no para optimizar.
// Real = clics, impresiones y posición tal como vienen de Search Console. Estimado = clics por recuperar y techos, que usan el CTR que el
// propio sitio logra en cada posición (curva sin marca, que nunca sube al alejarse de la posición 1).
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.DemandaSEOAnual = fabrica(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const CFG_DEF = { marca: [], minImpr: 20000, minPerdidos: 300, minTecho: 200, ctrRel: 0.6, caida: 0.3, minCaidaMes: 30, minCurva: 20000, minImpr1p: 10000, minTecho1p: 30, minClicsDef: 2000, minEmerge: 5000, emergeRel: 0.25, minTemaN: 5, minTemaClics: 1000 };
    const sinAc = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const ORDEN = ['cae', 'ctr', 'top3', 'p1', 'def', 'nue'], TITULO = { cae: 'Cayendo', ctr: 'CTR bajo para su posición', top3: 'Escalar a posición 1–3', p1: 'Subir a primera página', def: 'Defender', nue: 'Demanda emergente' };
    const STOP = new Set('de del la las el los en para por con sin y o a al un una que como cual donde cuanto cuesta precio precios comprar compra costo costos farmacia farmacias online linea mexico cdmx cerca near me pharmacy generico generica similar mg ml tabletas tableta capsulas capsula pastillas pastilla inyeccion jarabe crema gel solucion sobres dosis presentacion sirve opiniones receta venta'.split(' '));
    const palabras = q => sinAc(q).split(/[^a-z0-9]+/).filter(t => t.length >= 5 && !STOP.has(t) && !/^\d+$/.test(t)), raiz = t => t.replace(/(es|as|os|s|a|o)$/, '');
    const num = v => Math.round(v).toLocaleString('es-MX');

    // CTR esperado por posición entera (1–20): clics ÷ impresiones de las consultas que no son de marca en esa posición. Con pocas
    // impresiones en una posición hereda la anterior, y nunca sube al alejarse de la posición 1.
    function curva(filas, minCurva) {
        const a = Array.from({ length: 21 }, () => ({ c: 0, i: 0 })); filas.forEach(f => { if (f.marca || !(f.pos > 0)) return; const b = Math.min(20, Math.max(1, Math.round(f.pos))); a[b].c += f.c; a[b].i += f.i; });
        const esp = [null], obs = [null]; let ant = null;
        for (let b = 1; b <= 20; b++) { const ok = a[b].i >= minCurva; let v = ok ? a[b].c / a[b].i : ant; if (v === null) v = 0; if (ant !== null && v > ant) v = ant; esp.push(v); obs.push(ok); ant = v; }
        return { esp, obs };
    }
    const bin = pos => Math.min(20, Math.max(1, Math.round(pos)));

    function analizar(d, cfg) {
        cfg = Object.assign({}, CFG_DEF, cfg || {}); const marca = (cfg.marca || []).map(sinAc).filter(Boolean);
        if (!d || !Array.isArray(d.filas) || !d.filas.length || !d.total) return { hayDatos: false, segmentos: {}, orden: ORDEN, titulos: TITULO };
        const R = d.recientes || 2, P = d.previos || 3, meses = d.total.meses || 0, conBase = meses >= R + P;
        const filas = d.filas.filter(r => r.i > 0).map(r => {
            const pos = r.p / r.i, f = { consulta: r.consulta, c: r.c, i: r.i, pos, ctr: r.c / r.i, marca: marca.some(m => sinAc(r.consulta).includes(m)),
                cmPrev: r.c_p / P, cmRec: r.c_r / R, posPrev: r.i_p > 0 ? r.p_p / r.i_p : null, posRec: r.i_r > 0 ? r.p_r / r.i_r : null, imPrev: r.i_p / P, imRec: r.i_r / R, meses: r.meses };
            return f;
        });
        const cv = curva(filas, cfg.minCurva), esp = b => cv.esp[bin(b)] || 0, e3 = cv.esp[3] || 0;
        const seg = { cae: [], ctr: [], top3: [], p1: [], def: [], nue: [] };
        filas.forEach(f => {
            f.esp = esp(f.pos); f.perdidos = Math.max(0, f.i * (f.esp - f.ctr)); f.techo = (f.pos >= 3.5 && f.pos < 10.5) ? Math.max(0, f.i * (e3 - f.ctr)) : 0;
            f.var = f.cmPrev > 0 ? f.cmRec / f.cmPrev - 1 : null; f.dPos = f.posRec !== null && f.posPrev !== null ? f.posRec - f.posPrev : null; f.dMes = f.cmRec - f.cmPrev;
            if (f.marca) { if (f.pos < 3.5 && f.c >= cfg.minClicsDef) seg.def.push(f); return; }
            if (conBase && f.cmPrev >= cfg.minCaidaMes && f.cmRec <= (1 - cfg.caida) * f.cmPrev) {
                const dp = f.posRec !== null && f.posPrev !== null ? f.posRec - f.posPrev : null;
                f.causa = dp !== null && dp >= 1 ? 'posicion' : 'demanda'; seg.cae.push(f);
            } else if (conBase && f.imRec * R >= cfg.minEmerge && f.imPrev <= cfg.emergeRel * f.imRec) seg.nue.push(f);
            else if (f.i >= cfg.minImpr && f.pos <= 20.5 && f.perdidos >= cfg.minPerdidos && f.ctr < cfg.ctrRel * f.esp) seg.ctr.push(f);
            else if (f.pos >= 3.5 && f.pos < 10.5 && f.i >= cfg.minImpr && f.techo >= cfg.minTecho) {
                f.tendencia = f.cmPrev > 0 ? (f.cmRec > 1.2 * f.cmPrev ? 'alza' : f.cmRec < 0.8 * f.cmPrev ? 'baja' : 'estable') : null; f.pocoClic = f.ctr < 0.0005; seg.top3.push(f);
            } else if (f.pos >= 10.5 && f.pos < 20.5 && f.i >= cfg.minImpr1p && (f.techo1 = Math.max(0, f.i * ((cv.esp[10] || 0) - f.ctr))) >= cfg.minTecho1p) seg.p1.push(f);
            else if (f.pos < 3.5 && f.c >= cfg.minClicsDef) seg.def.push(f);
        });
        const orden = { cae: (a, b) => a.dMes - b.dMes, ctr: (a, b) => b.perdidos - a.perdidos, top3: (a, b) => b.techo - a.techo, p1: (a, b) => b.techo1 - a.techo1, def: (a, b) => b.c - a.c, nue: (a, b) => b.imRec - a.imRec };
        const segmentos = {};
        ORDEN.forEach(k => { const L = seg[k].sort(orden[k]); segmentos[k] = { n: L.length, clics: L.reduce((t, x) => t + x.c, 0), impr: L.reduce((t, x) => t + x.i, 0), filas: L,
            masMes: k === 'cae' ? -L.reduce((t, x) => t + x.dMes, 0) : 0, recuperar: k === 'ctr' ? L.reduce((t, x) => t + x.perdidos, 0) : 0, techo10: k === 'top3' ? L.slice(0, 10).reduce((t, x) => t + x.techo, 0) : 0, techo1: k === 'p1' ? L.reduce((t, x) => t + x.techo1, 0) : 0, recuperarDef: k === 'def' ? L.reduce((t, x) => t + x.perdidos, 0) : 0 }; });
        // Por tema: palabra clave principal de cada consulta sin marca (la más repetida en la lista). Cruza las secciones: no suma.
        const df = new Map(); filas.forEach(f => { if (f.marca) return; f.pal = [...new Set(palabras(f.consulta).map(raiz))]; f.pal.forEach(w => df.set(w, (df.get(w) || 0) + 1)); });
        const T = new Map(); filas.forEach(f => { if (f.marca || !f.pal.length) return; const w = f.pal.slice().sort((a, b) => df.get(b) - df.get(a) || b.length - a.length || (a < b ? -1 : 1))[0], o = T.get(w) || { w, n: 0, c: 0, cp: 0, cr: 0, ip: 0, ir: 0, pp: 0, pr: 0, nom: new Map() };
            o.n++; o.c += f.c; o.cp += f.cmPrev; o.cr += f.cmRec; o.ip += f.imPrev * P; o.ir += f.imRec * R; o.pp += (f.posPrev || 0) * f.imPrev * P; o.pr += (f.posRec || 0) * f.imRec * R; palabras(f.consulta).filter(t => raiz(t) === w).forEach(t => o.nom.set(t, (o.nom.get(t) || 0) + f.c)); T.set(w, o); });
        const temas = [...T.values()].filter(o => o.n >= cfg.minTemaN && o.c >= cfg.minTemaClics).map(o => { const dPos = o.ip > 0 && o.ir > 0 ? o.pr / o.ir - o.pp / o.ip : null, v = o.cp > 0 ? o.cr / o.cp - 1 : null;
            return { tema: [...o.nom.entries()].sort((a, b) => b[1] - a[1])[0][0], n: o.n, c: o.c, cmPrev: o.cp, cmRec: o.cr, var: v, dMes: o.cr - o.cp, posPrev: o.ip > 0 ? o.pp / o.ip : null, posRec: o.ir > 0 ? o.pr / o.ir : null, dPos,
                causa: v === null || !conBase ? null : v <= -0.15 ? (dPos !== null && dPos >= 1 ? 'posicion' : 'demanda') : v >= 0.15 ? 'crece' : 'estable' }; }).sort((a, b) => Math.abs(b.dMes) - Math.abs(a.dMes));
        const sinBase = !conBase ? `Para ver caídas hacen falta al menos ${R + P} meses cargados (hay ${meses}).` : '';
        const cubre = filas.reduce((t, x) => t + x.c, 0) / (d.total.clics || 1);
        return { hayDatos: true, segmentos, temas, orden: ORDEN, titulos: TITULO, curva: cv, sinBase, meses, mesFin: d.mes_fin, recientes: R, previos: P, totalClics: d.total.clics, totalImpr: d.total.impr, consultas: d.total.consultas, cubre,
            lista: filas.length, tope: d.filas.length >= 1 && d.total.consultas > d.filas.length };
    }
    // Datos de ejemplo (modo demostración), con la misma forma que devuelve el Worker.
    function demo(mesFin) {
        const f = (consulta, pos, c, i, rec, prev) => ({ consulta, c, i, p: pos * i, c_r: rec[0], i_r: rec[1], p_r: rec[2] * rec[1], c_p: prev[0], i_p: prev[1], p_p: prev[2] * prev[1], meses: 11 });
        const ctrs = [0, .30, .15, .10, .06, .04, .025, .015, .01], filas = [];
        for (let b = 1; b <= 8; b++) for (let k = 0; k < 3; k++) filas.push(f(`base ${b}.${k}`, b, 8000 * ctrs[b], 8000, [8000 * ctrs[b] * 2 / 11, 8000 * 2 / 11, b], [8000 * ctrs[b] * 3 / 11, 8000 * 3 / 11, b]));
        filas.push(f('protector solar spf 50', 5.4, 800, 90000, [120, 14000, 5.4], [330, 40000, 5.4]), f('crema para rozaduras bebé', 6.8, 1500, 120000, [260, 22000, 6.8], [420, 33000, 6.8]),
            f('paracetamol 500 mg', 6, 2200, 80000, [120, 9000, 8.4], [560, 21000, 5.6]), f('vitamina d3 2000 ui', 6.2, 1900, 60000, [190, 7500, 6.2], [380, 15000, 6.1]),
            f('pañales etapa 3', 7.3, 1200, 150000, [215, 27000, 7.3], [330, 41000, 7.3]), f('suero oral sabor fresa', 8.4, 400, 130000, [80, 24000, 8.4], [120, 36000, 8.4]),
            f('farmacia de turno', 2.4, 3000, 140000, [540, 25000, 2.4], [810, 38000, 2.4]), f('vitamina c efervescente', 14.2, 150, 60000, [50, 10000, 14.2], [75, 15000, 14.2]), f('acme farmacia', 1.1, 9000, 20000, [1500, 3400, 1.1], [2400, 5000, 1.1]),
            f('suplemento de colágeno', 12, 80, 9000, [60, 6500, 12], [20, 1500, 12]), f('vitamina b12 inyectable', 9, 400, 3000, [60, 500, 9], [110, 750, 9]), f('vitamina k2 gotas', 9, 300, 3000, [50, 500, 9], [85, 750, 9]), f('vitaminas para niños', 9, 300, 3000, [45, 500, 9], [90, 750, 9]), f('jarabe para la tos niños', 4.9, 1700, 70000, [330, 12000, 4.9], [500, 18500, 4.9]));
        return { mes_fin: mesFin || '2026-11', recientes: 2, previos: 3, filas, total: { consultas: filas.length * 3, clics: filas.reduce((t, x) => t + x.c, 0) * 2, impr: filas.reduce((t, x) => t + x.i, 0) * 2, posimp: 0, meses: 11 } };
    }
    return { analizar, curva, demo, CFG_DEF, ORDEN, TITULO, num };
});
