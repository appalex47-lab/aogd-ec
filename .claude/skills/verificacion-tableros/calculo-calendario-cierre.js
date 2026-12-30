// Cierre técnico del Calendario 2027 (PR #294): una sola clave de SKU en todo el cálculo, formatos de SKU equivalentes frente a ambiguos,
// contrato único de prioridad, evidencia trazable y reproducible, contrato de CFG.usar() y riesgos conocidos fijados como prueba. Series sintéticas.
const RAIZ = require('path').resolve(__dirname, '../../..');
const SKU = require(RAIZ + '/herramientas/calendario-sku.js'), CX = require(RAIZ + '/herramientas/calendario-contexto.js'), CP = require(RAIZ + '/herramientas/calendario-copiar.js'),
    CC = require(RAIZ + '/herramientas/calendario-calculo.js'), CFG = require(RAIZ + '/herramientas/calendario-config.js'), PA = require(RAIZ + '/herramientas/calendario-parrilla.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const falla = fn => { try { fn(); return null; } catch (e) { return e.message; } };
const con = (cfg, fn) => { try { CFG.usar(cfg); return fn(); } finally { CFG.restablecer(); } };
let sem = 20271; const az = () => (sem = (sem * 1664525 + 1013904223) % 4294967296) / 4294967296, pick = a => a[Math.floor(az() * a.length)];

// ============ A. Formatos de SKU: equivalentes (se unifican) frente a ambiguos (no se interpretan) ============
const clave = SKU.claveSku, est = v => SKU.formatoSku(v).estado;
[['0123', '123'], ['123.0', '123'], ['123.00', '123'], ['123.000', '123'], ['"0123"', '123'], ["'0123'", '123'], ['\u201C0123\u201D', '123'], ['\u20180123\u2019', '123'], ['  0123  ', '123'], ['0123.00', '123'], [' "0123.0" ', '123'], ['000123', '123'], [123, '123'], ['A-01', 'A-01']]
    .forEach(([a, b]) => t(`equivalente: ${JSON.stringify(a)} es el mismo SKU que ${JSON.stringify(b)}`, clave(a) === clave(b) && ['exacto', 'equivalente'].includes(est(a)), [clave(a), est(a)]));
['7.5E+12', '7.5e12', '1E5', '+123', '-123', '+0123', '123.50', '123.', '.5', "'0123", '"0123', '\u201C0123\u2019', '0123"', 1e21, 12345678901234567890, 0.5, -7]
    .forEach(v => t(`ambiguo: ${JSON.stringify(v)} no se interpreta como otro SKU`, est(v) === 'ambiguo' && clave(v) === String(v).trim() && !!SKU.formatoSku(v).motivo, SKU.formatoSku(v)));
t('un ambiguo nunca se une con el SKU que «parece» ser', clave('7.5E+12') !== '7500000000000' && clave('+123') !== '123' && clave('123.50') !== '123' && clave('-123') !== '123' && clave('1E5') !== '100000');
t('vacío, nulo, indefinido y solo espacios: sin código', [null, undefined, '', '   ', '""', "''"].every(v => est(v) === 'vacio' && clave(v) === ''));
t('ceros: «0», «00» y «0.0» son el cero; «100», «10.0» y «1000» no se confunden', clave('0') === '0' && clave('00') === '0' && clave('0.0') === '0' && clave('100') === '100' && clave('10.0') === '10' && clave('100.0') === '100' && clave('1.000') === '1' && clave('1000') === '1000' && clave('10') !== clave('100'));
t('SKU vecinos legítimos no se unen (último dígito, ceros internos, orden)', [['7501109930555', '7501109930556'], ['123', '1023'], ['0123', '1230'], ['123', '321'], ['10', '1.5']].every(([a, b]) => clave(a) !== clave(b)));
t('cadenas largas (30 dígitos) se conservan completas; solo se quitan ceros iniciales', clave('9'.repeat(30)) === '9'.repeat(30) && clave('000' + '1234567890'.repeat(3)) === '1234567890'.repeat(3) && est('9'.repeat(30)) === 'exacto');
t('un número de JavaScript sin pérdida es exacto; uno que ya perdió dígitos es ambiguo', est(7501109930555) === 'exacto' && est(Number.MAX_SAFE_INTEGER) === 'exacto' && est(Number.MAX_SAFE_INTEGER + 2) === 'ambiguo');
t('la clave es idempotente (también en ambiguos)', ['0123', '123.00', '"0123"', '7.5E+12', '+123', '123.50', "'0123", '  X1  ', 123, null].every(v => clave(clave(v)) === clave(v)));
t('el original no se modifica (visualización y trazabilidad)', (() => { const o = ' "0123.00" '; return SKU.formatoSku(o).original === o; })());
{ // colisiones: 3,000 SKU canónicos con todas sus variantes equivalentes; los ambiguos nunca caen en un canónico
    const canon = new Set(); while (canon.size < 3000) { const n = 5 + Math.floor(az() * 10); let s = String(1 + Math.floor(az() * 9)); for (let i = 1; i < n; i++) s += Math.floor(az() * 10); canon.add(s); }
    let malos = 0, choque = 0; const vistos = new Map();
    canon.forEach(c => { const vs = [c, '0' + c, '00' + c, c + '.0', c + '.00', '"' + c + '"', "'" + c + "'", ' ' + c + ' ', '"0' + c + '.0"']; if (!vs.every(v => clave(v) === c)) malos++;
        [c + 'E+2', '+' + c, '-' + c, c + '.5', "'" + c].forEach(v => { if (canon.has(clave(v))) choque++; }); if (vistos.has(c)) choque++; vistos.set(c, 1); });
    t('3,000 SKU y sus 9 variantes equivalentes cada uno: todas dan el SKU canónico', malos === 0, malos); t('ningún formato ambiguo coincide con otro SKU legítimo', choque === 0, choque);
}
// Exclusión regulatoria en todos los formatos equivalentes; vecinos y ambiguos
const EXC = CX.EXCLUIR_SKU.map(x => x.sku);
t('la lista de exclusión regulatoria sigue siendo exactamente la de los nueve SKU', JSON.stringify(EXC) === JSON.stringify(['7501109930555', '7501072350305', '7501493802254', '7506335700156', '7502209290808', '7502209291379', '8904091146772', '7501124184995', '7501124184988']), EXC);
t('cada SKU excluido se reconoce en sus formatos equivalentes (cero inicial, «.0», «.00», comillas, espacios, número)', EXC.every(s => [s, '0' + s, s + '.0', s + '.00', '"' + s + '"', "'0" + s + ".0'", '  ' + s + ' ', Number(s)].every(v => !!CX.excluido(v, 'PRODUCTO NEUTRO'))));
t('el vecino de cada SKU excluido (último dígito distinto) no queda excluido', EXC.every(s => { const v = s.slice(0, -1) + String((+s.slice(-1) + 1) % 10); return !CX.excluido(v, 'PRODUCTO NEUTRO') && !CX.excluido('0' + v + '.00', 'PRODUCTO NEUTRO'); }));
t('un formato ambiguo de un excluido NO se interpreta como el excluido (pendiente de Regulatorio: confirmar los formatos reales de origen)', EXC.every(s => !CX.excluido(s + 'E+0', 'PRODUCTO NEUTRO') && !CX.excluido('+' + s, 'PRODUCTO NEUTRO') && !CX.excluido(s + '.5', 'PRODUCTO NEUTRO')));
t('todo excluido en cualquier formato equivalente se comunica como «solo oferta»', EXC.every(s => ['0' + s, s + '.00', '"' + s + '"'].every(v => CX.comunicacion('Cuidado Personal', v, 'PRODUCTO NEUTRO') === 'oferta')));

// Evidencia: un mismo SKU en formatos distintos no divide su historial; el código original se conserva
const mes = i => CP.sumaMes('2025-01', i), F = (sku, i, u, v, extra) => Object.assign({ sku, producto: 'P', categoria: 'Nutrición', mes: mes(i), unidades: u, venta: v === undefined ? u * 100 : v }, extra || {});
const evid = filas => CP.evidencia(filas, '2026-01', '2026-12', '2025-01');
{ const e = evid([F('0123', 0, 6), F('123.00', 12, 30), F('"123"', 13, 2), F('1230', 12, 7)]);
  t('evidencia: «0123», «123.00» y «"123"» son un solo SKU con el año anterior unido; «1230» es otro', e.size === 2 && [...e.values()].some(x => CX.claveSku(x.sku) === '123' && x.previoVenta === 600 && x.unidades === 30 && x.skusUnidos.length === 3), [...e.values()].map(x => [x.sku, x.skusUnidos]));
  t('evidencia: se muestra el código del último mes con venta y se conservan todos los originales', (() => { const x = [...e.values()].find(y => CX.claveSku(y.sku) === '123'); return x.sku === '"123"' || x.sku === '123.00' && x.skusUnidos.includes('0123') && x.skusUnidos.includes('"123"'); })()); }

// ============ B. N7: temporada, vendibles, unión de filas y categoría por SKU usan la misma clave ============
{ const rg = { primera: '2025-01-01', ultima: '2026-12-31' }, meses = Array.from({ length: 24 }, (_, i) => mes(i)), filas = [];
  meses.forEach((ym, i) => { const m = +ym.slice(5, 7); filas.push({ sku: i < 12 ? '0123' : '123.00', producto: 'Protector', categoria: 'Dermatología', mes: ym, unidades: m === 7 ? 60 : 5, venta: m === 7 ? 6000 : 500 }, { sku: '1230', producto: 'Vecino', categoria: 'Dermatología', mes: ym, unidades: m === 7 ? 60 : 5, venta: 500 }); });
  const PT = CC.productosTemporada(filas, rg), a = PT.filter(x => CX.claveSku(x.sku) === '123'), b = PT.filter(x => x.sku === '1230');
  t('productosTemporada: el mismo SKU en dos formatos es una sola fila con sus dos años (confianza media)', a.length === 1 && a[0].mesPico === 7 && a[0].confianza === 'media' && a[0].temporada === true, a);
  t('productosTemporada: se muestra el código del último mes; el vecino «1230» sigue aparte', a[0].sku === '123.00' && b.length === 1);
  const IND = CC.indices(filas.map(x => ({ categoria: x.categoria, mes: x.mes, venta: x.venta })), rg), V = CC.vendiblesDelMes(filas, rg, 7, IND, PT);
  const v1 = V.delMes.filter(x => CX.claveSku(x.sku) === '123');
  t('vendiblesDelMes: una sola fila para el SKU con la comparación contra el año anterior (no «sin año anterior»)', v1.length === 1 && v1[0].previoVenta === 6000 && v1[0].vsPrevio === 0, v1);
  t('unirFilas: las filas de «123.00» no duplican el historial de «0123»; las de «1230» sí se agregan', (() => { const u = CP.unirFilas([F('0123', 0, 6)], [F('123.00', 1, 5), F('1230', 1, 5)]); return u.length === 2 && u.some(x => x.sku === '1230') && !u.some(x => x.sku === '123.00'); })());
  t('unirFilas: sin cambio cuando los SKU son distintos o no hay filas extra', CP.unirFilas([F('A', 0, 1)], undefined).length === 1 && CP.unirFilas([F('A', 0, 1)], [F('B', 0, 1)]).length === 2);
  // categoría por SKU para el plan: el plan escribe «0123» y el catálogo la clave «123»
  const rows = []; for (let a2 = 2025; a2 <= 2026; a2++) for (let m = 1; m <= 12; m++) { const ym = a2 + '-' + String(m).padStart(2, '0'); rows.push({ categoria: 'Estacional', mes: ym, venta: 100 * CC.diasDelMes(ym) * (m === 1 ? 3 : 1) }); }
  const IN2 = CC.indices(rows, { primera: '2025-01-01', ultima: '2026-12-08' }), plan = [{ id: 'p', nivel: 'Producto', sku: '0123', accion: 'SKU en enero', desde: '2027-01-10', estado: 'Confirmado' }];
  const sinMapa = CC.alertas(IN2, plan, '2026-12-08', {}), conMapa = CC.alertas(IN2, plan, '2026-12-08', { '123': 'Estacional' }), exacto = CC.alertas(IN2, plan, '2026-12-08', { '0123': 'Estacional' });
  t('alertas: control sin categoría para el SKU del plan → hay «pico sin plan» en enero', sinMapa.some(x => x.tipo === 'pico-sin-plan' && x.ym === '2027-01'), sinMapa.map(x => x.tipo));
  t('alertas: el plan con «0123» cuenta para la categoría aunque el catálogo guarde «123»; con el código exacto también', !conMapa.some(x => x.tipo === 'pico-sin-plan' && x.ym === '2027-01') && !exacto.some(x => x.tipo === 'pico-sin-plan' && x.ym === '2027-01'));
}
{ // como en el navegador: sin require ni module, con y sin calendario-sku.js cargado antes
  const vm = require('vm'), fs = require('fs'), src = fs.readFileSync(RAIZ + '/herramientas/calendario-calculo.js', 'utf8'), cargar = extra => { const ctx = Object.assign({ console, OfertasCalculo: require(RAIZ + '/herramientas/ofertas-calculo.js') }, extra || {}); ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx); return ctx.CalendarioCalculo; };
  const filas = Array.from({ length: 24 }, (_, i) => ({ sku: i < 12 ? '0123' : '123.00', producto: 'P', categoria: 'C', mes: mes(i), unidades: 30, venta: 100 })), rg = { primera: '2025-01-01', ultima: '2026-12-31' };
  const sinSku = cargar(), conSku = cargar({ CalendarioSku: SKU });
  t('navegador sin calendario-sku.js: productosTemporada y vendiblesDelMes lo declaran en el error en lugar de agrupar mal en silencio', /calendario-sku\.js/.test(falla(() => sinSku.productosTemporada(filas, rg)) || '') && /calendario-sku\.js/.test(falla(() => sinSku.vendiblesDelMes(filas, rg, 1, [], [])) || ''));
  t('navegador con calendario-sku.js: el mismo SKU en dos formatos es una fila', conSku.productosTemporada(filas, rg).length === 1);
  t('navegador sin calendario-sku.js (Promociones): mesesCompletos y alertas siguen funcionando con códigos exactos', sinSku.mesesCompletos('2025-01-01', '2025-03-31').length === 3 && Array.isArray(sinSku.alertas([], [{ id: 'a', nivel: 'Producto', sku: 'X', accion: 'a', desde: '2027-01-01', estado: 'Confirmado' }], '2026-12-08', { X: 'C' })));
}

// ============ C. Prioridad: un solo contrato y propiedades de orden ============
const CELDAS = () => { const c = []; const n = 1 + Math.floor(az() * 3); for (let i = 0; i < n; i++) c.push({ idx: pick([null, undefined, NaN, -1, 0, 0.5, 1, 1.11, 1.12, 1.13, 1.5, 2.9, 3, 10, Infinity, 'x']), n: pick([null, 1, 2, 3]), confianza: pick(['una', 'baja', 'media', 'alta', 'desconocida']), tipo: pick([null, 'pico', 'valle', 'normal']), relevante: pick([true, false, null]) }); return c; };
const TEMA = c => ({ id: 'x', titulo: 'T', texto: 't', categorias: c.map((_, i) => 'C' + i), certeza: 'general' });
const rango = p => p === 'P1' ? 0 : p === 'P2' ? 1 : p === 'P3' ? 2 : 9;
const valida = x => x && typeof x.idx === 'number' && isFinite(x.idx);   // lo que no es un número finito no cuenta como dato
const oraculo = (cel, thr, certeza) => { const v = cel.filter(valida); if (v.some(x => x.tipo === 'pico' && x.relevante === true)) return 'P1'; if (v.some(x => x.tipo === 'pico')) return 'P2'; if (v.some(x => x.idx >= thr)) return 'P2'; return certeza === 'verificado' ? 'P2' : 'P3'; };
const pri = (cel, certeza) => { const tm = Object.assign(TEMA(cel), { certeza: certeza || 'general' }); return CX.prioridadTema(tm, c => cel[+c.slice(1)]); };
{ let dif = 0, tot = 0, rev = 0, sinP3 = 0, malo = 0;
  for (let k = 0; k < 4000; k++) { const cel = CELDAS(), thr = pick([1, 1.12, 1.3, 2, 3]), cert = pick(['general', 'verificado', 'hipotesis']);
      const r = con({ INDICE_MIN_P2: thr }, () => pri(cel, cert)).p; tot++;
      if (!['P1', 'P2', 'P3'].includes(r)) malo++;
      if (r !== oraculo(cel, thr, cert)) dif++;
      // más índice nunca empeora; un umbral mayor nunca mejora
      const sube = cel.map(x => (valida(x) ? Object.assign({}, x, { idx: x.idx + 0.5 }) : x));
      if (rango(con({ INDICE_MIN_P2: thr }, () => pri(sube, cert)).p) > rango(r)) rev++;
      const mas = Math.min(3, thr + 0.5); if (rango(con({ INDICE_MIN_P2: mas }, () => pri(cel, cert)).p) < rango(r)) rev++;
      if (thr === 1.12 && cel.some(x => valida(x) && x.tipo === 'pico') && r === 'P3') sinP3++; }
  t('prioridad: 4,000 combinaciones (índices vacíos, NaN, negativos, 0, extremos, texto) siempre dan P1, P2 o P3 y sin error', malo === 0 && tot === 4000);
  t('prioridad: coincide con la regla documentada (P1 pico confirmado relevante; P2 pico menor o índice ≥ umbral o fuente verificada; P3 el resto)', dif === 0, dif);
  t('prioridad: subir un índice nunca la empeora y subir INDICE_MIN_P2 nunca la mejora', rev === 0, rev);
  t('prioridad: con el valor actual (1.12) un pico confirmado nunca queda en P3', sinP3 === 0);
}
t('prioridad: con índice exactamente igual al umbral es P2; un poco menos es P3', con({ INDICE_MIN_P2: 1.12 }, () => pri([{ idx: 1.12, tipo: 'normal', relevante: false }]).p === 'P2' && pri([{ idx: 1.1199999, tipo: 'normal', relevante: false }]).p === 'P3'));
t('prioridad con umbral alto: la confirmación pesa más que la magnitud (pico menor 1.5× es P2; 2.5× sin confirmar con umbral 3 es P3). Es el diseño documentado, no una inversión', con({ INDICE_MIN_P2: 3 }, () => pri([{ idx: 1.5, tipo: 'pico', relevante: false }]).p === 'P2' && pri([{ idx: 2.5, tipo: 'normal', relevante: false }]).p === 'P3'));
t('el valor actual de INDICE_MIN_P2 sigue siendo 1.12', CFG.valor('INDICE_MIN_P2') === 1.12);
{ const tm = CX.temas(2)[0], celda = c => ({ idx: 1.3, n: 2, confianza: 'media', tipo: 'pico', relevante: true });
  t('contrato único: la fila de la lista, el título del tema y el bloque de la parrilla (sin base) dan la misma prioridad con el mismo tema', JSON.stringify(CX.prioridadFila(tm, celda)) === JSON.stringify(CX.prioridadTema(tm, celda)) && JSON.stringify(CX.prioridadBloque(false, tm, celda)) === JSON.stringify(CX.prioridadTema(tm, celda)));
  t('contrato único: sin tema, la fila da P3 «solo lo más vendido» y el bloque da P3 «sin tema registrado» (textos vigentes)', CX.prioridadFila(null).p === 'P3' && /solo lo más vendido/.test(CX.prioridadFila(null).why) && CX.prioridadBloque(false, null).p === 'P3' && /sin tema registrado/.test(CX.prioridadBloque(false, null).why));
  t('diferencia vigente fijada (pendiente 2, Comercial): un bloque «base» es P1 aunque el tema de su categoría sea P3', CX.prioridadBloque(true, tm, () => null).p === 'P1' && CX.prioridadFila(tm, () => null).p !== 'P1');
  t('las constantes de prioridad no se pueden alterar desde una vista', (() => { const a = CX.prioridadFila(null); a.p = 'P1'; return CX.prioridadFila(null).p === 'P3'; })()); }
{ // el mismo bloque en todas las vistas: ficha de la parrilla = prioridad del tema = fila de la lista, para cada mes y cada bloque con tema que no es base
  const filas = []; for (let i = 0; i < 24; i++) for (let k = 0; k < 14; k++) filas.push({ sku: '75010' + String(k).padStart(8, '0'), producto: 'PRODUCTO ' + k, categoria: pick(['Vitaminas , Minerales', 'Dermocosméticos', 'Nutrición']), mes: mes(i), unidades: 10 + k, venta: 1000 * (k + 1) });
  let distintos = 0, revisados = 0;
  for (let mm = 2; mm <= 12; mm++) { const ref = '2026-' + String(mm).padStart(2, '0'), ev = CP.evidencia(filas, ref, '2026-12-31', '2025-01'), temas = CX.temas(mm), celdaF = () => ({ idx: pick([1.0, 1.3]), n: 2, confianza: 'media', tipo: pick(['pico', 'normal']), relevante: pick([true, false]) }), memo = {}, celda = c => (memo[c] = memo[c] || celdaF());
      const ctx = { CP, CX, ref, ev, temas, tipoDe: (s, p, c) => CX.comunicacion(c, s, p), indice: c => celda(c).idx, celda, ausentes: [] }, p = PA.armar(mm, ctx), bl = [].concat(p.hero, p.car, p.dos, p.car2);
      bl.forEach(b => { const tema = b.tema ? temas.find(x => x.id === b.tema) : null; if (!tema || b.zona === 'base') return; revisados++; const f = PA.ficha(b, ctx); if (f.prioridad !== CX.prioridadTema(tema, celda).p || f.prioridad !== CX.prioridadFila(tema, celda).p) distintos++; }); }
  t('misma prioridad en título, lista y ficha de la parrilla para los bloques con tema (11 meses)', revisados > 10 && distintos === 0, [revisados, distintos]); }

// ============ D. Contrato de CFG.usar() ============
{ CFG.restablecer(); CFG.usar({ MESES_MIN_CON_VENTA: 5, INDICE_MIN_P2: 1.3 }); CFG.usar({ CAIDA_UNIDADES_PRINCIPAL_PCT: 30 }); const a = CFG.actual();
  t('usar() sustituye, no acumula: la segunda llamada no hereda la primera', a.MESES_MIN_CON_VENTA === 3 && a.INDICE_MIN_P2 === 1.12 && a.CAIDA_UNIDADES_PRINCIPAL_PCT === 30 && a.CONCENTRACION_COMPRA_PUNTUAL_PCT === 80, a);
  CFG.usar({}); t('usar({}) equivale a restablecer()', JSON.stringify(CFG.actual()) === JSON.stringify(CFG.porDefecto()));
  CFG.usar({ MESES_MIN_CON_VENTA: 6 }); const antes = JSON.stringify(CFG.actual());
  t('usar() rechaza null, indefinido, arreglos y valores simples sin cambiar nada (ya no restablece en silencio)', [null, undefined, [], [1], 'MESES_MIN_CON_VENTA', 5, true].every(v => { const m = falla(() => CFG.usar(v)); return m && /objeto/.test(m) && JSON.stringify(CFG.actual()) === antes; }));
  t('valores parciales: lo que no se nombra queda en su valor inicial', (() => { CFG.usar({ INDICE_MIN_P2: 2 }); const x = CFG.actual(); return x.MESES_MIN_CON_VENTA === 3 && x.CONCENTRACION_COMPRA_PUNTUAL_PCT === 80 && x.CAIDA_UNIDADES_PRINCIPAL_PCT === 20 && x.INDICE_MIN_P2 === 2; })());
  t('valores inválidos: parámetro desconocido, texto, NaN, fuera de rango y no entero → error y nada cambia', (() => { const b0 = JSON.stringify(CFG.actual()); return [{ INEXISTENTE: 1 }, { INDICE_MIN_P2: '1.5' }, { INDICE_MIN_P2: NaN }, { INDICE_MIN_P2: 0.5 }, { MESES_MIN_CON_VENTA: 2.5 }, { MESES_MIN_CON_VENTA: 99 }, { INDICE_MIN_P2: 1.5, CAIDA_UNIDADES_PRINCIPAL_PCT: 0 }].every(c => falla(() => CFG.usar(c)) && JSON.stringify(CFG.actual()) === b0); })());
  t('lo que devuelve usar() y actual() son copias: modificarlas no cambia la configuración', (() => { const r = CFG.usar({}); r.INDICE_MIN_P2 = 99; const q = CFG.actual(); q.MESES_MIN_CON_VENTA = 99; return CFG.valor('INDICE_MIN_P2') === 1.12 && CFG.valor('MESES_MIN_CON_VENTA') === 3; })());
  CFG.restablecer(); t('valores iniciales (invariantes comerciales): 3, 80, 20 y 1.12', JSON.stringify(CFG.actual()) === JSON.stringify({ MESES_MIN_CON_VENTA: 3, CONCENTRACION_COMPRA_PUNTUAL_PCT: 80, CAIDA_UNIDADES_PRINCIPAL_PCT: 20, INDICE_MIN_P2: 1.12 }));
  t('valor() de un parámetro desconocido falla con un mensaje claro', /desconocido/.test(falla(() => CFG.valor('X')) || '')); }

// ============ E. Contrato de evidencia: trazable, reproducible y con la configuración usada ============
const reg = (e, x) => Object.assign({ sku: e.sku, producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel, tipo: 'banner', prio: 'P1', canalTema: '', objetivo: 'o', sel: true, ev: e }, x || {});
const sinSku = filas => [...evid(filas).values()][0];
{ const base = [F('S', 0, 6), F('S', 12, 300), ...Array.from({ length: 11 }, (_, k) => F('S', 13 + k, 2))], e1 = evid(base), e2 = evid(base.slice().reverse());
  t('reproducible: la misma entrada da exactamente la misma evidencia, aun con las filas en otro orden', JSON.stringify([...e1]) === JSON.stringify([...evid(base)]) && JSON.stringify([...e1.values()][0]) === JSON.stringify([...e2.values()][0]));
  const e = [...e1.values()][0];
  t('la evidencia declara los meses comparados y la configuración con la que se armó', e.mesRef === '2026-01' && e.mesPrevio === '2025-01' && e.config.version === CFG.VERSION && /MESES_MIN_CON_VENTA=3/.test(e.config.huella) && /INDICE_MIN_P2=1\.12/.test(e.config.huella) && e.config.parametros.CONCENTRACION_COMPRA_PUNTUAL_PCT === 80);
  t('la configuración de la evidencia no se puede alterar', (() => { try { e.config.parametros.INDICE_MIN_P2 = 99; } catch (x) { /* modo estricto */ } return e.config.parametros.INDICE_MIN_P2 === 1.12; })());
  t('vigente(): sí con los mismos parámetros; no si cambian; vuelve a sí al restablecer', CP.vigente(e) && con({ MESES_MIN_CON_VENTA: 4 }, () => !CP.vigente(e) && CP.vigente(sinSku(base))) && CP.vigente(e));
  t('una evidencia armada con otros parámetros tiene otra huella y se identifica en la traza', (() => { const otra = con({ CONCENTRACION_COMPRA_PUNTUAL_PCT: 90 }, () => sinSku(base)); return otra.config.huella !== e.config.huella && CP.traza(reg(otra)).configVigente === false && CP.traza(reg(e)).configVigente === true; })());
  const r = reg(e), z = CP.traza(r, 'enero'), c = CP.clasificar(r), x = CP.exposicion(r, 'enero'), xl = CP.paraExcel([r], '2026-01');
  t('traza: clasificación, exposición y motivos son exactamente los de clasificar() y exposicion()', JSON.stringify(z.clase) === JSON.stringify(c.codigos) && z.exposicion === x.nivel && z.motivoExposicion === x.razon && z.motivoClase === c.texto);
  t('traza: el Excel de la lista trae el mismo motivo de clasificación y de exposición que la traza', xl.includes(z.motivoClase) && xl.includes(z.motivoExposicion));
  t('traza: trae meses, pesos, unidades, antecedente y parámetros', z.mesRef === '2026-01' && z.mesPrevio === '2025-01' && z.venta === 30000 && z.unidades === 300 && z.previoVenta === 600 && z.previoUnidades === 6 && z.antecedenteValido === true && z.parametros.MESES_MIN_CON_VENTA === 3 && z.huellaConfig === e.config.huella);
  t('traza: ningún número es NaN ni undefined (vacío es null)', Object.entries(z).every(([k, v]) => typeof v !== 'number' || isFinite(v)) && JSON.stringify(z).indexOf('NaN') < 0);
  t('traza: una fila sin evidencia no falla ni inventa cifras', (() => { const q = CP.traza({ sku: '', producto: 'Idea', categoria: 'Nutrición', ideas: ['x'], motivos: [], notas: [], origen: ['idea'], nivel: 'sin', tipo: 'banner', sel: true, ev: null }); return q.venta === null && q.unidades === null && q.antecedenteValido === false && q.configVigente === true; })()); }
t('traza: unidades vacías no se convierten en cero (sigue N6)', (() => { const e = sinSku([F('S', 0, 6), F('S', 12, null, 5000), ...Array.from({ length: 11 }, (_, k) => F('S', 13 + k, 2))]), z = CP.traza(reg(e)); return z.unidades === null && !/\b0 unidades/.test(z.motivoClase + z.motivoExposicion + z.faltas.join(' ')); })());
t('traza: un SKU con formato ambiguo se avisa y conserva el código original', (() => { const e = sinSku([F('7.5E+12', 0, 6), F('7.5E+12', 12, 30)]), z = CP.traza(reg(e)); return z.sku === '7.5E+12' && z.formatoSku === 'ambiguo' && /científica/.test(z.avisoFormatoSku); })());
t('traza: el SKU unido en varios formatos lista todos sus originales', (() => { const e = sinSku([F('0123', 0, 6), F('123.00', 12, 30)]); return CP.traza(reg(e)).skusUnidos.length === 2; })());
t('evPorSku encuentra la evidencia por código exacto o por clave, y no confunde vecinos', (() => { const ev = evid([F('0123', 0, 6), F('1230', 0, 6)]); return !!CP.evPorSku(ev, '0123') && CP.evPorSku(ev, '123.00') === CP.evPorSku(ev, '0123') && CP.evPorSku(ev, '1230') !== CP.evPorSku(ev, '0123') && CP.evPorSku(ev, '999') === undefined && CP.evPorSku(null, 'x') === undefined; })());

// ============ F. Riesgos conocidos fijados como prueba (no se activa ningún criterio nuevo) ============
{ const casos = [[5, 50], [5, 300], [5, 1000], [10, 300], [30, 1000]].map(([p, a]) => { const e = sinSku([F('S', 0, p), F('S', 12, a), ...Array.from({ length: 11 }, (_, k) => F('S', 13 + k, 2))]), r = reg(e); return { p, a, cod: CP.clasificar(r).codigos.join(''), expo: CP.exposicion(r, 'x').nivel, ant: CP.traza(r).antecedenteValido }; });
  t('pendiente 1 (Comercial): con el criterio vigente, un repunte de 5 a 300 unidades en un solo mes sigue en A+B con exposición principal; no hay tope de proporción activo', casos.every(c => c.cod === 'AB' && c.expo === 'principal' && c.ant === true), casos);
  t('pendiente 1: sin antecedente válido (4 unidades) el mismo repunte no recibe A por antecedente ni exposición principal', (() => { const e = sinSku([F('S', 0, 4), F('S', 12, 300), ...Array.from({ length: 11 }, (_, k) => F('S', 13 + k, 2))]), r = reg(e); return !CP.clasificar(r).codigos.includes('A') && CP.exposicion(r, 'x').nivel !== 'principal'; })()); }

console.log(`calendario-cierre: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
