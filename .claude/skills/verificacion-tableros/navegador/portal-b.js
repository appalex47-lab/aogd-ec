// Portal B en el navegador: se abre de forma independiente, carga solo sus propios archivos del Calendario, usa almacenamiento propio, no escribe en la nube y Portal A sigue igual. Datos sintéticos.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  const hoy = new Date(), fin = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 0)), ultima = fin.toISOString().slice(0, 10);
  const meses = []; for (let k = 23; k >= 0; k--) meses.push(new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - k, 1)).toISOString().slice(0, 7));
  const categorias = [], skus = [];
  meses.forEach(ym => { const ene = ym.endsWith('-01'), feb = ym.endsWith('-02');
    categorias.push({ categoria: 'Vitaminas , Minerales', mes: ym, venta: ene ? 20000 : 5000, unidades: 10, dias: 28 }, { categoria: 'Respiratorios', mes: ym, venta: feb ? 9000 : 1000, unidades: 10, dias: 28 }, { categoria: 'Dermocosméticos', mes: ym, venta: 2000, unidades: 10, dias: 28 });
    skus.push({ sku: '7501052716022', producto: 'SUPPORTAN CAPUCHINO BOT 200 ML', categoria: 'Vitaminas , Minerales', mes: ym, unidades: ene ? 1805 : 1000, venta: ene ? 113370 : 60000 },
              { sku: '7501109930555', producto: 'ERLEADA 60 mg TAB CAJ C/120', categoria: 'Cuidado Personal', mes: ym, unidades: 1, venta: 200000 },
              { sku: 'R1', producto: 'JARABE RESPIRA BOT', categoria: 'Respiratorios', mes: ym, unidades: feb ? 30 : 3, venta: feb ? 6000 : 400 },
              { sku: 'D1', producto: 'CREMA PIEL SECA', categoria: 'Dermocosméticos', mes: ym, unidades: 5, venta: 900 }); });
  const eneros = meses.filter(m => m.endsWith('-01')), febs = meses.filter(m => m.endsWith('-02'));
  [[eneros, 'REPUNTE ENERO', 'Vitaminas , Minerales', '7509800000001'], [febs, 'REPUNTE FEBRERO', 'Respiratorios', '7509800000002']].forEach(([l, nom, cat, sku]) => { skus.push({ sku, producto: nom + ' SUSPENSION', categoria: cat, mes: l[l.length - 2], unidades: 5, venta: 6000 }, { sku, producto: nom + ' SUSPENSION', categoria: cat, mes: l[l.length - 1], unidades: 300, venta: 600000 }); });
  const temp = { primera: meses[0] + '-01', ultima, categorias, canales: [], skus };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
  await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); return r.fulfill({ status: 200, headers: h, body: JSON.stringify(u.pathname === '/ofertas' ? { ofertas: [] } : u.pathname === '/promociones' ? { promos: [] } : u.pathname === '/plan' ? { plan: [] } : { filas: [] }) }); });
  await ctx.addInitScript(t => { window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => n === 'calendario_temporada' ? { data: t, error: null } : n === 'calendario_ideas_sku' ? { data: { skus: [] }, error: null } : { data: true } }) }; }, temp);
  await ctx.addInitScript(() => { window.tailwind = {}; });
  const PEDIDOS = [], ARCHIVOS = []; ctx.on('request', r => { const u = r.url(); if (u.startsWith('file://')) ARCHIVOS.push(decodeURIComponent(u.replace('file://', '').split('?')[0])); else PEDIDOS.push([r.method(), u]); });
  const sitio = RAIZ, B = sitio + '/portal-b/';
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  // ---- Calendario de B, abierto directamente
  await pg.goto('file://' + B + 'herramientas/Calendario.html'); await pg.waitForTimeout(1500);
  ok('Calendario B: título e insignia de versión visibles', /^Portal B/.test(await pg.title()) && /Portal B · v\d+\.\d+\.\d+ · código [0-9a-f]{7} · compilado \d{4}-\d\d-\d\d/.test(await pg.locator('#portal-version').innerText()), await pg.title());
  ok('Calendario B: la página declara portal, versión y commit de origen', await pg.evaluate(() => { const d = document.body.dataset; return d.portal === 'B' && !!d.portalVersion && /^[0-9a-f]{7}$/.test(d.portalCodigo); }));
  const t0 = await pg.locator('main').innerText().catch(() => ''); ok('Calendario B: carga y muestra el Calendario sin errores', (await pg.locator('#tab-parrilla').count()) === 1 && !errs.length, errs);
  await pg.click('#tab-parrilla'); await pg.waitForTimeout(400);
  const opts = await pg.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value)), febrero = opts.find(v => v.endsWith('-02'));
  await pg.selectOption('#sel-mes', febrero); await pg.waitForTimeout(500); await pg.click('[data-a="pg-vista"][data-v="oper"]'); await pg.waitForTimeout(300);
  const oper = await pg.locator('main').innerText();
  ok('Calendario B: trae las funciones del PR #294 (prioridad del bloque y prioridad de cada producto)', /Prioridad del bloque P[123]/.test(oper) && /Prioridad de cada producto \(como en la lista\)/.test(oper), oper.slice(0, 200));
  await pg.click('#tab-mes'); await pg.waitForTimeout(300); await pg.selectOption('#sel-mes', opts.find(v => v.endsWith('-01'))); await pg.waitForTimeout(600);
  const lista = await pg.locator('main').innerText();
  ok('Calendario B: la lista trae la etiqueta «Baja confianza» y la prioridad del producto', /Baja confianza/.test(lista) && /Prioridad del producto P[123]/.test(lista));
  const claves = await pg.evaluate(() => { const r = []; for (let i = 0; i < localStorage.length; i++) r.push(Storage.prototype.key.call(localStorage, i)); return r; });
  ok('Calendario B: todas las claves de almacenamiento son de B (portal_b:) o de la sesión compartida (sb-)', claves.length > 0 && claves.every(k => /^(portal_b:|sb-)/.test(k)), claves);
  await pg.evaluate(() => { localStorage.setItem('plan_comercial_pendiente', '1'); }); const crudas = await pg.evaluate(() => { const r = []; for (let i = 0; i < localStorage.length; i++) r.push(Storage.prototype.key.call(localStorage, i)); return r; });
  ok('Calendario B: escribir una clave de la aplicación crea «portal_b:…» y NO la clave sin prefijo que usa Portal A', crudas.includes('portal_b:plan_comercial_pendiente') && !crudas.includes('plan_comercial_pendiente'), crudas);
  await pg.evaluate(async () => { S.plan.push({ ...FORM0(), id: 'tb1', nivel: 'Categoría', categoria: 'Nutrición', accion: 'Prueba de Portal B' }); persistirPlan(); NUBE.planOk = true; persistirPlan(); }); await pg.waitForTimeout(2500);
  const textoEstado = await pg.locator('#nube-estado').innerText().catch(() => '');
  ok('Calendario B: editar el plan lo guarda solo en este equipo (aviso visible) y no intenta sincronizarlo', /solo en este equipo/.test(textoEstado) || !/Guardando|No se pudo guardar/.test(textoEstado), textoEstado);
  ok('Calendario B: no escribió nada en la nube (ni PUT, DELETE o POST al plan, ni escrituras a Supabase)', !PEDIDOS.some(([m, u]) => (m !== 'GET' && m !== 'OPTIONS' && /workers\.dev\/(plan|ofertas|promociones)/.test(u)) || /\/rest\/v1\/(?!rpc)/.test(u)), PEDIDOS.filter(([m]) => m !== 'GET' && m !== 'OPTIONS'));
  ok('Calendario B: solo cargó archivos propios (portal-b/) o compartidos; ningún calendario-*.js ni Calendario.html del Portal A', !ARCHIVOS.some(f => /\/herramientas\/(Calendario\.html|calendario-[a-z-]+\.js)$/.test(f) && !f.startsWith(B)), ARCHIVOS.filter(f => /calendario/i.test(f)));
  ok('Calendario B: ningún archivo local faltó (sin 404 de recursos)', !(await pg.evaluate(() => performance.getEntriesByType('resource').filter(e => e.responseStatus >= 400).length)));
  // ---- Responsividad a 390 px
  await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(300);
  ok('Calendario B: a 390 px no hay desplazamiento horizontal de la página', await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await pg.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
  await pg.setViewportSize({ width: 1280, height: 1000 });
  ok('Calendario B: sin errores de página', !errs.length, errs);
  // ---- Índice de B: carga, versión y su iframe de Calendario
  const pi = await ctx.newPage(), erri = []; pi.on('pageerror', e => erri.push(e.message)); ARCHIVOS.length = 0;
  await pi.goto('file://' + B + 'index.html'); await pi.waitForTimeout(1500);
  ok('Índice B: título y versión visibles, y declara ser el Portal B', /^Portal B/.test(await pi.title()) && /Portal B · v/.test(await pi.locator('#portal-version').innerText()) && (await pi.evaluate(() => document.body.dataset.portal)) === 'B');
  await pi.evaluate(() => { setHerramienta('calendario'); }); await pi.waitForTimeout(1500);
  const marco = pi.frames().find(f => /Calendario\.html/.test(f.url()));
  ok('Índice B: el Calendario se carga desde portal-b/herramientas (no desde Portal A)', !!marco && marco.url().includes('/portal-b/herramientas/Calendario.html'), pi.frames().map(f => f.url()));
  ok('Índice B: el Calendario del marco es el de B (declara portal B) y su insignia queda oculta: solo se ve la del índice', !!marco && (await marco.evaluate(() => document.body.dataset.portal)) === 'B' && !(await marco.locator('#portal-version').isVisible()) && await pi.locator('#portal-version').isVisible());
  await pi.evaluate(() => { setHerramienta('comercial'); }); await pi.waitForTimeout(1200);
  const mc = pi.frames().find(f => /Comercial\.html/.test(f.url()));
  ok('Índice B: las demás herramientas se comparten desde ../herramientas', !!mc && mc.url().includes('/herramientas/Comercial.html') && !mc.url().includes('/portal-b/'), pi.frames().map(f => f.url()));
  const clavesI = await pi.evaluate(() => { const r = []; for (let i = 0; i < localStorage.length; i++) r.push(Storage.prototype.key.call(localStorage, i)); return r; });
  ok('Índice B: sus claves de almacenamiento son de B o de la sesión compartida', clavesI.every(k => /^(portal_b:|sb-)/.test(k)), clavesI);
  ok('Índice B: sin errores de página', !erri.length, erri);
  // ---- Correcciones de revisión visual: 390, 768 y 1280 px
  for (const w of [390, 768, 1280]) {
    const pc = await ctx.newPage(), ec = []; pc.on('pageerror', e => ec.push(e.message)); await pc.setViewportSize({ width: w, height: 900 }); await pc.goto('file://' + B + 'herramientas/Calendario.html'); await pc.waitForTimeout(1200);
    const ins = await pc.locator('#portal-version').count(), insVisibles = await pc.locator('#portal-version:visible').count();
    ok(`${w} px · una sola insignia de versión, dentro del flujo (no flota) y fuera de los controles`, ins === 1 && insVisibles === 1 && await pc.evaluate(() => { const e = document.getElementById('portal-version'); return getComputedStyle(e).position === 'static'; }));
    ok(`${w} px · aviso de solo lectura visible, también en móvil`, await pc.locator('#aviso-solo-lectura').isVisible() && /solo en este equipo/.test(await pc.locator('#aviso-solo-lectura').innerText()));
    await pc.click('#tab-parrilla'); await pc.waitForTimeout(400); await pc.selectOption('#sel-mes', (await pc.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value))).find(v => v.endsWith('-02'))); await pc.waitForTimeout(400);
    const sol = await pc.evaluate(() => { const r = e => e.getBoundingClientRect(), cta = document.querySelector('.pg-slide.on .pg-cta'), dots = [...document.querySelectorAll('.pg-dot')], ctl = document.querySelector('.pg-ctl'); const choca = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom); return { cta: !!cta, dots: dots.length, tapa: cta ? dots.some(d => choca(r(d), r(cta))) || choca(r(ctl), r(cta)) : null, areaDots: dots.map(d => [Math.round(r(d).width), Math.round(r(d).height)]), fl: [...document.querySelectorAll('.pg-fl')].map(d => [Math.round(r(d).width), Math.round(r(d).height)]) }; });
    ok(`${w} px · parrilla: los controles del carrusel no se superponen al botón «Ver productos» y tienen al menos 24×24 px`, sol.cta && sol.dots === 3 && sol.tapa === false && sol.areaDots.every(([x, y]) => x >= 24 && y >= 24) && sol.fl.every(([x, y]) => x >= 24 && y >= 24), sol);
    await pc.click('#tab-mes'); await pc.waitForTimeout(300); await pc.selectOption('#sel-mes', (await pc.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value))).find(v => v.endsWith('-01'))); await pc.waitForTimeout(500);
    const chk = await pc.evaluate(() => [...document.querySelectorAll('main input[type=checkbox]')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    ok(`${w} px · casillas de la lista del mes de al menos 24×24 px`, chk.length > 0 && chk.every(([x, y]) => x >= 24 && y >= 24), chk.slice(0, 3));
    ok(`${w} px · sin desplazamiento horizontal ni errores`, await pc.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1) && !ec.length, ec);
    if (w === 1280) {
      await pc.screenshot({ path: (process.env.CAPTURAS || '/tmp') + '/portal-b-lista_1280.png' });
    } await pc.close(); }
  // ---- Mensajes cuando falla la lectura del histórico (RPC caída) y ausencia de escrituras
  { const c2 = await b.newContext({ viewport: { width: 390, height: 900 } }), red2 = []; await c2.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()); red2.push(r.request().method() + ' ' + u.pathname); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '{"plan":[],"ofertas":[],"promos":[]}' }); });
    await c2.addInitScript(() => { window.tailwind = {}; window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => /^calendario_/.test(n) ? { data: null, error: { message: 'rpc caído' } } : { data: true, error: null } }) }; });
    const pe = await c2.newPage(); await pe.goto('file://' + B + 'herramientas/Calendario.html'); await pe.waitForTimeout(1800); const t = await pe.locator('main').innerText();
    ok('lectura fallida: el mensaje explica la causa y qué hacer (sin «Portal B no escribe en la nube»)', /función de lectura de Supabase no respondió/.test(t) && /Reintentar/.test(t) && !/no escribe en la nube\./.test(t), t.slice(0, 300));
    ok('lectura fallida: no se intentó ningún POST, PUT ni DELETE (apiW sigue bloqueando todo lo que no es GET)', !red2.some(x => /^(POST|PUT|DELETE|PATCH)/.test(x)), red2);
    ok('lectura fallida: siguen disponibles «Reintentar» y «Ver con datos de ejemplo»', (await pe.locator('main button:has-text("Reintentar")').count()) > 0 && (await pe.locator('#btn-demo').isVisible())); await c2.close(); }
  // ---- Portal A: sigue igual
  const pa = await ctx.newPage(); await pa.goto('file://' + sitio + '/index.html'); await pa.waitForTimeout(1200); await pa.evaluate(() => { setHerramienta('calendario'); }); await pa.waitForTimeout(1500);
  const fa = pa.frames().find(f => /Calendario\.html/.test(f.url()));
  ok('Portal A: no muestra ninguna marca de Portal B y su Calendario sigue siendo el de herramientas/', !/Portal B/.test(await pa.title()) && (await pa.locator('#portal-version').count()) === 0 && !!fa && !fa.url().includes('/portal-b/') && (await fa.locator('#portal-version').count()) === 0, pa.frames().map(f => f.url()));
  await pa.evaluate(() => localStorage.setItem('prueba_a', '1'));
  ok('Portal A: su almacenamiento no usa el prefijo de B y B no lo ve', await pa.evaluate(() => Storage.prototype.getItem.call(localStorage, 'prueba_a')) === '1' && (await pi.evaluate(() => localStorage.getItem('prueba_a'))) === null);
  if (process.env.CAPTURAS) { await pi.screenshot({ path: process.env.CAPTURAS + '/portal-b-indice.png' }); }
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
