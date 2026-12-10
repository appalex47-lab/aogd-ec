const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  const store = new Map(), log = [], cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
  const mk = i => ({ id: 'p' + i, nombre: 'Banner ' + i, tipo: 'Banner principal', espacio: 'Home', canal: 'Web', desde: '2026-11-01', hasta: '2026-11-10', objetivo: 'Venta', oferta: '', alcance: '', ga4Nombre: '', responsable: 'Ana', lectura: '', act: 't' }); for (let i = 1; i <= 4; i++) store.set('p' + i, mk(i));
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()), m = r.request().method(); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors }); const body = r.request().postData() ? JSON.parse(r.request().postData()) : {}; log.push(m + ' ' + u.pathname + (body.ids ? ' ids=' + body.ids.length : '')); const j = (o, st = 200) => r.fulfill({ status: st, headers: cors, body: JSON.stringify(o) });
    if (u.pathname === '/promociones' && m === 'GET') return j({ promos: [...store.values()] }); if (u.pathname === '/promociones/borrar') { body.ids.forEach(id => store.delete(id)); return j({ ok: true }); }
    if (u.pathname === '/promociones' + '/p1/imagen') return j({ img: '' }); if (u.pathname === '/ofertas') return j({ ofertas: [] }); return j({ error: 'x' }, 404); });
  await ctx.addInitScript(() => { const q = { select: () => q, order: () => q, range: () => q, gte: () => q, lte: () => q, in: () => q, limit: () => q, then: r => r({ data: [], error: null }) }; window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => ({ data: n === 'tablero_es_dispositivo_autorizado' ? true : { dias: [] }, error: null }), from: () => q }) }; });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/herramientas/Promociones.html#vista=registro'); await pg.waitForTimeout(1500);
  ok('registro con 4 promociones', await pg.evaluate(() => S.promos.length) === 4);
  ok('botón Quitar todas (4)', await pg.locator('button:has-text("Quitar todas (4)")').count() === 1);
  log.length = 0; await pg.click('button:has-text("Quitar todas (4)")'); await pg.click('[role=alertdialog] button:has-text("Quitar")'); await pg.waitForTimeout(2000);
  ok('un POST en bloque con 4 ids y la nube queda vacía', log.includes('POST /promociones/borrar ids=4') && store.size === 0 && await pg.evaluate(() => S.promos.length) === 0, [log, store.size]);
  console.log('errores', errs); console.log(T.every(Boolean) && !errs.length ? 'TODO OK' : 'HAY FALLAS'); await b.close(); })();
