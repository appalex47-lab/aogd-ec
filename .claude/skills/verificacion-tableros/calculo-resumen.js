const RAIZ = require('path').resolve(__dirname, '../../..');
// Resumen consolidado: las partes deben cuadrar con el total y los casos sin dato no deben producir NaN
const OC = require(RAIZ + '/herramientas/ofertas-calculo.js'), RC = require(RAIZ + '/herramientas/resumen-calculo.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } }, cerca = (a, b) => Math.abs(a - b) < 1e-6;
// Ventas sintéticas: 6 productos, 60 días; cada uno con un efecto distinto en la oferta
const hoy = '2026-06-30', d = n => OC.suma(hoy, n), filas = [];
const P = [['A', 'Vit', 10, 1.8, 30], ['B', 'Vit', 8, 0.5, 20], ['C', 'Hig', 12, 1.0, 40], ['D', 'Hig', 9, 0.0, 10], ['E', 'Bebés', 0.2, 1.0, 25], ['F', 'Bebés', 6, 1.0, 25]];
P.forEach(([sku, , lam, efecto]) => { for (let i = -59; i <= 0; i++) { const enOf = i >= -9; filas.push({ sku, fecha: d(i), unidades: Math.round(lam * (enOf ? (efecto || 1) : 1)), venta: 100 }); } });
const ofertas = P.map(([sku, cat, , , desc], i) => ({ id: 'o' + i, sku, categoria: cat, descuento: desc, desde: d(-9), hasta: '' }));
ofertas.push({ id: 'fut', sku: 'A', categoria: 'Vit', descuento: 10, desde: d(5), hasta: '' });
const ctx = { idx: OC.indexar(filas), ultima: hoy, primera: d(-59), eventos: [], otras: ofertas };
const med = ofertas.map(o => ({ of: o, nombre: '', m: OC.medir(o, ctx) }));
for (const inc of [false, true]) {
  const C = RC.consolidar(med, [], { incluirPoca: inc }), O = C.ofertas, s = (a, f) => a.reduce((x, y) => x + y[f], 0);
  t(`partes cuadran extraDia (poca=${inc})`, cerca(O.partes.subieron.extraDia + O.partes.bajaron.extraDia + O.partes.sinCambio.extraDia, O.extraDia));
  t(`partes cuadran extraVenta (poca=${inc})`, cerca(O.partes.subieron.extraVenta + O.partes.bajaron.extraVenta + O.partes.sinCambio.extraVenta, O.extraVenta));
  t(`partes cuadran n (poca=${inc})`, O.partes.subieron.n + O.partes.bajaron.n + O.partes.sinCambio.n === O.incluidas);
  t(`categorías cuadran (poca=${inc})`, cerca(s(O.categorias, 'extraDia'), O.extraDia) && s(O.categorias, 'n') === O.incluidas);
  t(`tramos cuadran (poca=${inc})`, cerca(s(O.tramos, 'extraDia'), O.extraDia) && s(O.tramos, 'n') === O.incluidas);
  t(`meses cuadran (poca=${inc})`, cerca(s(O.meses, 'extraDia'), O.extraDia) && s(O.meses, 'n') === O.incluidas);
  t(`pct = Σ oferta ÷ Σ previo − 1 (poca=${inc})`, O.pct === null || cerca(O.pct, O.uOferta / O.uPrevio - 1));
  const top = RC.topConResto(O.categorias, 1), sumTop = s(top.filas, 'extraDia') + (top.resto ? top.resto.extraDia : 0);
  t(`top + resto cuadra (poca=${inc})`, cerca(sumTop, O.extraDia));
}
t('la futura no cuenta como iniciada', RC.consolidar(med, [], {}).ofertas.futuras === 1 && RC.consolidar(med, [], {}).ofertas.vivas === 6);
// Sin datos: sin NaN ni Infinity
const vacio = RC.consolidar([], [], {}), plano = JSON.stringify(vacio);
t('vacío: sin NaN ni Infinity', !/NaN|Infinity/.test(plano) && vacio.ofertas.pct === null && vacio.ofertas.cobertura === null && vacio.banners.pct === null, plano.slice(0, 200));
// Banners: incremento = real − esperada, y no se mezcla con ofertas
const pr = [{ p: {}, r: { estado: 'ok', real: { venta: 120 }, esp: { venta: 100 }, incremento: 20, tono: 'bien', n: 10 } }, { p: {}, r: { estado: 'ok', real: { venta: 80 }, esp: { venta: 100 }, incremento: -20, tono: 'mal', n: 10 } }, { p: {}, r: { estado: 'pocos' } }];
const B = RC.consolidar([], pr, {}).banners;
t('banners: Σ real − Σ esperada = incremento', cerca(B.venta - B.esperada, B.incremento) && cerca(B.pct, 0) && B.medidas === 2 && B.sinMedir === 1, B);
// Descuento 100 % no divide entre cero
const of100 = [{ of: { id: 'x', sku: 'A', descuento: 100, desde: d(-9), categoria: 'Vit' }, nombre: '', m: { ...med[0].m, tono: 'neutro', dPrecio: -1 } }];
t('descuento 100 %: finito', Number.isFinite(RC.consolidar(of100, [], {}).ofertas.sinEfecto.regalado));
// Meses y tramos conservan su orden natural y no se recortan; las categorías sí van por impacto con «Otras N»
const ord = [{ k: 'a', n: 1, extraDia: 1, extraVenta: 0, uOferta: 1, uPrevio: 1, medidas: 1, subieron: 0, bajaron: 0 }, { k: 'b', n: 1, extraDia: 9, extraVenta: 0, uOferta: 1, uPrevio: 1, medidas: 1, subieron: 0, bajaron: 0 }, { k: 'c', n: 1, extraDia: -5, extraVenta: 0, uOferta: 1, uPrevio: 1, medidas: 1, subieron: 0, bajaron: 0 }];
t('topConResto sin ordenar conserva el orden y no recorta', RC.topConResto(ord, 1, { ordenar: false }).filas.map(x => x.k).join('') === 'abc' && RC.topConResto(ord, 1, { ordenar: false }).resto === null);
t('topConResto por impacto ordena y junta el resto', RC.topConResto(ord, 1).filas[0].k === 'b' && RC.topConResto(ord, 1).resto.k === 'Otras 2');
// Síntesis copiable: texto plano, sin emojis ni valores raros
const C0 = RC.consolidar(med, [], {}), tx = RC.texto(C0, { corte: '30/06/2026', acciones: [{ t: 'Una acción', d: 'Detalle.' }], topCategorias: [{ k: 'Vit', extraDia: 1.5 }] });
t('texto: secciones', ['RESUMEN DE PROMOCIONES', 'QUE PASO', 'POR QUE', 'QUE HACEMOS', 'QUE DECIDIMOS', 'NOTA DE LECTURA'].every(x => tx.includes(x)));
t('texto: sin NaN, undefined ni emojis', !/NaN|undefined|Infinity|[\u{1F000}-\u{1FFFF}]/u.test(tx), tx.slice(0, 200));
t('texto: vacío no revienta', !/NaN|undefined|Infinity/.test(RC.texto(RC.consolidar([], [], {}), {})));
console.log(`${ok} OK, ${mal} fallas`); process.exit(mal ? 1 : 0);
