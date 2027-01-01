// Calendario · pestaña «Tendencia reciente» y etiqueta «Va arriba / Va abajo» en Mes. Modo ejemplo, reloj fijo en cuatro fechas (una en día 1), escritorio y 390 px.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let fallas = 0; const ok = (n, c, x) => { console.log((c ? 'OK  ' : 'FALLA ') + n + (c ? '' : ' ' + JSON.stringify(x ?? ''))); if (!c) fallas++; };
  for (const [fecha, nombre, vp] of [['2026-12-15', 'desk', { width: 1280, height: 900 }], ['2027-01-01', 'desk', { width: 1280, height: 900 }], ['2027-06-30', 'desk', { width: 1280, height: 900 }], ['2027-03-10', 'movil', { width: 390, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: nombre === 'movil', isMobile: nombre === 'movil' }), p = await ctx.newPage(), errs = [], writes = [], pre = `${fecha} ${nombre}`;
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
    p.on('request', r => { if (/workers\.dev|supabase\.co/.test(r.url()) && r.method() !== 'GET') writes.push(r.method() + ' ' + r.url()); });
    await p.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    await p.clock.setFixedTime(new Date(fecha + 'T12:00:00')); await p.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await p.waitForTimeout(500);
    await p.click('#btn-demo'); await p.waitForTimeout(300);
    const tabs = await p.locator('[role=tab]').allInnerTexts(); ok(pre + ' pestaña Tendencia reciente existe y va justo después de Plan de 12 meses', tabs[0] === 'Calendario anual' && tabs[1] === 'Plan de 12 meses' && tabs[2] === 'Tendencia reciente', tabs);
    await p.click('#tab-tendencia'); await p.waitForTimeout(200);
    const txt = await p.locator('main').innerText();
    ok(pre + ' título y ventana', /se mueven en los últimos 3 meses/.test(txt) && /Ventana:/.test(txt) && /Último mes completo:/.test(txt), txt.slice(0, 300));
    ok(pre + ' sin NaN, undefined ni Infinity', !/NaN|undefined|Infinity/.test(txt), txt.match(/.{20}(NaN|undefined|Infinity).{20}/)?.[0]);
    const filas = await p.locator('main table tbody tr').count(), cont = await p.locator('[aria-label="Resumen por estado"] .text-xl').allInnerTexts();
    ok(pre + ' los 4 contadores suman las categorías de la tabla', filas >= 6 && cont.map(Number).reduce((a, c) => a + c, 0) === filas, { filas, cont });
    ok(pre + ' cada fila con estado y diferencia en pesos', (await p.locator('main table tbody tr').first().innerText()).match(/Sube|Baja|Sin cambio claro|Sin base suficiente/) && /\$/.test(await p.locator('main table tbody tr').first().innerText()));
    ok(pre + ' nota del umbral visible', /12 % o más/.test(txt) && /venta por día/.test(txt));
    // abrir una categoría
    const primera = p.locator('main table tbody tr button[data-a=tend-cat]').first(), nom = await primera.innerText(); await primera.click(); await p.waitForTimeout(200);
    ok(pre + ' abre el detalle de ' + nom, (await p.locator('#tend-detalle').count()) === 1 && /Productos detrás de/.test(await p.locator('#tend-detalle').innerText()));
    ok(pre + ' botón con aria-expanded', (await primera.getAttribute('aria-expanded')) === 'true');
    const det = await p.locator('#tend-detalle').innerText(); ok(pre + ' detalle con ganaron/perdieron y nota de baja confianza', /Ganaron más/.test(det) && /Perdieron más/.test(det) && /Baja confianza/.test(det), det.slice(0, 200));
    await p.click('#tend-detalle [data-a=tend-cat]'); ok(pre + ' cierra el detalle', (await p.locator('#tend-detalle').count()) === 0);
    // chip en Mes
    await p.click('#tab-mes'); await p.waitForTimeout(200);
    const mesTxt = await p.locator('main').innerText(); ok(pre + ' Mes: hay etiqueta Va arriba o Va abajo', /Va arriba|Va abajo/.test(mesTxt), mesTxt.slice(0, 200));
    const fantasma = await p.evaluate(() => [...document.querySelectorAll('#main *')].filter(e => e.children.length === 0 && /Va arriba|Va abajo/.test(e.textContent)).length); ok(pre + ' Mes: etiqueta en celdas de categoría', fantasma >= 1, fantasma);
    // vuelve sin estado viejo y no guarda nada
    await p.click('#tab-tendencia'); ok(pre + ' vuelve a Tendencia sin detalle abierto', (await p.locator('#tend-detalle').count()) === 0);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(pre + ' sin scroll horizontal de página', sw <= 0, sw);
    if (nombre === 'movil') { const peq = await p.evaluate(() => [...document.querySelectorAll('main button[data-a=tend-cat]')].filter(e => e.getBoundingClientRect().height < 24).length); ok(pre + ' botones de categoría tocables', peq === 0, peq); await p.screenshot({ path: require('os').tmpdir() + '/cal_tend_movil.png', fullPage: true }); }
    else await p.screenshot({ path: require('os').tmpdir() + `/cal_tend_${fecha}.png`, fullPage: true });
    ok(pre + ' ninguna escritura a la nube', writes.length === 0, writes);
    ok(pre + ' sin errores de consola', errs.length === 0, errs);
    await ctx.close();
  }
  // Sin datos: no debe romper
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
  await p.clock.setFixedTime(new Date('2027-01-15T12:00:00')); await p.goto('file://' + RAIZ + '/herramientas/Calendario.html#vista=tendencia'); await p.waitForTimeout(900);
  const t0 = await p.locator('main').innerText(); ok('sin conexión ni datos: mensaje claro, sin tabla', /histórico|No se pudo leer|Leyendo|Sin conexión/.test(t0) && (await p.locator('main table').count()) === 0, t0.slice(0, 200));
  ok('sin conexión: sin errores de página', errs.length === 0, errs); await ctx.close();
  await b.close(); console.log(fallas ? fallas + ' FALLAS' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})();
