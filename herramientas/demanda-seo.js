/* Demanda · SEO con Search Console. Sin dependencias; lo usan Demanda.html y su verificador.
   Entrada: la respuesta de /calc/seo-oportunidades (totales y una fila por consulta en tres ventanas: actual, previa y año anterior).
   Método: demanda = impresiones por semana; captura = CTR contra el CTR que tus propios datos muestran para esa posición (sin curvas externas);
   clics perdidos = impresiones por semana × (CTR esperado − CTR real) y es una ESTIMACIÓN. La prioridad se decide con reglas y cada una dice por qué.
   Pesos reales: CTR = Σ clics ÷ Σ impresiones y posición = Σ(posición × impresiones) ÷ Σ impresiones. */
(function (root) {
    const CFG_DEF = { marca: [], minImp: 50, minClics: 5, crece: 30, minCurva: 1000 };
    const sinAc = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    const cfgDe = c => Object.assign({}, CFG_DEF, c || {}, { marca: ((c && c.marca) || []).map(sinAc).filter(Boolean) });
    const razon = (a, b) => b > 0 ? a / b - 1 : null;       // variación relativa; null = sin base
    const ctrDe = (c, i) => i > 0 ? c / i : null, posDe = (p, i) => i > 0 ? p / i : null;
    const GRUPOS = { ya: 'Optimizar ya', emergente: 'Demanda emergente', vigilar: 'Vigilar', despues: 'Optimizar después', defender: 'Defender', no: 'No optimizar' };
    const ORDEN = ['ya', 'emergente', 'vigilar', 'despues', 'defender', 'no'];
    const cubeta = pos => Math.max(1, Math.min(20, Math.round(pos)));

    // CTR esperado por posición entera (1–20): CTR agregado de las consultas que NO son de marca en esa posición; con menos de minCurva impresiones
    // en la cubeta no se usa y se arrastra la anterior; nunca sube al alejarse de la posición 1. Para juzgar una consulta se le quita su propio
    // aporte a la cubeta (si no, una consulta grande se compararía contra sí misma y nunca «perdería» clics).
    function curva(filas, cfg) {
        const c = Array.from({ length: 21 }, () => ({ cl: 0, im: 0 })), entra = f => !f.marca && f.pos !== null && f.impr_act > 0;
        filas.forEach(f => { if (!entra(f)) return; const b = c[cubeta(f.pos)]; b.cl += f.clics_act; b.im += f.impr_act; });
        const armar = (quita, bq) => { const esp = Array(21).fill(null), obs = Array(21).fill(false); let prev = null;
            for (let p = 1; p <= 20; p++) { const b = c[p], im = b.im - (quita && p === bq ? quita.impr_act : 0), cl = b.cl - (quita && p === bq ? quita.clics_act : 0); let v = im >= cfg.minCurva ? cl / im : null; if (v !== null) obs[p] = true; if (v === null) v = prev; else if (prev !== null && v > prev) v = prev; esp[p] = v; if (v !== null) prev = v; }
            return { esp, obs }; };
        const base = armar(null, 0);
        return { esp: base.esp, obs: base.obs, impr: c.map(x => x.im), clics: c.map(x => x.cl), de: f => { if (f.pos === null) return null; const bq = cubeta(f.pos); return (entra(f) ? armar(f, bq) : base).esp[bq]; } };
    }

    function analizar(datos, cfgIn) {
        const cfg = cfgDe(cfgIn), v = datos.ventana || {}, dias = v.corte && v.ini ? Math.round((Date.parse(v.corte) - Date.parse(v.ini)) / 864e5) : 28, sem = Math.max(1, dias / 7), t = datos.total || {};
        const tot = (c, i, p) => ({ clics: c || 0, impr: i || 0, ctr: ctrDe(c || 0, i || 0), pos: posDe(p || 0, i || 0) });
        const kpi = { act: tot(t.clics_act, t.impr_act, t.posimp_act), prev: tot(t.clics_prev, t.impr_prev, t.posimp_prev), ya: tot(t.clics_ya, t.impr_ya, t.posimp_ya), semanas: t.semanas_act || 0 };
        kpi.var = { clics: razon(kpi.act.clics, kpi.prev.clics), impr: razon(kpi.act.impr, kpi.prev.impr), ctr: kpi.act.ctr !== null && kpi.prev.ctr !== null ? kpi.act.ctr - kpi.prev.ctr : null, pos: kpi.act.pos !== null && kpi.prev.pos !== null ? kpi.act.pos - kpi.prev.pos : null,
            climasYa: razon(kpi.act.clics, kpi.ya.clics), imprYa: razon(kpi.act.impr, kpi.ya.impr) };
        const filas = (datos.filas || []).map(f => {
            const impr = f.impr_act / sem, clics = f.clics_act / sem, ctr = ctrDe(f.clics_act, f.impr_act), pos = posDe(f.posimp_act, f.impr_act), posP = posDe(f.posimp_prev, f.impr_prev), q = sinAc(f.consulta);
            return Object.assign({}, f, { impr, clics, ctr, pos, posPrev: posP, marca: cfg.marca.some(m => q.includes(m)), nueva: f.impr_act > 0 && !(f.impr_prev > 0),
                tImpr: razon(f.impr_act, f.impr_prev), tClics: razon(f.clics_act, f.clics_prev), tImprYa: razon(f.impr_act, f.impr_ya), dPos: pos !== null && posP !== null ? pos - posP : null });
        }).filter(f => f.impr_act > 0);
        const cv = curva(filas, cfg);
        filas.forEach(f => {
            f.ctrEsp = f.pos !== null && f.pos >= 3.5 ? cv.de(f) : null;   // en las posiciones 1–3 no se estima nada que recuperar
            f.perdidos = f.pos !== null && f.pos >= 3.5 && f.ctrEsp !== null && f.ctr !== null ? Math.max(0, f.impr * (f.ctrEsp - f.ctr)) : 0;   // clics por semana: estimado
            const demanda = f.impr >= cfg.minImp, zona = f.pos !== null && f.pos >= 3.5 && f.pos <= 20.5, lejos = f.pos !== null && f.pos > 20.5, crece = f.nueva || (f.tImpr !== null && f.tImpr * 100 >= cfg.crece);
            const cae = f.tClics !== null && f.tClics <= -0.2 && f.dPos !== null && f.dPos >= 2;
            f.razones = [['Hay demanda: ' + Math.round(f.impr) + ' impr/sem (mínimo ' + cfg.minImp + ')', demanda], ['Posición 4–20' + (f.pos !== null ? ' (hoy ' + f.pos.toFixed(1) + ')' : ''), zona], ['Pierde ≥ ' + cfg.minClics + ' clics/sem (estimado ≈ ' + Math.round(f.perdidos) + ')', f.perdidos >= cfg.minClics]];
            let g, por;
            if (f.marca) { g = 'defender'; por = 'Consulta de marca: vigilar que no caiga.'; }
            else if (f.pos !== null && f.pos < 3.5) { g = 'defender'; por = 'Ya está en las posiciones 1–3: defender.'; }
            else if (demanda && lejos && crece) { g = 'emergente'; por = (f.nueva ? 'Consulta nueva' : 'Sube ' + Math.round(f.tImpr * 100) + ' %') + ' y está lejos (posición ' + f.pos.toFixed(0) + '): no hay página que la cubra bien.'; }
            else if (demanda && cae) { g = 'vigilar'; por = 'Pierde clics (' + Math.round(f.tClics * 100) + ' %) y bajó ' + f.dPos.toFixed(1) + ' posiciones.'; }
            else if (demanda && zona && f.perdidos >= cfg.minClics) { g = 'ya'; por = f.pos <= 10.5 ? 'En la primera página con CTR bajo: mejorar título y descripción.' : 'En la segunda página con demanda: empujar a la primera.'; }
            else if (demanda && zona && f.perdidos > 0) { g = 'despues'; por = 'Hay oportunidad pero chica: menos de ' + cfg.minClics + ' clics por semana por recuperar.'; }
            else { g = 'no'; por = !demanda ? 'Poca demanda (menos de ' + cfg.minImp + ' impresiones por semana).' : lejos ? 'Muy lejos (posición ' + f.pos.toFixed(0) + ') y sin crecer.' : 'Sin clics que recuperar.'; }
            f.grupo = g; f.por = por;
        });
        const orden = (a, b) => ORDEN.indexOf(a.grupo) - ORDEN.indexOf(b.grupo) || (a.grupo === 'ya' ? b.perdidos - a.perdidos : b.impr - a.impr);
        filas.sort(orden);
        const cuenta = {}; ORDEN.forEach(g => cuenta[g] = filas.filter(f => f.grupo === g).length);
        const perdidosYa = filas.filter(f => f.grupo === 'ya').reduce((s, f) => s + f.perdidos, 0);
        const lecturas = [];
        if (kpi.act.impr > 0) {
            const pc = x => x === null ? '' : Math.abs(x) < 0.005 ? ' (sin cambio)' : ` (${x > 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(0)} %)`;
            lecturas.push(`En las últimas ${Math.round(sem)} semanas Google mostró tu sitio ${Math.round(kpi.act.impr).toLocaleString('es-MX')} veces${pc(kpi.var.impr)} y recibió ${Math.round(kpi.act.clics).toLocaleString('es-MX')} clics${pc(kpi.var.clics)}.`);
            if (kpi.var.ctr !== null && Math.abs(kpi.var.ctr) >= 0.0005) lecturas.push(`El CTR pasó de ${(kpi.prev.ctr * 100).toFixed(1)} % a ${(kpi.act.ctr * 100).toFixed(1)} %.`);
            if (cuenta.ya) lecturas.push(`Hay ${cuenta.ya} consulta${cuenta.ya === 1 ? '' : 's'} para optimizar ya (≈ ${Math.round(perdidosYa).toLocaleString('es-MX')} clics por semana que hoy se pierden, estimado).`);
            if (cuenta.emergente) lecturas.push(`${cuenta.emergente} con demanda emergente sin página que la cubra.`);
            if (cuenta.vigilar) lecturas.push(`${cuenta.vigilar} pierde${cuenta.vigilar === 1 ? '' : 'n'} posición y clics: vigilar.`);
        }
        return { cfg, sem, kpi, filas, cuenta, perdidosYa, curva: cv, lectura: lecturas.join(' '), cortada: (datos.filas || []).length >= (datos.top || 3000), cobertura: datos.cobertura || null, ventana: v, hayDatos: kpi.act.impr > 0 || kpi.prev.impr > 0 };
    }
    const API = { analizar, curva, GRUPOS, ORDEN, CFG_DEF, sinAc, cfgDe };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DemandaSEO = API;
})(typeof window !== 'undefined' ? window : globalThis);
