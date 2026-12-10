/* Cálculo de resultado de una promoción onsite (banner o espacio del sitio). Sin dependencias; lo usan Promociones.html y su verificador.
   Método: la promoción se compara contra lo esperado según los 28 días previos, ajustado por día de la semana.
   Es una comparación antes/durante, no una prueba causal: el veredicto lo dice. */
(function (root) {
    const MIN_DIAS_PROMO = 3, MIN_DIAS_BASE = 14, VENTANA = 28, UMBRAL_MIN = 0.05;
    const suma = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    const dow = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
    const rango = (a, b) => { const o = []; for (let f = a; f <= b; f = suma(f, 1)) o.push(f); return o; };
    const canalesDe = c => c === 'Web' ? ['Web'] : c === 'App' ? ['App'] : ['Web', 'App'];
    const enRango = (f, r) => f >= r.desde && f <= (r.hasta || r.desde);

    // dias: { 'Canal|fecha': { venta, pedidos, ses } }. Devuelve el día sumado de los canales de la promo, o null si falta venta en alguno.
    function dia(dias, canales, f) {
        let v = 0, p = 0, s = 0, hay = true;
        canales.forEach(c => { const x = dias[c + '|' + f]; if (!x || x.venta === undefined) hay = false; else { v += x.venta; p += x.pedidos || 0; s += x.ses || 0; } });
        return hay ? { venta: v, pedidos: p, ses: s } : null;
    }
    const prom = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    const desv = a => { if (a.length < 2) return 0; const m = prom(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };

    /* promo: { id, desde, hasta, canal }. ctx: { dias, ultimaFecha, eventos:[{desde,hasta}], otras:[promos] } */
    function medir(promo, ctx) {
        const canales = canalesDe(promo.canal), fin = promo.hasta < ctx.ultimaFecha ? promo.hasta : ctx.ultimaFecha;
        const base = { estado: 'ok', diasPromo: 0, diasBase: 0, excluidos: 0 };
        if (!promo.desde || !promo.hasta || promo.hasta < promo.desde) return { ...base, estado: 'fechas', veredicto: 'Fechas inválidas' };
        if (promo.desde > ctx.ultimaFecha) return { ...base, estado: 'futura', veredicto: 'Aún no inicia' };
        const diasP = rango(promo.desde, fin).map(f => ({ f, d: dia(ctx.dias, canales, f) })).filter(x => x.d);
        const bIni = suma(promo.desde, -VENTANA), bFin = suma(promo.desde, -1);
        const contam = f => (ctx.eventos || []).some(e => enRango(f, e)) || (ctx.otras || []).some(o => o.id !== promo.id && (o.canal === promo.canal || o.canal === 'Web y App' || promo.canal === 'Web y App') && o.desde && enRango(f, o));
        let excluidos = 0; const diasB = [];
        rango(bIni, bFin).forEach(f => { const d = dia(ctx.dias, canales, f); if (!d) return; if (contam(f)) { excluidos++; return; } diasB.push({ f, d }); });
        const r = { ...base, diasPromo: diasP.length, diasBase: diasB.length, excluidos, enCurso: promo.hasta > ctx.ultimaFecha, fin };
        if (diasP.length < MIN_DIAS_PROMO) return { ...r, estado: 'pocos', veredicto: r.enCurso ? 'En curso: aún pocos días' : 'Sin días suficientes con datos' };
        if (diasB.length < MIN_DIAS_BASE) return { ...r, estado: 'sinbase', veredicto: 'Sin base suficiente' };
        // Esperado: media del mismo día de la semana en la base (si hay 2 o más); si no, media general
        const mediaGen = k => prom(diasB.map(x => x.d[k]));
        const mediaDow = (k, w) => { const m = diasB.filter(x => dow(x.f) === w).map(x => x.d[k]); return m.length >= 2 ? prom(m) : mediaGen(k); };
        const esp = { venta: 0, pedidos: 0, ses: 0 }, real = { venta: 0, pedidos: 0, ses: 0 };
        diasP.forEach(x => ['venta', 'pedidos', 'ses'].forEach(k => { real[k] += x.d[k]; esp[k] += mediaDow(k, dow(x.f)); }));
        const n = diasP.length, vb = diasB.map(x => x.d.venta), cv = prom(vb) > 0 ? desv(vb) / prom(vb) : 0;
        const umbral = Math.max(UMBRAL_MIN, 2 * cv / Math.sqrt(n));
        const pct = esp.venta > 0 ? (real.venta - esp.venta) / esp.venta : null;
        const tasa = o => o.ses > 0 ? o.pedidos / o.ses : null, tk = o => o.pedidos > 0 ? o.venta / o.pedidos : null;
        let desc = null;
        if (esp.ses > 0 && esp.pedidos > 0 && real.ses > 0 && real.pedidos > 0) {
            const c0 = tasa(esp), t0 = tk(esp), c1 = tasa(real), t1 = tk(real);
            desc = { trafico: (real.ses - esp.ses) * c0 * t0, conversion: real.ses * (c1 - c0) * t0, ticket: real.ses * c1 * (t1 - t0) };
        }
        let veredicto = 'Sin efecto claro', tono = 'neutro';
        if (pct !== null && pct >= umbral) { veredicto = 'Funcionó'; tono = 'bien'; } else if (pct !== null && pct <= -umbral) { veredicto = 'No funcionó'; tono = 'mal'; }
        if (r.enCurso) veredicto += ' (parcial)';
        return { ...r, estado: 'ok', real, esp, n, pct, umbral, incremento: real.venta - esp.venta, desc, cr: { real: tasa(real), esp: tasa(esp) }, ticket: { real: tk(real), esp: tk(esp) }, veredicto, tono };
    }

    // Promociones que usan el mismo espacio en fechas que se traslapan (el efecto de una contamina al de la otra)
    function traslapes(promos) {
        const out = [];
        for (let i = 0; i < promos.length; i++) for (let j = i + 1; j < promos.length; j++) {
            const a = promos[i], b = promos[j];
            if (!a.desde || !b.desde || !a.espacio || a.espacio.trim().toLowerCase() !== (b.espacio || '').trim().toLowerCase()) continue;
            if (a.desde <= b.hasta && b.desde <= a.hasta) out.push([a, b]);
        }
        return out;
    }
    function estadoVigencia(p, hoy) { return p.hasta < hoy ? 'finalizada' : p.desde > hoy ? 'proxima' : 'activa'; }

    const API = { medir, traslapes, estadoVigencia, suma, rango, canalesDe, CONST: { MIN_DIAS_PROMO, MIN_DIAS_BASE, VENTANA, UMBRAL_MIN } };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PromoCalculo = API;
})(typeof window !== 'undefined' ? window : globalThis);
