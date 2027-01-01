// Acuerdos comerciales 1 y 2 en la pantalla: etiqueta INFORMATIVA de baja confianza y prioridad contextual (tema, producto y bloque con rótulos distintos). Datos sintéticos.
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
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await pg.waitForTimeout(1500);
  const cap = async (n, loc) => { if (process.env.CAPTURAS) await (loc || pg).screenshot({ path: process.env.CAPTURAS + '/' + n + '.png' }); };
  await pg.click('#tab-mes'); await pg.waitForTimeout(300);
  const opts = await pg.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value)), enero = opts.find(v => v.endsWith('-01')), febrero = opts.find(v => v.endsWith('-02'));
  await pg.selectOption('#sel-mes', enero); await pg.waitForTimeout(600);
  const lista = await pg.locator('main').innerText();
  ok('lista: el producto con repunte desde 5 unidades trae la etiqueta «Baja confianza» y su explicación', /Baja confianza/.test(lista) && /Baja confianza: crecimiento calculado sobre una base histórica reducida\. Lo sostiene el antecedente de 5 unidades/.test(lista), lista.slice(0, 300));
  ok('lista: el producto conserva su venta y su evidencia (la etiqueta es solo informativa)', /REPUNTE ENERO/.test(lista) && /\$600,000/.test(lista) && /300 u\./.test(lista));
  ok('lista: rotula la prioridad del tema y la del producto', /Prioridad del tema P[123]/.test(lista) && /Prioridad del producto P[123]/.test(lista));
  ok('lista: ningún texto con undefined, NaN o null', !/undefined|NaN|\bnull\b/.test(lista));
  await cap('lista-baja-confianza', pg.locator('tr', { hasText: 'REPUNTE ENERO' }).last());
  await pg.click('#tab-mes'); await pg.click('nav a[data-sec=home]'); await pg.waitForTimeout(400);
  await pg.selectOption('#sel-mes', febrero); await pg.waitForTimeout(600); await pg.click('[data-a="pg-vista"][data-v="oper"]'); await pg.waitForTimeout(300);
  const oper = await pg.locator('#ms-home').innerText();
  ok('parrilla (febrero, borrador): la ficha del bloque rotula «Prioridad del bloque» y lista la prioridad de cada producto', /Prioridad del bloque P[123]/.test(oper) && /Prioridad del bloque:/.test(oper) && /Prioridad de cada producto \(como en la lista\):/.test(oper) && /puede diferir de la del bloque/i.test(oper), oper.slice(0, 300));
  ok('parrilla: la evidencia del bloque muestra la baja confianza del producto que la tiene', /REPUNTE FEBRERO[^\n]*Baja confianza: crecimiento calculado sobre una base histórica reducida/.test(oper), oper.slice(0, 200));
  ok('parrilla: la etiqueta no saca ni mueve productos del Home (el producto con repunte sigue en la base real)', /REPUNTE FEBRERO/.test(oper));
  await cap('parrilla-ficha-bloque', pg.locator('div.border-teal-200', { hasText: 'Baja confianza' }).first());
  await pg.click('[data-a="pg-vista"][data-v="grid"]'); await pg.waitForTimeout(300);
  ok('parrilla: la vista del Home no muestra etiquetas internas', !/Baja confianza|Prioridad del/.test(await pg.locator('.pg-scroll').innerText()));
  ok('sin errores de página', !errs.length, errs);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
