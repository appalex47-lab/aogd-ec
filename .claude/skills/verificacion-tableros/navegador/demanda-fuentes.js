// Demanda · qué fuente explica cada alerta de Web o App. Las partes suman 100 % de los cambios en esa dirección; solo Web y App; sin fuentes no hay bloque.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const o = {}; entrarDemo(); S.fuentes = [['google / organic', 'Web', 42000, 40500], ['google / cpc', 'Web', 21000, 26500], ['(direct) / (none)', 'Web', 18500, 18200], ['email / crm', 'Web', 6200, 7100], ['app / push', 'App', 5200, 3900]].map(([fuente, canal, act, prev]) => ({ fuente, canal, act, prev }));
    const c = repartoFuentes('Web', 'caida');
    o.top = c.top.fuente === 'google / cpc' && Math.round(c.top.parte) === 86;
    o.suma = Math.abs(c.filas.filter(f => f.parte !== null).reduce((t, f) => t + f.parte, 0) - 100) < 1e-9;
    o.compensa = c.filas.filter(f => f.parte === null).map(f => f.fuente).sort().join('|') === '(direct) / (none)|google / organic';
    const a = repartoFuentes('App', 'alza'); o.alza = a.top.fuente === 'app / push' && Math.round(a.top.parte) === 100;
    o.sinDireccion = repartoFuentes('App', 'caida') === null; o.otroCanal = repartoFuentes('WhatsApp', 'caida') === null && repartoFuentes('Llamadas', 'alza') === null;
    S.fuentes = null; o.sinFuentes = repartoFuentes('Web', 'caida') === null && bloqueFuentes({ canal: 'Web', dir: 'caida' }).html === '';
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v));
  // render real en la demo
  await p.evaluate(() => { entrarDemo(); S.fuentes = [['google / organic', 'Web', 42000, 40500], ['google / cpc', 'Web', 21000, 26500], ['(direct) / (none)', 'Web', 18500, 18200], ['email / crm', 'Web', 6200, 7100], ['app / push', 'App', 5200, 3900]].map(([fuente, canal, act, prev]) => ({ fuente, canal, act, prev })); cambiarVista('alertas'); renderTodo(); });   // las alertas completas (con su bloque de fuentes) viven en «Alertas tempranas»
  await p.waitForTimeout(300);
  const d = await p.evaluate(() => ({ n: document.querySelectorAll('#panel-alertas [data-fuentes="1"]').length, t: (document.querySelector('#panel-alertas [data-fuentes="1"]') || {}).textContent || '', href: (document.querySelector('#panel-alertas [data-fuentes="1"] a') || { getAttribute: () => '' }).getAttribute('href'), res: document.querySelector('#panel-alertas').textContent }));
  ok('bloque en alerta', d.n >= 1 && /google \/ cpc/.test(d.t) && /86 %/.test(d.t), d.t.slice(0, 200));
  ok('enlace a Tráfico', /Trafico_y_Conversion\.html#vista=fuentes&canal=(Web|App)/.test(d.href), d.href);
  ok('aviso de resumen', /sobre todo google \/ cpc/.test(d.res));
  await p.evaluate(() => { cambiarVista('canales'); renderTodo(); }); await p.waitForTimeout(200);
  const t = await p.evaluate(() => document.querySelector('#panel-canales').textContent);
  ok('columna parte', /86 % de las bajas/.test(t) && /Ver fuentes de Web en Tráfico y Conversión/.test(t));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
