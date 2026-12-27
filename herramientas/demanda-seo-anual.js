// Demanda · SEO · Oportunidades de todo el año (Search Console): cálculo por consulta con el año completo.
// Entrega 1: «Cayendo», «CTR bajo para su posición» y «Escalar a posición 1–3». Cada consulta aparece en UNA sola sección
// (en este orden), así los mismos clics no se cuentan dos veces. Las consultas de marca no entran: son para defender, no para optimizar.
// Real = clics, impresiones y posición tal como vienen de Search Console. Estimado = clics por recuperar y techos, que usan el CTR que el
// propio sitio logra en cada posición (curva sin marca, que nunca sube al alejarse de la posición 1).
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.DemandaSEOAnual = fabrica(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const CFG_DEF = { marca: [], minImpr: 20000, minPerdidos: 300, minTecho: 200, ctrRel: 0.6, caida: 0.3, minCaidaMes: 30, minCurva: 20000 };
    const sinAc = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const ORDEN = ['cae', 'ctr', 'top3'], TITULO = { cae: 'Cayendo', ctr: 'CTR bajo para su posición', top3: 'Escalar a posición 1–3' };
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
        const seg = { cae: [], ctr: [], top3: [] };
        filas.forEach(f => {
            f.esp = esp(f.pos); f.perdidos = Math.max(0, f.i * (f.esp - f.ctr)); f.techo = (f.pos >= 3.5 && f.pos < 10.5) ? Math.max(0, f.i * (e3 - f.ctr)) : 0;
            if (f.marca) return;
            if (conBase && f.cmPrev >= cfg.minCaidaMes && f.cmRec <= (1 - cfg.caida) * f.cmPrev) {
                const dp = f.posRec !== null && f.posPrev !== null ? f.posRec - f.posPrev : null;
                f.causa = dp !== null && dp >= 1 ? 'posicion' : 'demanda'; f.dPos = dp; f.dMes = f.cmRec - f.cmPrev; f.var = f.cmRec / f.cmPrev - 1; seg.cae.push(f);
            } else if (f.i >= cfg.minImpr && f.pos <= 20.5 && f.perdidos >= cfg.minPerdidos && f.ctr < cfg.ctrRel * f.esp) seg.ctr.push(f);
            else if (f.pos >= 3.5 && f.pos < 10.5 && f.i >= cfg.minImpr && f.techo >= cfg.minTecho) {
                f.tendencia = f.cmPrev > 0 ? (f.cmRec > 1.2 * f.cmPrev ? 'alza' : f.cmRec < 0.8 * f.cmPrev ? 'baja' : 'estable') : null; f.pocoClic = f.ctr < 0.0005; seg.top3.push(f);
            }
        });
        const orden = { cae: (a, b) => a.dMes - b.dMes, ctr: (a, b) => b.perdidos - a.perdidos, top3: (a, b) => b.techo - a.techo };
        const segmentos = {};
        ORDEN.forEach(k => { const L = seg[k].sort(orden[k]); segmentos[k] = { n: L.length, clics: L.reduce((t, x) => t + x.c, 0), impr: L.reduce((t, x) => t + x.i, 0), filas: L,
            masMes: k === 'cae' ? -L.reduce((t, x) => t + x.dMes, 0) : 0, recuperar: k === 'ctr' ? L.reduce((t, x) => t + x.perdidos, 0) : 0, techo10: k === 'top3' ? L.slice(0, 10).reduce((t, x) => t + x.techo, 0) : 0 }; });
        const sinBase = !conBase ? `Para ver caídas hacen falta al menos ${R + P} meses cargados (hay ${meses}).` : '';
        const cubre = filas.reduce((t, x) => t + x.c, 0) / (d.total.clics || 1);
        return { hayDatos: true, segmentos, orden: ORDEN, titulos: TITULO, curva: cv, sinBase, meses, mesFin: d.mes_fin, recientes: R, previos: P, totalClics: d.total.clics, totalImpr: d.total.impr, consultas: d.total.consultas, cubre,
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
            f('farmacia de turno', 2.4, 3000, 140000, [540, 25000, 2.4], [810, 38000, 2.4]), f('jarabe para la tos niños', 4.9, 1700, 70000, [330, 12000, 4.9], [500, 18500, 4.9]));
        return { mes_fin: mesFin || '2026-11', recientes: 2, previos: 3, filas, total: { consultas: filas.length * 3, clics: filas.reduce((t, x) => t + x.c, 0) * 2, impr: filas.reduce((t, x) => t + x.i, 0) * 2, posimp: 0, meses: 11 } };
    }
    return { analizar, curva, demo, CFG_DEF, ORDEN, TITULO, num };
});
