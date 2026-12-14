// Conversión en dos versiones: real (pedidos de Comercial ÷ sesiones) y GA4 (compras de GA4 ÷ sesiones), sobre las mismas sesiones.
// Tráfico la muestra en «Valor del tráfico». Se fuerza que Comercial traiga 40 % menos pedidos que GA4 (caso App) y luego igual (caso Web).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1500); await p.evaluate(() => entrarDemo()); await p.waitForTimeout(800);
  const corre = factor => p.evaluate(f => {
    VALOR.k = null; const A = analisis(), V = A.V; pintarValor(A);   // carga el cruce de demostración
    const dias = VALOR.datos.dias.map(x => ({ ...x, pedidos: Math.round(x.pedidos * f), venta: Math.round(x.venta * f) }));
    VALOR.datos = { ...VALOR.datos, dias };
    pintarValor(A);
    const el = document.getElementById('conv-doble'); if (!el) return null;
    const num = s => parseFloat(el.querySelector(`[data-conv="${s}"]`).textContent.replace('%', ''));
    const ses = V.rows.reduce((t, r) => t + r.ses, 0), ga = V.rows.reduce((t, r) => t + r.ped, 0), cs = canalesComercial();
    const real = dias.filter(x => cs.includes(x.canal) && x.fecha >= V.ini && x.fecha <= V.fin).reduce((t, x) => t + x.pedidos, 0);
    return { real: num('real'), ga4: num('ga4'), esperReal: real / ses * 100, esperGA: ga / ses * 100, texto: el.textContent };
  }, factor);
  const a = await corre(1 / 1.4);
  ok('el bloque de conversión doble aparece', !!a);
  if (a) {
    ok('Conv. real = pedidos de Comercial ÷ sesiones', Math.abs(a.real - a.esperReal) < 0.006, a);
    ok('Conv. GA4 = compras de GA4 ÷ sesiones', Math.abs(a.ga4 - a.esperGA) < 0.006, a);
    ok('con GA4 +40 % pedidos se marca «revisar medición»', /revisar medición/.test(a.texto), a.texto);
    ok('nombres fijos «Conv. real» y «Conv. GA4»', /Conv\. real/.test(a.texto) && /Conv\. GA4/.test(a.texto));
  }
  const c = await corre(1);
  ok('con pedidos iguales queda dentro de la tolerancia', c && /dentro de la tolerancia/.test(c.texto) && Math.abs(c.real - c.ga4) < 0.006, c && c.texto);
  ok('sin NaN ni Infinity', !/NaN|Infinity/.test(await p.evaluate(() => document.getElementById('valor-trafico').textContent)));
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
