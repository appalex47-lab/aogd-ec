// Demanda · SEO · Oportunidades de todo el año (Search Console): cálculo por consulta con el año completo.
// Entrega 1: «Cayendo», «CTR bajo para su posición» y «Escalar a posición 1–3». Cada consulta aparece en UNA sola sección
// (en este orden), así los mismos clics no se cuentan dos veces. Las consultas de marca no entran: son para defender, no para optimizar.
// Real = clics, impresiones y posición tal como vienen de Search Console. Estimado = clics por recuperar y techos, que usan el CTR que el
// propio sitio logra en cada posición (curva sin marca, que nunca sube al alejarse de la posición 1).
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.DemandaSEOAnual = fabrica(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const CFG_DEF = { marca: [], minImpr: 20000, minPerdidos: 300, minTecho: 200, ctrRel: 0.6, caida: 0.3, minCaidaMes: 30, minCurva: 20000, minImpr1p: 10000, minTecho1p: 30, minClicsDef: 2000, minEmerge: 5000, emergeRel: 0.25, minTemaN: 5, minTemaClics: 1000 };
    const sinAc = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const ORDEN = ['cae', 'ctr', 'top3', 'p1', 'def', 'nue', 'aba'], TITULO = { aba: 'Primero Abasto', cae: 'Cayendo', ctr: 'CTR bajo para su posición', top3: 'Escalar a posición 1–3', p1: 'Subir a primera página', def: 'Defender', nue: 'Demanda emergente' };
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
        const excl = new Set((cfg.excluir || []).map(sinAc)), filas = d.filas.filter(r => r.i > 0 && !excl.has(sinAc(r.consulta))).map(r => {
            const pos = r.p / r.i, f = { consulta: r.consulta, pagina: r.pagina || null, pagPct: r.pag_pct === undefined ? null : r.pag_pct, c: r.c, i: r.i, pos, ctr: r.c / r.i, marca: marca.some(m => sinAc(r.consulta).includes(m)),
                cmPrev: r.c_p / P, cmRec: r.c_r / R, posPrev: r.i_p > 0 ? r.p_p / r.i_p : null, posRec: r.i_r > 0 ? r.p_r / r.i_r : null, imPrev: r.i_p / P, imRec: r.i_r / R, meses: r.meses };
            return f;
        });
        const cv = curva(filas, cfg.minCurva), esp = b => cv.esp[bin(b)] || 0, e3 = cv.esp[3] || 0;
        const seg = { cae: [], ctr: [], top3: [], p1: [], def: [], nue: [], aba: [] };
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
        // Cruce con productos (opcional, cfg.cruce): si TODOS los productos de la consulta se niegan con constancia, primero Abasto y después optimizar.
        const conCruce = typeof cfg.cruce === 'function';
        if (conCruce) ['nue', 'ctr', 'top3', 'p1'].forEach(k => { seg[k] = seg[k].filter(f => { const x = f.x = cfg.cruce(f.consulta); if (x && x.ok && x.nAlta === x.n) { f.antes = k; f.pot = k === 'ctr' ? f.perdidos : k === 'top3' ? f.techo : k === 'p1' ? f.techo1 : 0; seg.aba.push(f); return false; } return true; }); });
        const orden = { aba: (a, b) => b.pot - a.pot || b.imRec - a.imRec, cae: (a, b) => a.dMes - b.dMes, ctr: (a, b) => b.perdidos - a.perdidos, top3: (a, b) => b.techo - a.techo, p1: (a, b) => b.techo1 - a.techo1, def: (a, b) => b.c - a.c, nue: (a, b) => b.imRec - a.imRec };
        const segmentos = {};
        ORDEN.forEach(k => { const L = seg[k].sort(orden[k]); segmentos[k] = { n: L.length, clics: L.reduce((t, x) => t + x.c, 0), impr: L.reduce((t, x) => t + x.i, 0), filas: L,
            masMes: k === 'cae' ? -L.reduce((t, x) => t + x.dMes, 0) : 0, recuperar: k === 'ctr' ? L.reduce((t, x) => t + x.perdidos, 0) : 0, techo10: k === 'top3' ? L.slice(0, 10).reduce((t, x) => t + x.techo, 0) : 0, techo1: k === 'p1' ? L.reduce((t, x) => t + x.techo1, 0) : 0, recuperarDef: k === 'def' ? L.reduce((t, x) => t + x.perdidos, 0) : 0, espera: k === 'aba' ? L.reduce((t, x) => t + x.pot, 0) : 0 }; });
        // Por tema: palabra clave principal de cada consulta sin marca (la más repetida en la lista). Cruza las secciones: no suma.
        const df = new Map(); filas.forEach(f => { if (f.marca) return; f.pal = [...new Set(palabras(f.consulta).map(raiz))]; f.pal.forEach(w => df.set(w, (df.get(w) || 0) + 1)); });
        const temaDe = f => f.pal && f.pal.length ? f.pal.slice().sort((a, b) => df.get(b) - df.get(a) || b.length - a.length || (a < b ? -1 : 1))[0] : null;
        const T = new Map(); filas.forEach(f => { if (f.marca || !f.pal.length) return; const w = temaDe(f), o = T.get(w) || { w, n: 0, c: 0, cp: 0, cr: 0, ip: 0, ir: 0, pp: 0, pr: 0, nom: new Map() };
            o.n++; o.c += f.c; o.cp += f.cmPrev; o.cr += f.cmRec; o.ip += f.imPrev * P; o.ir += f.imRec * R; o.pp += (f.posPrev || 0) * f.imPrev * P; o.pr += (f.posRec || 0) * f.imRec * R; palabras(f.consulta).filter(t => raiz(t) === w).forEach(t => o.nom.set(t, (o.nom.get(t) || 0) + f.c)); T.set(w, o); });
        const temas = [...T.values()].filter(o => o.n >= cfg.minTemaN && o.c >= cfg.minTemaClics).map(o => { const dPos = o.ip > 0 && o.ir > 0 ? o.pr / o.ir - o.pp / o.ip : null, v = o.cp > 0 ? o.cr / o.cp - 1 : null;
            return { w: o.w, tema: [...o.nom.entries()].sort((a, b) => b[1] - a[1])[0][0], n: o.n, c: o.c, cmPrev: o.cp, cmRec: o.cr, var: v, dMes: o.cr - o.cp, posPrev: o.ip > 0 ? o.pp / o.ip : null, posRec: o.ir > 0 ? o.pr / o.ir : null, dPos,
                causa: v === null || !conBase ? null : v <= -0.15 ? (dPos !== null && dPos >= 1 ? 'posicion' : 'demanda') : v >= 0.15 ? 'crece' : 'estable' }; }).sort((a, b) => Math.abs(b.dMes) - Math.abs(a.dMes));
        const sinBase = !conBase ? `Para ver caídas hacen falta al menos ${R + P} meses cargados (hay ${meses}).` : '';
        const cubre = filas.reduce((t, x) => t + x.c, 0) / (d.total.clics || 1);
        const wTemas = new Set(temas.map(x => x.w)); filas.forEach(f => { f.temaW = f.marca ? null : temaDe(f); if (!wTemas.has(f.temaW)) f.temaW = null; });
        const out = { hayDatos: true, segmentos, temas, conCruce, orden: conCruce ? ORDEN : ORDEN.filter(k => k !== 'aba'), titulos: TITULO, curva: cv, sinBase, meses, mesFin: d.mes_fin, recientes: R, previos: P, totalClics: d.total.clics, totalImpr: d.total.impr, consultas: d.total.consultas, cubre,
            lista: filas.length, tope: d.filas.length >= 1 && d.total.consultas > d.filas.length };
        out.paginas = armarPaginas(out); out.listaPaginas = Object.values(out.paginas).sort((a, b) => b.c - a.c);
        return out;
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
        const PAG = { 'paracetamol 500 mg': 'https://www.ejemplo.com/salud/', 'farmacia de turno': 'https://www.ejemplo.com/salud/', 'vitamina d3 2000 ui': 'https://www.ejemplo.com/salud/', 'pañales etapa 3': 'https://www.ejemplo.com/bebe/', 'crema para rozaduras bebé': 'https://www.ejemplo.com/bebe/' };
        filas.forEach(x => { x.pagina = PAG[x.consulta] || null; });
        return { mes_fin: mesFin || '2026-11', recientes: 2, previos: 3, filas, total: { consultas: filas.length * 3, clics: filas.reduce((t, x) => t + x.c, 0) * 2, impr: filas.reduce((t, x) => t + x.i, 0) * 2, posimp: 0, meses: 11 } };
    }
        // ---- Mazo de acciones: una recomendación lógica por diagnóstico, con quién, cuándo revisar y con qué cifra se cierra ----
    // tipo: 'seo' (la hace SEO), 'catalogo' (no es de SEO: demanda del mercado o del producto), 'vigilar' (sin tarea; solo mirar), 'grupo' (una sola acción para varias).
    // La acción se registra con una clave (ref) para que varias consultas del mismo tema compartan una sola acción.
    const pct = v => (v * 100).toFixed(2) + ' %';
    // Páginas con 2 o más consultas que piden acción de SEO: se atienden juntas, una sola vez.
    function armarPaginas(R) {
        const G = {}; ['cae', 'ctr', 'top3', 'def', 'nue'].forEach(k => R.segmentos[k].filas.forEach(f => { if (!f.pagina) return; const m = mazoBase(k, f, R); if (!m || m.tipo !== 'seo') return;
            const g = G[f.pagina] = G[f.pagina] || { pagina: f.pagina, n: 0, c: 0, cmPrev: 0, cmRec: 0, porSeccion: {}, filas: [] }; g.n++; g.c += f.c; g.cmPrev += f.cmPrev; g.cmRec += f.cmRec; g.porSeccion[k] = (g.porSeccion[k] || 0) + 1; g.filas.push({ k, f }); }));
        Object.keys(G).forEach(u => { if (G[u].n < 2) delete G[u]; }); return G;
    }
    function mazo(k, f, R) {
        const m = mazoBase(k, f, R); if (m && m.tipo === 'seo' && f.pagina && R.paginas && R.paginas[f.pagina]) { const g = R.paginas[f.pagina]; m.ref = 'seoanio:pag:' + f.pagina; m.pagina = { url: f.pagina, n: g.n }; m.texto += ` Esta página tiene ${g.n} consultas con acción: se atienden juntas.`; }
        return m;
    }
    function mazoPagina(g) {
        const n = { cae: 'cayendo', ctr: 'CTR bajo', top3: 'escalar', def: 'defender', nue: 'emergente' }, partes = Object.keys(g.porSeccion).map(k => `${g.porSeccion[k]} ${n[k]}`).join(', ');
        return { tipo: 'seo', quien: 'SEO', dias: 28, ref: 'seoanio:pag:' + g.pagina, base: { clics: g.cmRec }, metrica: 'Clics por mes', texto: `Revisar esta página una sola vez para sus ${g.n} consultas (${partes}): título, descripción, contenido y enlaces.`,
            cierre: 'Cada consulta mejora la cifra con la que se registró', porque: `Sus consultas suman ${Math.round(g.c).toLocaleString('es-MX')} clics al año.` };
    }
    function mazoBase(k, f, R) {
        const nProd = f.x && f.x.n ? (f.x.nNeg > 0 ? ' Parte de sus productos se niega: avisar a Abasto.' : '') : '', esp = f.esp || 0, b = { pos: f.posRec !== null && f.posRec !== undefined ? f.posRec : f.pos, ctr: f.ctr, clics: f.cmRec };
        if (k === 'cae') {
            if (f.causa === 'posicion') return { tipo: 'seo', quien: 'SEO', dias: 28, ref: 'seoanio:cae:' + f.consulta, base: b, metrica: 'Posición de la consulta',
                texto: 'Revisar qué cambió en la página desde el mes de la caída (título, contenido, enlaces, cambios técnicos) y quién la superó en Google.', cierre: f.posPrev !== null ? `Posición ${(f.posPrev + 0.5).toFixed(1)} o mejor` : 'Recupera su posición anterior', porque: `Perdió ${f.dPos.toFixed(1)} posiciones y sus clics bajaron ${Math.abs(Math.round(f.var * 100))} %.` };
            const t = f.temaW ? R.temas.find(x => x.w === f.temaW) : null;
            return { tipo: 'catalogo', quien: 'Catálogo / Comercial', dias: 28, ref: t ? 'seoanio:tema:' + t.w : 'seoanio:cae:' + f.consulta, grupo: t ? t.tema : null, base: b, metrica: 'Clics por mes',
                texto: 'No es tarea de SEO: la posición no cambió y la demanda bajó. Pasar al responsable de catálogo o comercial y vigilar.', cierre: 'una decisión tomada en la revisión mensual', porque: `Sus clics por mes bajaron ${Math.abs(Math.round(f.var * 100))} % con la posición estable.` };
        }
        if (k === 'ctr') return { tipo: 'seo', quien: 'SEO', dias: 28, ref: 'seoanio:ctr:' + f.consulta, base: b, metrica: 'CTR de la consulta',
            texto: 'Si la página responde esa búsqueda: reescribir título y descripción y medirlo 4 semanas. Si no encaja (otra ciudad, otro idioma): descartar.' + nProd, cierre: `CTR de ${pct(0.8 * esp)} o más (80 % de lo esperado)`, nProd, porque: `CTR ${pct(f.ctr)} contra ${pct(esp)} esperado en la posición ${f.pos.toFixed(1)}.`, descartable: true };
        if (k === 'top3') {
            if (f.pocoClic || f.tendencia === 'baja') return { tipo: 'vigilar', quien: 'SEO', dias: 28, ref: 'seoanio:top3:' + f.consulta, base: b, metrica: 'Posición de la consulta', texto: f.pocoClic ? 'Prioridad baja: casi nadie hace clic. Revisar primero si la página responde lo que la gente busca.' : 'Prioridad baja: la demanda baja. No invertir hasta que se estabilice.', cierre: 'Posición 3 o mejor', porque: f.pocoClic ? `CTR de ${pct(f.ctr)}.` : 'La demanda por mes está cayendo.', descartable: true };
            return { tipo: 'seo', quien: 'SEO', dias: 42, ref: 'seoanio:top3:' + f.consulta, base: b, metrica: 'Posición de la consulta', texto: (f.tendencia === 'alza' ? 'Prioridad alta, la demanda sube: reforzar' : 'Reforzar') + ' el contenido y los enlaces internos hacia la página.' + (f.x ? (f.x.n ? (f.x.nNeg > 0 ? nProd : ' Sus productos no se niegan: se puede empujar.') : ' Sin producto identificado por nombre: confirma el inventario.') : ' Antes de empujar tráfico, confirma que el producto tenga inventario.'), cierre: 'Posición 3 o mejor', porque: `Posición ${f.pos.toFixed(1)} con ${Math.round(f.i).toLocaleString('es-MX')} impresiones al año.`, descartable: true };
        }
        if (k === 'p1') return { tipo: 'grupo', quien: 'SEO', dias: 56, ref: 'seoanio:p1', base: b, metrica: 'Consultas en primera página', texto: 'Una sola acción de contenido para todo el grupo (no una por consulta), solo si el techo total lo vale.' + nProd, cierre: 'Las consultas entran a la posición 10', porque: 'El techo por consulta es chico.' };
        if (k === 'def') {
            if (f.marca) return { tipo: 'vigilar', quien: 'SEO', dias: 7, ref: 'seoanio:def:' + f.consulta, base: b, metrica: 'Posición de la consulta', texto: 'Solo vigilar la posición cada semana; avisar si pierde 0.5 posiciones.', cierre: 'Sigue en su posición', porque: 'Consulta de marca.' };
            if (f.perdidos >= 300 && f.ctr < 0.8 * esp) return { tipo: 'seo', quien: 'SEO', dias: 28, ref: 'seoanio:def:' + f.consulta, base: b, metrica: 'CTR de la consulta', texto: 'Probar un título y una descripción nuevos durante 4 semanas: está arriba pero se clica menos de lo que debería.', cierre: `CTR de ${pct(0.9 * esp)} o más`, porque: `≈ ${Math.round(f.perdidos).toLocaleString('es-MX')} clics al año por recuperar (estimado).` };
            return { tipo: 'vigilar', quien: 'SEO', dias: 28, ref: 'seoanio:def:' + f.consulta, base: b, metrica: 'Posición de la consulta', texto: 'Sin tarea: cuidar la posición.', cierre: 'Sigue en su posición', porque: 'Su CTR está en lo esperado.' };
        }
        if (k === 'aba') { const nombres = f.x.prods.map(p => p.n); return { tipo: 'abasto', quien: 'Abasto', dias: 14, ref: 'seoanio:aba:' + nombres.slice().sort().join('|'), unaPor: 'producto', base: {}, metrica: 'Piezas negadas por semana',
            texto: 'Primero Abasto: ' + (nombres.length === 1 ? 'su producto se niega' : 'sus ' + nombres.length + ' productos se niegan') + ' con constancia. Pedir abasto y no empujar tráfico a esta búsqueda hasta que haya inventario.', cierre: 'El producto deja de aparecer en negados con constancia', porque: `Lo que esperaría después: ${f.antes === 'ctr' ? '≈ ' + Math.round(f.pot).toLocaleString('es-MX') + ' clics al año por recuperar' : f.antes === 'top3' ? '≈ +' + Math.round(f.pot).toLocaleString('es-MX') + ' clics al año de techo' : f.antes === 'p1' ? '≈ +' + Math.round(f.pot).toLocaleString('es-MX') + ' clics al año de techo' : 'una búsqueda nueva'}.` }; }
        if (k === 'nue') return { tipo: 'seo', quien: 'SEO + Catálogo', dias: 28, ref: 'seoanio:nue:' + f.consulta, base: b, metrica: 'Impresiones por mes', texto: 'Confirmar si hay producto, inventario y página para esta búsqueda; si no hay página, crearla. Revisar en 4 semanas si la búsqueda persiste antes de invertir.' + nProd, cierre: 'Persiste y tiene página, o se descarta', porque: `Búsqueda nueva con ${Math.round(f.imRec * R.recientes).toLocaleString('es-MX')} impresiones recientes.`, descartable: true };
        return null;
    }
    function mazoTema(t) {
        if (!t.causa || t.causa === 'estable') return null; const base = { pos: t.posRec, clics: t.cmRec }, ref = 'seoanio:tema:' + t.w;
        if (t.causa === 'demanda') return { tipo: 'catalogo', quien: 'Catálogo / Comercial', dias: 28, ref, base, metrica: 'Clics por mes', texto: 'Una acción para todo el tema: la demanda baja con la posición estable, así que no es de SEO. Revisar disponibilidad, precio y noticias del producto.', cierre: 'una decisión tomada en la revisión mensual', porque: `Clics por mes ${Math.round(t.cmPrev).toLocaleString('es-MX')} → ${Math.round(t.cmRec).toLocaleString('es-MX')}.` };
        if (t.causa === 'posicion') return { tipo: 'seo', quien: 'SEO', dias: 28, ref, base, metrica: 'Posición del tema', texto: 'Una acción de SEO para todo el tema: revisar qué cambió en sus páginas y quién las superó.', cierre: t.posPrev !== null ? `Posición ${(t.posPrev + 0.5).toFixed(1)} o mejor` : 'Recupera su posición', porque: `Perdió ${t.dPos.toFixed(1)} posiciones en promedio.` };
        return { tipo: 'vigilar', quien: 'SEO', dias: 28, ref, base, metrica: 'Clics por mes', texto: 'Sin tarea: el tema crece. Vigilar que no pierda posición.', cierre: 'Sigue creciendo', porque: `Clics por mes ${Math.round(t.cmPrev).toLocaleString('es-MX')} → ${Math.round(t.cmRec).toLocaleString('es-MX')}.` };
    }
    return { analizar, curva, demo, mazo, mazoTema, mazoPagina, CFG_DEF, ORDEN, TITULO, num };
});
