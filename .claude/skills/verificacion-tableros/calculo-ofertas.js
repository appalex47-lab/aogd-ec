const RAIZ = require('path').resolve(__dirname, '../../..');
const O = require(RAIZ + '/herramientas/ofertas-calculo.js'); let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x ?? '')); };
const S = O.suma, ultima = '2026-12-08', primera = '2025-01-01';
// Venta diaria: SKU A 2 u/día a $100 (siempre); en oferta (desde 2026-11-20 al 2026-12-04, 15 días) 5 u/día a $70
const filas = []; for (let f = primera; f <= ultima; f = S(f, 1)) {
  const enO = f >= '2026-11-20' && f <= '2026-12-04'; filas.push({ sku: 'A', fecha: f, unidades: enO ? 5 : 2, venta: enO ? 350 : 200 });
  filas.push({ sku: 'A', fecha: f, unidades: 0, venta: 0 });  // otro canal
  filas.push({ sku: 'B', fecha: f, unidades: 1, venta: 50 });   // sin cambio
  if (f >= '2026-10-01') filas.push({ sku: 'N', fecha: f, unidades: 3, venta: 90 });  // SKU nuevo (sin año pasado)
}
const idx = O.indexar(filas), ctx = { idx, ultima, primera, eventos: [], otras: [] };
let m = O.medir({ id: 'x', sku: 'A', desde: '2026-11-20', hasta: '2026-12-04', descuento: 30 }, ctx);
t('dias=15', m.dias === 15); t('oferta 75 u', m.oferta.u === 75, m.oferta); t('previo 30 u (15 días previos)', m.previo.u === 30, m.previo);
t('subió +150%', Math.abs(m.dPrevio - 1.5) < 1e-9 && m.tono === 'bien' && m.veredicto === 'Subió', m.veredicto);
t('año pasado 30 u -> +150%', Math.abs(m.dAnio - 1.5) < 1e-9, m.dAnio);
t('precio medio 70 vs 100 = -30%', Math.abs(m.dPrecio + 0.3) < 1e-9, m.dPrecio);
t('sin alerta de precio (bajó 30%)', !m.alertas.some(a => a.includes('precio medio')), m.alertas);
t('mes pasado (oct) 62 u', m.mesPasado.u === 62 && m.mesPasado.v === 62 * 100, m.mesPasado);   // octubre 31 días a 2 u
t('mismo mes año pasado (nov-2025) 60 u', m.mesAnioPasado.u === 60, m.mesAnioPasado);
t('mes oferta nov: 1-30 nov = 19*2 + 11*5? ', m.mesOferta.u === 19 * 2 + 11 * 5, m.mesOferta);  // 1-19 nov a 2 u (19 días), 20-30 a 5 u (11 días)
t('terminada', m.enCurso === false && m.estado === 'ok');
// Sin cambio
m = O.medir({ id: 'y', sku: 'B', desde: '2026-11-20', hasta: '2026-12-04', descuento: 20 }, ctx); t('B sin cambio claro', m.veredicto === 'Sin cambio claro' && m.tono === 'neutro', m.veredicto);
t('B alerta precio no bajó (20% declarado, 0% real)', m.alertas.some(a => a.includes('precio medio')), m.alertas);
// SKU nuevo sin año pasado
m = O.medir({ id: 'n', sku: 'N', desde: '2026-11-20', hasta: '', descuento: 15 }, ctx); t('N sin año pasado', m.sinAnio === true && m.dAnio === null, [m.sinAnio, m.dAnio]); t('N en curso, 19 días', m.enCurso && m.dias === 19, m.dias);
// Pocos días / futura / fechas / base
t('pocos días', O.medir({ id: 'p', sku: 'A', desde: '2026-12-07', hasta: '', descuento: 20 }, ctx).estado === 'pocos');
t('futura', O.medir({ id: 'f', sku: 'A', desde: '2026-12-20', hasta: '', descuento: 20 }, ctx).estado === 'futura');
t('fechas inválidas', O.medir({ id: 'z', sku: 'A', desde: '2026-12-10', hasta: '2026-12-01', descuento: 20 }, ctx).estado === 'fechas');
t('sin base (SKU C sin ventas)', O.medir({ id: 'c', sku: 'C', desde: '2026-11-20', hasta: '2026-12-04', descuento: 20 }, ctx).estado === 'sinbase');
t('previo antes de datos = sin base', O.medir({ id: 'e', sku: 'A', desde: '2025-01-10', hasta: '2025-01-30', descuento: 20 }, ctx).estado === 'sinbase');
// Evento y traslape
m = O.medir({ id: 'ev', sku: 'A', desde: '2026-11-20', hasta: '2026-12-04', descuento: 30 }, { ...ctx, eventos: [{ nombre: 'Buen Fin', desde: '2026-11-25', hasta: '2026-11-28' }], otras: [{ id: 'o2', sku: 'A', desde: '2026-12-01', hasta: '2026-12-10' }] });
t('alerta evento + otra oferta', m.alertas.some(a => a.includes('Buen Fin')) && m.alertas.some(a => a.includes('otra oferta')), m.alertas);
m = O.medir({ id: 'ev2', sku: 'A', desde: '2026-11-20', hasta: '2026-12-04', descuento: 30 }, { ...ctx, eventos: [{ nombre: 'Black', desde: '2026-11-10', hasta: '2026-11-12' }] }); t('evento en base', m.alertas.some(a => a.includes('inflada')), m.alertas);
// Ventana de lectura
t('ventanaIni cubre año pasado', O.ventanaIni({ desde: '2026-11-20', hasta: '2026-12-04' }, ultima) <= '2025-11-21', O.ventanaIni({ desde: '2026-11-20', hasta: '2026-12-04' }, ultima));
// Resumen ponderado
const med = [{ of: { categoria: 'Vit', descuento: 30 }, m: O.medir({ id: 'x', sku: 'A', desde: '2026-11-20', hasta: '2026-12-04', descuento: 30 }, ctx) }, { of: { categoria: 'Vit', descuento: 5 }, m: O.medir({ id: 'y', sku: 'B', desde: '2026-11-20', hasta: '2026-12-04', descuento: 5 }, ctx) }];
const R = O.resumen(med); t('resumen n=2, uOferta=5+1', R.total.n === 2 && Math.abs(R.total.uOferta - 6) < 1e-9 && Math.abs(R.total.uPrevio - 3) < 1e-9, R.total); t('resumen +100% ponderado', Math.abs(R.total.pct - 1) < 1e-9);
t('tramos: 1–10 % y 21–30 %', R.tramos.map(x => x.k).join() === '1–10 %,21–30 %', R.tramos.map(x => x.k));
// Parser
const P = O.parsear('Producto\tSKU\tCategoría\t% descuento\tFecha de oferta\n"Vitamina C, 500 mg"\t7501\tVitaminas\t30%\t15/11/2026\nGel\t7502\tCuidado\t0.2\t2026-11-20\nMal\t\tX\t150\t31/02/2026\nGel2\t7502\tCuidado\t25\t2026-11-20\n');
t('parser: 2 válidas (dup reemplazada) y 1 error', P.filas.length === 2 && P.errores.length === 1 && P.avisos.filter(a => a.includes('misma fecha de oferta')).length === 1, [P.filas.length, P.errores, P.avisos]);
t('parser: coma dentro de comillas y fecha dd/mm', P.filas[0].producto === 'Vitamina C, 500 mg' && P.filas[0].desde === '2026-11-15' && P.filas[0].descuento === 30, P.filas[0]);
t('parser: 0.2 sin % = 20', O.parsear('SKU,Descuento,Fecha\nA,0.2,2026-11-01').filas[0].descuento === 20);
t('parser: ; y coma decimal', O.parsear('sku;descuento;fecha de oferta;fin\nA;12,5;01/11/2026;10/11/2026').filas[0].descuento === 12.5);
t('parser: serie Excel', O.parsear('sku,descuento,fecha\nA,10,46000').filas[0].desde === '2025-12-09' || console.log(O.parsear('sku,descuento,fecha\nA,10,46000').filas));
t('parser: falta columna', O.parsear('Producto,SKU\nA,1').errores[0].msg.includes('Faltan columnas'));
t('parser: id estable', O.parsear('sku,descuento,fecha\nA,10,2026-11-01').filas[0].id === O.idDe('A', '2026-11-01') && /^[A-Za-z0-9]{1,24}$/.test(O.idDe('A', '2026-11-01')));
t('parser: fin antes de inicio', O.parsear('sku,descuento,fecha,hasta\nA,10,2026-11-10,2026-11-01').errores.length === 1);

// --- Producto de poca rotación: 1 unidad cada 4 días (L, M, J: sólo días con f%4==0); en oferta (8 días) 3 u/día
const f2 = []; const des = '2026-12-01'; for (let f = primera; f <= ultima; f = S(f, 1)) { const n = O.dif(f, primera); const enO = f >= des; f2.push({ sku: 'LENTO', fecha: f, unidades: enO ? 3 : (n % 4 === 0 ? 1 : 0), venta: enO ? 180 : (n % 4 === 0 ? 100 : 0) }); f2.push({ sku: 'MUERTO', fecha: f, unidades: 0, venta: 0 }); f2.push({ sku: 'DEJO', fecha: f, unidades: f < des ? 1 : 0, venta: f < des ? 100 : 0 }); }
const ctx2 = { idx: O.indexar(f2), ultima, primera, eventos: [], otras: [] };
let L = O.medir({ id: 'l', sku: 'LENTO', desde: des, hasta: '', descuento: 20 }, ctx2);
t('poca rotación: 8 días previos tienen <5 u (sin base clásica)', O.total(ctx2.idx, 'LENTO', S(des, -8), S(des, -1)).u < 5);
t('base ampliada: estado ok y marcada', L.estado === 'ok' && L.baseAmpliada === true && L.baseDias === 28, L);
t('base ampliada: oferta 24 u en 8 días contra 7 u/28 días = ×3.43 (+243 %)', Math.abs(L.dPrevio - (24 / (7 * 8 / 28) - 1)) < 1e-9 && L.tono === 'bien' && /base 28 d/.test(L.veredicto), [L.dPrevio, L.veredicto]);
t('base ampliada: unidades por día antes = 7/28', Math.abs(L.porDia.previo - 0.25) < 1e-9, L.porDia);
t('base ampliada: avisa en alertas', L.alertas.some(a => a.includes('28 días previos')));
L = O.medir({ id: 'l', sku: 'LENTO', desde: des, hasta: '', descuento: 20 }, { ...ctx2, baseAmpliada: false });
t('con baseAmpliada=false vuelve a «Sin base suficiente»', L.estado === 'sinbase' && !L.baseAmpliada, L.estado);
const M = O.medir({ id: 'm', sku: 'MUERTO', desde: des, hasta: '', descuento: 20 }, ctx2);
t('producto muerto: sigue sin base y alerta de ceros que dice que tampoco vendía', M.estado === 'sinbase' && M.alertaCero && M.alertaCero.vendiaAntes === false && M.alertas.some(a => a.includes('muy baja rotación')), M);
const D = O.medir({ id: 'd', sku: 'DEJO', desde: des, hasta: '', descuento: 20 }, ctx2);
t('dejó de vender con la oferta: ok, bajó, alerta de ceros con vendía antes', D.estado === 'ok' && D.tono === 'mal' && D.alertaCero && D.alertaCero.vendiaAntes === true && D.alertas.some(a => a.includes('antes vendía')), D);
const corta = O.medir({ id: 'c', sku: 'MUERTO', desde: S(ultima, -3), hasta: '', descuento: 20 }, ctx2);
t('menos de 7 días sin ventas: no hay alerta de ceros', corta.alertaCero === null, corta.alertaCero);
// resumen con base ampliada: se suma en unidades por día
const R2 = O.resumen([{ of: { id: 'l', sku: 'LENTO', descuento: 20, categoria: 'X' }, m: O.medir({ id: 'l', sku: 'LENTO', desde: des, hasta: '', descuento: 20 }, ctx2) }]);
t('resumen: la oferta con base ampliada cuenta como medida y su cambio coincide', R2.total.medidas === 1 && Math.abs(R2.total.pct - (24 / 8) / 0.25 + 1) < 1e-9, R2.total);
t('ventanaIni llega 28 días antes', O.ventanaIni({ sku: 'A', desde: des, hasta: '' }, ultima) <= S(des, -28));

// --- Encabezado de fecha fin tolerante
for (const h of ['Fecha fin (opcional)', 'Fecha fin', 'Fecha final', 'Fecha término', 'Vigencia hasta', 'Fecha de fin de oferta', 'Fin de oferta', 'Hasta (opcional)', 'FIN']) { const q = O.parsear('Producto,SKU,Categoría,% descuento,Fecha de oferta,' + h + '\nA,1,C,10%,01/12/2026,15/12/2026'); t('fecha fin reconocida en «' + h + '»', q.filas[0] && q.filas[0].hasta === '2026-12-15', q); }
t('plantilla propia: «Fecha fin (opcional)» carga la fecha fin', O.parsear('Producto,SKU,Categoría,% descuento,Fecha de oferta,Fecha fin (opcional)\nA,1,C,10%,01/12/2026,15/12/2026').filas[0].hasta === '2026-12-15');
t('sin columna de fin: avisa que quedan abiertas', O.parsear('Producto,SKU,Categoría,% descuento,Fecha de oferta\nA,1,C,10%,01/12/2026').avisos.some(a => a.includes('No encontré una columna de fecha fin')));
t('columnas ignoradas se avisan', O.parsear('Producto,SKU,Categoría,% descuento,Fecha de oferta,Fecha fin,Comentarios\nA,1,C,10%,01/12/2026,,x').avisos.some(a => a.includes('Columnas que no se usan: Comentarios')));
t('«Fecha de inicio» sigue siendo la fecha de oferta', O.parsear('Producto,SKU,Categoría,% descuento,Fecha de inicio,Fecha final\nA,1,C,10%,01/12/2026,15/12/2026').filas[0].desde === '2026-12-01');
console.log(`${ok} OK, ${mal} fallas`);
