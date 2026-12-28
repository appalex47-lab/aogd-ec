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
t('hay datos y las tres secciones', R.hayDatos && A.ORDEN.join() === 'cae,ctr,top3,p1,def,nue,aba');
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

// ---- Entrega 2: subir a primera página, defender, demanda emergente y por tema ----
const p1 = fila('sube a primera', 200, 40000, 14), p1chico = fila('sube chico', 20, 12000, 15), p1poco = fila('sube poco volumen', 20, 4000, 14);
const defE = fila('defiende', 6000, 150000, 2.5, [800, 20000, 2.5], [1200, 30000, 2.5]);                // CTR 4 % contra 15 % de la curva en posición 2–3
const defMarca = fila('acme tienda', 9000, 30000, 1.1, [1400, 5000, 1.1], [2100, 7500, 1.1]);               // marca: no entra a las otras, sí a «defender»
const defChico = fila('defiende poco', 500, 5000, 2);                                                       // menos de 2 mil clics
const nueva = fila('tema nuevo', 90, 12000, 9, [90, 12000, 9], [0, 0, 0]);                                 // sin impresiones antes
const nuevaChica = fila('tema nuevo chico', 10, 2000, 9, [10, 2000, 9], [0, 0, 0]);                         // pocas impresiones
const D2 = { ...D, filas: [...D.filas, p1, p1chico, p1poco, defE, defMarca, defChico, nueva, nuevaChica] }, R2 = A.analizar(D2, { marca: ['acme'] }), S2 = R2.segmentos, id2 = k => S2[k].filas.map(f => f.consulta);
t('primera página: posición 11–20 con 10 mil impresiones y techo mínimo', id2('p1').includes('sube a primera') && !id2('p1').includes('sube poco volumen'), id2('p1'));
t('primera página: el techo es llegar a la posición 10', Math.abs(S2.p1.filas.find(f => f.consulta === 'sube a primera').techo1 - 40000 * (R2.curva.esp[10] - 200 / 40000)) < 1e-6);
t('defender: arriba de la posición 3.5 y 2 mil clics o más', id2('def').includes('defiende') && !id2('def').includes('defiende poco'), id2('def'));
t('defender incluye las consultas de marca y sin ellas la marca no pasa a otras secciones', id2('def').includes('acme tienda') && S2.def.filas.find(f => f.consulta === 'acme tienda').marca === true && ![...id2('cae'), ...id2('ctr'), ...id2('top3'), ...id2('p1'), ...id2('nue')].includes('acme tienda'));
t('defender: ordena por clics y estima lo que se pierde por CTR bajo', S2.def.filas[0].c >= S2.def.filas[S2.def.filas.length - 1].c && S2.def.filas.find(f => f.consulta === 'defiende').perdidos > 0 && S2.def.recuperarDef > 0);
t('emergente: sin impresiones antes y con volumen reciente', id2('nue').join() === 'tema nuevo' && S2.nue.filas[0].imPrev === 0, id2('nue'));
t('las seis secciones no repiten consultas', (() => { const t6 = A.ORDEN.flatMap(k => id2(k)); return new Set(t6).size === t6.length; })());
t('sin base suficiente no hay emergentes', A.analizar({ ...D2, total: { ...D2.total, meses: 4 } }, { marca: ['acme'] }).segmentos.nue.n === 0);
// Por tema
const tf = (c, i, rec, prev) => fila(c, i * 0.01, i, 6, rec, prev);
const temaFilas = ['lunar 1', 'lunar 2', 'lunar 3', 'lunar 4', 'lunar 5'].map((c, k) => ({ ...fila(c + ' dosis', 400, 8000, 6, [20, 1600, 6.2], [180, 2400, 6]), consulta: c.replace(' ', 'x') + ' pastilla extra' }));
const D3 = { ...D, filas: [...D.filas, ...temaFilas.map((f, k) => ({ ...f, consulta: 'lunarix ' + (k + 1) }))] }, R3 = A.analizar(D3, { marca: ['acme'] }), T3 = R3.temas.find(x => x.tema === 'lunarix');
t('tema: agrupa por la palabra clave principal', T3 && T3.n === 5 && Math.abs(T3.c - 2000) < 1e-9, R3.temas.map(x => [x.tema, x.n]));
t('tema: clics por mes antes y ahora, cambio y causa (cae la demanda con posición estable)', T3 && Math.abs(T3.cmPrev - 5 * 60) < 1e-9 && Math.abs(T3.cmRec - 5 * 10) < 1e-9 && T3.causa === 'demanda' && Math.abs(T3.var - (50 / 300 - 1)) < 1e-9, T3);
t('tema: no incluye consultas de marca ni temas chicos', !R3.temas.some(x => /acme/.test(x.tema)) && R3.temas.every(x => x.n >= 5 && x.c >= 1000));
t('temas ordenados por el cambio más grande en clics por mes', R3.temas.every((x, i, a) => !i || Math.abs(a[i - 1].dMes) >= Math.abs(x.dMes)));
t('una palabra con plural cuenta como un solo tema', (() => { const x = A.analizar({ ...D, filas: [...D.filas, ...['zorro negro', 'zorros blancos', 'zorro rojo', 'zorros azules', 'zorro verde'].map((c, k) => ({ ...fila(c, 300, 6000, 7), consulta: 'zorros ' + k + ' ' + c.split(' ')[1] }))] }, { marca: ['acme'] }); const z = x.temas.find(y => /^zorro/.test(y.tema)); return z && z.n === 5; })());

// ---- Mazo de acciones: cada diagnóstico tiene su acción, quién, cuándo revisar y con qué cifra se cierra ----
const mz = (k, nombre, R) => A.mazo(k, R.segmentos[k].filas.find(f => f.consulta === nombre), R);
t('cayendo por posición: acción de SEO, se cierra recuperando la posición anterior + 0.5', (() => { const m = mz('cae', 'cae pos', R); return m.tipo === 'seo' && m.quien === 'SEO' && /Revisar qué cambió/.test(m.texto) && m.cierre === 'Posición 5.5 o mejor' && m.dias === 28 && m.ref === 'seoanio:cae:cae pos' && m.base.pos === 7.5; })());
t('cayendo por demanda: no es de SEO, va a catálogo o comercial', (() => { const m = mz('cae', 'cae demanda', R); return m.tipo === 'catalogo' && /No es tarea de SEO/.test(m.texto) && /Catálogo/.test(m.quien); })());
t('CTR bajo: se cierra con 80 % del CTR esperado y se puede descartar', (() => { const m = mz('ctr', 'ctr bajo', R); return m.tipo === 'seo' && m.descartable === true && m.cierre.includes((0.8 * R.curva.esp[5] * 100).toFixed(2) + ' %'); })());
t('escalar: la demanda en alza sube la prioridad; «poco clic» o a la baja solo se vigila', (() => { const f = { ...S.top3.filas.find(x => x.consulta === 'escalar') }; const alza = A.mazo('top3', { ...f, tendencia: 'alza', pocoClic: false }, R), baja = A.mazo('top3', { ...f, tendencia: 'baja', pocoClic: false }, R), poco = A.mazo('top3', { ...f, tendencia: 'estable', pocoClic: true }, R); return alza.tipo === 'seo' && /Prioridad alta/.test(alza.texto) && /inventario/.test(alza.texto) && baja.tipo === 'vigilar' && /Prioridad baja/.test(baja.texto) && poco.tipo === 'vigilar'; })());
t('primera página: una sola acción para todo el grupo', (() => { const a = A.mazo('p1', R2.segmentos.p1.filas[0], R2), b = A.mazo('p1', { ...R2.segmentos.p1.filas[0], consulta: 'otra' }, R2); return a.tipo === 'grupo' && a.ref === b.ref; })());
t('defender: la marca solo se vigila; sin marca y con CTR bajo se prueba título; con CTR normal no hay tarea', (() => { const mA = A.mazo('def', S2.def.filas.find(f => f.marca), R2), d = S2.def.filas.find(f => !f.marca && f.perdidos >= 300 && f.ctr < 0.8 * f.esp), n = S2.def.filas.find(f => !f.marca && !(f.perdidos >= 300 && f.ctr < 0.8 * f.esp)); return mA.tipo === 'vigilar' && mA.dias === 7 && (!d || A.mazo('def', d, R2).tipo === 'seo') && (!n || A.mazo('def', n, R2).tipo === 'vigilar'); })());
t('emergente: confirmar producto y página, revisar en 4 semanas, se puede descartar', (() => { const m = A.mazo('nue', S2.nue.filas[0], R2); return m.tipo === 'seo' && /inventario y página/.test(m.texto) && m.dias === 28 && m.descartable === true; })());
t('varias consultas que caen por demanda en un mismo tema comparten una sola acción', (() => {
  const nombres = ['lunarix 1', 'lunarix 2', 'lunarix 3', 'lunarix 4', 'lunarix 5'], D4 = { ...D, filas: [...D.filas, ...nombres.map(c => fila(c, 400, 8000, 6, [20, 1600, 6], [180, 2400, 6]))] }, R4 = A.analizar(D4, { marca: ['acme'] });
  const L = R4.segmentos.cae.filas.filter(f => /^lunarix/.test(f.consulta)), ms = L.map(f => A.mazo('cae', f, R4)); return L.length === 5 && new Set(ms.map(m => m.ref)).size === 1 && /^seoanio:tema:/.test(ms[0].ref) && ms[0].grupo === 'lunarix' && ms.every(m => m.tipo === 'catalogo'); })());
t('tema: cae por demanda → catálogo; por posición → SEO; estable → sin tarea', (() => { const base = { w: 'x', tema: 'x', cmPrev: 100, cmRec: 50, posPrev: 5, posRec: 5, dPos: 0 }; const a = A.mazoTema({ ...base, causa: 'demanda' }), b = A.mazoTema({ ...base, causa: 'posicion', dPos: 2, posRec: 7 }), c = A.mazoTema({ ...base, causa: 'estable' }); return a.tipo === 'catalogo' && b.tipo === 'seo' && /Posición 5.5/.test(b.cierre) && c === null; })());
t('las consultas descartadas no vuelven a aparecer ni cuentan en la curva', (() => { const x = A.analizar(D, { marca: ['acme'], excluir: ['Ctr Bajo'] }); return !x.segmentos.ctr.filas.some(f => f.consulta === 'ctr bajo') && x.lista === R.lista - 1; })());
t('toda acción dice quién, cuándo revisar y con qué se cierra', A.ORDEN.every(k => R2.segmentos[k].filas.every(f => { const m = A.mazo(k, f, R2); return m && m.quien && m.dias > 0 && m.cierre && m.texto && m.ref && m.metrica; })));

// ---- Cruce con negados: primero Abasto ----
const prods = { 'escalar': [{ n: 'Producto A', pri: 'a' }], 'ctr bajo': [{ n: 'Producto B', pri: 'a' }, { n: 'Producto C', pri: 'm' }], 'sube a primera': [{ n: 'Producto D', pri: 'a' }, { n: 'Producto E', pri: 'a' }], 'tema nuevo': [{ n: 'Producto F' }] };
const cruce = c => { const L = prods[c] || []; return { n: L.length, nNeg: L.filter(x => x.pri).length, nAlta: L.filter(x => x.pri === 'a').length, prods: L, ok: L.length >= 1 && L.length <= 12 }; };
const RC = A.analizar(D2, { marca: ['acme'], cruce }), SC = RC.segmentos, idC = k => SC[k].filas.map(f => f.consulta);
t('sin cruce no hay sección de Abasto y todo queda como antes', !R2.conCruce && !R2.orden.includes('aba') && R2.segmentos.aba.n === 0 && RC.conCruce && RC.orden.includes('aba'));
t('si todos sus productos se niegan con constancia, la consulta pasa a «Primero Abasto»', idC('aba').includes('escalar') && !idC('top3').includes('escalar') && idC('aba').includes('sube a primera') && !idC('p1').includes('sube a primera'), idC('aba'));
t('si solo algunos productos se niegan, se queda en su sección con aviso', idC('ctr').includes('ctr bajo') && !idC('aba').includes('ctr bajo') && /avisar a Abasto/.test(A.mazo('ctr', SC.ctr.filas.find(f => f.consulta === 'ctr bajo'), RC).texto));
t('si sus productos no se niegan, se queda en su sección sin aviso', idC('nue').includes('tema nuevo') && !/Abasto/.test(A.mazo('nue', SC.nue.filas[0], RC).texto));
t('abasto: guarda de dónde viene y cuánto estaba en juego', (() => { const f = SC.aba.filas.find(x => x.consulta === 'escalar'); return f.antes === 'top3' && Math.abs(f.pot - f.techo) < 1e-9 && SC.aba.espera > 0; })());
t('abasto: una sola acción por producto, de 14 días, para Abasto', (() => { const m = A.mazo('aba', SC.aba.filas.find(x => x.consulta === 'escalar'), RC), m2 = A.mazo('aba', { ...SC.aba.filas.find(x => x.consulta === 'escalar'), consulta: 'otra del mismo producto' }, RC); return m.tipo === 'abasto' && m.quien === 'Abasto' && m.dias === 14 && m.ref === m2.ref && /^seoanio:aba:Producto A$/.test(m.ref) && /Primero Abasto/.test(m.texto); })());
t('escalar: con cruce dice si se puede empujar y sin cruce pide confirmar inventario', (() => { const f = { ...S.top3.filas.find(x => x.consulta === 'escalar'), tendencia: 'estable', pocoClic: false }; return /se puede empujar/.test(A.mazo('top3', { ...f, x: { n: 1, nNeg: 0, nAlta: 0 } }, R).texto) && /confirma que el producto tenga inventario/.test(A.mazo('top3', f, R).texto) && /Sin producto identificado/.test(A.mazo('top3', { ...f, x: { n: 0, nNeg: 0, nAlta: 0 } }, R).texto); })());
t('una consulta general (más de 12 productos) no se manda a Abasto', (() => { const x = A.analizar(D2, { marca: ['acme'], cruce: c => c === 'escalar' ? { n: 13, nNeg: 13, nAlta: 13, prods: [], ok: false } : cruce(c) }); return !x.segmentos.aba.filas.some(f => f.consulta === 'escalar'); })());
t('ninguna consulta repite sección con el cruce', (() => { const t7 = A.ORDEN.flatMap(k => idC(k)); return new Set(t7).size === t7.length; })());

// ---- Agrupar por página: una sola acción para varias consultas de la misma página ----
const conPag = (f, pagina) => ({ ...f, pagina, pag_pct: 0.8 });
const D5 = { ...D, filas: D.filas.map(x => ['cae pos', 'ctr bajo', 'escalar', 'cae demanda', 'defiende'].includes(x.consulta) ? conPag(x, x.consulta === 'escalar' ? 'https://x.com/b' : x.consulta === 'cae demanda' ? 'https://x.com/c' : 'https://x.com/a') : x) }, R5 = A.analizar(D5, { marca: ['acme'] });
t('páginas: se agrupan las consultas con acción de SEO que comparten página', R5.paginas['https://x.com/a'] && R5.paginas['https://x.com/a'].n === 2 && R5.paginas['https://x.com/a'].porSeccion.cae === 1 && R5.paginas['https://x.com/a'].porSeccion.ctr === 1, R5.paginas);
t('páginas: una consulta sola en su página no genera grupo', !R5.paginas['https://x.com/b'] && !R5.paginas['https://x.com/c']);
t('páginas: lo que no es de SEO (cae por demanda) no cuenta para el grupo', !R5.paginas['https://x.com/c']);
t('páginas: las consultas del grupo comparten acción y lo dicen', (() => { const a = A.mazo('cae', R5.segmentos.cae.filas.find(f => f.consulta === 'cae pos'), R5), b = A.mazo('ctr', R5.segmentos.ctr.filas.find(f => f.consulta === 'ctr bajo'), R5); return a.ref === b.ref && a.ref === 'seoanio:pag:https://x.com/a' && a.pagina.n === 2 && /se atienden juntas/.test(a.texto); })());
t('páginas: sin página (Worker anterior) todo sigue como antes', (() => { const m = A.mazo('cae', R.segmentos.cae.filas.find(f => f.consulta === 'cae pos'), R); return Object.keys(R.paginas).length === 0 && m.ref === 'seoanio:cae:cae pos' && !m.pagina; })());
t('páginas: acción de la página con total de clics y lo que contiene', (() => { const g = R5.paginas['https://x.com/a'], m = A.mazoPagina(g); return m.ref === 'seoanio:pag:https://x.com/a' && /2 consultas/.test(m.texto) && /1 cayendo/.test(m.texto) && /1 CTR bajo/.test(m.texto) && m.quien === 'SEO' && m.dias === 28 && R5.listaPaginas[0] === g; })());
t('páginas: las de marca y las descartadas no entran', (() => { const x = A.analizar({ ...D5, filas: D5.filas.map(f => f.consulta === 'ctr bajo' ? { ...f, consulta: 'acme ctr bajo' } : f) }, { marca: ['acme'] }); return !x.paginas['https://x.com/a']; })());
console.log(`${ok} bien, ${mal} fallas`); process.exit(mal ? 1 : 0);
