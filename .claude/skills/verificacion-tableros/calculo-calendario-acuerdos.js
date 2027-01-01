// Acuerdos comerciales 1 y 2 del Calendario 2027: (1) etiqueta INFORMATIVA de baja confianza y (2) prioridad contextual (producto frente a bloque). Series sintéticas.
// La etiqueta nunca cambia clasificación, prioridad, exposición, cifras ni crecimiento; las dos prioridades pueden ser distintas y ninguna fuerza a la otra.
const RAIZ = require('path').resolve(__dirname, '../../..'), fs = require('fs');
const CX = require(RAIZ + '/herramientas/calendario-contexto.js'), CP = require(RAIZ + '/herramientas/calendario-copiar.js'), CFG = require(RAIZ + '/herramientas/calendario-config.js'), PA = require(RAIZ + '/herramientas/calendario-parrilla.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const con = (cfg, fn) => { try { CFG.usar(cfg); return fn(); } finally { CFG.restablecer(); } };
const mes = i => CP.sumaMes('2025-01', i), F = (sku, i, u, v, extra) => Object.assign({ sku, producto: 'P', categoria: 'Nutrición', mes: mes(i), unidades: u, venta: v === undefined ? (u || 0) * 100 : v }, extra || {});
const ev1 = filas => [...CP.evidencia(filas, '2026-01', '2026-12-31', '2025-01').values()][0];
const reg = (e, x) => Object.assign({ sku: e.sku, producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel, tipo: 'banner', prio: 'P1', canalTema: '', objetivo: 'o', sel: true, ev: e }, x || {});
const serie = (p, a, regular) => ev1([F('S', 0, p), F('S', 12, a), ...Array.from({ length: 11 }, (_, k) => F('S', 13 + k, 2)), ...(regular ? Array.from({ length: 11 }, (_, k) => F('S', 1 + k, regular)) : [])]);
const PREFIJO = 'Baja confianza: crecimiento calculado sobre una base histórica reducida';
const foto = (e, prio) => { const r = reg(e, { prio }), c = CP.clasificar(r), x = CP.exposicion(r, 'x'); return JSON.stringify([c.codigos, c.texto, c.por, c.falta, x.nivel, x.texto, x.razon, e.venta, e.unidades, e.previoVenta, e.previoUnidades, CP.variacion(e.venta, e.previoVenta), CP.variacion(e.unidades, e.previoUnidades), CP.lineaVenta(e, '2026-01', 'P'), prio]); };

// ============ Acuerdo 1: etiqueta de baja confianza ============
{ const e = serie(5, 300), c = CP.confianzaDe(e);
  t('5→300 en un solo mes: baja confianza, con el texto aprobado y los dos motivos (historia y concentración)', c.baja && c.texto.startsWith(PREFIJO) && c.motivos.length === 2 && /1 mes con venta/.test(c.texto) && /98(\.\d+)? %/.test(c.texto) && /5 unidades/.test(c.texto), c);
  t('el texto de la etiqueta no dice «0 unidades» ni trae NaN, undefined o null', !/\b0 unidades|NaN|undefined|null/.test(c.texto)); }
// Un producto P1 / P2 / P3 con etiqueta conserva todo lo suyo
{ const e = serie(5, 300), base = { P1: foto(e, 'P1'), P2: foto(e, 'P2'), P3: foto(e, 'P3') };
  t('con etiqueta y P1 conserva P1, A+B y exposición principal', (() => { const r = reg(e, { prio: 'P1' }); return CP.confianzaDe(e).baja && r.prio === 'P1' && CP.clasificar(r).codigos.join('') === 'AB' && CP.exposicion(r, 'x').nivel === 'principal'; })());
  t('con etiqueta y P2 conserva P2, A+B y exposición secundaria', (() => { const r = reg(e, { prio: 'P2' }); return CP.confianzaDe(e).baja && r.prio === 'P2' && CP.clasificar(r).codigos.join('') === 'AB' && CP.exposicion(r, 'x').nivel === 'secundaria'; })());
  t('con etiqueta y P3 conserva P3, A+B y la exposición que ya tenía (secundaria)', (() => { const r = reg(e, { prio: 'P3' }); return CP.confianzaDe(e).baja && r.prio === 'P3' && CP.clasificar(r).codigos.join('') === 'AB' && CP.exposicion(r, 'x').nivel === 'secundaria'; })());
  t('la etiqueta no toca cifras, crecimiento, textos de clasificación ni de exposición (resultado fijado)', base.P1.includes('"principal"') && base.P1.includes('30000') && base.P1.includes('300') && !/Baja confianza/.test(base.P1 + base.P2 + base.P3) && !/Baja confianza/.test(CP.lineaVenta(e, '2026-01', 'P'))); }
// Productos que NO cumplen el criterio
t('crecimiento normal con historia regular (20 u. al mes, 30 este mes): sin etiqueta', (() => { const e = ev1([...Array.from({ length: 24 }, (_, i) => F('S', i, i === 12 ? 30 : 20))]); return !CP.confianzaDe(e).baja && e.previoVenta > 0 && e.venta > e.previoVenta; })());
t('sin antecedente válido (4 unidades el año anterior): sin etiqueta', !CP.confianzaDe(serie(4, 300)).baja);
t('sin crecimiento (la venta baja o queda igual): sin etiqueta aunque la historia sea corta', !CP.confianzaDe(serie(50, 10)).baja && !CP.confianzaDe(ev1([F('S', 0, 6), F('S', 12, 6)])).baja);
t('sin venta el año anterior (producto nuevo): sin etiqueta; no hay crecimiento calculado', !CP.confianzaDe(ev1([F('S', 12, 300)])).baja);
// Datos incompletos: nunca cuentan como cero
t('unidades del año anterior vacías, nulas o ausentes con venta: sin etiqueta (no se interpretan como cero ni como base)', ['', null, undefined, '   '].every(u => { const f = F('S', 0, u, 900); if (u === undefined) delete f.unidades; return !CP.confianzaDe(ev1([f, F('S', 12, 300)])).baja; }));
t('año anterior sin cobertura de datos: sin etiqueta', (() => { const e = [...CP.evidencia(Array.from({ length: 6 }, (_, i) => F('S', i + 6, 5)), '2026-01', '2026-12-31', '2025-07').values()][0]; return e.previoVenta === null && !CP.confianzaDe(e).baja; })());
t('unidades del mes actual vacías: la etiqueta se decide con el antecedente y los pesos, y no inventa «0 unidades»', (() => { const e = ev1([F('S', 0, 6), F('S', 12, null, 30000), ...Array.from({ length: 11 }, (_, k) => F('S', 13 + k, 2))]), c = CP.confianzaDe(e); return e.unidades === null && c.baja && !/\b0 unidades/.test(c.texto); })());
t('sin evidencia: sin etiqueta y sin error', !CP.confianzaDe(null).baja && !CP.confianzaDe(undefined).baja && !CP.confianzaDe({}).baja);
// Reproducible y derivada de los parámetros existentes, sin umbral nuevo
t('usa los dos parámetros existentes: si la historia mínima y la concentración ya no se incumplen, no hay etiqueta', con({ MESES_MIN_CON_VENTA: 1, CONCENTRACION_COMPRA_PUNTUAL_PCT: 100 }, () => !CP.confianzaDe(serie(5, 300)).baja) && CP.confianzaDe(serie(5, 300)).baja);
t('es reproducible: la misma serie da siempre la misma etiqueta y el mismo texto', JSON.stringify(CP.confianzaDe(serie(5, 300))) === JSON.stringify(CP.confianzaDe(serie(5, 300))));
t('solo con un motivo: historia regular de 3 u. al mes pero este mes concentra más del 80 %', (() => { const c = CP.confianzaDe(serie(5, 300, 3)); return c.baja && c.motivos.length === 1 && /reúne/.test(c.texto) && !/meses con venta/.test(c.texto); })());
// La etiqueta es independiente de clasificación, prioridad y exposición: 800 series al azar × 3 prioridades; el resultado comercial es el mismo con cualquier etiqueta
{ let sem = 1313; const az = () => (sem = (sem * 1664525 + 1013904223) % 4294967296) / 4294967296; let etiquetadas = 0, sin = 0, fallos = 0, totales = 0;
  for (let k = 0; k < 800; k++) { const filas = [], pico = az() < 0.5; for (let i = 0; i < 24; i++) if ((pico && (i === 0 || i === 12)) || az() < (i < 12 ? 0.5 : 0.8)) { let u = Math.round(az() * (az() < 0.35 ? 8 : 60)); if (pico && i === 0) u = 4 + Math.floor(az() * 8); if (pico && i === 12) u = 20 + Math.floor(az() * 300); if (u) filas.push(F('S', i, az() < 0.04 ? null : u, u * 100)); } if (!filas.length) continue; const e = ev1(filas); if (!e) continue; totales++;
      const cf = CP.confianzaDe(e); cf.baja ? etiquetadas++ : sin++;
      // el criterio se reevalúa solo con lo que debe: antecedente válido + crecimiento + (historia corta o concentración)
      const esperado = e.previoVenta > 0 && e.venta > e.previoVenta && e.previoUnidades >= 5 && (e.mesesActivos < 3 || Math.round(e.concentracion * 1e6) / 1e4 > 80);
      if (cf.baja !== !!esperado) fallos++; ['P1', 'P2', 'P3'].forEach(p => { const r = reg(e, { prio: p }); if (r.prio !== p) fallos++; if (CP.exposicion(r, 'x').nivel === 'principal' && p !== 'P1') fallos++; }); }
  t('800 series al azar: la etiqueta coincide con el criterio escrito (' + etiquetadas + ' con etiqueta, ' + sin + ' sin) y ninguna prioridad ni exposición depende de ella', fallos === 0 && etiquetadas > 20 && sin > 20, [fallos, etiquetadas, sin]); }
// Dónde se muestra
{ const e = serie(5, 300), r = reg(e), z = CP.traza(r), xl = CP.paraExcel([r], '2026-01').split('\n'), cab = xl[0].split('\t'), col = cab.indexOf('Evidencia, potencial y faltantes'), fila = xl[1].split('\t');
  t('traza: trae la etiqueta, sus motivos y el texto', z.confianza.baja === true && z.confianza.motivos.length === 2 && z.confianza.texto.startsWith(PREFIJO));
  t('Excel: la etiqueta va en «Evidencia, potencial y faltantes»; el archivo conserva sus 36 columnas', col >= 0 && fila[col].includes(PREFIJO) && cab.length === 36 && fila.length === 36, [cab.length, fila.length]);
  const n = ev1([...Array.from({ length: 24 }, (_, i) => F('S', i, i === 12 ? 30 : 20))]), xn = CP.paraExcel([reg(n)], '2026-01').split('\n')[1].split('\t');
  t('Excel: un producto sin etiqueta conserva exactamente su evidencia de siempre', xn[col] === CP.evidenciaTxt(reg(n), '2026-01') && !xn.join('').includes('Baja confianza'));
  t('el Excel y la traza coinciden en el texto de la etiqueta', fila[col].includes(z.confianza.texto)); }
// Exclusiones regulatorias y formatos de SKU: la etiqueta no las cambia
{ const EXC = CX.EXCLUIR_SKU.map(x => x.sku);
  t('un SKU excluido (en cualquier formato equivalente) sigue «solo oferta» y sin exposición aunque tenga la etiqueta', EXC.every(s => ['0' + s, s + '.00', '"' + s + '"', s].every(v => { const e = ev1([F(v, 0, 5), F(v, 12, 300)]); const r = reg(e, { tipo: CX.comunicacion('Cuidado Personal', v, 'NEUTRO') }); return CP.confianzaDe(e).baja && r.tipo === 'oferta' && CP.exposicion(r, 'x').nivel !== 'principal' && !!CX.excluido(v, 'NEUTRO'); })));
  t('los formatos ambiguos conservan el comportamiento aprobado: no se interpretan como el excluido ni se unen (con o sin etiqueta)', EXC.every(s => !CX.excluido(s + 'E+0', 'NEUTRO') && !CX.excluido('+' + s, 'NEUTRO') && !CX.excluido(s + '.5', 'NEUTRO')) && (() => { const e = ev1([F('7.5E+12', 0, 5), F('7.5E+12', 12, 300)]); return CP.confianzaDe(e).baja && CP.traza(reg(e)).formatoSku === 'ambiguo'; })());
  t('la lista de nueve SKU excluidos y los cuatro parámetros no cambiaron', EXC.length === 9 && JSON.stringify(CFG.actual()) === JSON.stringify({ MESES_MIN_CON_VENTA: 3, CONCENTRACION_COMPRA_PUNTUAL_PCT: 80, CAIDA_UNIDADES_PRINCIPAL_PCT: 20, INDICE_MIN_P2: 1.12 })); }

// ============ Acuerdo 2: prioridad contextual ============
t('rótulos: producto, tema y bloque se distinguen', CX.PRIORIDAD_ETIQUETA.producto === 'Prioridad del producto' && CX.PRIORIDAD_ETIQUETA.bloque === 'Prioridad del bloque' && CX.PRIORIDAD_ETIQUETA.tema === 'Prioridad del tema' && Object.isFrozen(CX.PRIORIDAD_ETIQUETA));
t('las tres funciones centralizadas siguen existiendo y devuelven {p, why}', ['prioridadTema', 'prioridadFila', 'prioridadBloque'].every(f => typeof CX[f] === 'function') && (() => { const tm = CX.temas(2)[0], r = [CX.prioridadTema(tm, () => null), CX.prioridadFila(tm, () => null), CX.prioridadBloque(true, tm, () => null), CX.prioridadBloque(false, null)]; return r.every(x => /^P[123]$/.test(x.p) && x.why && Object.keys(x).sort().join() === 'p,why'); })());
{ // un mes con tres temas de categorías distintas: producto P1, P2 y P3 dentro de un bloque «base» P1
  let escena = null;
  for (let mm = 2; mm <= 12 && !escena; mm++) { const tm = CX.temas(mm).filter(x => x.canal !== 'validar'), cats = []; tm.forEach(x => { const c = x.categorias.find(k => CX.promocionable(k) && !cats.some(y => CX.norm(y) === CX.norm(k)) && !tm.some(z => z !== x && z.categorias.some(w => CX.norm(w) === CX.norm(k)))); if (c) cats.push(c); }); if (cats.length >= 3) escena = { mm, cats: cats.slice(0, 3), temas: tm }; }
  t('hay un mes con tres categorías de temas distintos para probar productos P1, P2 y P3', !!escena);
  if (escena) { const { mm, cats } = escena, ref = '2026-' + String(mm).padStart(2, '0'), filas = [];
      for (let i = 0; i < 24; i++) cats.forEach((c, k) => { for (let j = 0; j < 4; j++) filas.push({ sku: '7509' + k + String(j).padStart(8, '0'), producto: 'PRODUCTO ' + c.slice(0, 6) + ' ' + j, categoria: c, mes: mes(i), unidades: 30, venta: 100000 - 1000 * j + 10 * k + (i >= 12 ? 5000 : 0) }); });
      const ev = CP.evidencia(filas, ref, '2026-12-31', '2025-01'), celdas = { [cats[0]]: { idx: 1.5, n: 2, confianza: 'media', tipo: 'pico', relevante: true }, [cats[1]]: { idx: 1.2, n: 1, confianza: 'una', tipo: 'normal', relevante: false }, [cats[2]]: { idx: 1.0, n: 2, confianza: 'media', tipo: 'normal', relevante: false } };
      const celda = c => celdas[cats.find(k => CX.norm(k) === CX.norm(c))] || null, ctx = { CP, CX, ref, ev, temas: CX.temas(mm), tipoDe: (s, p, c) => CX.comunicacion(c, s, p), indice: c => (celda(c) || {}).idx || null, celda, ausentes: [] };
      const p = PA.armar(mm, ctx), bl = [].concat(p.hero, p.car, p.dos, p.car2), base = bl.filter(b => b.zona === 'base');
      const fichas = base.map(b => PA.ficha(b, ctx));
      t('prioridad de cada categoría: P1, P2 y P3 según su tema (reglas comerciales sin cambio)', cats.map(c => CX.prioridadFila(CX.temaDeCategoria(ctx.temas, c), celda).p).join() === 'P1,P2,P3', cats.map(c => CX.prioridadFila(CX.temaDeCategoria(ctx.temas, c), celda).p));
      t('un bloque «base» es P1 y contiene productos con prioridad individual P1, P2 y P3', fichas.some(f => f.prioridad === 'P1' && new Set(f.prioridadesProductos.map(o => o.prioridad)).size >= 2), fichas.map(f => [f.titulo, f.prioridad, f.prioridadesProductos.map(o => o.prioridad)]));
      t('hay productos cuya prioridad individual difiere de la del bloque, y ninguna fuerza a la otra', fichas.some(f => f.prioridadesProductos.some(o => o.prioridad !== f.prioridad)) && fichas.every(f => f.prioridad === 'P1'));
      t('cada ficha rotula la prioridad del bloque y lista la de sus productos con el mismo cálculo de la lista', fichas.every(f => f.etiquetaPrioridad === 'Prioridad del bloque' && f.prioridadesProductos.every(o => { const x = filas.find(y => y.sku === o.sku); return o.prioridad === CX.prioridadFila(CX.temaDeCategoria(ctx.temas, x.categoria), celda).p; })));
  } }
// Todos los meses y todos los bloques (hero, carruseles, banners): la prioridad del bloque sale del contrato, la de cada producto es la de la lista
{ let revisados = 0, malos = 0; const filas = []; const OTC = ['Vitaminas , Minerales', 'Dermocosméticos', 'Nutrición', 'Cuidado Personal'];
  for (let i = 0; i < 24; i++) for (let k = 0; k < 14; k++) filas.push({ sku: '7509900' + String(k).padStart(6, '0'), producto: 'PRODUCTO ' + k, categoria: OTC[k % 4], mes: mes(i), unidades: i === 12 + (k % 12) ? 5 : 20, venta: 2000 * (k + 1) });
  filas.push(F('SINVENTA', 0, 5, 70000), F('INC1', 0, null, 3000), F('INC1', 12, null, 9000));
  for (let mm = 1; mm <= 12; mm++) { const ref = '2026-' + String(mm).padStart(2, '0'), ev = CP.evidencia(filas, ref, '2026-12-31', '2025-01'), temas = CX.temas(mm), memo = {}, celda = c => (memo[c] = memo[c] || { idx: [1.0, 1.2, 1.5][Math.abs(c.length) % 3], n: 2, confianza: 'media', tipo: Math.abs(c.length) % 2 ? 'pico' : 'normal', relevante: c.length % 2 === 0 });
      const ctx = { CP, CX, ref, ev, temas, tipoDe: (s, p, c) => CX.comunicacion(c, s, p), indice: c => celda(c).idx, celda, ausentes: [] }, p = PA.armar(mm, ctx);
      [].concat(p.hero, p.car, p.dos, p.car2).forEach(b => { const f = PA.ficha(b, ctx), tema = b.tema ? temas.find(x => x.id === b.tema) : null; revisados++;
          if (f.prioridad !== CX.prioridadBloque(b.zona === 'base', tema, celda).p || f.etiquetaPrioridad !== 'Prioridad del bloque' || !Array.isArray(f.prioridadesProductos) || !Array.isArray(f.porque.confianza)) malos++;
          f.prioridadesProductos.forEach(o => { if (!/^P[123]$/.test(o.prioridad)) malos++; });
          if (/undefined|NaN|\bnull\b/.test(JSON.stringify(f))) malos++;
          const txt = PA.fichaTexto(f); if (f.porque.confianza.length && !txt.includes(PREFIJO)) malos++; if (!f.porque.confianza.length && txt.includes('Baja confianza')) malos++; }); }
  t('12 meses: toda ficha (hero, carruseles y banners) usa el contrato de prioridad del bloque, rotula y lista las prioridades de sus productos, sin NaN ni undefined', revisados >= 12 * 4 && malos === 0, [revisados, malos]); }
// Las vistas no tienen reglas de prioridad propias
{ const html = fs.readFileSync(RAIZ + '/herramientas/Calendario.html', 'utf8'), par = fs.readFileSync(RAIZ + '/herramientas/calendario-parrilla.js', 'utf8');
  t('Calendario.html y la parrilla llaman al contrato (prioridadTema / prioridadFila / prioridadBloque) y no escriben prioridades propias', /CX\.prioridadFila\(/.test(html) && /CX\.prioridadTema\(/.test(html) && /CX\.prioridadBloque\(/.test(par) && !/\{ p: 'P[123]'/.test(html + par) && !/Activación táctica|Prioridad estratégica/.test(html + par));
  t('la interfaz rotula las prioridades: del tema, del producto y del bloque, y muestra la etiqueta de baja confianza', /PRIORIDAD_ETIQUETA\.tema/.test(html) && /PRIORIDAD_ETIQUETA\.producto/.test(html) && /etiquetaPrioridad/.test(html) && /Baja confianza/.test(html) && /CP\.confianzaDe\(/.test(html)); }

console.log(`calendario-acuerdos: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
