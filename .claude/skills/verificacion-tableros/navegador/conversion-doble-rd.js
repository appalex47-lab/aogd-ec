// Revisión Diaria: junto a «Conv. real» del canal aparece «Conv. GA4» con las mismas sesiones y fechas, y la alerta si GA4 pasa de la tolerancia.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Tablero_de_Control_-_Revision_Diaria.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const corte = estadoApp.fechaCorte, ini = corte.slice(0, 8) + '01', ses = {}, ped = {}; let sg = 0, pg = 0;
    for (const k of ['ecommerce', 'app']) { const c = k === 'app' ? 'App' : 'Web'; for (const x of (estadoApp.datos[k] || [])) if (x.fecha >= ini && x.fecha <= corte && x.sesionesReal) { ses[`${c}|${x.fecha}`] = x.sesionesReal; ped[`${c}|${x.fecha}`] = Math.round((x.pedidosReal || 0) * (c === 'App' ? 1.4 : 1)); } }
    Object.assign(FUENTE, { ses, ped }); estadoApp.vistaActiva = estadoApp.vistaActiva;
    const html = document.documentElement.innerHTML; let cuerpo = '';
    try { renderizarTodo(); } catch (e) { cuerpo = 'ERR ' + e.message; }
    const t = document.body.textContent;
    return { cuerpo, tieneReal: /Conv\. real/.test(t), tieneGA: /Conv\. GA4/.test(t), alerta: /revisar medición en Tráfico/.test(t), nFilasGA: (t.match(/Conv\. GA4/g) || []).length, nses: Object.keys(ses).length };
  });
  ok('hay datos para probar', r.nses > 0, r);
  ok('aparece «Conv. real» con nombre fijo', r.tieneReal, r);
  ok('aparece «Conv. GA4» junto a la real', r.tieneGA, r);
  ok('App con GA4 +40 % se marca para revisar en Tráfico', r.alerta, r);
  ok('sin errores de página', errs.length === 0 && !r.cuerpo, errs.join('|') + r.cuerpo);
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
