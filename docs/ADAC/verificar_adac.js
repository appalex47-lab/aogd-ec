// Pruebas del motor ADAC con escenarios de datos controlados (A–H) y casos de borde.
// Uso: node docs/ADAC/verificar_adac.js
const ADAC = require('../../herramientas/adac.js');
const res = []; const check = (id, desc, ok, ev) => res.push({ id, desc, ok: !!ok, evidencia: ev === undefined ? '' : (typeof ev === 'string' ? ev : JSON.stringify(ev)) });
const mas = (f, n) => new Date(Date.parse(f + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const INI_H = '2026-10-12', V = { ini: '2026-11-24', fin: '2026-12-07', bIni: '2026-11-10', bFin: '2026-11-23' };
const dias = []; for (let d = INI_H; d <= V.fin; d = mas(d, 1)) dias.push(d);
// Genera filas diarias. spec: { sku, n, cat, canales: { Web: [vBase, g] ... }, ticket, upp } ; g = cambio relativo de la ventana vs base
function gen(spec) {
    const out = [];
    dias.forEach(f => Object.entries(spec.canales).forEach(([c, [v0, g, gp = g, aur = 1]]) => {
        const enV = f >= V.ini; if (spec.soloDias && !spec.soloDias(f)) return;
        const fac = enV ? 1 + g : 1, facP = enV ? 1 + gp : 1, a = enV ? aur : 1;
        const v = v0 * fac, p = (spec.p0 || v0 / 200) * facP, u = v / (spec.aur0 || 50) / a;
        out.push({ f, c, sku: spec.sku, n: spec.n || spec.sku, cat: spec.cat, v, u, p });
    }));
    return out;
}
const RELLENO = gen({ sku: 'REL', n: 'Relleno', cat: 'General', canales: { Web: [60000, 0], App: [30000, 0], WhatsApp: [8000, 0], Llamadas: [4000, 0] } });
const analizar = (regs, ctx) => ADAC.analizar(regs.concat(RELLENO), V, ctx, {});
const hallar = (A, sku) => A.productos.find(x => x.it.sku === sku);

// A. Ganador
{ const A = analizar(gen({ sku: 'GAN', cat: 'Cuidado', canales: { Web: [4000, 0.30], App: [2000, 0.30] } })), x = hallar(A, 'GAN');
  check('ADAC-A', 'Escenario A: producto ganador → clase A, estrategia para aprovecharlo y canal justificado', x.cl.clase === 'A' && x.estrategia.id === 'aprovechar_ganador' && !!x.canal.principal && /concentra/.test(x.canal.justificacion) && x.cl.evidencia.length > 0 && x.grupo === 'crecimiento', { clase: x.cl.clase, estr: x.estrategia.id, canal: x.canal.principal, just: x.canal.justificacion }); }
// B. Caída por tráfico (con embudo de Web)
{ const ctx = { embudo: new Map([['TRAF', { a: { vistas: 8200, carritos: 900, compras: 410 }, b: { vistas: 10000, carritos: 1100, compras: 500 } }]]) };
  const A = analizar(gen({ sku: 'TRAF', cat: 'Cuidado', canales: { Web: [5000, -0.18], App: [1000, -0.18] } }), ctx), x = hallar(A, 'TRAF');
  check('ADAC-B', 'Escenario B: caída por tráfico → causa «menos visibilidad», estrategia de visibilidad en Ecommerce y KPI de visitas', ['C', 'E'].includes(x.cl.clase) && x.diag.causa === 'menos_visibilidad' && x.estrategia.id === 'visibilidad_web' && x.canal.principal === 'Web' && x.estrategia.kpi.includes('Visitas a la ficha') && x.diag.hipotesis.some(h => /exposición/.test(h)), { clase: x.cl.clase, causa: x.diag.causa, estr: x.estrategia.id, canal: x.canal.principal }); }
// C. Caída por conversión
{ const ctx = { embudo: new Map([['CONV', { a: { vistas: 10000, carritos: 700, compras: 330 }, b: { vistas: 10000, carritos: 1100, compras: 500 } }]]) };
  const A = analizar(gen({ sku: 'CONV', cat: 'Cuidado', canales: { Web: [5000, -0.34], App: [800, -0.1] } }), ctx), x = hallar(A, 'CONV');
  check('ADAC-C', 'Escenario C: caída por conversión → investiga precio, ficha y experiencia (no más publicidad)', x.diag.causa === 'baja_conversion' && x.estrategia.id === 'ficha_conversion' && /precio/i.test(x.estrategia.como) && !/tráfico/i.test(x.estrategia.n), { causa: x.diag.causa, estr: x.estrategia.id }); }
// D. Sin inventario (negados en alza)
{ const ctx = { negados: new Map([['SINEX', { a: { veces: 40, piezas: 80 }, b: { veces: 6, piezas: 10 } }]]) };
  const A = analizar(gen({ sku: 'SINEX', cat: 'Cuidado', canales: { Web: [4000, -0.30], App: [1500, -0.30] } }), ctx), x = hallar(A, 'SINEX');
  check('ADAC-D', 'Escenario D: negados en alza → posible desabasto, no se recomienda promoción y se marca «no promocionar»', x.diag.desabasto && x.estrategia.id === 'resolver_abasto' && x.noPromocionar === true && x.grupo === 'operativo' && x.diag.validar.some(v => /existencia/.test(v)), { causa: x.diag.causa, estr: x.estrategia.id, grupo: x.grupo, noPromocionar: x.noPromocionar }); }
// E. Categoría que crece con productos rezagados
{ const regs = gen({ sku: 'E1', cat: 'CAT-E', canales: { Web: [6000, 0.45] } }).concat(gen({ sku: 'E2', cat: 'CAT-E', canales: { Web: [3000, -0.40] } })).concat(gen({ sku: 'E3', cat: 'CAT-E', canales: { Web: [3000, 0.05] } }));
  const A = analizar(regs), cat = A.categorias.find(x => x.it.clave === 'CAT-E'), e2 = hallar(A, 'E2'), e1 = hallar(A, 'E1');
  check('ADAC-E', 'Escenario E: categoría en crecimiento con producto rezagado → distingue el producto de su categoría', cat.it.g > 0 && ['C', 'E'].includes(e2.cl.clase) && ['A', 'B'].includes(e1.cl.clase) && e2.diag.senales.some(s => /rezaga frente a su categoría/.test(s)), { catG: Math.round(cat.it.g), e1: e1.cl.clase, e2: e2.cl.clase }); }
// F. Un canal pierde mientras los demás crecen
{ const A = analizar(gen({ sku: 'CAN', cat: 'Cuidado', canales: { Web: [3000, 0.12], App: [3000, -0.50], WhatsApp: [1500, 0.10], Llamadas: [800, 0.08] } })), x = hallar(A, 'CAN');
  check('ADAC-F', 'Escenario F: un canal pierde y los demás crecen → causa «un canal», intervención específica en ese canal', x.diag.causa === 'un_canal' && x.canal.principal === 'App' && x.estrategia.id === 'canal_ejecucion' && x.diag.senales.some(s => /App explica/.test(s)), { causa: x.diag.causa, canal: x.canal.principal, estr: x.estrategia.id }); }
// G. Información incompleta
{ const A = analizar(gen({ sku: 'POCO', cat: 'Cuidado', canales: { Web: [900, 0.80] }, soloDias: f => f >= '2026-12-05' && f <= '2026-12-06' })), x = hallar(A, 'POCO'),
        A2 = analizar(gen({ sku: 'SOLO', cat: 'Cuidado', canales: { Web: [4000, -0.30] } })), y = hallar(A2, 'SOLO');
  check('ADAC-G', 'Escenario G: información incompleta → «sin evidencia suficiente» y sin diagnóstico concluyente; lo que falta se declara', x.cl.clase === 'S' && x.noPromocionar && x.estrategia.id === 'monitorear' && y.diag.faltantes.some(f => /negados/.test(f)) && y.diag.faltantes.some(f => /visitas por producto/.test(f)) && y.diag.confianza !== 'alta' && y.diag.hipotesis.length > 0, { clase: x.cl.clase, faltantesY: y.diag.faltantes.length, conf: y.diag.confianza }); }
// H. Acción implementada
{ const inicio = '2026-11-24', regs = gen({ sku: 'ACC', cat: 'Cuidado', canales: { Web: [4000, 0.20], App: [1000, 0.20] } }).concat(RELLENO);
  const ok = ADAC.evaluarAccion({ fechaInicio: inicio, alcance: { tipo: 'sku', clave: 'ACC' }, esperadoPct: 10 }, regs, V.fin), parcial = ADAC.evaluarAccion({ fechaInicio: inicio, alcance: { tipo: 'sku', clave: 'ACC' }, esperadoPct: 30 }, regs, V.fin),
        no = ADAC.evaluarAccion({ fechaInicio: inicio, alcance: { tipo: 'sku', clave: 'ACC' }, esperadoPct: 80 }, regs, V.fin), nev = ADAC.evaluarAccion({ fechaInicio: '2026-12-05', alcance: { tipo: 'sku', clave: 'ACC' }, esperadoPct: 10 }, regs, V.fin),
        sinBase = ADAC.evaluarAccion({ fechaInicio: inicio, alcance: { tipo: 'sku', clave: 'NO-EXISTE' }, esperadoPct: 10 }, regs, V.fin);
  check('ADAC-H', 'Escenario H: acción implementada → compara antes y después contra el resto del negocio y dice si funcionó, funcionó parcialmente, no funcionó o no se puede evaluar', ok.veredicto === 'funciono' && parcial.veredicto === 'parcial' && no.veredicto === 'no_funciono' && nev.veredicto === 'no_evaluable' && sinBase.veredicto === 'no_evaluable' && Math.abs(ok.ventas.g - 20) < 0.5 && ok.ventas.despues > ok.ventas.antes && !!ok.nota, { ok: ok.veredicto, parcial: parcial.veredicto, no: no.veredicto, nev: nev.veredicto, sinBase: sinBase.veredicto, g: ok.ventas.g }); }
// Base pequeña no aparece como gran oportunidad
{ const A = analizar(gen({ sku: 'MINI', cat: 'Cuidado', canales: { Web: [8, 3.0] } })), x = hallar(A, 'MINI');
  check('ADAC-9', 'Un producto con base muy pequeña y crecimiento de +300% no aparece como ganador ni como oportunidad', x.cl.clase === 'S' && x.estrategia.id === 'monitorear', { clase: x.cl.clase, g: Math.round(x.it.g) }); }
// Regulados
{ const A = analizar(gen({ sku: 'MED', cat: 'Medicamentos', canales: { Web: [4000, -0.30], App: [2000, -0.30] } })), x = hallar(A, 'MED');
  check('ADAC-10', 'Categoría regulada: no se recomienda promoción ni segmentación; solo visibilidad informativa', x.regulado && x.estrategia.id === 'informativa_regulada' && /sin descuentos/.test(x.estrategia.como) && !/segmentad/i.test(x.estrategia.n), { estr: x.estrategia.id }); }
// Descomposición cuadra
{ const m = { v: 120, vb: 100, p: 50, pb: 40, u: 100, ub: 90 }, d = ADAC.descomponer({ ...m, upt: m.u / m.p, uptb: m.ub / m.pb, aur: m.v / m.u, aurb: m.vb / m.ub });
  check('ADAC-11', 'La descomposición en pedidos, unidades por pedido y precio por unidad suma exactamente el cambio de ventas', Math.abs(d.reduce((s, x) => s + x.v, 0) - 20) < 1e-9, d.map(x => x.v)); }
// Priorización explicable y ordenada
{ const A = analizar(gen({ sku: 'P1', cat: 'Cuidado', canales: { Web: [9000, -0.30] } }).concat(gen({ sku: 'P2', cat: 'Cuidado', canales: { Web: [1500, -0.30] } })).concat(gen({ sku: 'P3', cat: 'Cuidado', canales: { Web: [4000, 0.35] } })));
  const ps = A.productos.map(x => x.prioridad.puntaje), orden = ps.every((v, i) => i === 0 || ps[i - 1] >= v), p1 = hallar(A, 'P1'), p2 = hallar(A, 'P2');
  check('ADAC-12', 'La prioridad es un puntaje ordenado y explicable: el problema grande queda por encima del chico y cada puntaje trae sus razones', orden && p1.prioridad.puntaje > p2.prioridad.puntaje && p1.prioridad.porque.length >= 5, { p1: p1.prioridad.puntaje, p2: p2.prioridad.puntaje }); }
// Datos faltantes: nunca NaN
{ const A = ADAC.analizar([], V, {}, {}), B = analizar(gen({ sku: 'X', cat: 'Z', canales: { Web: [0, 0] } }));
  check('ADAC-13', 'Sin datos o con ventas en cero el motor no falla ni produce NaN', A.productos.length === 0 && !/NaN|Infinity/.test(JSON.stringify(B.productos.map(x => x.cl))), { n: A.productos.length }); }
// Historial de estrategias
{ const h = ADAC.historial([{ estrategia: 'visibilidad_web', categoria: 'Cuidado', canal: 'Web', evaluacion: { veredicto: 'funciono' } }, { estrategia: 'visibilidad_web', categoria: 'Cuidado', canal: 'Web', evaluacion: { veredicto: 'no_funciono' } }, { estrategia: 'x', evaluacion: { veredicto: 'no_evaluable' } }]);
  check('ADAC-14', 'El historial cuenta resultados reales por estrategia, categoría y canal y no cuenta las no evaluables', h.length === 1 && h[0].total === 2 && h[0].funciono === 1 && h[0].no_funciono === 1, h); }
// Impulsor de ticket (segmento que se cruza con las clases A–E)
const AOV = { Total: 400, Web: 400, App: 300 };
{ const A = analizar(gen({ sku: 'TKT', cat: 'Cuidado', p0: 5, canales: { Web: [4000, 0], App: [2000, 0] } }), { aov: AOV }), x = hallar(A, 'TKT');
  check('ADAC-15', 'Impulsor de ticket: un producto sano que vale 2 veces el ticket promedio se marca, indica el canal donde más lo supera y explica por qué', x.ticket.eleva && Math.abs(x.ticket.razon - 1.6) < 0.5 && x.ticket.canal.c === 'Web' && /veces el ticket promedio/.test(x.ticket.motivo) && A.resumen.T >= 1, { t: x.ticket }); }
{ const caida = hallar(analizar(gen({ sku: 'TC', cat: 'Cuidado', p0: 5, canales: { Web: [4000, -0.3] } }), { aov: AOV }), 'TC'),
      pocos = hallar(analizar(gen({ sku: 'TP', cat: 'Cuidado', p0: 0.3, canales: { Web: [4000, 0] } }), { aov: AOV }), 'TP'),
      desab = hallar(analizar(gen({ sku: 'TD', cat: 'Cuidado', p0: 5, canales: { Web: [4000, -0.3] } }), { aov: AOV, negados: new Map([['TD', { a: { veces: 40, piezas: 80 }, b: { veces: 6, piezas: 10 } }]]) }), 'TD'),
      sinAov = analizar(gen({ sku: 'TN', cat: 'Cuidado', p0: 5, canales: { Web: [4000, 0] } }), {}), bajo = hallar(analizar(gen({ sku: 'TB', cat: 'Cuidado', p0: 20, canales: { Web: [4000, 0] } }), { aov: AOV }), 'TB');
  check('ADAC-16', 'Impulsor de ticket: no se marca si el producto cae, tiene pocos pedidos, tiene posible desabasto o vale menos que el ticket; y sin ticket de referencia no se calcula (no es cero)', !caida.ticket.eleva && !pocos.ticket.eleva && /no alcanza el mínimo/.test(pocos.ticket.motivo) && !desab.ticket.eleva && !bajo.ticket.eleva && sinAov.productos.every(x => x.ticket === null) && sinAov.resumen.T === 0, { caida: caida.ticket.motivo, pocos: pocos.ticket.motivo, bajo: bajo.ticket.motivo }); }
{ const x = hallar(analizar(gen({ sku: 'TR', cat: 'Medicamentos', p0: 5, canales: { Web: [4000, 0] } }), { aov: AOV }), 'TR');
  check('ADAC-17', 'Impulsor de ticket regulado: aparece marcado como restringido (solo visibilidad informativa)', x.regulado && x.ticket.restringido === true, { r: x.ticket.restringido }); }
const fall = res.filter(r => !r.ok);
console.log(JSON.stringify({ total: res.length, ok: res.length - fall.length, fallidas: fall.map(f => f.id), resultados: res }, null, 1));
process.exit(fall.length ? 1 : 0);
