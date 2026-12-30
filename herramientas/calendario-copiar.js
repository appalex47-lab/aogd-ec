/* Lista de trabajo «Para copiar y pegar» del Calendario comercial: junta, con SKU, lo que sí se movió en el mes y las ideas «Para probar»,
   con la evidencia de ventas de cada SKU, y arma el texto para Excel y para la parrilla. Solo usa las ventas por SKU y mes que el Calendario ya carga
   (los 1,000 productos de mayor venta); no pide datos nuevos.
   Evidencia por SKU (mes de referencia = el último mes completo igual al elegido, p. ej. enero del año pasado):
     - validado  = al menos 5 unidades en el mes y venta del mes ≥ 1.3 veces su mes típico
     - bajo      = vendió algo en el mes, sin repunte
     - sinmes    = no vendió en el mes
     - inactivo  = sin ventas en los últimos 3 meses (se excluye de lo marcado por defecto)
   Mes típico = promedio mensual de los 12 meses completos anteriores al mes de referencia. Con 1 a 3 unidades por SKU ninguna diferencia es concluyente: sirve para probar, no para demostrar. */
(function (root) {
    'use strict';
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim();
    const UMBRAL_REPUNTE = 1.3, UNIDADES_MIN = 5, MESES_INACTIVO = 3, POR_CATEGORIA = 10;
    const sumaMes = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
    const num = v => Number(v || 0);

    /* Una fila por SKU con su evidencia. filas: [{ sku, producto, categoria, mes, unidades, venta }]; ref: 'YYYY-MM'; ultima: 'YYYY-MM-DD' (última fecha con datos). */
    function evidencia(filas, ref, ultima) {
        const por = new Map(), previo = sumaMes(ref, -12), desde = sumaMes(ref, -12), hasta = sumaMes(ref, -1), corte = sumaMes(String(ultima).slice(0, 7), -(MESES_INACTIVO - 1));
        filas.forEach(f => {
            let x = por.get(f.sku); if (!x) por.set(f.sku, x = { sku: f.sku, producto: f.producto, categoria: f.categoria, u: 0, v: 0, pv: 0, ventana: 0, ultimoMes: '', totalVenta: 0 });
            x.totalVenta += num(f.venta);
            if (f.mes === ref) { x.u += num(f.unidades); x.v += num(f.venta); x.producto = f.producto; x.categoria = f.categoria; }
            if (f.mes === previo) x.pv += num(f.venta);
            if (f.mes >= desde && f.mes <= hasta) x.ventana += num(f.venta);
            if (num(f.venta) > 0 && f.mes > x.ultimoMes) x.ultimoMes = f.mes;
        });
        const nVentana = 12;   // meses completos de la ventana; el SKU sin fila ese mes cuenta como 0
        return new Map([...por.values()].map(x => {
            const tipico = x.ventana / nVentana, razon = tipico > 0 ? x.v / tipico : null;
            let nivel; if (x.ultimoMes && x.ultimoMes < corte) nivel = 'inactivo'; else if (x.u >= UNIDADES_MIN && razon !== null && razon >= UMBRAL_REPUNTE) nivel = 'validado'; else nivel = x.v > 0 ? 'bajo' : 'sinmes';
            return [x.sku, { sku: x.sku, producto: x.producto, categoria: x.categoria, venta: x.v, unidades: x.u, previoVenta: x.pv, tipico, razon, ultimoMes: x.ultimoMes, totalVenta: x.totalVenta, nivel }];
        }));
    }

    /* Lista combinada, sin SKU repetidos. ev: resultado de evidencia(); masVendidos: top por categoría; ideas: coincidencias de «Para probar».
       Cada fila: { sku, producto, categoria, ideas[], motivos[], origen[], ev, nivel, sel } */
    function topPorCategoria(ev, filtro, n) {
        const por = {}; [...ev.values()].filter(x => x.venta > 0 && (!filtro || filtro(x.categoria, x))).sort((a, b) => b.venta - a.venta).forEach(x => { (por[x.categoria] = por[x.categoria] || []).push(x); });
        const out = []; Object.keys(por).sort((a, b) => por[b].reduce((s, x) => s + x.venta, 0) - por[a].reduce((s, x) => s + x.venta, 0)).forEach(c => por[c].slice(0, n || POR_CATEGORIA).forEach(x => out.push(x))); return out;
    }

    /* Busca cada idea en los nombres de producto. Devuelve { idea, tipo, categoria, motivo, sku|null, n, aviso } por idea.
       idea.excluir: textos que descartan una coincidencia (p. ej. «tramadol» para Paracetamol). Entre varias coincidencias elige el SKU de mayor venta en el mes y, si empata, de mayor venta total. */
    function coincidencias(ideas, ev, filtro, ausentes, completo) {
        const lista = [...ev.values()].filter(x => !filtro || filtro(x.categoria, x)).map(x => ({ x, n: norm(x.producto) })), aus = new Set((ausentes || []).map(norm));   // filtro: solo categorías que se pueden promocionar; ausentes: términos sin ventas en todo el catálogo
        return ideas.map(it => {
            const bs = (it.buscar || [it.nombre]).map(norm), ex = (it.excluir || []).map(norm);
            const c = lista.filter(({ n }) => bs.some(b => n.includes(b)) && !ex.some(e => n.includes(e))).map(o => o.x).sort((a, b) => (b.venta - a.venta) || (b.totalVenta - a.totalVenta));
            // «Por la marca»: el activo no está en el nombre del producto y se encontró por una marca que lo contiene; hay que confirmar que ese SKU lleve el activo.
            const propios = (it.propios || it.buscar || [it.nombre]).map(norm), porMarca = !!(c[0] && it.tipo === 'activo' && !propios.some(b => norm(c[0].producto).includes(b)));
            const marca = porMarca ? (it.buscar || []).map(norm).find(b => !propios.includes(b) && norm(c[0].producto).includes(b)) : '';
            return { idea: it.nombre, tipo: it.tipo, categoria: it.categoria, motivo: it.motivo, sku: c[0] ? c[0].sku : null, n: c.length, ausente: !c[0] && (completo || (aus.size > 0 && (it.buscar || [it.nombre]).map(norm).every(b => aus.has(b)))), aviso: it.aviso || '', nota: porMarca ? 'Coincide por la marca (' + marca + '): confirma que lleve ' + it.nombre.toLowerCase() : '' };
        });
    }

    // Solo una etiqueta informativa (no excluye ni desmarca): se detecta por el texto del nombre, así que un pediátrico con otro nombre no se marca.
    const PEDIATRICO = /\b(ped|pediatric[oa]s?|inf|infantil(es)?|pda|baby|bebe)\b/;
    const esPediatrico = producto => PEDIATRICO.test(norm(producto));
    function combinar(ev, masVendidos, coinc, etqRef) {
        const por = new Map();
        const meter = (x, motivo, idea, origen) => { let r = por.get(x.sku); if (!r) por.set(x.sku, r = { sku: x.sku, producto: x.producto, categoria: x.categoria, ideas: [], motivos: [], origen: [], ev: x, nivel: x.nivel, n: 1, aviso: '', notas: esPediatrico(x.producto) ? ['Pediátrico (por el nombre del producto)'] : [] });
            if (idea && !r.ideas.includes(idea)) r.ideas.push(idea); if (motivo && !r.motivos.includes(motivo)) r.motivos.push(motivo); if (!r.origen.includes(origen)) r.origen.push(origen); return r; };
        masVendidos.forEach(x => meter(x, 'De lo más vendido en ' + etqRef, '', 'vendido'));
        const sin = [];
        coinc.forEach(c => { if (c.sku) { const r = meter(ev.get(c.sku), c.motivo, c.idea, 'probar'); r.n = Math.max(r.n, c.n); if (c.aviso) r.aviso = c.aviso; if (c.nota && !r.notas.includes(c.nota)) r.notas.push(c.nota); } else sin.push({ sku: '', producto: '', categoria: c.categoria, ideas: [c.idea], motivos: [c.motivo], origen: ['probar'], ev: null, nivel: c.ausente ? 'ausente' : 'sin', n: 0, aviso: '', notas: [] }); });
        const filas = [...por.values(), ...sin];
        filas.forEach(r => { r.sel = !r.aviso && (r.nivel === 'validado' || r.nivel === 'bajo' || r.nivel === 'sinmes'); });
        return filas;
    }

    const ETQ = { validado: 'Validado con tus ventas', bajo: 'En catálogo · sin repunte', sinmes: 'En catálogo · sin ventas en el mes', inactivo: 'Sin ventas recientes', sin: 'No está entre tus 1,000 de mayor venta', ausente: 'Sin SKU con ventas en 13 meses · por agregar' };
    const idea = r => r.ideas.length ? r.ideas.join(' / ') : '';
    const mesEtq = ym => { const M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']; return M[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); };
    const redondea = v => Math.round(v);

    /* Texto para Excel: columnas separadas por tabulador, con encabezado. «Venta libre (Regulatorio)» queda vacía para que la llene Regulatorio. */
    /* Dónde promocionar, según el tipo: las dos herramientas del portal. Es una sugerencia por tipo, no un dato. */
    const dondeEtq = r => r.tipo === 'oferta' ? 'Oferta de producto' : r.tipo === 'banner' ? 'Banner onsite específico' : '';
    const motivoTxt = r => r.motivos.concat(r.notas || []).concat(r.tipo ? ['Dónde: ' + dondeEtq(r)] : []).join(' · ');
    const tipoEtq = r => r.tipo === 'oferta' ? 'No OTC · Solo oferta' : r.tipo === 'banner' ? 'OTC · Banner específico' : '';
    /* «Por qué» en lenguaje claro: cada cifra dice de qué mes es y contra qué se compara. «Regular» solo si vendió en el mes de este año y en el mismo mes del año anterior. */
    const mil = v => '$' + Math.round(v).toLocaleString('en-US');
    function lineaVenta(e, ref, nombre) {
        if (!e || !(e.venta > 0)) return `${nombre}: sin ventas en ${mesEtq(ref)}.`;
        const prev = mesEtq(sumaMes(ref, -12)); let t = `${nombre}: ${mil(e.venta)} y ${Math.round(e.unidades).toLocaleString('en-US')} unidades en ${mesEtq(ref)}`;
        if (e.razon !== null && e.razon !== undefined && e.tipico > 0) t += `; es ${e.razon.toFixed(2)} veces su mes típico (${mil(e.tipico)})`;
        t += e.previoVenta > 0 ? `; en ${prev} vendió ${mil(e.previoVenta)}, así que vende en ambos meses (regular)` : `; en ${prev} no vendió: despegó este año`;
        return t + (e.unidades < 5 ? '. Base baja (menos de 5 unidades).' : '.');
    }
    function tendenciaCat(cat, idx) {
        if (idx === null || idx === undefined) return 'Sin lectura de tendencia para esta categoría.';
        const v = idx.toFixed(2), p = Math.round(Math.abs(1 - idx) * 100);
        if (idx < 0.95) return `${cat} vendió ${p} % menos que un mes típico (${v} veces). Es una apuesta de prueba, no una base segura.`;
        if (idx > 1.05) return `${cat} vendió ${p} % más que un mes típico (${v} veces): la demanda va arriba de lo normal.`;
        return `${cat} vendió como un mes típico (${v} veces).`;
    }
    /* Columnas de la ficha por producto: mensaje y dónde vienen del tema (propuesta); el porqué junta temporada, tendencia de la categoría y la venta del producto. */
    function fichaFila(r, ref) {
        const f = r.ficha || {}, e = r.ev, partes = [];
        if (r.temaTxt) partes.push('Temporada: ' + r.temaTxt);
        partes.push('Tendencia: ' + tendenciaCat(r.categoria, r.idxCat));
        if (e) partes.push('En ' + mesEtq(ref).split(' ')[0] + ': ' + lineaVenta(e, ref, r.producto || 'Producto'));
        return { mensaje: f.mensaje || '', donde: (f.donde || []).join(' · '), porque: partes.join(' ') };
    }
    function paraExcel(filas, ref) {
        const enc = ['Categoría', 'Oferta / temporalidad', 'Idea', 'SKU', 'Producto', 'Tipo de comunicación', 'Motivo', 'Venta ' + mesEtq(ref), 'Unidades ' + mesEtq(ref), 'Mes típico (12 meses previos)', 'Venta ' + mesEtq(sumaMes(ref, -12)), 'Último mes con venta', 'Evidencia', 'Mensaje central (propuesta)', 'Dónde va (propuesta)', 'Por qué (temporada, tendencia y venta)', 'Venta libre (Regulatorio)'];
        const limpia = s => String(s === null || s === undefined ? '' : s).replace(/[\t\r\n]+/g, ' ');
        return [enc.join('\t')].concat(filas.filter(r => r.sel).map(r => { const e = r.ev;
            const fi = fichaFila(r, ref); return [r.categoria, r.tema || '', idea(r), r.sku, r.producto, tipoEtq(r), motivoTxt(r), e ? redondea(e.venta) : '', e ? redondea(e.unidades) : '', e ? redondea(e.tipico) : '', e ? redondea(e.previoVenta) : '', e ? e.ultimoMes : '', ETQ[r.nivel], fi.mensaje, fi.donde, fi.porque, ''].map(limpia).join('\t'); })).join('\n');
    }
    /* Texto para la parrilla: por categoría, una línea por producto y, aparte, lo que no está entre los 1,000 de mayor venta. */
    function paraParrilla(filas, titulo) {
        const por = new Map(); filas.filter(r => r.sel).forEach(r => { if (!por.has(r.categoria)) por.set(r.categoria, []); por.get(r.categoria).push(r); });
        let t = titulo; por.forEach((rs, cat) => { const tema = rs.find(r => r.tema); t += '\n\n' + String(cat).toUpperCase() + (tema ? ' · ' + tema.tema : '');
            rs.filter(r => r.sku).forEach(r => { t += `\n- ${idea(r) ? idea(r) + ' · ' : ''}SKU ${r.sku} · ${r.producto}${r.tipo === 'oferta' ? ' · No OTC · solo oferta' : r.tipo === 'banner' ? ' · OTC' : ''}`; });
            const sin = rs.filter(r => !r.sku && r.nivel !== 'ausente').map(idea), aus = rs.filter(r => r.nivel === 'ausente').map(idea);
            if (sin.length) t += `\n  Por revisar en el catálogo: ${sin.join(', ')}`; if (aus.length) t += `\n  Por agregar al catálogo (sin ventas en 13 meses): ${aus.join(', ')}`; });
        return t.trim();
    }
    /* Productos de categorías de venta libre que se comunican como solo oferta por la lista de exclusiones (prescripción o alta especialidad mal clasificada). */
    function excluidos(ev, categoriaOk, motivoDe) { return [...ev.values()].filter(x => categoriaOk(x.categoria) && motivoDe(x.sku, x.producto)).map(x => ({ sku: x.sku, producto: x.producto, categoria: x.categoria, motivo: motivoDe(x.sku, x.producto), venta: x.venta })).sort((a, b) => b.venta - a.venta); }
    /* Junta las filas por SKU y mes de la base (top 1,000) con las de la búsqueda de ideas en todo el catálogo, sin duplicar SKU. */
    function unirFilas(base, extra) { const ya = new Set(base.map(f => f.sku)); return base.concat((extra || []).filter(f => !ya.has(f.sku))); }
    function resumen(filas) { const c = { validado: 0, bajo: 0, sinmes: 0, inactivo: 0, sin: 0, ausente: 0 }; filas.forEach(r => { c[r.nivel]++; }); return c; }

    const API = { tipoEtq, dondeEtq, esPediatrico, excluidos, unirFilas, evidencia, topPorCategoria, coincidencias, combinar, paraExcel, paraParrilla, lineaVenta, tendenciaCat, fichaFila, resumen, ETQ, mesEtq, sumaMes, CONST: { UMBRAL_REPUNTE, UNIDADES_MIN, MESES_INACTIVO, POR_CATEGORIA } };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioCopiar = API;
})(typeof window !== 'undefined' ? window : globalThis);
