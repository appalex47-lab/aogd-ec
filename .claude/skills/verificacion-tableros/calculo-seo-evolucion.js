// Demanda · SEO · Evolución del año: serie mensual, comparación con el mismo mes del año anterior, meses faltantes e incompletos, y gráficas SVG.
const E = require('../../../herramientas/demanda-seo-evolucion.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } };
const fila = (mes, clics, impr, pos, o = {}) => Object.assign({ mes, clics, impr, posimp: pos * impr, clics_marca: 0, impr_marca: 0, posimp_marca: 0, consultas: 10, dias: 4, ult: mes + '-01',
    i_t1: 0, c_t1: 0, q_t1: 0, i_t2: impr, c_t2: clics, q_t2: 10, i_t3: 0, c_t3: 0, q_t3: 0, i_t4: 0, c_t4: 0, q_t4: 0 }, o);
// 14 meses con un hueco (2026-03 no se cargó)
const meses = []; for (let i = 0; i < 14; i++) { const y = 2025 + Math.floor((10 + i) / 12), m = (10 + i) % 12 + 1, mes = `${y}-${String(m).padStart(2, '0')}`; if (mes === '2026-03') continue; meses.push(fila(mes, 100 + i * 10, 10000 + i * 500, 8 - i * 0.1, i === 13 ? { clics_marca: 50, impr_marca: 300 } : {})); }
const P = E.preparar({ desde: '2025-11-01', hasta: '2026-12-01', marca: ['x'], meses });
t('rellena el mes que no se cargó como hueco (no como cero)', P.meses.length === 14 && P.meses.find(x => x.mes === '2026-03').faltante === true && P.meses.find(x => x.mes === '2026-03').clics === undefined, P.meses.map(x => x.mes + (x.faltante ? '*' : '')));
t('CTR y posición con pesos reales por mes', Math.abs(P.meses[0].ctr - 100 / 10000) < 1e-12 && Math.abs(P.meses[0].pos - 8) < 1e-9, P.meses[0]);
t('el mismo mes del año anterior se enlaza solo si existe', P.meses.find(x => x.mes === '2026-11').ya && P.meses.find(x => x.mes === '2026-11').ya.mes === '2025-11' && P.meses.find(x => x.mes === '2025-11').ya === null && P.meses.find(x => x.mes === '2026-04').ya === null);
t('export mensual: ningún mes es parcial', P.mensual === true && P.parcial === false && P.meses.every(x => !x.parcial));
const R = E.resumen(P), u = P.meses[P.meses.length - 1];
t('el resumen toma el último mes completo', R.mes === '2026-12' && R.clics === u.clics, R);
t('variación contra el año anterior en % (magnitudes) y en puntos (tasas)', Math.abs(R.vClics - (u.clics / u.ya.clics - 1)) < 1e-12 && Math.abs(R.dCtr - (u.ctr - u.ya.ctr)) < 1e-12 && Math.abs(R.dPos - (u.pos - u.ya.pos)) < 1e-12, R);
t('marca: porcentaje de clics del mes', Math.abs(R.marcaPct - 50 / u.clics) < 1e-12 && R.u.clicsNoMarca === u.clics - 50, R.marcaPct);
// carga semanal: el último mes queda incompleto
const sem = E.preparar({ desde: '2026-10-05', hasta: '2026-12-07', marca: [], meses: [fila('2026-10', 100, 1000, 5, { ult: '2026-10-26' }), fila('2026-11', 100, 1000, 5, { ult: '2026-11-23' }), fila('2026-12', 40, 400, 5, { ult: '2026-12-07' })] });
t('carga semanal: el mes en curso se marca incompleto y no se resume', sem.mensual === false && sem.parcial === true && sem.meses[2].parcial === true && sem.meses[1].parcial === false && E.resumen(sem).mes === '2026-11', sem.meses.map(x => x.parcial));
t('una carga semanal que llega al final del mes no es parcial', E.preparar({ meses: [fila('2026-11', 1, 10, 5, { ult: '2026-11-30' }), fila('2026-12', 1, 10, 5, { ult: '2026-12-28' })], hasta: '2026-12-28' }).parcial === false);
t('sin datos: todo vacío y sin errores', E.preparar(null).hayDatos === false && E.preparar({ meses: [] }).meses.length === 0 && E.resumen(E.preparar(null)) === null);
t('ultimos(12) devuelve máximo 12 meses', E.ultimos(P, 12).length === 12 && E.ultimos(P, 12)[11].mes === '2026-12');
// escala
t('escala "bonita" con 3 marcas', E.escala(0).max === 1 && E.escala(870).max === 1000 && E.escala(2300).max === 2500 && E.escala(4100).max === 5000 && E.escala(120000).marcas[1] === 75000 * 0 + E.escala(120000).max / 2);
// gráficas
const S = E.ultimos(P, 12), G = { clics: E.graficaClics(S), impr: E.graficaImpresiones(S), ctr: E.graficaCtr(S), pos: E.graficaPosicion(S), marca: E.graficaMarca(S), tramos: E.graficaTramos(S) };
t('todas las gráficas son SVG con descripción', Object.values(G).every(g => /^<svg [^>]*role="img" aria-label="[^"]+">/.test(g) && /<\/svg>$/.test(g)), Object.keys(G).filter(k => !/^<svg /.test(G[k])));
t('sin NaN ni undefined en el dibujo', Object.values(G).every(g => !/NaN|undefined|Infinity/.test(g)), Object.keys(G).filter(k => /NaN|undefined|Infinity/.test(G[k])));
t('el mes sin datos dice «sin datos cargados» y no dibuja barra', /marzo 2026: sin datos cargados/.test(G.clics) && (G.clics.match(/<path /g) || []).length === 11, (G.clics.match(/<path /g) || []).length);
t('la línea del año anterior es gris punteada', /stroke="#94a3b8"[^>]*stroke-dasharray/.test(G.clics) && /mismo mes del año anterior/.test(G.clics));
t('la posición lleva la posición 1 arriba (eje invertido): el primer valor del eje es el menor', (() => { const m = [...G.pos.matchAll(/<text x="36"[^>]*>([^<]+)</g)].map(x => +x[1].replace(',', '.')); return m.length === 3 && m[0] < m[1] && m[1] < m[2]; })());
t('el tramo de posición suma 100 % por mes (las barras llenan el alto)', /posición 4–10/.test(G.tramos) && /100 %/.test(G.tramos));
t('el texto de ayuda de cada mes trae el nombre del mes', /diciembre 2026: /.test(G.ctr) && /enero 2026: /.test(G.ctr));
t('los datos de ejemplo cuadran con el formato del Worker', (() => { const D = E.preparar(E.demo()), r = E.resumen(D); return D.meses.length === 24 && r && r.y && r.pagina1 > 0 && r.pagina1 <= 1 && D.meses.every(x => x.tramos.t1.impr + x.tramos.t2.impr + x.tramos.t3.impr + x.tramos.t4.impr <= x.impr * 1.02); })());
// Export mensual: el último mes es incompleto mientras hoy esté antes de su último día
const mm = (mes, c, i, pos, cons, t1) => fila(mes, c, i, pos, { consultas: cons, i_t1: Math.round(i * t1), i_t2: i - Math.round(i * t1), c_t2: c, c_t1: 0 });
const real = [mm('2026-01', 91901, 8840979, 7.0, 48626, 0.19), mm('2026-02', 72319, 5999561, 7.0, 42938, 0.22), mm('2026-09', 86151, 8013492, 6.8, 50306, 0.18), mm('2026-10', 81848, 8444541, 6.9, 51430, 0.18), mm('2026-11', 68235, 6254492, 6.5, 45030, 0.23), mm('2026-12', 44046, 4298425, 6.2, 37908, 0.28)];
const PH = E.preparar({ meses: real, hasta: '2026-12-01', marca: [] }, { hoy: '2026-12-27' });
t('mensual: diciembre queda incompleto si hoy es 27/12 y noviembre completo', PH.meses.find(x => x.mes === '2026-12').parcial === true && PH.meses.find(x => x.mes === '2026-11').parcial === false && PH.parcial === true, PH.meses.map(x => x.parcial));
t('mensual: sin «hoy» o ya pasado el mes, nada es incompleto', E.preparar({ meses: real, marca: [] }).parcial === false && E.preparar({ meses: real, marca: [] }, { hoy: '2027-01-03' }).parcial === false);
t('las cifras grandes toman el último mes completo, no el incompleto', E.resumen(PH).mes === '2026-11');
const Lc = E.lectura(PH, { hoy: '2026-12-27', umbral: 15, ya: 12, abasto: 3 }), sec = n => (Lc.secciones.find(x => x[0] === n) || [0, []])[1];
t('atención: la caída de noviembre con sus cifras exactas', /Noviembre cayó contra octubre: clics −17 % \(81,848 → 68,235\), impresiones −26 %, consultas con impresiones −12 %/.test(sec('Atención')[0] || ''), sec('Atención'));
t('atención: dice que la posición no empeoró (menos volumen, no peor ranking)', /La posición no empeoró \(6\.9 → 6\.5\)/.test(sec('Atención')[0]) && /no peor ranking/.test(sec('Atención')[0]));
t('va bien: posición y parte de impresiones en 1–3', sec('Va bien').some(x => /Posición 7\.0 \(ene\) → 6\.5 \(nov\)/.test(x)) && sec('Va bien').some(x => /posiciones 1–3: 19 % → 23 %/.test(x)), sec('Va bien'));
t('no se puede saber: mes incompleto, sin año anterior, sin marca', sec('No se puede saber').length === 2 && /Diciembre está incompleto \(hoy es 27\/12\)/.test(sec('No se puede saber')[0]), sec('No se puede saber'));
t('qué mirar primero usa los conteos de la tabla', sec('Qué mirar primero').length === 2 && /12 consultas/.test(sec('Qué mirar primero')[0]) && /3 consultas/.test(sec('Qué mirar primero')[1]));
t('plural correcto con una sola consulta', (() => { const l = E.lectura(PH, { umbral: 15, ya: 1, abasto: 1 }); const h = l.secciones.find(z => z[0] === 'Qué mirar primero')[1]; return /1 consulta pierde/.test(h[0]) && /1 consulta con demanda/.test(h[1]); })());
t('máximo 2 renglones por tema y estado de atención', Lc.secciones.every(x => x[1].length <= 2) && Lc.estado === 'atencion');
t('el texto para copiar trae título, cabecera y secciones', /^Cómo estamos en SEO\n\n/.test(Lc.texto) && /Atención:\n- Noviembre cayó/.test(Lc.texto) && /último mes completo: noviembre 2026: 68,235 clics/.test(Lc.cab + Lc.texto));
const sano = E.lectura(E.preparar({ meses: [mm('2026-09', 80000, 8e6, 7, 5e4, 0.2), mm('2026-10', 90000, 8.5e6, 6.8, 5e4, 0.2), mm('2026-11', 108000, 9e6, 6.5, 5e4, 0.25)], marca: ['x'] }, { hoy: '2026-12-20' }), { umbral: 15 });
t('sin caída: estado «bien» y la subida de clics en «Va bien»', sano.estado === 'bien' && !sano.secciones.some(x => x[0] === 'Atención') && /Clics \+20 %/.test(JSON.stringify(sano.secciones)), sano.secciones);
t('con menos de 2 meses completos no hay lectura', E.lectura(E.preparar({ meses: [mm('2026-11', 1, 10, 5, 3, 0.1)], marca: [] }), {}) === null && E.lectura(E.preparar(null), {}) === null);
t('la posición que empeora se avisa aunque no caigan los clics', (() => { const l = E.lectura(E.preparar({ meses: [mm('2026-10', 100, 1000, 6, 10, 0.1), mm('2026-11', 100, 1000, 7, 10, 0.1)], marca: [] }), {}); return l && /La posición empeoró en noviembre: 6\.0 → 7\.0/.test(l.secciones[0][1][0]); })());
console.log(`${ok} bien, ${mal} fallas`); process.exit(mal ? 1 : 0);
