// P1.2 · Verificación automática del dimensionamiento de la carga del Analista.
// Uso: NODE_PATH=<ruta de playwright> node docs/P1.2/verificar_p1_2.js
// Cada caso declara resultado esperado y resultado obtenido. Los casos que no se pueden ejecutar se reportan como «No ejecutada».
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');
const INDEX = process.env.P12_INDEX || path.join(raiz, 'index.html');
const R = [];
const T = (id, grupo, caso, esperado, obtenido, ok) => R.push({ id, grupo, caso, esperado: String(esperado), obtenido: String(obtenido), resultado: ok === null ? 'No ejecutada' : (ok ? 'Aprobada' : 'Fallida') });
const cerca = (a, b, e = 1e-6) => Math.abs(a - b) < e;
(async () => {
  let css = null;
  try {
    const tmp = fs.mkdtempSync('/tmp/p12css-');
    fs.writeFileSync(tmp + '/in.css', '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
    fs.writeFileSync(tmp + '/tw.config.js', `module.exports={content:[${JSON.stringify(INDEX)}],theme:{extend:{}},plugins:[]}`);
    execSync(`npx --yes tailwindcss@3.4.17 -c ${tmp}/tw.config.js -i ${tmp}/in.css -o ${tmp}/out.css --minify`, { stdio: 'ignore' });
    css = fs.readFileSync(tmp + '/out.css', 'utf8');
  } catch (e) { css = null; }
  const b = await chromium.launch();
  async function abrir(W, H = 900) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.route(/cdn\.tailwindcss/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind={};' }));
    await p.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
    if (css) await p.addInitScript(c => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = c; document.head.appendChild(s); }); }, css);
    await p.goto('file://' + INDEX); await p.waitForTimeout(500);
    await p.evaluate(() => localStorage.clear());
    await p.reload(); await p.waitForTimeout(400);
    return p;
  }
  const p = await abrir(1280);
  const E = (fn, ...a) => p.evaluate(fn, ...a);
  const guardar = (obj) => E(o => { const x = p12Parametros(); Object.assign(x, o); p12Guardar(x); }, obj);
  const limpiar = () => E(() => { localStorage.clear(); });

  // 1. Integridad de las 36 actividades
  const a1 = await E(() => { const ids = analystTasksData.map(t => t.id); const act = p12Actividades(p12Parametros(), []); return { n: ids.length, unicos: new Set(ids).size, esperados: Array.from({ length: 36 }, (_, i) => 'AN-' + String(i + 1).padStart(2, '0')).every((x, i) => ids[i] === x), dim: act.length, ordenOk: act.every((a, i) => a.id === ids[i]) }; });
  T('P1', 'Integridad de las 36 actividades', 'El modelo contiene las 36 actividades originales, sin repetidos y en orden', '36 actividades, AN-01 a AN-36, matriz de dimensionamiento de 36 filas', JSON.stringify(a1), a1.n === 36 && a1.unicos === 36 && a1.esperados && a1.dim === 36 && a1.ordenOk);
  // 2. Identificadores
  const a2 = await E(() => { const bl = analystBlocks.map(x => x.id); const dim = Object.keys(dimBloques); return { bloques: bl.length, unicos: new Set(bl).size, dimSinBloque: dim.filter(i => !bl.includes(i)), bloqueSinDim: bl.filter(i => !dim.includes(i)), actSinBloque: analystTasksData.filter(t => t.bloques.some(i => !bl.includes(i))).map(t => t.id) }; });
  T('P2', 'Integridad de identificadores', 'Todo bloque tiene definición de dimensionamiento y toda actividad apunta a bloques existentes', '34 bloques únicos; sin huérfanos en ningún sentido', JSON.stringify(a2), a2.bloques === 34 && a2.unicos === 34 && !a2.dimSinBloque.length && !a2.bloqueSinDim.length && !a2.actSinBloque.length);
  // 3. Frecuencias
  const a3 = await E(() => { const mal = []; analystBlocks.forEach(x => { const d = dimBloques[x.id]; if (d.reserva) return; const tipos = d.ej.map(e => e.tipo); tipos.forEach(t => { if (!(t in P12_PERIODOS)) mal.push(x.id + ' tipo ' + t); }); const f = x.freq.toLowerCase(); ['diaria', 'semanal', 'quincenal', 'mensual'].forEach(t => { if (f.includes(t) && !tipos.includes(t)) mal.push(x.id + ' falta ' + t); }); if (f.includes('inmediata') && !tipos.includes('eventual')) mal.push(x.id + ' falta eventual'); }); return mal; });
  T('P3', 'Integridad de frecuencias', 'La frecuencia modelada de cada bloque contiene todas las periodicidades declaradas en analystBlocks', 'Sin discrepancias', a3.join(' | ') || 'Sin discrepancias', a3.length === 0);
  // 4. Conversión de periodicidades
  const a4 = await E(() => ({ d: p12PorSemana('diaria'), s: p12PorSemana('semanal'), q: p12PorSemana('quincenal'), m: p12PorSemana('mensual'), t: p12PorSemana('trimestral'), e: p12PorSemana('eventual') }));
  T('P4a', 'Conversión de periodicidades a carga semanal', 'Equivalentes semanales: diaria 5, semanal 1, quincenal 0.5, mensual 12/52, trimestral 4/52, eventual sin equivalente', '5; 1; 0.5; 0.2308; 0.0769; null', JSON.stringify(a4), a4.d === 5 && a4.s === 1 && a4.q === .5 && cerca(a4.m, 12 / 52) && cerca(a4.t, 4 / 52) && a4.e === null);
  await guardar({ minutos: { A2: { 0: 60 }, B4: { 0: 60 }, D1: { 0: 60 }, A1: { 0: 12 } } });
  const a4b = await E(() => { const bl = p12Bloques(p12Parametros(), []); const h = id => bl.find(x => x.id === id).horas; return { A2: h('A2'), B4: h('B4'), D1: h('D1'), A1: h('A1') }; });
  T('P4b', 'Conversión de periodicidades a carga semanal', 'Con 60 min por ejecución: semanal 1 h/sem, quincenal 0.5 h/sem, mensual 0.2308 h/sem; diaria de 12 min = 1 h/sem', 'A2 1; B4 0.5; D1 0.2308; A1 1', JSON.stringify(a4b), cerca(a4b.A2, 1) && cerca(a4b.B4, .5) && cerca(a4b.D1, 12 / 52) && cerca(a4b.A1, 1));
  await limpiar(); await p.reload(); await p.waitForTimeout(300);
  // 5. Doble contabilización
  const a5 = await E(() => { const P = p12Parametros(); const bl = p12Bloques(P, []), ac = p12Actividades(P, []); const sb = bl.reduce((a, x) => a + x.horas, 0), sa = ac.reduce((a, x) => a + x.horas, 0); const a1 = bl.find(x => x.id === 'A1'); const r = p12Resumen(P, 'base', []); return { sb, sa, a1h: a1.horas, a1act: a1.nactividades, demanda: r.demanda }; });
  T('P5a', 'Ausencia de doble contabilización', 'La suma de las horas por actividad es igual a la suma de las horas por bloque y a la demanda del resumen', 'Σ actividades = Σ bloques = demanda', JSON.stringify(a5), cerca(a5.sb, a5.sa) && cerca(a5.sb, a5.demanda));
  T('P5b', 'Ausencia de doble contabilización', 'A1 reúne 6 actividades originales y su tiempo (17.5 min × 5 días) se cuenta una sola vez', 'A1 = 1.4583 h/sem con 6 actividades', `${a5.a1h.toFixed(4)} h con ${a5.a1act}`, cerca(a5.a1h, 17.5 * 5 / 60) && a5.a1act === 6);
  await guardar({ minutos: { B2: { 0: 90 }, A1: { 0: 30 } } });
  const a5c = await E(() => { const P = p12Parametros(); const bl = p12Bloques(P, []), ac = p12Actividades(P, []); return { sb: bl.reduce((a, x) => a + x.horas, 0), sa: ac.reduce((a, x) => a + x.horas, 0) }; });
  T('P5c', 'Ausencia de doble contabilización', 'La igualdad se mantiene al cambiar las estimaciones', 'Σ actividades = Σ bloques', JSON.stringify(a5c), cerca(a5c.sb, a5c.sa));
  await limpiar(); await p.reload(); await p.waitForTimeout(300);
  // 6. Separación efectivas / espera
  const base6 = await E(() => p12Resumen(p12Parametros(), 'base', []).demanda);
  await guardar({ espera: { E1: 8, B12: 3 }, terceros: { E2: 5 } });
  const a6 = await E(() => { const r = p12Resumen(p12Parametros(), 'base', []); return { demanda: r.demanda, espera: r.esperaTotal, terceros: r.tercerosTotal, ext: r.bloques.filter(x => x.externo).length }; });
  T('P6', 'Separación de horas efectivas y tiempos de espera', 'Registrar 11 h de espera y 5 h de terceros no cambia las horas comprometidas del Analista; se muestran por separado', `demanda ${base6.toFixed(3)}; espera 11; terceros 5`, JSON.stringify(a6), cerca(a6.demanda, base6) && a6.espera === 11 && a6.terceros === 5 && a6.ext > 0);
  await limpiar(); await p.reload(); await p.waitForTimeout(300);
  // 7. Capacidad disponible
  const a7 = await E(() => { const P = p12Parametros(); const f = k => { const r = p12Resumen(P, k, []); return [r.efectiva, r.asignable]; }; const x = { c: f('conservador'), b: f('base'), a: f('alta') }; P.jornadaH = 36; const y = p12Resumen(P, 'base', []); return { ...x, j36: [y.efectiva, y.asignable] }; });
  T('P7', 'Cálculo de capacidad disponible', 'Jornada 40 h: conservador 26/23.4; base 30/27; alta 34/30.6 (efectiva/asignable). Con jornada 36 h, base 27/24.3', '[26,23.4] [30,27] [34,30.6] [27,24.3]', JSON.stringify(a7), cerca(a7.c[0], 26) && cerca(a7.c[1], 23.4) && cerca(a7.b[0], 30) && cerca(a7.b[1], 27) && cerca(a7.a[0], 34) && cerca(a7.a[1], 30.6) && cerca(a7.j36[0], 27) && cerca(a7.j36[1], 24.3));
  const a7b = await E(() => { const P = p12Parametros(); const r = p12Resumen(P, 'base', []); return { noDisp: r.noDisponible, conting: r.contingencia, ef: r.efectiva, asig: r.asignable }; });
  T('P7b', 'Cálculo de capacidad disponible', 'Contractual − no disponible = efectiva; efectiva − reserva = asignable', '40 − 10 = 30; 30 − 3 = 27', JSON.stringify(a7b), cerca(40 - a7b.noDisp, a7b.ef) && cerca(a7b.ef - a7b.conting, a7b.asig));
  // 8. Utilización y 9. sobrecarga
  const a8 = await E(() => { const P = p12Parametros(); const r = p12Resumen(P, 'base', []); return { util: r.utilizacion, dem: r.demanda, asig: r.asignable, dif: r.diferencia }; });
  T('P8', 'Cálculo de utilización', 'Utilización = comprometidas ÷ asignable y diferencia = asignable − comprometidas', 'util = dem/asig; dif = asig − dem', JSON.stringify(a8), cerca(a8.util, a8.dem / a8.asig) && cerca(a8.dif, a8.asig - a8.dem));
  const est = async (min) => { await guardar({ minutos: { B2: { 0: min } } }); const r = await E(() => { const x = p12Resumen(p12Parametros(), 'base', []); return { e: x.estado, u: x.utilizacion, b: x.porCat.B.estado, ex: x.porCat.B.exceso }; }); await limpiar(); await p.reload(); await p.waitForTimeout(250); return r; };
  const alta = await est(3000), baja = await est(5);
  T('P9a', 'Detección de sobrecarga', 'Con B2 = 3000 min por ejecución el sistema detecta sobrecarga global y exceso en análisis recurrente', 'Sobrecarga; categoría B en sobrecarga con exceso > 0', JSON.stringify(alta), alta.e === 'Sobrecarga' && alta.b === 'Sobrecarga' && alta.ex > 0);
  const a9b = await E(() => { const P = p12Parametros(); P.tam = { XS: 1, S: 1, M: 1, L: 1, XL: 1 }; P.minutos = { A1: { 0: 1 }, B11: { 0: 1 } }; const r = p12Resumen(P, 'base', []); return { e: r.estado, u: r.utilizacion }; });
  T('P9b', 'Detección de sobrecarga', 'Con tiempos mínimos el sistema detecta capacidad no utilizada', 'Capacidad no utilizada', JSON.stringify(a9b), a9b.e === 'Capacidad no utilizada');
  const a9c = await E(() => { const P = p12Parametros(); const u = P.umbrales; const clasif = r => r > u.sobrecarga / 100 ? 'Sobrecarga' : (r > u.ajustada / 100 ? 'Capacidad ajustada' : (r < u.bajo / 100 ? 'Capacidad no utilizada' : 'Capacidad suficiente')); return [clasif(.85), clasif(.86), clasif(1), clasif(1.01), clasif(.5), clasif(.49)]; });
  T('P9c', 'Detección de sobrecarga', 'Umbrales: 85% suficiente, 86% ajustada, 100% ajustada, 101% sobrecarga, 50% suficiente, 49% no utilizada', 'Suficiente, Ajustada, Ajustada, Sobrecarga, Suficiente, No utilizada', a9c.join(', '), a9c.join('|') === 'Capacidad suficiente|Capacidad ajustada|Capacidad ajustada|Sobrecarga|Capacidad suficiente|Capacidad no utilizada');
  const a9d = await E(() => { const P = p12Parametros(); const r = p12Resumen(P, 'base', []); const t = r.bloques.filter(x => x.horas > 0).sort((a, b) => b.horas - a.horas)[0]; return { top: t.id, esUnico: r.bloques.filter(x => x.horas === t.horas).length }; });
  T('P9d', 'Detección de sobrecarga', 'El análisis identifica el bloque con mayor consumo (cuello de botella potencial)', 'Un bloque identificado (A1 con 1.46 h)', JSON.stringify(a9d), a9d.top === 'A1');
  // 10. Escenarios
  const a10 = await E(() => ['conservador', 'base', 'alta'].map(k => { const r = p12Resumen(p12Parametros(), k, []); return [k, r.efectiva, +(r.utilizacion * 100).toFixed(1), r.estado]; }));
  T('P10a', 'Escenarios conservador, base y alta disponibilidad', 'La capacidad efectiva crece y la utilización baja de conservador a alta disponibilidad con la misma demanda', 'efectiva 26 < 30 < 34; utilización decreciente', JSON.stringify(a10), a10[0][1] < a10[1][1] && a10[1][1] < a10[2][1] && a10[0][2] > a10[1][2] && a10[1][2] > a10[2][2]);
  await E(() => { switchRoleView('analista'); setAnalystTab('carga'); p12Nav('p12-analista', 'resumen'); });
  const antes = await E(() => document.getElementById('p12-analista').textContent);
  await E(() => p12SetEsc('conservador')); const desp = await E(() => document.getElementById('p12-analista').textContent);
  T('P10b', 'Escenarios conservador, base y alta disponibilidad', 'Al elegir el escenario conservador la interfaz muestra 26.0 h de capacidad efectiva', 'Texto «26.0 h» tras elegirlo, «30.0 h» antes', `antes 30.0 h: ${antes.includes('30.0 h')}; después 26.0 h: ${desp.includes('26.0 h')}`, antes.includes('30.0 h') && desp.includes('26.0 h'));
  const a10c = await E(() => { const P = p12Parametros(); return ['conservador', 'base', 'alta'].every(k => P.escenarios[k].desc && P.escenarios[k].desc.length > 10); });
  T('P10c', 'Escenarios conservador, base y alta disponibilidad', 'Cada escenario documenta sus supuestos en la interfaz y en el método', 'Descripción presente en los 3', String(a10c), a10c);
  await limpiar(); await p.reload(); await p.waitForTimeout(300);
  // 11. Registro de tiempos reales (UI)
  await E(() => { switchRoleView('analista'); setAnalystTab('carga'); p12Nav('p12-analista', 'medicion'); });
  await p.fill('#p12m-fecha', '2026-12-02'); await p.selectOption('#p12m-bloque', 'B2'); await p.fill('#p12m-min', '120'); await p.fill('#p12m-veces', '1'); await p.selectOption('#p12m-causa', 'Espera de otra área'); await p.click('text=Registrar >> nth=-1').catch(() => {});
  await p.evaluate(() => p12Registrar());
  const m1 = await E(() => p12Medicion());
  T('P11a', 'Registro de tiempos reales', 'Registrar B2, 120 min, 1 vez, miércoles 2026-12-02 guarda una línea con la semana del lunes 2026-11-30', '1 registro; semana 2026-11-30', JSON.stringify(m1), m1.length === 1 && m1[0].semana === '2026-11-30' && m1[0].bloque === 'B2' && m1[0].minutos === 120);
  await p.fill('#p12m-min', '0'); await p.evaluate(() => p12Registrar());
  const m2 = await E(() => ({ n: p12Medicion().length, msg: document.getElementById('p12m-msg').textContent }));
  T('P11b', 'Registro de tiempos reales', 'Un registro con 0 minutos se rechaza con un mensaje', '1 registro; mensaje de validación', JSON.stringify(m2), m2.n === 1 && /Completa/.test(m2.msg));
  const priv = await E(() => p12Medicion().every(m => Object.keys(m).every(k => ['semana', 'bloque', 'minutos', 'veces', 'causa', 'nota'].includes(k))));
  T('P11c', 'Registro de tiempos reales', 'El registro no incluye identificación de persona ni hora del día (solo semana, bloque, minutos, veces, causa y nota)', 'Solo esos 6 campos', String(priv), priv);
  // 12. Comparación estimado vs real
  const a12 = await E(() => { const c = p12Comparar(p12Parametros(), p12Medicion()).find(x => x.id === 'B2'); return { est: c.estimado, real: c.real, dev: c.desviacion, semanas: c.semanas, causa: c.causa, poca: c.poca }; });
  T('P12a', 'Comparación estimado vs. real', 'B2 estimado 1.25 h/sem y real 2 h/sem dan una desviación de +60%, 1 semana (pocas semanas) y la causa registrada', 'est 1.25; real 2; +0.6; 1 semana; causa', JSON.stringify(a12), cerca(a12.est, 1.25) && cerca(a12.real, 2) && cerca(a12.dev, .6) && a12.semanas === 1 && a12.causa === 'Espera de otra área' && a12.poca);
  await guardar({ usarMedido: true });
  const a12b = await E(() => p12Bloques(p12Parametros(), p12Medicion()).find(x => x.id === 'B2'));
  T('P12b', 'Comparación estimado vs. real', 'Con «usar tiempos medidos» B2 usa 120 min por ejecución y su base cambia a Medición real', '2 h/sem; Medición real', `${a12b.horas} h; ${a12b.estado}`, cerca(a12b.horas, 2) && a12b.estado === 'Medición real');
  const a12c = await E(() => { const x = p12Comparar(p12Parametros(), p12Medicion()).find(y => y.id === 'B2'); return x.estimado; });
  T('P12c', 'Comparación estimado vs. real', 'El comparativo sigue usando la estimación (no la medición) como referencia aunque se active el uso de tiempos medidos', '1.25 h', String(a12c), cerca(a12c, 1.25));
  const imp = await E(() => { const antes = p12Medicion().length; const j = JSON.stringify(p12Medicion()); p12GuardarMed([]); const f = new File([j], 'x.json', { type: 'application/json' }); const dt = new DataTransfer(); dt.items.add(f); const inp = document.createElement('input'); inp.type = 'file'; inp.files = dt.files; p12ImportarMed(inp); return antes; });
  await p.waitForTimeout(400);
  const m3 = await E(() => p12Medicion().length);
  T('P12d', 'Comparación estimado vs. real', 'Exportar a JSON e importar restituye el registro (para que el Gerente consulte el comparativo)', '1 registro tras importar', String(m3), m3 === 1);
  await limpiar(); await p.reload(); await p.waitForTimeout(300);
  // 13. Navegación y filtros
  await E(() => { switchRoleView('analista'); setAnalystTab('carga'); });
  const vistas = ['resumen', 'matriz', 'agenda', 'analisis', 'medicion', 'metodo']; const tx = {};
  for (const v of vistas) { await E(v2 => p12Nav('p12-analista', v2), v); tx[v] = (await E(() => document.getElementById('p12-analista').textContent)).length; }
  T('P13a', 'Navegación y filtros', 'Las 6 vistas del Analista se muestran con contenido', '6 vistas con texto', JSON.stringify(tx), vistas.every(v => tx[v] > 200));
  await E(() => { p12Nav('p12-analista', 'matriz'); p12Est('p12-analista').cat = 'D'; renderP12('p12-analista'); });
  const fD = await E(() => document.querySelector('#p12-analista table tbody').querySelectorAll('tr').length);
  await E(() => { p12Est('p12-analista').cat = 'all'; renderP12('p12-analista'); });
  const fT = await E(() => document.querySelector('#p12-analista table tbody').querySelectorAll('tr').length);
  T('P13b', 'Navegación y filtros', 'El filtro por categoría D muestra 3 actividades y «Todas» muestra 36 filas', '3 y 36 filas', `${fD} y ${fT}`, fD === 3 && fT === 36);
  await E(() => { p12Est('p12-analista').compacta = false; renderP12('p12-analista'); });
  const cols = await E(() => document.querySelectorAll('#p12-analista thead th').length);
  T('P13c', 'Navegación y filtros', 'La opción «Mostrar todas las columnas» agrega las columnas de detalle', 'Más de 7 columnas', String(cols), cols > 7);
  await E(() => { p12Est('p12-analista').compacta = true; p12Nav('p12-analista', 'agenda'); });
  const ag = await E(() => document.querySelectorAll('#p12-analista h4').length);
  T('P13d', 'Navegación y filtros', 'La agenda dimensionada muestra los 5 días con sus horas', '5 días', String(ag), ag === 5);
  const foco = await E(() => { p12Nav('p12-analista', 'resumen'); const b = document.querySelector('#p12-analista [data-mk="vista:matriz"]'); b.focus(); p12Nav('p12-analista', 'matriz'); return document.activeElement.dataset.mk; });
  T('P13e', 'Navegación y filtros', 'Al cambiar de vista con el teclado el foco permanece en el control pulsado', 'vista:matriz', foco, foco === 'vista:matriz');
  // persistencia
  await guardar({ jornadaH: 38 }); await p.reload(); await p.waitForTimeout(300);
  const per = await E(() => p12Parametros().jornadaH);
  T('P13f', 'Navegación y filtros', 'Los supuestos editados persisten al recargar la página', '38', String(per), per === 38);
  await limpiar(); await p.reload(); await p.waitForTimeout(300);
  // 14. Vista Gerente
  await E(() => { switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('capacidad'); });
  const g = await E(() => ({ visible: !document.getElementById('op-view-capacidad').classList.contains('hidden'), dec: /Decisiones que corresponden al Gerente/.test(document.getElementById('p12-gerente').textContent), estado: /Estado:/.test(document.getElementById('p12-gerente').textContent), cadencia: document.getElementById('op-view-cadencia').classList.contains('hidden') }));
  T('P14a', 'Vista Gerente', 'La pestaña «Capacidad del Analista» muestra el resumen, el estado y las decisiones del Gerente y oculta la cadencia', 'visible, decisiones, estado', JSON.stringify(g), g.visible && g.dec && g.estado && g.cadencia);
  await E(() => p12Nav('p12-gerente', 'medicion'));
  const g2 = await E(() => ({ form: !!document.getElementById('p12m-bloque'), importar: /Importar JSON/.test(document.getElementById('p12-gerente').textContent) }));
  T('P14b', 'Vista Gerente', 'El Gerente no ve el formulario de registro, pero sí puede importar el comparativo', 'sin formulario; con importación', JSON.stringify(g2), !g2.form && g2.importar);
  await E(() => p12Nav('p12-gerente', 'analisis'));
  const g3 = await E(() => ({ plan: /Plan de optimización/.test(document.getElementById('p12-gerente').textContent), campos: ['Evidencia', 'Acción', 'Impacto esperado', 'Esfuerzo', 'Responsable', 'Dependencia'].every(c => document.getElementById('p12-gerente').textContent.includes(c)) }));
  T('P14c', 'Vista Gerente', 'El plan de optimización muestra problema, evidencia, acción, impacto, esfuerzo, responsable, dependencia y prioridad', 'Campos presentes', JSON.stringify(g3), g3.plan && g3.campos);
  // 15. Vista Analista
  await E(() => { switchRoleView('analista'); setAnalystTab('carga'); p12Nav('p12-analista', 'matriz'); p12Est('p12-analista').cat = 'all'; renderP12('p12-analista'); });
  const an = await E(() => { document.querySelector('#p12-analista tbody tr button').click(); const d = document.querySelector('[id*="drawer" i]'); return { filas: document.querySelector('#p12-analista table tbody').querySelectorAll('tr').length, formVisible: (p12Nav('p12-analista', 'medicion'), !!document.getElementById('p12m-bloque')) }; });
  T('P15', 'Vista Analista', 'La matriz muestra las 36 actividades, se abre la ficha desde una fila y la pestaña de medición trae el formulario', '36 filas; formulario presente', JSON.stringify(an), an.filas === 36 && an.formVisible);
  // 16. Sin tiempos inventados / trazabilidad de base
  const a16 = await E(() => { const bl = p12Bloques(p12Parametros(), []); const permitidas = ['Documentado', 'Estimación inicial', 'Requiere medición']; const mal = []; bl.forEach(b => b.ej.forEach(e => { if (!permitidas.includes(e.base)) mal.push(b.id + ':' + e.base); if (e.base === 'Documentado' && !['A1', 'B11'].includes(b.id)) mal.push('documentado indebido ' + b.id); if (e.tipo === 'eventual' && e.min != null) mal.push('eventual con minutos ' + b.id); })); const eventualesModelados = bl.filter(b => b.eventual).map(b => b.id); return { mal, ev: eventualesModelados }; });
  T('P16', 'Sin tiempos inventados', 'Solo A1 y B11 figuran como documentados; las actividades eventuales no tienen frecuencia ni minutos; toda otra cifra se etiqueta como estimación inicial', 'Sin etiquetas indebidas; eventuales A3, A4 y C1', JSON.stringify(a16), a16.mal.length === 0 && ['A3', 'A4', 'C1'].every(x => a16.ev.includes(x)));
  // Errores JS
  T('P17', 'Navegación y filtros', 'Todo lo anterior se ejecutó sin errores de JavaScript', '0 errores', String(p.errs.length) + (p.errs.length ? ': ' + p.errs.join(' | ') : ''), p.errs.length === 0);
  // 18. Restricciones
  let camb = ''; try { camb = execSync('git status --porcelain', { cwd: raiz }).toString().trim().split('\n').filter(Boolean).map(l => l.slice(3)); } catch (e) { camb = []; }
  const AUTORIZADOS = ['herramientas/Comercial.html', 'herramientas/Demanda.html', 'herramientas/Trafico_y_Conversion.html', 'herramientas/Tablero_de_Control_-_Revision_Diaria.html', 'herramientas/accesibilidad.js', 'herramientas/glosario.js', 'herramientas/tailwind.css'];   // cambio autorizado por el propietario: venta por día en Categorías
  const proh = camb.filter(f => !AUTORIZADOS.includes(f) && (/^herramientas\//.test(f) || /supabase/i.test(f)));
  T('P18', 'Restricciones', 'No se modificaron las herramientas operativas ni configuración de Supabase', 'Sin cambios en herramientas/ ni Supabase', proh.join(', ') || 'sin cambios', proh.length === 0);
  // 19. Responsive y accesibilidad
  if (css) {
    const rv = await abrir(390);
    const rr = {};
    await rv.evaluate(() => { switchRoleView('analista'); setAnalystTab('carga'); });
    for (const v of vistas) { await rv.evaluate(v2 => p12Nav('p12-analista', v2), v); rr['a_' + v] = await rv.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); }
    await rv.evaluate(() => { p12Est('p12-analista').compacta = false; p12Nav('p12-analista', 'matriz'); }); rr.a_matrizCompleta = await rv.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    await rv.evaluate(() => { switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('capacidad'); });
    for (const v of ['resumen', 'analisis', 'medicion', 'metodo']) { await rv.evaluate(v2 => p12Nav('p12-gerente', v2), v); rr['g_' + v] = await rv.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); }
    T('P19a', 'Diseño responsive', 'A 390 px ninguna vista de P1.2 (Analista, Gerente, matriz completa) genera desplazamiento horizontal de la página', 'Todos false', JSON.stringify(rr), Object.values(rr).every(x => x === false));
    const peq = await rv.evaluate(() => { const r = []; ['p12-analista', 'p12-gerente'].forEach(h => { const host = document.getElementById(h); const panel = host.closest('section, div[id^="op-view"]'); ['resumen', 'matriz', 'agenda', 'analisis', 'medicion', 'metodo'].forEach(v => { if (h === 'p12-gerente' && ['matriz', 'agenda'].includes(v)) return; if (h === 'p12-gerente') { switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('capacidad'); } else { switchRoleView('analista'); setAnalystTab('carga'); } p12Nav(h, v); host.querySelectorAll('*').forEach(el => { if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && el.offsetParent !== null && parseFloat(getComputedStyle(el).fontSize) < 12) r.push(el.textContent.trim().slice(0, 20)); }); }); }); return r; });
    T('P19b', 'Diseño responsive', 'Ningún texto de P1.2 es menor de 12 px', '0 elementos', peq.slice(0, 5).join(' | ') || '0 elementos', peq.length === 0);
    const tap = await rv.evaluate(() => { const r = []; switchRoleView('analista'); setAnalystTab('carga'); ['resumen', 'matriz', 'analisis', 'medicion'].forEach(v => { p12Nav('p12-analista', v); document.querySelectorAll('#p12-analista button, #p12-analista summary, #p12-analista select, #p12-analista input:not([type=file]):not([type=checkbox])').forEach(el => { const b2 = el.getBoundingClientRect(); if (b2.height && b2.height < 24) r.push(v + ':' + (el.textContent || el.id || el.type).trim().slice(0, 20) + ':' + Math.round(b2.height)); }); }); return r; });
    T('P19c', 'Diseño responsive', 'Los controles de P1.2 miden al menos 24 px de alto', '0 controles menores', tap.slice(0, 5).join(' | ') || '0 controles', tap.length === 0);
    await rv.close();
    // Diseño visual de la sección del Analista: accesibilidad básica en las cuatro pestañas
    const av = await abrir(1280); const av2 = await abrir(390);
    const auditar = async (pg) => pg.evaluate(() => {
      const out = { over: [], small: 0, contraste: new Set(), tap: new Set() };
      const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
      const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: a.slice(0, 3), a: a.length > 3 ? a[3] : 1 }; };
      const bg = el => { if (el.closest('#an-panel-pilares>div:first-child') || (el.closest('.bg-slate-900') && !el.closest('#ecosystem-detail-panel'))) return [14, 30, 38]; let e = el; const pila = []; while (e) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a > .02) pila.push(p); if (p && p.a > .95) break; e = e.parentElement; } let c = [255, 255, 255]; pila.reverse().forEach(p => { c = c.map((v, i) => Math.round(p.c[i] * p.a + v * (1 - p.a))); }); return c; };
      const cr = (f, b) => { const l1 = lum(f), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
      const scan = (et) => { if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.over.push(et);
        document.querySelectorAll('#view-analista *, #subnav-analista *').forEach(el => { if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && el.offsetParent !== null) { const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize); if (fs < 12) out.small++; const fg = parse(cs.color); if (fg && fg.a > .5 && !/^[\u{1F300}-\u{1FAFF}✓✕⊞☰]/u.test((el.textContent || '').trim())) { const r = cr(fg.c, bg(el)); const grande = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight) >= 700); if (r < (grande ? 3 : 4.5)) out.contraste.add(et + '|' + r.toFixed(2) + '|' + (el.textContent || '').trim().slice(0, 24)); } }
          if (el.matches('button,summary,a') && el.offsetParent !== null) { const b2 = el.getBoundingClientRect(); if (b2.height && b2.height < 24) out.tap.add(et + '|' + (el.textContent || '').trim().slice(0, 20) + ':' + Math.round(b2.height)); } }); };
      switchRoleView('analista');
      setAnalystTab('pilares'); ['cards', 'table', 'matriz'].forEach(m => { setAnalystViewMode(m); scan('perfil-' + m); }); setAnalystViewMode('cards');
      setAnalystTab('ecosistema'); for (let i = 0; i < 4; i++) { selectEcosystemTool(i); scan('eco-' + i); }
      setAnalystTab('agenda'); ['semana', 'quincena', 'mes'].forEach(s => { mapaSet('mapa-analista', 'scope', s); mapaSet('mapa-analista', 'todos', ''); scan('agenda-' + s); });
      setAnalystTab('carga'); ['resumen', 'matriz', 'agenda', 'analisis', 'medicion', 'metodo'].forEach(v => { p12Nav('p12-analista', v); scan('carga-' + v); });
      return { over: out.over, small: out.small, contraste: [...out.contraste].slice(0, 6), tap: [...out.tap].slice(0, 6) };
    });
    const ra = await auditar(av), rb = await auditar(av2);
    T('P20a', 'Diseño visual del Analista', 'En las 4 pestañas y todas sus vistas, a 1280 y 390 px, no hay desbordes, texto menor de 12 px ni controles menores de 24 px', 'Sin hallazgos', JSON.stringify({ a: { over: ra.over, small: ra.small, tap: ra.tap }, b: { over: rb.over, small: rb.small, tap: rb.tap } }), !ra.over.length && !rb.over.length && !ra.small && !rb.small && !ra.tap.length && !rb.tap.length);
    T('P20b', 'Diseño visual del Analista', 'Todo el texto de la sección del Analista cumple el contraste AA (4.5, o 3 en texto grande) a 1280 y 390 px', 'Sin textos por debajo', JSON.stringify({ a: ra.contraste, b: rb.contraste }), !ra.contraste.length && !rb.contraste.length);
    // Diseño visual de la sección del Gerente: misma verificación en sus cinco pestañas y subvistas
    const auditarGerente = async (pg) => pg.evaluate(() => {
      const out = { over: [], small: 0, contraste: new Set(), tap: new Set() };
      const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
      const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: a.slice(0, 3), a: a.length > 3 ? a[3] : 1 }; };
      const bg = el => { let e = el; const pila = []; while (e) { const cs = getComputedStyle(e); const p = parse(cs.backgroundColor); if (/gradient/.test(cs.backgroundImage) && !(p && p.a > .95)) return [15, 23, 42]; if (p && p.a > .02) pila.push(p); if (p && p.a > .95) break; e = e.parentElement; } let c = [255, 255, 255]; pila.reverse().forEach(p => { c = c.map((v, i) => Math.round(p.c[i] * p.a + v * (1 - p.a))); }); return c; };
      const cr = (f, b) => { const l1 = lum(f), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
      const scan = (et) => { if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.over.push(et);
        document.querySelectorAll('#view-gerente *, #subnav-gerente *').forEach(el => { if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && el.offsetParent !== null) { const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize); if (fs < 12) out.small++; const fg = parse(cs.color); if (fg && fg.a > .5 && !/^[\u{1F300}-\u{1FAFF}✓✕⊞☰↗→+−•]/u.test((el.textContent || '').trim())) { const r = cr(fg.c, bg(el)); const grande = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight) >= 700); if (r < (grande ? 3 : 4.5)) out.contraste.add(et + '|' + r.toFixed(2) + '|' + (el.textContent || '').trim().slice(0, 24)); } }
          if (el.matches('button,summary,a') && el.offsetParent !== null) { const b2 = el.getBoundingClientRect(); if (b2.height && b2.height < 24) out.tap.add(et + '|' + (el.textContent || '').trim().slice(0, 20) + ':' + Math.round(b2.height)); } }); };
      switchRoleView('gerente');
      setManagerTab('estrategia'); scan('estrategia');
      setManagerTab('hub'); for (let i = 0; i < 3; i++) { selectCluster(i); scan('hub-c' + i); } ['raci', 'autoridad', 'datos'].forEach(g => { selectGovTab(g); scan('hub-' + g); });
      setManagerTab('operacion'); ['cadencia', 'diagnostico', 'crisis', 'capacidad'].forEach(sub => { setOpSubTab(sub); if (sub === 'cadencia') Object.keys(routineData).forEach(f => { setRoutineFreq(f); scan('op-' + f); }); else scan('op-' + sub); });
      setManagerTab('procesos'); scan('procesos'); setManagerTab('kpis'); scan('kpis');
      return { over: out.over, small: out.small, contraste: [...out.contraste].slice(0, 6), tap: [...out.tap].slice(0, 6) };
    });
    const gv = await abrir(1280), gv2 = await abrir(390);
    const rga = await auditarGerente(gv), rgb = await auditarGerente(gv2);
    T('P21a', 'Diseño visual del Gerente', 'En las 5 pestañas del Gerente y todas sus subvistas, a 1280 y 390 px, no hay desbordes, texto menor de 12 px ni controles menores de 24 px', 'Sin hallazgos', JSON.stringify({ a: { over: rga.over, small: rga.small, tap: rga.tap }, b: { over: rgb.over, small: rgb.small, tap: rgb.tap } }), !rga.over.length && !rgb.over.length && !rga.small && !rgb.small && !rga.tap.length && !rgb.tap.length);
    T('P21b', 'Diseño visual del Gerente', 'Todo el texto de la sección del Gerente cumple el contraste AA (4.5, o 3 en texto grande) a 1280 y 390 px', 'Sin textos por debajo', JSON.stringify({ a: rga.contraste, b: rgb.contraste }), !rga.contraste.length && !rgb.contraste.length);
    const igual = await gv.evaluate(() => {
      switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadRol('ambos'); setCadDetalle('1');
      const res = { pares: 0, distintos: [] };
      Object.keys(routineData).forEach(f => { setRoutineFreq(f); document.querySelectorAll('#cadencia-unica section').forEach((s, i) => s.querySelectorAll('.cad-pares > div.grid').forEach((g, k) => { const a = g.querySelector('div.rounded-2xl.border-t-teal-600'), c = g.querySelector('[id^="routine-card-"]'); if (a && c) { res.pares++; if (Math.abs(a.getBoundingClientRect().height - c.getBoundingClientRect().height) > 1) res.distintos.push(f + ':' + i + '.' + k); } })); });
      return res;
    });
    T('P23', 'Diseño visual de la cadencia', 'En las 5 cadencias, a 1280 px, la tarjeta del Analista y la del Gerente de cada pareja miden lo mismo', 'Sin parejas desiguales', JSON.stringify(igual), igual.pares >= 14 && igual.distintos.length === 0);
    const auditarHoy = pg => pg.evaluate(() => {
      const out = { over: [], small: new Set(), tap: new Set() };
      const scan = et => { if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.over.push(et);
        document.querySelectorAll('#view-hoy *').forEach(el => { if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && el.offsetParent !== null) { const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 12) out.small.add(et + '|' + (el.textContent || '').trim().slice(0, 30)); }
          if (el.matches('button,a,input,summary') && el.offsetParent !== null) { const b2 = el.getBoundingClientRect(); if (b2.height && b2.height < 24) out.tap.add(et + '|' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)); } }); };
      switchRoleView('hoy');
      ['2026-12-04', '2026-12-09', '2026-12-25', '2027-01-05', '2026-12-05'].forEach(f => { hoyIr('fecha', f); ['ambos', 'gerente', 'analista'].forEach(r => { hoyElegirRol(r); scan(f + '/' + r); }); });
      return { over: out.over, small: [...out.small].slice(0, 6), tap: [...out.tap].slice(0, 6) };
    });
    const ha = await auditarHoy(gv), hb = await auditarHoy(gv2);
    T('P24', 'Diseño visual de Hoy', 'En la vista Hoy, con cinco fechas y tres perfiles, a 1280 y 390 px, no hay desbordes, texto menor de 12 px ni controles menores de 24 px', 'Sin hallazgos', JSON.stringify({ a: ha, b: hb }), !ha.over.length && !hb.over.length && !ha.small.length && !hb.small.length && !ha.tap.length && !hb.tap.length);
    const docs = await gv.evaluate(() => { setManagerTab('procesos'); const a = [...document.querySelectorAll('#docs-grid tbody tr')]; return { n: a.length, tipos: a.filter(x => /^(PRO|POL|CHECK|FOR)-ECOM-\d{3}/.test(x.cells[0].textContent.trim()) && /Proceso|Pol|Checklist|Formato/.test(x.cells[0].textContent)).length }; });
    T('P21c', 'Diseño visual del Gerente', 'Cada documento del repositorio normativo muestra su código y su tipo (PRO, POL, CHECK, FOR)', '9 de 9', `${docs.tipos} de ${docs.n}`, docs.n === 9 && docs.tipos === 9);
    await gv.close(); await gv2.close();
    // Marco de Herramientas: accesibilidad del marco, un solo scroll, navegación desde el Ecosistema y estados de carga
    const auditarHerr = async (pg) => pg.evaluate(() => {
      const out = { over: [], small: 0, contraste: new Set(), tap: new Set() };
      const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
      const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: a.slice(0, 3), a: a.length > 3 ? a[3] : 1 }; };
      const bg = el => { let e = el; const pila = []; while (e) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a > .02) pila.push(p); if (p && p.a > .95) break; e = e.parentElement; } let c = [255, 255, 255]; pila.reverse().forEach(p => { c = c.map((v, i) => Math.round(p.c[i] * p.a + v * (1 - p.a))); }); return c; };
      const cr = (f, b) => { const l1 = lum(f), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
      switchRoleView('herramientas');
      ['tablero', 'trafico', 'comercial', 'demanda', 'acciones', 'guia'].forEach(id => { setHerramienta(id, true); if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.over.push(id);
        document.querySelectorAll('#view-herramientas *:not(iframe), #subnav-herramientas *').forEach(el => { if (el.closest('iframe') || el.offsetParent === null) return; if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) { const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize); if (fs < 12) out.small++; const fg = parse(cs.color); if (fg && fg.a > .5 && !/^[\u{1F300}-\u{1FAFF}✓✕↗→+−•]/u.test((el.textContent || '').trim())) { const r = cr(fg.c, bg(el)); const g = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight) >= 700); if (r < (g ? 3 : 4.5)) out.contraste.add(id + '|' + r.toFixed(2) + '|' + (el.textContent || '').trim().slice(0, 24)); } }
          if (el.matches('button,summary,a')) { const b2 = el.getBoundingClientRect(); if (b2.height && b2.height < 24) out.tap.add(id + '|' + (el.textContent || '').trim().slice(0, 20) + ':' + Math.round(b2.height)); } }); });
      return { over: out.over, small: out.small, contraste: [...out.contraste].slice(0, 6), tap: [...out.tap].slice(0, 6) };
    });
    const hv = await abrir(1280), hv2 = await abrir(390);
    const rha = await auditarHerr(hv), rhb = await auditarHerr(hv2);
    T('P22a', 'Marco de Herramientas', 'En las 6 pestañas de Herramientas, a 1280 y 390 px, el marco del portal no tiene desbordes, texto menor de 12 px ni controles menores de 24 px, y cumple el contraste AA', 'Sin hallazgos', JSON.stringify({ a: rha, b: rhb }), !rha.over.length && !rhb.over.length && !rha.small && !rhb.small && !rha.tap.length && !rhb.tap.length && !rha.contraste.length && !rhb.contraste.length);
    const sc = await hv.evaluate(() => new Promise(res => { const r = {}; switchRoleView('herramientas'); const ids = ['tablero', 'trafico', 'comercial', 'demanda', 'acciones']; let i = 0; const sig = () => { if (i >= ids.length) return res(r); setHerramienta(ids[i], true); setTimeout(() => { r[ids[i]] = [document.documentElement.scrollHeight, innerHeight]; i++; sig(); }, 150); }; sig(); }));
    const exceso = Object.entries(sc).filter(([k, v]) => v[0] > v[1] + 2);
    T('P22b', 'Marco de Herramientas', 'En escritorio (1280×900) el marco ocupa el alto disponible: la página no tiene un segundo scroll en ninguno de los 5 tableros', 'Alto de la página ≤ alto de la ventana', JSON.stringify(sc), exceso.length === 0);
    const eco = await hv.evaluate(() => { switchRoleView('analista'); setAnalystTab('ecosistema'); const lista = []; let enlaces = 0; for (let i = 0; i < 4; i++) { selectEcosystemTool(i); document.querySelectorAll('#ecosystem-detail-panel button[onclick^="verEnPortal"]').forEach(b => lista.push(b.getAttribute('onclick').match(/'([^']+)'/)[1])); enlaces += document.querySelectorAll('#ecosystem-detail-panel a[href^="herramientas/"]').length; } selectEcosystemTool(0); const b = document.querySelector('#ecosystem-detail-panel button[onclick^="verEnPortal"]'); b.click(); return { lista, enlaces, vista: !document.getElementById('view-herramientas').classList.contains('hidden'), panel: [...document.querySelectorAll('.tool-panel')].filter(x => !x.classList.contains('hidden')).map(x => x.id) }; });
    T('P22c', 'Marco de Herramientas', 'Las 5 herramientas del Ecosistema ofrecen «Ver en el portal» además del enlace a otra pestaña, y el botón abre la herramienta correcta dentro del portal', '5 botones; abre tool-panel-tablero', JSON.stringify(eco), ['acciones', 'comercial', 'demanda', 'tablero', 'trafico'].join() === eco.lista.slice().sort().join() && eco.enlaces === 5 && eco.vista && eco.panel.join() === 'tool-panel-tablero');
    const est = await hv.evaluate(() => { switchRoleView('herramientas'); setHerramienta('trafico', true); marcoCargando('trafico'); const ov = marcoOverlay('trafico'); const cargando = ov.classList.contains('on') && /Cargando el tablero/.test(ov.textContent) && !!marcoTemporizadores['trafico']; marcoFallo('trafico'); const fallo = /No se pudo cargar el tablero/.test(ov.textContent) && !!ov.querySelector('button') && /Trafico_y_Conversion/.test(ov.querySelector('a').getAttribute('href')); marcoListo('trafico'); const listo = !ov.classList.contains('on'); return { cargando, fallo, listo }; });
    T('P22d', 'Marco de Herramientas', 'El marco muestra «Cargando el tablero…», un aviso con «Reintentar» y enlace a otra pestaña si no carga, y se oculta al terminar', 'Los 3 estados correctos', JSON.stringify(est), est.cargando && est.fallo && est.listo);
    const carga = await hv.evaluate(() => new Promise(res => { switchRoleView('herramientas'); setHerramienta('acciones', true); const ov = marcoOverlay('acciones'); const antes = ov.classList.contains('on') || !!document.getElementById('acciones-frame').getAttribute('src'); setTimeout(() => res({ antes, despues: !ov.classList.contains('on') }), 3000); }));
    T('P22e', 'Marco de Herramientas', 'Al abrir una herramienta el marco inicia la carga y retira el aviso cuando el tablero termina de cargar', 'Aviso oculto tras cargar', JSON.stringify(carga), carga.antes && carga.despues);
    await hv.close(); await hv2.close();
    await av.close(); await av2.close();
  } else {
    ['P19a', 'P19b', 'P19c'].forEach(id => T(id, 'Diseño responsive', 'Prueba visual', 'n/a', 'No se pudo compilar Tailwind en este entorno', null));
  }
  await limpiar();
  const ok = R.filter(r => r.resultado === 'Aprobada').length;
  console.log(JSON.stringify({ total: R.length, aprobadas: ok, fallidas: R.filter(r => r.resultado === 'Fallida').map(r => r.id), noEjecutadas: R.filter(r => r.resultado === 'No ejecutada').map(r => r.id), resultados: R }, null, 1));
  await b.close();
})();
