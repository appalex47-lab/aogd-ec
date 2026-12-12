// Acciones.html: el formulario «Nueva acción» se prellena desde el enlace de Promociones (título, detalle, impacto, métrica y referencia).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + RAIZ + '/herramientas/Acciones.html'); await pg.waitForTimeout(800);
  const v = await pg.evaluate(() => { abrirNueva({ titulo: 'Revisar 3 ofertas', detalle: 'Dejaron de vender', impacto: '1234.6', metrica: 'Ofertas con venta', ref: 'Promociones · Resumen', o: 'co' }); const g = id => document.getElementById(id).value; return { t: g('nu-titulo'), d: g('nu-detalle'), i: g('nu-impacto'), m: g('nu-metrica'), o: g('nu-origen'), r: document.getElementById('nu-ref').textContent }; });
  ok('prellena título, detalle, métrica y origen Comercial', v.t === 'Revisar 3 ofertas' && v.d === 'Dejaron de vender' && v.m === 'Ofertas con venta' && v.o === 'co', v);
  ok('impacto redondeado a pesos enteros y referencia visible', v.i === '1235' && /Promociones · Resumen/.test(v.r), v);
  const v2 = await pg.evaluate(() => { abrirNueva({ titulo: 'x', impacto: '-5', metrica: 'm'.repeat(300) }); return { i: document.getElementById('nu-impacto').value, m: document.getElementById('nu-metrica').value.length }; });
  ok('impacto negativo se ignora y la métrica se recorta a 120', v2.i === '' && v2.m === 120, v2);
  ok('sin errores', errs.length === 0, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
