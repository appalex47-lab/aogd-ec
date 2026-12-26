/* Resumen consolidado de Promociones: junta el resultado de las ofertas de producto y de los banners en un solo cuadro.
   Sin dependencias del navegador; lo usan Promociones.html (promociones-resumen.js) y su verificador.
   Reglas: todo sale de sumas totales antes de dividir (no se promedian porcentajes); lo que se reparte en partes
   (subieron + bajaron + sin cambio, categorías, descuentos, meses) cuadra con el total; sin base se dice «sin base»;
   es una comparación antes/después, no causal. Los banners y las ofertas se ven lado a lado y NO se suman:
   comparten venta y contarlas juntas duplicaría. */
(function (root) {
    const OC = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./ofertas-calculo.js') : root.OfertasCalculo;
    const DIAS_FIRME = 15;   // desde aquí una lectura deja de ser preliminar
    const mediana = a => { const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
    const sumar = (L, f) => L.reduce((t, x) => t + (f(x) || 0), 0);

    /* med: [{ of, nombre, m }] (salida de OC.medir). promos: [{ p, r }] con r = PromoCalculo.medir de las que ya iniciaron.
       opts: { incluirPoca } igual que en Ofertas de producto. */
    function consolidar(med, promos, opts) {
        const inc = !!(opts && opts.incluirPoca), o = { incluirPoca: inc };
        const R = OC.resumen(med, o), T = R.total;
        const vivas = med.filter(x => x.m.estado !== 'futura' && x.m.estado !== 'fechas' && x.m.estado !== 'sindatos');
        const ok = med.filter(x => x.m.estado === 'ok');
        const sinVentas = vivas.filter(x => x.m.oferta && x.m.oferta.u === 0);
        // Partes que suman el total: lo que subió, lo que bajó y lo que quedó igual
        const parte = tono => OC.resumen(med.filter(x => tono === 'neutro' ? (x.m.tono !== 'bien' && x.m.tono !== 'mal') : x.m.tono === tono), o).total;
        const partes = { subieron: parte('bien'), bajaron: parte('mal'), sinCambio: parte('neutro') };
        const meses = [...new Set(med.map(x => x.of.desde.slice(0, 7)))].sort().map(k => ({ k, ...OC.resumen(med.filter(x => x.of.desde.slice(0, 7) === k), o).total })).filter(g => g.n);
        // Concentración: cuántas ofertas reúnen el 80 % de las unidades vendidas en oferta
        const us = vivas.map(x => x.m.oferta.u).filter(u => u > 0).sort((a, b) => b - a), uTot = us.reduce((t, u) => t + u, 0);
        let acum = 0, n80 = 0; if (uTot > 0) for (const u of us) { acum += u; n80++; if (acum >= 0.8 * uTot) break; }
        // Dinero en juego
        const dej = med.filter(x => x.m.alertaCero && x.m.alertaCero.vendiaAntes);
        const dejVenta = dej.filter(x => x.m.base28Ok && x.m.base28).reduce((t, x) => t + x.m.base28.v / OC.CONST.BASE_LARGA * x.m.dias, 0);
        const sef = ok.filter(x => x.of.descuento >= OC.CONST.DESC_ALTO && x.m.tono !== 'bien');
        const sefDato = sef.filter(x => x.of.descuento < 100 && x.m.dPrecio !== null && x.m.dPrecio < -x.of.descuento / 200);
        const regalado = sefDato.reduce((t, x) => t + x.m.oferta.v * x.of.descuento / (100 - x.of.descuento), 0);
        const diasMed = mediana(ok.map(x => x.m.dias));
        const ofertas = {
            total: med.length, futuras: med.filter(x => x.m.estado === 'futura').length, vivas: vivas.length, medidas: T.medidas, incluidas: T.n,
            sinBase: vivas.length - ok.length, sinVentas: sinVentas.length,
            cobertura: vivas.length ? ok.length / vivas.length : null,
            subieron: T.subieron, bajaron: T.bajaron, sinCambio: T.n - T.subieron - T.bajaron,
            uOferta: T.uOferta, uPrevio: T.uPrevio, pct: T.pct, claro: T.claro, extraDia: T.extraDia, extraVenta: T.extraVenta,
            partes, categorias: R.categorias, tramos: R.tramos, meses,
            concentracion: { n80, total: us.length, uTot },
            dejaron: { n: dej.length, venta: dejVenta, conDato: dej.filter(x => x.m.base28Ok).length },
            revisar: new Set([...dej, ...sef].map(x => x.of.id)).size,
            sinEfecto: { n: sef.length, regalado, conDato: sefDato.length },
            diasMediana: diasMed, preliminar: diasMed !== null && diasMed < DIAS_FIRME
        };
        // Banners y espacios del sitio
        const pm = promos.filter(x => x.r.estado === 'ok'), venta = sumar(pm, x => x.r.real.venta), esp = sumar(pm, x => x.r.esp.venta), incr = sumar(pm, x => x.r.incremento);
        const bMed = mediana(pm.map(x => x.r.n));
        const banners = {
            total: promos.length, medidas: pm.length, sinMedir: promos.length - pm.length,
            funcionaron: pm.filter(x => x.r.tono === 'bien').length, noFuncionaron: pm.filter(x => x.r.tono === 'mal').length, sinCambio: pm.filter(x => x.r.tono !== 'bien' && x.r.tono !== 'mal').length,
            venta, esperada: esp, incremento: incr, pct: esp > 0 ? incr / esp : null,
            perdida: sumar(pm.filter(x => x.r.tono === 'mal'), x => x.r.incremento), diasMediana: bMed, preliminar: bMed !== null && bMed < DIAS_FIRME
        };
        return { ofertas, banners };
    }

    // Categorías (o cualquier reparto): las N de mayor movimiento y el resto en una fila, para que la tabla cuadre con el total
    function topConResto(grupos, n, opts) {
        if (opts && opts.ordenar === false) return { filas: [...grupos], resto: null };   // meses y tramos: el orden natural importa
        const g = [...grupos].sort((a, b) => Math.abs(b.extraDia) - Math.abs(a.extraDia));
        if (g.length <= n) return { filas: g, resto: null };
        const r = g.slice(n), sum = f => r.reduce((t, x) => t + x[f], 0);
        return { filas: g.slice(0, n), resto: { k: `Otras ${r.length}`, n: sum('n'), medidas: sum('medidas'), subieron: sum('subieron'), bajaron: sum('bajaron'), uOferta: sum('uOferta'), uPrevio: sum('uPrevio'), extraDia: sum('extraDia'), extraVenta: sum('extraVenta'), pct: sum('uPrevio') > 0 ? sum('uOferta') / sum('uPrevio') - 1 : null } };
    }


    // Síntesis en texto plano (qué pasó, por qué, qué hacemos, qué decidimos) para pegar en un correo o una minuta. Sin emojis.
    const nf = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
    const $ = v => (v < 0 ? '-' : '') + '$' + nf.format(Math.abs(Math.round(v)));
    const pc = v => v === null || v === undefined || isNaN(v) ? 'sin base' : (v > 0 ? '+' : v < 0 ? '-' : '') + (Math.abs(v) * 100).toFixed(1) + ' %';
    const d1 = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
    const un = v => (v > 0 ? '+' : v < 0 ? '-' : '') + d1(Math.abs(v));
    /* C = consolidar(...); ctx: { corte: 'DD/MM/AAAA', acciones: [{ t, d }], topCategorias: [{k, extraDia}] } */
    function texto(C, ctx) {
        const O = C.ofertas, B = C.banners, L = [], c = ctx || {}, hayO = O.incluidas > 0, hayB = B.medidas > 0;
        L.push(`RESUMEN DE PROMOCIONES${c.corte ? ' - ventas hasta el ' + c.corte : ''}`, '');
        L.push('QUE PASO');
        if (hayO) L.push(`- Ofertas de producto: ${pc(O.pct)} en unidades por día (${d1(O.uOferta)} contra ${d1(O.uPrevio)} antes), ${un(O.extraDia)} unidades extra por día y ${$(O.extraVenta)} de venta frente a la base. ${O.subieron} subieron, ${O.bajaron} bajaron y ${O.sinCambio} sin cambio claro${O.claro ? '' : ' (el total no supera el ruido esperado)'}.`);
        else L.push('- Ofertas de producto: todavía sin ofertas con veredicto.');
        if (O.vivas) L.push(`- Cobertura: ${O.medidas} de ${O.vivas} ofertas iniciadas tienen veredicto${O.futuras ? ', ' + O.futuras + ' aún no inician' : ''}.`);
        if (hayB) L.push(`- Banners y espacios: ${pc(B.pct)} (${$(B.incremento)} sobre lo esperado); ${B.funcionaron} funcionaron, ${B.noFuncionaron} no y ${B.sinCambio} sin efecto claro, de ${B.medidas} medidos. No se suma a las ofertas: comparten venta.`);
        L.push('', 'POR QUE');
        if (hayO) {
            const P = O.partes;
            L.push(`- Subieron: ${un(P.subieron.extraDia)} unidades por día (${$(P.subieron.extraVenta)}); bajaron: ${un(P.bajaron.extraDia)} (${$(P.bajaron.extraVenta)}); sin cambio claro: ${un(P.sinCambio.extraDia)} (${$(P.sinCambio.extraVenta)}). Neto: ${un(O.extraDia)}.`);
            if (c.topCategorias && c.topCategorias.length) L.push('- Mayor movimiento por categoría: ' + c.topCategorias.map(x => `${x.k} (${un(x.extraDia)} u/día)`).join(', ') + '.');
            if (O.concentracion.uTot > 0) L.push(`- ${O.concentracion.n80} de ${O.concentracion.total} ofertas con ventas reúnen el 80 % de las unidades vendidas en oferta.`);
        }
        if (!hayO && !hayB) L.push('- Sin datos suficientes para explicar un cambio.');
        L.push('', 'QUE HACEMOS');
        const A = c.acciones || [];
        if (A.length) A.slice(0, 5).forEach((a, i) => L.push(`${i + 1}. ${a.t}. ${a.d}`)); else L.push('- Nada urgente: ninguna alerta requiere decisión.');
        L.push('', 'QUE DECIDIMOS', '- (completar en la reunión)', '', 'NOTA DE LECTURA');
        L.push(`- Compara antes y después; no prueba que la promoción sea la causa. ${O.preliminar || B.preliminar ? 'Lectura preliminar: las ofertas o banners medidos llevan pocos días (se afirma a partir de unos ' + DIAS_FIRME + ').' : ''}`.trim());
        return L.join('\n');
    }

    /* ---- Fotos semanales: una lectura por semana para ver la tendencia ---- */
    // Lunes de la semana de una fecha AAAA-MM-DD (la semana empieza en lunes).
    function lunesDe(iso) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }
    const num = v => typeof v === 'number' && isFinite(v) ? v : null;
    // Números cortos de la lectura actual; es lo que se guarda en Turso (mismos campos que valida el Worker).
    function foto(C) {
        const O = C.ofertas, B = C.banners;
        return { of_pct: num(O.pct), of_extra_dia: num(O.extraDia), of_extra_venta: num(O.extraVenta), of_total: O.total, of_medidas: O.medidas, of_subieron: O.subieron, of_bajaron: O.bajaron,
            of_cobertura: O.cobertura === null ? null : Math.round(O.cobertura * 1000) / 10, of_revisar: O.revisar, of_dias: num(O.diasMediana), ban_pct: num(B.pct), ban_incremento: num(B.incremento), ban_medidas: B.medidas };
    }
    // Solo vale la pena guardar si hay al menos una oferta con veredicto: una lectura vacía no es tendencia.
    const hayFoto = C => C.ofertas.medidas > 0;
    // Fotos (cualquier orden) → filas de la más reciente a la más antigua, con el cambio contra la semana anterior que sí tiene dato (en puntos porcentuales; los porcentajes se guardan como fracción, 0.12 = 12 %).
    function tendencia(fotos, n) {
        const asc = [...fotos].sort((a, b) => a.semana < b.semana ? -1 : 1);
        const filas = asc.map((f, i) => { const ant = asc[i - 1], d = f.datos; return { semana: f.semana, ...d, dPp: ant && d.of_pct !== null && ant.datos.of_pct !== null ? Math.round((d.of_pct - ant.datos.of_pct) * 1e6) / 1e4 : null, dExtra: ant && d.of_extra_dia !== null && ant.datos.of_extra_dia !== null ? d.of_extra_dia - ant.datos.of_extra_dia : null }; });
        return filas.reverse().slice(0, n || 8);
    }

    /* ---- Integridad de los datos de venta: hasta cuándo llegan y si faltan días ---- */
    const ordDia = iso => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000);
    const isoDe = n => new Date(n * 86400000).toISOString().slice(0, 10);
    // dias = { 'Web|AAAA-MM-DD': {...}, 'App|...': {...} } (solo existen los días con dato); ventana = los `n` días que terminan en la última fecha con venta.
    function integridad(dias, ultima, hoy, n) {
        if (!ultima) return { hayDatos: false };
        n = n || 28; const fin = ordDia(ultima), atraso = Math.max(0, ordDia(hoy) - fin), faltan = { Web: [], App: [] };
        for (let i = n - 1; i >= 0; i--) { const f = isoDe(fin - i); for (const c of ['Web', 'App']) if (!dias[c + '|' + f]) faltan[c].push(f); }
        const total = faltan.Web.length + faltan.App.length;
        return { hayDatos: true, ultima, atraso, ventana: n, faltan, total, alDia: atraso <= 1 && total === 0 };
    }


    /* Hallazgos para «Hoy»: lo que falla, lo que revisar y lo que mejorar en Promociones, con la misma metodología que las demás herramientas.
       Sale solo de C = consolidar(...); no calcula nada nuevo. Máximo 4 renglones y hasta 2 de contexto («vigilar»). Lo estimado va rotulado como estimado. */
    function hallazgosHoy(C, href) {
        const O = (C && C.ofertas) || {}, B = (C && C.banners) || {}, h = href || 'herramientas/Promociones.html#vista=', out = [];
        const pesos = v => '$' + Math.round(v).toLocaleString('es-MX'), pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
        if (O.dejaron && O.dejaron.n > 0) {
            const v = O.dejaron.venta > 0 ? O.dejaron.venta : 0, parcial = O.dejaron.conDato < O.dejaron.n;
            out.push({ tipo: 'decidir', pri: 'alta', rol: ['g', 'a'], t: `${pl(O.dejaron.n, 'oferta lleva', 'ofertas llevan')} ${OC.CONST.DIAS_CERO} días o más sin una sola venta y antes vendía${O.dejaron.n === 1 ? '' : 'n'}`,
                x: `Revisa que estén publicadas y con producto disponible.${v ? ` Venta que se deja de captar: ≈ ${pesos(v)} (estimado${parcial ? ', solo de las que tienen base de 28 días' : ''}).` : ''}`,
                por: [['Ofertas sin ventas', String(O.dejaron.n), 'mal']].concat(v ? [['Venta que se deja de captar', '≈ ' + pesos(v), 'mal']] : []), causa: 'dejaron de vender con la oferta', href: h + 'ofertas', est: v ? { n: Math.round(v), u: 'pesos de venta que se dejan de captar (estimado)' } : null });
        }
        if (O.sinEfecto && O.sinEfecto.n > 0) {
            const v = O.sinEfecto.regalado > 0 ? O.sinEfecto.regalado : 0;
            out.push({ tipo: 'semana', pri: 'media', rol: ['g', 'a'], t: `${pl(O.sinEfecto.n, 'oferta con descuento alto y sin efecto', 'ofertas con descuento alto y sin efecto')}`,
                x: `Descuento de ${OC.CONST.DESC_ALTO} % o más que no subió las ventas. Revisa si el descuento se justifica.${v ? ` Descuento sin efecto: ≈ ${pesos(v)} (estimado).` : ''}`,
                por: [['Ofertas', String(O.sinEfecto.n), 'mal']].concat(v ? [['Descuento sin efecto', '≈ ' + pesos(v), 'mal']] : []), causa: 'descuento alto sin efecto en las ventas', href: h + 'ofertas', est: v ? { n: Math.round(v), u: 'pesos de descuento sin efecto (estimado)' } : null });
        }
        if (B.noFuncionaron > 0) {
            const v = B.perdida < 0 ? -B.perdida : 0;
            out.push({ tipo: 'semana', pri: 'media', rol: ['g', 'a'], t: `${pl(B.noFuncionaron, 'banner no funcionó', 'banners no funcionaron')}`,
                x: `Vendió menos de lo esperado en sus fechas${v ? ` (≈ ${pesos(v)} menos)` : ''}. Es una comparación antes y después, no una causa probada.`,
                por: [['Banners', String(B.noFuncionaron), 'mal']].concat(v ? [['Contra lo esperado', '−' + pesos(v), 'mal']] : []), causa: 'vendió menos de lo esperado', href: h + 'resultados', est: v ? { n: Math.round(v), u: 'pesos menos que lo esperado' } : null });
        }
        const sube = O.subieron || 0, func = B.funcionaron || 0;
        if (sube + func > 0) out.push({ tipo: 'oportunidad', pri: 'impulsar', rol: ['g'], t: `Repetir lo que funcionó: ${[sube ? pl(sube, 'oferta', 'ofertas') : '', func ? pl(func, 'banner', 'banners') : ''].filter(Boolean).join(' y ')}`,
            x: 'Vendieron más que en sus días previos. Revisa qué tenían en común (categoría, descuento o espacio) antes de repetirlo.', por: (sube ? [['Ofertas que subieron', String(sube), 'bien']] : []).concat(func ? [['Banners que funcionaron', String(func), 'bien']] : []), href: h + 'resumen' });
        if ((O.medidas > 0 || B.medidas > 0) && (O.preliminar || B.preliminar)) {
            const d = O.preliminar ? O.diasMediana : B.diasMediana;
            out.push({ tipo: 'vigilar', pri: 'vigilar', rol: ['g', 'a'], t: 'Promociones: lectura preliminar', x: `La mediana lleva ${Math.round(d)} día${Math.round(d) === 1 ? '' : 's'} en oferta; la lectura se vuelve firme desde ${DIAS_FIRME}. Es una referencia, no una conclusión.`, por: [['Días (mediana)', String(Math.round(d)), 'neutro']], href: h + 'resumen' });
        }
        const sinBase = (O.sinBase || 0), sinMedir = (B.sinMedir || 0);
        if (sinBase + sinMedir > 0) out.push({ tipo: 'vigilar', pri: 'vigilar', rol: ['g', 'a'], t: 'Promociones: sin base para medirse', x: `${sinBase ? pl(sinBase, 'oferta', 'ofertas') + ' sin base suficiente' : ''}${sinBase && sinMedir ? ' y ' : ''}${sinMedir ? pl(sinMedir, 'banner', 'banners') + ' sin medir' : ''}: no se puede saber si funcionaron.`, por: [], href: h + 'resumen' });
        return out;
    }

    const API = { hallazgosHoy, integridad, consolidar, topConResto, texto, DIAS_FIRME, lunesDe, foto, hayFoto, tendencia };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ResumenCalculo = API;
})(typeof window !== 'undefined' ? window : globalThis);
