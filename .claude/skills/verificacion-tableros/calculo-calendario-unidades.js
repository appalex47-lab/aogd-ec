// N6 (tercera auditoría del PR #294): las unidades vacías, nulas o ausentes NO son un cero real.
// Se distingue «sin dato de unidades» (null) de 0 real; la clasificación y la exposición no cambian. Series sintéticas.
const path = require('path');
const RAIZ = path.resolve(__dirname, '../../..');
const CP = require(RAIZ + '/herramientas/calendario-copiar.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const mes = i => CP.sumaMes('2025-01', i);
const fila = (i, u, v, extra) => Object.assign({ sku: 'S', producto: 'P', categoria: 'Nutrición', mes: mes(i), venta: v === undefined ? (u || 0) * 100 : v, unidades: u }, extra || {});
const cola = i0 => Array.from({ length: 11 }, (_, k) => fila(i0 + k, 2));
const evid = filas => [...CP.evidencia(filas, '2026-01', '2026-12', '2025-01').values()][0];
const reg = (e, x) => Object.assign({ sku: e.sku, producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel, tipo: 'banner', prio: 'P1', canalTema: '', objetivo: 'o', sel: true, ev: e }, x || {});
const L = e => CP.lineaVenta(e, '2026-01', 'P'), clas = e => CP.clasificar(reg(e)), expo = e => CP.exposicion(reg(e), 'x');
const VACIOS = [['null', null], ['undefined', undefined], ['cadena vacía', ''], ['espacios', '   ']];
const sinCampo = (i, v) => { const r = fila(i, 0, v); delete r.unidades; return r; };

// ---- Año anterior ----
VACIOS.forEach(([nom, u]) => {
    const e = evid([fila(0, u, 900), fila(12, 300), ...cola(13)]);
    t(`año anterior con unidades «${nom}» y venta positiva: previoUnidades es null (no 0)`, e.previoUnidades === null && e.previoVenta === 900, [e.previoUnidades, e.previoVenta]);
    t(`año anterior «${nom}»: el texto dice «sin dato de unidades» y no «0 unidades»`, /\(sin dato de unidades\)/.test(L(e)) && !/\(0 unidades\)/.test(L(e)), L(e));
    t(`año anterior «${nom}»: la explicación habla de unidades sin registrar, no de «solo 0 unidades»`, (() => { const f = clas(e).falta.join(' | '); return /sin unidades registradas/.test(f) && !/solo 0 unidades/.test(f); })());
});
t('año anterior con el campo de unidades ausente: también es «sin dato»', (() => { const e = evid([sinCampo(0, 900), fila(12, 300), ...cola(13)]); return e.previoUnidades === null && /\(sin dato de unidades\)/.test(L(e)); })());
{ const e = evid([fila(0, 0, 900), fila(12, 300), ...cola(13)]);
  t('año anterior con cero unidades REAL (y venta): previoUnidades es 0 y se dice «0 unidades»', e.previoUnidades === 0 && /\(0 unidades\)/.test(L(e)) && /Vendió solo 0 unidades/.test(clas(e).falta.join(' | ')), [e.previoUnidades, L(e)]); }
[[1, 'D'], [4, 'D'], [5, 'A'], [6, 'A']].forEach(([u, c]) => { const e = evid([fila(0, u), fila(12, 300), ...cola(13)]); t(`año anterior con ${u} unidades: previoUnidades ${u} y clase ${c}`, e.previoUnidades === u && clas(e).codigos.join('').startsWith(c), [e.previoUnidades, clas(e).codigos]); });
t('año anterior sin ninguna fila (SKU sin venta ese mes con datos): 0, no «sin dato»', (() => { const e = evid([fila(12, 300), ...cola(13)]); return e.previoUnidades === 0 && e.previoVenta === 0 && /no vendió/.test(L(e)); })());
t('año anterior sin cobertura de datos: sigue null en pesos y en unidades', (() => { const filas = Array.from({ length: 6 }, (_, i) => fila(i + 6, 5)); const e = [...CP.evidencia(filas, '2026-01', '2026-12', '2025-07').values()][0]; return e.previoVenta === null && e.previoUnidades === null; })());
t('dos filas del mismo mes anterior, una con unidades y otra vacía: suma lo que hay (no es «sin dato»)', (() => { const e = evid([fila(0, 3), fila(0, null, 200), fila(12, 300), ...cola(13)]); return e.previoUnidades === 3 && e.previoVenta === 500; })());
t('dos códigos del mismo producto (con cero) con unidades 3 y 2 el mes anterior: 5 (sin cambio respecto a N1)', (() => { const e = evid([fila(0, 3), fila(0, 2, undefined, { sku: '0S' }), fila(12, 300), ...cola(13)]); return e.previoUnidades === 5; })());

// ---- Mes actual ----
VACIOS.forEach(([nom, u]) => {
    const e = evid([fila(0, 6), fila(12, u, 5000), ...cola(13)]);
    t(`mes actual con unidades «${nom}» y venta positiva: unidades es null y la venta no cambia`, e.unidades === null && e.venta === 5000, [e.unidades, e.venta]);
    t(`mes actual «${nom}»: «sin dato de unidades», sin «0 unidades» ni «base baja»`, /\$5,000 \(sin dato de unidades\) en enero 2026/.test(L(e)) && !/0 unidades/.test(L(e)) && !/Base baja/.test(L(e)), L(e));
    t(`mes actual «${nom}»: la explicación dice que falta el dato, no «menos de 5 unidades»`, (() => { const f = clas(e).falta.join(' | '); return /Sin dato de unidades en el mes/.test(f) && !/Menos de 5 unidades/.test(f); })());
    t(`mes actual «${nom}»: la exposición no es principal ni secundaria y el Excel deja la celda vacía`, (() => { const x = expo(e).nivel, ex = CP.paraExcel([reg(e)], '2026-01'); return x === 'tactica' && !/NaN|undefined|null/.test(ex); })());
});
{ const e = evid([fila(0, 6), fila(12, 0, 5000), ...cola(13)]);
  t('mes actual con cero unidades REAL (y venta): unidades 0, «0 unidades» y «base baja»', e.unidades === 0 && /y 0 unidades en enero 2026/.test(L(e)) && /Base baja/.test(L(e)) && /Menos de 5 unidades/.test(clas(e).falta.join(' | ')), L(e)); }
{ const e = evid([fila(0, 6), fila(12, 300), ...cola(13)]);
  t('mes actual con unidades positivas: sin cambios (300, «300 unidades», sin «base baja»)', e.unidades === 300 && /y 300 unidades/.test(L(e)) && !/Base baja/.test(L(e))); }
t('mes actual sin ninguna fila (SKU sin venta ese mes): 0 unidades y 0 venta, no «sin dato»', (() => { const e = evid([fila(0, 6), fila(13, 2), fila(14, 2)]); return e.unidades === 0 && e.venta === 0; })());
t('mes actual con una fila sin unidades y otra con 4: suma 4 (hay dato)', (() => { const e = evid([fila(0, 6), fila(12, 4), fila(12, null, 300), ...cola(13)]); return e.unidades === 4 && e.venta === 700; })());

// ---- Consistencia entre evidencia y clasificación; los casos que ya funcionaban no cambian ----
let sem = 4242; const az = () => (sem = (sem * 1664525 + 1013904223) % 4294967296) / 4294967296;
const dif = [], nulos = [];
for (let k = 0; k < 600; k++) {
    const v = Array.from({ length: 24 }, (_, i) => (az() < (i < 12 ? 0.5 : 0.8) ? Math.round(az() * (az() < 0.35 ? 4 : 30)) : 0)); if (az() < 0.4) v[12] = Math.round(az() * 400);
    const vacio = new Set([0, 12].filter(() => az() < 0.4));   // a veces las unidades de enero de 2025 o de 2026 vienen vacías
    const base = v.map((u, i) => fila(i, u)).filter(x => x.unidades), conNull = base.map(x => (x.mes === mes(0) && vacio.has(0)) || (x.mes === mes(12) && vacio.has(12)) ? Object.assign({}, x, { unidades: null }) : x), conCero = conNull.map(x => x.unidades === null ? Object.assign({}, x, { unidades: 0 }) : x);
    const a = evid(conNull), b = evid(conCero); if (!a || !b) continue;
    const ca = clas(a), cb = clas(b), xa = expo(a), xb = expo(b);
    if (ca.codigos.join() !== cb.codigos.join() || xa.nivel !== xb.nivel || a.venta !== b.venta || a.previoVenta !== b.previoVenta || a.nivel !== b.nivel) dif.push([v, [...vacio], ca.codigos, cb.codigos, xa.nivel, xb.nivel]);
    if (!vacio.has(0) && !vacio.has(12) && (a.unidades !== b.unidades || a.previoUnidades !== b.previoUnidades)) dif.push(['sin vacíos y distinto', v]);
    const ex = CP.paraExcel([reg(a)], '2026-01'), txt = L(a) + clas(a).texto + clas(a).falta.join('|') + expo(a).razon; if (/NaN|undefined|\bnull\b/.test(ex + txt)) nulos.push([v, [...vacio]]);
}
t('600 series con unidades vacías al azar: la clasificación (A/B/C/D), la exposición, la venta y el nivel son idénticos a tratarlas como 0', dif.length === 0, dif.slice(0, 2));
t('600 series: ningún texto ni Excel contiene NaN, undefined ni null', nulos.length === 0, nulos.slice(0, 2));
t('sin unidades vacías, la evidencia es la de siempre (valores numéricos)', (() => { const e = evid([fila(0, 5), fila(12, 300), ...cola(13)]); return typeof e.unidades === 'number' && typeof e.previoUnidades === 'number'; })());

console.log(`calendario-unidades: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
