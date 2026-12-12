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
            // Web y App son plataformas distintas: el mismo espacio en una y otra no se estorba. Solo cuenta si comparten canal.
            if (!canalesDe(a.canal).some(c => canalesDe(b.canal).includes(c))) continue;
            if (a.desde <= b.hasta && b.desde <= a.hasta) out.push([a, b]);
        }
        return out;
    }
    function estadoVigencia(p, hoy) { return p.hasta < hoy ? 'finalizada' : p.desde > hoy ? 'proxima' : 'activa'; }


    // Cuánto se promociona cada mes: exposición (promociones, días con promo, cobertura, canales, espacios) y, si hay totales de GA4,
    // lo que dejaron. Los totales de GA4 son por banner y no por día, así que se reparten por los días de calendario que cada promo cae en el mes.
    function porMes(promos, hoy) {
        const L = (promos || []).filter(p => p.desde && p.hasta && p.hasta >= p.desde);
        if (!L.length) return [];
        const mes = f => f.slice(0, 7), ultimoDia = k => { const [y, m] = k.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
        let k = L.map(p => mes(p.desde)).sort()[0]; const fin = L.map(p => mes(p.hasta)).sort().slice(-1)[0], out = [];
        for (; k <= fin; k = mes(suma(k + '-28', 4).slice(0, 7) + '-01') ) {
            const ini = k + '-01', finMes = k + '-' + String(ultimoDia(k)).padStart(2, '0'), prog = ini > hoy, tope = prog || finMes < hoy ? finMes : hoy;
            const dias = new Set(), web = new Set(), app = new Set(), esp = new Set(); let diasBanner = 0, n = 0, imp = 0, clics = 0, ped = 0, ing = 0, conGa4 = 0, termin = 0;
            L.forEach(p => {
                const a = p.desde > ini ? p.desde : ini, z = p.hasta < tope ? p.hasta : tope; if (z < a) return;
                n++; esp.add((p.espacio || '').trim().toLowerCase());
                rango(a, z).forEach(f => { dias.add(f); diasBanner++; if (p.canal !== 'App') web.add(f); if (p.canal !== 'Web') app.add(f); });
                if (p.hasta < hoy) { termin++; if (p.ga4 && p.ga4.imp > 0) conGa4++; }
                if (p.ga4 && p.ga4.imp > 0) {
                    const total = rango(p.desde, p.hasta).length, a2 = p.desde > ini ? p.desde : ini, z2 = p.hasta < finMes ? p.hasta : finMes, part = z2 >= a2 ? rango(a2, z2).length / total : 0;
                    imp += p.ga4.imp * part; clics += (p.ga4.clics || 0) * part; ped += (p.ga4.ped || 0) * part; ing += (p.ga4.ing || 0) * part;
                }
            });
            const diasRef = rango(ini, tope).length;
            out.push({ k, programado: prog, diasRef, promos: n, diasBanner, diasCon: dias.size, cobertura: diasRef ? dias.size / diasRef : 0, web: web.size, app: app.size, espacios: esp.size, imp, clics, ctr: imp > 0 ? clics / imp : null, ped, ing, conGa4, terminadas: termin });
        }
        return out.reverse();
    }

    const API = { medir, traslapes, porMes, estadoVigencia, suma, rango, canalesDe, CONST: { MIN_DIAS_PROMO, MIN_DIAS_BASE, VENTANA, UMBRAL_MIN } };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PromoCalculo = API;
})(typeof window !== 'undefined' ? window : globalThis);
