const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  const store = new Map(), log = [], cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
  const iso = d => d.toISOString().slice(0, 10), suma = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const ultima = suma(iso(new Date()), -1), ym0 = ultima.slice(0, 7);
  const sumaMes = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); }, dias = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  const categorias = [], skus = []; for (let k = 23, ym = sumaMes(ym0, -23); ym <= ym0; k--, ym = sumaMes(ym, 1)) { const m = +ym.slice(5, 7), f = m === 6 ? 1.6 : 1; categorias.push({ categoria: 'Vitaminas', mes: ym, venta: 1000 * f * dias(ym), unidades: 10 * f * dias(ym), dias: dias(ym) }, { categoria: 'Otra', mes: ym, venta: 500 * dias(ym), unidades: 5 * dias(ym), dias: dias(ym) }); skus.push({ sku: 'A', producto: 'Vitamina C', categoria: 'Vitaminas', mes: ym, unidades: 100 * f * dias(ym) / 10, venta: 1000 * f * dias(ym) }); }
  const temp = { primera: sumaMes(ym0, -23) + '-01', ultima, categorias, canales: [], skus };
  const reg = { temp: 0, ventas: 0, fallaTemp: false, fallaPut: false };
  const ctxBase = async ctx => {
    await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()), m = r.request().method(); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const body = r.request().postData() ? JSON.parse(r.request().postData()) : {}; log.push(m + ' ' + u.pathname + (body.plan ? ' n=' + body.plan.length : '')); const j = (o, st = 200) => r.fulfill({ status: st, headers: cors, body: JSON.stringify(o) });
      if (u.pathname === '/calc/temporada') { reg.temp++; return reg.fallaTemp ? j({ error: 'caída simulada' }, 500) : j(temp); }
      if (u.pathname === '/calc/ventas-sku') { reg.ventas++; return j({ filas: [] }); }
      if (u.pathname === '/ofertas' || u.pathname === '/promociones') return j(u.pathname === '/ofertas' ? { ofertas: [] } : { promos: [] });
      if (u.pathname === '/plan' && m === 'GET') return j({ plan: [...store.values()] });
      if (u.pathname === '/plan' && m === 'PUT') { if (reg.fallaPut) return j({ error: 'x' }, 500); body.plan.forEach(o => store.set(o.id, { ...o, act: 't' })); return j({ ok: true, guardadas: body.plan.length }); }
      if (u.pathname.startsWith('/plan/') && m === 'DELETE') { store.delete(u.pathname.split('/')[2]); return j({ ok: true }); } return j({ error: 'x' }, 404); });
    await ctx.addInitScript(() => { window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async () => ({ data: true }) }) }; });
  };
  const url = 'file://' + RAIZ + '/herramientas/Calendario.html';
  const ctx1 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctxBase(ctx1); const pg = await ctx1.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.goto(url); await pg.waitForTimeout(1200);
  ok('lee el histórico una vez', reg.temp === 1, reg.temp);
  await pg.click('#tab-anual'); await pg.waitForTimeout(200); const t = await pg.locator('main').innerText(); ok('mapa con 2 categorías', (await pg.locator('.mapa tbody tr').count()) === 2, t.slice(0, 200));
  ok('Vitaminas: pico en junio marcado (▲) con confianza', await pg.evaluate(() => { const c = S.ind.find(x => x.categoria === 'Vitaminas'); return c.meses[5].tipo === 'pico' && c.meses[5].idx > 1.3 && S.ind.find(x => x.categoria === 'Otra').meses.every(m => m.tipo !== 'pico'); }));
  ok('aviso de pico sin plan en junio', await pg.evaluate(() => S.alertas.some(a => a.tipo === 'pico-sin-plan' && a.categoria === 'Vitaminas' && a.ym.endsWith('-06'))));
  // Importar plan de marketing -> un lote
  await pg.click('#tab-plan'); await pg.click('main summary:has-text("Importar")'); await pg.fill('#imp-txt', 'Mes\tCategoría\tCampaña\t% Dcto\tCanal\njunio\tVitaminas\tTemporada de vitaminas\t15%\tExclusivo e-commerce\nmarzo\tOtra\tCampaña otra\t\tTodos');
  await pg.click('[data-a=revisar]'); await pg.click('[data-a=importar]'); await pg.waitForTimeout(1500);
  ok('se guardó en el Worker en un solo lote de 2', log.filter(l => l.startsWith('PUT /plan')).length === 1 && log.includes('PUT /plan n=2'), log);
  ok('la nube tiene 2 y el aviso de pico desapareció', store.size === 2 && await pg.evaluate(() => !S.alertas.some(a => a.tipo === 'pico-sin-plan' && a.categoria === 'Vitaminas' && a.ym.endsWith('-06'))));
  // Volver a importar lo mismo: no duplica
  log.length = 0; await pg.click('main summary:has-text("Importar")'); await pg.fill('#imp-txt', 'Mes\tCategoría\tCampaña\t% Dcto\tCanal\njunio\tVitaminas\tTemporada de vitaminas\t15%\tExclusivo e-commerce'); await pg.click('[data-a=revisar]'); await pg.click('[data-a=importar]'); await pg.waitForTimeout(1500);
  ok('reimportar actualiza sin duplicar', store.size === 2 && await pg.evaluate(() => S.plan.length) === 2, [store.size]);
  // Otro equipo
  const ctx2 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctxBase(ctx2); const p2 = await ctx2.newPage(); await p2.goto(url); await p2.waitForTimeout(1200);
  ok('otro equipo ve las 2 acciones', await p2.evaluate(() => S.plan.length) === 2);
  // Demo con plan real: no toca la nube y al salir regresa lo real
  log.length = 0; await pg.click('#btn-demo'); await pg.waitForTimeout(300); await pg.click('#tab-plan'); await pg.click('[data-a=nuevo]'); await pg.fill('#f-accion', 'Solo demo'); await pg.fill('#f-categoria', 'Cardiología'); await pg.fill('#f-desde', '2027-03-01'); await pg.click('#plan-form button[type=submit]'); await pg.waitForTimeout(1500);
  ok('demo: ninguna escritura ni borrado al Worker', !log.some(l => /^(PUT|DELETE|POST \/plan)/.test(l)), log);
  await pg.click('#btn-demo'); await pg.waitForTimeout(500);
  ok('al salir del demo vuelve el plan real (2) y la nube sigue con 2', await pg.evaluate(() => S.plan.length) === 2 && store.size === 2 && !(await pg.locator('main').innerText()).includes('Solo demo'));
  // Borrar una acción
  log.length = 0; await pg.click('#tab-plan'); await pg.click('[data-a=borrar] >> nth=0'); await pg.waitForTimeout(1500);
  ok('borrar llama DELETE y la nube queda con 1', log.some(l => l.startsWith('DELETE /plan/')) && store.size === 1, log);
  // Fallo al guardar: se conserva localmente y se reintenta al siguiente cambio
  reg.fallaPut = true; await pg.click('[data-a=nuevo]'); await pg.fill('#f-accion', 'Pendiente'); await pg.fill('#f-categoria', 'Otra'); await pg.fill('#f-desde', '2027-05-01'); await pg.click('#plan-form button[type=submit]'); await pg.waitForTimeout(1500);
  ok('fallo de guardado: aviso y pendiente local', (await pg.locator('#nube-estado').innerText()).includes('No se pudo guardar') && await pg.evaluate(() => localStorage.getItem('plan_comercial_pendiente') === '1'));
  reg.fallaPut = false; await pg.click('[data-a=editar] >> nth=0'); await pg.click('#plan-form button[type=submit]'); await pg.waitForTimeout(1500);
  ok('al recuperarse, sube lo pendiente', store.size === 2 && await pg.evaluate(() => localStorage.getItem('plan_comercial_pendiente') === null), [store.size]);
  // Exclusivas: pide ventas por SKU solo con acción de producto
  await pg.click('[data-a=nuevo]'); await pg.selectOption('#f-nivel', 'Producto'); await pg.fill('#f-sku', 'A'); await pg.fill('#f-accion', 'Precio web A'); await pg.selectOption('#f-canal', 'Exclusivo e-commerce'); await pg.fill('#f-desde', suma(ultima, -10)); await pg.click('#plan-form button[type=submit]'); await pg.waitForTimeout(800);
  const v0 = reg.ventas; await pg.click('#tab-plan'); await pg.click('#exc-det summary'); await pg.waitForTimeout(800); await pg.click('#tab-mes'); await pg.click('#tab-plan'); await pg.waitForTimeout(500);
  ok('pide ventas por SKU una sola vez', reg.ventas === v0 + 1, [v0, reg.ventas]);
  ok('exclusiva de producto sin ventas = «Sin base suficiente»', (await pg.locator('main').innerText()).includes('Sin base suficiente'));
  // Fallo de lectura del histórico: un intento, Reintentar, sin bucle
  const ctx3 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctxBase(ctx3); reg.fallaTemp = true; const p3 = await ctx3.newPage(); await p3.goto(url); await p3.waitForTimeout(1500); const n1 = reg.temp; await p3.waitForTimeout(1500);
  ok('lectura fallida: mensaje y Reintentar, sin bucle', reg.temp === n1 && (await p3.locator('main').innerText()).includes('Reintentar') && (await p3.locator('main').innerText()).includes('No se pudo leer'), [reg.temp, n1]);
  reg.fallaTemp = false; await p3.click('[data-a=reintentar]'); await p3.waitForTimeout(1000); await p3.click('#tab-anual'); await p3.waitForTimeout(200); ok('Reintentar carga el mapa', (await p3.locator('.mapa tbody tr').count()) === 2);
  await pg.screenshot({ path: require('path').join(require('os').tmpdir(), 'cal_real.png'), fullPage: true });
  console.log('errores', errs); console.log(T.every(Boolean) && !errs.length ? 'TODO OK' : 'HAY FALLAS'); await b.close();
})();
