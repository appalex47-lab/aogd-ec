const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  const store = new Map(), log = [], cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
  const hoy = new Date(); const iso = d => d.toISOString().slice(0, 10), suma = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const ultima = suma(iso(hoy), -1), desde = suma(ultima, -9);   // oferta de 10 días que termina en la última fecha con datos
  // Ventas de comercial_registros: SKU A 2 u/día a $100 (Web) y 1 u/día a $100 (App) hasta 2 años atrás; durante la oferta 6 u/día a $70 (Web)
  const rows = []; for (let f = suma(ultima, -540); f <= ultima; f = suma(f, 1)) { const en = f >= desde; rows.push({ fecha: f, canal: 'Web', sku: 'A', producto: 'Vitamina C', categoria: 'Vitaminas', unidades: en ? 6 : 2, venta: en ? 420 : 200 }, { fecha: f, canal: 'App', sku: 'A', producto: 'Vitamina C', categoria: 'Vitaminas', unidades: 1, venta: 100 }); }
  const reg = { vistas: 0, falla: false, viejo: false };
  const ctxBase = async (ctx) => {
    await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()), m = r.request().method(); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const body = r.request().postData() ? JSON.parse(r.request().postData()) : {}; log.push(m + ' ' + u.pathname + (body.ofertas ? ' n=' + body.ofertas.length : '') + (body.ids ? ' ids=' + body.ids.length : '')); const j = (o, st = 200) => r.fulfill({ status: st, headers: cors, body: JSON.stringify(o) });
      if (u.pathname === '/ofertas/borrar' && m === 'POST') { if (reg.viejo) return j({ error: 'No encontrado' }, 404); body.ids.forEach(id => store.delete(id)); return j({ ok: true, borradas: body.ids.length }); }
      if (u.pathname === '/promociones') return j({ promos: [] });
      if (u.pathname === '/ofertas' && m === 'GET') return j({ ofertas: [...store.values()] });
      if (u.pathname === '/ofertas' && m === 'PUT') { body.ofertas.forEach(o => store.set(o.id, { ...o, act: 't' })); return j({ ok: true, guardadas: body.ofertas.length }); }
      if (u.pathname.startsWith('/ofertas/') && m === 'DELETE') { store.delete(u.pathname.split('/')[2]); return j({ ok: true }); } return j({ error: 'x' }, 404); });
    await ctx.exposeFunction('__rows', async (tabla, f) => { if (tabla === 'comercial_registros') { reg.vistas++; if (reg.falla) throw new Error('caída simulada'); let r = rows.filter(x => f.skus.includes(x.sku) && x.fecha >= f.gte && x.fecha <= f.lte); if (f.limit1) r = [rows[0]]; return r.slice(f.from, f.to + 1).map(x => ({ ...x })); } if (tabla === 'comercial_dia') return f.from === 0 ? [{ fecha: ultima, canal: 'Web', pedidos: 10, venta: 1000 }, { fecha: ultima, canal: 'App', pedidos: 5, venta: 500 }] : []; return []; });
    await ctx.addInitScript(() => { const mk = tabla => { const f = { skus: [], gte: '0000', lte: '9999', from: 0, to: 999, limit1: false }; const q = { select: () => q, in: (c, v) => (f.skus = v, q), gte: (c, v) => (f.gte = v, q), lte: (c, v) => (f.lte = v, q), order: () => q, limit: () => (f.limit1 = true, q), range: (a, z) => (f.from = a, f.to = z, q), then: res => window.__rows(tabla, f).then(d => res({ data: d, error: null }), e => res({ data: null, error: { message: 'caída' } })) }; return q; };
      window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => ({ data: n === 'tablero_es_dispositivo_autorizado' ? true : { dias: [] }, error: null }), from: t => mk(t) }) }; });
  };

  const ctx1 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctxBase(ctx1); const pg = await ctx1.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + RAIZ + '/herramientas/Promociones.html'); await pg.waitForTimeout(1200); await pg.evaluate(() => irVista('ofertas')); await pg.waitForTimeout(300);
  const fd = d => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
  const ymMas = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
  const dMesPasado = ymMas(desde.slice(0, 7), -1) + '-10', dAnio = ymMas(desde.slice(0, 7), -12) + '-10';
  // A: oferta actual 30 %; mes pasado 20 %; año pasado 10 %. B: sin ventas en el periodo. C: sin nada cargado antes
  await pg.fill('textarea', `Producto\tSKU\tCategoría\t% descuento\tFecha de oferta\nVitamina C\tA\tVitaminas\t30%\t${fd(desde)}\nVitamina C\tA\tVitaminas\t20%\t${fd(dMesPasado)}\nVitamina C\tA\tVitaminas\t10%\t${fd(dAnio)}\nFantasma\tZ9\tOtra\t20\t${fd(desde)}`);
  await pg.click('button:has-text("Revisar")'); await pg.click('button:has-text("Guardar 4"):visible'); await pg.waitForTimeout(1500);
  ok('guardó 4', store.size === 4, store.size);
  let t = await pg.locator('main').innerText();
  ok('muestra descuento del mes pasado y del año pasado con puntos porcentuales', /Mes pasado: 20 % \(\+10 pp\)/.test(t) && /Año pasado: 10 % \(\+20 pp\)/.test(t), t.match(/Mes pasado[^\n]*/g));
  ok('SKU sin ofertas previas: "sin oferta"', /Mes pasado: sin oferta/.test(t));
  await pg.click('button:has-text("Ver por qué")'); await pg.waitForTimeout(200); t = await pg.locator('main').innerText();
  ok('diagnóstico explica por qué no todas tienen veredicto', /Por qué no todas tienen veredicto/.test(t) && /no han vendido nada durante la oferta/.test(t) && /menos de 5 unidades/.test(t), t.slice(0, 800));
  // sobrescribir: mismo SKU y misma fecha con otro descuento
  await pg.evaluate(() => { S.cargaOf.abierto = true; render(); }); await pg.fill('textarea', `Producto\tSKU\tCategoría\t% descuento\tFecha de oferta\nVitamina C\tA\tVitaminas\t35%\t${fd(desde)}\nVitamina C\tA\tVitaminas\t5%\t${fd(suma(desde, 3))}`); await pg.click('button:has-text("Revisar")'); await pg.waitForTimeout(200);
  t = await pg.locator('main').innerText();
  ok('revisión: 1 actualiza (30 % → 35 %) y 1 nueva', /1 nuevas, 1 que actualizan/.test(t) && /A: 30 % → 35 %/.test(t), t.match(/ofertas? listas[^\n]*|Cambian[^\n]*/g));
  await pg.click('button:has-text("Guardar 2"):visible'); await pg.waitForTimeout(1500);
  ok('sobrescribió sin duplicar y agregó la de otra fecha (5 ofertas)', store.size === 5 && [...store.values()].filter(o => o.sku === 'A' && o.desde === desde).length === 1 && [...store.values()].find(o => o.sku === 'A' && o.desde === desde).descuento === 35, [store.size]);
  // atajos
  await pg.selectOption('#of-f-ver', 'sinventas'); await pg.waitForTimeout(200);
  ok('atajo «No han vendido nada» deja solo Z9', await pg.evaluate(() => [...document.querySelectorAll('table.tabla-tarjetas tbody tr')].map(r => r.innerText).every(x => x.includes('Z9'))) && await pg.evaluate(() => document.querySelectorAll('table.tabla-tarjetas tbody tr').length) === 1);
  await pg.click('button:has-text("Mejor cambio")'); await pg.waitForTimeout(200);
  ok('atajo «Mejor cambio» filtra a los que subieron', await pg.evaluate(() => S.filtroOf.ver === 'bien' && S.ordOf.k === 'dPrevio' && S.ordOf.d === -1));
  await pg.click('button:has-text("Todas")'); await pg.waitForTimeout(200);
  ok('«Ordenar por» incluye unidades extra y cambio de descuento', await pg.evaluate(() => [...document.querySelectorAll('#ordof-sel option')].some(o => /Unidades extra por día/.test(o.textContent)) && [...document.querySelectorAll('#ordof-sel option')].some(o => /descuento vs\. mes pasado/.test(o.textContent))));
  // incluir poca venta en totales
  await pg.evaluate(() => ofertasIncPoca(true)); await pg.waitForTimeout(200); ok('opción de sumar las de poca venta no rompe', await pg.evaluate(() => document.body.innerText.includes('Por categoría')));
  // borrar las mostradas (filtrado) y luego todas, con diálogo
  await pg.fill('#of-f-texto', 'Z9'); await pg.waitForTimeout(200);
  log.length = 0; await pg.click('button:has-text("Borrar las 1 mostradas")'); await pg.click('[role=alertdialog] button:has-text("Borrar")'); await pg.waitForTimeout(1800);
  ok('borrar las mostradas: usa un solo POST en bloque con 1 id y la nube queda con 4', log.filter(l => l.startsWith('POST /ofertas/borrar')).length === 1 && log.includes('POST /ofertas/borrar ids=1') && store.size === 4, [log, store.size]);
  await pg.fill('#of-f-texto', ''); await pg.waitForTimeout(200);
  await pg.click('button:has-text("Borrar todas")'); await pg.click('[role=alertdialog] button:has-text("Cancelar")'); await pg.waitForTimeout(300); ok('cancelar el diálogo no borra nada', store.size === 4 && await pg.evaluate(() => S.ofertas.length) === 4);
  log.length = 0; await pg.click('button:has-text("Borrar todas")'); await pg.click('[role=alertdialog] button:has-text("Borrar")'); await pg.waitForTimeout(1800);
  ok('borrar todas: un POST en bloque con 4 ids, nube vacía y lista vacía', log.includes('POST /ofertas/borrar ids=4') && !log.some(l => l.startsWith('DELETE')) && store.size === 0 && await pg.evaluate(() => S.ofertas.length) === 0, [log, store.size]);
  ok('muestra el estado vacío', (await pg.locator('main').innerText()).includes('Aún no hay ofertas de producto'));
  // Worker anterior (sin /borrar): respaldo una por una
  reg.viejo = true; await pg.evaluate(() => { S.cargaOf.abierto = true; render(); }); await pg.fill('textarea', `Producto\tSKU\tCategoría\t% descuento\tFecha de oferta\nP1\tA\tV\t10\t${fd(desde)}\nP2\tB\tV\t10\t${fd(desde)}\nP3\tC\tV\t10\t${fd(desde)}`); await pg.click('button:has-text("Revisar")'); await pg.click('button:has-text("Guardar 3"):visible'); await pg.waitForTimeout(1500);
  log.length = 0; await pg.click('button:has-text("Borrar todas")'); await pg.click('[role=alertdialog] button:has-text("Borrar")'); await pg.waitForTimeout(2500);
  ok('con Worker sin /borrar cae a DELETE por id y vacía la nube', log.filter(l => l.startsWith('DELETE /ofertas/')).length === 3 && store.size === 0, [log, store.size]);
  // demo: borrar todas no toca la nube
  store.set('keep', { id: 'keep', sku: 'K', producto: 'K', categoria: 'K', descuento: 10, desde, hasta: '' }); log.length = 0;
  await pg.click('#btn-demo'); await pg.waitForTimeout(500); await pg.evaluate(() => irVista('ofertas')); await pg.waitForTimeout(500); await pg.click('button:has-text("Borrar todas")'); await pg.click('[role=alertdialog] button:has-text("Borrar")'); await pg.waitForTimeout(1500);
  ok('demo: borrar todas no escribe en la nube', !log.some(l => /^(POST|DELETE|PUT)/.test(l)) && store.has('keep'), log);
  console.log('errores', errs); console.log(T.every(Boolean) && !errs.length ? 'TODO OK' : 'HAY FALLAS'); await b.close();
})();
