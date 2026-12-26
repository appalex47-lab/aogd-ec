// Cálculo de Demanda · SEO: pesos reales, curva de CTR propia, clics perdidos y prioridades.
const RAIZ = require('path').resolve(__dirname, '../../..'); const S = require(RAIZ + '/herramientas/demanda-seo.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x ?? '')); };
const V = { corte: '2026-12-13', ini: '2026-11-15', prev_ini: '2026-10-18', prev_fin: '2026-11-15' };   // 28 días = 4 semanas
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
console.log(`${ok} bien, ${mal} fallas`); if (mal) console.log('HAY FALLAS'); process.exit(mal ? 1 : 0);
