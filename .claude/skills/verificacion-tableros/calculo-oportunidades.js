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
const B = O.analizar({ seo: null, prod: null, ga4: null, neg: null, semanas: 4 }); t('sin ninguna fuente no hay filas ni error y dice qué falta', !B.hayDatos && B.faltan.length === 5 && B.lectura === '');
const C = O.analizar({ seo: null, prod, ga4: null, neg, semanas: 4 }); t('sin GA4 ni SEO solo queda Abasto, con pesos reales', C.filas.length === 1 && C.filas[0].tipo === 'abasto' && C.faltan.includes('ga4') && C.faltan.includes('seo'), C.filas.map(x => x.sku));
// sin ticket no se inventan pesos
const D = O.analizar({ seo, prod: prod.map(p => p.sku === 'SEO' ? { ...p, uAct: 0, vAct: 0 } : p), ga4, neg, semanas: 4 }); t('sin ticket no se inventan pesos: dinero nulo y se dice', f('SEO') && D.filas.find(x => x.sku === 'SEO').dinero === null && /sin conversión|Sin conversión/.test(D.filas.find(x => x.sku === 'SEO').por) && D.resumen.capitalizar.sinDinero === 1);
// con pocos productos de referencia no hay conversión típica
const E = O.analizar({ seo: null, prod: prod.slice(0, 10), ga4: ga4.slice(0, 10), neg: null, semanas: 4 }); t('con menos de 20 productos de base no se declara interés sin compra', E.baseConv === null && !E.hayDatos);
// umbrales configurables
const G = O.analizar({ seo, prod, ga4, neg, semanas: 4 }, { minPerdidos: 100 }); t('el mínimo de clics perdidos se respeta', !G.filas.find(x => x.sku === 'SEO'));
// ---- Parte 2: demanda emergente, catálogo faltante, estrella sin visibilidad, variantes de escritura ----
t('variantes de escritura: coma o punto decimal, acentos, mayúsculas y orden', O.llaveTermino('Wegovy 0,25') === O.llaveTermino('wegovy 0.25') && O.llaveTermino('Ácido  fólico') === O.llaveTermino('folico acido') && O.llaveTermino('wegovy 0.25') !== O.llaveTermino('wegovy 0.5') && O.llaveTermino('') === '');
// 25 productos «normales» con venta y Google; más estrellas, temas y catálogo
const P2 = [], G2 = [], seoF = [];
for (let i = 0; i < 25; i++) { P2.push({ sku: 'N' + i, n: 'Normal ' + i, cat: 'X', uAct: 10, uPrev: 10, vAct: 1000 + i, vPrev: 1000 }); G2.push({ sku: 'N' + i, n: 'Normal ' + i, visAct: 400, visPrev: 400, compAct: 20 }); seoF.push({ consulta: 'consulta normal ' + i, grupo: 'no', cruce: 'ok', skus: ['N' + i], perdidos: 0, impr: 400, clics: 20 }); }
P2.push({ sku: 'STAR', n: 'Estrella', cat: 'X', uAct: 80, uPrev: 80, vAct: 40000, vPrev: 40000 }); G2.push({ sku: 'STAR', visAct: 500, visPrev: 500, compAct: 25 });
P2.push({ sku: 'STAR2', n: 'Estrella con Google', cat: 'X', uAct: 80, uPrev: 80, vAct: 41000, vPrev: 41000 }); G2.push({ sku: 'STAR2', visAct: 500, visPrev: 500, compAct: 25 }); seoF.push({ consulta: 'estrella con google', grupo: 'no', cruce: 'ok', skus: ['STAR2'], perdidos: 0, impr: 400, clics: 30 });
seoF.push({ consulta: 'ozempic nuevo', grupo: 'emergente', cruce: 'ok', skus: ['N5'], nProds: 1, perdidos: 0, impr: 300, clics: 4, busqSitio: 40, por: 'Consulta nueva y está lejos (posición 30).' },
  { consulta: 'poca demanda', grupo: 'emergente', cruce: 'ok', skus: ['N6'], impr: 10, clics: 0 },
  { consulta: 'marca propia', grupo: 'emergente', cruce: 'ok', skus: ['N7'], impr: 900, clics: 0, marca: true },
  { consulta: 'sin producto google', grupo: 'ya', cruce: 'sin', skus: [], impr: 200, clics: 3, busqSitio: 0 },
  { consulta: 'defender sin producto', grupo: 'defender', cruce: 'sin', skus: [], impr: 800, clics: 90 });
const curva = { esp: [null, null, null, null, null, 0.06, 0.05, 0.04, 0.03, 0.025, 0.02, null] };
const seo2 = { hayDatos: true, conCruce: true, filas: seoF, curva, kpi: { act: { ctr: 0.04 } } };
const busq = [{ t: 'Cinta de glucosa', v: 100, sr: 90, pct: 90, tipo: 'catalogo', nVar: 3 }, { t: 'poco', v: 8, sr: 8, pct: 100, tipo: 'catalogo', nVar: 1 }, { t: 'con resultado', v: 200, sr: 2, pct: 1, tipo: 'promover', nVar: 1 }, { t: 'sin producto google', v: 60, sr: 52, pct: 87, tipo: 'catalogo', nVar: 2 }];
const A2 = O.analizar({ seo: seo2, prod: P2, ga4: G2, neg: null, busq, semanas: 4 });
const g = s => A2.filas.find(x => x.sku === s), tema = k => A2.filas.find(x => x.sku === 'tema:' + O.llaveTermino(k));
const base = 0.05, tick = 100;
t('base y ticket típicos', Math.abs(A2.baseConv - 0.05) < 1e-9 && Math.abs(A2.ticketTip - 100) < 2 && Math.abs(A2.ctrRef - 0.035) < 1e-9, [A2.baseConv, A2.ticketTip, A2.ctrRef]);
t('Demanda emergente: tema con Google y cruce, pesos proyectados a la primera página', tema('ozempic nuevo') && tema('ozempic nuevo').tipo === 'emergente' && Math.abs(tema('ozempic nuevo').dinero - 300 * 0.035 * base * A2.ticketTip) < 1e-6 && /También se busca en el sitio/.test(tema('ozempic nuevo').por), tema('ozempic nuevo'));
t('emergente: poca demanda y consultas de marca no entran', !tema('poca demanda') && !tema('marca propia'));
const cs = tema('sin producto google');
t('Catálogo faltante: Google sin producto y búsqueda sin resultado del sitio se unen en una sola fila', cs && cs.tipo === 'catalogo' && cs.catSitio && cs.cruceSin && /sin resultado en el sitio/.test(cs.por) && /Google sin ningún producto/.test(cs.por), cs);
t('catálogo: pesos = (sin resultado/sem + impresiones × CTR de primera página) × conversión típica × ticket', Math.abs(cs.dinero - (52 / 4 + 200 * 0.035) * 0.05 * A2.ticketTip) < 1e-6, [cs.dinero]);
const cg = tema('cinta de glucosa'); t('catálogo del sitio con variantes: usa sr por semana y avisa las variantes', cg && cg.tipo === 'catalogo' && Math.abs(cg.busqSin - 22.5) < 1e-9 && /3 variantes/.test(cg.por));
t('catálogo: por debajo de 5 búsquedas sin resultado por semana no entra; con resultado tampoco', !tema('poco') && !tema('con resultado'));
t('catálogo: consultas de «Defender» sin producto no entran', !tema('defender sin producto'));
t('Estrella sin visibilidad: vende en el cuartil alto y Google casi no la muestra', g('STAR') && g('STAR').tipo === 'estrella' && g('STAR').dinero !== null && /impresiones por semana/.test(g('STAR').por), g('STAR'));
t('la estrella que sí aparece en Google no es oportunidad', !g('STAR2'));
t('orden de tipos y un producto por fila', A2.filas.map(x => x.tipo).join() === [...A2.filas.map(x => x.tipo)].sort((a, b) => O.ORDEN.indexOf(a) - O.ORDEN.indexOf(b)).join() && new Set(A2.filas.map(x => x.sku)).size === A2.filas.length, A2.filas.map(x => x.tipo));
t('responsables de los tipos nuevos', tema('ozempic nuevo').resp === 'SEO / Contenido' && cs.resp === 'Comercial' && g('STAR').resp === 'SEO / Contenido');
t('la lectura nombra los tipos nuevos', /tema emergente/.test(A2.lectura) && /sin producto en catálogo/.test(A2.lectura) && /estrella/.test(A2.lectura), A2.lectura);
const H = O.analizar({ seo: { ...seo2, curva: { esp: [] } }, prod: P2, ga4: G2, neg: null, busq, semanas: 4 }); t('sin curva de CTR no se estiman pesos de Google pero sí del sitio', H.filas.find(x => x.sku === 'tema:' + O.llaveTermino('ozempic nuevo')).dinero === null && cg && H.filas.find(x => x.sku === 'tema:' + O.llaveTermino('cinta de glucosa')).dinero !== null);
const I = O.analizar({ seo: null, prod: P2, ga4: G2, neg: null, busq, semanas: 4 }); t('sin Search Console quedan catálogo del sitio y nada de estrellas ni emergente', I.filas.every(x => x.tipo === 'catalogo') && I.faltan.includes('seo'));
// ---- Parte 3: lo que se mide antes y después de cada acción ----
const mD = (A, sku, tipo) => A.metricaDe('opo:' + tipo + ':' + sku);
t('métricas de abasto: piezas y monto negados por semana', (() => { const m = mD(A, 'ABA', 'abasto'); return m && m.pz === 28 && m.mo === 3000; })(), mD(A, 'ABA', 'abasto'));
const AC = O.analizar({ seo, prod, ga4, neg, semanas: 4 }); const mc = AC.metricasDe(AC.filas.find(x => x.sku === 'SEO'));
t('métricas de capitalizar de la fila: perdidos y clics', mc && Math.abs(mc.perd - 30) < 1e-9 && Math.abs(mc.clics - 40) < 1e-9, mc);
const mi = AC.metricasDe(AC.filas.find(x => x.sku === 'INT')); t('métricas de interés: conversión y vistas', mi && Math.abs(mi.conv - 0.005) < 1e-9 && mi.vis === 1000, mi);
const me = A2.metricasDe(g('STAR')); t('métricas de estrella: impresiones y clics de Google', me && me.impr === 0 && me.clics === 0, me);
const mt = A2.metricasDe(tema('ozempic nuevo')); t('métricas de un tema emergente: de todas sus consultas de Google', mt && mt.impr === 300 && mt.clics === 4, mt);
const mcat = A2.metricasDe(tema('cinta de glucosa')); t('métricas de catálogo: sin resultado y búsquedas por semana (del sitio)', mcat && Math.abs(mcat.sr - 22.5) < 1e-9 && Math.abs(mcat.busq - 25) < 1e-9, mcat);
// después: el tema ya no es oportunidad pero sus métricas siguen disponibles; un producto sin negados mide 0
const Pos = O.analizar({ seo: null, prod, ga4: null, neg: [], busq: busq.map(b => b.t === 'Cinta de glucosa' ? { ...b, sr: 4, pct: 4, tipo: 'promover' } : b), semanas: 4 });
t('después de resolverse, el tema ya no es oportunidad y su métrica baja', !Pos.filas.find(x => x.sku === 'tema:' + O.llaveTermino('cinta de glucosa')) && Math.abs(Pos.metricaDe('opo:catalogo:tema:' + O.llaveTermino('cinta de glucosa')).sr - 1) < 1e-9);
t('un producto que ya no se niega mide 0 piezas y 0 pesos', (() => { const m = Pos.metricaDe('opo:abasto:ABA'); return m && m.pz === 0 && m.mo === 0; })());
t('una referencia desconocida o mal escrita no mide nada', A2.metricaDe('opo:abasto:NO-EXISTE') === null && A2.metricaDe('gente:x') === null && A2.metricaDe('') === null);
t('cada tipo declara qué mide, con el principal primero y la dirección de mejora', O.ORDEN.every(x => O.DEFS[x] && O.DEFS[x].length >= 2 && O.DEFS[x].every(d => ['alto', 'bajo'].includes(d.mejor))) && O.DEFS.abasto[0].mejor === 'bajo' && O.DEFS.capitalizar[0].k === 'perd');
console.log(`${ok} bien, ${mal} fallas`); process.exit(mal ? 1 : 0);
