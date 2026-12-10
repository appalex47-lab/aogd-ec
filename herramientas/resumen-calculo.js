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
    function topConResto(grupos, n) {
        const g = [...grupos].sort((a, b) => Math.abs(b.extraDia) - Math.abs(a.extraDia));
        if (g.length <= n) return { filas: g, resto: null };
        const r = g.slice(n), sum = f => r.reduce((t, x) => t + x[f], 0);
        return { filas: g.slice(0, n), resto: { k: `Otras ${r.length}`, n: sum('n'), medidas: sum('medidas'), subieron: sum('subieron'), bajaron: sum('bajaron'), uOferta: sum('uOferta'), uPrevio: sum('uPrevio'), extraDia: sum('extraDia'), extraVenta: sum('extraVenta'), pct: sum('uPrevio') > 0 ? sum('uOferta') / sum('uPrevio') - 1 : null } };
    }

    const API = { consolidar, topConResto, DIAS_FIRME };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ResumenCalculo = API;
})(typeof window !== 'undefined' ? window : globalThis);
