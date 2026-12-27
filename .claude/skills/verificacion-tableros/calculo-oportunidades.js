// Cálculo del mapa de oportunidades de Demanda: tipos, precedencia, pesos y que no se cuente dos veces.
const RAIZ = require('path').resolve(__dirname, '../../..'); const O = require(RAIZ + '/herramientas/demanda-oportunidades.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x ?? '')); };
// 25 productos «normales» con 5 % de conversión; el resto de casos se agrega encima
const prod = [], ga4 = [];
for (let i = 0; i < 25; i++) { prod.push({ sku: 'N' + i, n: 'Normal ' + i, cat: 'X', uAct: 10, uPrev: 10, vAct: 1000, vPrev: 1000 }); ga4.push({ sku: 'N' + i, n: 'Normal ' + i, visAct: 400, visPrev: 400, compAct: 20 }); }
prod.push({ sku: 'ABA', n: 'Se niega', cat: 'X', uAct: 5, uPrev: 8, vAct: 500, vPrev: 800 }, { sku: 'SEO', n: 'Pierde en Google', cat: 'X', uAct: 20, uPrev: 20, vAct: 4000, vPrev: 4000 }, { sku: 'INT', n: 'Lo ven y no compran', cat: 'X', uAct: 3, uPrev: 3, vAct: 600, vPrev: 600 }, { sku: 'AMB', n: 'Ambos', cat: 'X', uAct: 2, uPrev: 2, vAct: 200, vPrev: 200 }, { sku: 'POCO', n: 'Pocas vistas', cat: 'X', uAct: 0, uPrev: 0, vAct: 0, vPrev: 0 });
ga4.push({ sku: 'SEO', visAct: 600, visPrev: 500, compAct: 36 }, { sku: 'INT', visAct: 1000, visPrev: 800, compAct: 5 }, { sku: 'ABA', visAct: 500, visPrev: 400, compAct: 20 }, { sku: 'AMB', visAct: 900, visPrev: 900, compAct: 2 }, { sku: 'POCO', visAct: 20, visPrev: 20, compAct: 0 });
const seo = { hayDatos: true, conCruce: true, filas: [
  { consulta: 'crema x', grupo: 'ya', cruce: 'ok', skus: ['SEO'], perdidos: 30, impr: 900, clics: 40 },
  { consulta: 'abasto y', grupo: 'abasto', cruce: 'ok', skus: ['ABA'], perdidos: 12, impr: 500, clics: 10 },
  { consulta: 'general', grupo: 'ya', cruce: 'amplia', skus: ['N1', 'N2'], perdidos: 99, impr: 9000, clics: 100 },
  { consulta: 'dos productos', grupo: 'ya', cruce: 'ok', skus: ['AMB', 'N3'], perdidos: 10, impr: 400, clics: 8 },
  { consulta: 'nada', grupo: 'defender', cruce: 'ok', skus: ['N4'], perdidos: 50, impr: 100, clics: 5 }] };
const neg = [{ sku: 'ABA', n: 'Se niega', pri: 'a', sem: 9, aCubrir: 8, moCub: 3000, pzSem: 28 }, { sku: 'AMB', n: 'Ambos', pri: 'm', sem: 4, aCubrir: 0, moCub: 0, pzSem: 2 }];
const A = O.analizar({ seo, prod, ga4, neg, semanas: 4 });
const f = s => A.filas.find(x => x.sku === s);
t('Primero Abasto: producto con negados altos, dinero real = monto por cubrir', f('ABA') && f('ABA').tipo === 'abasto' && f('ABA').dinero === 3000 && /no empujar SEO|Se niega/.test(f('ABA').por), f('ABA'));
t('Capitalizar ya: clics perdidos × conversión × ticket (estimado)', f('SEO') && f('SEO').tipo === 'capitalizar' && Math.abs(f('SEO').dinero - 30 * (36 / 600) * 200) < 1e-9, f('SEO'));
t('Interés sin compra: vistas × diferencia de conversión × ticket entre semanas (proyectado)', f('INT') && f('INT').tipo === 'interes' && Math.abs(f('INT').dinero - 1000 * (0.05 - 0.005) * 200 / 4) < 1e-9, [f('INT'), A.baseConv]);
t('la conversión típica es la mediana de productos con vistas suficientes', Math.abs(A.baseConv - 0.05) < 1e-9 && A.nBase >= 20, A.baseConv);
t('consulta amplia (más de 12 productos) no se reparte', !f('N1') && !f('N2'));
t('consulta que no es ya ni abasto no genera oportunidad', !f('N4'));
t('con avisar a Abasto (pri m) no es ni capitalizar ni interés: la causa puede ser el surtido', !f('AMB'), f('AMB'));
t('con pocas vistas no hay conversión ni interés', !f('POCO'));
t('cada producto aparece una sola vez', new Set(A.filas.map(x => x.sku)).size === A.filas.length);
t('consulta con dos productos reparte los clics perdidos entre ellos', f('N3') && f('N3').tipo === 'capitalizar' && Math.abs(f('N3').seoPerd - 5) < 1e-9 && Math.abs(f('N3').dinero - 5 * 0.05 * 100) < 1e-9, f('N3'));
t('orden: Abasto, luego Capitalizar (más pesos primero), luego Interés', A.filas.map(x => x.tipo).join() === 'abasto,capitalizar,capitalizar,interes' && A.filas[1].sku === 'SEO', A.filas.map(x => x.sku));
t('resumen: un producto por tipo, con su base', A.resumen.abasto.n === 1 && A.resumen.abasto.base === 'real' && A.resumen.capitalizar.base === 'estimado' && A.resumen.interes.base === 'proyectado');
t('la lectura nombra los tres tipos y su base', /Abasto/.test(A.lectura) && /real/.test(A.lectura) && /estimado/.test(A.lectura) && /proyectado/.test(A.lectura), A.lectura);
t('responsables por tipo', f('ABA').resp === 'Abasto' && f('SEO').resp === 'SEO / Contenido' && f('INT').resp === 'Comercial');
// sin fuentes: se degrada sin error
const B = O.analizar({ seo: null, prod: null, ga4: null, neg: null, semanas: 4 }); t('sin ninguna fuente no hay filas ni error y dice qué falta', !B.hayDatos && B.faltan.length === 4 && B.lectura === '');
const C = O.analizar({ seo: null, prod, ga4: null, neg, semanas: 4 }); t('sin GA4 ni SEO solo queda Abasto, con pesos reales', C.filas.length === 1 && C.filas[0].tipo === 'abasto' && C.faltan.includes('ga4') && C.faltan.includes('seo'), C.filas.map(x => x.sku));
// sin ticket no se inventan pesos
const D = O.analizar({ seo, prod: prod.map(p => p.sku === 'SEO' ? { ...p, uAct: 0, vAct: 0 } : p), ga4, neg, semanas: 4 }); t('sin ticket no se inventan pesos: dinero nulo y se dice', f('SEO') && D.filas.find(x => x.sku === 'SEO').dinero === null && /sin conversión|Sin conversión/.test(D.filas.find(x => x.sku === 'SEO').por) && D.resumen.capitalizar.sinDinero === 1);
// con pocos productos de referencia no hay conversión típica
const E = O.analizar({ seo: null, prod: prod.slice(0, 10), ga4: ga4.slice(0, 10), neg: null, semanas: 4 }); t('con menos de 20 productos de base no se declara interés sin compra', E.baseConv === null && !E.hayDatos);
// umbrales configurables
const G = O.analizar({ seo, prod, ga4, neg, semanas: 4 }, { minPerdidos: 100 }); t('el mínimo de clics perdidos se respeta', !G.filas.find(x => x.sku === 'SEO'));
console.log(`${ok} bien, ${mal} fallas`); process.exit(mal ? 1 : 0);
