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
    const UMBRAL_REPUNTE = 1.3, UNIDADES_MIN = 5, MESES_INACTIVO = 3, POR_CATEGORIA = 10, META_SKU = 230;   // Reglas estructurales del motor (no se configuran). META_SKU: tamaño de la lista de trabajo de cada mes (enero salió con unos 230).
    /* Parámetros comerciales: SOLO de calendario-config.js (meses mínimos con venta, concentración de compra puntual, caída que restringe el espacio principal). Aquí no se repiten valores. */
    const CFG = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./calendario-config.js') : root.CalendarioConfig;
    const sinHistoria = n => n < CFG.valor('MESES_MIN_CON_VENTA');
    const pocaDe = e => e.mesesActivos !== undefined && e.mesesActivos !== null ? sinHistoria(e.mesesActivos) : !!e.pocaHistoria;
    const concentrada = e => e.concentracion !== null && e.concentracion !== undefined && Math.round(e.concentracion * 1e6) / 1e4 > CFG.valor('CONCENTRACION_COMPRA_PUNTUAL_PCT');
    /* Antecedente válido (regla estructural, no configurable): el mismo mes del año anterior con venta y al menos UNIDADES_MIN (5) unidades, el mismo piso que exige B.
       Una venta previa de 1 a 4 unidades es un rastro, no una base: no sostiene A ni exime de la revisión de compra puntual. Sin unidades registradas no se puede verificar y no cuenta. */
    const antecedenteDe = e => e.previoVenta > 0 && e.previoUnidades >= UNIDADES_MIN;
    const puntualDe = e => concentrada(e) && !antecedenteDe(e);   // compra puntual: mes concentrado y sin antecedente válido en el mismo mes del año anterior
    const caidaFuerte = pct => pct !== null && pct !== undefined && pct <= -CFG.valor('CAIDA_UNIDADES_PRINCIPAL_PCT');
    const sumaMes = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
    const num = v => Number(v || 0);
    const hayU = v => v !== null && v !== undefined && !(typeof v === 'string' && v.trim() === '') && isFinite(Number(v));   // dato de unidades presente: un cero real sí cuenta; vacío, nulo o ausente no
    /* Textos: singular y plural, y porcentajes que no esconden lo que decide la regla (99.7 % no se muestra como 100 %; 80.4 % no se muestra como 80 % cuando la regla dice «más de 80 %»). */
    const plural = (n, uno, varios) => Number(n) === 1 ? '1 ' + uno : Number(n).toLocaleString('en-US') + ' ' + varios;
    const uds = n => plural(n, 'unidad', 'unidades');
    /* Confianza de la evidencia (INFORMATIVA: no cambia clasificación, prioridad, exposición, cifras, crecimiento ni el antecedente de 5 unidades; no excluye nada).
       Baja confianza = hay crecimiento en pesos contra el mismo mes del año anterior (venta del mes > venta de ese mes, ambas conocidas) que SOLO se sostiene en ese antecedente:
       el resto del historial no pasa la historia mínima (MESES_MIN_CON_VENTA) o este mes concentra más de CONCENTRACION_COMPRA_PUNTUAL_PCT de lo vendido en 13 meses; son los dos controles
       de los que el antecedente válido exime. No introduce ningún umbral nuevo: usa los dos parámetros existentes y el antecedente. Sin unidades o sin venta previa no hay crecimiento comparable
       y no se etiqueta (el dato faltante no se interpreta como cero). */
    const confianzaDe = e => {
        const alta = { baja: false, motivos: [], texto: '' };
        if (!e || !(e.previoVenta > 0 && e.venta > e.previoVenta) || !antecedenteDe(e)) return alta;
        const motivos = [];
        if (pocaDe(e)) motivos.push(e.mesesActivos !== undefined && e.mesesActivos !== null ? `solo ${plural(e.mesesActivos, 'mes con venta', 'meses con venta')} en los 12 previos (se piden ${CFG.valor('MESES_MIN_CON_VENTA')})` : 'historia insuficiente en los 12 meses previos');
        if (concentrada(e)) motivos.push(`este mes reúne ${pctTxt(e.concentracion * 100, { sobre: CFG.valor('CONCENTRACION_COMPRA_PUNTUAL_PCT') })} % de lo vendido en 13 meses`);
        if (!motivos.length) return alta;
        return { baja: true, motivos, texto: 'Baja confianza: crecimiento calculado sobre una base histórica reducida. Lo sostiene el antecedente de ' + uds(e.previoUnidades) + ' del mismo mes del año anterior; ' + motivos.join(' y ') + '.' };
    };
    function pctTxt(p, o) {   // o.sobre: el valor mostrado debe quedar por encima; o.desde: debe quedar en este valor o por encima
        for (let d = 0; d <= 4; d++) { const s = p.toFixed(d), n = +s; if ((p < 100 ? n < 100 : true) && (p > 0 ? n > 0 : true) && (!o || o.sobre === undefined || n > o.sobre) && (!o || o.desde === undefined || n >= o.desde)) return s; }
        return p.toFixed(4);
    }

    /* Configuración con la que se armó una evidencia: versión del contrato de parámetros y valores. La evidencia es función de (filas, mes, parámetros): si cambian los parámetros, se reconstruye. */
    const huellaDe = p => 'v' + CFG.VERSION + ':' + CFG.NOMBRES.map(n => n + '=' + p[n]).join(';');
    const configUsada = () => { const p = CFG.actual(); return Object.freeze({ version: CFG.VERSION, parametros: Object.freeze(p), huella: huellaDe(p) }); };
    const vigente = e => !e || !e.config || e.config.huella === huellaDe(CFG.actual());   // una evidencia sin configuración (armada a mano en pruebas) no se marca como vencida
    /* Evidencia de un SKU buscándolo por su código o, si no está, por su clave (el mismo producto escrito en otro formato). */
    const INDICE = new WeakMap();
    function evPorSku(ev, sku) {
        if (!ev) return undefined; const e = ev.get(sku); if (e) return e;
        let ix = INDICE.get(ev); if (!ix || ix.n !== ev.size) { ix = { n: ev.size, m: new Map() }; ev.forEach(x => { if (!ix.m.has(claveSku(x.sku))) ix.m.set(claveSku(x.sku), x); }); INDICE.set(ev, ix); }
        return ix.m.get(claveSku(sku));
    }
    /* Una fila por SKU con su evidencia. filas: [{ sku, producto, categoria, mes, unidades, venta }]; ref: 'YYYY-MM'; ultima: 'YYYY-MM-DD' (última fecha con datos). */
    const SKUM = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./calendario-sku.js') : root.CalendarioSku, claveSku = SKUM.claveSku;   // misma función que usa calendario-contexto.js para las exclusiones (calendario-sku.js)
    function evidencia(filas, ref, ultima, desdeMes) {
        const por = new Map(), previo = sumaMes(ref, -12), desde = sumaMes(ref, -12), hasta = sumaMes(ref, -1), corte = sumaMes(String(ultima).slice(0, 7), -(MESES_INACTIVO - 1));
        const minMes = desdeMes || filas.reduce((m, f) => (!m || f.mes < m ? f.mes : m), '');   // primer mes con datos: antes de él no hay ventas registradas (no son «cero»)
        // El mismo código de barras llega a veces con y sin cero inicial (UPC de 12 dígitos y EAN de 13): es un solo producto. Sin unificar, el año anterior queda partido y el producto parece nuevo.
        const alias = new Map(); filas.forEach(f => { const k = claveSku(f.sku), a0 = alias.get(k); if (!a0) alias.set(k, { sku: f.sku, mes: num(f.venta) > 0 ? f.mes : '', todos: new Set([f.sku]) }); else { a0.todos.add(f.sku); if (num(f.venta) > 0 && f.mes > a0.mes) { a0.mes = f.mes; a0.sku = f.sku; } } });
        filas = filas.map(f => { const a0 = alias.get(claveSku(f.sku)); return a0.sku === f.sku ? f : Object.assign({}, f, { sku: a0.sku }); });
        filas.forEach(f => {
            let x = por.get(f.sku); if (!x) por.set(f.sku, x = { sku: f.sku, producto: f.producto, categoria: f.categoria, u: 0, v: 0, pv: 0, pu: 0, filasRef: false, uOk: false, filasPrev: false, puOk: false, ventana: 0, activos: new Set(), ultimoMes: '', totalVenta: 0 });
            x.totalVenta += num(f.venta);
            if (f.mes === ref) { x.u += num(f.unidades); x.filasRef = true; if (hayU(f.unidades)) x.uOk = true; x.v += num(f.venta); x.producto = f.producto; x.categoria = f.categoria; }
            if (f.mes === previo) { x.pv += num(f.venta); x.pu += num(f.unidades); x.filasPrev = true; if (hayU(f.unidades)) x.puOk = true; }
            if (f.mes >= desde && f.mes <= hasta) { x.ventana += num(f.venta); if (num(f.venta) > 0) x.activos.add(f.mes); }
            if (num(f.venta) > 0 && f.mes > x.ultimoMes) x.ultimoMes = f.mes;
        });
        const mesesVentana = Array.from({ length: 12 }, (_, i) => sumaMes(ref, -12 + i)).filter(m => m >= minMes).length, previoCubierto = previo >= minMes;   // meses de la ventana que sí tienen datos; el SKU sin fila en un mes con datos cuenta como 0
        const config = configUsada();
        return new Map([...por.values()].map(x => {
            const tipico = mesesVentana > 0 ? x.ventana / mesesVentana : 0, mesesActivos = x.activos.size, pocaHistoria = sinHistoria(mesesActivos), razon = mesesVentana === 12 && tipico > 0 && !pocaHistoria ? x.v / tipico : null, concentracion = x.v + x.ventana > 0 ? x.v / (x.v + x.ventana) : null;   // con menos de 12 meses de historia no hay repunte: el promedio saldría bajo y todo parecería repunte
            let nivel; if (x.ultimoMes && x.ultimoMes < corte) nivel = 'inactivo'; else if (x.u >= UNIDADES_MIN && razon !== null && razon >= UMBRAL_REPUNTE) nivel = 'validado'; else nivel = x.v > 0 ? 'bajo' : 'sinmes';
            return [x.sku, { sku: x.sku, producto: x.producto, categoria: x.categoria, venta: x.v, unidades: x.filasRef && !x.uOk ? null : x.u, previoVenta: previoCubierto ? x.pv : null, previoUnidades: previoCubierto ? (x.filasPrev && !x.puOk ? null : x.pu) : null, mesesVentana, mesesActivos, pocaHistoria, concentracion, tipico, razon, ultimoMes: x.ultimoMes, skusUnidos: [...alias.get(claveSku(x.sku)).todos].sort(), totalVenta: x.totalVenta, nivel, mesRef: ref, mesPrevio: previo, config }];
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

    /* Completa la lista hasta la meta (unos 230 SKU) cuando los 10 de mayor venta por categoría y las ideas del mes no alcanzan.
       Orden de prioridad: 1) vendieron en el mes de referencia, primero las categorías de los temas del mes; 2) están en catálogo y venden en otros meses.
       Nunca repite un SKU ni mete inactivos (sin ventas en los últimos 3 meses). Devuelve [{ x, tramo }]; tramo 1 = vendió en el mes, 2 = vende en otros meses. */
    function completar(ev, filtro, base, coinc, catsTema, meta) {
        const ya = new Set(base.map(x => x.sku)); (coinc || []).forEach(c => { if (c.sku) ya.add(c.sku); });
        const sinSku = (coinc || []).filter(c => !c.sku).length, faltan = (meta || META_SKU) - ya.size - sinSku; if (faltan <= 0) return [];
        const tema = new Set((catsTema || []).map(norm)), cand = [...ev.values()].filter(x => !ya.has(x.sku) && x.nivel !== 'inactivo' && (!filtro || filtro(x.categoria, x)));
        const orden = (a, b) => (tema.has(norm(b.categoria)) - tema.has(norm(a.categoria))) || ((b.venta - a.venta) || (b.totalVenta - a.totalVenta));
        const t1 = cand.filter(x => x.venta > 0).sort(orden), t2 = cand.filter(x => !(x.venta > 0) && x.totalVenta > 0).sort(orden);
        return t1.map(x => ({ x, tramo: 1 })).concat(t2.map(x => ({ x, tramo: 2 }))).slice(0, faltan);
    }

    // Solo una etiqueta informativa (no excluye ni desmarca): se detecta por el texto del nombre, así que un pediátrico con otro nombre no se marca.
    const PEDIATRICO = /\b(ped|pediatric[oa]s?|inf|infantil(es)?|pda|baby|bebe)\b/;
    const esPediatrico = producto => PEDIATRICO.test(norm(producto));
    function combinar(ev, masVendidos, coinc, etqRef, extras) {
        const por = new Map();
        const meter = (x, motivo, idea, origen) => { let r = por.get(x.sku); if (!r) por.set(x.sku, r = { sku: x.sku, producto: x.producto, categoria: x.categoria, ideas: [], motivos: [], origen: [], ev: x, nivel: x.nivel, n: 1, aviso: '', notas: esPediatrico(x.producto) ? ['Pediátrico (por el nombre del producto)'] : [] });
            if (idea && !r.ideas.includes(idea)) r.ideas.push(idea); if (motivo && !r.motivos.includes(motivo)) r.motivos.push(motivo); if (!r.origen.includes(origen)) r.origen.push(origen); return r; };
        masVendidos.forEach(x => meter(x, 'De lo más vendido en ' + etqRef, '', 'vendido'));
        (extras || []).forEach(e => meter(e.x, e.tramo === 1 ? 'Con ventas en ' + etqRef : 'En catálogo: vende en otros meses del año', '', e.tramo === 1 ? 'vendido' : 'catalogo'));
        const sin = [];
        coinc.forEach(c => { if (c.sku) { const r = meter(ev.get(c.sku), c.motivo, c.idea, 'probar'); r.n = Math.max(r.n, c.n); if (c.aviso) r.aviso = c.aviso; if (c.nota && !r.notas.includes(c.nota)) r.notas.push(c.nota); } else sin.push({ sku: '', producto: '', categoria: c.categoria, ideas: [c.idea], motivos: [c.motivo], origen: ['probar'], ev: null, nivel: c.ausente ? 'ausente' : 'sin', n: 0, aviso: '', notas: [] }); });
        const filas = [...por.values(), ...sin];
        filas.forEach(r => { r.sel = !r.aviso && (r.nivel === 'validado' || r.nivel === 'bajo' || r.nivel === 'sinmes'); });
        return filas;
    }

    const ETQ = { validado: 'Validado con tus ventas', bajo: 'En catálogo · sin repunte', sinmes: 'En catálogo · sin ventas en el mes', inactivo: 'Sin ventas recientes', sin: 'No está entre tus 1,000 de mayor venta', ausente: 'Sin SKU con ventas en 13 meses · por agregar' };
    /* Bloque de cada fila: «se vende hoy» (viene de las ventas), «lo pide la temporada» (viene de una idea del mes), las dos cosas, o «por agregar» (idea sin SKU con ventas). */
    const BLOQUE = { vende: 'Se vende hoy', ambos: 'Se vende y lo pide la temporada', temporada: 'Lo pide la temporada (posible)', agregar: 'Por agregar al catálogo' };
    const bloqueDe = r => r.nivel === 'ausente' ? 'agregar' : (r.origen || []).includes('probar') ? ((r.origen || []).some(o => o === 'vendido' || o === 'catalogo') || (r.ev && r.ev.venta > 0) ? 'ambos' : 'temporada') : 'vende';
    const idea = r => r.ideas.length ? r.ideas.join(' / ') : '';
    const mesEtq = ym => { const M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']; return M[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); };
    const redondea = v => Math.round(v);
    const cel = v => v === null || v === undefined || v === '' || !isFinite(Number(v)) ? '' : Math.round(Number(v));   // celda numérica: lo que falta queda vacío, nunca 0 ni NaN

    /* Texto para Excel: columnas separadas por tabulador, con encabezado. «Venta libre (Regulatorio)» queda vacía para que la llene Regulatorio. */
    /* Dónde promocionar, según el tipo: las dos herramientas del portal. Es una sugerencia por tipo, no un dato. */
    const dondeEtq = r => r.tipo === 'oferta' ? 'Oferta de producto' : r.tipo === 'banner' ? 'Banner onsite específico' : '';
    const motivoTxt = r => r.motivos.concat(r.notas || []).concat(r.tipo ? ['Dónde: ' + dondeEtq(r)] : []).join(' · ');
    const tipoEtq = r => r.tipo === 'oferta' ? 'No OTC · Solo oferta' : r.tipo === 'banner' ? 'OTC · Banner específico' : '';
    /* «Por qué» en lenguaje claro: cada cifra dice de qué mes es y contra qué se compara. «Regular» solo si vendió en el mes de este año y en el mismo mes del año anterior. */
    const mil = v => '$' + Math.round(v).toLocaleString('en-US');
    function lineaVenta(e, ref, nombre) {
        if (!e || !(e.venta > 0)) return `${nombre}: sin ventas en ${mesEtq(ref)}.`;
        const prev = mesEtq(sumaMes(ref, -12)); let t = `${nombre}: ${mil(e.venta)}${e.unidades === null || e.unidades === undefined || !isFinite(Number(e.unidades)) ? ' (sin dato de unidades)' : ' y ' + uds(Math.round(e.unidades))} en ${mesEtq(ref)}`;
        if (e.razon !== null && e.razon !== undefined && e.tipico > 0) t += `; es ${e.razon.toFixed(2)} veces su mes típico (${mil(e.tipico)})`;
        t += e.previoVenta === null ? `; no hay datos de ${prev} para comparar` : e.previoVenta > 0 ? (antecedenteDe(e) ? `; en ${prev} vendió ${mil(e.previoVenta)}, así que vende en ambos meses (regular)` : `; en ${prev} vendió ${mil(e.previoVenta)} (${e.previoUnidades === null || e.previoUnidades === undefined || !isFinite(Number(e.previoUnidades)) ? 'sin dato de unidades' : uds(e.previoUnidades)}): menos de ${UNIDADES_MIN} unidades, no se toma como antecedente ni como venta regular`) : `; en ${prev} no vendió (producto nuevo, cambio de SKU o sin ventas)`;
        return t + (hayU(e.unidades) && e.unidades < UNIDADES_MIN ? '. Base baja (menos de 5 unidades).' : '.');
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

    /* ---- Ficha de decisión comercial por producto. Todo sale de las ventas del Calendario y de las reglas del equipo; no usa margen, precio ni disponibilidad. ---- */
    const NO_CALC = 'No calculable con los datos disponibles';
    /* Variación absoluta (actual − previo) y porcentual (((actual ÷ previo) − 1) × 100). Sin dato, sin base o con ceros no se calcula un porcentaje: la ausencia de dato nunca se convierte en cero ni en crecimiento. */
    function variacion(actual, previo) {
        const ok = v => v !== null && v !== undefined && v !== '' && isFinite(Number(v));
        if (!ok(actual) || !ok(previo)) return { abs: null, pct: null, nota: NO_CALC };
        const a = Number(actual), p = Number(previo);
        if (p < 0 || a < 0) return { abs: a - p, pct: null, nota: 'Venta neta negativa en uno de los periodos (devoluciones mayores que ventas): sin porcentaje' };   // en los datos reales hay filas de devolución con venta negativa
        if (p === 0 && a === 0) return { abs: 0, pct: null, nota: 'Sin ventas en ambos periodos' };
        if (p === 0) return { abs: a, pct: null, nota: 'Sin venta el año anterior (producto nuevo, cambio de SKU o sin ventas): sin porcentaje' };
        return { abs: a - p, pct: Math.round((a / p - 1) * 1e8) / 1e6, nota: '' };
    }
    const nV = v => v === null || v === undefined ? '' : Math.round(v * 10) / 10;
    /* Clasificación comercial A/B/C/D, con jerarquía y sin contradicciones:
       Información insuficiente = no hay evidencia (sin ventas cargadas y sin idea del mes), o el SKU está inactivo (sin ventas recientes) y nada más lo respalda.
       A demanda comprobada = ≥5 unidades en el mes, no inactivo, y vendió también el mismo mes del año anterior o repunta ≥1.3× contra sus 12 meses previos completos.
       B crecimiento = ≥5 unidades en ambos años, pesos ≥ +20 % y unidades que no bajan (si las unidades bajan, es precio o mezcla, no crecimiento).
       C oportunidad estacional = idea del mes (temporada o evento con justificación documentada).
       D desarrollo = solo si no hay A, B ni C y existe una justificación: poca venta, o vende en otros meses del año. Nunca coexiste con A, B ni C.
       El orden de lectura es A, B, C, D; una fila puede tener varias de A, B y C. Cambio de SKU o de categoría: el SKU nuevo no tiene año anterior, así que no puede ser B. */
    function clasificar(r) {
        const e = r.ev, b = bloqueDe(r), cod = [], por = [], falta = []; let caida = null;
        if (b === 'agregar') return { codigos: ['D'], principal: 'D', texto: 'D. Oportunidad de desarrollo: hay una idea de temporada sin SKU con ventas en 13 meses (por agregar)', por: ['Idea de temporada sin SKU con ventas'], falta: ['Sin ventas: no se puede medir; es una hipótesis por validar'], insuficiente: false };
        const sinDato = !e, inactivo = e && e.nivel === 'inactivo', delMes = b === 'ambos' || b === 'temporada';
        if (e && !inactivo && e.venta > 0 && e.unidades >= UNIDADES_MIN) {
            const vp = variacion(e.venta, e.previoVenta), vu = variacion(e.unidades, e.previoUnidades), poca = pocaDe(e), regular = e.mesesActivos !== undefined && !poca, puntual = puntualDe(e);
            const antecedente = antecedenteDe(e);
            if (antecedente) { cod.push('A'); por.push('vendió también en el mismo mes del año anterior (al menos ' + UNIDADES_MIN + ' unidades)'); }
            else if (puntual) falta.push(`Venta concentrada: este mes reúne ${pctTxt(e.concentracion * 100, { sobre: CFG.valor('CONCENTRACION_COMPRA_PUNTUAL_PCT') })} % de lo vendido en 13 meses y no tiene antecedente válido en el mismo mes del año anterior; puede ser compra puntual o lanzamiento, no demanda de temporada`);
            else if (!poca && e.razon !== null && e.razon !== undefined && e.razon >= UMBRAL_REPUNTE) { cod.push('A'); por.push(`repunta ${e.razon.toFixed(2)}× su mes típico (12 meses previos completos)`); }
            else if (e.previoVenta === null && regular) { cod.push('A'); por.push(`vende de forma regular (con venta en ${plural(e.mesesActivos, 'mes previo', 'meses previos')}); solo hay un año de datos para este mes`); falta.push('Sin el mismo mes del año anterior: demanda observada en un solo año, sin comparación'); }
            else if (poca) falta.push(`Producto nuevo o relanzado: vendió en ${e.mesesActivos} de los 12 meses previos; sin historia suficiente para llamarlo demanda de temporada`);
            if (vu.pct !== null && e.previoUnidades >= UNIDADES_MIN && caidaFuerte(vu.pct)) { caida = vu.pct; falta.push(`Cae ${pctTxt(Math.abs(vu.pct), { desde: CFG.valor('CAIDA_UNIDADES_PRINCIPAL_PCT') })} % en unidades contra el mismo mes del año anterior: validar la causa (precio, quiebre de inventario, competencia) antes de darle espacio principal`); }
            if (vp.pct !== null && vu.pct !== null && e.previoUnidades >= UNIDADES_MIN && vp.pct >= 20 && vu.pct > 0) { cod.push('B'); por.push(`pesos ${vp.pct >= 0 ? '+' : ''}${vp.pct.toFixed(1)} % y unidades ${vu.pct >= 0 ? '+' : ''}${vu.pct.toFixed(1)} % contra el mismo mes del año anterior`); }
            else if (vp.pct !== null && vp.pct >= 20 && vu.pct !== null && vu.pct <= 0) falta.push('Sube en pesos pero no en unidades: puede ser precio o mezcla, no se cuenta como crecimiento');
            else if (e.previoVenta === null) falta.push('Sin datos del mismo mes del año anterior: no se puede medir crecimiento');
            else if (e.previoVenta === 0) falta.push('Sin venta el año anterior: no hay base para medir crecimiento');
            if (e.previoVenta > 0 && !antecedente) falta.push(e.previoUnidades === null || e.previoUnidades === undefined || !isFinite(Number(e.previoUnidades)) ? `Hay venta el mismo mes del año anterior pero sin unidades registradas (el antecedente pide al menos ${UNIDADES_MIN}): no se puede verificar ni tomar como demanda comprobada de temporada` : `Vendió solo ${uds(e.previoUnidades)} el mismo mes del año anterior (el antecedente pide al menos ${UNIDADES_MIN}): no se toma como demanda comprobada de temporada`);
            if (e.razon === null && e.mesesVentana !== undefined && e.mesesVentana < 12) falta.push(`Solo ${e.mesesVentana} de 12 meses previos con datos: sin comparación contra el mes típico`);
        } else if (e && e.venta > 0 && !inactivo) falta.push(hayU(e.unidades) ? 'Menos de 5 unidades en el mes: base baja, no concluyente' : 'Sin dato de unidades en el mes: no se puede verificar la base mínima de 5 unidades, no concluyente');
        if (inactivo) falta.push('Sin ventas recientes: no se usa como evidencia de demanda');
        if (delMes) { cod.push('C'); por.push('lo pide la temporada o el evento del mes'); }
        if (!cod.length) {
            const just = e && !inactivo && e.venta > 0 ? (e.unidades >= UNIDADES_MIN && (pocaDe(e) || puntualDe(e)) ? 'producto nuevo, relanzado o con compra puntual: vende este mes pero sin historia para saber si es temporada' : 'poca venta en el mes (prueba de exposición)') : (r.origen || []).includes('catalogo') && !inactivo ? 'en catálogo, vende en otros meses del año' : '';
            if (just) { cod.push('D'); por.push(just); }
        }
        if (!cod.length) return { codigos: [], principal: null, texto: 'Información insuficiente: sin evidencia que sostenga una clasificación (pendiente de validación)', por: [], falta: falta.concat(sinDato ? ['Sin ventas cargadas para este SKU'] : []), insuficiente: true };
        const NOM = { A: 'A. Demanda comprobada', B: 'B. Crecimiento', C: 'C. Oportunidad estacional', D: 'D. Oportunidad de desarrollo' };
        return { codigos: cod, principal: cod[0], texto: cod.map(c => NOM[c]).join(' + ') + ' (' + por.join('; ') + ')', por, falta, caida, insuficiente: false };
    }
    const oportunidadDe = r => { const c = clasificar(r); return [c.texto]; };
    /* Matriz regulatoria. La clasificación es la REGLA INTERNA del equipo (banner = venta libre; solo oferta = sin banner), no una clasificación sanitaria oficial; no autoriza ninguna comunicación.
       Tipos de comunicación: 1 potencialmente permitida, sujeta a revisión · 2 informativa · 3 de servicio · 4 requiere revisión regulatoria · 5 no elegible para comunicación promocional pública. */
    const SENSIBLES = /sexual/i;
    const FAMILIA = [[/medicion/, 'dispositivo o equipo de medición'], [/curacion/, 'material de curación'], [/vitamina/, 'suplemento'], [/nutricion/, 'nutrición'], [/dermocosm/, 'dermocosmético'], [/cuidado personal|cuidado oral|bebe/, 'cuidado personal'], [/sexual/, 'bienestar sexual'], [/sueros/, 'suero o rehidratación']];
    const familiaDe = cat => { const n = String(cat || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), f = FAMILIA.find(([re]) => re.test(n)); return f ? f[1] : 'producto de salud'; };
    function regulatorioDe(r) {
        const base = { responsable: 'Regulatorio', familia: 'Familia por categoría del catálogo (no es clasificación sanitaria): ' + familiaDe(r.categoria) };
        if (r.tipo === 'oferta') return Object.assign(base, { clasif: 'Regla interna «solo oferta» (no implica por sí sola prescripción; Regulatorio confirma la clasificación)', comunicacion: '3. Comunicación de servicio y navegación (buscador, envío, atención)', restriccion: 'No va en hero, banners ni carruseles', estatus: 'No elegible para comunicación promocional pública' });
        if (r.tipo === 'banner' && (SENSIBLES.test(r.categoria || '') || r.canalTema === 'validar')) return Object.assign(base, { clasif: 'Regla interna «venta libre» (no es clasificación sanitaria oficial)', comunicacion: r.canalTema === 'validar' ? '2. Comunicación informativa, sin promoción, hasta la validación' : '4. Requiere revisión regulatoria antes de cualquier mensaje', restriccion: 'Texto sobrio; sin promesas terapéuticas; ' + (SENSIBLES.test(r.categoria || '') ? 'categoría sensible' : 'tema marcado «validar con Regulatorio»'), estatus: 'Requiere revisión regulatoria' });
        if (r.tipo === 'banner') return Object.assign(base, { clasif: 'Regla interna «venta libre» (no es clasificación sanitaria oficial; no autoriza por sí sola ninguna comunicación)', comunicacion: '1. Comunicación comercial potencialmente permitida, sujeta a revisión', restriccion: 'Sin promesas terapéuticas ni claims sin sustento', estatus: 'Pendiente de revisión' });
        return Object.assign(base, { clasif: 'Sin clasificación conocida', comunicacion: '4. Requiere revisión regulatoria antes de cualquier mensaje', restriccion: 'Sin información', estatus: 'Información insuficiente' });
    }
    /* Exposición recomendada, con su porqué. Nunca sale solo de la prioridad del tema ni de la fecha: pide evidencia propia del SKU (A o B), prioridad P1 del tema y que la regulación no lo limite. */
    const MOD = { principal: 'Exposición principal: hero, módulo destacado o entrada a la categoría', secundaria: 'Exposición secundaria: carrusel, banner secundario, módulo de categoría o acceso rápido', tactica: 'Exposición táctica: venta cruzada, complementarios, descubrimiento o recomendación de temporada' };
    function exposicion(r, periodo) {
        const e = r.ev, c = clasificar(r), rg = regulatorioDe(r), tiene = x => c.codigos.includes(x), out = (nivel, texto, razon) => ({ nivel, texto, razon, falta: c.falta, canal: 'E-commerce y App', periodo: periodo || '', objetivo: r.objetivo || '' });
        if (rg.estatus === 'No elegible para comunicación promocional pública') return out('ninguna', 'Sin exposición promocional: solo comunicación de servicio, buscador y navegación', 'Regla interna «solo oferta»: Regulatorio decide la comunicación.');
        if (bloqueDe(r) === 'agregar' || !r.sku) return out('ninguna', 'Sin exposición hasta incorporarlo al catálogo', 'No tiene SKU con ventas: no hay evidencia.');
        if (c.insuficiente) return out('pendiente', 'Pendiente de validación: evidencia insuficiente', 'No hay evidencia para recomendar una ubicación.');
        const limitada = rg.estatus === 'Requiere revisión regulatoria' || rg.estatus === 'Información insuficiente';
        if ((tiene('A') || tiene('B')) && r.prio === 'P1' && !limitada && c.caida === null && e && e.unidades >= UNIDADES_MIN) return out('principal', MOD.principal, `Evidencia propia (${c.por.slice(0, 2).join('; ')}) y tema P1 (pico confirmado en una categoría relevante).`);
        if (tiene('A') || tiene('B') || (tiene('C') && e && e.venta > 0 && e.unidades >= UNIDADES_MIN)) return out('secundaria', MOD.secundaria + (limitada ? ' (sujeta a revisión regulatoria)' : ''), `Evidencia propia suficiente (${c.por[0]}) ` + (c.caida !== null ? `pero cae ${pctTxt(Math.abs(c.caida), { desde: CFG.valor('CAIDA_UNIDADES_PRINCIPAL_PCT') })} % en unidades contra el año anterior: no se le da espacio principal hasta entender la causa.` : r.prio === 'P1' && limitada ? 'pero la regulación limita el espacio principal.' : 'sin que el tema alcance P1 o sin pico confirmado: no justifica el espacio principal.'));
        return out('tactica', MOD.tactica, 'Poca base o solo respaldo de temporada: sirve para descubrimiento y prueba, no para un espacio principal.');
    }
    const exposicionDe = (r, periodo) => exposicion(r, periodo).texto;
    /* Lectura en cuatro niveles que no se mezclan: lo observado, la oportunidad, el potencial (no se estima) y la hipótesis. */
    function evidenciaTxt(r, ref) {
        const e = r.ev, c = clasificar(r), vp = e ? variacion(e.venta, e.previoVenta) : variacion(null, null), vu = e ? variacion(e.unidades, e.previoUnidades) : variacion(null, null), ex = exposicion(r, '');
        const obs = vp.pct === null ? 'Crecimiento histórico observado: ' + (vp.nota || NO_CALC) : `Crecimiento histórico observado: pesos ${vp.pct >= 0 ? '+' : ''}${vp.pct.toFixed(1)} %` + (vu.pct === null ? '' : `, unidades ${vu.pct >= 0 ? '+' : ''}${vu.pct.toFixed(1)} %`) + ` contra ${mesEtq(sumaMes(ref, -12))} (no es una proyección)`;
        const hip = c.insuficiente ? 'Hipótesis pendiente de validación: no hay evidencia suficiente.' : c.codigos.includes('C') || c.codigos.includes('D') ? 'Hipótesis pendiente de validación: que la exposición mueva la venta; no está medido.' : 'Hipótesis pendiente de validación: el efecto de exponerlo no está medido; un aumento junto a la activación es correlación.';
        return [obs, 'Oportunidad comercial identificada: ' + c.texto, 'Potencial estimado: ' + NO_CALC + ' (no se proyecta)', hip].concat(c.falta.length ? ['Falta: ' + c.falta.join('; ')] : []).join(' | ');
    }
    function decisionCols(r, ref) {
        const e = r.ev, vp = e ? variacion(e.venta, e.previoVenta) : variacion(null, null), vu = e ? variacion(e.unidades, e.previoUnidades) : variacion(null, null), rg = regulatorioDe(r), ex = exposicion(r, mesEtq(ref));
        const nota = [vp.pct === null ? 'Pesos: ' + vp.nota : '', vu.pct === null ? 'Unidades: ' + (e && (!hayU(e.unidades) || (e.previoVenta !== null && !hayU(e.previoUnidades))) ? 'sin dato de unidades (la venta en pesos sí está registrada)' : vu.nota) : '', e && e.skusUnidos && e.skusUnidos.length > 1 ? 'Suma los códigos ' + e.skusUnidos.join(' y ') + ' (mismo producto con y sin cero inicial)' : ''].filter(Boolean).join(' · ');
        return [e ? cel(e.previoUnidades) : '', nV(vp.abs), nV(vp.pct), nV(vu.abs), nV(vu.pct), nota,
            clasificar(r).texto, r.prio || '', r.prioWhy || '', r.objetivo || '', ex.texto + ' · ' + ex.razon + ' Canal: ambos, porque no hay datos que justifiquen separarlos.', ex.canal, evidenciaTxt(r, ref) + (confianzaDe(r.ev).baja ? ' ' + confianzaDe(r.ev).texto : ''), rg.clasif + ' · ' + rg.familia, rg.comunicacion, rg.restriccion, rg.estatus, rg.responsable];
    }
    function paraExcel(filas, ref) {
        const enc = ['Categoría', 'Oferta / temporalidad', 'Idea', 'SKU', 'Producto', 'Tipo de comunicación', 'Motivo', 'Venta ' + mesEtq(ref), 'Unidades ' + mesEtq(ref), 'Mes típico (12 meses previos)', 'Venta ' + mesEtq(sumaMes(ref, -12)), 'Último mes con venta', 'Evidencia', 'Bloque', 'Unidades ' + mesEtq(sumaMes(ref, -12)), 'Variación en pesos ($)', 'Variación en pesos (%)', 'Variación en unidades', 'Variación en unidades (%)', 'Nota de cálculo de variaciones', 'Clasificación comercial (A/B/C/D)', 'Prioridad', 'Justificación de la prioridad', 'Objetivo comercial', 'Exposición recomendada y por qué', 'Canal', 'Evidencia, potencial y faltantes', 'Clasificación conocida (regla interna)', 'Comunicación sugerida', 'Restricción o riesgo', 'Estatus regulatorio', 'Responsable de validación', 'Mensaje central (propuesta)', 'Dónde va (propuesta)', 'Por qué (temporada, tendencia y venta)', 'Venta libre (Regulatorio)'];
        const limpia = s => String(s === null || s === undefined ? '' : s).replace(/[\t\r\n]+/g, ' ');
        return [enc.join('\t')].concat(filas.filter(r => r.sel).map(r => { const e = r.ev;
            const fi = fichaFila(r, ref); return [r.categoria, r.tema || '', idea(r), r.sku, r.producto, tipoEtq(r), motivoTxt(r), e ? cel(e.venta) : '', e ? cel(e.unidades) : '', e ? cel(e.tipico) : '', e ? cel(e.previoVenta) : '', e ? e.ultimoMes : '', ETQ[r.nivel], BLOQUE[bloqueDe(r)], ...decisionCols(r, ref), fi.mensaje, fi.donde, fi.porque, ''].map(limpia).join('\t'); })).join('\n');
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
    /* Contrato único de evidencia trazable: lo que cualquier vista (lista, Excel, ficha, parrilla) necesita para explicar un SKU, armado SIEMPRE con las mismas funciones de clasificación y exposición.
       Origen (códigos y formato), meses comparados, pesos y unidades de cada mes (null = sin dato, nunca 0 inventado), antecedente válido o no, parámetros usados, clasificación y motivo de exposición. */
    function traza(r, periodo) {
        const e = r.ev, c = clasificar(r), x = exposicion(r, periodo || ''), f = SKUM.formatoSku(r.sku);
        return { sku: r.sku || '', formatoSku: f.estado, avisoFormatoSku: f.estado === 'ambiguo' ? f.motivo : '', skusUnidos: e && e.skusUnidos ? e.skusUnidos.slice() : [],
            mesRef: e ? e.mesRef || null : null, mesPrevio: e ? e.mesPrevio || null : null,
            venta: e ? e.venta : null, unidades: e ? e.unidades : null, previoVenta: e ? e.previoVenta : null, previoUnidades: e ? e.previoUnidades : null,
            antecedenteValido: e ? antecedenteDe(e) : false, confianza: e ? confianzaDe(e) : { baja: false, motivos: [], texto: '' }, concentracionPct: e && e.concentracion !== null && e.concentracion !== undefined ? e.concentracion * 100 : null, mesesActivos: e ? e.mesesActivos : null, razon: e ? e.razon : null,
            parametros: e && e.config ? e.config.parametros : null, huellaConfig: e && e.config ? e.config.huella : null, configVigente: vigente(e),
            clase: c.codigos.slice(), motivoClase: c.texto, faltas: c.falta.slice(), exposicion: x.nivel, motivoExposicion: x.razon };
    }
    /* Junta las filas por SKU y mes de la base (top 1,000) con las de la búsqueda de ideas en todo el catálogo, sin duplicar SKU. */
    function unirFilas(base, extra) { const ya = new Set(base.map(f => claveSku(f.sku))); return base.concat((extra || []).filter(f => !ya.has(claveSku(f.sku)))); }
    function resumen(filas) { const c = { validado: 0, bajo: 0, sinmes: 0, inactivo: 0, sin: 0, ausente: 0 }; filas.forEach(r => { c[r.nivel]++; }); return c; }

    const API = { CONFIG: CFG, variacion, claveSku, clasificar, oportunidadDe, exposicion, exposicionDe, regulatorioDe, evidenciaTxt, tipoEtq, dondeEtq, esPediatrico, excluidos, unirFilas, evidencia, evPorSku, vigente, traza, confianzaDe, topPorCategoria, completar, coincidencias, combinar, bloqueDe, BLOQUE, paraExcel, paraParrilla, lineaVenta, tendenciaCat, fichaFila, resumen, ETQ, mesEtq, sumaMes, CONST: { UMBRAL_REPUNTE, UNIDADES_MIN, MESES_INACTIVO, POR_CATEGORIA, META_SKU } };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioCopiar = API;
})(typeof window !== 'undefined' ? window : globalThis);
