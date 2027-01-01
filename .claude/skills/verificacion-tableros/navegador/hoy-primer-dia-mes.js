// Hoy · el día 1 de cada mes un dato de ayer (del mes anterior) no debe marcarse como «viejo» ni poner el estado en rojo.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  async function leer(fecha, diasAtras) {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    await p.clock.setFixedTime(new Date(fecha + 'T12:00:00')); await p.goto('file://' + RAIZ + '/index.html'); await p.waitForTimeout(600);
    const r = await p.evaluate(n => { const dia = k => hoyISO(new Date(Date.now() - k * 864e5)), iso = k => new Date(Date.now() - k * 864e5).toISOString();
      hoyAcc.estado = 'ok'; hoyAcc.pac = { corte: dia(n) }; hoyAcc.ult = { venta: dia(n), trafico: dia(n), negados: dia(n), busquedas: dia(n) };
      hoyAcc.res = { rd: { actualizado: iso(0), items: [] }, tc: { actualizado: iso(0), items: [] }, co: { actualizado: iso(0), items: [] }, de: { actualizado: iso(0), items: [] } };
      const A = hoyActualizacion(); return { viejos: A.resumenes.filter(z => z.viejo).length, nivel: A.nivel }; }, diasAtras);
    ok(fecha + ' sin errores de página', errs.length === 0, errs.slice(0, 2)); await p.context().close(); return r;
  }
  for (const f of ['2026-12-01', '2027-01-01', '2027-02-01', '2027-03-01', '2027-03-15']) {
    const r = await leer(f, 1); ok(`${f}: datos de ayer → ningún resumen «viejo» y nivel «ok»`, r.viejos === 0 && r.nivel === 'ok', r);
  }
  const v = await leer('2027-03-01', 29); ok('2027-03-01: datos de hace 29 días (enero) siguen marcándose como viejos', v.viejos > 0 && v.nivel === 'rojo', v);
  await b.close(); const n = T.filter(Boolean).length; console.log(`${n} de ${T.length} verificaciones pasaron`); process.exit(n === T.length ? 0 : 1);
})();
