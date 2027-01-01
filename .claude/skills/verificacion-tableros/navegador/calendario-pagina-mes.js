// Calendario · página del mes (pestaña «Lista de trabajo del mes»): encabezado con estado, índice fijo, secciones plegables, navegación entre meses y enlace directo. Modo ejemplo, reloj fijo.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let fallas = 0; const ok = (n, c, x) => { console.log((c ? 'OK  ' : 'FALLA ') + n + (c ? '' : ' ' + JSON.stringify(x ?? ''))); if (!c) fallas++; };
  for (const [nombre, vp] of [['desk', { width: 1280, height: 900 }], ['movil', { width: 390, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: nombre === 'movil', isMobile: nombre === 'movil' }), p = await ctx.newPage(), errs = [], writes = [], pre = nombre;
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
    p.on('request', r => { if (/workers\.dev|supabase\.co/.test(r.url()) && r.method() !== 'GET') writes.push(r.method() + ' ' + r.url()); });
    await p.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    await p.clock.setFixedTime(new Date('2027-01-05T12:00:00')); await p.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await p.waitForTimeout(500);
    await p.click('#btn-demo'); await p.waitForTimeout(300); await p.click('#tab-mes'); await p.waitForTimeout(300);
    const val = () => p.inputValue('#sel-mes'), estado = () => p.locator('main h2').first().locator('xpath=following-sibling::span[1]').innerText();
    ok(pre + ' abre en febrero 2027 (mes siguiente)', (await val()) === '2027-02', await val());
    ok(pre + ' título del mes y estado «Falta plan» (febrero no tiene plan en el ejemplo)', (await p.locator('main h2').first().innerText()) === 'Febrero 2027' && (await estado()) === 'Falta plan', await estado());
    const cab = await p.locator('main').first().innerText();
    ok(pre + ' muestra «preparar desde» con 3 semanas antes y la fecha clave del mes', /hacia el 11\/01\/27/.test(cab) && /Fecha clave:/.test(cab) && /14 de febrero/.test(cab), cab.slice(0, 500));
    ok(pre + ' índice con las 7 secciones', (await p.locator('nav[aria-label^="Secciones de"] a').allInnerTexts()).join('|') === 'Categorías|Ventas|Temas y productos|Plan|Año pasado|Home|Productos por temporada');
    const abiertas = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('section>details[data-sec]')].map(d => [d.dataset.sec, d.open])));
    ok(pre + ' por defecto abiertas las 4 de trabajo; «Año pasado», «Home» y «Productos por temporada» plegadas', abiertas.cats && abiertas.vender && abiertas.copiar && abiertas.plan && !abiertas.antes && !abiertas.home && !abiertas.prods, abiertas);
    ok(pre + ' los bloques de antes siguen: #sel-mes, #copiar-caja y «Agregar acción para Febrero»', (await p.locator('#copiar-caja').count()) === 1 && /Agregar acción para Febrero/.test(await p.locator('main').innerText()));
    ok(pre + ' plan vacío explica por qué «Falta plan»', /Nada planeado todavía para Febrero/.test(await p.locator('#ms-plan').innerText()));
    ok(pre + ' sin NaN, undefined ni Infinity', !/NaN|undefined|Infinity/.test(await p.locator('main').textContent()));
    // plegar a mano se recuerda al cambiar de mes y volver
    await p.click('#ms-cats summary'); ok(pre + ' plegar a mano cierra la sección', !(await p.evaluate(() => document.querySelector('#ms-cats details').open)));
    await p.click('[data-a=mes-ir][data-ym="2027-03"]'); await p.waitForTimeout(200);
    ok(pre + ' siguiente mes (marzo) con plan en el ejemplo', (await val()) === '2027-03' && (await estado()) !== 'Falta plan', await estado());
    ok(pre + ' marzo muestra sus acciones del plan con botón Editar', (await p.locator('#ms-plan [data-a=editar]').count()) >= 1);
    ok(pre + ' lo plegado a mano se recuerda en el otro mes', !(await p.evaluate(() => document.querySelector('#ms-cats details').open)));
    await p.click('[data-a=mes-abrir]'); ok(pre + ' «Abrir todo» abre las 7', (await p.locator('section>details[data-sec][open]').count()) === 7);
    await p.click('[data-a=mes-plegar]'); ok(pre + ' «Plegar todo» cierra las 7', (await p.locator('section>details[data-sec][open]').count()) === 0);
    // el índice abre una sección plegada y no cambia la dirección
    const hash0 = await p.evaluate(() => location.hash); await p.click('nav a[data-sec=copiar]'); await p.waitForTimeout(500);
    ok(pre + ' el índice abre la sección plegada', await p.evaluate(() => document.querySelector('#ms-copiar details').open));
    ok(pre + ' el índice no rompe la dirección de la página', (await p.evaluate(() => location.hash)) === hash0, await p.evaluate(() => location.hash));
    // el resto sigue funcionando con la sección abierta: quitar una fila de «para copiar» no cambia de mes
    const chk = p.locator('#copiar-caja input[data-copiar]').first(); if (await chk.count()) { await chk.uncheck(); await p.waitForTimeout(150); ok(pre + ' quitar una fila no cambia de mes ni recarga', (await val()) === '2027-03'); }
    // enlace a la parrilla del Home con el mismo mes
    // la parrilla del Home ya no es otra pestaña: vive en la sección «Home del mes» y sigue el mes elegido arriba
    await p.click('[data-a=mes-abrir]'); await p.waitForTimeout(400);
    ok(pre + ' «Home del mes» trae la parrilla del mes elegido dentro de la página', (await p.locator('#ms-home .pg').count()) === 1 && (await p.locator('#tab-parrilla').count()) === 0 && (await p.inputValue('#sel-mes')) === '2027-03');
    ok(pre + ' «Productos por temporada» abre con su lista y sus filtros', (await p.locator('#ms-prods #sel-cat').count()) === 1 && (await p.locator('#ms-prods #chk-temp').count()) === 1);
    await p.click('#tab-meses'); await p.click('[data-mes-card="2027-06"] [data-a=irmes]'); await p.waitForTimeout(300); ok(pre + ' «Home del mes» cambia con el mes: desde la tarjeta de junio la parrilla es la de junio', (await p.inputValue('#sel-mes')) === '2027-06' && (await p.locator('#ms-home .pg').count()) === 1);
    // enlace directo: una carga nueva con #vista=mes&mes=2027-05 deja la pestaña y el mes elegidos (el modo ejemplo empieza en limpio, así que se lee el estado antes de abrirlo)
    await p.goto('about:blank'); await p.goto('file://' + RAIZ + '/herramientas/Calendario.html#vista=mes&mes=2027-05'); await p.waitForTimeout(500);
    ok(pre + ' enlace directo #vista=mes&mes=2027-05: abre la pestaña Mes y recuerda mayo', await p.evaluate(() => S.vista === 'mes' && S.mes === '2027-05'), await p.evaluate(() => [S.vista, S.mes]));
    for (const [viejo, vista, sel] of [['parrilla', 'mes', '#ms-home'], ['productos', 'mes', '#ms-prods'], ['exclusivas', 'plan', '#exc-det']]) {
      await p.goto('about:blank'); await p.goto('file://' + RAIZ + '/herramientas/Calendario.html#vista=' + viejo); await p.waitForTimeout(500);
      ok(pre + ' el enlace viejo #vista=' + viejo + ' abre ' + vista + ' con su sección lista para abrirse', await p.evaluate(([v, k]) => S.vista === v && (k === 'exc' ? S.excAbierta === true : S.mesSec[k] === true), [vista, viejo === 'exclusivas' ? 'exc' : viejo === 'parrilla' ? 'home' : 'prods']), await p.evaluate(() => [S.vista, S.mesSec, S.excAbierta]));
    }
    await p.goto('about:blank'); await p.goto('file://' + RAIZ + '/herramientas/Calendario.html#vista=mes&mes=basura'); await p.waitForTimeout(400);
    ok(pre + ' un mes mal escrito en el enlace no rompe nada', await p.evaluate(() => S.vista === 'mes'), errs);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(pre + ' sin scroll horizontal de página', sw <= 0, sw);
    if (nombre === 'movil') { const peq = await p.evaluate(() => [...document.querySelectorAll('main nav a, main summary, main button[data-a^="mes-"]')].filter(e => e.getBoundingClientRect().height < 32).length); ok(pre + ' controles tocables (≥32 px)', peq === 0, peq); await p.screenshot({ path: require('os').tmpdir() + '/cal_mes_movil.png', fullPage: true }); }
    else await p.screenshot({ path: require('os').tmpdir() + '/cal_mes_desk.png', fullPage: true });
    ok(pre + ' ninguna escritura a la nube', writes.length === 0, writes);
    ok(pre + ' sin errores de consola', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); console.log(fallas ? fallas + ' FALLAS' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})();
