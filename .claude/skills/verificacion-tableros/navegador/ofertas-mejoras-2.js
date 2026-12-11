const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  const store = new Map(), log = [], cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
  const hoy = new Date(); const iso = d => d.toISOString().slice(0, 10), suma = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const ultima = suma(iso(hoy), -1), desde = suma(ultima, -9);   // oferta de 10 días que termina en la última fecha con datos
  // Ventas de comercial_registros: SKU A 2 u/día a $100 (Web) y 1 u/día a $100 (App) hasta 2 años atrás; durante la oferta 6 u/día a $70 (Web)
  const des8 = suma(ultima, -7), rows = []; for (let f = suma(ultima, -540); f <= ultima; f = suma(f, 1)) { const n = Math.round((new Date(f) - new Date(suma(ultima, -540))) / 864e5), en = f >= des8, add = (sku, u, v) => rows.push({ fecha: f, canal: 'Web', sku, producto: 'Prod ' + sku, categoria: 'Cat ' + sku[0], unidades: u, venta: v });
    add('LENTO', en ? 3 : (n % 4 === 0 ? 1 : 0), en ? 180 : (n % 4 === 0 ? 100 : 0)); add('DEJO', en ? 0 : 1, en ? 0 : 100); add('MUERTO', 0, 0); add('NOSUBE', 5, en ? 300 : 500); add('SUBE', en ? 10 : 2, en ? 500 : 200); }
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
  const fd = d => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`, ymMas = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
  const lineas = [['Prod LENTO', 'LENTO', 'Cat L', 20], ['Prod DEJO', 'DEJO', 'Cat D', 20], ['Prod MUERTO', 'MUERTO', 'Cat M', 20], ['Prod NOSUBE', 'NOSUBE', 'Cat N', 30], ['Prod SUBE', 'SUBE', 'Cat S', 15]].map(l => `${l[0]}\t${l[1]}\t${l[2]}\t${l[3]}%\t${fd(des8)}`);
  const mesPrev = ymMas(des8.slice(0, 7), -1) + '-10';
  await pg.fill('textarea', 'Producto\tSKU\tCategoría\t% descuento\tFecha de oferta\n' + lineas.join('\n') + `\nProd SUBE\tSUBE\tCat S\t10%\t${fd(mesPrev)}`); await pg.click('button:has-text("Revisar")'); await pg.click('button:has-text("Guardar 6"):visible'); await pg.waitForTimeout(2500);
  const est = await pg.evaluate(() => Object.fromEntries(ofertasMedidas().filter(x => x.of.desde === x.of.desde).map(x => [x.of.sku + (x.of.desde.endsWith('-10') ? '*' : ''), [x.m.estado, x.m.veredicto, !!x.m.baseAmpliada]])));
  console.log(JSON.stringify(est));
  ok('LENTO: base ampliada, subió', est.LENTO[0] === 'ok' && est.LENTO[2] === true && /Subió/.test(est.LENTO[1]) && /base 28 d/.test(est.LENTO[1]), est.LENTO);
  ok('SUBE: base normal, subió', est.SUBE[0] === 'ok' && !est.SUBE[2]);
  ok('DEJO: bajó con alerta, MUERTO sin base', est.DEJO[1].startsWith('Bajó') && est.MUERTO[0] === 'sinbase', [est.DEJO, est.MUERTO]);
  let t = await pg.locator('main').innerText();
  ok('aviso rojo «vendían antes y dejaron de vender» (1)', /1 oferta\(s\) vendían antes y llevan 7 días/.test(t), t.slice(0, 600));
  ok('aviso descuento alto sin efecto (NOSUBE 30 %; DEJO 20 % bajó) con estimación', /2 oferta\(s\) con 20 % o más de descuento no subieron/.test(t) && /se estima en \$/.test(t), t.match(/oferta\(s\) con 20[^\n]*/));
  ok('con 5 ofertas no hay aviso de fecha común (mínimo 10)', !/empiezan el mismo día/.test(t));
  await pg.evaluate((d) => { for (let i = 0; i < 12; i++) S.ofertas.push({ id: 'masiva' + i, sku: 'M' + i, producto: 'M' + i, categoria: 'Cat M', descuento: 10, desde: d, hasta: '' }); render(); }, des8); await pg.waitForTimeout(300);
  t = await pg.locator('main').innerText(); ok('aviso de ofertas masivas el mismo día (17 de 18)', /17 de 18 ofertas empiezan el mismo día/.test(t), t.match(/[^\n]*mismo día[^\n]*/));
  await pg.evaluate(() => { S.ofertas = S.ofertas.filter(o => !o.id.startsWith('masiva')); render(); }); await pg.waitForTimeout(300);
  ok('filtro «Dejaron de vender» deja 1 fila (DEJO)', await (async () => { await pg.selectOption('#of-f-ver', 'dejaron'); await pg.waitForTimeout(200); return await pg.evaluate(() => [...document.querySelectorAll('table.tabla-tarjetas tbody tr')].map(r => r.innerText).filter(x => x.includes('DEJO')).length === 1 && document.querySelectorAll('table.tabla-tarjetas tbody tr').length === 1); })());
  ok('filtro «Descuento alto sin efecto» deja NOSUBE y DEJO', await (async () => { await pg.selectOption('#of-f-ver', 'sinefecto'); await pg.waitForTimeout(200); return await pg.evaluate(() => document.querySelectorAll('table.tabla-tarjetas tbody tr').length === 2); })());
  await pg.click('button:has-text("Todas")'); await pg.waitForTimeout(200);
  t = await pg.locator('main').innerText();
  await pg.evaluate(() => { document.getElementById('of-diag').open = true; }); t = await pg.locator('main').innerText();
  ok('tabla «Por mes de oferta» con descuento medio y comparación contra el mes anterior', /Por mes de oferta/.test(t) && /vs\. mes anterior/.test(t), t.slice(0, 200));
  const mesTxt = await pg.evaluate(() => [...document.querySelectorAll('h2')].find(h => h.textContent === 'Por mes de oferta').closest('div.rounded-lg').innerText.replace(/\s+/g, ' '));
  console.log(mesTxt.slice(0, 600));
  ok('mes actual: 5 ofertas, descuento medio 21 % y +11 pp vs mes anterior (10 %)', /diciembre 2026 5 21 % \+11 pp/.test(mesTxt), mesTxt);
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('button:has-text("Descargar CSV")')]); const csv = require('fs').readFileSync(await dl.path(), 'utf8');
  ok('CSV con encabezado, 6 filas y base de 28 días para LENTO', csv.split('\r\n').length === 7 && /Base de comparación/.test(csv) && /28 días previos/.test(csv) && /Dif\. vs mes pasado/.test(csv), csv.slice(0, 400));
  ok('CSV: descuento mes pasado y diferencia de SUBE', /SUBE,Prod SUBE,Cat S,15,[^,]*,,10,5,/.test(csv.replace(/\r/g, '')) || /10,5,/.test(csv), csv.split('\r\n').find(l => l.startsWith('SUBE') && !l.includes('-10,')) );
  // interruptor de base: apagar => LENTO vuelve a sin base
  await pg.click('text=Usar 28 días previos'); await pg.waitForTimeout(300);
  ok('apagar la base de 28 días devuelve LENTO a «Sin base suficiente»', await pg.evaluate(() => ofertasMedidas().find(x => x.of.sku === 'LENTO').m.estado) === 'sinbase');
  console.log('errores', errs); console.log(T.every(Boolean) && !errs.length ? 'TODO OK' : 'HAY FALLAS'); await b.close();
})();
