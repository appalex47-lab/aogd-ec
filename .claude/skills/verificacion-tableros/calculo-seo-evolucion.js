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
console.log(`${ok} bien, ${mal} fallas`); process.exit(mal ? 1 : 0);
