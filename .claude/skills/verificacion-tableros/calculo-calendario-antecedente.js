// Regresión de dos correcciones del Calendario (auditoría del PR #294):
//  1. Antecedente válido: el mismo mes del año anterior debe tener al menos 5 unidades (el mismo piso que B) para sostener A y eximir de la revisión de compra puntual.
//  2. Exclusión regulatoria independiente del formato del SKU (cero inicial, «.0», espacios, número o texto).
// Todas las series son sintéticas; no hay SKU de venta ni cifras reales salvo la lista de exclusión que ya vive en el código.
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '../../..');
const CFG = require(RAIZ + '/herramientas/calendario-config.js'), CP = require(RAIZ + '/herramientas/calendario-copiar.js'), CX = require(RAIZ + '/herramientas/calendario-contexto.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const con = (cfg, fn) => { try { CFG.usar(cfg); return fn(); } finally { CFG.restablecer(); } };

const serie = (sku, vals, cat, prod) => vals.map((v, i) => ({ sku, producto: prod || 'P', categoria: cat || 'Nutrición', mes: CP.sumaMes('2025-01', i), venta: v * 100, unidades: v })).filter(x => x.unidades);
const evid = filas => [...CP.evidencia(filas, '2026-01', '2026-12', '2025-01').values()][0];
const fila = (e, extra) => Object.assign({ sku: e.sku, producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel, tipo: 'banner', prio: 'P1', canalTema: '', objetivo: 'o', sel: true, ev: e }, extra || {});
const cola = Array(11).fill(2);
// enero 2025 = u unidades; resto de 2025 sin venta; enero 2026 = act; el resto de 2026 vende 2 al mes (SKU vigente)
const unaVez = (u, act) => [u, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, act === undefined ? 300 : act, ...cola];
const veredicto = e => { const c = CP.clasificar(fila(e)); return { cod: c.codigos.join(''), expo: CP.exposicion(fila(e), 'x').nivel, c }; };

// ---- 1. Antecedente de 0, 1, 4, 5 y 6 unidades con un solo mes activo y compra concentrada ----
[[0, 'D', 'tactica'], [1, 'D', 'tactica'], [4, 'D', 'tactica'], [5, 'A', 'principal'], [6, 'A', 'principal']].forEach(([u, cod, expo]) => {   // con 5 o 6 unidades también hay B (pesos y unidades suben mucho): basta con que incluya A
    const e = evid(serie('S', unaVez(u))), v = veredicto(e);
    t(`antecedente de ${u} unidades (1 mes activo, 98 % de concentración): clase ${cod}, exposición ${expo}`, (cod === 'A' ? v.cod.startsWith('A') : v.cod === cod) && v.expo === expo, { previoU: e.previoUnidades, activos: e.mesesActivos, conc: e.concentracion, ...v, c: undefined });
});
t('antecedente de 4 unidades: explica que no alcanza el piso y que puede ser compra puntual', (() => { const c = veredicto(evid(serie('S', unaVez(4)))).c; return c.falta.some(f => /al menos 5/.test(f)) && c.falta.some(f => /compra puntual/.test(f)); })());
t('antecedente de 5 unidades: el texto de la clase lo cita', /al menos 5 unidades/.test(veredicto(evid(serie('S', unaVez(5)))).c.texto));
t('antecedente de 1 unidad con un solo mes activo y sin concentración alta no es A (poca historia)', (() => { const e = evid(serie('S', [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8])); return !veredicto(e).cod.includes('A') && veredicto(e).expo !== 'principal'; })());

// ---- Frontera con datos incompletos ----
t('antecedente sin unidades registradas (pesos sí): no cuenta como base', (() => { const f = serie('S', unaVez(0)).concat([{ sku: 'S', producto: 'P', categoria: 'Nutrición', mes: '2025-01', venta: 900, unidades: 0 }]); const e = evid(f); return !veredicto(e).cod.includes('A'); })());
t('sin cobertura del año anterior (previoVenta nulo): no cambia, sigue la ruta de venta regular', (() => { const f = Array.from({ length: 8 }, (_, i) => ({ sku: 'S', producto: 'P', categoria: 'Nutrición', mes: CP.sumaMes('2025-05', i), venta: 500, unidades: 5 })); const e = [...CP.evidencia(f, '2025-12', '2025-12', '2025-05').values()][0]; return e.previoVenta === null && /un solo año|solo hay un año/.test(CP.clasificar(fila(e)).texto); })());

// ---- Combinaciones con los dos criterios configurables (poca historia y concentración) ----
const regular = [0, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4];   // 2025: meses con venta, enero sin ella
const con2025 = (u, act) => [u, ...regular.slice(1), act, ...cola];
t('antecedente 4 u. + historia regular + repunte ≥1.3× → A por repunte (sin depender del antecedente)', (() => { const v = veredicto(evid(serie('S', con2025(4, 40)))); return v.cod === 'A' && /repunta/.test(v.c.texto); })());
t('antecedente 4 u. + historia regular + sin repunte → no es A', (() => { const v = veredicto(evid(serie('S', con2025(4, 5)))); return !v.cod.includes('A'); })());
t('antecedente 5 u. + historia regular + sin repunte → A por antecedente', (() => { const v = veredicto(evid(serie('S', con2025(5, 5)))); return v.cod === 'A' && /mismo mes del año anterior/.test(v.c.texto); })());
t('antecedente 5 u. con poca historia y compra concentrada → A (el antecedente exime de ambos criterios)', veredicto(evid(serie('S', unaVez(5)))).cod.startsWith('A'));
t('antecedente 4 u. con poca historia y compra concentrada → D, producto nuevo o compra puntual', (() => { const v = veredicto(evid(serie('S', unaVez(4)))); return v.cod === 'D' && /nuevo, relanzado o con compra puntual/.test(v.c.texto); })());
// La interacción con los parámetros configurables: con la configuración más exigente, 5 unidades siguen bastando y 4 siguen sin bastar
t('configuración más exigente (12 meses, 50 %): antecedente de 5 u. sigue siendo A; de 4 u. no', con({ MESES_MIN_CON_VENTA: 12, CONCENTRACION_COMPRA_PUNTUAL_PCT: 50 }, () => veredicto(evid(serie('S', unaVez(5)))).cod.startsWith('A') && !veredicto(evid(serie('S', unaVez(4)))).cod.includes('A')));
t('configuración más laxa (1 mes, 100 %): antecedente de 4 u. sigue sin bastar si la historia es de un mes sin repunte medible', con({ MESES_MIN_CON_VENTA: 1, CONCENTRACION_COMPRA_PUNTUAL_PCT: 100 }, () => { const v = veredicto(evid(serie('S', unaVez(4)))); return v.cod !== 'A' || /repunta/.test(v.c.texto); }));
t('antecedente de 5 unidades con caída fuerte: sigue A pero baja a exposición secundaria', (() => { const e = evid(serie('S', [30, ...Array(11).fill(2), 5, ...cola])); const v = veredicto(e); return v.cod.includes('A') && v.expo !== 'principal'; })());
t('B exige el mismo piso: con 4 unidades previas no hay B aunque los pesos suban', (() => { const e = evid(serie('S', [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 40, ...cola])); return !veredicto(e).cod.includes('B'); })());
t('todo B trae A (el piso de B y el del antecedente coinciden)', (() => { const e = evid(serie('S', [10, ...Array(11).fill(3), 40, ...cola])); const v = veredicto(e); return v.cod.includes('B') ? v.cod.includes('A') : true; })());

// ---- Invariantes con datos aleatorios y configuraciones válidas ----
let sem = 20260101; const az = () => (sem = (sem * 1664525 + 1013904223) % 4294967296) / 4294967296;
const CONFS = [{}, { MESES_MIN_CON_VENTA: 1 }, { MESES_MIN_CON_VENTA: 12 }, { CONCENTRACION_COMPRA_PUNTUAL_PCT: 50 }, { CONCENTRACION_COMPRA_PUNTUAL_PCT: 100 }, { CAIDA_UNIDADES_PRINCIPAL_PCT: 1 }, { MESES_MIN_CON_VENTA: 12, CONCENTRACION_COMPRA_PUNTUAL_PCT: 50, CAIDA_UNIDADES_PRINCIPAL_PCT: 1, INDICE_MIN_P2: 3 }];
const malos = [];
for (let k = 0; k < 800; k++) {
    const v = Array.from({ length: 24 }, (_, i) => (az() < (i < 12 ? 0.5 : 0.8) ? Math.round(az() * (az() < 0.3 ? 4 : 25)) : 0)); if (az() < 0.35) v[12] = Math.round(az() * 300);
    const e = evid(serie('S', v)); if (!e) continue;
    CONFS.forEach(cfg => con(cfg, () => {
        const c = CP.clasificar(fila(e)), x = CP.exposicion(fila(e), 'x'), tieneAntec = e.previoVenta > 0 && e.previoUnidades >= 5;
        const A = c.codigos.includes('A'), B = c.codigos.includes('B'), C = c.codigos.includes('C'), D = c.codigos.includes('D');
        if (D && (A || B || C)) malos.push(['D con A/B/C', v, cfg]);
        if (B && !tieneAntec) malos.push(['B sin antecedente válido', v, cfg]);
        if (B && !A) malos.push(['B sin A', v, cfg]);
        if (A && !tieneAntec && !/repunta|forma regular/.test(c.texto)) malos.push(['A sin antecedente ni repunte ni venta regular', v, cfg, c.texto]);
        if (e.previoVenta > 0 && e.previoUnidades < 5 && /vendió también en el mismo mes/.test(c.texto)) malos.push(['antecedente de menos de 5 contado', v, cfg]);
        if (x.nivel === 'principal' && !(A || B)) malos.push(['principal sin A/B', v, cfg]);
        if (x.nivel === 'principal' && (c.caida !== null || e.unidades < 5)) malos.push(['principal con caída o menos de 5 u.', v, cfg]);
    }));
}
t('800 series × 7 configuraciones: ninguna clasificación ni exposición contradictoria', malos.length === 0, malos.slice(0, 2));

// ---- 2. Exclusión regulatoria independiente del formato del SKU ----
const fuente = fs.readFileSync(RAIZ + '/herramientas/calendario-contexto.js', 'utf8');
const lista = [...fuente.match(/const EXCLUIR_SKU = \[[\s\S]*?\];/)[0].matchAll(/sku: '(\d+)'/g)].map(m => m[1]);
t('la lista de exclusión no cambió: sigue con los 9 SKU originales', lista.length === 9 && new Set(lista).size === 9 && lista.every(s => /^\d{13}$/.test(s)), lista.length);
t('claveSku de contexto y de copiar coinciden en TODAS las entradas, incluido el sufijo «.0» (sin excepciones)', ['0123', '00123', '123', ' 0123 ', '123.0', '0123.0', ' 0123.0 ', '', null, undefined, 0, '0', '00', '0.0', 7501109930555, '07501109930555', '7501109930555.0'].every(x => CX.claveSku(x) === CP.claveSku(x)));
t('claveSku: con y sin cero inicial dan la misma clave', CP.claveSku('0123') === CP.claveSku('123') && CX.claveSku('0123') === CX.claveSku('123'));
const formas = s => [s, '0' + s, '00' + s, ' ' + s + ' ', '0' + s + '.0', s + '.0', Number(s), String(Number(s))];
lista.forEach(s => {
    t(`excluido ${s}: se reconoce en todas sus representaciones`, formas(s).every(f => !!CX.excluido(f, 'PRODUCTO X')), formas(s).filter(f => !CX.excluido(f, 'PRODUCTO X')));
    t(`comunicacion ${s}: «solo oferta» en todas sus representaciones, aun en categoría promocionable`, formas(s).every(f => CX.comunicacion('Cuidado Personal', f, 'PRODUCTO X') === 'oferta'));
});
t('un SKU que no está en la lista, con cero inicial, sigue siendo banner (sin sobre-exclusión)', CX.comunicacion('Cuidado Personal', '0123456789012', 'JABON X') === 'banner' && CX.comunicacion('Cuidado Personal', '123456789012', 'JABON X') === 'banner');
t('la exclusión por nombre (inyectable) sigue funcionando', !!CX.excluido('0999', 'SOLUCION INYECTABLE 5 ML'));

// Recorrido completo: unificación de códigos en evidencia → comunicación → clasificación → exposición → regulatorio → filtro de «Calendario.html»
lista.forEach(s => {
    [['exacto primero, con cero después', s, '0' + s], ['con cero primero, exacto después', '0' + s, s]].forEach(([nom, a, b]) => {
        const f = []; for (let i = 0; i < 24; i++) { const mes = CP.sumaMes('2025-01', i); if (i < 14) f.push({ sku: a, producto: 'PRODUCTO RX', categoria: 'Cuidado Personal', mes, venta: 900, unidades: 9 }); if (i >= 12) f.push({ sku: b, producto: 'PRODUCTO RX', categoria: 'Cuidado Personal', mes, venta: 900, unidades: 9 }); }
        const ev = CP.evidencia(f, '2026-01', '2026-12', '2025-01'), e = [...ev.values()][0], tipo = CX.comunicacion(e.categoria, e.sku, e.producto);
        const r = fila(e, { tipo, prio: 'P1', categoria: 'Cuidado Personal' }), x = CP.exposicion(r, 'x'), rg = CP.regulatorioDe(r);
        const filtro = CX.promocionable('Cuidado Personal') && !CX.excluido(e.sku, e.producto);
        t(`recorrido ${s} (${nom}): un solo SKU, «solo oferta», sin exposición promocional ni banner`, ev.size === 1 && tipo === 'oferta' && x.nivel === 'ninguna' && !/banner/i.test(rg.comunicacion + rg.estatus) && filtro === false, { sku: e.sku, tipo, nivel: x.nivel, est: rg.estatus });
        t(`recorrido ${s} (${nom}): figura en la lista de excluidos que se muestra a Regulatorio`, CP.excluidos(ev, CX.promocionable, CX.excluido).length === 1);
    });
});
t('ningún SKU excluido, en ninguna representación, recibe exposición principal, secundaria o táctica', lista.every(s => formas(s).every(f => { const e = { sku: f, producto: 'PRODUCTO X', categoria: 'Cuidado Personal', venta: 5000, unidades: 50, previoVenta: 3000, previoUnidades: 30, tipico: 100, razon: 5, mesesVentana: 12, mesesActivos: 12, pocaHistoria: false, concentracion: 0.2, nivel: 'validado' }; return CP.exposicion(fila(e, { sku: f, tipo: CX.comunicacion('Cuidado Personal', f, 'PRODUCTO X'), prio: 'P1' }), 'x').nivel === 'ninguna'; })));

console.log(`calendario-antecedente: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
