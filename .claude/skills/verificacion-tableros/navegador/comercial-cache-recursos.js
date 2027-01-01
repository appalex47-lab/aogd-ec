// Caché de recursos (hallazgo M-1 de la revisión independiente): el CSS compartido y los scripts del Centro de conciliación de Comercial deben actualizarse juntos.
// Se sirve «herramientas/» desde un servidor local con caché larga en los recursos (como GitHub Pages) y sin caché en el HTML, y se simula una publicación nueva:
//  · sin cambiar la referencia (?v=) el navegador conserva lo viejo (control: así se vería sin versión);
//  · al cambiar la referencia (lo que hace «bash herramientas/version.sh») se piden de nuevo los tres recursos acoplados, todos con la misma versión.
// Las otras seis páginas se prueban igual solo con su hoja de estilo. También comprueba que las 7 páginas con indicador y las 6 con glosario cargan sus recursos locales sin error. Solo 127.0.0.1; lo externo se bloquea; nada se escribe.
const RAIZ = require('path').resolve(__dirname, '../../../..'); const HERR = RAIZ + '/herramientas';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
(async () => {
  const T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (typeof x === 'string' ? x : JSON.stringify(x))); };
  const est = { token: null, tokenCss: null, cssExtra: '', uiExtra: '' }, golpes = [];   // token: si se define, sustituye el ?v= de los tres recursos acoplados en Comercial.html
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), nombre = decodeURIComponent(u.pathname.slice(1)), ruta = path.join(HERR, nombre);
    if (!ruta.startsWith(HERR + path.sep) || !fs.existsSync(ruta) || !fs.statSync(ruta).isFile()) { golpes.push({ nombre, v: u.searchParams.get('v'), estado: 404 }); r.writeHead(404); return r.end(); }
    let cuerpo = fs.readFileSync(ruta); const ext = path.extname(ruta);
    if (ext === '.html' && est.tokenCss) cuerpo = Buffer.from(cuerpo.toString('utf8').replace(/(tailwind\.css)\?v=[0-9A-Za-z]+/g, '$1?v=' + est.tokenCss));   // solo la hoja de estilo (páginas distintas de Comercial)
    if (nombre === 'Comercial.html' && est.token) cuerpo = Buffer.from(cuerpo.toString('utf8').replace(/((?:tailwind\.css|conciliacion-sku\.js|conciliacion-sku-ui\.js))\?v=[0-9A-Za-z]+/g, '$1?v=' + est.token));
    if (nombre === 'tailwind.css') cuerpo = Buffer.concat([cuerpo, Buffer.from(est.cssExtra)]);
    if (nombre === 'conciliacion-sku-ui.js') cuerpo = Buffer.concat([cuerpo, Buffer.from(est.uiExtra)]);
    golpes.push({ nombre, v: u.searchParams.get('v'), estado: 200 });
    r.writeHead(200, { 'Content-Type': TIPOS[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=3600' }); r.end(cuerpo);
  });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  // lo externo se bloquea resolviendo todo menos 127.0.0.1 como inexistente (no con page.route: Playwright desactiva la caché HTTP cuando intercepta peticiones, y aquí la caché es justo lo que se mide)
  const b = await chromium.launch({ args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] }), escrituras = [];
  const nuevo = async () => { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await ctx.addInitScript(() => { window.tailwind = {}; }); ctx.on('request', r => { if (r.url().startsWith(base) && r.method() !== 'GET') escrituras.push(r.method() + ' ' + r.url()); }); return ctx; };

  // 1. las 7 páginas con indicador y las 6 con glosario cargan sus recursos locales (sin 404, sin errores)
  const PAGS = ['Acciones', 'Calendario', 'Comercial', 'Demanda', 'Promociones', 'Tablero_de_Control_-_Revision_Diaria', 'Trafico_y_Conversion'], SIN_GLO = ['Calendario'];
  for (const f of PAGS) {
    const ctx = await nuevo(), p = await ctx.newPage(), errs = [], ini = golpes.length; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + f + '.html'); await p.waitForTimeout(1200);
    const mios = golpes.slice(ini), malos = mios.filter(g => g.estado !== 200), css = mios.filter(g => g.nombre === 'tailwind.css'), glo = mios.filter(g => g.nombre === 'glosario.js');
    const r = await p.evaluate(() => ({ nube: !!document.getElementById('nube-estado'), glo: !!document.getElementById('glo-btn'), regla: getComputedStyle(document.getElementById('nube-estado')).borderRadius }));
    ok(`${f} · carga tailwind.css${SIN_GLO.includes(f) ? '' : ' y glosario.js'} sin recursos locales faltantes y sin errores de página`, css.length === 1 && malos.length === 0 && !errs.length && (SIN_GLO.includes(f) ? glo.length === 0 : glo.length === 1), { css: css.length, glo: glo.length, malos, errs });
    ok(`${f} · el indicador de estado existe y recibe el estilo compartido (esquinas rectas); el «?» ${SIN_GLO.includes(f) ? 'no existe (no carga el glosario)' : 'existe'}`, r.nube && r.regla === '0px' && r.glo === !SIN_GLO.includes(f), r);
    await ctx.close();
  }

  // 2. invalidación de caché en Comercial (CSS + módulo de lógica + pantalla del Centro)
  const html = fs.readFileSync(HERR + '/Comercial.html', 'utf8'), vers = n => { const m = html.match(new RegExp('(?:src|href)="' + n.replace('.', '\\.') + '\\?v=([0-9A-Za-z]+)"')); return m ? m[1] : null; };
  const v0 = ['tailwind.css', 'conciliacion-sku.js', 'conciliacion-sku-ui.js'].map(vers);
  ok('Comercial.html · tailwind.css, conciliacion-sku.js y conciliacion-sku-ui.js llevan ?v= y es el mismo', v0.every(Boolean) && new Set(v0).size === 1, v0);
  const ctx = await nuevo(), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const cargar = async () => { await p.goto('about:blank'); const ini = golpes.length; await p.goto(base + 'Comercial.html?conciliacion=1'); await p.waitForTimeout(900); return golpes.slice(ini); };
  const sonda = () => p.evaluate(() => ({ css: getComputedStyle(document.documentElement).getPropertyValue('--prueba-cache').trim(), ui: window.__uiPrueba || '' }));
  let g = await cargar(), s = await sonda();
  ok('publicación 1 · primera carga: se piden los tres recursos acoplados con la misma versión', ['tailwind.css', 'conciliacion-sku.js', 'conciliacion-sku-ui.js'].every(n => g.filter(x => x.nombre === n && x.v === v0[0]).length === 1) && s.css === '' && s.ui === '', { g: g.filter(x => /tailwind|conciliacion/.test(x.nombre)), s });
  est.cssExtra = '\nhtml{--prueba-cache:nuevo}'; est.uiExtra = '\nwindow.__uiPrueba="nuevo";';   // el servidor ya publica un CSS y un JS nuevos, pero el HTML sigue con la referencia anterior
  g = await cargar(); s = await sonda();
  ok('control · sin cambiar el ?v= el navegador conserva el CSS y el JS viejos (no vuelve a pedirlos): así se vería sin versionar', !g.some(x => /tailwind|conciliacion/.test(x.nombre)) && s.css === '' && s.ui === '', { g: g.map(x => x.nombre + '?v=' + x.v), s });
  est.token = '999912312359';   // lo que hace «bash herramientas/version.sh»: una versión nueva en los tres a la vez
  g = await cargar(); s = await sonda();
  ok('publicación 2 · con la versión nueva se vuelven a pedir los tres recursos, todos con la misma versión', ['tailwind.css', 'conciliacion-sku.js', 'conciliacion-sku-ui.js'].every(n => g.filter(x => x.nombre === n && x.v === est.token).length === 1), g.filter(x => /tailwind|conciliacion/.test(x.nombre)));
  ok('publicación 2 · el CSS nuevo y el JS nuevo llegan juntos (no se mezclan versiones)', s.css === 'nuevo' && s.ui === 'nuevo', s);
  const ver = await p.evaluate(() => ({ css: [...document.styleSheets].map(h => h.href).filter(Boolean).find(h => /tailwind/.test(h)), ui: [...document.scripts].map(x => x.src).find(h => /conciliacion-sku-ui/.test(h)), lg: [...document.scripts].map(x => x.src).find(h => /conciliacion-sku\.js/.test(h)) }));
  ok('publicación 2 · en la página cargada los tres recursos apuntan a la misma versión', [ver.css, ver.ui, ver.lg].every(h => h && h.endsWith('?v=' + est.token)), ver);
  ok('sin errores de página ni escrituras locales', !errs.length && !escrituras.length, { errs, escrituras }); await ctx.close();

  // 3. las otras seis páginas: la hoja de estilo compartida también se invalida al cambiar su ?v= (y sin cambiarlo se conserva la vieja)
  est.token = null; est.cssExtra = '\nhtml{--prueba-cache:nuevo}'; est.uiExtra = '';
  for (const f of PAGS.filter(x => x !== 'Comercial')) {
    const c2 = await nuevo(), p2 = await c2.newPage(), er2 = []; p2.on('pageerror', e => er2.push(e.message)); const leer = () => p2.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--prueba-cache').trim());
    const carga = async () => { await p2.goto('about:blank'); const ini = golpes.length; await p2.goto(base + f + '.html'); await p2.waitForTimeout(700); return golpes.slice(ini).filter(x => x.nombre === 'tailwind.css'); };
    est.cssExtra = ''; est.tokenCss = null; let g2 = await carga(), s0 = await leer(); const vIni = (fs.readFileSync(HERR + '/' + f + '.html', 'utf8').match(/tailwind\.css\?v=([0-9A-Za-z]+)/) || [])[1];
    est.cssExtra = '\nhtml{--prueba-cache:nuevo}'; const g3 = await carga(), s1 = await leer();
    est.tokenCss = '999912312359'; const g4 = await carga(), s2 = await leer();
    ok(`${f} · tailwind.css lleva ?v= en la página; sin cambiarlo se conserva el CSS viejo; al cambiarlo llega el nuevo (una sola petición con la versión nueva)`, !!vIni && g2.length === 1 && g2[0].v === vIni && s0 === '' && g3.length === 0 && s1 === '' && g4.length === 1 && g4[0].v === est.tokenCss && s2 === 'nuevo' && !er2.length, { vIni, g2, g3, g4, s0, s1, s2, er2 });
    await c2.close();
  }
  est.tokenCss = null;
  await b.close(); srv.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
