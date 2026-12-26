// Menú del portal: Centro de Dirección (inicio), Hoy, Perfiles (con Gerente y Analista dentro) y Herramientas; Glosario aparte, hasta abajo.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  for (const [w, h] of [[1280, 900], [390, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/index.html'); await pg.waitForTimeout(700);
    await pg.addStyleTag({ content: '.hidden{display:none!important}' });   // en producción lo define Tailwind
    const r = await pg.evaluate(() => {
      const o = {}, vis = id => { const e = document.getElementById(id); return !!e && !e.classList.contains('hidden'); }, on = id => document.getElementById(id).classList.contains('is-on'), solo = (...ids) => ['view-centro', 'view-hoy', 'view-perfiles', 'view-gerente', 'view-analista', 'view-herramientas'].every(v => vis(v) === ids.includes(v));
      o.orden = [...document.querySelectorAll('#role-nav .ds-nav-item')].map(x => x.textContent.trim()).join('|') === 'Centro de Dirección|Hoy|Perfiles|Tableros y herramientas';
      o.inicio = solo('view-centro') && on('role-tab-centro') && !vis('subnav-perfiles') && !vis('subnav-herramientas') && /Centro de Dirección/.test(document.getElementById('view-centro').textContent);
      o.glosarioAbajo = document.getElementById('btn-glosario').closest('nav').id === 'nav-pie' && document.getElementById('app-nav').lastElementChild.id === 'nav-pie' && !document.querySelector('#role-nav #btn-glosario');
      switchRoleView('hoy'); o.hoy = solo('view-hoy') && on('role-tab-hoy') && !on('role-tab-centro');
      switchRoleView('perfiles'); o.perfiles = solo('view-perfiles') && on('role-tab-perfiles') && vis('subnav-perfiles') && vis('nav-hijos-gerente') && !vis('nav-hijos-analista') && on('perf-tab-gerente');
      o.sinInicio = !document.getElementById('perf-tab-inicio') && [...document.querySelectorAll('#subnav-perfiles button')].every(x => !/^Inicio$/.test(x.textContent.trim()));
      setManagerTab('hub'); switchRoleView('gerente'); o.gerente = solo('view-gerente') && on('role-tab-perfiles') && vis('nav-hijos-gerente') && !vis('nav-hijos-analista') && on('mgr-tab-hub') && !on('perf-tab-gerente') && vis('mgr-panel-hub');
      switchRoleView('analista'); setAnalystTab('agenda'); o.analista = solo('view-analista') && on('role-tab-perfiles') && vis('nav-hijos-analista') && !vis('nav-hijos-gerente') && on('an-tab-agenda') && vis('an-panel-agenda');
      abrirPerfil('analista'); o.abrirPerfil = solo('view-perfiles') && vis('nav-hijos-analista') && on('perf-tab-analista') && !on('an-tab-agenda');
      setPerfil('procesos'); o.otraSeccion = !vis('nav-hijos-analista') && !vis('nav-hijos-gerente') && on('perf-tab-procesos');
      setManagerTab('centro'); o.centroRedirige = solo('view-centro') && on('role-tab-centro');
      switchRoleView('herramientas'); o.herramientas = solo('view-herramientas') && on('role-tab-herramientas') && vis('subnav-herramientas') && !vis('subnav-perfiles');
      document.querySelector('.ds-brand').click(); o.logo = solo('view-centro') && on('role-tab-centro');
      document.getElementById('btn-glosario').click(); o.glosario = document.getElementById('context-drawer').getAttribute('aria-hidden') === 'false' && /Glosario|Lenguaje Común/.test(document.getElementById('drawer-subtitle').textContent + document.getElementById('drawer-title').textContent);
      switchRoleView('herramientas'); o.catalogoInicio = vis('tool-panel-catalogo') && on('tool-tab-catalogo') && !vis('tool-panel-tablero');
      o.catalogoCompleto = (() => { const ids = ['tablero', 'trafico', 'comercial', 'demanda', 'promociones', 'calendario', 'acciones', 'guia'], tarjetas = document.querySelectorAll('#tool-catalogo .ds-grid-3 > .ds-card').length, enlaces = [...document.querySelectorAll('#tool-catalogo a[href^="#ir=herramientas/"]')].map(a => a.getAttribute('href').split('/')[1]), menu = [...document.querySelectorAll('#subnav-herramientas .tool-tab-btn')].map(b => b.id.replace('tool-tab-', ''));
        return tarjetas === ids.length && ids.every(i => enlaces.includes(i) && menu.includes(i) && document.getElementById('tool-panel-' + i)) && menu[0] === 'catalogo' && menu.length === ids.length + 1; })();
      setHerramienta('trafico'); o.abreUnaHerramienta = vis('tool-panel-trafico') && !vis('tool-panel-catalogo') && on('tool-tab-trafico');
      setHerramienta('catalogo'); o.volverAlCatalogo = vis('tool-panel-catalogo') && on('tool-tab-catalogo');
      abrirPerfil('procesos'); o.consultaProcesos = solo('view-perfiles') && on('perf-tab-procesos') && !on('role-tab-perfiles') && !vis('subnav-perfiles') && !vis('subnav-herramientas');
      abrirPerfil('documentacion'); o.consultaDocumentacion = solo('view-perfiles') && on('perf-tab-documentacion') && !on('perf-tab-procesos') && !on('role-tab-perfiles');
      o.consultaAbajo = [...document.querySelectorAll('#nav-pie button')].map(x => x.textContent.trim()).join('|') === 'Procesos y flujos|Documentación|Glosario' && !document.getElementById('perf-tab-tableros');
      abrirPerfil('gerente'); o.vuelveAPerfiles = on('role-tab-perfiles') && vis('subnav-perfiles') && !on('perf-tab-documentacion');
      switchRoleView('gerente'); document.getElementById('perf-tab-gerente').click(); o.perfilDesdeTrabajo = solo('view-perfiles') && on('perf-tab-gerente');
      abrirPerfil('procesos'); document.getElementById('role-tab-perfiles').click(); o.perfilesDesdeConsulta = solo('view-perfiles') && on('perf-tab-gerente') && on('role-tab-perfiles') && !on('perf-tab-procesos') && /Perfil|Gerente/.test(document.getElementById('perfiles-contenido').textContent) && !/Procesos y flujos/.test(document.getElementById('perfiles-contenido').querySelector('h2,h1').textContent);
      abrirPerfil('gerente'); document.getElementById('mgr-tab-estrategia').click(); o.pestanaDesdePerfiles = solo('view-gerente') && on('mgr-tab-estrategia') && vis('mgr-panel-estrategia') && on('role-tab-perfiles');
      abrirPerfil('analista'); document.getElementById('an-tab-agenda').click(); o.pestanaAnalistaDesdePerfiles = solo('view-analista') && on('an-tab-agenda') && vis('an-panel-agenda') && on('role-tab-perfiles');
      document.getElementById('role-tab-perfiles').click(); o.perfilesRecuerdaAnalista = solo('view-perfiles') && on('perf-tab-analista');
      o.unSoloActivo = document.querySelectorAll('#role-nav .is-on').length === 1;
      return o;
    });
    if (w === 1280) Object.entries(r).forEach(([k, v]) => ok(k, v)); else ok('móvil 390: mismas comprobaciones', Object.values(r).every(Boolean), r);
    // enlaces viejos y profundos
    const q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message));
    for (const [d, f] of [['gerente/hub', () => !document.getElementById('view-gerente').classList.contains('hidden') && document.getElementById('mgr-tab-hub').classList.contains('is-on') && document.getElementById('role-tab-perfiles').classList.contains('is-on')], ['gerente/centro', () => !document.getElementById('view-centro').classList.contains('hidden')], ['analista/carga', () => document.getElementById('an-tab-carga').classList.contains('is-on') && !document.getElementById('view-analista').classList.contains('hidden')], ['perfiles/inicio', () => !document.getElementById('view-perfiles').classList.contains('hidden') && /Perfiles del equipo de E-commerce/.test(document.getElementById('perfiles-contenido').textContent)], ['perfiles/tableros', () => !document.getElementById('view-herramientas').classList.contains('hidden') && !document.getElementById('tool-panel-catalogo').classList.contains('hidden')], ['herramientas', () => !document.getElementById('tool-panel-catalogo').classList.contains('hidden')], ['herramientas/demanda', () => !document.getElementById('tool-panel-demanda').classList.contains('hidden')], ['perfiles', () => !document.getElementById('view-perfiles').classList.contains('hidden') && document.getElementById('perf-tab-gerente').classList.contains('is-on')], ['hoy', () => !document.getElementById('view-hoy').classList.contains('hidden')]]) {
      await q.goto('file://' + RAIZ + '/index.html#ir=' + d); await q.waitForTimeout(300); await q.addStyleTag({ content: '.hidden{display:none!important}' }); await q.evaluate(() => irDesdeHash());
      if (w === 1280) ok(`enlace #ir=${d}`, await q.evaluate(f));
    }
    if (w === 390) { const dsc = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok('móvil: sin desborde horizontal nuevo', dsc <= 12, dsc); }
    ok(`sin errores de página (${w})`, !errs.length, errs.join('|')); await ctx.close();
  }
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
