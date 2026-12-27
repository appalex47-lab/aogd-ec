// Demanda · SEO · oportunidades de todo el año (entrega 1): curva sin marca, cada consulta en una sola sección, causas y estimaciones.
const A = require('../../../herramientas/demanda-seo-anual.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } };
// Fila con el formato del Worker. rec = [clics, impr, pos] de los 2 meses recientes; prev = [clics, impr, pos] de los 3 previos.
const fila = (consulta, c, i, pos, rec, prev) => { rec = rec || [c * 2 / 11, i * 2 / 11, pos]; prev = prev || [c * 3 / 11, i * 3 / 11, pos]; return { consulta, c, i, p: pos * i, c_r: rec[0], i_r: rec[1], p_r: rec[2] * rec[1], c_p: prev[0], i_p: prev[1], p_p: prev[2] * prev[1], meses: 11 }; };
const base = [[1, .30], [2, .15], [3, .10], [4, .06], [5, .04], [6, .025], [7, .015], [8, .01]].map(([p, c]) => fila('base ' + p, 100000 * c, 100000, p));
const marcaFila = fila('acme precio', 60000, 100000, 1);     // CTR 60 % en posición 1: no debe subir la curva
const caePos = fila('cae pos', 1100, 40000, 6, [80, 4000, 7.5], [300, 12000, 5]);          // 100 → 40 clics/mes; la posición pierde 2.5
const caeDem = fila('cae demanda', 1200, 40000, 6, [100, 4000, 6], [300, 12000, 6]);       // 100 → 50 clics/mes con posición estable
const caeChico = fila('cae chico', 100, 3000, 6, [10, 300, 6], [60, 1800, 6]);              // 20 → 5 clics/mes: por debajo del mínimo
const ctrBajo = fila('ctr bajo', 500, 50000, 5, [91, 9100, 5], [136, 13600, 5]);             // 1 % contra 4 % esperado
const escalar = fila('escalar', 1000, 100000, 7);                                          // CTR 1 %, esperado 1.5 %: no es «CTR bajo», sí escalar
const caeYCtr = fila('cae y ctr bajo', 300, 60000, 5, [20, 8000, 5], [150, 25000, 5]);     // cumple dos secciones: gana «cayendo»
const marcaBaja = fila('acme sucursal', 100, 80000, 6);                                    // marca con CTR bajo: no entra
// La curva sale de todas las consultas sin marca de cada posición (incluidas las de prueba), no solo de las «base».
const D = { mes_fin: '2026-11', recientes: 2, previos: 3, filas: [marcaFila, ...base, caePos, caeDem, caeChico, ctrBajo, escalar, caeYCtr, marcaBaja], total: { consultas: 40, clics: 400000, impr: 2e6, posimp: 1e7, meses: 11 } };
const R = A.analizar(D, { marca: ['ACME'] }), S = R.segmentos, ids = k => S[k].filas.map(f => f.consulta);
t('hay datos y las tres secciones', R.hayDatos && A.ORDEN.join() === 'cae,ctr,top3');
t('la curva no incluye marca y baja al alejarse', Math.abs(R.curva.esp[1] - 0.30) < 1e-9 && R.curva.esp.slice(1, 9).every((v, i, a) => !i || a[i - 1] >= v), R.curva.esp.slice(1, 9));
t('con pocas impresiones en una posición hereda la anterior', R.curva.obs[8] === true && R.curva.obs[15] === false && R.curva.esp[15] === R.curva.esp[14], [R.curva.obs[15], R.curva.esp[15]]);
t('cayendo: 30 % o más y mínimo 30 clics por mes antes', ids('cae').includes('cae pos') && ids('cae').includes('cae demanda') && !ids('cae').includes('cae chico'), ids('cae'));
t('cayendo: perdió posición contra cae la demanda', S.cae.filas.find(f => f.consulta === 'cae pos').causa === 'posicion' && S.cae.filas.find(f => f.consulta === 'cae demanda').causa === 'demanda' && Math.abs(S.cae.filas.find(f => f.consulta === 'cae pos').dPos - 2.5) < 1e-9);
t('cayendo: cifras por mes y orden por clics por mes perdidos', Math.abs(S.cae.filas[0].cmPrev - 100) < 1e-9 && Math.abs(S.cae.filas[0].cmRec - 40) < 1e-9 && Math.abs(S.cae.filas[0].var + 0.6) < 1e-9 && S.cae.filas[0].consulta === 'cae pos', S.cae.filas.map(f => [f.consulta, f.dMes]));
t('cayendo: total de clics por mes que se perdieron', Math.abs(S.cae.masMes - ((100 - 40) + (100 - 50) + (50 - 10))) < 1e-9, S.cae.masMes);
t('CTR bajo: estimación = impresiones × (CTR esperado − CTR real)', ids('ctr').join() === 'ctr bajo' && Math.abs(S.ctr.filas[0].perdidos - 50000 * (R.curva.esp[5] - 0.01)) < 1e-6 && Math.abs(S.ctr.recuperar - S.ctr.filas[0].perdidos) < 1e-6 && R.curva.esp[5] > 0.02 && R.curva.esp[5] < 0.04, S.ctr.filas.map(f => [f.consulta, f.perdidos]));
t('escalar: techo = impresiones × (CTR de la posición 3 − CTR real)', ids('top3').includes('escalar') && Math.abs(S.top3.filas.find(f => f.consulta === 'escalar').techo - 100000 * (0.10 - 0.01)) < 1e-6, S.top3.filas.map(f => [f.consulta, f.techo]));
t('una consulta cuenta una sola vez: «cae y ctr bajo» solo en cayendo', ids('cae').includes('cae y ctr bajo') && !ids('ctr').includes('cae y ctr bajo') && !ids('top3').includes('cae y ctr bajo'));
t('ninguna consulta repite sección', new Set([...ids('cae'), ...ids('ctr'), ...ids('top3')]).size === ids('cae').length + ids('ctr').length + ids('top3').length);
t('las consultas de marca no entran a ninguna sección', ![...ids('cae'), ...ids('ctr'), ...ids('top3')].some(q => /acme/.test(q)));
t('la marca no distingue mayúsculas ni acentos', A.analizar(D, { marca: ['ÁCMÉ'] }).segmentos.ctr.filas.length === S.ctr.filas.length);
t('sin palabras de marca, las de marca sí compiten y la curva cambia', A.analizar(D, {}).curva.esp[1] > R.curva.esp[1] - 1e-12 && A.analizar(D, {}).curva.esp[1] !== R.curva.esp[1], [A.analizar(D, {}).curva.esp[1], R.curva.esp[1]]);
t('escalar: tendencia de la demanda y «poco clic»', (() => { const x = A.analizar({ ...D, filas: [...D.filas, fila('rosel', 50, 150000, 8.8, [10, 30000, 8.8], [10, 45000, 8.8])] }, { marca: ['acme'] }).segmentos.top3.filas.find(f => f.consulta === 'rosel'); return x && x.pocoClic === true; })());
t('menos meses de los necesarios: no hay caídas y lo dice', (() => { const x = A.analizar({ ...D, total: { ...D.total, meses: 4 } }, { marca: ['acme'] }); return x.segmentos.cae.n === 0 && /al menos 5 meses/.test(x.sinBase) && x.segmentos.ctr.n >= 1; })());
t('sin datos o sin filas no hay error', A.analizar(null).hayDatos === false && A.analizar({ filas: [], total: null }).hayDatos === false);
t('cuánto cubre la lista de los clics totales', R.cubre > 0 && R.cubre <= 1.5, R.cubre);
console.log(`${ok} bien, ${mal} fallas`); process.exit(mal ? 1 : 0);
