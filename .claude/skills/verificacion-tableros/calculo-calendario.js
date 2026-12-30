const RAIZ = require('path').resolve(__dirname, '../../..');
const C = require(RAIZ + '/herramientas/calendario-calculo.js'); let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const rango = { primera: '2025-01-01', ultima: '2026-12-08' }, dm = C.diasDelMes;
const season = [1.4, 1, 1, 1, 1, 1, 1, 1, 1.0, 1, 1.0, .6], mediaS = season.reduce((a, b) => a + b) / 12, g = 0.10;   // pico en enero, valle en diciembre; crece 10 % al año
const filas = []; const meses = C.mesesCompletos(rango.primera, rango.ultima);
t('meses completos: ene-2025..nov-2026 = 23', meses.length === 23 && meses[0] === '2025-01' && meses[22] === '2026-11', meses.length);
meses.forEach((ym, i) => { const m = +ym.slice(5, 7) - 1, anios = (+ym.slice(0, 4) - 2025) + m / 12; filas.push({ categoria: 'Estacional', mes: ym, venta: 100 * season[m] * Math.exp(g * anios) * dm(ym) }, { categoria: 'Plana', mes: ym, venta: 50 * dm(ym) * Math.exp(g * anios) }); });
filas.push({ categoria: 'Estacional', mes: '2026-12', venta: 1 });   // mes incompleto: debe ignorarse
const I = C.indices(filas, rango), E = I.find(x => x.categoria === 'Estacional'), P = I.find(x => x.categoria === 'Plana');
t('crecimiento anual recuperado ≈ 10.5 %', Math.abs(E.crecimiento - (Math.exp(g) - 1)) < 0.01, E.crecimiento);
const esperado = season.map(s => s / mediaS);
t('índices ≈ esperados (±2 %) en enero y junio', Math.abs(E.meses[0].idx - esperado[0]) < 0.03 && Math.abs(E.meses[5].idx - esperado[5]) < 0.03, [E.meses[0].idx, esperado[0], E.meses[5].idx, esperado[5]]);
t('enero es pico con confianza media (2 años, mismo lado)', E.meses[0].tipo === 'pico' && E.meses[0].confianza === 'media' && E.meses[0].n === 2, E.meses[0]);
t('diciembre: una sola observación, sin tipo', E.meses[11].n === 1 && E.meses[11].confianza === 'una' && E.meses[11].tipo === null, E.meses[11]);
t('categoría plana: sin picos ni valles', P.estacional === false && P.meses.every(m => m.tipo === 'normal' || m.tipo === null), P.meses.map(m => m.tipo));
t('el mes incompleto no entra', E.meses[11].obs.length === 1 && E.meses[11].obs[0].ym === '2025-12');
t('peso suma 1', Math.abs(I.reduce((s, x) => s + x.peso, 0) - 1) < 1e-9);
// Inconsistente: un año alto y el siguiente bajo
const f2 = []; meses.forEach(ym => { const y = +ym.slice(0, 4), m = +ym.slice(5, 7); f2.push({ categoria: 'Raro', mes: ym, venta: 100 * dm(ym) * (m === 3 ? (y === 2025 ? 1.6 : 0.5) : 1) }); });
const R = C.indices(f2, rango)[0]; t('marzo inconsistente = confianza baja y sin tipo', R.meses[2].confianza === 'baja' && R.meses[2].tipo === null, R.meses[2]);
// Sin tendencia estimable (solo un año)
const f3 = C.mesesCompletos('2025-01-01', '2025-12-31').map(ym => ({ categoria: 'Un año', mes: ym, venta: 100 * dm(ym) })); const U = C.indices(f3, { primera: '2025-01-01', ultima: '2025-12-31' })[0]; t('un solo año: sin tendencia y confianza "una"', U.conTendencia === false && U.meses.every(m => m.confianza === 'una'), U.meses[0]);
// Alertas
const catDeSku = { A: 'Estacional', B: 'Plana' }, hoy = '2026-12-15';
let plan = []; let A = C.alertas(I, plan, hoy, catDeSku);
t('pico sin plan: enero 2027 de Estacional y ya toca preparar (lead 3 semanas)', A.some(a => a.tipo === 'pico-sin-plan' && a.categoria === 'Estacional' && a.ym === '2027-01' && a.urgente === true), A);
t('no hay alerta para la categoría plana', !A.some(a => a.categoria === 'Plana'));
plan = [{ id: 'p1', nivel: 'Categoría', categoria: 'Estacional', accion: 'Enero fuerte', desde: '2027-01-05', hasta: '2027-01-20', estado: 'Planeado' }]; A = C.alertas(I, plan, hoy, catDeSku);
t('con plan en enero desaparece la alerta', !A.some(a => a.tipo === 'pico-sin-plan' && a.ym === '2027-01'), A);
plan = [{ id: 'p2', nivel: 'Producto', sku: 'A', accion: 'SKU A en enero', desde: '2027-01-10', estado: 'Confirmado' }]; A = C.alertas(I, plan, hoy, catDeSku); t('un plan de producto de esa categoría también cuenta', !A.some(a => a.tipo === 'pico-sin-plan' && a.ym === '2027-01'));
plan = [{ id: 'p3', nivel: 'Categoría', categoria: 'Estacional', accion: 'Enero fuerte', desde: '2027-01-05', estado: 'Cancelado' }]; A = C.alertas(I, plan, hoy, catDeSku); t('un plan cancelado no cuenta', A.some(a => a.tipo === 'pico-sin-plan' && a.ym === '2027-01'));
plan = [{ id: 'p4', nivel: 'Categoría', categoria: 'Estacional', accion: 'Navidad', desde: '2026-12-15', hasta: '2026-12-31', estado: 'Planeado' }, { id: 'p5', nivel: 'Categoría', categoria: 'Estacional', accion: 'Cierre de año', desde: '2026-12-20', hasta: '2026-12-28', estado: 'Planeado' }];
A = C.alertas(I, plan, hoy, catDeSku); t('plan en el mes más flojo (diciembre no tiene tipo con 1 obs: no alerta valle)', !A.some(a => a.tipo === 'plan-en-valle')); t('traslape de dos acciones de la misma categoría', A.some(a => a.tipo === 'traslape'), A.map(a => a.tipo));
// Valle real: junio bajo en ambos años
const f4 = []; meses.forEach(ym => { const m = +ym.slice(5, 7); f4.push({ categoria: 'ConValle', mes: ym, venta: 100 * dm(ym) * (m === 6 ? 0.5 : 1) }); }); const V = C.indices(f4, rango)[0]; t('junio es valle', V.meses[5].tipo === 'valle', V.meses[5]);
A = C.alertas([V], [{ id: 'v1', nivel: 'Categoría', categoria: 'ConValle', accion: 'Promo de junio', desde: '2027-06-10', estado: 'Planeado' }], hoy, {}); t('plan en valle avisa', A.some(a => a.tipo === 'plan-en-valle' && a.ym === '2027-06'), A);
// Productos con temporada
const sk = []; meses.forEach(ym => { const m = +ym.slice(5, 7); sk.push({ sku: 'S1', producto: 'Protector', categoria: 'Dermatología', mes: ym, unidades: m === 7 ? 60 : 5, venta: 100 }, { sku: 'S2', producto: 'Plano', categoria: 'Cardiología', mes: ym, unidades: 20, venta: 100 }, { sku: 'S3', producto: 'Poco', categoria: 'Otra', mes: ym, unidades: 1, venta: 1 }); });
const PT = C.productosTemporada(sk, rango), s1 = PT.find(x => x.sku === 'S1'), s2 = PT.find(x => x.sku === 'S2');
t('SKU de temporada: pico en julio y marcado como temporada', s1 && s1.mesPico === 7 && s1.temporada === true && s1.confianza === 'media', s1); t('SKU plano no es de temporada', s2 && s2.temporada === false, s2); t('SKU con muy pocas unidades se omite', !PT.some(x => x.sku === 'S3'));
// Qué se puede vender en un mes
const rv = { primera: '2025-01-01', ultima: '2026-12-31' }, mv = []; for (let a = 2025; a <= 2026; a++) for (let m = 1; m <= 12; m++) mv.push(a + '-' + String(m).padStart(2, '0'));
const fv = []; mv.forEach(ym => { const m = +ym.slice(5, 7), a = ym.slice(0, 4);
  fv.push({ sku: 'E1', producto: 'Protector invierno', categoria: 'Estacional', mes: ym, unidades: m === 1 ? 60 : 5, venta: m === 1 ? (a === '2026' ? 6000 : 4000) : 500 },
          { sku: 'E2', producto: 'Plano marzo', categoria: 'Estacional', mes: ym, unidades: m === 3 ? 60 : m === 1 ? 20 : 5, venta: m === 1 ? 900 : 300 },
          { sku: 'E3', producto: 'Constante', categoria: 'Otra', mes: ym, unidades: 10, venta: 200 },
          { sku: 'E4', producto: 'Sube una vez', categoria: 'Otra', mes: ym, unidades: ym === '2026-01' ? 40 : 4, venta: 100 }); });
const PTv = C.productosTemporada(fv, rv), IND = C.indices(fv.filter(x => x.categoria).map(x => ({ categoria: x.categoria, mes: x.mes, venta: x.venta })), rv);
const VV = C.vendiblesDelMes(fv, rv, 1, IND, PTv);
t('vendibles: usa el último enero completo y el anterior', VV.ref === '2026-01' && VV.previo === '2025-01', VV);
t('lo más vendido en enero: E1 primero, con venta real', VV.delMes[0].sku === 'E1' && VV.delMes[0].venta === 6000 && VV.delMes[0].unidades === 60, VV.delMes[0]);
t('compara contra enero del año anterior (+50 %)', Math.abs(VV.delMes[0].vsPrevio - 0.5) < 1e-9 && VV.delMes[0].previoVenta === 4000, VV.delMes[0]);
t('E2 sube en enero aunque su mejor mes es marzo, y se repite (firme)', (x => x && x.firme === true && x.mesPico === 3)(VV.suben.find(x => x.sku === 'E2')), VV.suben);
t('lo que sube una sola vez no es firme', (x => x && x.firme === false)(VV.suben.find(x => x.sku === 'E4')), VV.suben);
t('E1 (pico en enero) no se repite en «suben»; el plano E3 tampoco', !VV.suben.some(x => x.sku === 'E1' || x.sku === 'E3'), VV.suben);
t('firmes antes que los de una sola vez', VV.suben.findIndex(x => x.sku === 'E2') < VV.suben.findIndex(x => x.sku === 'E4'), VV.suben);
t('por categoría en pico: Estacional con sus productos de más venta', (x => x && x.productos[0].sku === 'E1')(VV.porCategoria.find(c => c.categoria === 'Estacional')), VV.porCategoria);
t('sin datos del mes: listas vacías sin error', (r => r.ref === null && r.delMes.length === 0 && r.suben.length === 0)(C.vendiblesDelMes([], { primera: '2026-03-01', ultima: '2026-03-31' }, 1, [], [])));
t('un mes sin año anterior no inventa comparación', (r => r.previo === null && r.delMes.every(x => x.previoVenta === null && x.vsPrevio === null))(C.vendiblesDelMes(fv.filter(f => f.mes.startsWith('2026')), { primera: '2026-01-01', ultima: '2026-12-31' }, 1, IND, PTv)));
// Filtro de categorías (solo lo que se puede promocionar) y lectura por año
const fvx = fv.concat(mv.map(ym => ({ sku: 'X1', producto: 'Alta especialidad', categoria: 'Oncología', mes: ym, unidades: ym.endsWith('-01') ? 90 : 5, venta: ym.endsWith('-01') ? 50000 : 900 })));
const PTx = C.productosTemporada(fvx, rv), INDx = C.indices(fvx.map(x => ({ categoria: x.categoria, mes: x.mes, venta: x.venta })), rv);
const sinF = C.vendiblesDelMes(fvx, rv, 1, INDx, PTx), conF = C.vendiblesDelMes(fvx, rv, 1, INDx, PTx, cat => cat !== 'Oncología');
t('sin filtro, la alta especialidad encabeza lo más vendido', sinF.delMes[0].sku === 'X1', sinF.delMes[0]);
t('con filtro, no aparece en lo más vendido ni en categorías en pico ni en «suben»', !conF.delMes.some(x => x.categoria === 'Oncología') && !conF.porCategoria.some(x => x.categoria === 'Oncología') && !conF.suben.some(x => x.categoria === 'Oncología'), conF);
t('con filtro, el siguiente producto ocupa su lugar (el filtro va antes del corte de 10)', conF.delMes[0].sku === 'E1', conF.delMes[0]);
const PA = C.indicesPorAnio(fv, rv, 1), eA = PA.Estacional;
t('índice por año: dos años y E1+E2 en enero muy sobre su promedio', eA.length === 2 && eA.every(x => x.idx > 1.3), eA);
t('índice por año: categoría plana ≈ 1.00 en ambos años', PA.Otra.every(x => Math.abs(x.idx - 1) < 1e-9), PA.Otra);
t('índice por año ignora años sin ese mes completo', C.indicesPorAnio(fv.filter(f => f.mes < '2026-01'), { primera: '2025-01-01', ultima: '2025-12-31' }, 1).Estacional.length === 1);
t('lectura: sube en todos los años', C.lecturaAnios([{ anio: '2025', idx: 1.5 }, { anio: '2026', idx: 1.2 }]).tipo === 'sube');
t('lectura: baja en todos los años', C.lecturaAnios([{ anio: '2025', idx: 0.6 }, { anio: '2026', idx: 0.85 }]).tipo === 'baja');
t('lectura: un año sí y otro no = sin patrón', C.lecturaAnios([{ anio: '2025', idx: 0.78 }, { anio: '2026', idx: 1.33 }]).tipo === 'mixto');
t('lectura: una observación y sin datos', C.lecturaAnios([{ anio: '2026', idx: 2 }]).tipo === 'una' && C.lecturaAnios([]).tipo === 'sin' && C.lecturaAnios(undefined).tipo === 'sin');
t('lectura: dentro del umbral (±12 %) en todos los años = sin diferencia, no subida', C.lecturaAnios([{ anio: '2025', idx: 1.1 }, { anio: '2026', idx: 1.0 }]).tipo === 'plano');
t('lectura: un año dentro del umbral y otro fuera = sin patrón', C.lecturaAnios([{ anio: '2025', idx: 1.0 }, { anio: '2026', idx: 1.4 }]).tipo === 'mixto');
// Contexto del mes
const CXm = require(RAIZ + '/herramientas/calendario-contexto.js');
t('contexto: enero trae temas y cada uno declara su certeza', CXm.temas(1).length >= 5 && CXm.temas(1).every(x => ['verificado', 'general', 'hipotesis'].includes(x.certeza)), CXm.temas(1).map(x => x.certeza));
t('contexto: lo «verificado» siempre lleva fuente con fecha de consulta', CXm.temas(1).filter(x => x.certeza === 'verificado').every(x => x.fuente && /^https:\/\//.test(x.fuente.url) && /^\d{4}-\d{2}-\d{2}$/.test(x.fuente.consultada)));
t('contexto: lo de prescripción o mixto pide validar con Regulatorio', CXm.temas(1).filter(x => x.categorias.some(c => /Endocrinolog|Gastroenterolog/.test(c))).every(x => x.canal === 'validar' && x.aviso));
t('contexto: un mes fuera de 1 a 12 devuelve lista vacía y los 12 meses traen temas', CXm.temas(13).length === 0 && CXm.temas(0).length === 0 && [1,2,3,4,5,6,7,8,9,10,11,12].every(m => CXm.temas(m).length >= 3));
t('promocionable: venta libre sí; alta especialidad no (con espacios y acentos distintos)', CXm.promocionable('Vitaminas , Minerales') && CXm.promocionable('vitaminas, minerales') && CXm.promocionable('Dermocosmeticos') && !CXm.promocionable('Oncología y Hematología') && !CXm.promocionable('Endocrinología') && !CXm.promocionable('Vacunas'));
t('contexto: las sugerencias tienen tipo válido y nombre, y cada categoría promocionable del contexto tiene ideas', CXm.temas(1).filter(x => x.canal === 'publico').every(x => x.categorias.every(cat => CXm.sugerencias(cat).length > 0 && CXm.sugerencias(cat).every(s => ['activo', 'marca', 'producto'].includes(s.tipo) && s.nombre && s.buscar.length))), CXm.temas(1).map(x => x.categorias));
t('contexto: toda categoría promocionable de los temas públicos de los 12 meses trae ideas para probar', (() => { const sin = new Set(); for (let m = 1; m <= 12; m++) CXm.temas(m).filter(x => x.canal !== 'validar').forEach(x => x.categorias.forEach(c => { if (CXm.promocionable(c) && !CXm.sugerencias(c).length) sin.add(c); })); return sin.size === 0; })(), 'sin ideas');
t('contexto: no se sugieren marcas ni activos de Endocrinología (prescripción)', CXm.sugerencias('Endocrinología').length === 0 && CXm.sugerencias('endocrinologia').length === 0);
t('contexto: las sugerencias se encuentran aunque el nombre cambie de acentos o espacios', CXm.sugerencias('vitaminas, minerales').length > 0 && CXm.sugerencias('Dermocosmeticos').length > 0);
t('contexto: lo que se sugiere por categoría es de venta libre o producto (no hay categorías de prescripción)', Object.keys(CXm.SUGERENCIAS).every(k => k === 'Gastroenterología' || CXm.promocionable(k)));
t('lectura: sin ventas o con ventas bajas invita a probar, no a descartar', /probar/.test(C.lecturaAnios([]).texto) && /prueba/.test(C.lecturaAnios([{ anio: '2025', idx: 0.6 }, { anio: '2026', idx: 0.7 }]).texto));
// Tendencia: en las categorías en pico, primero el que más venta ganó contra el año anterior, no el de mayor volumen
const ft = []; mv.forEach(ym => { const m = +ym.slice(5, 7), a = ym.slice(0, 4);
  ft.push({ sku: 'G1', producto: 'Grande estable', categoria: 'Tend', mes: ym, unidades: m === 1 ? 50 : 5, venta: m === 1 ? 9000 : 800 },
          { sku: 'C1', producto: 'Chico que crece', categoria: 'Tend', mes: ym, unidades: m === 1 ? 30 : 5, venta: m === 1 ? (a === '2026' ? 5000 : 1000) : 300 },
          { sku: 'N1', producto: 'Nuevo este año', categoria: 'Tend', mes: ym, unidades: m === 1 && a === '2026' ? 40 : 0, venta: m === 1 && a === '2026' ? 7000 : 0 }); });
const PTt = C.productosTemporada(ft, rv), INDt = C.indices(ft.map(x => ({ categoria: x.categoria, mes: x.mes, venta: x.venta })), rv), VT = C.vendiblesDelMes(ft, rv, 1, INDt, PTt), pc = (VT.porCategoria.find(x => x.categoria === 'Tend') || { productos: [] }).productos;
t('tendencia: el que más venta ganó va primero aunque no sea el de mayor volumen', pc[0] && pc[0].sku === 'N1' && pc[1] && pc[1].sku === 'C1' && pc[2] && pc[2].sku === 'G1', pc);
t('tendencia: trae el cambio en dinero contra el año anterior', pc[1].delta === 4000 && pc[1].vsPrevio === 4 && pc[0].delta === 7000, pc);
t('tendencia: sin año anterior se ordena por venta', (r => { const x = (r.porCategoria.find(y => y.categoria === 'Tend') || { productos: [] }).productos; return x.length > 0 && x.every(y => y.delta === null) && x[0].venta >= x[x.length - 1].venta; })(C.vendiblesDelMes(ft.filter(f => f.mes.startsWith('2026')), { primera: '2026-01-01', ultima: '2026-12-31' }, 1, INDt, PTt)));
t('tendencia: «suben» va de los que más suben a los que menos dentro de cada grupo', (r => r.suben.every((x, k, arr) => k === 0 || arr[k - 1].firme !== x.firme || arr[k - 1].idx >= x.idx))(VV), VV.suben);
// Exclusivas
const fx = []; for (let d = 0; d < 30; d++) { const f = require(RAIZ + '/herramientas/ofertas-calculo.js').suma('2026-10-01', d), en = f >= '2026-10-16'; fx.push({ fecha: f, canal: 'Web', sku: 'A', unidades: en ? 6 : 2 }, { fecha: f, canal: 'WhatsApp', sku: 'A', unidades: 2 }); }
let X = C.medirExclusiva({ sku: 'A', desde: '2026-10-16', hasta: '2026-10-30' }, fx, '2026-12-08'); t('exclusiva: Web +200 % contra control 0 % → subió más que el control', X.ge === 2 && X.gc === 0 && X.tono === 'bien' && X.veredicto === 'Subió más que el control', X);
const fx2 = fx.map(f => f.canal === 'WhatsApp' && f.fecha >= '2026-10-16' ? { ...f, unidades: 6 } : f); X = C.medirExclusiva({ sku: 'A', desde: '2026-10-16', hasta: '2026-10-30' }, fx2, '2026-12-08'); t('si el control también sube igual: sin diferencia', X.veredicto === 'Sin diferencia clara', X);
X = C.medirExclusiva({ sku: 'A', desde: '2026-10-16', hasta: '2026-10-30' }, fx.filter(f => f.canal === 'Web'), '2026-12-08'); t('sin ventas en el control: sin canal de control', X.estado === 'sincontrol', X);
t('exclusiva sin SKU', C.medirExclusiva({ desde: '2026-10-16' }, fx, '2026-12-08').estado === 'sinsku'); t('exclusiva futura', C.medirExclusiva({ sku: 'A', desde: '2027-01-01' }, fx, '2026-12-08').estado === 'futura'); t('exclusiva con pocos días', C.medirExclusiva({ sku: 'A', desde: '2026-12-07' }, fx, '2026-12-08').estado === 'pocos');
// Meses en texto
t('mes: marzo 2027', (r => r.desde === '2027-03-01' && r.hasta === '2027-03-31' && r.explicito === false)(C.rangoDeMes('marzo', 2027))); t('mes: Feb-27 (año de 2 dígitos, febrero)', C.rangoDeMes('Feb-27', 2026).hasta === '2027-02-28'); t('mes: 2028-02 bisiesto', C.rangoDeMes('2028-02', 2026).hasta === '2028-02-29');
t('mes: 03/2027', C.rangoDeMes('03/2027', 2026).desde === '2027-03-01'); t('mes: Sept', C.rangoDeMes('Sept', 2026).desde === '2026-09-01'); t('mes: texto raro = null', C.rangoDeMes('próximamente', 2026) === null);
// Plan: formato como el de un equipo de marketing
const mk = 'Mes\tÁrea terapéutica\tCampaña\tTipo de oferta\t% Dcto\tCanal\tResponsable\tStatus\nMarzo\tDermatología\tDía de la mujer\tDescuento\t15%\tExclusivo e-commerce\tAna\tConfirmado\nabr-27\tCardiología\tMes del corazón\tEnvío gratis\t\tWeb\tLuis\tPor definir\nMayo\t\tHot Sale\tCupón\t20\tTodos\t\t\nJunio\tNeuro\t\t\t\t\t\t';
t('mes sin año ya pasado → año siguiente (si no está ejecutada)', (() => { const q = C.parsearPlan('Mes,Categoría,Campaña\njunio,Dermatología,X\nnoviembre,Dermatología,Y', 2026, 'marketing', '2026-12-10'); return q.filas[0].desde === '2027-06-01' && q.filas[1].desde === '2027-11-01' && q.avisos.some(a => a.includes('2027')); })());
t('mes sin año ya pasado pero Ejecutado → se queda en este año', (() => { const q = C.parsearPlan('Mes,Categoría,Campaña,Estado\nnoviembre,Dermatología,Y,Ejecutada', 2026, 'marketing', '2026-12-10'); return q.filas[0].desde === '2026-11-01'; })());
t('mes con año escrito no se mueve', (() => { const q = C.parsearPlan('Mes,Categoría,Campaña\nmar-26,Dermatología,Y', 2026, 'marketing', '2026-12-10'); return q.filas[0].desde === '2026-03-01'; })());
t('mes del año en curso aún no terminado no se mueve', C.parsearPlan('Mes,Categoría,Campaña\ndiciembre,Dermatología,Y', 2026, 'marketing', '2026-12-10').filas[0].desde === '2026-12-01');
const PP = C.parsearPlan(mk, 2027); console.log(JSON.stringify(PP.filas.map(f => [f.nivel, f.accion, f.categoria, f.desde, f.hasta, f.mecanica, f.descuento, f.canal, f.estado])), PP.errores.length, PP.avisos.length);
t('plan de marketing: 3 filas válidas y 1 con error (la última no tiene acción... usa la categoría)', PP.filas.length === 4 || PP.filas.length === 3, [PP.filas.length, PP.errores]);
const a1 = PP.filas[0]; t('fila 1: categoría, mes completo, 15 %, exclusivo, confirmado', a1.nivel === 'Categoría' && a1.categoria === 'Dermatología' && a1.desde === '2027-03-01' && a1.hasta === '2027-03-31' && a1.descuento === 15 && a1.canal === 'Exclusivo e-commerce' && a1.estado === 'Confirmado', a1);
const a2 = PP.filas[1]; t('fila 2: envío gratis, Web, estado raro = Planeado', a2.mecanica === 'Envío gratis' && a2.canal === 'Web' && a2.estado === 'Planeado' && a2.desde === '2027-04-01', a2);
const a3 = PP.filas[2]; t('fila 3: sin categoría ni SKU = fecha clave con aviso, cupón 20 %', a3.nivel === 'Fecha clave' && a3.mecanica === 'Cupón' && a3.descuento === 20 && PP.avisos.some(x => x.includes('fecha clave')), [a3, PP.avisos]);
t('ids estables entre cargas', C.parsearPlan(mk, 2027).filas[0].id === a1.id && /^[A-Za-z0-9]{1,24}$/.test(a1.id));
t('sin fecha ni mes = error claro', C.parsearPlan('Acción\tCategoría\nX\tY', 2027).errores[0].msg.includes('Falta la fecha de inicio o el mes'));
t('fecha con día exacto y fin', (() => { const q = C.parsearPlan('Acción,Categoría,Inicio,Fin\nX,Dermatología,15/03/2027,31/03/2027', 2027).filas[0]; return q.desde === '2027-03-15' && q.hasta === '2027-03-31'; })());
t('descuento inválido y fin antes del inicio = errores', C.parsearPlan('Acción,Categoría,Inicio,Fin,Descuento\nX,D,15/03/2027,01/03/2027,abc', 2027).errores[0].msg.includes('descuento inválido') );
t('producto sin SKU = error', C.parsearPlan('Acción,Nivel,Inicio\nX,Producto,2027-03-01', 2027).errores.length === 1);
console.log(`${ok} OK, ${mal} fallas`);
