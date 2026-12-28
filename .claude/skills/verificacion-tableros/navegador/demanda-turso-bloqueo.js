// Cliente de Turso: recuerda el aviso cuando la base bloquea las lecturas por el límite del plan y lo borra con la primera respuesta buena.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext(); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html?backend=turso'); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const o = {}, MSG = 'Turso bloqueó las lecturas de la base: el plan llegó a su límite mensual. Se libera al iniciar el siguiente periodo de facturación o al subir de plan.', resp = (st, d) => async () => new Response(JSON.stringify(d), { status: st });
    TURSO.init(async () => 'jwt'); o.inicial = TURSO.bloqueado() === null;
    window.fetch = resp(503, { error: MSG }); o.devuelveNulo = (await TURSO.leer('seo-anual', {})) === null; o.recuerda = TURSO.bloqueado() === MSG;
    window.fetch = resp(502, { error: 'La base no respondió (500)' }); await TURSO.leer('seo-anual', {}); o.otroErrorNoBorra = TURSO.bloqueado() === MSG;
    window.fetch = resp(200, { filas: [] }); o.leeBien = (await TURSO.leer('seo-anual', {})).filas.length === 0; o.seBorra = TURSO.bloqueado() === null;
    window.fetch = resp(503, { error: 'otro 503' }); await TURSO.leer('seo-anual', {}); o.otro503NoCuenta = TURSO.bloqueado() === null;
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v)); ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
