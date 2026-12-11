const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let fallas = 0; const ok = (n, c, x) => { console.log((c ? 'OK  ' : 'FALLA ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) fallas++; };
  for (const [nombre, vp] of [['desk', { width: 1280, height: 900 }], ['movil', { width: 390, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: nombre === 'desk' ? 1 : 1, hasTouch: nombre === 'movil', isMobile: nombre === 'movil' });
    const p = await ctx.newPage(); const errs = []; const writes = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
    p.on('request', r => { if (/workers\.dev/.test(r.url()) && r.method() !== 'GET') writes.push(r.method() + r.url()); });
    await p.route(/fonts\.|jsdelivr/, r => r.abort());
    await p.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await p.waitForTimeout(500);
    await p.click('#btn-demo'); await p.waitForTimeout(300);
    ok(nombre + ' demo anual con filas', (await p.locator('.mapa tbody tr').count()) === 8);
    ok(nombre + ' hay picos marcados', (await p.locator('.mapa button.celda:has-text("▲")').count()) > 3);
    const txt = await p.locator('main').innerText();
    ok(nombre + ' avisos (pico sin plan / plan en mes flojo)', /Pico sin plan/.test(txt) && /Plan en mes flojo/.test(txt), txt.slice(0, 400));
    await p.screenshot({ path: require('path').join(require('os').tmpdir(), `cal_${nombre}_anual.png`), fullPage: true });
    for (const v of ['mes', 'productos', 'exclusivas', 'plan']) {
      await p.click(`#tab-${v}`); await p.waitForTimeout(200);
      const t = await p.locator('main').innerText(); ok(nombre + ' vista ' + v + ' con contenido', t.length > 200, t.slice(0, 200));
      if (v === 'exclusivas') ok(nombre + ' exclusivas medidas', /Subió más que el control/.test(t) && /Sin diferencia clara/.test(t) && /Muy pocos días/.test(t), t.slice(0, 600));
      if (v === 'productos') ok(nombre + ' productos con temporada', (await p.locator('main tbody tr').count()) >= 3);
      await p.screenshot({ path: require('path').join(require('os').tmpdir(), `cal_${nombre}_${v}.png`), fullPage: true });
    }
    // importar ejemplo marketing
    await p.click('main summary:has-text("Importar")'); await p.click('[data-a=ejemplo]'); await p.click('[data-a=revisar]'); await p.waitForTimeout(200);
    const tp = await p.locator('main').innerText(); ok(nombre + ' preview importación 5 filas', /5 acciones listas/.test(tp), tp.slice(0, 300));
    await p.click('[data-a=importar]'); await p.waitForTimeout(200); ok(nombre + ' importó (15 en plan)', /15 acciones en el plan/.test(await p.locator('main').innerText()));
    // nueva acción por formulario
    await p.click('[data-a=nuevo]'); await p.fill('#f-accion', 'Prueba manual'); await p.fill('#f-categoria', 'Neurología'); await p.fill('#f-desde', '2027-02-01'); await p.click('#plan-form button[type=submit]'); await p.waitForTimeout(200);
    ok(nombre + ' acción nueva en plan', /Prueba manual/.test(await p.locator('main').innerText()));
    await p.click('[data-a=nuevo]'); await p.click('#plan-form button[type=submit]'); ok(nombre + ' valida formulario vacío', /Escribe el nombre/.test(await p.locator('#f-error').innerText()));
    // sin scroll horizontal y controles >=44 en móvil
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(nombre + ' sin scroll horizontal de página', sw <= 0, sw);
    if (nombre === 'movil') { for (const v of ['anual', 'mes', 'productos', 'exclusivas', 'plan']) { await p.click('#tab-' + v); const peq = await p.evaluate(() => [...document.querySelectorAll('main button, main select, main input:not([type=checkbox]):not([type=file]), header button, #tabs button')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => (e.id || e.textContent.trim().slice(0, 20)) + ':' + Math.round(e.getBoundingClientRect().height))); ok('movil controles >=44 en ' + v, peq.length === 0, peq.slice(0, 5)); const sw2 = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok('movil sin scroll horiz en ' + v, sw2 <= 0, sw2); } }
    const anid = await p.evaluate(() => document.querySelectorAll('button button, a button, button a').length); ok(nombre + ' sin botones anidados', anid === 0);
    ok(nombre + ' ninguna escritura al Worker en demo', writes.length === 0, writes);
    ok(nombre + ' localStorage sin plan en demo', await p.evaluate(() => !localStorage.getItem('calendario_plan_cache_v1')));
    ok(nombre + ' sin errores de consola', errs.length === 0, errs);
    // salir
    await p.click('#btn-demo'); ok(nombre + ' sale del ejemplo', !/ejemplo/.test(await p.locator('#btn-demo').innerText()) || /Ver con datos/.test(await p.locator('#btn-demo').innerText()));
    await ctx.close();
  }
  await b.close(); console.log(fallas ? fallas + ' FALLAS' : 'TODO OK');
})();
