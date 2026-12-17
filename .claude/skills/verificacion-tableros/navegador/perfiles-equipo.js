// Perfiles del equipo (perfiles.html): portada, perfil de cada puesto y detalle operativo. Conserva el contenido de index.html,
// separa lo que viene del portal de lo «por validar», no desborda en móvil y todos sus enlaces al portal abren el módulo correcto.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright'); const { execFileSync } = require('child_process');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  let sync = true; try { execFileSync('node', [RAIZ + '/perfiles/extraer.js', '--revisar'], { stdio: 'pipe' }); } catch (e) { sync = false; }
  ok('datos.js coincide con index.html', sync, 'corre node perfiles/extraer.js');
  const D = (() => { const w = {}; new Function('window', require('fs').readFileSync(RAIZ + '/perfiles/datos.js', 'utf8'))(w); return w.PERFILES_DATOS; })();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ir = async h => { await p.goto('file://' + RAIZ + '/perfiles.html' + h); await p.waitForTimeout(200); };
  const txt = () => p.evaluate(() => document.getElementById('contenido').innerText);
  // 1. portada
  await ir('');
  let r = await p.evaluate(() => ({ nav: [...document.querySelectorAll('#nav a')].map(a => a.textContent), cards: document.querySelectorAll('.cols .pc').length, flujo: document.querySelectorAll('.flow .st').length, h1: document.querySelector('h1').textContent, actual: (document.querySelector('#nav a[aria-current]') || {}).textContent, pv: document.querySelectorAll('.pill.pv').length }));
  ok('navegación de 6 secciones', r.nav.join('|') === 'Perfiles del equipo|Gerente|Analista|Procesos y flujos|Tableros y herramientas|Documentación', r.nav);
  ok('portada: dos tarjetas, flujo de 5 pasos, sección actual marcada', r.cards === 2 && r.flujo === 5 && r.actual === 'Perfiles del equipo' && /Perfiles del equipo de E-commerce/.test(r.h1), r);
  let t = await txt(); ok('portada: dirigir y hacer crecer / vigilar, investigar y explicar', /Dirigir y hacer crecer/.test(t) && /Vigilar, investigar y explicar/.test(t) && /no es un segundo Gerente|no es un segundo Gerente/.test(t) && r.pv >= 2, r);
  ok('portada: lo propuesto está marcado «Por validar»', r.pv === 2, r.pv);
  // 2. Gerente
  await ir('#gerente'); r = await p.evaluate(() => ({ bloques: document.querySelectorAll('.bloque').length, indice: document.querySelectorAll('.indice a').length, tablas: [...document.querySelectorAll('#sino table')].map(x => x.querySelectorAll('tbody tr').length), aut: document.querySelectorAll('#facultades tbody tr').length, dim: document.querySelectorAll('#indicadores tbody tr').length, resp: document.querySelectorAll('#responsabilidades li').length, obj: document.querySelectorAll('#resultado h3').length, can: document.querySelectorAll('#identidad .cols:last-of-type > div').length, prop: document.querySelectorAll('.prop').length, rut: document.querySelectorAll('#actividades .act').length }));
  ok('Gerente: 10 bloques con índice, 22 actividades por cadencia', r.bloques === 10 && r.indice === 10 && r.rut === 22, r);
  ok('Gerente: conserva pilares, objetivos, canales, sí/no, autoridad y dimensiones', r.resp === 17 && r.obj === 3 && r.can === 4 && r.tablas[0] === D.gerente.si.length && r.tablas[1] === D.gerente.no.length && r.aut === D.gerente.autoridad.length && r.dim === 5, r);
  t = await txt(); ok('Gerente: no se le asigna margen ni rentabilidad; la línea nueva está marcada por validar', /margen.*rentabilidad.*costos de adquisición/i.test(t) && /Por validar/.test(t) && !/margen/i.test(D.gerente.pilares.map(x => JSON.stringify(x)).join()), 'revisar');
  ok('Gerente: no aparece como responsabilidad suya la rentabilidad', !D.gerente.si.some(f => /margen|rentabilidad|costo de adquisici/i.test(f.join(' '))));
  // 3. Analista
  await ir('#analista'); r = await p.evaluate(() => ({ act: document.querySelectorAll('#lista-act .act').length, tablas: [...document.querySelectorAll('#sino table')].map(x => x.querySelectorAll('tbody tr').length), prop: document.querySelectorAll('.prop').length, bloques: document.querySelectorAll('.bloque').length }));
  ok('Analista: 10 bloques, 36 actividades, sí/no completos', r.bloques === 10 && r.act === 36 && r.tablas[0] === D.analista.si.length && r.tablas[1] === D.analista.no.length, r);
  t = await txt(); ok('Analista: alcance B (investiga, documenta, escala, da seguimiento) y no corrige sistemas', /investiga dónde se origina/.test(t) && /no corrige Data Layer, no configura GA4/.test(t) && /mide si cada acción funcionó/.test(t), 'texto');
  ok('Analista: medición de resultados y alcance B marcados por validar', r.prop >= 4, r.prop);
  await p.click('#filtros-act .chip[data-area="Optimización UX"]'); const nUx = D.analista.actividades.filter(a => a.pillarLabel === 'Optimización UX').length;
  ok('filtro por área', await p.evaluate(() => [...document.querySelectorAll('#lista-act .act')].filter(d => !d.hidden).length) === nUx);
  await p.click('#filtros-act .chip[data-area=""]'); await p.fill('#buscar-act', 'AN-07'); ok('búsqueda por código', await p.evaluate(() => [...document.querySelectorAll('#lista-act .act')].filter(d => !d.hidden).length) === 1);
  await p.fill('#buscar-act', ''); await p.click('#lista-act .act summary'); ok('detalle de una actividad (entregable, indicador)', await p.evaluate(() => /Entregable/.test(document.querySelector('#lista-act .act[open] dl').textContent) && /Indicador/.test(document.querySelector('#lista-act .act[open] dl').textContent)));
  // 4. detalle operativo
  await ir('#procesos'); r = await p.evaluate(() => document.querySelectorAll('tbody tr').length); ok('Procesos: 9 procesos con su resumen', r === D.compartido.procesos.length && D.compartido.procesos.length === 9, r);
  await ir('#tableros'); r = await p.evaluate(() => ({ n: document.querySelectorAll('.cols > article.card').length, usa: [...document.querySelectorAll('.pill.g')].length })); ok('Tableros: 8 tableros, con su uso en el catálogo del Analista', r.n === 8 && r.usa === 7, r);
  await ir('#documentacion'); r = await p.evaluate(() => ({ k: document.querySelectorAll('#kpis tbody tr').length, raci: document.querySelectorAll('#raci tbody tr').length, g: document.querySelectorAll('#glosario tbody tr').length, b: document.querySelectorAll('#bloques tbody tr').length }));
  ok('Documentación: 36 indicadores, 14 RACI, 18 términos', r.k === 36 && r.raci === 14 && r.g === 18 && r.b === 34, r);
  await p.fill('#buscar-doc', 'ticket'); ok('búsqueda en la documentación', await p.evaluate(() => { const v = [...document.querySelectorAll('main tbody tr')].filter(x => !x.hidden).length; return v > 0 && v < 80 && /coinciden/.test(document.getElementById('cuenta-doc').textContent); }));
  // 5. conservación: todo identificador del portal aparece en alguna vista
  let todo = ''; for (const h of ['#inicio', '#gerente', '#analista', '#procesos', '#tableros', '#documentacion']) { await ir(h); todo += ' ' + await p.evaluate(() => document.getElementById('contenido').textContent); }
  const faltan = [...D.analista.actividades.map(a => a.id), ...D.analista.actividades.map(a => a.title), ...D.compartido.kpis.map(k => k.title), ...D.compartido.glosario.map(g => g.term), ...D.compartido.procesos.map(x => x.code), ...D.gerente.pilares.flatMap(x => x.items.map(i => i.title)), ...D.compartido.raci.map(x => x.proc), ...Object.values(D.gerente.rutina).flatMap(x => x.tasks.map(q => q.title))].filter(x => !todo.includes(x));
  ok('conservación: actividades, indicadores, glosario, procesos, pilares y RACI aparecen', !faltan.length, faltan.slice(0, 5));
  // 6. enlaces al portal: cada destino abre su módulo
  const destinos = new Set(); for (const h of ['#inicio', '#gerente', '#analista', '#procesos', '#tableros', '#documentacion']) { await ir(h); (await p.evaluate(() => [...document.querySelectorAll('a[href^="index.html#ir="]')].map(a => a.getAttribute('href')))).forEach(d => destinos.add(d)); }
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('portal: ' + e.message)); let malos = [];
  for (const d of destinos) { await q.goto('file://' + RAIZ + '/' + d); await q.waitForTimeout(300); const [, rol, sub] = /#ir=([a-z]+)(?:\/([a-z]+))?/.exec(d);
    const vis = await q.evaluate(([rol, sub]) => { const v = id => { const e = document.getElementById(id); return !!e && !e.classList.contains('hidden') && e.offsetParent !== null; }; return rol === 'gerente' ? v('view-gerente') && (!sub || v('mgr-panel-' + sub)) : rol === 'analista' ? v('view-analista') && (!sub || v('an-panel-' + sub)) : rol === 'herramientas' ? v('tool-panel-' + sub) : rol === 'hoy' ? v('view-hoy') : true; }, [rol, sub]); if (!vis) malos.push(d); }
  ok(`enlaces al portal (${destinos.size}) abren su módulo, incluido Hoy`, destinos.has('index.html#ir=hoy') && destinos.size >= 6 && !malos.length, malos);
  await q.goto('file://' + RAIZ + '/index.html'); await q.waitForTimeout(300); ok('el portal enlaza a Perfiles del equipo', await q.evaluate(() => (document.getElementById('enlace-perfiles') || {}).getAttribute?.('href') === 'perfiles.html'));
  // 7. móvil
  const m = await b.newContext({ viewport: { width: 390, height: 800 } }); await m.route(/^https?:\/\/(?!file)/, r => r.abort()); const pm = await m.newPage();
  for (const h of ['#inicio', '#gerente', '#analista', '#procesos', '#tableros', '#documentacion']) { await pm.goto('file://' + RAIZ + '/perfiles.html' + h); await pm.waitForTimeout(150); const o = await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok('móvil sin desborde horizontal ' + h, o <= 1, o); }
  ok('sin errores de consola ni de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
