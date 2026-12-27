// Cálculo de Demanda · SEO: pesos reales, curva de CTR propia, clics perdidos y prioridades.
const RAIZ = require('path').resolve(__dirname, '../../..'); const S = require(RAIZ + '/herramientas/demanda-seo.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x ?? '')); };
const V = { corte: '2026-12-13', ini: '2026-11-15', prev_ini: '2026-10-19', prev_fin: '2026-11-15' };   // 28 días = 4 semanas
const f = (consulta, ca, ia, pos, cp = 0, ip = 0, posP = pos, ya = 0, iy = 0) => ({ consulta, pagina: '/p', paginas: 1, clics_act: ca, impr_act: ia, posimp_act: pos * ia, clics_prev: cp, impr_prev: ip, posimp_prev: posP * ip, clics_ya: ya, impr_ya: iy });
// Curva: muchas consultas en posición 5 con CTR 4 % y en posición 1 con 30 %, así la posición 6 de «protector» (CTR 1 %) tiene mucho que recuperar.
const filas = [f('base1', 3000, 10000, 1), f('base5', 2000, 50000, 5), f('base6', 1500, 50000, 6),
  f('protector solar', 160, 16000, 6, 140, 12000, 6, 100, 9000),   // 1 % contra ~3 % esperado
  f('chico', 1, 120, 8, 1, 120), f('metformina 850', 4, 4000, 13, 4, 4000), f('rara', 0, 20, 9),
  f('crema bebé', 2, 3000, 27, 1, 1500, 27), f('nueva', 0, 900, 40, 0, 0), f('cae', 30, 6000, 9, 80, 6000, 5), f('hogar farmacia', 900, 2000, 1.2),
  f('top3', 500, 2000, 3)];
const D = { ventana: V, total: { clics_act: 8000, impr_act: 200000, posimp_act: 1.5e6, clics_prev: 7000, impr_prev: 190000, posimp_prev: 1.4e6, clics_ya: 5000, impr_ya: 150000, posimp_ya: 1e6, semanas_act: 4 }, filas, cobertura: { desde: '2025-08-04', hasta: '2026-12-07', filas: 100 } };
const A = S.analizar(D, { marca: ['Hogar Farmacia'] }), g = c => A.filas.find(x => x.consulta === c);
t('KPIs con pesos reales (Σ clics ÷ Σ impresiones)', Math.abs(A.kpi.act.ctr - 0.04) < 1e-9 && Math.abs(A.kpi.act.pos - 7.5) < 1e-9, A.kpi.act);
t('variación de impresiones y de CTR en puntos', Math.abs(A.kpi.var.impr - (200000 / 190000 - 1)) < 1e-9 && Math.abs(A.kpi.var.ctr - (0.04 - 7000 / 190000)) < 1e-9, A.kpi.var);
t('contra el año anterior', Math.abs(A.kpi.var.imprYa - (200000 / 150000 - 1)) < 1e-9, A.kpi.var);
t('por semana: la ventana de 28 días son 4 semanas', A.sem === 4 && g('protector solar').impr === 4000 && g('protector solar').clics === 40, g('protector solar'));
t('la curva no incluye marca y no sube al alejarse', A.curva.esp[1] !== null && A.curva.esp[5] >= A.curva.esp[6] && A.curva.esp.slice(1, 21).every((v, i, a) => i === 0 || v === null || a[i - 1] === null || v <= a[i - 1] + 1e-12), A.curva.esp);
t('cubeta con pocas impresiones hereda la anterior (posición 15)', A.curva.obs[15] === false && A.curva.esp[15] === A.curva.esp[14] && A.curva.obs[13] === true, [A.curva.obs[15], A.curva.esp[14], A.curva.esp[15]]);
t('clics perdidos = impresiones/sem × (CTR esperado − CTR real)', Math.abs(g('protector solar').perdidos - 4000 * (g('protector solar').ctrEsp - 0.01)) < 1e-6 && g('protector solar').perdidos > 5, g('protector solar'));
t('«Optimizar ya»: demanda, posición 4–20 y clics perdidos', g('protector solar').grupo === 'ya' && g('protector solar').razones.every(r => r[1]), g('protector solar'));
t('marca = «Defender» aunque pierda clics', g('hogar farmacia').grupo === 'defender' && /marca/i.test(g('hogar farmacia').por), g('hogar farmacia'));
t('posición 1–3 = «Defender»', g('top3').grupo === 'defender' && g('base1').grupo === 'defender', [g('top3').grupo, g('base1').grupo]);
t('demanda que sube y está lejos = «Emergente»', g('crema bebé').grupo === 'emergente' && g('nueva').grupo === 'emergente' && g('nueva').nueva === true, [g('crema bebé').grupo, g('nueva').grupo]);
t('poca demanda = «No optimizar»', g('chico').grupo === 'no' && g('rara').grupo === 'no' && /Poca demanda/.test(g('rara').por), [g('chico').grupo, g('rara').grupo]);
t('pierde clics y posición = «Vigilar»', g('cae').grupo === 'vigilar' && g('cae').dPos > 3, g('cae'));
t('lejos sin crecer = «No optimizar»', g('metformina 850').grupo !== 'ya', g('metformina 850'));
t('orden: ya, emergente, vigilar, después, defender, no', A.filas.map(x => S.ORDEN.indexOf(x.grupo)).every((v, i, a) => !i || a[i - 1] <= v), A.filas.map(x => x.grupo));
t('conteos suman las filas con impresiones', Object.values(A.cuenta).reduce((x, y) => x + y, 0) === A.filas.length && A.cuenta.ya >= 1, A.cuenta);
t('dentro de «ya», más clics perdidos primero', (() => { const l = A.filas.filter(x => x.grupo === 'ya'); return l.every((x, i) => !i || l[i - 1].perdidos >= x.perdidos); })(), 1);
t('la lectura habla de lo estimado y no inventa', /Google mostró tu sitio/.test(A.lectura) && /estimado/.test(A.lectura) && /para optimizar ya/.test(A.lectura), A.lectura);
const B = S.analizar(D, { marca: [], minImp: 5000 }); t('el mínimo de demanda se edita (con 5,000 impr/sem «protector solar» deja de ser «ya»)', B.filas.find(x => x.consulta === 'protector solar').grupo === 'no', B.filas.find(x => x.consulta === 'protector solar').grupo);
t('sin lista de marca nada es marca', B.filas.every(x => !x.marca), 1);
const C = S.analizar({ ventana: V, total: {}, filas: [], cobertura: { desde: null } }, {}); t('sin datos: ceros, sin división entre cero y sin lectura', C.hayDatos === false && C.kpi.act.ctr === null && C.kpi.var.impr === null && C.lectura === '' && C.filas.length === 0, C);
const E = S.analizar({ ventana: V, total: { clics_act: 5, impr_act: 100, posimp_act: 300, semanas_act: 1 }, filas: [f('solo una', 5, 100, 3)] }, {}); t('una sola consulta: no truena y no inventa tendencia', E.kpi.var.impr === null && E.filas[0].tImpr === null && E.filas[0].nueva === true, E.filas[0]);
const acento = S.analizar({ ventana: V, total: {}, filas: [f('Hogar Farmacia en línea', 10, 1000, 2)] }, { marca: ['  hogar  farmacia '] }); t('marca sin acentos ni mayúsculas', acento.filas[0].marca === true, acento.filas[0]);
// ---- Entrega 2: cruce con productos, candado de Abasto, búsquedas del sitio y alertas ----
const P = [{ sku: 'A1', n: 'Protector Solar SPF 50 120 ml', sus: 'Avobenzona', venta: 1000, pri: 'a', sem: 9, aCubrir: 3 }, { sku: 'B1', n: 'Metformina 850 mg 30 tab', sus: 'Metformina', venta: 500 }, { sku: 'C1', n: 'Paracetamol 500 mg 20 tab', sus: 'Paracetamol', venta: 300, pri: 'm', sem: 6 }];
const X = S.analizar(D, { marca: ['Hogar Farmacia'] }, { productos: P, busquedas: [{ fecha: '2026-12-01', termino: 'Metformina 850', veces: 40, sin_resultado: 2 }, { fecha: '2026-12-02', termino: 'vitamina c efervescente', veces: 30, sin_resultado: 30 }, { fecha: '2026-12-03', termino: 'ruido', veces: 2, sin_resultado: 0 }, { fecha: '2026-01-01', termino: 'viejo', veces: 99, sin_resultado: 0 }] });
const gx = c => X.filas.find(x => x.consulta === c);
t('tokens: sin acentos, plural ni palabras vacías', JSON.stringify(S.tokens('Pañales de Niños')) === JSON.stringify(['panale', 'nino']) || S.tokens('Pañales de Niños').length === 2, S.tokens('Pañales de Niños'));
t('cruce por nombre: todas las palabras de la consulta están en el producto', gx('protector solar').nProds === 1 && gx('protector solar').prods[0].sku === 'A1' && gx('protector solar').cruce === 'ok', gx('protector solar'));
t('consulta que no nombra producto = «sin producto identificado»', gx('crema bebé').cruce === 'sin' && gx('crema bebé').nProds === 0, gx('crema bebé'));
t('candado de Abasto: «Optimizar ya» con producto en prioridad alta pasa a «Primero Abasto»', gx('protector solar').grupo === 'abasto' && gx('protector solar').grupoAntes === 'ya' && /primero Abasto/.test(gx('protector solar').por), gx('protector solar'));
t('sin candado si el producto no se niega con constancia', gx('metformina 850').grupo !== 'abasto' && gx('metformina 850').nNeg === 0, gx('metformina 850').grupo);
t('«Primero Abasto» queda entre «Vigilar» y «Optimizar después»', S.ORDEN.indexOf('abasto') === S.ORDEN.indexOf('vigilar') + 1 && S.GRUPOS.abasto === 'Primero Abasto', S.ORDEN);
t('el cruce no cambia las cifras de la consulta', gx('protector solar').impr === g('protector solar').impr && gx('protector solar').perdidos === g('protector solar').perdidos, 1);
const Y = S.analizar(D, {}, { productos: Array.from({ length: 13 }, (_, i) => ({ sku: 'Z' + i, n: 'Protector solar marca ' + i, pri: 'a' })) }); t('consulta general (más de 12 productos): no se juzga el abasto', Y.filas.find(x => x.consulta === 'protector solar').cruce === 'amplia' && Y.filas.find(x => x.consulta === 'protector solar').grupo === 'ya', Y.filas.find(x => x.consulta === 'protector solar').grupo);
t('consulta con una sola palabra corta no cruza', S.productosDe('a', S.indexar(P)).length === 0 && S.productosDe('de', S.indexar(P)).length === 0, 1);
t('búsquedas del sitio: coincide por palabras sin importar el orden y solo dentro de la ventana', gx('metformina 850').busqSitio === 40 && gx('metformina 850').busqSin === 2, [gx('metformina 850').busqSitio]);
t('lo que se busca en el sitio y no está en Google (con volumen mínimo y dentro de la ventana)', X.sinGoogle.length === 1 && X.sinGoogle[0].termino === 'vitamina c efervescente' && X.sinGoogle[0].sin === 30, X.sinGoogle);
t('sin extras no hay cruce ni bloque de búsquedas', A.conCruce === false && A.conBusq === false && A.sinGoogle.length === 0 && g('protector solar').prods === undefined, 1);
// Alertas
const caida = { ventana: V, total: { clics_act: 700, impr_act: 100000, posimp_act: 8e5, clics_prev: 1000, impr_prev: 99000, posimp_prev: 7.9e5, semanas_act: 4 }, filas: D.filas };
const Q = S.analizar(caida, {}), al = S.alertas(Q);
t('alerta de clics: baja ≥ 15 % (−30 %) y dice que las impresiones se mantienen y baja el CTR', al.some(a => a.id === 'seo-clics' && /30 %/.test(a.titulo) && /CTR/.test(a.detalle)), al);
t('el impacto de la alerta son clics por semana perdidos', Math.abs(al.find(a => a.id === 'seo-clics').impacto - 300 / 4) < 1e-9, al.find(a => a.id === 'seo-clics'));
t('nivel «actuar» desde el doble del umbral (−30 %)', al.find(a => a.id === 'seo-clics').nivel === 'actuar', 1);
t('baja menor al umbral = sin alerta de clics', !S.alertas(S.analizar({ ...caida, total: { ...caida.total, clics_act: 950 } }, {})).some(a => a.id === 'seo-clics'), 1);
t('el umbral se edita (alertaClics 40 → −30 % ya no alerta)', !S.alertas(S.analizar(caida, { alertaClics: 40 })).some(a => a.id === 'seo-clics'), 1);
t('con poca base (menos de 30 clics previos) no hay alerta', !S.alertas(S.analizar({ ...caida, total: { ...caida.total, clics_act: 5, clics_prev: 20 } }, {})).some(a => a.id === 'seo-clics'), 1);
t('sin datos no truena', S.alertas(C).length === 0, 1);
// ---- Export mensual: un mes contra el anterior (de otra duración) y contra el mismo mes del año pasado ----
const VM = { corte: '2026-12-31', ini: '2026-11-30', prev_ini: '2026-11-01', prev_fin: '2026-11-30', ya_ini: '2025-11-30', ya_fin: '2025-12-31', grano: 'mes' };
const fm = (consulta, ca, ia, pos, cp, ip, cy, iy) => ({ consulta, pagina: '/p', paginas: 1, clics_act: ca, impr_act: ia, posimp_act: pos * ia, clics_prev: cp, impr_prev: ip, posimp_prev: pos * ip, clics_ya: cy, impr_ya: iy });
const DM = { ventana: VM, total: { clics_act: 3100, impr_act: 62000, posimp_act: 62000 * 5, clics_prev: 3000, impr_prev: 60000, posimp_prev: 60000 * 5, clics_ya: 3100, impr_ya: 62000, posimp_ya: 62000 * 5, semanas_act: 1 }, filas: [fm('protector', 310, 6200, 6, 300, 6000, 310, 6200)] };
const M = S.analizar(DM, {}), fM = M.filas[0];
t('mensual: 31 días contra 30 llevan el mismo ritmo diario (sin +3 % falso)', Math.abs(M.kpi.var.clics) < 1e-9 && Math.abs(M.kpi.var.impr) < 1e-9 && Math.abs(fM.tImpr) < 1e-9, [M.kpi.var.clics, fM.tImpr]);
t('mensual: el mes se normaliza a semanas (31/7) y el año anterior también', Math.abs(M.sem - 31 / 7) < 1e-9 && Math.abs(fM.impr - 6200 / (31 / 7)) < 1e-9 && Math.abs(M.kpi.var.climasYa) < 1e-9, [M.sem, fM.impr]);
t('mensual: la lectura y los textos nombran el mes', M.mensual === true && /En diciembre de 2026 Google mostró/.test(M.lectura) && M.previoTxt === 'el mes anterior' && /diciembre de 2026/.test(M.periodoTxt), M.lectura);
const DM2 = { ventana: { ...VM, corte: '2026-02-28', ini: '2026-01-31', prev_ini: '2026-01-01', prev_fin: '2026-01-31', ya_ini: '2025-01-31', ya_fin: '2025-02-28' }, total: { clics_act: 2800, impr_act: 56000, posimp_act: 56000 * 5, clics_prev: 3100, impr_prev: 62000, posimp_prev: 62000 * 5, clics_ya: 0, impr_ya: 0, posimp_ya: 0, semanas_act: 1 }, filas: [] };
const M2 = S.analizar(DM2, {}); t('mensual: febrero (28 días) contra enero (31) mismo ritmo diario = 0 % de cambio', Math.abs(M2.kpi.var.clics) < 1e-9 && Math.abs(M2.sem - 4) < 1e-9, M2.kpi.var.clics);
const DM3 = { ventana: { corte: '2026-02-28', ini: '2025-12-31', prev_ini: '2025-11-01', prev_fin: '2025-12-31', ya_ini: '2024-12-31', ya_fin: '2025-02-28', grano: 'mes', meses: { desde: '2026-01-01', hasta: '2026-02-01', n: 2 }, rango: true }, total: { clics_act: 5900, impr_act: 118000, posimp_act: 118000 * 5, clics_prev: 5900, impr_prev: 118000, posimp_prev: 118000 * 5, clics_ya: 0, impr_ya: 0, posimp_ya: 0 }, filas: [] };
const M3 = S.analizar(DM3, {}); t('rango de varios meses: texto del periodo y comparación con los meses anteriores', /^De enero a febrero de 2026 Google mostró/.test(M3.lectura) && M3.previoTxt === 'los 2 meses anteriores' && M3.periodoTxt === 'enero a febrero de 2026' && Math.abs(M3.kpi.var.clics - (61 / 59 - 1)) < 1e-9, [M3.lectura, M3.kpi.var.clics]);
t('semanal sigue igual: 28 contra 28 días no se reescala', Math.abs(A.kpi.var.impr - (200000 / 190000 - 1)) < 1e-9, 1);
console.log(`${ok} bien, ${mal} fallas`); if (mal) console.log('HAY FALLAS'); process.exit(mal ? 1 : 0);
