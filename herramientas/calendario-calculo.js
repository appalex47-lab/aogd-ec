/* Calendario comercial: temporalidad de las ventas, plan de promociones y lectura del archivo de marketing. Sin dependencias salvo ofertas-calculo.js
   (fechas y lectura de texto). Lo usan Calendario.html y su verificador.
   Método de estacionalidad: venta por día de cada mes completo; se descuenta el crecimiento anual (mediana del cambio entre el mismo mes de dos años);
   el índice de un mes es su nivel entre el promedio de todos los meses (1.00 = mes típico). Con pocos años, cada patrón dice qué tan confiable es. */
(function (root) {
    const OC = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./ofertas-calculo.js') : root.OfertasCalculo;
    const UMBRAL = 0.12, LEAD_SEMANAS = 3, MIN_PARES_TENDENCIA = 3;
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], MES3 = MESES.map(m => m.slice(0, 3));
    const NIVELES = ['Categoría', 'Producto', 'Fecha clave'], MECANICAS = ['Descuento', 'Cupón', 'Envío gratis', 'Paquete', 'Preventa', 'Precio web', 'Otra'], CANALES = ['Todos', 'Web', 'App', 'Exclusivo e-commerce'], ESTADOS = ['Idea', 'Planeado', 'Confirmado', 'Ejecutado', 'Cancelado'];
    const diasDelMes = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
    const mediana = a => { const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
    const prom = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    const ymDe = iso => iso.slice(0, 7);
    const sumaMes = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };

    // Meses completos dentro de [primera, ultima]
    function mesesCompletos(primera, ultima) {
        const o = []; if (!primera || !ultima) return o;
        for (let ym = ymDe(primera); ym <= ymDe(ultima); ym = sumaMes(ym, 1)) { const ini = ym + '-01', fin = ym + '-' + String(diasDelMes(ym)).padStart(2, '0'); if (ini >= primera && fin <= ultima) o.push(ym); }
        return o;
    }

    /* filas: [{ categoria, mes:'YYYY-MM', venta }] ; rango: { primera, ultima }. Devuelve una entrada por categoría con 12 meses. */
    function indices(filas, rango, opts) {
        const umbral = (opts && opts.umbral) || UMBRAL, completos = new Set(mesesCompletos(rango.primera, rango.ultima)), por = new Map();
        filas.forEach(f => { if (!completos.has(f.mes)) return; if (!por.has(f.categoria)) por.set(f.categoria, {}); por.get(f.categoria)[f.mes] = (por.get(f.categoria)[f.mes] || 0) + Number(f.venta || 0); });
        const totalVenta = [...por.values()].reduce((s, o) => s + Object.values(o).reduce((x, y) => x + y, 0), 0), out = [], base = [...completos].sort()[0];
        por.forEach((serie, categoria) => {
            const tasa = {}; Object.keys(serie).forEach(ym => { const r = serie[ym] / diasDelMes(ym); if (r > 0) tasa[ym] = r; });
            // Crecimiento anual: mediana del cambio entre el mismo mes de años consecutivos
            const pares = []; Object.keys(tasa).forEach(ym => { const ant = sumaMes(ym, -12); if (tasa[ant]) pares.push(Math.log(tasa[ym] / tasa[ant])); });
            const g = pares.length >= MIN_PARES_TENDENCIA ? mediana(pares) : 0, conTendencia = pares.length >= MIN_PARES_TENDENCIA;
            const t = ym => (+ym.slice(0, 4) - +base.slice(0, 4)) + (+ym.slice(5, 7) - +base.slice(5, 7)) / 12;
            const aj = {}; Object.keys(tasa).forEach(ym => { aj[ym] = tasa[ym] * Math.exp(-g * t(ym)); });
            const porMes = Array.from({ length: 12 }, () => []); Object.keys(aj).forEach(ym => porMes[+ym.slice(5, 7) - 1].push({ ym, anio: +ym.slice(0, 4), v: aj[ym] }));
            const medias = porMes.map(o => o.length ? prom(o.map(x => x.v)) : null), validas = medias.filter(x => x !== null), grande = prom(validas);
            const meses = porMes.map((o, i) => {
                const obs = o.map(x => ({ ym: x.ym, anio: x.anio, idx: grande ? x.v / grande : null })), idx = medias[i] !== null && grande ? medias[i] / grande : null, n = obs.length;
                const arriba = obs.every(x => x.idx > 1), abajo = obs.every(x => x.idx < 1), consistente = n >= 2 && (arriba || abajo);
                const confianza = idx === null ? 'sin' : n === 1 ? 'una' : n === 2 ? (consistente ? 'media' : 'baja') : (consistente ? 'alta' : 'baja');
                const tipo = idx === null || !(confianza === 'media' || confianza === 'alta') ? null : idx >= 1 + umbral ? 'pico' : idx <= 1 - umbral ? 'valle' : 'normal';
                return { mes: i + 1, idx, n, obs, confianza, tipo };
            });
            const vt = Object.values(serie).reduce((x, y) => x + y, 0), idxs = meses.filter(m => m.idx !== null).map(m => m.idx);
            out.push({ categoria, venta: vt, peso: totalVenta ? vt / totalVenta : 0, crecimiento: conTendencia ? Math.exp(g) - 1 : null, conTendencia, meses, amplitud: idxs.length ? Math.max(...idxs) - Math.min(...idxs) : 0,
                estacional: meses.some(m => m.tipo === 'pico' || m.tipo === 'valle') });
        });
        return out.sort((a, b) => b.venta - a.venta);
    }

    /* Clave de SKU: la misma función de calendario-sku.js que usan evidencia, exclusiones y parrilla. Se resuelve al usarla (Promociones carga este archivo sin calendario-sku.js y no llama a lo que la necesita). */
    const SKU = () => { const m = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./calendario-sku.js') : root.CalendarioSku; if (!m) throw new Error('Falta calendario-sku.js antes de calcular productos de temporada o vendibles del mes'); return m; };
    const claveDe = sku => SKU().claveSku(sku);
    /* Categoría de un SKU del plan: primero el código tal cual; si no, por su clave (mismo producto en otro formato). */
    const catDe = (mapa, sku) => { if (!mapa) return undefined; if (mapa[sku] !== undefined) return mapa[sku]; const m = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./calendario-sku.js') : root.CalendarioSku; return m ? mapa[m.claveSku(sku)] : undefined; };
    /* Productos con temporada propia. filas: [{ sku, producto, categoria, mes, unidades, venta }] (solo los de mayor venta). */
    function productosTemporada(filas, rango, opts) {
        const minU = (opts && opts.minUnidades) || 40, completos = new Set(mesesCompletos(rango.primera, rango.ultima)), por = new Map();
        filas.forEach(f => { if (!completos.has(f.mes)) return; const k = claveDe(f.sku); let x = por.get(k); if (!x) por.set(k, x = { sku: f.sku, producto: f.producto, categoria: f.categoria, ult: '', u: {}, v: 0 });
            x.u[f.mes] = (x.u[f.mes] || 0) + Number(f.unidades || 0); x.v += Number(f.venta || 0); if (f.mes >= x.ult) { x.ult = f.mes; x.sku = f.sku; x.producto = f.producto; x.categoria = f.categoria; } });
        const out = [];
        por.forEach(x => {
            const total = Object.values(x.u).reduce((a, b) => a + b, 0); if (total < minU) return;
            const anios = {}; Object.keys(x.u).forEach(ym => { const a = ym.slice(0, 4); (anios[a] = anios[a] || {})[ym] = x.u[ym]; });
            // Promedio mensual de cada año sobre los meses completos de ese año, para que un año con menos meses no pese distinto
            const prAnio = {}; Object.keys(anios).forEach(a => { const nm = [...completos].filter(ym => ym.startsWith(a)).length; prAnio[a] = Object.values(anios[a]).reduce((p, q) => p + q, 0) / (nm || 1); });
            const porMes = Array.from({ length: 12 }, () => []); [...completos].forEach(ym => { const a = ym.slice(0, 4), u = x.u[ym] || 0; if (prAnio[a] > 0) porMes[+ym.slice(5, 7) - 1].push(u / prAnio[a]); });
            const idxs = porMes.map(o => o.length ? prom(o) : null); let mejor = -1; idxs.forEach((v, i) => { if (v !== null && (mejor < 0 || v > idxs[mejor])) mejor = i; });
            if (mejor < 0) return; const obs = porMes[mejor], n = obs.length, consistente = obs.every(v => v >= 1.3);
            out.push({ sku: x.sku, producto: x.producto, categoria: x.categoria, unidades: total, venta: x.v, mesPico: mejor + 1, idx: idxs[mejor], n, confianza: n >= 2 ? (consistente ? 'media' : 'baja') : 'una', temporada: n >= 2 && consistente && idxs[mejor] >= 1.5,
                meses: idxs.map((v, i) => { const o = porMes[i]; return { idx: v, n: o.length, firme: v !== null && o.length >= 2 && o.every(w => w >= 1.3) && v >= 1.5 }; }) });
        });
        return out.sort((a, b) => b.venta - a.venta);
    }

    /* Qué se puede vender en un mes (mm = 1..12), con las mismas filas de productosTemporada y los índices por categoría:
       delMes: los de más venta en ese mismo mes la última vez que estuvo completo (dato real), con lo que vendieron el año anterior;
       suben (ordenados por firmeza y luego por cuánto suben): productos que suben ≥ 1.3 veces en ese mes y no son ya de «temporada» de ese mes: o su mejor mes es otro, o solo subieron una vez (firme = se repite en todos los años, sube ≥ 1.5);
       porCategoria: para cada categoría en pico ese mes, los 3 productos que más venta ganaron contra el mismo mes del año anterior (tendencia en dinero, que no se infla con bases chicas); si no hay año anterior, los de mayor venta. */
    function vendiblesDelMes(filas, rango, mm, ind, prod, filtro) {
        const ver = (c, x) => !filtro || filtro(c, x);   // filtro opcional: qué categorías y productos entran (p. ej. solo lo que se puede promocionar)
        const completos = mesesCompletos(rango.primera, rango.ultima), mismos = completos.filter(ym => +ym.slice(5, 7) === mm).sort();
        const ref = mismos.length ? mismos[mismos.length - 1] : null, previo = mismos.length > 1 ? mismos[mismos.length - 2] : null, por = new Map();
        filas.forEach(f => { if (f.mes !== ref && f.mes !== previo) return; const k = claveDe(f.sku); let x = por.get(k); if (!x) por.set(k, x = { sku: f.sku, producto: f.producto, categoria: f.categoria, u: 0, v: 0, pu: 0, pv: 0 });
            if (f.mes === ref) { x.u += Number(f.unidades || 0); x.v += Number(f.venta || 0); x.sku = f.sku; x.producto = f.producto; x.categoria = f.categoria; } else { x.pu += Number(f.unidades || 0); x.pv += Number(f.venta || 0); } });
        const lista = [...por.values()].filter(x => x.v > 0 && ver(x.categoria, x)).sort((a, b) => b.v - a.v);
        const delMes = lista.slice(0, 10).map(x => ({ sku: x.sku, producto: x.producto, categoria: x.categoria, unidades: x.u, venta: x.v, previoVenta: previo ? x.pv : null, vsPrevio: previo && x.pv > 0 ? x.v / x.pv - 1 : null }));
        const suben = (prod || []).filter(p => ver(p.categoria, p) && !(p.mesPico === mm && p.temporada) && p.meses && p.meses[mm - 1] && p.meses[mm - 1].idx !== null && p.meses[mm - 1].idx >= 1.3)
            .map(p => ({ sku: p.sku, producto: p.producto, categoria: p.categoria, venta: p.venta, mesPico: p.mesPico, idx: p.meses[mm - 1].idx, firme: p.meses[mm - 1].firme }))
            .sort((a, b) => (b.firme - a.firme) || (b.idx - a.idx) || (b.venta - a.venta));
        const porCategoria = (ind || []).filter(c => ver(c.categoria) && c.meses[mm - 1] && c.meses[mm - 1].tipo === 'pico').map(c => ({ c, score: ((c.meses[mm - 1].idx ?? 1) - 1) * c.peso })).sort((a, b) => b.score - a.score).slice(0, 4)
            .map(({ c }) => ({ categoria: c.categoria, idx: c.meses[mm - 1].idx, productos: lista.filter(x => x.categoria === c.categoria).map(x => ({ sku: x.sku, producto: x.producto, unidades: x.u, venta: x.v, previoVenta: previo ? x.pv : null, delta: previo ? x.v - x.pv : null, vsPrevio: previo && x.pv > 0 ? x.v / x.pv - 1 : null }))
                .sort((a, b) => (b.delta === null ? -Infinity : b.delta) - (a.delta === null ? -Infinity : a.delta) || b.venta - a.venta).slice(0, 3) }));
        return { ref, previo, delMes, suben, porCategoria };
    }

    /* Tendencia reciente: cómo van los últimos meses completos contra el mismo periodo del año anterior (la estacionalidad se cancela al comparar mes con mes).
       filas: [{ categoria, mes, venta, unidades }] (categorías); skus: [{ sku, producto, categoria, mes, unidades, venta }] (los de mayor venta); rango: { primera, ultima }.
       Ventana = los últimos VENTANA meses completos. Ritmo = venta de la ventana ÷ días de la ventana (así meses de distinto largo se comparan justo).
       Cambio = ritmo de la ventana ÷ ritmo de los mismos meses del año anterior − 1. Diferencia en pesos = (ritmo actual − ritmo anterior) × días de la ventana.
       Estado: sube o baja si el cambio pasa el umbral (el mismo 12 % de los picos) y es constante (mismo signo y umbral en al menos CONSTANCIA meses de la ventana); «igual» si hay base y no se cumple;
       «sin-base» si falta el año anterior o su venta no es positiva. Valores iniciales de Comercial por revisar: 3 meses, 12 %, 2 de 3 (opts los reemplaza en pruebas). */
    const TENDENCIA = { VENTANA: 3, UMBRAL: UMBRAL, CONSTANCIA: 2, MIN_UNIDADES_ANTECEDENTE: 5, TOP: 3 };
    function tendenciaReciente(filas, skus, rango, opts) {
        const o = Object.assign({}, TENDENCIA, opts || {}), completos = mesesCompletos(rango && rango.primera, rango && rango.ultima), set = new Set(completos);
        const ultimo = completos.length ? completos[completos.length - 1] : null, requeridos = o.VENTANA + 12;
        const vacio = extra => Object.assign({ ventana: null, ventanaAnt: null, ultimo, suficiente: false, requeridos, disponibles: 0, faltan: requeridos, categorias: [], conteos: { sube: 0, baja: 0, igual: 0, 'sin-base': 0 }, fueraDetalle: 0, umbral: o.UMBRAL }, extra || {});
        if (!ultimo) return vacio();
        const ventana = Array.from({ length: o.VENTANA }, (_, i) => sumaMes(ultimo, i - o.VENTANA + 1)), ventanaAnt = ventana.map(ym => sumaMes(ym, -12));
        const disponibles = completos.length;
        const faltaAlgun = [...ventana, ...ventanaAnt].some(ym => !set.has(ym));
        if (faltaAlgun) return vacio({ ventana, ventanaAnt, disponibles, faltan: Math.max(0, requeridos - disponibles), motivo: 'Faltan meses completos para comparar la ventana con el año anterior.' });
        const dias = ventana.reduce((s, ym) => s + diasDelMes(ym), 0), diasAnt = ventanaAnt.reduce((s, ym) => s + diasDelMes(ym), 0), mesesDe = new Set([...ventana, ...ventanaAnt]);
        const num = v => Number(v || 0), suma = (arr, k) => arr.reduce((s, x) => s + num(x[k]), 0);
        const ritmo = (v, d) => v / d, cambio = (a, b) => b > 0 ? a / b - 1 : null;
        const por = new Map(); (filas || []).forEach(f => { if (!mesesDe.has(f.mes)) return; if (!por.has(f.categoria)) por.set(f.categoria, []); por.get(f.categoria).push(f); });
        // Productos: por clave de SKU única; los códigos ambiguos (notación científica, etc.) se dejan fuera del detalle y se cuentan.
        const SK = SKU(), prods = new Map(), ambiguos = new Set();
        (skus || []).forEach(r => { if (!mesesDe.has(r.mes)) return; const fm = SK.formatoSku(r.sku); if (fm.estado === 'ambiguo') { ambiguos.add(fm.clave); return; } if (!fm.clave) return;
            let x = prods.get(fm.clave); if (!x) prods.set(fm.clave, x = { sku: r.sku, producto: r.producto, categoria: r.categoria, va: 0, vp: 0, ua: 0, up: 0, ult: '' });
            if (ventana.includes(r.mes)) { x.va += num(r.venta); x.ua += num(r.unidades); } else { x.vp += num(r.venta); x.up += num(r.unidades); }
            if (r.mes >= x.ult) { x.ult = r.mes; x.sku = r.sku; x.producto = r.producto; x.categoria = r.categoria; } });
        const dif = (va, vp) => (ritmo(va, dias) - ritmo(vp, diasAnt)) * dias;
        const categorias = [...por.entries()].map(([categoria, fs]) => {
            const act = fs.filter(f => ventana.includes(f.mes)), ant = fs.filter(f => !ventana.includes(f.mes));
            const va = suma(act, 'venta'), vp = suma(ant, 'venta'), ua = suma(act, 'unidades'), up = suma(ant, 'unidades');
            const cp = vp > 0 ? cambio(ritmo(va, dias), ritmo(vp, diasAnt)) : null, cu = up > 0 ? cambio(ritmo(ua, dias), ritmo(up, diasAnt)) : null;
            let constantes = 0; if (cp !== null) ventana.forEach(ym => { const a = suma(act.filter(f => f.mes === ym), 'venta'), p = suma(ant.filter(f => f.mes === sumaMes(ym, -12)), 'venta'), c = p > 0 ? a / p - 1 : null; if (c !== null && Math.sign(c) === Math.sign(cp) && Math.abs(c) >= o.UMBRAL) constantes++; });
            const base = vp > 0; let estado = 'sin-base', motivo = '';
            if (base) estado = Math.abs(cp) >= o.UMBRAL && constantes >= o.CONSTANCIA ? (cp > 0 ? 'sube' : 'baja') : 'igual';
            else motivo = vp < 0 ? 'Base negativa por devoluciones: sin porcentaje' : 'No vendió en el mismo periodo del año anterior';
            const avisos = []; if (estado === 'sube' || estado === 'baja') { if (cu === null || Math.abs(cu) < o.UMBRAL / 2) avisos.push('precio-o-mezcla'); if (constantes < o.VENTANA) avisos.push('constante-' + constantes + '-de-' + o.VENTANA); }
            const lista = [...prods.values()].filter(x => x.categoria === categoria).map(x => ({ sku: x.sku, producto: x.producto, venta: x.va, ventaAnt: x.vp, unidadesAnt: x.up, diferencia: dif(x.va, x.vp),
                cambio: x.vp > 0 ? cambio(ritmo(x.va, dias), ritmo(x.vp, diasAnt)) : null, bajaConfianza: x.up < o.MIN_UNIDADES_ANTECEDENTE }));
            const ganaron = lista.filter(x => x.diferencia > 0).sort((a, b) => b.diferencia - a.diferencia).slice(0, o.TOP), perdieron = lista.filter(x => x.diferencia < 0).sort((a, b) => a.diferencia - b.diferencia).slice(0, o.TOP);
            return { categoria, estado, motivo, venta: va, ventaAnt: vp, unidades: ua, unidadesAnt: up, cambioPesos: cp, cambioUnidades: cu, diferencia: vp !== 0 ? dif(va, vp) : null, constantes, avisos, ganaron, perdieron };
        }).sort((a, b) => ((a.estado === 'sin-base') - (b.estado === 'sin-base')) || Math.abs(b.diferencia || 0) - Math.abs(a.diferencia || 0));
        const conteos = { sube: 0, baja: 0, igual: 0, 'sin-base': 0 }; categorias.forEach(c => conteos[c.estado]++);
        return { ventana, ventanaAnt, ultimo, suficiente: true, requeridos, disponibles: completos.length, faltan: 0, categorias, conteos, fueraDetalle: ambiguos.size, umbral: o.UMBRAL, dias };
    }

    /* Índice del mes mm en cada año con ese mes completo: venta del mes ÷ promedio mensual de ese año (meses completos).
       Devuelve { categoria: [{ anio, idx }] }. Sirve para contrastar una hipótesis de temporada con lo que de verdad pasó en cada año. */
    function indicesPorAnio(filas, rango, mm) {
        const completos = mesesCompletos(rango.primera, rango.ultima), set = new Set(completos), por = {};
        filas.forEach(f => { if (!set.has(f.mes)) return; (por[f.categoria] = por[f.categoria] || {})[f.mes] = (por[f.categoria][f.mes] || 0) + Number(f.venta || 0); });
        const out = {}, mm2 = String(mm).padStart(2, '0');
        Object.keys(por).forEach(cat => {
            const anios = [...new Set(completos.map(ym => ym.slice(0, 4)))].sort(), r = [];
            anios.forEach(a => { const ym = a + '-' + mm2, meses = completos.filter(x => x.startsWith(a)); if (!set.has(ym)) return;
                const prom = meses.reduce((t, x) => t + (por[cat][x] || 0), 0) / meses.length; if (prom > 0) r.push({ anio: a, idx: (por[cat][ym] || 0) / prom }); });
            out[cat] = r;
        });
        return out;
    }
    /* Qué dicen los años sobre un mes: sube / baja / sin diferencia en todos, mixto (un año sí y otro no), una sola observación o sin datos. */
    function lecturaAnios(arr) {
        if (!arr || !arr.length) return { tipo: 'sin', texto: 'Sin ventas de esa categoría en ese mes: candidato para probar' };
        if (arr.length === 1) return { tipo: 'una', texto: 'Una sola observación' };
        if (arr.every(x => x.idx >= 1 + UMBRAL)) return { tipo: 'sube', texto: 'Tus ventas lo confirman: subió todos los años' };
        if (arr.every(x => x.idx <= 1 - UMBRAL)) return { tipo: 'baja', texto: 'Las ventas estuvieron por debajo todos los años: promocionarlo serviría de prueba' };
        if (arr.every(x => Math.abs(x.idx - 1) < UMBRAL)) return { tipo: 'plano', texto: 'Sin diferencia: un mes típico todos los años' };
        return { tipo: 'mixto', texto: 'Sin patrón: un año sí y otro no' };
    }

    // ---------- Plan ----------
    const planToca = (it, ym) => { const a = it.desde, b = it.hasta || it.desde, ini = ym + '-01', fin = ym + '-' + String(diasDelMes(ym)).padStart(2, '0'); return a <= fin && b >= ini; };
    const planDeCategoria = (it, cat, catDeSku) => it.estado !== 'Cancelado' && ((it.nivel === 'Categoría' && it.categoria === cat) || (it.nivel === 'Producto' && catDe(catDeSku, it.sku) === cat));
    /* Alertas sobre el plan para los próximos meses. ind: resultado de indices(); plan: lista; catDeSku: { sku: categoría }. */
    function alertas(ind, plan, hoy, catDeSku, opts) {
        const horizonte = (opts && opts.meses) || 12, lead = ((opts && opts.leadSemanas) || LEAD_SEMANAS) * 7, A = [], ym0 = ymDe(hoy);
        ind.forEach(c => {
            for (let k = 0; k < horizonte; k++) {
                const ym = sumaMes(ym0, k), m = c.meses[+ym.slice(5, 7) - 1], tocan = plan.filter(it => planDeCategoria(it, c.categoria, catDeSku) && planToca(it, ym));
                if (m.tipo === 'pico' && !tocan.length) { const inicio = OC.suma(ym + '-01', -lead); A.push({ tipo: 'pico-sin-plan', categoria: c.categoria, ym, idx: m.idx, confianza: m.confianza, urgente: hoy >= inicio, inicio, texto: `${c.categoria} suele subir en ${MESES[+ym.slice(5, 7) - 1]} (${m.idx.toFixed(2)}×) y no hay nada planeado${hoy >= inicio ? ': ya toca preparar' : ''}.` }); }
                if (m.tipo === 'valle') tocan.forEach(it => A.push({ tipo: 'plan-en-valle', categoria: c.categoria, ym, idx: m.idx, item: it.id, texto: `«${it.accion}» cae en ${MESES[+ym.slice(5, 7) - 1]}, el mes más flojo de ${c.categoria} (${m.idx.toFixed(2)}×): ¿se busca moverlo o es intencional?` }));
            }
        });
        // Dos acciones del mismo producto o categoría al mismo tiempo
        const act = plan.filter(it => it.estado !== 'Cancelado' && it.nivel !== 'Fecha clave');
        for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
            const a = act[i], b = act[j], mismo = (a.nivel === 'Producto' && b.nivel === 'Producto' && a.sku === b.sku) || (a.nivel === 'Categoría' && b.nivel === 'Categoría' && a.categoria === b.categoria);
            if (mismo && a.desde <= (b.hasta || b.desde) && b.desde <= (a.hasta || a.desde)) A.push({ tipo: 'traslape', categoria: a.categoria || catDe(catDeSku, a.sku) || '', ym: ymDe(a.desde > b.desde ? a.desde : b.desde), item: a.id, texto: `«${a.accion}» y «${b.accion}» coinciden en fechas: el efecto se mezcla.` });
        }
        return A.sort((a, b) => (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0) || a.ym.localeCompare(b.ym));
    }

    /* Exclusivas e-commerce: unidades por día en Web y App contra WhatsApp y Llamadas, en la oferta y en los mismos días previos.
       El control supone que esos canales no recibieron la oferta. filas: [{ fecha, canal, sku, unidades }]. */
    function medirExclusiva(it, filas, ultima) {
        const r = { estado: 'ok', veredicto: '', tono: 'neutro' };
        if (!it.sku || !it.desde) return { ...r, estado: 'sinsku', veredicto: 'Falta el SKU' };
        if (it.desde > ultima) return { ...r, estado: 'futura', veredicto: 'Aún no inicia' };
        const fin = it.hasta && it.hasta < ultima ? it.hasta : ultima, dias = OC.dif(fin, it.desde) + 1, pIni = OC.suma(it.desde, -dias), pFin = OC.suma(it.desde, -1);
        if (dias < 3) return { ...r, estado: 'pocos', veredicto: 'Muy pocos días', dias };
        const suma = (canales, a, b) => filas.filter(f => f.sku === it.sku && canales.includes(f.canal) && f.fecha >= a && f.fecha <= b).reduce((s, f) => s + Number(f.unidades || 0), 0);
        const E = ['Web', 'App'], C = ['WhatsApp', 'Llamadas'], e1 = suma(E, it.desde, fin), e0 = suma(E, pIni, pFin), c1 = suma(C, it.desde, fin), c0 = suma(C, pIni, pFin);
        const o = { ...r, dias, e1, e0, c1, c0, ge: e0 >= 5 ? e1 / e0 - 1 : null, gc: c0 >= 5 ? c1 / c0 - 1 : null };
        if (e0 < 5) return { ...o, estado: 'sinbase', veredicto: 'Sin base suficiente' };
        if (c0 < 5) return { ...o, estado: 'sincontrol', veredicto: 'Sin canal de control', tono: o.ge > 0.1 ? 'bien' : 'neutro' };
        o.dif = (1 + o.ge) / (1 + o.gc) - 1; o.umbral = Math.min(0.95, Math.max(0.10, 2 * Math.sqrt(1 / Math.max(e1, 1) + 1 / e0 + 1 / Math.max(c1, 1) + 1 / c0)));
        if (o.dif > o.umbral) { o.tono = 'bien'; o.veredicto = 'Subió más que el control'; } else if (o.dif < -o.umbral) { o.tono = 'mal'; o.veredicto = 'Subió menos que el control'; } else o.veredicto = 'Sin diferencia clara';
        return o;
    }

    // ---------- Lectura del plan (pegado de Excel o CSV; sirve para el archivo de marketing) ----------
    const norm = OC.norm;
    const ALIAS = { nivel: ['nivel', 'tipodeaccion', 'alcance'], categoria: ['categoria', 'linea', 'familia', 'areaterapeutica', 'area'], sku: ['sku', 'codigo', 'clave'], producto: ['producto', 'articulo', 'descripcion', 'nombredelproducto'],
        accion: ['accion', 'campana', 'promocion', 'actividad', 'iniciativa', 'nombre', 'tema', 'nombredelaaccion'], mecanica: ['mecanica', 'tipodeoferta', 'oferta', 'mecanicapromocional'], descuento: ['descuento', '%descuento', 'descuento%', 'dcto', 'desc', 'pctdescuento', 'porcentaje', 'pct'],
        canal: ['canal', 'canales', 'exclusividad', 'exclusivo', 'exclusivoecommerce', 'disponibilidad'], desde: ['desde', 'inicio', 'fechainicio', 'fechadeinicio', 'fecha', 'fechadeoferta'], hasta: ['hasta', 'fin', 'fechafin', 'fechadefin', 'termino'],
        mes: ['mes', 'periodo', 'mesdecampana', 'mesdelaaccion'], objetivo: ['objetivo', 'kpi', 'meta'], responsable: ['responsable', 'owner', 'dueno', 'encargado'], estado: ['estado', 'status', 'situacion', 'avance'], notas: ['notas', 'comentarios', 'observaciones', 'nota'] };
    // Mes en texto: «marzo», «mar-26», «2026-03», «03/2026», «Mar 2026». Devuelve { desde, hasta } o null.
    function rangoDeMes(v, anioDef) {
        const s = norm(v).replace(/[^a-z0-9]/g, ''), t = String(v ?? '').trim().toLowerCase(); if (!s) return null; let m, y = anioDef, expl = false;
        if ((m = t.match(/^(\d{4})[-\/](\d{1,2})$/))) { y = +m[1]; m = +m[2]; expl = true; } else if ((m = t.match(/^(\d{1,2})[-\/](\d{4})$/))) { y = +m[2]; m = +m[1]; expl = true; }
        else { const nombre = t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, ' ').trim().split(/\s+/)[0], i = MESES.findIndex(x => x.normalize('NFD').replace(/[̀-ͯ]/g, '') === nombre || x.slice(0, 3) === nombre.slice(0, 3) && nombre.length >= 3 && MESES.filter(z => z.slice(0, 3) === nombre.slice(0, 3)).length === 1 && x.startsWith(nombre.slice(0, 3)));
            if (i < 0) return null; m = i + 1; const ya = t.match(/(\d{4})/) || t.match(/[-\/ ](\d{2})$/); if (ya) { y = ya[1].length === 2 ? 2000 + +ya[1] : +ya[1]; expl = true; } }
        if (!(m >= 1 && m <= 12) || !y) return null; const ym = `${y}-${String(m).padStart(2, '0')}`; return { desde: ym + '-01', hasta: ym + '-' + String(diasDelMes(ym)).padStart(2, '0'), explicito: expl };
    }
    const enLista = (v, L) => { const n = norm(v); return L.find(x => norm(x) === n) || null; };
    const canalDe = v => { const n = norm(v); if (!n || /^(todos|omnicanal|todoslos|general)/.test(n)) return 'Todos'; if (/exclusiv|ecommerce|solowebyapp|onlinesolo|digital/.test(n)) return 'Exclusivo e-commerce'; if (/^web/.test(n) || n === 'sitio' || n === 'pagina') return 'Web'; if (/^app/.test(n)) return 'App'; return null; };
    const mecanicaDe = (v, desc) => { const n = norm(v); if (!n) return desc ? 'Descuento' : ''; if (/cupon/.test(n)) return 'Cupón'; if (/envio/.test(n)) return 'Envío gratis'; if (/2x1|3x2|paquete|bundle|kit|combo/.test(n)) return 'Paquete'; if (/preventa|reserva/.test(n)) return 'Preventa'; if (/precioweb|preciodigital|precioexclusivo/.test(n)) return 'Precio web'; if (/descuento|dcto|rebaja|oferta/.test(n)) return 'Descuento'; return 'Otra'; };
    function idPlan(it) { return OC.idDe([it.nivel, it.categoria, it.sku, it.accion].join('·'), it.desde); }
    function parsearPlan(texto, anioDef, origen, hoy) {
        const R = { filas: [], errores: [], avisos: [], columnas: {} }, F = OC.filasDeTexto(texto);
        if (F.length < 2) { R.errores.push({ linea: 0, msg: 'No hay filas: pega el encabezado y al menos una acción.' }); return R; }
        const enc = F[0].map(OC.normEnc), col = {}; Object.entries(ALIAS).forEach(([k, a]) => { const i = enc.findIndex(h => a.includes(h) || a.includes(h.replace(/%/g, '')) || (k === 'hasta' && OC.HASTA_RE.test(h)) || (k === 'desde' && OC.DESDE_RE.test(h))); if (i >= 0) col[k] = i; }); R.columnas = col;
        if (col.accion === undefined && col.producto === undefined && col.categoria === undefined) { R.errores.push({ linea: 1, msg: `No encuentro la columna de la acción, el producto o la categoría. Encabezados leídos: ${F[0].map(x => String(x).trim()).filter(Boolean).join(', ') || '(vacío)'}.` }); return R; }
        if (col.desde === undefined && col.mes === undefined) { R.errores.push({ linea: 1, msg: `Falta la fecha de inicio o el mes. Encabezados leídos: ${F[0].map(x => String(x).trim()).filter(Boolean).join(', ')}.` }); return R; }
        const visto = new Map();
        F.slice(1).forEach((f, j) => {
            const linea = j + 2, g = k => col[k] === undefined ? '' : String(f[col[k]] ?? '').trim(), err = [], av = [];
            const sku = g('sku').replace(/^'/, ''), categoria = g('categoria'), producto = g('producto');
            let accion = g('accion') || producto || categoria; if (!accion) err.push('falta el nombre de la acción');
            let nivel = enLista(g('nivel'), NIVELES) || (/fecha|evento|clave/.test(norm(g('nivel'))) ? 'Fecha clave' : sku ? 'Producto' : categoria ? 'Categoría' : null);
            if (!nivel) { nivel = 'Fecha clave'; av.push('sin categoría ni SKU: se guarda como fecha clave'); }
            if (nivel === 'Categoría' && !categoria) err.push('falta la categoría'); if (nivel === 'Producto' && !sku) err.push('falta el SKU');
            let desde = g('desde') ? OC.fechaDe(g('desde')) : '', hasta = g('hasta') ? OC.fechaDe(g('hasta')) : '', sinAnio = false;
            if (g('desde') && !desde) err.push(`fecha de inicio inválida («${g('desde')}»)`); if (g('hasta') && !hasta) err.push(`fecha de fin inválida («${g('hasta')}»)`);
            if (!desde && col.mes !== undefined) { const r = rangoDeMes(g('mes'), anioDef); if (r) { desde = r.desde; hasta = hasta || r.hasta; sinAnio = !r.explicito; av.push('solo traía el mes: se toma el mes completo'); } else if (g('mes')) err.push(`mes no reconocido («${g('mes')}»)`); }
            if (!desde && !err.length) err.push('falta la fecha de inicio o el mes');
            if (desde && hasta && hasta < desde) err.push('la fecha de fin es anterior al inicio');
            const dTxt = g('descuento'), desc = dTxt ? OC.descuentoDe(dTxt) : null; if (dTxt && desc === null) err.push(`descuento inválido («${dTxt}»)`);
            const cTxt = g('canal'), canal = canalDe(cTxt); if (canal === null) { av.push(`canal «${cTxt}» no reconocido: se usa Todos`); }
            const eTxt = g('estado'), estado = !eTxt ? 'Planeado' : enLista(eTxt, ESTADOS) || (/hech|ejecut|realiz|termin/.test(norm(eTxt)) ? 'Ejecutado' : /confirm|aprob/.test(norm(eTxt)) ? 'Confirmado' : /cancel/.test(norm(eTxt)) ? 'Cancelado' : /idea|propuesta/.test(norm(eTxt)) ? 'Idea' : 'Planeado');
            if (sinAnio && hoy && hasta < hoy && estado !== 'Ejecutado') { const n = x => (+x.slice(0, 4) + 1) + x.slice(4); av.push(`el mes ya pasó este año y no está ejecutada: se toma ${n(desde).slice(0, 4)}`); desde = n(desde); hasta = n(hasta); }
            if (err.length) { R.errores.push({ linea, msg: `${accion || '(sin nombre)'}: ${err.join('; ')}.` }); return; }
            const it = { nivel, categoria: categoria.slice(0, 80), sku: sku.slice(0, 40), producto: producto.slice(0, 120), accion: accion.slice(0, 160), mecanica: mecanicaDe(g('mecanica'), desc), descuento: desc, canal: canal || 'Todos', desde, hasta: hasta || '', objetivo: g('objetivo').slice(0, 80), responsable: g('responsable').slice(0, 40), estado, notas: g('notas').slice(0, 400), origen: origen || 'marketing' };
            it.id = idPlan(it); if (visto.has(it.id)) { R.avisos.push(`Línea ${linea}: «${accion}» ya venía en la línea ${visto.get(it.id)} con la misma fecha; se usa la última.`); R.filas = R.filas.filter(x => x.id !== it.id); } visto.set(it.id, linea);
            av.forEach(a => R.avisos.push(`Línea ${linea}: ${a}.`)); R.filas.push(it);
        });
        return R;
    }


    /* Hallazgos para «Hoy»: salen de las alertas que el calendario ya calcula contra el plan. Sin plan cargado no se marcan picos como «sin plan»:
       se dice que no se puede saber. Máximo 4 renglones y hasta 2 de contexto («vigilar»). */
    function hallazgosHoy(alertas, nPlan, href) {
        const A = Array.isArray(alertas) ? alertas : [], h = href || 'herramientas/Calendario.html#vista=', out = [];
        const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b), mes = ym => MESES[+ym.slice(5, 7) - 1];
        if (!(nPlan > 0)) return [{ tipo: 'vigilar', pri: 'vigilar', rol: ['g', 'a'], t: 'Calendario: sin plan cargado', x: 'Sin plan no se puede saber si los picos de venta están cubiertos.', por: [], href: h + 'plan' }];
        const picos = A.filter(a => a.tipo === 'pico-sin-plan'), urg = picos.filter(a => a.urgente), calma = picos.filter(a => !a.urgente);
        urg.slice(0, 2).forEach(a => out.push({ tipo: 'semana', pri: 'alta', rol: ['g', 'a'], t: `Pico sin plan: ${a.categoria} en ${mes(a.ym)}`, x: `${a.texto} Ya estamos dentro de las ${LEAD_SEMANAS} semanas de preparación (desde ${a.inicio.slice(8, 10)}/${a.inicio.slice(5, 7)}).`,
            por: [['Mes', mes(a.ym), 'neutro'], ['Índice del mes', a.idx.toFixed(2) + '×', 'neutro'], ['Confianza', String(a.confianza || 'sin dato'), 'neutro']], causa: 'pico de venta próximo sin acción en el plan', href: h + 'mes' }));
        const valle = A.find(a => a.tipo === 'plan-en-valle'); if (valle) out.push({ tipo: 'semana', pri: 'media', rol: ['g', 'a'], t: `Plan en el mes más flojo: ${valle.categoria}`, x: valle.texto, por: [['Mes', mes(valle.ym), 'neutro'], ['Índice del mes', valle.idx.toFixed(2) + '×', 'neutro']], causa: 'acción planeada en el mes más flojo', href: h + 'plan' });
        const tras = A.find(a => a.tipo === 'traslape'); if (tras) out.push({ tipo: 'semana', pri: 'media', rol: ['g', 'a'], t: `Acciones del plan que se traslapan${tras.categoria ? ': ' + tras.categoria : ''}`, x: tras.texto, por: [], causa: 'dos acciones del mismo producto o categoría al mismo tiempo', href: h + 'plan' });
        if (calma.length) out.push({ tipo: 'vigilar', pri: 'vigilar', rol: ['g', 'a'], t: `Calendario: ${pl(calma.length, 'pico próximo sin plan', 'picos próximos sin plan')}`, x: `Hay tiempo para prepararlos: ${calma.slice(0, 3).map(a => `${a.categoria} (${mes(a.ym)})`).join(', ')}${calma.length > 3 ? ' y más' : ''}. Es una referencia, no una urgencia.`, por: [], href: h + 'mes' });
        return out;
    }

    const API = { UMBRAL_PICO: UMBRAL, TENDENCIA, tendenciaReciente, hallazgosHoy, indices, productosTemporada, vendiblesDelMes, indicesPorAnio, lecturaAnios, alertas, medirExclusiva, parsearPlan, rangoDeMes, idPlan, planToca, mesesCompletos, diasDelMes, sumaMes, MESES, MES3, NIVELES, MECANICAS, CANALES, ESTADOS, CONST: { UMBRAL, LEAD_SEMANAS } };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CalendarioCalculo = API;
})(typeof window !== 'undefined' ? window : globalThis);
