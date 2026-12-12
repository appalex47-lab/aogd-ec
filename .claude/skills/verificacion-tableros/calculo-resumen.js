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
// Fotos semanales
t('lunesDe: cualquier día cae en su lunes', RC.lunesDe('2026-12-07') === '2026-12-07' && RC.lunesDe('2026-12-13') === '2026-12-07' && RC.lunesDe('2026-12-14') === '2026-12-14' && RC.lunesDe('2027-01-01') === '2026-12-28');
const F0 = RC.foto(RC.consolidar(med, [], {})), CAMPOS = ['of_pct', 'of_extra_dia', 'of_extra_venta', 'of_total', 'of_medidas', 'of_subieron', 'of_bajaron', 'of_cobertura', 'of_revisar', 'of_dias', 'ban_pct', 'ban_incremento', 'ban_medidas'];
t('foto: solo los 13 campos del Worker, todos número o null', Object.keys(F0).sort().join() === [...CAMPOS].sort().join() && Object.values(F0).every(v => v === null || (typeof v === 'number' && isFinite(v))), F0);
t('foto: cobertura en porcentaje (0–100)', F0.of_cobertura === null || (F0.of_cobertura >= 0 && F0.of_cobertura <= 100), F0.of_cobertura);
t('foto: coincide con el consolidado', F0.of_medidas === RC.consolidar(med, [], {}).ofertas.medidas && F0.of_total === RC.consolidar(med, [], {}).ofertas.total);
t('hayFoto: con ofertas medidas sí; vacío no', RC.hayFoto(RC.consolidar(med, [], {})) === (F0.of_medidas > 0) && RC.hayFoto(RC.consolidar([], [], {})) === false);
t('foto: vacío no revienta ni da NaN', !/NaN|undefined|Infinity/.test(JSON.stringify(RC.foto(RC.consolidar([], [], {})))));
const fx = (semana, pct, extra) => ({ semana, datos: { ...F0, of_pct: pct, of_extra_dia: extra } });
const TD = RC.tendencia([fx('2026-12-07', 0.20, 50), fx('2026-11-23', 0.05, 10), fx('2026-11-30', null, null), fx('2026-12-14', 0.22, 60)], 8);
t('tendencia: la más reciente primero', TD.map(r => r.semana).join() === '2026-12-14,2026-12-07,2026-11-30,2026-11-23', TD.map(r => r.semana));
t('tendencia: cambio en pp contra la semana anterior; sin dato anterior = null', TD[0].dPp === 2 && TD[0].dExtra === 10 && TD[1].dPp === null && TD[2].dPp === null && TD[3].dPp === null, TD.map(r => [r.dPp, r.dExtra]));
t('tendencia: respeta el máximo de filas', RC.tendencia([fx('2026-12-07', 1, 1), fx('2026-12-14', 2, 2), fx('2026-12-21', 3, 3)], 2).length === 2 && RC.tendencia([], 8).length === 0);
// Integridad de los datos de venta
const dd = (desde, hasta, canales) => { const o = {}; for (let f = desde; f <= hasta; f = OC.suma(f, 1)) canales.forEach(c => { o[c + '|' + f] = { venta: 1 }; }); return o; };
const I1 = RC.integridad(dd('2026-06-01', '2026-06-29', ['Web', 'App']), '2026-06-29', '2026-06-30');
t('integridad: completo y con un día de atraso = al día', I1.hayDatos && I1.alDia && I1.total === 0 && I1.atraso === 1, I1);
const dx = dd('2026-06-01', '2026-06-29', ['Web', 'App']); delete dx['App|2026-06-20']; delete dx['App|2026-06-21']; delete dx['Web|2026-06-10'];
const I2 = RC.integridad(dx, '2026-06-29', '2026-07-05');
t('integridad: cuenta por canal los días sin dato y el atraso', !I2.alDia && I2.faltan.App.join() === '2026-06-20,2026-06-21' && I2.faltan.Web.join() === '2026-06-10' && I2.total === 3 && I2.atraso === 6, I2);
t('integridad: solo mira la ventana de 28 días que termina en la última venta', RC.integridad(Object.assign(dd('2026-06-02', '2026-06-29', ['Web', 'App'])), '2026-06-29', '2026-06-29').total === 0 && RC.integridad(dd('2026-06-03', '2026-06-29', ['Web', 'App']), '2026-06-29', '2026-06-29').total === 2);
t('integridad: sin datos no revienta', RC.integridad({}, null, '2026-06-30').hayDatos === false);
t('integridad: cruza fin de mes y de año sin errores', RC.integridad(dd('2026-12-05', '2027-01-02', ['Web', 'App']), '2027-01-02', '2027-01-03').alDia === true);
console.log(`${ok} OK, ${mal} fallas`); process.exit(mal ? 1 : 0);
