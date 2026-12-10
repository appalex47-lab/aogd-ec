const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  const store = new Map(), log = [], cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
  const hoy = new Date(); const iso = d => d.toISOString().slice(0, 10), suma = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const ultima = suma(iso(hoy), -1), desde = suma(ultima, -9);   // oferta de 10 días que termina en la última fecha con datos
  // Ventas de comercial_registros: SKU A 2 u/día a $100 (Web) y 1 u/día a $100 (App) hasta 2 años atrás; durante la oferta 6 u/día a $70 (Web)
  const rows = []; for (let f = suma(ultima, -540); f <= ultima; f = suma(f, 1)) { const en = f >= desde; rows.push({ fecha: f, canal: 'Web', sku: 'A', producto: 'Vitamina C', categoria: 'Vitaminas', unidades: en ? 6 : 2, venta: en ? 420 : 200 }, { fecha: f, canal: 'App', sku: 'A', producto: 'Vitamina C', categoria: 'Vitaminas', unidades: 1, venta: 100 }); }
  const reg = { vistas: 0, falla: false };
  const ctxBase = async (ctx) => {
    await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()), m = r.request().method(); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const body = r.request().postData() ? JSON.parse(r.request().postData()) : {}; log.push(m + ' ' + u.pathname + (body.ofertas ? ' n=' + body.ofertas.length : '')); const j = (o, st = 200) => r.fulfill({ status: st, headers: cors, body: JSON.stringify(o) });
      if (u.pathname === '/promociones') return j({ promos: [] });
      if (u.pathname === '/ofertas' && m === 'GET') return j({ ofertas: [...store.values()] });
      if (u.pathname === '/ofertas' && m === 'PUT') { body.ofertas.forEach(o => store.set(o.id, { ...o, act: 't' })); return j({ ok: true, guardadas: body.ofertas.length }); }
      if (u.pathname.startsWith('/ofertas/') && m === 'DELETE') { store.delete(u.pathname.split('/')[2]); return j({ ok: true }); } return j({ error: 'x' }, 404); });
    await ctx.exposeFunction('__rows', async (tabla, f) => { if (tabla === 'comercial_registros') { reg.vistas++; if (reg.falla) throw new Error('caída simulada'); let r = rows.filter(x => f.skus.includes(x.sku) && x.fecha >= f.gte && x.fecha <= f.lte); if (f.limit1) r = [rows[0]]; return r.slice(f.from, f.to + 1).map(x => ({ ...x })); } if (tabla === 'comercial_dia') return f.from === 0 ? [{ fecha: ultima, canal: 'Web', pedidos: 10, venta: 1000 }, { fecha: ultima, canal: 'App', pedidos: 5, venta: 500 }] : []; return []; });
    await ctx.addInitScript(() => { const mk = tabla => { const f = { skus: [], gte: '0000', lte: '9999', from: 0, to: 999, limit1: false }; const q = { select: () => q, in: (c, v) => (f.skus = v, q), gte: (c, v) => (f.gte = v, q), lte: (c, v) => (f.lte = v, q), order: () => q, limit: () => (f.limit1 = true, q), range: (a, z) => (f.from = a, f.to = z, q), then: res => window.__rows(tabla, f).then(d => res({ data: d, error: null }), e => res({ data: null, error: { message: 'caída' } })) }; return q; };
      window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => ({ data: n === 'tablero_es_dispositivo_autorizado' ? true : { dias: [] }, error: null }), from: t => mk(t) }) }; });
  };
  const ctx1 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctxBase(ctx1); const pg = await ctx1.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.goto('file://' + RAIZ + '/herramientas/Promociones.html'); await pg.waitForTimeout(1200); await pg.evaluate(() => irVista('ofertas')); await pg.waitForTimeout(300);
  ok('sin ofertas: estado vacío y panel de carga abierto', await pg.evaluate(() => document.body.innerText.includes('Aún no hay ofertas de producto') && !!document.querySelector('details[open] textarea')));
  const fd = d => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
  await pg.fill('textarea', `Producto\tSKU\tCategoría\t% descuento\tFecha de oferta\nVitamina C\tA\tVitaminas\t30%\t${fd(desde)}\nFantasma\tZ9\tOtra\t20\t${fd(desde)}`); await pg.click('button:has-text("Revisar")'); await pg.click('button:has-text("Guardar 2 oferta")'); await pg.waitForTimeout(1800);
  ok('se guardó en el Worker en un solo lote', log.filter(l => l.startsWith('PUT /ofertas')).length === 1 && log.some(l => l === 'PUT /ofertas n=2'), log);
  ok('la nube tiene las 2', store.size === 2);
  ok('se leyeron las ventas de Comercial', reg.vistas > 0 && await pg.evaluate(() => S.ventas.estado) === 'ok', await pg.evaluate(() => S.ventas.estado));
  const m = await pg.evaluate(() => { return [...document.querySelectorAll('table.tabla-tarjetas tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')); });
  console.log(m.join('\n'));
  // Verificación numérica: oferta 10 días: Web 6 + App 1 = 7 u/día -> 70 u; previo: 3 u/día -> 30 u; +133.3%
  const A = m.find(r => r.includes('Vitamina C')) || '';
  ok('Vitamina C: cambio +133.3% contra días previos', A.includes('+133.3%'), A);
  ok('Vitamina C: contra año pasado +133.3% y "Subió"', A.includes('Subió') && (A.match(/\+133\.3%/g) || []).length >= 2, A);
  ok('SKU sin ventas en Comercial = "Sin base suficiente"', (m.find(r => r.includes('Z9')) || '').includes('Sin base suficiente'));
  // Otro equipo: recargar sin caché local
  const ctx2 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctxBase(ctx2); const p2 = await ctx2.newPage(); await p2.goto('file://' + RAIZ + '/herramientas/Promociones.html'); await p2.waitForTimeout(1200);
  ok('otro equipo ve las mismas 2 ofertas', await p2.evaluate(() => S.ofertas.length) === 2);
  // Borrar en el equipo 1
  log.length = 0; await pg.evaluate(() => { const o = S.ofertas.find(x => x.sku === 'Z9'); ofertasBorrar(o.id); }); await pg.waitForTimeout(1800);
  ok('borrar llama DELETE y la nube queda con 1', log.some(l => l.startsWith('DELETE /ofertas/')) && store.size === 1, log);
  // Si la lectura falla: un solo intento, mensaje con Reintentar y sin bucle
  reg.falla = true; await pg.evaluate(() => ofertasReintentar()); await pg.waitForTimeout(1200); const n1 = reg.vistas; await pg.waitForTimeout(1500);
  ok('lectura fallida: muestra Reintentar', await pg.evaluate(() => document.body.innerText.includes('No se pudieron leer las ventas') && document.body.innerText.includes('Reintentar')));
  ok('lectura fallida: no entra en bucle', reg.vistas === n1 && n1 <= 6, [reg.vistas, n1]);
  reg.falla = false; await pg.click('button:has-text("Reintentar")'); await pg.waitForTimeout(1000); ok('Reintentar vuelve a leer y mide', await pg.evaluate(() => S.ventas.estado) === 'ok');
  await pg.screenshot({ path: require('path').join(require('os').tmpdir(), 'of_real.png') });
  console.log('errores', errs); console.log(T.every(Boolean) ? 'TODO OK' : 'HAY FALLAS'); await b.close();
})();
