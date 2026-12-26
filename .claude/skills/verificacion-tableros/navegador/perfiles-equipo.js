// Perfiles del equipo dentro del portal (index.html + perfiles/portal.js): inicio, Gerente, Analista, procesos, tableros y documentación.
// Todo se pinta en la misma página, leyendo los arreglos del portal (sin copia). Verifica que se conserva el contenido,
// que lo propuesto está marcado «Por validar», que el menú y los enlaces profundos funcionan y que no desborda en móvil.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + RAIZ + '/index.html'); await p.waitForTimeout(500);
  const sec = s => p.evaluate(s => { switchRoleView('perfiles'); setPerfil(s); const c = document.getElementById('perfiles-contenido'); return c.innerText; }, s);

  ok('el portal abre en el Centro de Dirección y Hoy es la segunda opción del menú', await p.evaluate(() => !document.getElementById('view-centro').classList.contains('hidden') && document.getElementById('view-perfiles').classList.contains('hidden') && document.getElementById('role-tab-centro').getAttribute('aria-current') === 'page' && [...document.querySelectorAll('#role-nav .ds-nav-item')].map(x => x.textContent.trim()).join('|') === 'Centro de Dirección|Hoy|Perfiles|Tableros y herramientas' && document.getElementById('btn-glosario').closest('nav').id === 'nav-pie'));
  // 1. menú y portada
  let t = await sec('inicio');
  let r = await p.evaluate(() => ({ menu: [...document.querySelectorAll('#subnav-perfiles .perf-tab-btn')].map(x => x.textContent.trim()).join('|'), visible: !document.getElementById('subnav-perfiles').classList.contains('hidden'), marco: !!document.getElementById('perfiles-marco'), perfiles: document.querySelectorAll('#perfiles-contenido .ds-grid-2 > .ds-card').length, pasos: [...document.querySelectorAll('#perfiles-contenido b.ds-t-strong')].filter(x => ['Analista', 'Entregable', 'Gerencia', 'Resultado', 'Retroalimentación'].includes(x.textContent)).length, pv: document.querySelectorAll('#perfiles-contenido .ds-pill.is-warn').length, enlaces: document.querySelectorAll('#perfiles-contenido a[href^="#ir="]').length }));
  ok('menú de Perfiles (dos perfiles) dentro del portal y sin marco incrustado', r.menu === 'Perfil y alcance|Perfil y alcance' && r.visible && !r.marco, r);
  ok('inicio: dos perfiles, flujo de 5 pasos y enlaces del portal', r.perfiles === 2 && r.pasos === 5 && r.enlaces >= 8 && /Dirigir y hacer crecer/.test(t) && /Vigilar, investigar y explicar/.test(t) && /no es un segundo Gerente/.test(t), r);
  ok('inicio: lo propuesto está marcado «Por validar» (2)', r.pv === 2, r.pv);

  // 2. Gerente
  t = await sec('gerente');
  r = await p.evaluate(() => { const c = document.getElementById('perfiles-contenido'); return { bloques: c.querySelectorAll('section[data-b]').length, indice: c.querySelectorAll('.perf-indice a').length, rut: c.querySelectorAll('#perf-g-actividades details').length, rutaEsp: Object.values(routineData).reduce((n, x) => n + x.tasks.length, 0), resp: c.querySelectorAll('#perf-g-responsabilidades li').length, respEsp: fourPilarsData.reduce((n, p) => n + p.items.length, 0), obj: c.querySelectorAll('#perf-g-resultado h3').length, can: c.querySelectorAll('#perf-g-identidad .ds-grid-2 > div').length, aut: c.querySelectorAll('#perf-g-facultades tbody tr').length, autEsp: authorityRows.length, dim: c.querySelectorAll('#perf-g-indicadores tbody tr').length, si: [...c.querySelectorAll('#perf-g-sino table')].map(x => x.querySelectorAll('tbody tr').length), siEsp: [document.getElementById('h-si'), document.getElementById('h-no')].map(h => h.closest('section').querySelectorAll('tbody tr').length), pv: c.querySelectorAll('.ds-pill.is-warn').length, meta: /Reporta a/.test(c.textContent) && /Gerencia Sr\. E-commerce/.test(c.textContent) }; });
  ok('Gerente: 10 bloques con índice y las actividades por cadencia', r.bloques === 10 && r.indice === 10 && r.rut === r.rutaEsp && r.rutaEsp === 22, r);
  ok('Gerente: conserva pilares, objetivos, canales, sí/no, autoridad y dimensiones', r.resp === r.respEsp && r.respEsp === 17 && r.obj === 3 && r.can === 4 && r.si.join() === r.siEsp.join() && r.aut === r.autEsp && r.dim === 5 && r.meta, r);
  ok('Gerente: no se le asigna margen ni rentabilidad; la línea nueva está marcada por validar', /margen.*rentabilidad.*costos de adquisición/i.test(t) && r.pv === 2, r.pv);
  ok('Gerente: aclara puesto contra área y que TI implementa la medición', /«Gerencia» es la función y «Gerente» es quien la dirige/.test(t) && /validación funcional de lo que TI implementa en Data Layer, GTM y GA4/.test(await p.evaluate(() => JSON.stringify(fourPilarsData))), 'texto');

  // 3. Analista
  t = await sec('analista');
  r = await p.evaluate(() => { const c = document.getElementById('perfiles-contenido'); return { bloques: c.querySelectorAll('section[data-b]').length, act: c.querySelectorAll('#perf-lista-act details').length, esp: analystTasksData.length, si: [...c.querySelectorAll('#perf-a-sino table')].map(x => x.querySelectorAll('tbody tr').length), siEsp: [document.getElementById('h-an-si'), document.getElementById('h-an-no')].map(h => h.closest('section').querySelectorAll('tbody tr').length), pv: c.querySelectorAll('.ds-pill.is-warn').length }; });
  ok('Analista: 10 bloques, las actividades del catálogo, sí/no completos', r.bloques === 10 && r.act === r.esp && r.esp === 36 && r.si.join() === r.siEsp.join(), r);
  ok('Analista: alcance B, no corrige sistemas y medición de resultados', /investiga dónde se origina/.test(t) && /no corrige Data Layer, no configura GA4/.test(t) && /mide si cada acción funcionó/.test(t), 'texto');
  ok('Analista: lo propuesto está marcado «Por validar» (4)', r.pv === 4, r.pv);
  const nUx = await p.evaluate(() => analystTasksData.filter(a => a.pillarLabel === 'Optimización UX').length);
  await p.click('#perf-filtros-act [data-area="Optimización UX"]'); const vis = () => p.evaluate(() => [...document.querySelectorAll('#perf-lista-act details')].filter(d => !d.hidden).length);
  ok('filtro por área', await vis() === nUx, nUx);
  await p.click('#perf-filtros-act [data-area=""]'); await p.fill('#perf-buscar-act', 'AN-07'); ok('búsqueda por código', await vis() === 1);
  await p.fill('#perf-buscar-act', ''); await p.click('#perf-lista-act summary'); ok('detalle de una actividad (entregable, indicador)', await p.evaluate(() => /Entregable/.test(document.querySelector('#perf-lista-act details[open]').textContent) && /Indicador/.test(document.querySelector('#perf-lista-act details[open]').textContent)));

  // 4. procesos, tableros y documentación
  await sec('procesos'); r = await p.evaluate(() => ({ filas: document.querySelectorAll('#perfiles-contenido tbody tr').length, esp: processDocsData.length, cad: reglasCadencia.every(x => document.getElementById('perfiles-contenido').textContent.includes(x.tema)) }));
  ok('Procesos: 9 procesos y las cadencias', r.filas === r.esp && r.esp === 9 && r.cad, r);
  await p.evaluate(() => { setPerfil('tableros'); }); await p.waitForTimeout(150); r = await p.evaluate(() => ({ n: document.querySelectorAll('#tool-catalogo .ds-grid-3 > .ds-card').length, usa: document.querySelectorAll('#tool-catalogo .ds-pill.is-ok').length, vista: !document.getElementById('view-herramientas').classList.contains('hidden') }));
  ok('Tableros: 8 tableros, con su uso en el catálogo del Analista', r.n === 8 && r.usa === 7 && r.vista, r);
  await sec('documentacion'); r = await p.evaluate(() => ({ k: document.querySelectorAll('#perf-kpis tbody tr').length, raci: document.querySelectorAll('#perf-raci tbody tr').length, g: document.querySelectorAll('#perf-glosario tbody tr').length, bl: document.querySelectorAll('#perf-bloques tbody tr').length, f: document.querySelectorAll('#perf-fuentes tbody tr').length, esp: [kpisData.length, raciRows.length, glossaryTerms.length, analystBlocks.length, sourceOfTruthRows.length].join() }));
  ok('Documentación: 36 indicadores, 14 RACI, 18 términos, 34 bloques y las fuentes', [r.k, r.raci, r.g, r.bl, r.f].join() === r.esp && r.k === 36 && r.raci === 14 && r.g === 18 && r.bl === 34, r);
  await p.fill('#perf-buscar', 'RACI'); ok('búsqueda en la documentación', await p.evaluate(() => /filas coinciden/.test(document.getElementById('perf-cuenta').textContent)));

  // 5. conservación contra los arreglos del portal
  const faltan = await p.evaluate(() => { const f = []; const dom = s => { switchRoleView('perfiles'); setPerfil(s); return document.getElementById('perfiles-contenido').textContent; };
    const A = dom('analista'), G = dom('gerente'), D = dom('documentacion'), P = dom('procesos');
    analystTasksData.forEach(a => { if (!A.includes(a.id) || !A.includes(a.title)) f.push(a.id); });
    fourPilarsData.forEach(p => p.items.forEach(i => { if (!G.includes(i.title)) f.push(p.code + ' ' + i.title); }));
    Object.values(routineData).forEach(x => x.tasks.forEach(t => { if (!G.includes(t.title)) f.push('rutina ' + t.title); }));
    kpisData.forEach(k => { if (!D.includes(k.title)) f.push('kpi ' + k.title); }); raciRows.forEach(r => { if (!D.includes(r.proc)) f.push('raci ' + r.proc); }); glossaryTerms.forEach(g => { if (!D.includes(g.term)) f.push('término ' + g.term); });
    processDocsData.forEach(d => { if (!P.includes(d.code) || !P.includes(d.title)) f.push(d.code); }); return f; });
  ok('conservación: actividades, indicadores, glosario, procesos, pilares, RACI y rutina aparecen', !faltan.length, faltan.slice(0, 6));

  // 6. enlaces profundos
  const destinos = ['perfiles/inicio', 'perfiles/gerente', 'perfiles/analista', 'perfiles/procesos', 'perfiles/tableros', 'perfiles/documentacion', 'hoy', 'gerente/hub', 'gerente/operacion', 'gerente/procesos', 'gerente/centro', 'analista/agenda', 'analista/carga', 'herramientas/trafico'];
  const malos = []; const q = await ctx.newPage(); q.on('pageerror', e => errs.push('portal: ' + e.message));
  for (const d of destinos) { await q.goto('file://' + RAIZ + '/index.html#ir=' + d); await q.waitForTimeout(250); const [rol, sub] = d.split('/');
    const vis = await q.evaluate(([rol, sub]) => { const v = id => { const e = document.getElementById(id); return !!e && !e.classList.contains('hidden') && e.offsetParent !== null; }; return rol === 'gerente' ? (sub === 'centro' ? v('view-centro') : v('view-gerente') && (!sub || v('mgr-panel-' + sub))) : rol === 'analista' ? v('view-analista') && (!sub || v('an-panel-' + sub)) : rol === 'herramientas' ? v('tool-panel-' + sub) : rol === 'perfiles' && sub === 'tableros' ? v('view-herramientas') && v('tool-panel-catalogo') && document.querySelectorAll('#tool-catalogo .ds-card').length > 0 : rol === 'perfiles' ? v('view-perfiles') && (sub === 'inicio' || document.getElementById('perf-tab-' + sub).classList.contains('is-on')) && document.getElementById('perfiles-contenido').children.length > 0 : rol === 'hoy' ? v('view-hoy') : true; }, [rol, sub]); if (!vis) malos.push(d); }
  ok(`enlaces profundos (${destinos.length}) abren su módulo`, !malos.length, malos);
  await q.goto('file://' + RAIZ + '/index.html#ir=perfiles/inicio'); await q.waitForTimeout(250); await q.click('#perfiles-contenido a[href="#ir=perfiles/analista"]'); await q.waitForTimeout(250);
  ok('un enlace dentro de Perfiles cambia de sección y marca el menú', await q.evaluate(() => document.getElementById('perf-tab-analista').classList.contains('is-on') && !!document.getElementById('perf-lista-act')));

  // 7. móvil
  const m = await b.newContext({ viewport: { width: 390, height: 800 } }); await m.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
  const pm = await m.newPage(); await pm.goto('file://' + RAIZ + '/index.html'); await pm.waitForTimeout(400); await pm.addStyleTag({ content: '.hidden{display:none!important}' }); // en producción lo define Tailwind
  for (const s of ['inicio', 'gerente', 'analista', 'procesos', 'documentacion']) { await pm.evaluate(s => { switchRoleView('perfiles'); setPerfil(s); }, s); await pm.waitForTimeout(150);
    ok('móvil sin desborde horizontal ' + s, await pm.evaluate(() => { const c = document.getElementById('perfiles-contenido'); return c.scrollWidth <= c.clientWidth + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1; })); }
  ok('sin errores de consola ni de página', !errs.length, errs.slice(0, 3));
  await b.close(); if (T.includes(false)) { console.log('HAY FALLAS'); process.exit(1); } console.log('TODO OK');
})();
