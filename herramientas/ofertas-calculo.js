/* Medición de productos en oferta. Sin dependencias; lo usan Promociones.html y su verificador.
   Método: cada oferta se compara, en unidades por día, contra (1) los mismos días justo antes de la oferta y
   (2) las mismas fechas del año pasado alineadas por día de la semana (364 días atrás). Las ventas del mes pasado y
   del mismo mes del año pasado se muestran completas, como referencia. Es una comparación antes/después, no causal:
   estacionalidad, eventos, quiebres de stock u otras promociones pueden mover el resultado, y el veredicto lo avisa. */
(function (root) {
    const MIN_DIAS = 3, MIN_UNID_BASE = 5, UMBRAL_MIN = 0.10, UMBRAL_MAX = 0.95, BASE_LARGA = 28, DIAS_CERO = 7, DESC_ALTO = 20;
    const TRAMOS = [['1–10 %', 0, 10], ['11–20 %', 10, 20], ['21–30 %', 20, 30], ['31–40 %', 30, 40], ['Más de 40 %', 40, 101]];
    const suma = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    const dif = (a, b) => Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5);   // a - b en días
    const mesIni = iso => iso.slice(0, 8) + '01';
    const mesFin = iso => suma(mesIni(suma(mesIni(iso), 32)), -1);
    const mesAnterior = iso => mesIni(suma(mesIni(iso), -1));
    const mismoMesAnioPrevio = iso => `${Number(iso.slice(0, 4)) - 1}-${iso.slice(5, 7)}-01`;
    const fechaValida = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s;
    const solapa = (a1, b1, a2, b2) => a1 <= b2 && a2 <= b1;

    // filas: [{ sku, fecha, unidades, venta }] (puede haber varias por canal). Devuelve { sku: { fecha: { u, v } } }.
    function indexar(filas) {
        const idx = {};
        filas.forEach(x => { const o = idx[x.sku] || (idx[x.sku] = {}), t = o[x.fecha] || (o[x.fecha] = { u: 0, v: 0 }); t.u += Number(x.unidades) || 0; t.v += Number(x.venta) || 0; });
        return idx;
    }
    function total(idx, sku, a, b) {
        const o = idx[sku]; let u = 0, v = 0; if (!o) return { u, v };
        for (const f in o) if (f >= a && f <= b) { u += o[f].u; v += o[f].v; }
        return { u, v };
    }
    // Hasta dónde hacia atrás hay que leer ventas para medir una oferta
    function ventanaIni(of, ultima) {
        const fin = finOferta(of, ultima), dias = Math.max(1, dif(fin, of.desde) + 1);
        return [mesAnterior(of.desde), mismoMesAnioPrevio(of.desde), suma(of.desde, -364), suma(of.desde, -dias), suma(of.desde, -BASE_LARGA)].sort()[0];
    }
    function finOferta(of, ultima) { return of.hasta && of.hasta < ultima ? of.hasta : ultima; }

    /* of: { id, sku, desde, hasta, descuento }. ctx: { idx, ultima, primera, eventos:[{nombre,desde,hasta}], otras:[ofertas] } */
    function medir(of, ctx) {
        const r = { estado: 'ok', veredicto: '', tono: 'neutro', alertas: [], dias: 0 };
        if (!fechaValida(of.desde) || (of.hasta && (!fechaValida(of.hasta) || of.hasta < of.desde))) return { ...r, estado: 'fechas', veredicto: 'Fechas inválidas' };
        if (!ctx.ultima) return { ...r, estado: 'sindatos', veredicto: 'Sin ventas cargadas' };
        const mesP = total(ctx.idx, of.sku, mesAnterior(of.desde), suma(mesIni(of.desde), -1));
        const mesAA = total(ctx.idx, of.sku, mismoMesAnioPrevio(of.desde), mesFin(mismoMesAnioPrevio(of.desde)));
        const finMes = of.desde > ctx.ultima ? null : [mesFin(of.desde), finOferta(of, ctx.ultima)].sort()[0];
        const mesO = finMes ? total(ctx.idx, of.sku, mesIni(of.desde), finMes) : { u: 0, v: 0 };
        const cal = { mesPasado: mesP, mesAnioPasado: mesAA, mesOferta: mesO, mesOfertaHasta: finMes };
        if (of.desde > ctx.ultima) return { ...r, ...cal, estado: 'futura', veredicto: 'Aún no inicia' };
        const fin = finOferta(of, ctx.ultima), dias = dif(fin, of.desde) + 1;
        const pIni = suma(of.desde, -dias), pFin = suma(of.desde, -1), aIni = suma(of.desde, -364), aFin = suma(fin, -364);
        const oferta = total(ctx.idx, of.sku, of.desde, fin), previo = total(ctx.idx, of.sku, pIni, pFin), anio = total(ctx.idx, of.sku, aIni, aFin);
        const previoOk = !ctx.primera || pIni >= ctx.primera, anioOk = !ctx.primera || aIni >= ctx.primera;
        const enCurso = !of.hasta || of.hasta > ctx.ultima;
        const out = { ...r, ...cal, dias, fin, enCurso, oferta, previo, anio, previoOk, anioOk,
            porDia: { oferta: oferta.u / dias, previo: previo.u / dias, anio: anio.u / dias } };
        const precio = (t) => t.u > 0 ? t.v / t.u : null;
        out.precio = { oferta: precio(oferta), previo: precio(previo), anio: precio(anio) };
        out.dPrecio = out.precio.oferta !== null && out.precio.previo ? out.precio.oferta / out.precio.previo - 1 : null;
        out.dAnio = anioOk && anio.u >= 1 && oferta.u >= 0 ? oferta.u / anio.u - 1 : null;
        out.dVentaAnio = anioOk && anio.v > 0 ? oferta.v / anio.v - 1 : null;
        out.sinAnio = !anioOk || anio.u < 1;
        // Alertas: lo que puede mezclar el efecto
        (ctx.eventos || []).forEach(e => { if (solapa(of.desde, fin, e.desde, e.hasta)) out.alertas.push(`Coincide con «${e.nombre}»: parte del cambio puede ser del evento.`); else if (solapa(pIni, pFin, e.desde, e.hasta)) out.alertas.push(`Los días de comparación incluyen «${e.nombre}»: la base está inflada.`); });
        (ctx.otras || []).forEach(o => { if (o !== of && o.id !== of.id && o.sku === of.sku && solapa(of.desde, fin, o.desde, o.hasta || ctx.ultima)) out.alertas.push('Hay otra oferta del mismo SKU en esas fechas.'); });
        if (!previoOk) out.alertas.push('No hay ventas cargadas para todos los días de comparación.');
        // Verdict: unidades por día contra los mismos días previos
        // ¿Vendía antes? (28 días previos) y ¿lleva una semana o más sin una sola venta? Sirve para separar «no rota» de «dejó de vender con la oferta»
        const b28Ini = suma(of.desde, -BASE_LARGA), base28 = total(ctx.idx, of.sku, b28Ini, pFin), base28Ok = !ctx.primera || b28Ini >= ctx.primera;
        out.base28 = base28; out.base28Ok = base28Ok; out.vendiaAntes = base28.u > 0; out.alertaCero = oferta.u === 0 && dias >= DIAS_CERO ? { dias, vendiaAntes: base28.u > 0 } : null;
        if (out.alertaCero) out.alertas.push(out.alertaCero.vendiaAntes ? `Lleva ${dias} días sin una sola venta y antes vendía: revisa que la oferta esté publicada y el producto disponible.` : `Lleva ${dias} días sin ventas, y tampoco vendía en los 28 días previos: es un producto de muy baja rotación.`);
        if (dias < MIN_DIAS) { out.estado = 'pocos'; out.veredicto = 'Muy pocos días'; return out; }
        let base = previo, baseU = previo.u;
        if ((!previoOk || previo.u < MIN_UNID_BASE) && ctx.baseAmpliada !== false && dias < BASE_LARGA && base28Ok && base28.u >= MIN_UNID_BASE) {
            // Producto de poca rotación: la base son los 28 días previos (unidades por día), no solo los mismos días
            baseU = base28.u; base = { u: base28.u * dias / BASE_LARGA, v: base28.v * dias / BASE_LARGA };
            Object.assign(out, { previo: base, baseAmpliada: true, baseDias: BASE_LARGA }); out.porDia.previo = base28.u / BASE_LARGA; out.precio.previo = precio(base28);
            out.dPrecio = out.precio.oferta !== null && out.precio.previo ? out.precio.oferta / out.precio.previo - 1 : null;
            out.alertas.push(`Vende poco: se compara contra los ${BASE_LARGA} días previos (${base28.u} unidades) y no contra los mismos ${dias} días.`);
            (ctx.eventos || []).forEach(e => { if (!solapa(of.desde, fin, e.desde, e.hasta) && solapa(b28Ini, pFin, e.desde, e.hasta)) out.alertas.push(`Los ${BASE_LARGA} días de comparación incluyen «${e.nombre}»: la base está inflada.`); });
        } else if (!previoOk || previo.u < MIN_UNID_BASE) { out.estado = 'sinbase'; out.veredicto = 'Sin base suficiente'; return out; }
        out.dPrevio = oferta.u / base.u - 1;
        out.umbral = Math.min(UMBRAL_MAX, Math.max(UMBRAL_MIN, 2 * Math.sqrt(1 / Math.max(oferta.u, 1) + 1 / baseU)));
        out.extraDia = (oferta.u - base.u) / dias;
        out.extraVenta = oferta.v - base.v;
        const sfx = out.baseAmpliada ? ' · base 28 d' : '';
        if (out.dPrevio > out.umbral) { out.tono = 'bien'; out.veredicto = (enCurso ? 'Subió (parcial)' : 'Subió') + sfx; }
        else if (out.dPrevio < -out.umbral) { out.tono = 'mal'; out.veredicto = (enCurso ? 'Bajó (parcial)' : 'Bajó') + sfx; }
        else out.veredicto = 'Sin cambio claro' + sfx;
        if (of.descuento >= 10 && oferta.u >= MIN_UNID_BASE && out.dPrecio !== null && -out.dPrecio < of.descuento / 200) out.alertas.push(`El precio medio casi no bajó (${(out.dPrecio * 100).toFixed(1).replace('-', '−')} %) frente al ${of.descuento} % declarado: revisa que la oferta se aplicó.`);
        return out;
    }

    // Resumen ponderado: suma de unidades por día, no promedio de porcentajes
    function resumen(med, opts) {
        const inc = !!(opts && opts.incluirPoca), ok = med.filter(x => x.m.estado === 'ok' || (inc && x.m.estado === 'sinbase' && x.m.previoOk && x.m.oferta && x.m.previo));
        const agr = L => { const uO = L.reduce((s, x) => s + x.m.oferta.u / x.m.dias, 0), uP = L.reduce((s, x) => s + x.m.previo.u / x.m.dias, 0);
            const tO = L.reduce((s, x) => s + x.m.oferta.u, 0), tP = L.reduce((s, x) => s + x.m.previo.u, 0), pct = uP > 0 ? uO / uP - 1 : null, umbral = Math.min(UMBRAL_MAX, Math.max(UMBRAL_MIN, 2 * Math.sqrt(1 / Math.max(tO, 1) + 1 / Math.max(tP, 1))));
            return { n: L.length, medidas: L.filter(x => x.m.estado === 'ok').length, subieron: L.filter(x => x.m.tono === 'bien').length, bajaron: L.filter(x => x.m.tono === 'mal').length, uOferta: uO, uPrevio: uP, pct, extraDia: uO - uP,
                extraVenta: L.reduce((s, x) => s + (x.m.extraVenta ?? (x.m.oferta.v - x.m.previo.v)), 0), claro: pct !== null && tP >= MIN_UNID_BASE && Math.abs(pct) > umbral }; };
        const por = f => { const g = new Map(); ok.forEach(x => { const k = f(x); if (!g.has(k)) g.set(k, []); g.get(k).push(x); }); return [...g].map(([k, L]) => ({ k, ...agr(L) })); };
        return { total: agr(ok), categorias: por(x => x.of.categoria || 'Sin categoría').sort((a, b) => b.n - a.n),
            tramos: TRAMOS.map(([n, lo, hi]) => ({ k: n, ...agr(ok.filter(x => x.of.descuento > lo && x.of.descuento <= hi)) })).filter(t => t.n) };
    }

    // ---------- Carga: texto pegado de Excel o CSV ----------
    const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9%]/g, '');
    const ALIAS = { producto: ['producto', 'nombre', 'descripcion', 'articulo', 'nombredelproducto'], sku: ['sku', 'codigo', 'clave', 'codigodebarras', 'idproducto', 'id'],
        categoria: ['categoria', 'linea', 'departamento', 'familia'], descuento: ['descuento', '%descuento', 'descuento%', 'pctdescuento', 'porcentaje', 'porcentajededescuento', 'dcto', 'desc', 'ofertapct'],
        desde: ['fechadeoferta', 'fechaoferta', 'fecha', 'desde', 'inicio', 'fechainicio', 'fechadeinicio', 'iniciodeoferta'], hasta: ['hasta', 'fin', 'fechafin', 'fechadefin', 'termino', 'finaldeoferta'] };
    // Encabezados tolerantes: se ignora lo que va entre paréntesis («Fecha fin (opcional)») y se aceptan variantes de fin e inicio
    const normEnc = h => norm(String(h ?? '').replace(/\([^)]*\)/g, ''));
    const HASTA_RE = /^(fecha)?(de)?(fin|final|termino|terminacion|finalizacion|vencimiento|cierre)(de)?(la)?(oferta|promocion|vigencia|campana)?$|^(vigencia)?hasta(el)?(dia)?$/;
    const DESDE_RE = /^(fecha)?(de)?(inicio|arranque|comienzo)(de)?(la)?(oferta|promocion|vigencia|campana)?$|^(vigencia)?desde$/;
    function filasDeTexto(t) {
        const txt = String(t ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n'), primera = txt.split('\n')[0] || '';
        const sep = [['\t', (primera.match(/\t/g) || []).length], [';', (primera.match(/;/g) || []).length], [',', (primera.match(/,/g) || []).length]].sort((a, b) => b[1] - a[1])[0][0];
        const out = []; let fila = [], cel = '', q = false;
        for (let i = 0; i < txt.length; i++) {
            const c = txt[i];
            if (q) { if (c === '"') { if (txt[i + 1] === '"') { cel += '"'; i++; } else q = false; } else cel += c; }
            else if (c === '"' && cel === '') q = true;
            else if (c === sep) { fila.push(cel); cel = ''; }
            else if (c === '\n') { fila.push(cel); out.push(fila); fila = []; cel = ''; }
            else cel += c;
        }
        fila.push(cel); out.push(fila);
        return out.filter(f => f.some(x => String(x).trim() !== ''));
    }
    function fechaDe(v) {
        const s = String(v ?? '').trim(); if (!s) return '';
        let m;
        if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return ok3(m[1], m[2], m[3]);
        if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/))) return ok3(m[3], m[2], m[1]);   // día/mes/año
        if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/))) return ok3(m[1], m[2], m[3]);
        if (/^\d{5}$/.test(s) && +s > 30000 && +s < 70000) return new Date(Date.UTC(1899, 11, 30) + s * 864e5).toISOString().slice(0, 10);   // fecha serial de Excel
        return null;
    }
    const ok3 = (y, m, d) => { const f = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return fechaValida(f) ? f : null; };
    function descuentoDe(v) {
        let s = String(v ?? '').trim(); if (!s) return null; const pct = s.includes('%');
        s = s.replace('%', '').replace(/\s/g, '').replace(',', '.'); const n = Number(s); if (!isFinite(n) || n <= 0) return null;
        const x = !pct && n < 1 ? n * 100 : n; return x <= 100 ? Math.round(x * 100) / 100 : null;
    }
    function idDe(sku, desde) {
        const s = sku + '|' + desde; let a = 2166136261, b = 5381;
        for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619) >>> 0; b = (Math.imul(b, 33) + s.charCodeAt(i)) >>> 0; }
        return 'o' + a.toString(36) + b.toString(36);
    }
    // Devuelve { filas, errores:[{linea,msg}], avisos:[], columnas }. No guarda nada.
    function parsear(texto) {
        const R = { filas: [], errores: [], avisos: [], columnas: {} }, F = filasDeTexto(texto);
        if (F.length < 2) { R.errores.push({ linea: 0, msg: 'No hay filas: pega el encabezado y al menos una oferta.' }); return R; }
        const enc = F[0].map(normEnc), col = {};
        Object.entries(ALIAS).forEach(([k, a]) => { const i = enc.findIndex(h => a.includes(h) || (k === 'hasta' && HASTA_RE.test(h)) || (k === 'desde' && DESDE_RE.test(h))); if (i >= 0) col[k] = i; });
        R.columnas = col;
        const faltan = ['sku', 'descuento', 'desde'].filter(k => col[k] === undefined);
        if (faltan.length) { R.errores.push({ linea: 1, msg: `Faltan columnas: ${faltan.map(k => ({ sku: 'SKU', descuento: '% de descuento', desde: 'Fecha de oferta' }[k])).join(', ')}. Encabezados leídos: ${F[0].map(x => String(x).trim()).filter(Boolean).join(', ') || '(vacío)'}.` }); return R; }
        const visto = new Map();
        F.slice(1).forEach((f, j) => {
            const linea = j + 2, g = k => col[k] === undefined ? '' : String(f[col[k]] ?? '').trim();
            const sku = g('sku').replace(/^'/, ''), producto = g('producto'), categoria = g('categoria') || 'Sin categoría', desc = descuentoDe(g('descuento')), desde = fechaDe(g('desde')), hastaTxt = g('hasta'), hasta = hastaTxt ? fechaDe(hastaTxt) : '';
            const err = [];
            if (!sku) err.push('falta el SKU'); else if (sku.length > 40) err.push('SKU demasiado largo');
            if (desc === null) err.push(`descuento inválido («${g('descuento')}»): usa un porcentaje entre 1 y 100`);
            if (desde === null || desde === '') err.push(`fecha de oferta inválida («${g('desde')}»): usa día/mes/año o año-mes-día`);
            if (hasta === null) err.push(`fecha de fin inválida («${hastaTxt}»)`); else if (hasta && desde && hasta < desde) err.push('la fecha de fin es anterior al inicio');
            if (err.length) { R.errores.push({ linea, msg: `${sku || '(sin SKU)'}: ${err.join('; ')}.` }); return; }
            const k = sku + '|' + desde;
            if (visto.has(k)) { R.avisos.push(`Línea ${linea}: ${sku} con la misma fecha de oferta ya venía en la línea ${visto.get(k)}; se usa la última.`); R.filas = R.filas.filter(x => x.sku + '|' + x.desde !== k); }
            visto.set(k, linea);
            R.filas.push({ id: idDe(sku, desde), sku, producto: producto.slice(0, 120), categoria: categoria.slice(0, 60), descuento: desc, desde, hasta: hasta || '' });
        });
        if (col.hasta === undefined) R.avisos.push('No encontré una columna de fecha fin (por ejemplo «Fecha fin»): las ofertas se guardan sin fecha fin, es decir, abiertas hasta hoy.');
        const usadas = new Set(Object.values(col)), sobran = F[0].map((x, i) => [String(x).trim(), i]).filter(([n, i]) => n && !usadas.has(i)).map(([n]) => n);
        if (sobran.length) R.avisos.push(`Columnas que no se usan: ${sobran.slice(0, 8).join(', ')}.`);
        if (col.producto === undefined) R.avisos.push('No hay columna de Producto: se mostrará solo el SKU (se completa con el nombre del tablero comercial si existe).');
        return R;
    }

    const API = { medir, resumen, parsear, indexar, total, ventanaIni, finOferta, idDe, fechaValida, suma, dif, mesIni, mesFin, mesAnterior, mismoMesAnioPrevio, TRAMOS, filasDeTexto, fechaDe, descuentoDe, norm, normEnc, HASTA_RE, DESDE_RE, CONST: { MIN_DIAS, MIN_UNID_BASE, UMBRAL_MIN, BASE_LARGA, DIAS_CERO, DESC_ALTO } };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.OfertasCalculo = API;
})(typeof window !== 'undefined' ? window : globalThis);
