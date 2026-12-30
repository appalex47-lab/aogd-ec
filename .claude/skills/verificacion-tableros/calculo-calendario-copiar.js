// Lista «Para copiar y pegar» del Calendario: evidencia por SKU, top por categoría, coincidencias por nombre, textos para Excel y parrilla.
const RAIZ = require('path').resolve(__dirname, '../../..');
const CP = require(RAIZ + '/herramientas/calendario-copiar.js'), CX = require(RAIZ + '/herramientas/calendario-contexto.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const meses = []; for (let i = 0; i < 24; i++) meses.push(CP.sumaMes('2025-01', i));   // 2025-01 .. 2026-12
const ultima = '2026-12-27', ref = '2026-01', filas = [];
const f = (sku, producto, categoria, mes, unidades, venta) => filas.push({ sku, producto, categoria, mes, unidades, venta });
meses.forEach(m => {
    f('A', 'REDOXON 1GR TUB C/10', 'Vitaminas , Minerales', m, m === ref ? 8 : 1, m === ref ? 1000 : 100);   // repunte x10 con 8 unidades: validado
    f('B', 'CETAPHIL CREMA 453G', 'Dermocosméticos', m, m === ref ? 2 : 2, 100);                            // sin repunte
    f('C', 'THERAFLU EX VERDE', 'Respiratorios', m, 1, m > '2026-08' ? 0 : 50);                              // dejó de vender en agosto: inactivo
    f('D', 'TRAMADOL/PARACETAMOL 37.5 mg', 'Analgésicos', m, 1, 40);
    f('E', 'ADVIL MAX 400MG', 'Analgésicos', m, m === ref ? 0 : 1, m === ref ? 0 : 60);                       // no vendió en enero
    f('X', 'ANTIRRETROVIRAL ALTA ESPECIALIDAD', 'Infectología', m, 10, 90000);
});
// 12 productos más para comprobar el tope de 10 por categoría
for (let i = 0; i < 12; i++) meses.forEach(m => f('N' + i, 'NUTRICION PRODUCTO ' + i, 'Nutrición', m, m === ref ? 1 : 0, m === ref ? 500 - i : 0));
const ev = CP.evidencia(filas, ref, ultima), G = s => ev.get(s);
t('A: repunte con 8 unidades = validado', G('A').nivel === 'validado' && G('A').venta === 1000 && G('A').unidades === 8, G('A'));
t('A: mes típico = promedio de los 12 meses previos (100)', Math.abs(G('A').tipico - 100) < 1e-9, G('A').tipico);
t('A: año anterior = venta de enero 2025', G('A').previoVenta === 100, G('A').previoVenta);
t('B: sin repunte = bajo', G('B').nivel === 'bajo', G('B'));
t('C: sin ventas en los últimos 3 meses = inactivo', G('C').nivel === 'inactivo' && G('C').ultimoMes === '2026-08', G('C'));
t('E: no vendió en el mes = sinmes', G('E').nivel === 'sinmes', G('E'));
t('con 4 unidades y repunte NO es validado (mínimo 5)', (() => { const e = CP.evidencia([{ sku: 'Q', producto: 'q', categoria: 'c', mes: '2026-01', unidades: 4, venta: 1000 }, { sku: 'Q', producto: 'q', categoria: 'c', mes: '2025-06', unidades: 1, venta: 100 }], '2026-01', '2026-12-27'); return e.get('Q').nivel !== 'validado'; })());
// Top por categoría
const top = CP.topPorCategoria(ev, CX.promocionable, 10);
t('alta especialidad queda fuera con el filtro de promocionables', !top.some(x => x.sku === 'X'), top.map(x => x.sku));
t('tope de 10 por categoría', top.filter(x => x.categoria === 'Nutrición').length === 10, top.filter(x => x.categoria === 'Nutrición').length);
t('dentro de la categoría va de mayor a menor venta', (() => { const n = top.filter(x => x.categoria === 'Nutrición'); return n.every((x, i) => i === 0 || n[i - 1].venta >= x.venta); })());
t('sin filtro la alta especialidad sí entra', CP.topPorCategoria(ev, null, 10).some(x => x.sku === 'X'));
// Coincidencias por nombre
const ideas = [{ nombre: 'Redoxon', tipo: 'marca', buscar: ['redoxon'], excluir: [], categoria: 'Vitaminas , Minerales', motivo: 'Defensas' },
    { nombre: 'Paracetamol', tipo: 'activo', buscar: ['paracetamol'], excluir: ['tramadol'], categoria: 'Analgésicos', motivo: 'Resp' },
    { nombre: 'Vicks', tipo: 'marca', buscar: ['vicks'], excluir: [], categoria: 'Respiratorios', motivo: 'Resp' },
    { nombre: 'Advil', tipo: 'marca', buscar: ['advil'], excluir: [], categoria: 'Analgésicos', motivo: 'Resp' }];
const co = CP.coincidencias(ideas, ev);
t('Redoxon → SKU A', co[0].sku === 'A' && co[0].n === 1, co[0]);
t('Paracetamol con «tramadol» excluido no coincide', co[1].sku === null && co[1].n === 0, co[1]);
t('Vicks sin coincidencia', co[2].sku === null, co[2]);
// Combinar: sin SKU repetidos, motivos unidos y marcado por defecto
const fl = CP.combinar(ev, top, co, 'Enero 2026');
t('un SKU aparece una sola vez aunque salga en dos listas', fl.filter(x => x.sku === 'A').length === 1, fl.filter(x => x.sku === 'A').length);
const A = fl.find(x => x.sku === 'A');
t('A trae el motivo de lo vendido y el de la idea', A.motivos.length === 2 && A.ideas.join() === 'Redoxon' && A.origen.includes('vendido') && A.origen.includes('probar'), A);
t('validado queda marcado y el inactivo (C) no', A.sel === true && fl.find(x => x.sku === 'C').nivel === 'inactivo' && fl.find(x => x.sku === 'C').sel === false, fl.map(x => [x.sku, x.nivel, x.sel]));
t('las ideas sin coincidencia quedan sin marcar y sin SKU', fl.filter(x => x.nivel === 'sin').every(x => !x.sel && x.sku === ''), fl.filter(x => x.nivel === 'sin'));
t('resumen cuenta cada nivel', (() => { const r = CP.resumen(fl); return r.validado >= 1 && r.sin + r.ausente === 2; })(), CP.resumen(fl));
// Textos
const ex = CP.paraExcel(fl, ref).split('\n'), cab = ex[0].split('\t');
t('Excel: encabezado con evidencia y columna para Regulatorio', cab.length === 17 && cab[1] === 'Oferta / temporalidad' && cab[3] === 'SKU' && cab[5] === 'Tipo de comunicación' && cab[16] === 'Venta libre (Regulatorio)' && cab[13] === 'Mensaje central (propuesta)' && cab[15] === 'Por qué (temporada, tendencia y venta)', cab);
t('Excel: solo filas marcadas, 17 columnas, última vacía', ex.slice(1).length === fl.filter(x => x.sel).length && ex.slice(1).every(l => l.split('\t').length === 17 && l.split('\t')[16] === ''), ex.length);
t('Excel: la fila de Redoxon trae SKU, venta y unidades', (() => { const l = ex.find(x => x.includes('\tA\t')); if (!l) return false; const c = l.split('\t'); return c[3] === 'A' && c[7] === '1000' && c[8] === '8' && /Validado/.test(c[12]); })(), ex.find(x => x.includes('\tA\t')));
t('Excel: un nombre con tabulador o salto no rompe columnas', (() => { const g = [{ sku: 'T', producto: 'a\tb\nc', categoria: 'k', ideas: [], motivos: [], origen: [], ev: null, nivel: 'bajo', n: 1, sel: true, aviso: '' }]; return CP.paraExcel(g, ref).split('\n').length === 2 && CP.paraExcel(g, ref).split('\n')[1].split('\t').length === 17; })());
const tx = CP.paraParrilla(fl, 'ENERO · lista');
t('parrilla: título, categorías en mayúsculas y SKU por línea', /^ENERO · lista/.test(tx) && /VITAMINAS , MINERALES/.test(tx) && /- Redoxon · SKU A · REDOXON 1GR TUB C\/10/.test(tx), tx);
t('parrilla: lo no encontrado va como «por revisar» solo si está marcado', !/Por revisar/.test(tx));
const fl2 = fl.map(x => ({ ...x, sel: true })), tx2 = CP.paraParrilla(fl2, 'ENERO');
t('parrilla: al marcarlo aparece «Por revisar en el catálogo: Vicks»', /Por revisar en el catálogo: Vicks/.test(tx2), tx2);
// Relación activo → marca: el producto no dice el activo en su nombre y se encuentra por su marca
const real = CX.ideasDelMes(1, CX.promocionable), coR = CP.coincidencias(real, ev), g = n => coR.find(x => x.idea === n);
t('Vitamina C se encuentra por la marca Redoxon (el nombre no lo dice) y lo avisa', g('Vitamina C').sku === 'A' && /Coincide por la marca \(redoxon\)/.test(g('Vitamina C').nota), g('Vitamina C'));
t('Paracetamol: tramadol sigue excluido y sin marca en el catálogo no hay coincidencia', g('Paracetamol').sku === null, g('Paracetamol'));
t('una marca que coincide por su propio nombre no lleva nota', coR.filter(x => x.tipo === 'marca' && x.sku).every(x => x.nota === ''), coR.filter(x => x.tipo === 'marca' && x.sku));
const ev2 = CP.evidencia(filas.concat(meses.map(m => ({ sku: 'T', producto: 'TEMPRA PED 100 mg/ml', categoria: 'Analgésicos', mes: m, unidades: 1, venta: 70 }))), ref, ultima), g2 = CP.coincidencias(real, ev2).find(x => x.idea === 'Paracetamol');
t('Paracetamol → Tempra por la marca, con nota para confirmar el activo', g2.sku === 'T' && /Coincide por la marca \(tempra\)/.test(g2.nota), g2);
const fl3 = CP.combinar(ev2, [], CP.coincidencias(real, ev2), 'Enero 2026'), T = fl3.find(x => x.sku === 'T');
t('la nota de marca llega a la fila y al Excel (junto con la etiqueta pediátrico)', T.notas.length === 2 && T.notas.some(n => /por la marca/.test(n)) && CP.paraExcel(fl3.map(x => ({ ...x, sel: true })), ref).includes('Coincide por la marca (tempra)'), T);
t('cada activo del mes trae sus marcas en buscar y sus propios nombres aparte', real.filter(x => x.tipo === 'activo').every(x => Array.isArray(x.propios) && x.buscar.length >= x.propios.length) && real.find(x => x.nombre === 'Vitamina C').buscar.includes('redoxon') && !real.find(x => x.nombre === 'Vitamina C').propios.includes('redoxon'));
// Filtro de categorías y términos sin ventas en el catálogo
const evF = CP.evidencia(filas.concat(meses.map(m => ({ sku: 'B1', producto: 'BEDOYECTA TRI INYECTABLE', categoria: 'Oncología y Hematología', mes: m, unidades: 1, venta: 300 })), meses.map(m => ({ sku: 'NB1', producto: 'NEUROBION GRAGEAS C/60', categoria: 'Vitaminas , Minerales', mes: m, unidades: 1, venta: 80 }))), ref, ultima);
const cb = { nombre: 'Complejo B', tipo: 'activo', buscar: ['complejo b', 'neurobion', 'bedoyecta'], propios: ['complejo b'], excluir: [], categoria: 'Vitaminas , Minerales', motivo: 'x' };
t('con el filtro de promocionables, Bedoyecta (Oncología, prescripción) no se sugiere y Neurobión sí, por la marca', (() => { const c = CP.coincidencias([cb], evF, CX.promocionable, [])[0]; return c.sku === 'NB1' && /por la marca \(neurobion\)/.test(c.nota); })());
t('sin filtro, Bedoyecta (mayor venta) sí puede salir', CP.coincidencias([cb], evF, null, [])[0].sku === 'B1', CP.coincidencias([cb], evF, null, [])[0]);
const cv = { nombre: 'Vicks', tipo: 'marca', buscar: ['vicks'], propios: ['vicks'], excluir: [], categoria: 'Respiratorios', motivo: 'x' }, cu = { nombre: 'Ambroxol', tipo: 'activo', buscar: ['ambroxol', 'mucosolvan'], propios: ['ambroxol'], excluir: [], categoria: 'Respiratorios', motivo: 'x' };
t('término sin ventas en todo el catálogo = ausente; uno que no está en el top pero no es ausente = no', (() => { const c = CP.coincidencias([cv, cu], ev, CX.promocionable, CX.SIN_VENTAS.terminos); return c[0].ausente === true && c[1].ausente === false; })(), CP.coincidencias([cv, cu], ev, CX.promocionable, CX.SIN_VENTAS.terminos));
t('lo ausente lleva su etiqueta y su línea «Por agregar al catálogo» en el texto', (() => { const f2 = CP.combinar(ev, [], CP.coincidencias([cv], ev, CX.promocionable, CX.SIN_VENTAS.terminos), 'Enero 2026').map(x => ({ ...x, sel: true })); return f2[0].nivel === 'ausente' && /Sin SKU con ventas en 13 meses/.test(CP.ETQ.ausente) && /Por agregar al catálogo \(sin ventas en 13 meses\): Vicks/.test(CP.paraParrilla(f2, 'T')); })());
t('el catálogo sin ventas trae fecha de consulta y no incluye marcas que sí tienen SKU', CX.SIN_VENTAS.consultada === '2026-12-28' && !CX.SIN_VENTAS.terminos.includes('tylenol') && !CX.SIN_VENTAS.terminos.includes('neurobion') && CX.SIN_VENTAS.terminos.includes('vicks'));
t('Mejoral ya no es marca del ácido acetilsalicílico (Mejoralito es pediátrico de paracetamol)', !CX.ideasDelMes(1, null).find(x => x.nombre === 'Ácido acetilsalicílico').buscar.includes('mejoral'));
// Etiqueta «Pediátrico»: solo informa, no excluye ni desmarca
t('detecta pediátricos por el nombre (PED, INF, infantil, PDA) y no confunde otros', ['TEMPRA PED 100 mg/ml', 'MOTRIN INF 2 g/100 ml', 'JARABE INFANTIL', 'BEPANTHEN 5% PDA BOT'].every(CP.esPediatrico) && !['REDOXON 1GR', 'INFLAMAX 50 MG', 'PEDIALYTE SR 60', 'IMPEDANCIA MONITOR'].some(CP.esPediatrico));
const evP = CP.evidencia(filas.concat(meses.map(m => ({ sku: 'P1', producto: 'TEMPRA PED 100 mg/ml', categoria: 'Analgésicos', mes: m, unidades: 1, venta: 70 }))), ref, ultima);
const flP = CP.combinar(evP, CP.topPorCategoria(evP, null, 50), [], 'Enero 2026'), P1 = flP.find(x => x.sku === 'P1');
t('el pediátrico lleva la nota y sigue marcado igual que cualquier otro', P1.notas.includes('Pediátrico (por el nombre del producto)') && P1.sel === true && flP.find(x => x.sku === 'A').notas.length === 0, P1);
t('la nota viaja al Excel', CP.paraExcel(flP.map(x => ({ ...x, sel: true })), ref).includes('Pediátrico (por el nombre del producto)'));
// Tipo de comunicación: banner de venta libre u oferta
t('comunicacion: venta libre = banner; especialidad, categoría de otro tipo y prescripción mal clasificada = solo oferta', CX.comunicacion('Respiratorios', 'A1', 'TABCIN 500') === 'banner' && CX.comunicacion('Dermocosméticos', 'A2', 'CETAPHIL') === 'banner' && CX.comunicacion('Endocrinología', 'A3', 'ALGO') === 'oferta' && CX.comunicacion('Cuidado Personal', '7501109930555', 'ERLEADA') === 'oferta' && CX.comunicacion('Analgésicos', 'A4', 'ALGO SOL INY') === 'oferta');
t('paraExcel y paraParrilla llevan el tipo de comunicación', (() => { const fs = [{ sku: 'A', producto: 'P1', categoria: 'Endocrinología', ideas: [], motivos: [], notas: [], nivel: 'validado', sel: true, tipo: 'oferta', ev: null }, { sku: 'B', producto: 'P2', categoria: 'Respiratorios', ideas: [], motivos: [], notas: [], nivel: 'validado', sel: true, tipo: 'banner', ev: null }]; const x = CP.paraExcel(fs, ref).split('\n'); return x[0].split('\t')[5] === 'Tipo de comunicación' && x[1].split('\t')[5] === 'No OTC · Solo oferta' && x[2].split('\t')[5] === 'OTC · Banner específico' && /SKU A · P1 · No OTC · solo oferta/.test(CP.paraParrilla(fs, 'T')) && /SKU B · P2 · OTC/.test(CP.paraParrilla(fs, 'T')) && !/SKU B · P2 · No OTC/.test(CP.paraParrilla(fs, 'T')); })());
t('dondeEtq y Motivo del Excel: OTC va a banner onsite, No OTC a oferta de producto', (() => { const f = (tipo) => ({ sku: 'A', producto: 'P', categoria: 'c', ideas: [], motivos: ['De lo más vendido'], notas: [], nivel: 'validado', sel: true, tipo, ev: null }); const c = x => CP.paraExcel([x], ref).split('\n')[1].split('\t')[6]; return CP.dondeEtq(f('banner')) === 'Banner onsite específico' && CP.dondeEtq(f('oferta')) === 'Oferta de producto' && /De lo más vendido · Dónde: Banner onsite específico/.test(c(f('banner'))) && /Dónde: Oferta de producto/.test(c(f('oferta'))); })());
// Exclusiones de prescripción y búsqueda completa
t('excluido: SKU de la lista (con o sin «.0»), inyectables por el nombre y no confunde otros', CX.excluido('7501109930555', 'ERLEADA') !== '' && CX.excluido('7501109930555.0', 'x') !== '' && CX.excluido('1', 'CLEXANE SOL INY 40 mg') !== '' && CX.excluido('2', 'TEMPRA 500 mg CPL') === '' && CX.excluido('3', 'INFLAMAX 50') === '' && CX.excluido('4', 'PEDIALYTE SR 60') === '');
const filtroX = (c, x) => CX.promocionable(c) && !(x && CX.excluido(x.sku, x.producto));
const evX = CP.evidencia(filas.concat(meses.map(m => ({ sku: '7501109930555', producto: 'ERLEADA 60 mg', categoria: 'Cuidado Personal', mes: m, unidades: 1, venta: 5000 })), meses.map(m => ({ sku: 'IN1', producto: 'ALGO SOL INY C/1', categoria: 'Alergología', mes: m, unidades: 1, venta: 4000 }))), ref, ultima);
t('el filtro con producto saca Erleada e inyectables del top por categoría', !CP.topPorCategoria(evX, filtroX, 10).some(x => x.sku === '7501109930555' || x.sku === 'IN1') && CP.topPorCategoria(evX, CX.promocionable, 10).some(x => x.sku === '7501109930555'));
t('excluidos(): lista los productos de categorías promocionables que no se sugieren, con motivo', (() => { const l = CP.excluidos(evX, CX.promocionable, CX.excluido); return l.length === 2 && l[0].venta >= l[1].venta && l.every(x => x.motivo); })(), CP.excluidos(evX, CX.promocionable, CX.excluido));
t('las ideas tampoco coinciden con un producto excluido', (() => { const idea = { nombre: 'Algo', tipo: 'marca', buscar: ['algo'], propios: ['algo'], excluir: [], categoria: 'Alergología', motivo: 'x' }; return CP.coincidencias([idea], evX, filtroX, [])[0].sku === null && CP.coincidencias([idea], evX, CX.promocionable, [])[0].sku === 'IN1'; })());
t('unirFilas: agrega los SKU de la búsqueda completa sin duplicar los del top', (() => { const u = CP.unirFilas([{ sku: 'A', mes: '1' }, { sku: 'B', mes: '1' }], [{ sku: 'B', mes: '1' }, { sku: 'C', mes: '1' }, { sku: 'C', mes: '2' }]); return u.length === 4 && u.filter(x => x.sku === 'B').length === 1 && u.filter(x => x.sku === 'C').length === 2; })());
t('con búsqueda completa, una idea sin producto es «ausente» aunque no esté en la lista fechada', (() => { const c = { nombre: 'Zzz', tipo: 'marca', buscar: ['zzz'], propios: ['zzz'], excluir: [], categoria: 'Respiratorios', motivo: 'x' }; return CP.coincidencias([c], ev, CX.promocionable, CX.SIN_VENTAS.terminos)[0].ausente === false && CP.coincidencias([c], ev, CX.promocionable, CX.SIN_VENTAS.terminos, true)[0].ausente === true; })());
// Ideas del mes desde el contexto
const id = CX.ideasDelMes(1, CX.promocionable);
t('ideas de enero: solo categorías promocionables y sin repetir', id.length > 30 && id.every(x => CX.promocionable(x.categoria)) && new Set(id.map(x => x.categoria + '|' + x.nombre)).size === id.length, id.length);
t('ideas de enero: cada una trae motivo, y las de Gastroenterología no entran con el filtro', id.every(x => x.motivo) && !id.some(x => x.categoria === 'Gastroenterología'));
t('ideas de enero: sin filtro entra Gastroenterología', CX.ideasDelMes(1, null).some(x => x.categoria === 'Gastroenterología'));
t('exclusiones: paracetamol descarta tramadol, Avène descarta Cleanance, zinc descarta Stresstabs', (() => { const g = n => id.find(x => x.nombre === n); return g('Paracetamol').excluir.includes('tramadol') && g('Avène').excluir.includes('cleanance') && g('Zinc').excluir.includes('stresstabs'); })());
t('Excel y texto llevan el título de la oferta / temporalidad (Respiratorios y Analgésicos: la temporada respiratoria sigue activa)', (() => { const tm = c => CX.temaDe(c, 1); const f = (c, s) => ({ sku: s, producto: 'P' + s, categoria: c, ideas: [], motivos: [], notas: [], nivel: 'validado', sel: true, tipo: 'banner', ev: null, tema: tm(c) }); const fs = [f('Respiratorios', 'R'), f('Analgésicos', 'N'), f('Gastroenterología', 'G'), f('Categoría sin tema', 'Z')]; const x = CP.paraExcel(fs, ref).split('\n').map(l => l.split('\t')[1]), tx = CP.paraParrilla(fs, 'T'); return tm('Respiratorios') === 'La temporada respiratoria sigue activa' && tm('Analgésicos') === 'La temporada respiratoria sigue activa' && x[1] === 'La temporada respiratoria sigue activa' && x[2] === 'La temporada respiratoria sigue activa' && x[4] === CX.OTROS_TEMA && /RESPIRATORIOS · La temporada respiratoria sigue activa/.test(tx) && /ANALGÉSICOS · La temporada respiratoria sigue activa/.test(tx); })());
t('«Por qué»: cada cifra dice de qué mes es y contra qué se compara; «regular» solo si vendió en ambos meses', (() => { const L = CP.lineaVenta; const a = L({ venta: 1110, unidades: 8, tipico: 472, razon: 1110 / 472, previoVenta: 0 }, '2026-01', 'Redoxon'), b = L({ venta: 63099, unidades: 1063, tipico: 58867, razon: 63099 / 58867, previoVenta: 72160 }, '2026-01', 'Fresubin'), c = L({ venta: 100, unidades: 2, tipico: 0, razon: null, previoVenta: 0 }, '2026-01', 'X'), d = L(null, '2026-01', 'Y'); return /\$1,110 y 8 unidades en enero 2026; es 2\.35 veces su mes típico \(\$472\); en enero 2025 no vendió: despegó este año/.test(a) && /\(regular\)/.test(b) && !/regular/.test(a) && /Base baja/.test(c) && /sin ventas en enero 2026/.test(d); })());
t('tendencia de la categoría dice la dirección y qué significa', /19 % menos que un mes típico \(0\.81 veces\)\. Es una apuesta de prueba/.test(CP.tendenciaCat('Vitaminas', 0.81)) && /más que un mes típico/.test(CP.tendenciaCat('X', 1.4)) && /Sin lectura/.test(CP.tendenciaCat('X', null)));
t('Excel: mensaje, dónde y por qué salen del tema y de las ventas del producto', (() => { const r = { sku: 'A', producto: 'ELEVIT', categoria: 'Vitaminas , Minerales', ideas: [], motivos: [], notas: [], nivel: 'validado', sel: true, tipo: 'banner', tema: 'x', temaTxt: 'Frío y rutina.', ficha: CX.fichaTema('ene-def'), idxCat: 0.81, ev: { venta: 13833, unidades: 38, tipico: 8158, razon: 1.7, previoVenta: 334 } }; const c = CP.paraExcel([r], ref).split('\n')[1].split('\t'); return /Retoma tu rutina/.test(c[13]) && /Home · Redes/.test(c[14]) && /Temporada: Frío y rutina\. Tendencia: Vitaminas , Minerales vendió 19 % menos/.test(c[15]) && /ELEVIT: \$13,833/.test(c[15]); })());
console.log(`calendario-copiar: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
