/* ADAC · Análisis, Decisión y Activación Comercial — motor determinístico y explicable.
 *
 * Sin dependencias ni red: recibe filas de venta (ya cargadas por el tablero) y devuelve clasificación,
 * diagnóstico, prioridad, recomendación de estrategia y canal, y evaluación de acciones.
 * Fila de entrada: { f:'YYYY-MM-DD', c:canal, sku, n:nombre, cat:categoría, v:venta, u:unidades, p:pedidos }.
 * Señales opcionales (si no vienen, el motor lo dice y no las inventa):
 *   ctx.negados   : Map sku → { veces, piezas } en la ventana actual y base: { a:{veces,piezas}, b:{...} }
 *   ctx.embudo    : Map sku → { a:{vistas,carritos,compras}, b:{...} }  (solo Web)
 * Todo número sale de las filas; ninguna recomendación se presenta como certeza.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.ADAC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const CFG = {
        crecG: 10,            // % de crecimiento de ventas para considerarlo en alza
        caidaG: -10,          // % de caída para considerarlo en recuperación
        critG: -25,           // % de caída que, con peso suficiente, lo vuelve crítico
        estancadoG: 5,        // |%| por debajo del cual hay poco dinamismo
        minShBase: 0.05,      // % mínimo de la venta total base para tener evidencia (evita crecimientos de base pequeña)
        minDiasVenta: 3,      // días con venta mínimos en la base o la ventana
        critShMin: 0.3,       // % de la venta base total que debe pesar un producto para llamarlo crítico
        ganadorShMin: 0.5,    // % de la venta total para ser «ganador» (en vez de «alto potencial»)
        picoMax: 0.6,         // si una sola semana concentra más de este % de la venta de la ventana, el alza es puntual
        concCanal: 0.6,       // un canal explica la caída si aporta al menos este % de ella
        caidaCanal: -10,      // % de caída por canal para decir que ese canal cayó
        ticket: { ratio: 1.25, minPedidos: 8, minPedidosCanal: 3, clasesOk: ['A', 'B', 'D'] },   // impulsor de ticket: valor por pedido ≥ ratio × ticket promedio, con pedidos mínimos y clase sana
        desabasto: { minVeces: 3, subeMin: 50 },   // negados mínimos y % de alza contra su base para sospechar desabasto
        pesos: { tam: 0.35, contrib: 0.20, urg: 0.20, pot: 0.15, esf: 0.10 },
        regulado: /medic|farmac|receta|antibi[oó]t|controlad|insulin|psicotr|vacuna/i
    };

    // ───────── utilidades de fecha y suma ─────────
    const ms = f => Date.parse(f + 'T00:00:00Z');
    const dias = (a, b) => Math.round((ms(b) - ms(a)) / 86400000) + 1;
    const mas = (f, n) => new Date(ms(f) + n * 86400000).toISOString().slice(0, 10);
    const suma = (rows, k) => rows.reduce((s, r) => s + (+r[k] || 0), 0);
    const pct = (a, b) => b > 0 ? (a / b - 1) * 100 : null;
    const nz = x => x === null || x === undefined || isNaN(x) ? null : x;
    const redondeo = (x, d = 1) => x === null ? null : Math.round(x * 10 ** d) / 10 ** d;
    const dinero = x => (x < 0 ? '−' : '') + '$' + Math.round(Math.abs(x)).toLocaleString('en-US');
    const signo = x => x === null ? 'sin dato' : (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(1) + '%';

    // ───────── 1. MEDIR: perfil por producto y categoría ─────────
    function ventanas(regs, V) {
        const nA = dias(V.ini, V.fin); let nB = 0;
        for (let f = V.bIni; f <= V.bFin; f = mas(f, 1)) if (!V.baseOk || V.baseOk(f)) nB++;   // los días de evento no cuentan en la base
        return { nA, nB, esc: V.esc > 0 ? V.esc : nB > 0 ? nA / nB : 0 };
    }
    function semanas(rows, fin, n) {   // n semanas (7 días) terminando en fin; la más reciente al final
        const out = Array(n).fill(0);
        rows.forEach(r => { const k = Math.floor((ms(fin) - ms(r.f)) / 86400000 / 7); if (k >= 0 && k < n) out[n - 1 - k] += r.v; });
        return out;
    }
    function agrupar(regs, clave) {
        const m = new Map();
        regs.forEach(r => { const k = clave(r); let x = m.get(k); if (!x) m.set(k, x = []); x.push(r); });
        return m;
    }
    function metricas(a, b, esc) {
        const v = suma(a, 'v'), u = suma(a, 'u'), p = suma(a, 'p');
        const vb = suma(b, 'v') * esc, ub = suma(b, 'u') * esc, pb = suma(b, 'p') * esc;
        return { v, u, p, vb, ub, pb, g: pct(v, vb), gu: pct(u, ub), gp: pct(p, pb), d: v - vb,
            aur: u > 0 ? v / u : null, aurb: ub > 0 ? vb / ub : null, upt: p > 0 ? u / p : null, uptb: pb > 0 ? ub / pb : null };
    }
    function descomponer(m) {   // Δ ventas = pedidos × unidades/pedido × precio/unidad (reparto logarítmico: suma exacta)
        if (!(m.v > 0 && m.vb > 0 && m.p > 0 && m.pb > 0 && m.u > 0 && m.ub > 0)) return null;
        const dV = m.v - m.vb, L = Math.log(m.v / m.vb), parte = l => Math.abs(L) < 1e-9 ? 0 : dV * l / L;
        return [{ id: 'pedidos', v: parte(Math.log(m.p / m.pb)) }, { id: 'upt', v: parte(Math.log(m.upt / m.uptb)) }, { id: 'aur', v: parte(Math.log(m.aur / m.aurb)) }];
    }
    function perfil(regs, V, cfg) {
        cfg = { ...CFG, ...(cfg || {}) };
        const w = ventanas(regs, V);
        const A = regs.filter(r => r.f >= V.ini && r.f <= V.fin), B = regs.filter(r => r.f >= V.bIni && r.f <= V.bFin && (!V.baseOk || V.baseOk(r.f)));
        const hist = regs.filter(r => r.f <= V.fin && r.f >= mas(V.fin, -8 * 7 + 1));
        const totA = suma(A, 'v'), totB = suma(B, 'v') * w.esc;
        const canales = [...new Set(regs.map(r => r.c))].sort();
        const catA = agrupar(A, r => r.cat), catB = agrupar(B, r => r.cat);
        const construir = (rowsA, rowsB, rowsH, extra) => {
            const m = metricas(rowsA, rowsB, w.esc);
            const dv = new Set(rowsA.filter(r => r.v > 0).map(r => r.f)).size, dvb = new Set(rowsB.filter(r => r.v > 0).map(r => r.f)).size;
            const sem = semanas(rowsH, V.fin, 8), ult4 = sem.slice(4).reduce((a, b) => a + b, 0), ant4 = sem.slice(0, 4).reduce((a, b) => a + b, 0);
            const semA = semanas(rowsA, V.fin, Math.max(1, Math.ceil(w.nA / 7))), picoA = m.v > 0 ? Math.max(...semA) / m.v : 0;
            const media = sem.reduce((a, b) => a + b, 0) / 8, sd = Math.sqrt(sem.reduce((s, x) => s + (x - media) ** 2, 0) / 8);
            const porCanal = canales.map(c => {
                const ma = rowsA.filter(r => r.c === c), mb = rowsB.filter(r => r.c === c), x = metricas(ma, mb, w.esc);
                return { c, v: x.v, vb: x.vb, d: x.d, g: x.g, u: x.u, p: x.p, aur: x.aur, sh: m.v > 0 ? x.v / m.v * 100 : 0, shb: m.vb > 0 ? x.vb / m.vb * 100 : 0 };
            });
            const ult = rowsH.filter(r => r.v > 0).map(r => r.f).sort().pop() || null;
            return { ...m, ...extra, sh: totA > 0 ? m.v / totA * 100 : 0, shb: totB > 0 ? m.vb / totB * 100 : 0, ctr: totB > 0 ? m.d / totB * 100 : null,
                diasVenta: dv, diasVentaBase: dvb, sem, tend4: ant4 > 0 ? (ult4 / ant4 - 1) * 100 : null, picoA, cv: media > 0 ? sd / media : null,
                semanasConVenta4: sem.slice(4).filter(x => x > 0).length, canales: porCanal, ultimaVenta: ult, diasSinVenta: ult ? dias(ult, V.fin) - 1 : null,
                comp: descomponer(m) };
        };
        const cats = [...new Set([...catA.keys(), ...catB.keys()])].map(cat => {
            const a = catA.get(cat) || [], b = catB.get(cat) || [], h = hist.filter(r => r.cat === cat);
            return construir(a, b, h, { tipo: 'cat', clave: cat, n: cat, cat });
        }).sort((x, y) => y.v - x.v);
        const skuA = agrupar(A, r => r.sku), skuB = agrupar(B, r => r.sku), skuH = agrupar(hist, r => r.sku);
        const skus = [...new Set([...skuA.keys(), ...skuB.keys()])].map(sku => {
            const a = skuA.get(sku) || [], b = skuB.get(sku) || [], h = skuH.get(sku) || [], f = (a[0] || b[0] || h[0]);
            const it = construir(a, b, h, { tipo: 'sku', clave: sku, sku, n: f.n || sku, cat: f.cat });
            const c = cats.find(x => x.clave === f.cat); it.shCat = c && c.v > 0 ? it.v / c.v * 100 : null; it.catG = c ? c.g : null;
            return it;
        }).sort((x, y) => y.v - x.v);
        return { V, w, totA, totB, canales, cats, skus, cfg };
    }

    // ───────── 2. DETECTAR: clasificación A–E ─────────
    const CLASES = {
        A: { id: 'A', n: 'Ganador', color: 'emerald', desc: 'Crece con respaldo en unidades y pedidos y con peso comercial.' },
        B: { id: 'B', n: 'Alto potencial', color: 'sky', desc: 'Crece de forma sostenida con una base todavía pequeña o con margen de crecimiento en algún canal.' },
        C: { id: 'C', n: 'En recuperación', color: 'amber', desc: 'Cae contra su ritmo normal y requiere intervención.' },
        D: { id: 'D', n: 'Estancado', color: 'slate', desc: 'Poco dinamismo: se mantiene sin crecer ni caer de forma relevante.' },
        E: { id: 'E', n: 'Crítico', color: 'rose', desc: 'Deterioro importante con peso en la venta, o dejó de venderse.' },
        S: { id: 'S', n: 'Sin evidencia suficiente', color: 'zinc', desc: 'Base de venta demasiado pequeña o con pocos días para concluir nada.' }
    };
    function clasificar(it, cfg) {
        cfg = { ...CFG, ...(cfg || {}) };
        const pesoBase = Math.max(it.sh, it.shb), diasOk = Math.max(it.diasVenta, it.diasVentaBase) >= cfg.minDiasVenta;
        const ev = [];
        const evid = () => `Ventas ${signo(it.g)} (${dinero(it.v)} contra ${dinero(it.vb)}), unidades ${signo(it.gu)}, pedidos ${signo(it.gp)}; pesa ${it.sh.toFixed(2)}% de la venta.`;
        let id;
        if (pesoBase < cfg.minShBase || !diasOk) {
            id = 'S'; ev.push(`Pesa ${pesoBase.toFixed(2)}% de la venta con ${Math.max(it.diasVenta, it.diasVentaBase)} días de venta: no alcanza el mínimo (${cfg.minShBase}% y ${cfg.minDiasVenta} días) para concluir.`);
        } else if (it.vb > 0 && it.v === 0 && it.shb >= cfg.critShMin) {
            id = 'E'; ev.push(`Dejó de venderse en la ventana: vendía ${dinero(it.vb)} y hoy $0.`);
        } else if (it.g !== null && it.g <= cfg.critG && it.shb >= cfg.critShMin && (it.tend4 === null || it.tend4 < 0)) {
            id = 'E'; ev.push(evid(), `Cae más de ${Math.abs(cfg.critG)}%, pesa más de ${cfg.critShMin}% de la base y las últimas 4 semanas siguen a la baja.`);
        } else if (it.g !== null && it.g <= cfg.caidaG) {
            id = 'C'; ev.push(evid());
        } else if (it.g !== null && it.g >= cfg.crecG) {
            const apoyo = (it.gu === null || it.gu >= 0) && (it.gp === null || it.gp >= 0), puntual = it.picoA > cfg.picoMax && it.diasVenta > 0 && Math.ceil(it.diasVenta / 7) >= 2;
            const grande = it.sh >= cfg.ganadorShMin;
            if (grande && apoyo && !puntual) { id = 'A'; ev.push(evid(), 'Crecen ventas, unidades y pedidos a la vez: el alza no es solo de precio.'); }
            else { id = 'B'; ev.push(evid()); if (!grande) ev.push(`Su base es pequeña (${it.sh.toFixed(2)}% de la venta): se vigila antes de apostarle.`); if (!apoyo) ev.push('El alza no está respaldada por unidades o pedidos: puede ser solo precio o mezcla.'); if (puntual) ev.push('Una sola semana concentra la mayor parte del alza: puede ser puntual.'); }
        } else if (it.g !== null && Math.abs(it.g) < cfg.estancadoG) {
            id = 'D'; ev.push(evid(), 'Se mantiene dentro de ±' + cfg.estancadoG + '%.');
        } else if (it.g === null) {
            id = 'S'; ev.push('No tiene venta en el periodo base: no hay contra qué comparar.');
        } else { id = 'D'; ev.push(evid(), 'Cambio moderado: sin señal de alza ni de caída fuerte.'); }
        return { clase: id, ...CLASES[id], evidencia: ev };
    }

    // ───────── 3. INVESTIGAR: diagnóstico con hechos, señales, hipótesis y faltantes ─────────
    function diagnosticar(it, P, ctx, cfg) {
        cfg = { ...CFG, ...(cfg || {}) }; ctx = ctx || {};
        const hechos = [], senales = [], hipotesis = [], faltantes = [], validar = [];
        let causa = 'sin_causa', confianza = 'baja';
        const cae = it.g !== null && it.g < 0, sube = it.g !== null && it.g > 0;
        hechos.push(`Ventas ${signo(it.g)}: ${dinero(it.v)} contra ${dinero(it.vb)} en la base (${dinero(it.d)}).`);
        if (it.gp !== null) hechos.push(`Pedidos con el producto ${signo(it.gp)}; unidades ${signo(it.gu)}.`);
        const comp = it.comp;
        if (comp) {
            const dom = [...comp].sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
            hechos.push(`De ${dinero(it.d)}, ${comp.map(c => `${{ pedidos: 'pedidos', upt: 'unidades por pedido', aur: 'precio por unidad' }[c.id]} ${dinero(c.v)}`).join(', ')}.`);
            if (dom.id === 'pedidos') { causa = cae ? 'menos_pedidos' : 'mas_pedidos'; senales.push(`El cambio viene sobre todo del número de pedidos (${dinero(dom.v)}).`); }
            else if (dom.id === 'upt') { causa = cae ? 'menos_profundidad' : 'mas_profundidad'; senales.push(`El cambio viene de las unidades por pedido (${dinero(dom.v)}): se compra menos (o más) cantidad por pedido.`); }
            else { causa = cae ? 'precio_mezcla_baja' : 'precio_mezcla_alta'; senales.push(`El cambio viene del precio por unidad (${dinero(dom.v)}): ${it.aur > it.aurb ? 'subió' : 'bajó'} de ${dinero(it.aurb)} a ${dinero(it.aur)}.`); }
            confianza = 'media';
        } else faltantes.push('No hay pedidos y unidades en ambos periodos para separar el cambio en pedidos, unidades por pedido y precio.');
        // Canales
        const ch = it.canales.filter(c => c.vb > 0 || c.v > 0);
        if (cae && it.d < 0) {
            const bajan = ch.filter(c => c.d < 0), sumaBajan = bajan.reduce((s, c) => s + c.d, 0);
            const topC = [...bajan].sort((a, b) => a.d - b.d)[0];
            const cayeron = ch.filter(c => c.g !== null && c.g <= cfg.caidaCanal);
            if (topC && sumaBajan < 0 && topC.d / sumaBajan >= cfg.concCanal && cayeron.length <= 1) {
                senales.push(`${topC.c} explica ${Math.round(topC.d / sumaBajan * 100)}% de la caída (${dinero(topC.d)}); los demás canales no caen de forma relevante.`); causa = 'un_canal'; confianza = 'media';
                hipotesis.push(`Posible problema de ejecución en ${topC.c} (visibilidad, disponibilidad o atención en ese canal).`);
            } else if (cayeron.length >= 3 || (ch.length > 1 && cayeron.length === ch.length)) {
                senales.push(`Cae en ${cayeron.length} de ${ch.length} canales: la caída es generalizada.`); causa = causa === 'sin_causa' || causa.startsWith('menos_pedidos') ? 'generalizada' : causa;
                hipotesis.push('Posible pérdida de demanda, de competitividad o de posicionamiento del producto, no de un canal en particular.');
            }
        }
        if (sube && it.d > 0) {
            const ganan = ch.filter(c => c.d > 0), sg = ganan.reduce((s, c) => s + c.d, 0), topC = [...ganan].sort((a, b) => b.d - a.d)[0];
            if (topC && sg > 0) senales.push(`${topC.c} aporta ${Math.round(topC.d / sg * 100)}% del crecimiento (${dinero(topC.d)}).`);
        }
        // Contexto de categoría
        if (it.tipo === 'sku' && it.catG !== null && it.g !== null) {
            if (cae && it.catG >= 0) { senales.push(`Su categoría ${it.cat} ${signo(it.catG)}: el producto se rezaga frente a su categoría.`); hipotesis.push('Puede estar perdiendo participación frente a otros productos de la categoría (sustitución, precio relativo o visibilidad).'); }
            else if (cae && it.catG < 0) senales.push(`Su categoría ${it.cat} también cae (${signo(it.catG)}): parte del efecto viene de la categoría.`);
            else if (sube && it.catG < 0) senales.push(`Crece (${signo(it.g)}) mientras su categoría cae (${signo(it.catG)}): gana participación.`);
        }
        // Señales opcionales: disponibilidad y embudo
        const ng = ctx.negados && ctx.negados.get ? ctx.negados.get(it.sku) : null;
        let desabasto = false;
        if (it.tipo === 'sku') {
            if (ng) {
                const a = ng.a || { veces: 0 }, b = ng.b || { veces: 0 };
                const sub = b.veces > 0 ? (a.veces / b.veces - 1) * 100 : (a.veces > 0 ? Infinity : 0);
                if (a.veces >= cfg.desabasto.minVeces && sub >= cfg.desabasto.subeMin) {
                    desabasto = true; senales.push(`Se registraron ${a.veces} negados del producto (contra ${b.veces} en la base): hubo demanda que no se pudo surtir.`);
                    hipotesis.push('Una parte de la caída puede deberse a falta de existencia, no a menor demanda.'); validar.push('Confirmar existencia del producto antes de promocionarlo.'); if (cae) causa = 'posible_desabasto';
                } else hechos.push(`Negados del producto: ${a.veces} (base ${b.veces}); sin alza que sugiera desabasto.`);
            } else faltantes.push('No hay negados del producto en el periodo: no se afirma nada sobre su disponibilidad.');
            const em = ctx.embudo && ctx.embudo.get ? ctx.embudo.get(it.sku) : null;
            if (em && em.a && em.b && em.a.vistas >= 30 && em.b.vistas >= 30) {
                const gv = pct(em.a.vistas, em.b.vistas), crA = em.a.compras / em.a.vistas, crB = em.b.compras / em.b.vistas, gc = crB > 0 ? (crA / crB - 1) * 100 : null;
                hechos.push(`En Web: visitas a la ficha ${signo(gv)}, conversión ficha → compra ${signo(gc)}.`);
                if (cae && gv !== null && gv <= -10 && gc !== null && gc > -10) { causa = 'menos_visibilidad'; confianza = 'media'; senales.push('Bajan las visitas a la ficha y la conversión se mantiene: señal de pérdida de exposición.'); hipotesis.push('Menos exposición del producto en el sitio (posicionamiento, banners o buscador).'); }
                else if (cae && gc !== null && gc <= -10 && (gv === null || gv > -10)) { causa = 'baja_conversion'; confianza = 'media'; senales.push('Las visitas se sostienen pero convierten menos: señal de fricción comercial.'); hipotesis.push('Precio, ficha, existencia o experiencia de compra del producto.'); }
            } else faltantes.push('No hay visitas por producto en ambos periodos: no se atribuye la variación a tráfico ni a conversión.');
        }
        faltantes.push('No hay inventario, margen, precio de competencia ni campañas por producto: las causas siguen siendo hipótesis.');
        if (cae) { validar.push('Revisar el canal y el periodo donde se concentra la caída.'); if (comp) validar.push('Comparar el precio publicado con el del periodo base.'); }
        if (it.cat && cfg.regulado.test(it.cat)) hechos.push('Categoría con regulación sanitaria: las acciones deben respetar sus restricciones.');
        if (sube && !hipotesis.length) {
            const H = { mas_pedidos: 'Más clientes compran el producto: puede ser mayor exposición, una promoción vigente o demanda estacional.', mas_profundidad: 'Se llevan más unidades por pedido: puede ser un paquete, una oferta por volumen o compra de abasto.', precio_mezcla_alta: 'El alza viene del precio por unidad: puede ser aumento de precio o cambio de presentación, no mayor demanda.' };
            hipotesis.push(H[causa] || 'El alza no tiene una señal dominante: puede ser demanda, exposición o una promoción.'); validar.push('Confirmar si hubo promoción, cambio de precio o de exposición en el periodo, para repetir lo que funcionó.');
        }
        if (!hipotesis.length && cae) hipotesis.push('Sin una señal dominante: puede ser demanda, competencia o ejecución; se necesita validar.');
        return { causa, confianza, hechos, senales, hipotesis, faltantes, validar, desabasto,
            lectura: 'Los hechos salen de las ventas; las señales son patrones observados; las hipótesis no están comprobadas.' };
    }

    // ───────── 5. DECIDIR: biblioteca de estrategias y selección de canal ─────────
    const ESTRATEGIAS = {
        visibilidad_web: { id: 'visibilidad_web', objetivo: 'Mejorar visibilidad', canales: ['Web'], n: 'Recuperar exposición en el sitio', cuando: 'Caen las visitas a la ficha y la conversión se sostiene, o cae el producto en el canal Web.', resuelve: 'Pérdida de exposición.', como: 'Revisar posición en listados y buscador, ubicarlo en espacios destacados o recomendaciones de la categoría, y corregir título y fotos de la ficha.', recursos: 'Contenido del sitio y merchandising.', kpi: ['Visitas a la ficha', 'Pedidos', 'Ventas'], riesgos: 'Si no hay existencia, la exposición genera ventas perdidas.', esfuerzo: 1 },
        ficha_conversion: { id: 'ficha_conversion', objetivo: 'Incrementar conversión', canales: ['Web'], n: 'Optimizar ficha y propuesta comercial', cuando: 'Las visitas se sostienen pero la conversión cae, o el precio por unidad subió y las unidades bajan.', resuelve: 'Fricción en la decisión de compra.', como: 'Revisar precio publicado frente al histórico y la competencia, ficha, presentación y experiencia de compra antes de invertir en tráfico.', recursos: 'Comercial y contenido.', kpi: ['Conversión ficha → compra', 'Pedidos', 'Ventas'], riesgos: 'Cambiar precio sin ver margen puede restar rentabilidad (no se cuenta con margen).', esfuerzo: 2 },
        paquete_upt: { id: 'paquete_upt', objetivo: 'Incrementar unidades por pedido', canales: ['Web', 'App'], n: 'Paquetes y venta complementaria', cuando: 'Se compra menos cantidad por pedido o el producto tiene pares frecuentes.', resuelve: 'Baja profundidad de compra.', como: 'Ofrecer paquetes de 2 o más piezas o complementarios en carrito y ficha, usando las parejas de Cross-selling.', recursos: 'Comercial y contenido.', kpi: ['Unidades por pedido', 'Ticket', 'Ventas'], riesgos: 'Promociones de paquete deben respetar la regulación del producto.', esfuerzo: 2 },
        notif_app: { id: 'notif_app', objetivo: 'Incrementar recurrencia', canales: ['App'], n: 'Notificación segmentada en la App', cuando: 'El producto se compra de forma recurrente o tiene fuerza en App.', resuelve: 'Recompra y reactivación.', como: 'Enviar aviso a clientes que ya compraron el producto o la categoría, con consentimiento, sin afirmaciones terapéuticas.', recursos: 'App y CRM.', kpi: ['Pedidos del producto en App', 'Ventas', 'Recompra'], riesgos: 'Exceso de notificaciones y regulación de comunicación.', esfuerzo: 2 },
        destacado_app: { id: 'destacado_app', objetivo: 'Incrementar ventas', canales: ['App'], n: 'Destacar el producto en la App', cuando: 'El producto crece o tiene potencial y su peso en App es menor al de su categoría.', resuelve: 'Poca exposición en App.', como: 'Ubicarlo en espacios destacados y recomendaciones de la App.', recursos: 'App.', kpi: ['Ventas en App', 'Pedidos en App'], riesgos: 'Requiere existencia.', esfuerzo: 1 },
        whatsapp_seguimiento: { id: 'whatsapp_seguimiento', objetivo: 'Recuperar demanda', canales: ['WhatsApp'], n: 'Seguimiento y recomendación por WhatsApp', cuando: 'WhatsApp pierde ventas del producto o tiene alto ticket y conversación consultiva.', resuelve: 'Oportunidades abiertas sin cierre.', como: 'Dar seguimiento a conversaciones abiertas y ofrecer complementarios, solo a clientes con consentimiento.', recursos: 'Equipo de atención.', kpi: ['Pedidos en WhatsApp', 'Ventas en WhatsApp'], riesgos: 'Difusión sin consentimiento o con afirmaciones médicas.', esfuerzo: 2 },
        llamada_consultiva: { id: 'llamada_consultiva', objetivo: 'Mejorar ticket promedio', canales: ['Llamadas'], n: 'Atención consultiva por llamada', cuando: 'El producto tiene ticket alto o compra compleja y el canal Llamadas está activo.', resuelve: 'Orientación comercial y recuperación de pedidos.', como: 'Brindar orientación de producto y seguimiento a oportunidades, sin afirmaciones terapéuticas.', recursos: 'Call center.', kpi: ['Pedidos en Llamadas', 'Ticket'], riesgos: 'Capacidad del equipo.', esfuerzo: 2 },
        canal_ejecucion: { id: 'canal_ejecucion', objetivo: 'Recuperar productos en caída', canales: [], n: 'Corregir la ejecución del canal que cae', cuando: 'Un solo canal explica la caída y los demás se sostienen.', resuelve: 'Problema específico de un canal.', como: 'Revisar exposición, disponibilidad y atención del producto en ese canal contra los canales sanos.', recursos: 'Responsable del canal.', kpi: ['Ventas en el canal', 'Pedidos en el canal'], riesgos: 'Diagnóstico por confirmar en el canal.', esfuerzo: 1 },
        recuperar_demanda: { id: 'recuperar_demanda', objetivo: 'Recuperar demanda', canales: ['Web', 'App'], n: 'Revisar posicionamiento y competitividad', cuando: 'La caída es generalizada en todos los canales.', resuelve: 'Pérdida de demanda o posicionamiento.', como: 'Comparar precio publicado, presentación y sustitutos de la categoría; definir una acción en el canal más fuerte.', recursos: 'Comercial.', kpi: ['Ventas', 'Participación en categoría'], riesgos: 'La causa aún es hipótesis.', esfuerzo: 3 },
        resolver_abasto: { id: 'resolver_abasto', objetivo: 'Recuperar productos en caída', canales: [], n: 'Resolver el abasto antes de promocionar', cuando: 'Hay negados del producto en alza.', resuelve: 'Demanda que no se surte.', como: 'Confirmar existencia y reposición con abasto; reactivar la comunicación solo cuando haya inventario.', recursos: 'Abasto.', kpi: ['Negados', 'Ventas'], riesgos: 'Promocionar sin existencia genera frustración.', esfuerzo: 2, operativa: true },
        aprovechar_ganador: { id: 'aprovechar_ganador', objetivo: 'Aumentar participación de productos', canales: ['Web', 'App'], n: 'Aprovechar el producto ganador', cuando: 'El producto crece con respaldo de unidades y pedidos.', resuelve: 'Capturar el alza antes de que se enfríe.', como: 'Asegurar existencia, darle exposición en el canal que lo impulsa y vincularlo a sus complementarios.', recursos: 'Comercial.', kpi: ['Ventas', 'Participación en categoría'], riesgos: 'Requiere existencia suficiente.', esfuerzo: 1 },
        validar_potencial: { id: 'validar_potencial', objetivo: 'Impulsar categorías', canales: ['Web'], n: 'Validar y escalar el producto con potencial', cuando: 'Crece con base pequeña y sostenida.', resuelve: 'No saber si el alza es real.', como: 'Darle exposición moderada en el canal donde crece y medir antes de ampliar.', recursos: 'Comercial.', kpi: ['Ventas', 'Pedidos'], riesgos: 'Alza puntual.', esfuerzo: 1 },
        monitorear: { id: 'monitorear', objetivo: 'Incrementar ventas', canales: [], n: 'Monitorear sin intervenir', cuando: 'Poco dinamismo o sin evidencia suficiente.', resuelve: 'Evitar acciones sin sustento.', como: 'Mantener la vigilancia semanal; actuar solo si cambia la tendencia.', recursos: 'Ninguno.', kpi: ['Ventas'], riesgos: 'Ninguno.', esfuerzo: 0 },
        informativa_regulada: { id: 'informativa_regulada', objetivo: 'Mejorar visibilidad', canales: ['Web'], n: 'Visibilidad informativa sin promoción', cuando: 'Producto de categoría regulada que requiere visibilidad.', resuelve: 'Exposición sin comunicación promocional.', como: 'Mejorar la ficha informativa y el orden en el listado, sin descuentos, segmentación por salud ni afirmaciones terapéuticas.', recursos: 'Contenido y cumplimiento sanitario.', kpi: ['Visitas a la ficha', 'Ventas'], riesgos: 'Cumplimiento de la regulación aplicable.', esfuerzo: 1 }
    };
    const CAT_CANAL = { Web: 'Ecommerce', App: 'App', WhatsApp: 'WhatsApp', Llamadas: 'Llamadas' };
    const etiquetaCanal = c => CAT_CANAL[c] || c;

    function puntuarCanales(it, cfg) {   // qué canal tiene mejores condiciones para este producto, con datos de ventas por canal
        const total = it.canales.reduce((s, c) => s + c.v, 0) || 0, totalB = it.canales.reduce((s, c) => s + c.vb, 0) || 0;
        return it.canales.filter(c => c.v > 0 || c.vb > 0).map(c => {
            const peso = total > 0 ? c.v / total : 0, g = c.g === null ? 0 : c.g;
            const mov = totalB > 0 ? (c.d / Math.max(Math.abs(it.d), 1)) : 0;
            const s = { peso, g, mov, aur: c.aur };
            return { ...c, puntaje: 0, s };
        });
    }
    function elegirCanal(it, diag, estrategia, cfg) {
        const cs = puntuarCanales(it, cfg), cae = it.g !== null && it.g < 0, total = cs.reduce((s, c) => s + c.v, 0);
        if (!cs.length) return { principal: null, apoyo: null, justificacion: 'No hay ventas por canal del producto: recomendación provisional sin canal.', provisional: true };
        const aurMed = cs.filter(c => c.aur).reduce((s, c) => s + c.aur, 0) / (cs.filter(c => c.aur).length || 1);
        let pool = estrategia.canales && estrategia.canales.length ? cs.filter(c => estrategia.canales.includes(c.c)) : cs;
        if (!pool.length) pool = cs;
        let sel;
        if (diag.causa === 'un_canal') sel = [...cs].sort((a, b) => a.d - b.d)[0];
        else if (cae) sel = [...pool].sort((a, b) => (b.v + Math.abs(Math.min(0, b.d))) - (a.v + Math.abs(Math.min(0, a.d))))[0];
        else sel = [...pool].sort((a, b) => (b.d > 0 ? b.d : 0) + b.v * 0.25 - ((a.d > 0 ? a.d : 0) + a.v * 0.25))[0];
        const otros = pool.filter(c => c.c !== sel.c).sort((a, b) => b.v - a.v), apoyo = otros[0] && otros[0].v / Math.max(sel.v, 1) >= 0.25 ? otros[0] : null;
        const peso = total > 0 ? Math.round(sel.v / total * 100) : 0;
        const motivos = [`${etiquetaCanal(sel.c)} concentra ${peso}% de la venta ${it.tipo === 'cat' ? 'de la categoría' : 'del producto'}`];
        if (sel.g !== null) motivos.push(`su venta ahí ${signo(sel.g)}`);
        if (diag.causa === 'un_canal') motivos.push('es el canal donde se concentra la caída');
        if (sel.aur && aurMed && sel.aur > aurMed * 1.15) motivos.push('con precio por unidad por encima del promedio de sus canales');
        const prov = it.canales.some(c => c.v === 0 && c.vb === 0);
        return { principal: sel.c, apoyo: apoyo ? apoyo.c : null, justificacion: motivos.join('; ') + (apoyo ? `. ${etiquetaCanal(apoyo.c)} como apoyo (${Math.round(apoyo.v / Math.max(total, 1) * 100)}% de la venta).` : '.'), provisional: false, sin: prov };
    }
    // Impulsor de ticket (segmento que se cruza con las clases A–E): productos o categorías que, cuando están en el pedido, valen más que el ticket promedio.
    // Estimación con ventas y pedidos ya cargados; no mide si el cliente agregó el producto de más. Sin ticket de referencia (ctx.aov) no se calcula.
    function ticketDe(it, cl, diag, regulado, ctx, cfg) {
        const aov = ctx && ctx.aov; if (!aov || !(aov.Total > 0)) return null;
        const T = cfg.ticket, vpp = it.p > 0 ? it.v / it.p : null, razon = vpp !== null ? vpp / aov.Total : null;
        const sano = T.clasesOk.includes(cl.clase) && !diag.desabasto;
        const eleva = vpp !== null && it.p >= T.minPedidos && razon >= T.ratio && sano;
        let canal = null;
        it.canales.filter(c => c.p >= T.minPedidosCanal && aov[c.c] > 0).forEach(c => { const r = (c.v / c.p) / aov[c.c]; if (r >= 1 && (!canal || r > canal.razon)) canal = { c: c.c, vpp: c.v / c.p, aov: aov[c.c], razon: r, pedidos: c.p }; });
        let motivo;
        if (vpp === null || it.p < T.minPedidos) motivo = `Solo ${Math.round(it.p)} pedidos en la ventana: no alcanza el mínimo (${T.minPedidos}) para estimar su aporte al ticket.`;
        else if (razon < T.ratio) motivo = `Vale ${dinero(vpp)} por pedido, ${razon.toFixed(2)} veces el ticket promedio (${dinero(aov.Total)}): no lo eleva de forma relevante.`;
        else if (!sano) motivo = `Vale ${razon.toFixed(2)} veces el ticket promedio, pero su clase (${cl.n})${diag.desabasto ? ' y la señal de posible desabasto' : ''} piden resolver eso antes de impulsarlo.`;
        else motivo = `Vale ${dinero(vpp)} por pedido en que aparece, ${razon.toFixed(2)} veces el ticket promedio (${dinero(aov.Total)}).` + (canal ? ` Mejor canal: ${etiquetaCanal(canal.c)} (${dinero(canal.vpp)} por pedido contra un ticket de ${dinero(canal.aov)}).` : ' Sin canal con pedidos suficientes para recomendar uno.');
        return { eleva, vpp, aov: aov.Total, razon, canal, motivo, restringido: !!regulado, puntaje: eleva ? (razon - 1) * Math.sqrt(it.p) : 0 };
    }
    function elegirEstrategia(it, cl, diag, cfg) {
        const regulado = cfg.regulado.test(it.cat || '');
        if (diag.desabasto) return ESTRATEGIAS.resolver_abasto;
        let e;
        if (cl.clase === 'S') e = ESTRATEGIAS.monitorear;
        else if (cl.clase === 'A') e = ESTRATEGIAS.aprovechar_ganador;
        else if (cl.clase === 'B') e = ESTRATEGIAS.validar_potencial;
        else if (cl.clase === 'D') e = ESTRATEGIAS.monitorear;
        else {   // C o E
            const m = { menos_visibilidad: 'visibilidad_web', baja_conversion: 'ficha_conversion', un_canal: 'canal_ejecucion', generalizada: 'recuperar_demanda', menos_profundidad: 'paquete_upt', precio_mezcla_baja: 'ficha_conversion', menos_pedidos: 'recuperar_demanda', posible_desabasto: 'resolver_abasto' };
            e = ESTRATEGIAS[m[diag.causa] || 'recuperar_demanda'];
        }
        if (regulado && !e.operativa && e.id !== 'monitorear') e = ESTRATEGIAS.informativa_regulada;
        return e;
    }

    // ───────── 4. PRIORIZAR ─────────
    function priorizar(items, cfg) {
        cfg = { ...CFG, ...(cfg || {}) }; const w = cfg.pesos;
        const maxD = Math.max(1, ...items.map(x => Math.abs(x.it.d))), maxSh = Math.max(0.0001, ...items.map(x => x.it.sh));
        items.forEach(x => {
            const it = x.it, esf = (x.estrategia.esfuerzo || 0) / 3;
            const tam = Math.abs(it.d) / maxD, contrib = it.sh / maxSh;
            const urg = x.cl.clase === 'C' || x.cl.clase === 'E' ? Math.min(1, Math.max(0, -(it.tend4 === null ? 0 : it.tend4)) / 30 + (x.cl.clase === 'E' ? 0.5 : 0.2)) : Math.min(1, Math.max(0, (it.tend4 || 0)) / 30);
            const pot = x.cl.clase === 'C' || x.cl.clase === 'E' ? Math.min(1, it.vb > 0 ? Math.max(0, it.vb - it.v) / it.vb : 0) : Math.min(1, Math.max(0, (it.g || 0)) / 50);
            const puntaje = 100 * (w.tam * tam + w.contrib * contrib + w.urg * urg + w.pot * pot - w.esf * esf);
            x.prioridad = { puntaje: Math.max(0, Math.round(puntaje * 10) / 10), componentes: { tam, contrib, urg, pot, esf }, porque: [
                `Pesos en juego: ${dinero(it.d)} (${Math.round(tam * 100)}% del mayor).`, `Peso en la venta: ${it.sh.toFixed(2)}%.`, `Urgencia por tendencia de 4 semanas: ${it.tend4 === null ? 'sin dato' : signo(it.tend4)}.`,
                `Potencial: ${Math.round(pot * 100)}% de lo perdido o del alza observada.`, `Esfuerzo de la estrategia: ${['ninguno', 'bajo', 'medio', 'alto'][x.estrategia.esfuerzo || 0]}.`] };
            x.grupo = x.diag.desabasto || x.estrategia.operativa ? 'operativo' : x.regulado && (x.cl.clase === 'B' || x.cl.clase === 'A') ? 'crecimiento' : x.cl.clase === 'C' || x.cl.clase === 'E' ? 'recuperacion' : x.cl.clase === 'A' || x.cl.clase === 'B' ? 'crecimiento' : 'seguimiento';
            x.noPromocionar = !!x.diag.desabasto || x.cl.clase === 'S';
        });
        return items.sort((a, b) => b.prioridad.puntaje - a.prioridad.puntaje);
    }

    // ───────── Todo junto ─────────
    function analizar(regs, V, ctx, cfg) {
        cfg = { ...CFG, ...(cfg || {}) }; ctx = ctx || {};
        const P = perfil(regs, V, cfg), faltantes = [];
        const armar = it => {
            const cl = clasificar(it, cfg), diag = diagnosticar(it, P, ctx, cfg), estrategia = elegirEstrategia(it, cl, diag, cfg), canal = elegirCanal(it, diag, estrategia, cfg);
            const regulado = cfg.regulado.test(it.cat || '');
            return { it, cl, diag, estrategia, canal, regulado, ticket: ticketDe(it, cl, diag, regulado, ctx, cfg), clave: (it.tipo === 'sku' ? 'sku:' : 'cat:') + it.clave };
        };
        const productos = priorizar(P.skus.map(armar), cfg), categorias = priorizar(P.cats.map(armar), cfg);
        const resumen = { A: 0, B: 0, C: 0, D: 0, E: 0, S: 0, T: 0 }; productos.forEach(x => { resumen[x.cl.clase]++; if (x.ticket && x.ticket.eleva) resumen.T++; });
        return { P, productos, categorias, resumen, cfg, ctx: { negados: !!ctx.negados, embudo: !!ctx.embudo, aov: !!ctx.aov } };
    }

    // ───────── 7. EVALUAR una acción contra su línea base ─────────
    function evaluarAccion(accion, regs, corte, cfg) {
        cfg = { minDiasDespues: 7, ...(cfg || {}) };
        const a = accion, al = a.alcance || {};
        if (!a.fechaInicio || !al.tipo) return { veredicto: 'no_evaluable', motivo: 'La acción no tiene fecha de inicio o alcance.' };
        const fin = a.fechaTermino && a.fechaTermino < corte ? a.fechaTermino : corte, n = dias(a.fechaInicio, fin);
        if (n < cfg.minDiasDespues) return { veredicto: 'no_evaluable', motivo: `Han pasado ${Math.max(0, n)} días desde el inicio; se necesitan al menos ${cfg.minDiasDespues}.` };
        const antes = { ini: mas(a.fechaInicio, -n), fin: mas(a.fechaInicio, -1) }, desp = { ini: a.fechaInicio, fin };
        const dentro = r => al.tipo === 'sku' ? r.sku === al.clave : al.tipo === 'cat' ? r.cat === al.clave : al.tipo === 'canal' ? r.c === al.clave : true;
        const canalOk = r => !al.canal || r.c === al.canal;
        const sel = regs.filter(r => dentro(r) && canalOk(r)), resto = regs.filter(r => !(dentro(r) && canalOk(r)));
        const ev = rows => ({ v: suma(rows, 'v'), u: suma(rows, 'u'), p: suma(rows, 'p') });
        const q = (rows, r) => ev(rows.filter(x => x.f >= r.ini && x.f <= r.fin));
        const A0 = q(sel, antes), A1 = q(sel, desp), R0 = q(resto, antes), R1 = q(resto, desp);
        if (A0.v <= 0) return { veredicto: 'no_evaluable', motivo: 'No hay venta en el periodo anterior a la acción: sin línea base.', antes, despues: desp };
        const g = pct(A1.v, A0.v), gr = R0.v > 0 ? pct(R1.v, R0.v) : null, neto = g !== null && gr !== null ? g - gr : g;
        const esp = a.esperadoPct;
        let veredicto, motivo;
        if (esp === undefined || esp === null || esp === '') { veredicto = neto >= 0 ? 'funciono' : 'no_funciono'; motivo = 'Sin resultado esperado definido: se evalúa solo si mejoró contra el resto del negocio.'; }
        else if (neto >= esp) { veredicto = 'funciono'; motivo = `Superó lo esperado (${esp}%).`; }
        else if (neto >= esp / 2 && neto > 0) { veredicto = 'parcial'; motivo = `Llegó a más de la mitad de lo esperado (${esp}%).`; }
        else { veredicto = 'no_funciono'; motivo = `No alcanzó la mitad de lo esperado (${esp}%).`; }
        return { veredicto, motivo, antes, despues: desp, dias: n,
            ventas: { antes: A0.v, despues: A1.v, g }, unidades: { antes: A0.u, despues: A1.u, g: pct(A1.u, A0.u) }, pedidos: { antes: A0.p, despues: A1.p, g: pct(A1.p, A0.p) },
            ticket: { antes: A0.p > 0 ? A0.v / A0.p : null, despues: A1.p > 0 ? A1.v / A1.p : null }, resto: gr, efectoNeto: neto,
            nota: 'La comparación es antes y después contra el resto del negocio; no prueba causalidad.' };
    }
    function historial(acciones) {   // conteo real de resultados por estrategia, categoría y canal (sin modelos estadísticos)
        const m = new Map();
        (acciones || []).filter(a => a.evaluacion && a.evaluacion.veredicto && a.evaluacion.veredicto !== 'no_evaluable').forEach(a => {
            const k = [a.estrategia || '—', a.categoria || '—', a.canal || '—'].join('|'); const x = m.get(k) || { estrategia: a.estrategia || '—', categoria: a.categoria || '—', canal: a.canal || '—', funciono: 0, parcial: 0, no_funciono: 0, total: 0 };
            x[a.evaluacion.veredicto]++; x.total++; m.set(k, x);
        });
        return [...m.values()].sort((a, b) => b.total - a.total);
    }

    const CLASE_TICKET = { id: 'T', n: 'Impulsor de ticket', color: 'violet', desc: 'Producto sano cuyo valor por pedido supera el ticket promedio: impulsarlo en el canal indicado ayuda a subir el ticket.' };
    return { CFG, CLASES, CLASE_TICKET, ESTRATEGIAS, etiquetaCanal, perfil, clasificar, diagnosticar, priorizar, analizar, evaluarAccion, historial, descomponer, _util: { dias, mas, pct, signo, dinero } };
});
