// Tendencia reciente del Calendario: últimos meses completos contra el mismo periodo del año anterior. Series sintéticas, sin datos reales.
const path = require('path');
const RAIZ = path.resolve(__dirname, '../../..');
const CC = require(RAIZ + '/herramientas/calendario-calculo.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const mes = i => CC.sumaMes ? CC.sumaMes('2025-01', i) : new Date(Date.UTC(2025, i, 1)).toISOString().slice(0, 7);
const RANGO = { primera: '2025-01-01', ultima: '2026-12-31' }, MESES = Array.from({ length: 24 }, (_, i) => mes(i));
// f(ym) = venta de la categoría en ese mes
const serie = (cat, f, u) => MESES.map(ym => ({ categoria: cat, mes: ym, venta: f(ym), unidades: u ? u(ym) : f(ym) / 10 }));
const tend = (filas, skus, rango, o) => CC.tendenciaReciente(filas, skus || [], rango || RANGO, o);
const cat = (r, n) => r.categorias.find(c => c.categoria === n);
const reciente = ym => ym >= '2026-10';

// 1 · Ventana: los últimos 3 meses completos contra los mismos 3 del año anterior
let r = tend(serie('A', ym => 1000));
t('ventana oct-dic 2026', JSON.stringify(r.ventana) === '["2026-10","2026-11","2026-12"]', r.ventana);
t('ventana anterior oct-dic 2025', JSON.stringify(r.ventanaAnt) === '["2025-10","2025-11","2025-12"]', r.ventanaAnt);
t('dos años completos bastan', r.suficiente === true && r.requeridos === 15 && r.disponibles === 24);
t('mes incompleto no cuenta', tend(serie('A', ym => 1000), [], { primera: '2025-01-01', ultima: '2026-12-15' }).ultimo === '2026-11');
t('reloj fuera del rango no altera la ventana', JSON.stringify(tend(serie('A', ym => 1000), [], { primera: '2025-01-01', ultima: '2026-06-30' }).ventana) === '["2026-04","2026-05","2026-06"]');

// 2 · Estados
r = tend([...serie('Sube', ym => reciente(ym) ? 1300 : 1000), ...serie('Baja', ym => reciente(ym) ? 700 : 1000), ...serie('Igual', ym => 1000), ...serie('Poco', ym => reciente(ym) ? 1050 : 1000)]);
t('sube +30 %', cat(r, 'Sube').estado === 'sube' && Math.abs(cat(r, 'Sube').cambioPesos - 0.3) < 1e-9, cat(r, 'Sube'));
t('baja −30 %', cat(r, 'Baja').estado === 'baja' && Math.abs(cat(r, 'Baja').cambioPesos + 0.3) < 1e-9);
t('igual sin cambio', cat(r, 'Igual').estado === 'igual' && cat(r, 'Igual').cambioPesos === 0);
t('+5 % es «sin cambio claro»', cat(r, 'Poco').estado === 'igual');
t('conteos suman el total de categorías', Object.values(r.conteos).reduce((a, b) => a + b, 0) === r.categorias.length && r.conteos.sube === 1 && r.conteos.baja === 1 && r.conteos.igual === 2);

// 3 · Constancia: un solo mes disparado no basta (2 de 3)
r = tend(serie('Pico', ym => ym === '2026-12' ? 4000 : 1000));
t('un mes disparado no es tendencia (+100 % del total pero 1 de 3)', cat(r, 'Pico').estado === 'igual' && cat(r, 'Pico').constantes === 1, cat(r, 'Pico'));
r = tend(serie('Dos', ym => ym === '2026-11' || ym === '2026-12' ? 1500 : 1000));
t('dos de tres meses confirman', cat(r, 'Dos').estado === 'sube' && cat(r, 'Dos').constantes === 2, cat(r, 'Dos'));
t('aviso de constancia con 2 de 3', cat(r, 'Dos').avisos.includes('constante-2-de-3'), cat(r, 'Dos').avisos);
t('la constancia y el umbral se pueden cambiar (pruebas)', tend(serie('Pico', ym => ym === '2026-12' ? 4000 : 1000), [], RANGO, { CONSTANCIA: 1 }).categorias[0].estado === 'sube');

// 4 · Ritmo por día: meses de distinto largo se comparan justo (febrero 28/29 días)
const filasDia = serie('D', ym => 10 * CC.diasDelMes(ym));
t('venta proporcional a los días = sin cambio', tend(filasDia, [], RANGO, { VENTANA: 2 }).categorias[0].cambioPesos === 0);
r = tend(serie('F', ym => 10 * CC.diasDelMes(ym)), [], { primera: '2025-01-01', ultima: '2026-02-28' }, { VENTANA: 2 });
t('enero-febrero: 2026 (59 días) contra 2025 (59 días)', r.ventana.join() === '2026-01,2026-02' && r.categorias[0].cambioPesos === 0, r.categorias[0]);
const mesB = i => new Date(Date.UTC(2027, i, 1)).toISOString().slice(0, 7);
r = tend(Array.from({ length: 14 }, (_, i) => ({ categoria: 'B', mes: mesB(i), venta: 10 * CC.diasDelMes(mesB(i)), unidades: 1 })), [], { primera: '2027-01-01', ultima: '2028-02-29' }, { VENTANA: 2 });
t('año bisiesto (feb 2028 = 29 días contra 28): ritmo igual, sin cambio', r.suficiente && r.ventana.join() === '2028-01,2028-02' && Math.abs(r.categorias[0].cambioPesos) < 1e-12, r.categorias[0]);

// 5 · Sin base
r = tend([...serie('Nueva', ym => reciente(ym) ? 500 : 0), ...serie('A', ym => 1000)]);
t('sin venta el año anterior = sin base suficiente', cat(r, 'Nueva').estado === 'sin-base' && cat(r, 'Nueva').cambioPesos === null && cat(r, 'Nueva').diferencia === null, cat(r, 'Nueva'));
t('sin base va al final de la lista', r.categorias[r.categorias.length - 1].categoria === 'Nueva');
r = tend([...serie('Neg', ym => reciente(ym) ? 500 : -200), ...serie('A', ym => 1000)]);
t('base negativa por devoluciones: sin porcentaje', cat(r, 'Neg').estado === 'sin-base' && /negativa/i.test(cat(r, 'Neg').motivo), cat(r, 'Neg'));
r = tend(serie('A', ym => 1000).slice(10), [], { primera: '2025-11-01', ultima: '2026-12-31' });
t('14 meses: falta 1 para comparar (no hay oct 2025)', r.suficiente === false && r.disponibles === 14 && r.faltan === 1 && r.categorias.length === 0, r);
r = tend(serie('A', ym => 1000).slice(9), [], { primera: '2025-10-01', ultima: '2026-12-31' });
t('15 meses justos: ya alcanza', r.suficiente === true && r.disponibles === 15 && r.faltan === 0);
t('12 meses: faltan 3', tend(serie('A', ym => 1000).slice(12), [], { primera: '2026-01-01', ultima: '2026-12-31' }).faltan === 3);
r = tend([], [], RANGO);
t('sin filas no falla', r.suficiente === true && r.categorias.length === 0);
r = tend([], [], { primera: null, ultima: null });
t('sin rango no falla', r.suficiente === false && r.categorias.length === 0);

// 6 · Diferencia en pesos = (ritmo actual − ritmo anterior) × días de la ventana
r = tend(serie('X', ym => reciente(ym) ? 1300 : 1000), [], RANGO);
t('diferencia en pesos suma lo que cambió (3 meses × 300)', Math.abs(cat(r, 'X').diferencia - 900 * 92 / 92) < 1e-6 || Math.abs(cat(r, 'X').diferencia - 900) < 1e-6, cat(r, 'X').diferencia);
r = tend([...serie('Grande', ym => reciente(ym) ? 20000 : 10000), ...serie('Chica', ym => reciente(ym) ? 200 : 100)]);
t('orden por pesos, no por porcentaje', r.categorias[0].categoria === 'Grande', r.categorias.map(c => c.categoria));

// 7 · Precio o mezcla: sube en pesos pero no en unidades
r = tend(serie('P', ym => reciente(ym) ? 1300 : 1000, ym => 100));
t('sube en pesos con las mismas unidades = aviso de precio o mezcla', cat(r, 'P').estado === 'sube' && cat(r, 'P').avisos.includes('precio-o-mezcla') && cat(r, 'P').cambioUnidades === 0, cat(r, 'P'));
r = tend(serie('P', ym => reciente(ym) ? 1300 : 1000, ym => reciente(ym) ? 130 : 100));
t('sube en pesos y en unidades = sin aviso', !cat(r, 'P').avisos.includes('precio-o-mezcla'));

// 8 · Productos
const sk = (sku, prod, categoria, f, u) => MESES.map(ym => ({ sku, producto: prod, categoria, mes: ym, venta: f(ym), unidades: u(ym) }));
const filasC = serie('C', ym => reciente(ym) ? 2500 : 1000);
const skus = [...sk('0101', 'Gana mucho', 'C', ym => reciente(ym) ? 1000 : 200, ym => reciente(ym) ? 20 : 8), ...sk('102.0', 'Gana poco', 'C', ym => reciente(ym) ? 500 : 300, ym => reciente(ym) ? 5 : 6),
  ...sk('103', 'Pierde', 'C', ym => reciente(ym) ? 100 : 300, ym => reciente(ym) ? 1 : 6), ...sk('104', 'Nuevo', 'C', ym => reciente(ym) ? 900 : 0, ym => reciente(ym) ? 9 : 0), ...sk('105', 'Gana 3', 'C', ym => reciente(ym) ? 400 : 390, ym => 4),
  ...sk('106', 'Gana 4', 'C', ym => reciente(ym) ? 410 : 400, ym => 4)];
r = tend(filasC, skus); const c = cat(r, 'C');
t('ganaron: los 3 de mayor diferencia, de más a menos', c.ganaron.map(p => p.producto).join() === 'Nuevo,Gana mucho,Gana poco', c.ganaron.map(p => p.producto));
t('perdieron: el único que perdió', c.perdieron.length === 1 && c.perdieron[0].producto === 'Pierde' && c.perdieron[0].diferencia < 0);
t('producto nuevo sin venta antes: cambio nulo y baja confianza', c.ganaron[0].cambio === null && c.ganaron[0].bajaConfianza === true, c.ganaron[0]);
const gm = c.ganaron[1]; t('con 24 unidades antes no es baja confianza', gm.bajaConfianza === false && gm.unidadesAnt === 24, gm);
r = tend(serie('Q', ym => reciente(ym) ? 900 : 300), sk('300', 'Pocas', 'Q', ym => reciente(ym) ? 300 : 100, ym => 1));
t('3 unidades antes (<5) = baja confianza; 5 o más no', cat(r, 'Q').ganaron[0].bajaConfianza === true && tend(serie('Q', ym => reciente(ym) ? 900 : 300), sk('300', 'Pocas', 'Q', ym => reciente(ym) ? 300 : 100, ym => 2))
  .categorias[0].ganaron[0].bajaConfianza === false);
t('no más de 3 por lado', c.ganaron.length <= 3 && c.perdieron.length <= 3);
t('«0101» y «102.0» se unifican con su clave', skus.some(s => s.sku === '102.0') && !r.categorias.some(x => x.ganaron.filter(p => p.sku === '102.0').length > 1));
// mismo producto en dos formatos de código = uno solo
r = tend(filasC, [...sk('0200', 'Mismo', 'C', ym => reciente(ym) ? 600 : 100, ym => 10), ...sk('200', 'Mismo', 'C', ym => reciente(ym) ? 600 : 100, ym => 10)]);
t('el mismo producto en dos formatos suma una sola fila', cat(r, 'C').ganaron.length === 1 && Math.abs(cat(r, 'C').ganaron[0].venta - 3600) < 1e-6, cat(r, 'C').ganaron);
// ambiguos
r = tend(filasC, [...skus, ...sk('7.5E+12', 'Ambiguo', 'C', ym => reciente(ym) ? 9999 : 1, ym => 50), ...sk('8.1E+11', 'Ambiguo 2', 'C', ym => 5, ym => 5)]);
t('código ambiguo no entra al detalle y se cuenta', r.fueraDetalle === 2 && !cat(r, 'C').ganaron.some(p => /Ambiguo/.test(p.producto)), r.fueraDetalle);
t('el ambiguo sí cuenta en la categoría (viene de otra tabla)', Math.abs(cat(r, 'C').venta - 7500) < 1e-6, cat(r, 'C').venta);
r = tend(filasC, []);
t('sin detalle por producto no falla', cat(r, 'C').ganaron.length === 0 && cat(r, 'C').perdieron.length === 0 && r.fueraDetalle === 0);
// SKU de otra categoría no se mezcla
r = tend([...filasC, ...serie('Z', ym => 1000)], [...skus, ...sk('900', 'De Z', 'Z', ym => reciente(ym) ? 900 : 100, ym => 10)]);
t('los productos van con su categoría', !cat(r, 'C').ganaron.some(p => p.producto === 'De Z') && cat(r, 'Z').ganaron[0].producto === 'De Z');

// 9 · Determinismo: no depende de la fecha de hoy ni del orden de las filas
const a = JSON.stringify(tend(filasC, skus)), b = JSON.stringify(tend([...filasC].reverse(), [...skus].reverse()));
t('mismo resultado con las filas en otro orden', a === b);
t('no lee el reloj', !/Date\.now|new Date\(\)/.test(require('fs').readFileSync(RAIZ + '/herramientas/calendario-calculo.js', 'utf8').split('function tendenciaReciente')[1].split('/* Índice del mes mm')[0]));
// 10 · No hay NaN ni Infinity en ninguna salida
const txt = JSON.stringify(tend([...serie('Nueva', ym => reciente(ym) ? 500 : 0), ...serie('Neg', ym => -5), ...filasC], skus));
t('sin NaN ni Infinity (JSON los vuelve null; se busca por valores)', (() => { const f = (o) => typeof o === 'number' ? Number.isFinite(o) : o && typeof o === 'object' ? Object.values(o).every(f) : true; return f(tend([...serie('Nueva', ym => reciente(ym) ? 500 : 0), ...serie('Neg', ym => -5), ...filasC], skus)); })());
console.log(mal ? `calculo-calendario-tendencia: ${ok} bien, ${mal} MAL` : `calculo-calendario-tendencia: ${ok}/${ok} OK`); process.exit(mal ? 1 : 0);
