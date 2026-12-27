// Demanda · SEO · Evolución del año (Search Console): cálculo mensual y gráficas SVG. Sin librerías.
// Los datos vienen de /calc/seo-serie (una fila por mes). La posición y el CTR se calculan con pesos reales
// (Σ posición×impresiones ÷ Σ impresiones, Σ clics ÷ Σ impresiones); nunca se promedian tasas mensuales.
(function (raiz, fabrica) { if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.DemandaSEOEvo = fabrica(); })(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const COL = { clics: '#2563eb', marca: '#d97706', noMarca: '#2563eb', ya: '#94a3b8', eje: '#64748b', rejilla: '#e2e8f0', texto: '#0f172a', tramos: ['#1e3a8a', '#2563eb', '#93c5fd', '#e2e8f0'] };
    const TRAMOS = [['t1', '1–3'], ['t2', '4–10'], ['t3', '11–20'], ['t4', 'más de 20']];
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = v => Math.round(v).toLocaleString('es-MX'), pct = (v, d = 1) => (v * 100).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %';
    const pos = v => v === null || v === undefined ? '—' : v.toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const mesIdx = m => +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1), idxMes = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`;
    const etq = (m, conAnio) => MESES[+m.slice(5, 7) - 1] + (conAnio ? ' ' + m.slice(2, 4) : ''), etqL = m => `${MESES_L[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
    const div = (a, b) => b > 0 ? a / b : null;

    // Ordena la serie por mes, rellena los meses sin datos (faltante) y calcula las métricas de cada mes y su contra-parte del año anterior.
    //  - parcial: el último mes cargado no está completo (con cargas diarias o semanales, la última fecha queda lejos del fin de mes).
    function preparar(datos, o) {
        const hoy = o && o.hoy;
        if (!datos || !Array.isArray(datos.meses) || !datos.meses.length) return { meses: [], hayDatos: false, parcial: false, mensual: false, marca: [] };
        const raw = new Map(datos.meses.map(r => [r.mes, r])), a = mesIdx(datos.meses[0].mes), z = mesIdx(datos.meses[datos.meses.length - 1].mes);
        const mensual = datos.meses.every(r => !r.ult || /-01$/.test(r.ult));   // export mensual: todas las fechas guardadas son día 1
        const m = [];
        for (let i = a; i <= z; i++) {
            const mes = idxMes(i), r = raw.get(mes);
            if (!r) { m.push({ mes, faltante: true }); continue; }
            const finMes = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 0)).toISOString().slice(0, 10);
            // Con cargas diarias o semanales se ve en la última fecha; con un export mensual (todo en día 1) no hay forma de saberlo, así que el último mes
            // se toma como incompleto mientras la fecha de hoy esté antes de su último día.
            const parcial = i === z && (mensual ? (!!hoy && hoy < finMes) : (!!r.ult && Math.round((Date.parse(finMes) - Date.parse(r.ult)) / 864e5) > 6));
            const t = {}; TRAMOS.forEach(([k]) => { t[k] = { impr: r['i_' + k] || 0, clics: r['c_' + k] || 0, q: r['q_' + k] || 0 }; });
            const aprox = r.clics_marca > 0 || r.impr_marca > 0;
            m.push({ mes, faltante: false, parcial, clics: r.clics, impr: r.impr, ctr: div(r.clics, r.impr), pos: div(r.posimp, r.impr), consultas: r.consultas,
                clicsMarca: r.clics_marca || 0, clicsNoMarca: r.clics - (r.clics_marca || 0), imprMarca: r.impr_marca || 0, hayMarca: aprox, tramos: t, dias: r.dias });
        }
        const por = new Map(m.map(x => [x.mes, x]));
        m.forEach(x => { if (x.faltante) return; const y = por.get(idxMes(mesIdx(x.mes) - 12)); x.ya = y && !y.faltante && !y.parcial ? y : null; });
        const ok = m.filter(x => !x.faltante);
        return { meses: m, hayDatos: ok.length > 0, parcial: ok.length > 0 && ok[ok.length - 1].parcial, mensual, marca: datos.marca || [], hasta: datos.hasta, desde: datos.desde };
    }
    // Los últimos 12 meses con datos del eje del tiempo (los meses que faltan se muestran como hueco, no como cero).
    function ultimos(P, n) { n = n || 12; return P.meses.slice(-n); }
    // Último mes completo (el que se resume en las tarjetas) y sus variaciones contra el año anterior.
    function resumen(P) {
        const v = P.meses.filter(x => !x.faltante && !x.parcial), u = v[v.length - 1]; if (!u) return null;
        const y = u.ya, vr = (a, b) => (y && b > 0) ? a / b - 1 : null;
        const prim = u.tramos.t1.impr + u.tramos.t2.impr, primY = y ? y.tramos.t1.impr + y.tramos.t2.impr : 0;
        return { mes: u.mes, u, y, clics: u.clics, impr: u.impr, ctr: u.ctr, pos: u.pos, vClics: vr(u.clics, y && y.clics), vImpr: vr(u.impr, y && y.impr),
            dCtr: y && y.ctr !== null && u.ctr !== null ? u.ctr - y.ctr : null, dPos: y && y.pos !== null && u.pos !== null ? u.pos - y.pos : null,
            pagina1: div(prim, u.impr), pagina1Ya: y ? div(primY, y.impr) : null, marcaPct: u.hayMarca ? div(u.clicsMarca, u.clics) : null, marcaPctYa: y && y.hayMarca ? div(y.clicsMarca, y.clics) : null };
    }
    // Escala "bonita" para el eje Y: 0 a un máximo redondeado con 3 marcas.
    function escala(max) { if (!(max > 0)) return { max: 1, marcas: [0, 0.5, 1] }; const e = Math.pow(10, Math.floor(Math.log10(max))), f = max / e, n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10, M = n * e; return { max: M, marcas: [0, M / 2, M] }; }
    const corto = v => v >= 1e6 ? (v / 1e6).toLocaleString('es-MX', { maximumFractionDigits: 1 }) + ' M' : v >= 1e4 ? Math.round(v / 1e3) + ' k' : v >= 1e3 ? (v / 1e3).toLocaleString('es-MX', { maximumFractionDigits: 1 }) + ' k' : String(Math.round(v * 10) / 10);

    const W = 320, H = 170, L = 40, R = 8, T = 10, B = 26, IW = W - L - R, IH = H - T - B;
    const svg = (aria, inner) => `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="${esc(aria)}">${inner}</svg>`;
    const ejeX = (L_, slot, a) => { const paso = L_.length > 8 ? 2 : 1; return L_.map((x, i) => (i % paso === (L_.length - 1) % paso) ? `<text x="${(a + i * slot + slot / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" style="font-size:9px;fill:${COL.eje}">${esc(etq(x.mes, i === 0 || x.mes.endsWith('-01')))}</text>` : '').join(''); };
    const rejilla = (esc_, fmt, y) => esc_.marcas.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${COL.rejilla}" stroke-width="1"/><text x="${L - 4}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end" style="font-size:9px;fill:${COL.eje}">${fmt(v)}</text>`).join('');
    // Barra con la punta redondeada (4 px) y la base sobre el eje.
    const barra = (x, y, w, h, c, extra, redondo) => { if (h <= 0) return ''; const q = redondo === false ? 0 : Math.min(4, h, w / 2); return `<path d="M${x.toFixed(1)} ${(y + h).toFixed(1)}V${(y + q).toFixed(1)}${q ? `Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + q).toFixed(1)} ${y.toFixed(1)}H${(x + w - q).toFixed(1)}Q${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + q).toFixed(1)}` : `H${(x + w).toFixed(1)}`}V${(y + h).toFixed(1)}Z" fill="${c}" ${extra || ''}/>`; };
    const tip = (x, y, w, h, t) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="transparent"><title>${esc(t)}</title></rect>`;
    const nombreMes = x => etqL(x.mes) + (x.parcial ? ' (mes incompleto)' : '');

    // Barras de un campo con la línea gris del mismo mes del año anterior.
    function barras(S, campo, o) {
        const fmt = o.fmt || num, slot = IW / S.length, bw = Math.min(22, slot * 0.66), vals = S.flatMap(x => x.faltante ? [] : [x[campo], x.ya ? x.ya[campo] : 0]), es = escala(Math.max(...vals, 0)), y = v => T + IH - v / es.max * IH;
        let g = rejilla(es, corto, y), ya = [], seg = [];
        S.forEach((x, i) => { const cx = L + i * slot + slot / 2;
            if (x.faltante) { g += tip(L + i * slot, T, slot, IH, etqL(x.mes) + ': sin datos cargados'); if (seg.length) { ya.push(seg); seg = []; } return; }
            const h = x[campo] / es.max * IH;
            g += barra(cx - bw / 2, T + IH - h, bw, h, o.color, x.parcial ? 'opacity="0.45"' : '');
            g += tip(L + i * slot, T, slot, IH, `${nombreMes(x)}: ${fmt(x[campo])}${x.ya ? ' · mismo mes del año anterior: ' + fmt(x.ya[campo]) : ''}`);
            if (x.ya) seg.push([cx, y(x.ya[campo])]); else if (seg.length) { ya.push(seg); seg = []; } });
        if (seg.length) ya.push(seg);
        g += ya.map(s => s.length > 1 ? `<polyline fill="none" stroke="${COL.ya}" stroke-width="2" stroke-dasharray="4 3" points="${s.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>` : `<circle cx="${s[0][0].toFixed(1)}" cy="${s[0][1].toFixed(1)}" r="2.5" fill="${COL.ya}"/>`).join('');
        return svg(o.aria, g + ejeX(S, slot, L));
    }
    // Línea de una métrica (CTR o posición). En la posición el eje va invertido: arriba es mejor (posición 1).
    function linea(S, campo, o) {
        const slot = IW / S.length, vals = S.flatMap(x => x.faltante || x[campo] === null ? [] : [x[campo]].concat(x.ya && x.ya[campo] !== null ? [x.ya[campo]] : []));
        let lo = Math.min(...vals), hi = Math.max(...vals); if (!isFinite(lo)) { lo = 0; hi = 1; } const pad = (hi - lo) * 0.15 || (hi || 1) * 0.1; lo = o.invertir ? Math.max(1, lo - pad) : Math.max(0, lo - pad); hi = hi + pad;
        const y = v => o.invertir ? T + (v - lo) / (hi - lo) * IH : T + IH - (v - lo) / (hi - lo) * IH, marcas = [lo, (lo + hi) / 2, hi];
        let g = marcas.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${COL.rejilla}" stroke-width="1"/><text x="${L - 4}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end" style="font-size:9px;fill:${COL.eje}">${o.eje(v)}</text>`).join('');
        const tramo = (get, c, dash) => { let seg = [], out = ''; const cierra = () => { if (seg.length > 1) out += `<polyline fill="none" stroke="${c}" stroke-width="2" ${dash ? 'stroke-dasharray="4 3"' : ''} stroke-linejoin="round" points="${seg.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>`; else if (seg.length === 1 && !dash) out += `<circle cx="${seg[0][0].toFixed(1)}" cy="${seg[0][1].toFixed(1)}" r="3" fill="${c}"/>`; seg = []; };
            S.forEach((x, i) => { const v = get(x); if (x.faltante || v === null || v === undefined) { cierra(); return; } seg.push([L + i * slot + slot / 2, y(v)]); }); cierra(); return out; };
        g += tramo(x => x.ya ? x.ya[campo] : null, COL.ya, true) + tramo(x => x.parcial ? null : x[campo], o.color, false);
        S.forEach((x, i) => { const cx = L + i * slot + slot / 2; if (!x.faltante && x[campo] !== null) g += `<circle cx="${cx.toFixed(1)}" cy="${y(x[campo]).toFixed(1)}" r="${x.parcial ? 3 : 2.5}" fill="${x.parcial ? '#fff' : o.color}" stroke="${o.color}" stroke-width="1.5"/>`;
            g += tip(L + i * slot, T, slot, IH, x.faltante ? etqL(x.mes) + ': sin datos cargados' : `${nombreMes(x)}: ${o.fmt(x[campo])}${x.ya && x.ya[campo] !== null ? ' · mismo mes del año anterior: ' + o.fmt(x.ya[campo]) : ''}`); });
        return svg(o.aria, g + ejeX(S, slot, L));
    }
    // Barras apiladas. Entre segmentos hay 2 px de separación. En porcentaje cada mes suma 100 %.
    function apiladas(S, claves, o) {
        const slot = IW / S.length, bw = Math.min(22, slot * 0.66), tot = x => claves.reduce((t, k) => t + k.get(x), 0), es = o.porcentaje ? { max: 1, marcas: [0, 0.5, 1] } : escala(Math.max(...S.map(x => x.faltante ? 0 : tot(x)), 0)), y = v => T + IH - v / es.max * IH;
        let g = rejilla(es, o.porcentaje ? v => Math.round(v * 100) + ' %' : corto, y);
        S.forEach((x, i) => { const cx = L + i * slot + slot / 2; if (x.faltante) { g += tip(L + i * slot, T, slot, IH, etqL(x.mes) + ': sin datos cargados'); return; }
            const t = tot(x); let acum = 0; const partes = claves.map(k => { const v = k.get(x), f = o.porcentaje ? (t > 0 ? v / t : 0) : v; const seg = { v, f, y0: acum }; acum += f; return seg; });
            const ult = partes.reduce((u, p, j) => p.f > 0 ? j : u, -1);
            partes.forEach((p, j) => { const h = p.f / es.max * IH; if (h <= 0) return; const top = T + IH - (p.y0 + p.f) / es.max * IH, gap = j > 0 ? 2 : 0; g += barra(cx - bw / 2, top, bw, Math.max(0, h - gap), claves[j].color, x.parcial ? 'opacity="0.45"' : '', j === ult); });
            g += tip(L + i * slot, T, slot, IH, `${nombreMes(x)}: ` + claves.map((k, j) => `${k.nombre} ${o.fmtTip ? o.fmtTip(partes[j].v, k, x) : num(partes[j].v)}`).join(' · ')); });
        return svg(o.aria, g + ejeX(S, slot, L));
    }
    const graficaClics = S => barras(S, 'clics', { color: COL.clics, aria: 'Clics por mes y mismo mes del año anterior' });
    const graficaImpresiones = S => barras(S, 'impr', { color: COL.clics, aria: 'Impresiones por mes y mismo mes del año anterior' });
    const graficaCtr = S => linea(S, 'ctr', { color: COL.clics, aria: 'CTR por mes', eje: v => (v * 100).toFixed(1) + ' %', fmt: v => pct(v, 2) });
    const graficaPosicion = S => linea(S, 'pos', { color: COL.clics, invertir: true, aria: 'Posición promedio por mes, la posición 1 queda arriba', eje: v => pos(v), fmt: v => pos(v) });
    const graficaMarca = S => apiladas(S, [{ nombre: 'No marca', color: COL.noMarca, get: x => x.clicsNoMarca }, { nombre: 'Marca', color: COL.marca, get: x => x.clicsMarca }], { aria: 'Clics por mes: de marca y no de marca', fmtTip: (v, k, x) => `${num(v)} (${x.clics > 0 ? pct(v / x.clics, 0) : '—'})` });
    const graficaTramos = S => apiladas(S, TRAMOS.map(([k, n], j) => ({ nombre: 'posición ' + n, color: COL.tramos[j], get: x => x.tramos[k].impr, k })), { porcentaje: true, aria: 'Parte de las impresiones por tramo de posición, mes a mes', fmtTip: (v, k, x) => `${num(v)} impr. · ${num(x.tramos[k.k].q)} consultas (${x.impr > 0 ? pct(v / x.impr, 0) : '—'})` });

    // Lectura corta y específica del año, solo con lo que muestran las gráficas (nada inventado). Máximo 2 renglones por tema.
    function lectura(P, o) {
        o = o || {}; const u = (o.umbral || 15) / 100, ok = P.meses.filter(x => !x.faltante && !x.parcial); if (ok.length < 2) return null;
        const R = ok[ok.length - 1], Q = ok[ok.length - 2], F = ok[0], parc = P.meses.find(x => x.parcial), m = x => { const n = MESES_L[+x.mes.slice(5, 7) - 1]; return n[0].toUpperCase() + n.slice(1); };
        const v = (a, b) => b > 0 ? a / b - 1 : null, sg = x => (x >= 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + ' %', pp = x => pct(x, 0);
        const dC = v(R.clics, Q.clics), dI = v(R.impr, Q.impr), dQ = v(R.consultas, Q.consultas), sh3 = x => x.impr > 0 ? x.tramos.t1.impr / x.impr : null;
        const atencion = [], bien = [], vigilar = [], nose = [], hacer = [];
        if ((dC !== null && dC <= -u) || (dI !== null && dI <= -u)) atencion.push(`${m(R)} cayó contra ${m(Q).toLowerCase()}: clics ${sg(dC)} (${num(Q.clics)} → ${num(R.clics)}), impresiones ${sg(dI)}${dQ !== null ? `, consultas con impresiones ${sg(dQ)}` : ''}. ` + (R.pos <= Q.pos + 0.2 ? `La posición no empeoró (${pos(Q.pos)} → ${pos(R.pos)}): se ve menos volumen de búsquedas, no peor ranking.` : `La posición también empeoró (${pos(Q.pos)} → ${pos(R.pos)}).`));
        else if (R.pos - Q.pos >= 0.5) atencion.push(`La posición empeoró en ${m(R).toLowerCase()}: ${pos(Q.pos)} → ${pos(R.pos)}.`);
        if (dC !== null && dC >= u) bien.push(`Clics ${sg(dC)} en ${m(R).toLowerCase()} contra ${m(Q).toLowerCase()} (${num(Q.clics)} → ${num(R.clics)}).`);
        if (ok.length >= 4 && F.pos - R.pos >= 0.3) bien.push(`Posición ${pos(F.pos)} (${etq(F.mes)}) → ${pos(R.pos)} (${etq(R.mes)}).`);
        if (ok.length >= 4 && sh3(R) !== null && sh3(F) !== null && sh3(R) - sh3(F) >= 0.03) bien.push(`Impresiones en posiciones 1–3: ${pp(sh3(F))} → ${pp(sh3(R))}.`);
        if (ok.length >= 4 && F.pos - R.pos >= 0.3 && F.ctr > 0 && Math.abs(R.ctr / F.ctr - 1) <= 0.1) vigilar.push(`La posición mejoró pero el CTR sigue en ${pct(R.ctr, 2)}: subir de lugar no está trayendo más clics por sí solo.`);
        if (parc) nose.push(`${m(parc)} está incompleto${o.hoy ? ` (hoy es ${o.hoy.slice(8)}/${o.hoy.slice(5, 7)})` : ''}: no se compara ni entra en las cifras grandes.`);
        if (!R.ya) nose.push(`Contra el año anterior: la serie empieza en ${etq(F.mes, true)}; falta cargar el historial.`);
        if (!P.marca.length) nose.push('Marca contra no marca: faltan tus palabras de marca.');
        if (o.ya > 0) hacer.push(`Optimizar ya: ${num(o.ya)} ${o.ya === 1 ? 'consulta pierde' : 'consultas pierden'} clics por su CTR (tabla de abajo).`);
        if (o.abasto > 0) hacer.push(`Primero Abasto: ${num(o.abasto)} ${o.abasto === 1 ? 'consulta con demanda cuyo producto se niega' : 'consultas con demanda cuyo producto se niega'}.`);
        const cab = `${ok.length} meses (${etq(F.mes, true)} a ${etq(R.mes, true)}) · último mes completo: ${etqL(R.mes)}: ${num(R.clics)} clics, ${num(R.impr)} impresiones, CTR ${pct(R.ctr, 2)}, posición ${pos(R.pos)}.`;
        const sec = [['Atención', atencion], ['Va bien', bien.slice(0, 2)], ['Vigilar', vigilar.slice(0, 1)], ['No se puede saber', nose.slice(0, 2)], ['Qué mirar primero', hacer.slice(0, 2)]].filter(x => x[1].length);
        return { cab, secciones: sec, estado: atencion.length ? 'atencion' : 'bien', texto: ['Cómo estamos en SEO', cab].concat(sec.map(([t, l]) => t + ':\n' + l.map(x => '- ' + x).join('\n'))).join('\n\n') };
    }
    // Serie de ejemplo para el modo demostración (24 meses, con estacionalidad y crecimiento).
    function demo(hasta) {
        const fin = mesIdx(hasta || '2026-11'), meses = [];
        for (let k = 23; k >= 0; k--) { const i = fin - k, mm = i % 12, base = 30000 * (1 + (23 - k) * 0.025) * (1 + 0.18 * Math.sin((mm - 8) / 12 * 2 * Math.PI)), impr = Math.round(base * 9), ctr = 0.034 + (23 - k) * 0.00018 + 0.004 * Math.cos(mm), pos_ = 8.6 - (23 - k) * 0.06 + 0.5 * Math.sin(mm), clics = Math.round(impr * ctr), cm = Math.round(clics * (0.22 - (23 - k) * 0.0012)), mes = idxMes(i);
            const sh = [0.07 + (23 - k) * 0.002, 0.28, 0.4, 0.25 - (23 - k) * 0.002], r = { mes, clics, impr, posimp: pos_ * impr, clics_marca: cm, impr_marca: Math.round(impr * 0.05), posimp_marca: 1.2 * impr * 0.05, consultas: 3000 + (23 - k) * 40, dias: 4, ult: mes + '-01' };
            TRAMOS.forEach(([t], j) => { r['i_' + t] = Math.round(impr * sh[j]); r['c_' + t] = Math.round(clics * [0.5, 0.35, 0.12, 0.03][j]); r['q_' + t] = Math.round(r.consultas * [0.02, 0.1, 0.22, 0.66][j]); }); meses.push(r); }
        return { desde: meses[0].mes + '-01', hasta: meses[meses.length - 1].mes + '-01', marca: ['hogar farmacia'], meses };
    }
    return { preparar, ultimos, resumen, lectura, demo, TRAMOS, COL, etq, etqL, num, pct, pos, esc, graficaClics, graficaImpresiones, graficaCtr, graficaPosicion, graficaMarca, graficaTramos, escala };
});
