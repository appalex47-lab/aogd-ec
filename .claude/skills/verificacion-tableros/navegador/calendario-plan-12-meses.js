// Calendario · Plan de 12 meses (tarjetas por mes): contenido real por tarjeta, filtros, cambio a la página del mes y móvil. Modo ejemplo, reloj fijo.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let fallas = 0; const ok = (n, c, x) => { console.log((c ? 'OK  ' : 'FALLA ') + n + (c ? '' : ' ' + JSON.stringify(x ?? ''))); if (!c) fallas++; };
  const fechas = ['2026-12-15', '2027-01-01', '2027-06-30'];
  for (const [nombre, vp, fecha] of [['desk', { width: 1280, height: 900 }, fechas[0]], ['desk-dia1', { width: 1280, height: 900 }, fechas[1]], ['desk-fin', { width: 1280, height: 900 }, fechas[2]], ['movil', { width: 390, height: 800 }, '2027-03-10']]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: nombre === 'movil', isMobile: nombre === 'movil' }), p = await ctx.newPage(), errs = [], writes = [], pre = nombre;
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
    p.on('request', r => { if (/workers\.dev|supabase\.co/.test(r.url()) && r.method() !== 'GET') writes.push(r.method() + ' ' + r.url()); });
    await p.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    await p.clock.setFixedTime(new Date(fecha + 'T12:00:00')); await p.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await p.waitForTimeout(500);
    await p.click('#btn-demo'); await p.waitForTimeout(300);
    ok(pre + ' es la pantalla de entrada: abre sola, sin tocar la pestaña', (await p.locator('#tab-meses').getAttribute('aria-selected')) === 'true' && (await p.locator('[data-mes-card]').count()) === 12);
    await p.click('#tab-mes'); await p.click('#tab-meses'); await p.waitForTimeout(300);
    const tarjetas = () => p.locator('[data-mes-card]');
    ok(pre + ' «12 meses» es la primera pestaña y está seleccionada', (await p.locator('#tab-meses').getAttribute('aria-selected')) === 'true' && (await p.locator('[role=tab]').allInnerTexts())[0] === '12 meses');
    ok(pre + ' 12 tarjetas, una por mes, empezando en el mes en curso', (await tarjetas().count()) === 12 && (await tarjetas().first().getAttribute('data-mes-card')) === fecha.slice(0, 7), await tarjetas().first().getAttribute('data-mes-card'));
    const ys = await tarjetas().evaluateAll(a => a.map(x => x.dataset.mesCard)); ok(pre + ' meses consecutivos sin repetir ni saltar', ys.length === 12 && new Set(ys).size === 12 && ys.every((y, i) => i === 0 || (+y.slice(0, 4) * 12 + +y.slice(5)) - (+ys[i - 1].slice(0, 4) * 12 + +ys[i - 1].slice(5)) === 1), ys);
    ok(pre + ' marca «Este mes» y «Próximo»', /Este mes/.test(await tarjetas().nth(0).innerText()) && /Próximo/.test(await tarjetas().nth(1).innerText()));
    const txt = await p.locator('main').innerText();
    ok(pre + ' cada tarjeta trae sus 6 datos: temas, categorías, productos, plan, año pasado y estado', (await tarjetas().evaluateAll(a => a.every(c => ['Temas del mes', 'Categorías en pico', 'Productos de temporada', 'En el plan', 'Año pasado', 'Preparar desde'].every(t => c.innerText.includes(t))))));
    ok(pre + ' resumen arriba cuadra con las tarjetas (meses sin plan y picos sin plan)', await p.evaluate(() => { const c = [...document.querySelectorAll('[data-mes-card]')]; const sin = c.filter(x => /Nada planeado/.test(x.innerText)).length, pi = c.reduce((a, x) => a + (+((x.innerText.match(/(\d+) picos? sin plan/) || [])[1] || 0)), 0); const r = document.getElementById('meses-resumen').innerText; return r.includes(sin + ' de 12 meses sin plan') && r.includes(pi + ' pico'); }));
    ok(pre + ' sin NaN, undefined ni Infinity', !/NaN|undefined|Infinity/.test(await p.locator('main').textContent()));
    ok(pre + ' los textos de productos separan OTC y No OTC y suman', await p.evaluate(() => [...document.querySelectorAll('[data-mes-card]')].every(c => { const m = c.innerText.match(/(\d+) con su mejor mes aquí \((\d+) OTC · (\d+) No OTC\)/); return !m || (+m[2] + +m[3] === +m[1]); })));
    // filtros
    const nFalta = +((await p.locator('[data-f=falta]').innerText()).match(/\((\d+)\)/) || [])[1];
    await p.click('[data-f=falta]'); await p.waitForTimeout(150);
    ok(pre + ' filtro «Falta plan» deja solo los meses sin plan y coincide con el contador', (await tarjetas().count()) === nFalta && (await tarjetas().evaluateAll(a => a.every(c => /Falta plan/.test(c.innerText)))) && (await p.locator('[data-f=falta]').getAttribute('aria-pressed')) === 'true', [nFalta, await tarjetas().count()]);
    await p.click('[data-f=con]'); await p.waitForTimeout(150);
    ok(pre + ' filtro «Con plan» deja solo meses con acciones', (await tarjetas().evaluateAll(a => a.every(c => !/Nada planeado/.test(c.innerText)))));
    await p.click('[data-f=todos]'); ok(pre + ' «Todos» vuelve a las 12', (await tarjetas().count()) === 12);
    // abrir el mes desde su tarjeta
    const destino = (await tarjetas().nth(4).getAttribute('data-mes-card')); await tarjetas().nth(4).locator('[data-a=irmes]').click(); await p.waitForTimeout(300);
    ok(pre + ' «Ver {mes}» abre la página de ese mes', (await p.locator('#tab-mes').getAttribute('aria-selected')) === 'true' && (await p.inputValue('#sel-mes')) === destino && /mes=/.test(await p.evaluate(() => location.hash)), [destino, await p.evaluate(() => location.hash)]);
    await p.click('#tab-meses'); await p.waitForTimeout(200); ok(pre + ' al volver a las tarjetas se conserva el filtro elegido («Todos»)', (await tarjetas().count()) === 12);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(pre + ' sin scroll horizontal de página', sw <= 0, sw);
    if (nombre === 'movil') { const peq = await p.evaluate(() => [...document.querySelectorAll('main [data-f], main [data-a=irmes]')].filter(e => e.getBoundingClientRect().height < 32).length); ok(pre + ' controles tocables (≥32 px)', peq === 0, peq); await p.screenshot({ path: require('os').tmpdir() + '/cal_12_movil.png', fullPage: true }); }
    if (nombre === 'desk') await p.screenshot({ path: require('os').tmpdir() + '/cal_12_desk.png', fullPage: true });
    ok(pre + ' ninguna escritura a la nube', writes.length === 0, writes);
    ok(pre + ' sin errores de consola', errs.length === 0, errs);
    await ctx.close();
  }
  // sin datos: mensaje de la vista vacía, no tarjetas en blanco
  const c2 = await b.newContext({ viewport: { width: 1280, height: 900 } }), q = await c2.newPage(); await q.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
  await q.goto('file://' + RAIZ + '/herramientas/Calendario.html#vista=meses'); await q.waitForTimeout(500); await q.click('#tab-meses'); await q.waitForTimeout(200);
  ok('sin datos no hay tarjetas vacías', (await q.locator('[data-mes-card]').count()) === 0 && /Sin conexión|nube|ejemplo/i.test(await q.locator('main').innerText()));
  await b.close(); console.log(fallas ? fallas + ' FALLAS' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})();
