// «¿Qué promocionamos en…?»: bloque «Qué podríamos vender» con lo real del mes pasado, lo que sube y las categorías en pico.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  // 24 meses completos que terminan el mes pasado; enero (y solo enero) es pico de «Estacional»
  const hoy = new Date(), fin = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 0)), ultima = fin.toISOString().slice(0, 10);
  const meses = []; for (let k = 23; k >= 0; k--) meses.push(new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - k, 1)).toISOString().slice(0, 7));
  const categorias = [], skus = [];
  meses.forEach(ym => { const m = +ym.slice(5, 7), ene = m === 1;
    categorias.push({ categoria: 'Estacional', mes: ym, venta: ene ? 20000 : 5000, unidades: 10, dias: 28 }, { categoria: 'Otra', mes: ym, venta: 8000, unidades: 10, dias: 28 });
    skus.push({ sku: 'E1', producto: 'Protector invierno', categoria: 'Estacional', mes: ym, unidades: ene ? 60 : 5, venta: ene ? 9000 : 400 },
              { sku: 'E2', producto: 'Plano de marzo', categoria: 'Estacional', mes: ym, unidades: m === 3 ? 60 : ene ? 20 : 5, venta: ene ? 900 : 300 },
              { sku: 'E3', producto: 'Constante', categoria: 'Otra', mes: ym, unidades: 10, venta: 200 }); });
  const temp = { primera: meses[0] + '-01', ultima, categorias, canales: [], skus };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
  await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); return r.fulfill({ status: 200, headers: h, body: JSON.stringify(u.pathname === '/ofertas' ? { ofertas: [] } : u.pathname === '/promociones' ? { promos: [] } : u.pathname === '/plan' ? { plan: [] } : { filas: [] }) }); });
  await ctx.addInitScript(t => { window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => n === 'calendario_temporada' ? { data: t, error: null } : { data: true } }) }; }, temp);
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await pg.waitForTimeout(1500);
  await pg.click('#tab-mes'); await pg.waitForTimeout(300);
  const enero = await pg.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value).find(v => v.endsWith('-01')));
  await pg.selectOption('#sel-mes', enero); await pg.waitForTimeout(300);
  const tx = await pg.locator('main').innerText();
  ok('aparece «Qué podríamos vender en enero»', /Qué podríamos vender en enero/.test(tx), tx.slice(0, 300));
  ok('lo más vendido del enero pasado: Protector invierno con venta real', /Lo que más vendió en Enero/.test(tx) && /Protector invierno[\s\S]{0,80}\$9,000/.test(tx), tx.slice(-900));
  ok('«También suben»: Plano de marzo, firme', /También suben en enero[\s\S]*Plano de marzo[\s\S]{0,80}firme/.test(tx), tx.slice(-900));
  ok('categoría en pico con su producto', /Estacional[\s\S]{0,40}× lo normal/.test(tx) && /Con qué aprovechar las categorías en pico/.test(tx));
  ok('el producto constante no aparece como «suben»', !/También suben en enero[\s\S]*Constante[\s\S]{0,60}× su mes típico/.test(tx));
  await pg.screenshot({ path: process.env.CAPTURA || '/tmp/calendario-vender.png', fullPage: true });
  ok('sin errores de página', !errs.length, errs);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
