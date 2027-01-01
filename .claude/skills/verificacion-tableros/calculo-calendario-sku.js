// Regresión de la tercera ronda de correcciones del PR #294:
//  N1. UNA sola función claveSku (calendario-sku.js) para unificar historiales y para las exclusiones regulatorias.
//  N2. El texto «por qué» usa el mismo criterio de antecedente válido que la clasificación.
//  N4. Singular/plural y porcentajes que no esconden lo que decide la regla.
// Series sintéticas; no hay datos de venta reales.
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '../../..');
const CFG = require(RAIZ + '/herramientas/calendario-config.js'), SKU = require(RAIZ + '/herramientas/calendario-sku.js'), CP = require(RAIZ + '/herramientas/calendario-copiar.js'), CX = require(RAIZ + '/herramientas/calendario-contexto.js'), PA = require(RAIZ + '/herramientas/calendario-parrilla.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const con = (cfg, fn) => { try { CFG.usar(cfg); return fn(); } finally { CFG.restablecer(); } };
const leer = f => fs.readFileSync(RAIZ + '/herramientas/' + f, 'utf8');
const sinComentarios = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

// ---- N1. Una sola función ----
t('copiar, contexto y el módulo compartido exponen exactamente la misma función', CP.claveSku === SKU.claveSku && CX.claveSku === SKU.claveSku);
const codigoModulos = ['calendario-copiar.js', 'calendario-contexto.js', 'calendario-parrilla.js', 'calendario-calculo.js', 'calendario-config.js'].map(f => [f, sinComentarios(leer(f))]);
t('ningún otro módulo vuelve a escribir la normalización (ceros iniciales o «.0»)', codigoModulos.every(([f, c]) => !/replace\(\/\^0\+/.test(c) && !/replace\(\/\\\.0\$\//.test(c)), codigoModulos.filter(([f, c]) => /replace\(\/\^0\+|replace\(\/\\\.0\$\//.test(c)).map(x => x[0]));
t('copiar y contexto cargan calendario-sku.js (no definen su propia claveSku)', ['calendario-copiar.js', 'calendario-contexto.js'].every(f => /require\('\.\/calendario-sku\.js'\)/.test(leer(f)) && /root\.CalendarioSku/.test(leer(f)) && !/const claveSku = sku =>/.test(leer(f))));
t('Calendario.html carga calendario-sku.js antes del contexto, de copiar y de la parrilla', (() => { const h = leer('Calendario.html'), i = h.indexOf('calendario-sku.js'); return i > 0 && i < h.indexOf('calendario-contexto.js') && i < h.indexOf('calendario-copiar.js') && i < h.indexOf('calendario-parrilla.js'); })());
t('la parrilla compara las exclusiones con la misma clave (no con el texto exacto)', /claveSku/.test(leer('calendario-parrilla.js')) && !/replace\(\/\\\.0\$\//.test(leer('calendario-parrilla.js')));

const mismos = ['7501109930555', '07501109930555', '007501109930555', ' 7501109930555 ', '7501109930555.0', '07501109930555.0', ' 07501109930555.0 ', 7501109930555, '7501109930555\n'];
t('«X», «0X», «X.0», «0X.0», con espacios y como número son el mismo SKU', new Set(mismos.map(SKU.claveSku)).size === 1 && SKU.claveSku(mismos[0]) === '7501109930555', mismos.map(SKU.claveSku));
t('valores vacíos y raros no fallan y no colisionan con un SKU real', SKU.claveSku(null) === '' && SKU.claveSku(undefined) === '' && SKU.claveSku('') === '' && SKU.claveSku('0') === '0' && SKU.claveSku('000') === '0' && SKU.claveSku('0.0') === '0');
const distintos = ['123', '1230', '12', '120', '101', '11', '10', '100', '1.0', '1', '7501109930555', '7501109930556', '750110993055', '17501109930555'];
t('SKU distintos no colisionan (cada uno con su clave; «1.0» y «1» sí coinciden por la regla del sufijo)', (() => { const k = distintos.map(SKU.claveSku), c = new Set(k); return c.size === distintos.length - 1 && SKU.claveSku('1.0') === SKU.claveSku('1'); })(), distintos.map(SKU.claveSku));
t('la normalización es idempotente', mismos.every(x => SKU.claveSku(SKU.claveSku(x)) === SKU.claveSku(x)));
t('sobre 5,000 SKU numéricos aleatorios sin ceros iniciales ni «.0», la clave es la identidad (sin colisiones)', (() => { let s = 7, malos = 0; const seen = new Set(); for (let i = 0; i < 5000; i++) { s = (s * 1664525 + 1013904223) % 4294967296; const x = String(1 + s * 1000 + i); if (SKU.claveSku(x) !== x || seen.has(x)) malos++; seen.add(x); } return malos === 0; })());

// Historiales: «X» y «X.0» (y con cero) se acumulan, nada se pierde y el código original se conserva para mostrar
const mes = i => CP.sumaMes('2025-01', i);
const f = (sku, i, u, prod) => ({ sku, producto: prod || 'P', categoria: 'Nutrición', mes: mes(i), venta: u * 100, unidades: u });
[['X.0', 'X'], ['X', 'X.0'], ['0X', 'X.0'], ['0X.0', 'X']].forEach(([a, b]) => {
    const X = a.replace('X', '4001234'), Y = b.replace('X', '4001234');
    const filas = []; for (let i = 0; i < 12; i++) filas.push(f(X, i, i === 0 ? 3 : 4)); for (let i = 12; i < 24; i++) filas.push(f(Y, i, i === 12 ? 300 : 2)); filas.push(f(Y, 0, 2));   // enero 2025: 3 u. con un código + 2 u. con el otro
    const ev = CP.evidencia(filas, '2026-01', '2026-12', '2025-01'), e = [...ev.values()][0], total = filas.reduce((s, r) => s + r.venta, 0);
    t(`historial de «${X}» y «${Y}»: una sola fila, con el enero anterior sumado (3 + 2 = 5 u.) y el mes actual completo`, ev.size === 1 && e.previoUnidades === 5 && e.unidades === 300, { n: ev.size, pu: e.previoUnidades, u: e.unidades });
    t(`historial de «${X}» y «${Y}»: no se pierde ni se duplica venta`, e.totalVenta === total, [e.totalVenta, total]);
    t(`historial de «${X}» y «${Y}»: conserva los dos códigos originales y muestra uno de ellos tal cual`, e.skusUnidos.includes(X) && e.skusUnidos.includes(Y) && [X, Y].includes(e.sku), e.skusUnidos);
    t(`historial de «${X}» y «${Y}»: con 5 unidades sumadas hay antecedente válido (A)`, CP.clasificar({ sku: e.sku, producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel, tipo: 'banner', prio: 'P1', ev: e }).codigos.includes('A'));
});
t('dos productos con códigos parecidos pero distintos NO se unifican', (() => { const filas = [f('4001234', 12, 10), f('40012340', 12, 10), f('400123', 12, 10)]; return CP.evidencia(filas, '2026-01', '2026-12', '2025-01').size === 3; })());

// ---- N1. Exclusiones: mismos 9 SKU, mismas formas, antes y después de unificar ----
const lista = [...leer('calendario-contexto.js').match(/const EXCLUIR_SKU = \[[\s\S]*?\];/)[0].matchAll(/sku: '(\d+)'/g)].map(m => m[1]);
t('la lista de exclusión sigue con los 9 SKU originales', lista.length === 9 && new Set(lista).size === 9);
lista.forEach(s => {
    const forma = [s, s + '.0', '0' + s, '0' + s + '.0', ' ' + s + ' '];
    t(`excluido ${s}: se reconoce con y sin «.0», con cero y con espacios`, forma.every(x => !!CX.excluido(x, 'PRODUCTO X') && CX.comunicacion('Cuidado Personal', x, 'PRODUCTO X') === 'oferta'));
    // historial partido en dos formas del mismo código: una fila, solo oferta, sin exposición, en la lista de excluidos
    const filas = []; for (let i = 0; i < 14; i++) filas.push(f(s + '.0', i, 9, 'PRODUCTO X')); for (let i = 12; i < 24; i++) filas.push(f('0' + s, i, 9, 'PRODUCTO X'));
    filas.forEach(r => { r.categoria = 'Cuidado Personal'; });
    const ev = CP.evidencia(filas, '2026-01', '2026-12', '2025-01'), e = [...ev.values()][0];
    const r = { sku: e.sku, producto: 'PRODUCTO X', categoria: 'Cuidado Personal', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel, tipo: CX.comunicacion(e.categoria, e.sku, e.producto), prio: 'P1', canalTema: '', objetivo: 'o', sel: true, ev: e };
    t(`recorrido ${s} con «.0» y con cero unificados: una fila, solo oferta, sin exposición, en la lista de excluidos`, ev.size === 1 && r.tipo === 'oferta' && CP.exposicion(r, 'x').nivel === 'ninguna' && CP.excluidos(ev, CX.promocionable, CX.excluido).length === 1);
    // la parrilla: la regla que detecta «solo oferta» en el Home reconoce el código aunque el texto curado use otro formato
    const ctx = { CP, CX, ref: '2026-01', ev: new Map(), temas: [], tipoDe: (a, b, c) => CX.comunicacion(c, a, b), indice: () => null, ausentes: [] };
    const limpio = PA.armar(2, ctx), colado = JSON.parse(JSON.stringify(limpio)); colado.car[0].items.push({ sku: '0' + s + '.0', nombre: 'X', cat: 'Cuidado Personal' });
    t(`parrilla ${s}: el Home armado cumple las reglas y la regla detecta el código con cero y «.0» colado en un carrusel`, PA.reglas(limpio, ctx)[0].ok === true && PA.reglas(colado, ctx)[0].ok === false, PA.reglas(colado, ctx)[0]);
});
t('SKU vecinos legítimos (un dígito distinto, con cero, con «.0») no se excluyen', lista.every(s => { const v = [String(BigInt(s) + 1n), '0' + String(BigInt(s) - 1n), String(BigInt(s) + 10n) + '.0', s + '0', s.slice(1)]; return v.every(x => !CX.excluido(x, 'JABON LEGITIMO') && CX.comunicacion('Cuidado Personal', x, 'JABON LEGITIMO') === 'banner'); }));
t('la exclusión por nombre (inyectables) sigue igual', !!CX.excluido('999', 'SOLUCION INYECTABLE 1 ML') && !CX.excluido('999', 'CREMA HIDRATANTE'));

// ---- N2. El texto usa el mismo antecedente válido que la clasificación ----
const base = x => Object.assign({ sku: 'S', producto: 'P', categoria: 'Nutrición', venta: 30000, unidades: 300, tipico: 100, razon: null, mesesVentana: 12, mesesActivos: 1, pocaHistoria: true, concentracion: 0.99, nivel: 'bajo', previoVenta: 0, previoUnidades: 0 }, x);
const L = e => CP.lineaVenta(e, '2026-01', 'P');
t('1 unidad el año anterior: el texto NO dice «regular» y explica que no alcanza', (() => { const x = L(base({ previoVenta: 100, previoUnidades: 1 })); return !/regular\)/.test(x) && /1 unidad\)/.test(x) && /menos de 5 unidades, no se toma como antecedente/.test(x); })());
t('4 unidades: sin «regular»; 5 y 6 unidades: «regular»', !/regular\)/.test(L(base({ previoVenta: 400, previoUnidades: 4 }))) && /regular\)/.test(L(base({ previoVenta: 500, previoUnidades: 5 }))) && /regular\)/.test(L(base({ previoVenta: 600, previoUnidades: 6 }))));
t('pesos sin unidades registradas el año anterior: sin «regular» y lo dice', (() => { const x = L(base({ previoVenta: 900, previoUnidades: 0 })), y = L(base({ previoVenta: 900, previoUnidades: null })); return !/regular\)/.test(x) && !/regular\)/.test(y) && /sin dato de unidades/.test(y); })());
t('sin dato del año anterior o sin venta: el texto no cambia', /no hay datos de/.test(L(base({ previoVenta: null }))) && /no vendió/.test(L(base({ previoVenta: 0 }))));
// Coherencia sobre muchas series: «(regular)» solo aparece cuando la clasificación reconoce el antecedente (A), y nunca en una fila D
let sem = 99; const az = () => (sem = (sem * 1664525 + 1013904223) % 4294967296) / 4294967296;
const incoherentes = [];
for (let k = 0; k < 1500; k++) {
    const v = Array.from({ length: 24 }, (_, i) => (az() < (i < 12 ? 0.5 : 0.8) ? Math.round(az() * (az() < 0.4 ? 4 : 25)) : 0)); if (az() < 0.4) v[12] = Math.round(az() * 300);
    const e = [...CP.evidencia(v.map((u, i) => f('S', i, u)).filter(x => x.unidades), '2026-01', '2026-12', '2025-01').values()][0]; if (!e || !(e.venta > 0)) continue;
    const r = { sku: 'S', producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel, tipo: 'banner', prio: 'P1', canalTema: '', objetivo: 'o', sel: true, ev: e }, c = CP.clasificar(r), tx = CP.lineaVenta(e, '2026-01', 'P');
    const regular = /así que vende en ambos meses \(regular\)/.test(tx), antecedente = e.previoVenta > 0 && e.previoUnidades >= 5;
    if (regular !== antecedente) incoherentes.push(['texto vs antecedente', v]);
    if (regular && e.unidades >= 5 && e.nivel !== 'inactivo' && !c.codigos.includes('A')) incoherentes.push(['regular pero no A', v, c.texto]);
    if (c.codigos.includes('D') && regular && e.unidades >= 5 && e.nivel !== 'inactivo') incoherentes.push(['D y regular con 5 o más unidades', v]);
}
t('1,500 series: «regular» ⇔ antecedente válido; nunca «regular» en una fila D ni sin A', incoherentes.length === 0, incoherentes.slice(0, 2));
// Todas las salidas del caso 1 unidad: lista de Excel, ficha, texto de evidencia y clasificación cuentan la misma historia
t('Excel, ficha y evidencia con 1 unidad el año anterior: ninguna dice «regular» y la clase es D', (() => {
    const fil = [f('S', 0, 1), ...Array.from({ length: 12 }, (_, i) => f('S', 12 + i, i === 0 ? 300 : 2))], ev = CP.evidencia(fil, '2026-01', '2026-12', '2025-01'), e = [...ev.values()][0];
    const fl = CP.combinar(ev, CP.topPorCategoria(ev, null, 10), [], 'Enero 2026').map(r => Object.assign(r, { tipo: 'banner', prio: 'P1' })), r = fl[0];
    const excel = CP.paraExcel(fl, '2026-01'), ficha = JSON.stringify(CP.fichaFila(r, '2026-01')), evt = CP.evidenciaTxt(r, '2026-01'), pa = CP.paraParrilla(fl, 'T');
    return CP.clasificar(r).codigos.join('') === 'D' && ![excel, ficha, evt, pa].some(x => /\(regular\)/.test(x)) && /D\. Oportunidad de desarrollo/.test(excel);
})());
t('Excel, ficha y evidencia con 5 unidades el año anterior: «regular» y clase A coinciden', (() => {
    const fil = [f('S', 0, 5), ...Array.from({ length: 12 }, (_, i) => f('S', 12 + i, i === 0 ? 300 : 2))], ev = CP.evidencia(fil, '2026-01', '2026-12', '2025-01');
    const fl = CP.combinar(ev, CP.topPorCategoria(ev, null, 10), [], 'Enero 2026').map(r => Object.assign(r, { tipo: 'banner', prio: 'P1' })), r = fl[0];
    return CP.clasificar(r).codigos.includes('A') && /\(regular\)/.test(JSON.stringify(CP.fichaFila(r, '2026-01')));
})());

// ---- N4. Singular y plural; porcentajes que no esconden la regla ----
t('1 unidad en singular y varias en plural (línea de venta)', /y 1 unidad en enero 2026/.test(L(base({ unidades: 1 }))) && /y 2 unidades en enero 2026/.test(L(base({ unidades: 2 }))) && /y 1,234 unidades/.test(L(base({ unidades: 1234 }))));
t('«Vendió solo 1 unidad» y «solo 4 unidades»', (() => { const tx = u => CP.clasificar({ sku: 'S', producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: 'bajo', tipo: 'banner', prio: 'P1', ev: base({ previoVenta: 100 * u, previoUnidades: u }) }).falta.join(' | '); return /Vendió solo 1 unidad el mismo mes/.test(tx(1)) && /Vendió solo 4 unidades el mismo mes/.test(tx(4)); })());
t('«con venta en 1 mes previo» (singular) y «3 meses previos»', (() => { const tx = n => CP.clasificar({ sku: 'S', producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: 'bajo', tipo: 'banner', prio: 'P1', ev: base({ previoVenta: null, previoUnidades: null, mesesActivos: n, pocaHistoria: n < 3, concentracion: 0.2 }) }).texto; return /con venta en 3 meses previos/.test(tx(3)) && !/1 meses/.test(tx(1)); })());
const concTxt = (c, cfg) => con(cfg || {}, () => { const r = { sku: 'S', producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: 'bajo', tipo: 'banner', prio: 'P1', ev: base({ concentracion: c, previoVenta: 0, previoUnidades: 0 }) }, x = CP.clasificar(r).falta.join(' | ').match(/reúne ([\d.]+) %/); return x ? x[1] : null; });
t('concentración 99.7 %: se muestra «99.7», no «100»', concTxt(0.997) === '99.7', concTxt(0.997));
t('concentración 100 %: se muestra «100»', concTxt(1) === '100');
t('concentración 80.4 %: no se muestra como «80» cuando la regla dice «más de 80 %»', concTxt(0.804) === '80.4', concTxt(0.804));
t('concentración 80.04 %: se muestran los decimales necesarios («80.04»)', concTxt(0.8004) === '80.04', concTxt(0.8004));
t('concentración 85 %: se muestra sin decimales', concTxt(0.85) === '85');
t('con el umbral en 90 %, una concentración de 90.2 % se muestra «90.2»', concTxt(0.902, { CONCENTRACION_COMPRA_PUNTUAL_PCT: 90 }) === '90.2');
t('en el umbral exacto (80.0 %) no se llama compra puntual y no hay texto', concTxt(0.8) === null);
const caidaTxt = (act, prev, cfg) => con(cfg || {}, () => { const r = { sku: 'S', producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: 'bajo', tipo: 'banner', prio: 'P1', ev: base({ unidades: act, venta: act * 100, previoUnidades: prev, previoVenta: prev * 100, mesesActivos: 12, pocaHistoria: false, razon: 5, concentracion: 0.2 }) }, x = CP.clasificar(r).falta.join(' | ').match(/Cae ([\d.]+) %/); return x ? x[1] : null; });
t('caída de 99.7 %: se muestra «99.7», no «100»', caidaTxt(30, 10000) === '99.7', caidaTxt(30, 10000));
t('caída exacta de 20 %: se muestra «20» y restringe', caidaTxt(80, 100) === '20');
t('caída de 20.4 %: se muestra «20» (no baja del umbral); de 19.9 %: no hay texto porque no restringe', caidaTxt(796, 1000) === '20' && caidaTxt(801, 1000) === null, [caidaTxt(796, 1000), caidaTxt(801, 1000)]);
t('el porcentaje mostrado coincide con lo que decide la regla en 1,000 casos con umbrales variados', (() => { let malos = 0; for (let i = 0; i < 1000; i++) { const pct = 50 + Math.floor(az() * 50), c = (pct + az() * (100 - pct)) / 100, x = concTxt(c, { CONCENTRACION_COMPRA_PUNTUAL_PCT: pct }); if (c * 100 > pct + 1e-6) { if (x === null || !(+x > pct) || (c < 1 && +x >= 100) || Math.abs(+x - c * 100) > 0.51) malos++; } else if (x !== null) malos++; } return malos === 0; })());
t('la explicación de exposición también cita la caída sin redondear hacia 100', (() => { const e = base({ unidades: 20, venta: 2000, previoUnidades: 1000, previoVenta: 100000, mesesActivos: 12, pocaHistoria: false, razon: 5, concentracion: 0.2, nivel: 'validado' }), x = CP.exposicion({ sku: 'S', producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: 'validado', tipo: 'banner', prio: 'P1', canalTema: '', objetivo: 'o', ev: e }, 'x'); return x.nivel === 'secundaria' && /cae 98 %/.test(x.razon); })());

console.log(`calendario-sku: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
