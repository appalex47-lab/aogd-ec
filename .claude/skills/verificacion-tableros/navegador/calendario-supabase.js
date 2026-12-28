// El Calendario lee el histórico de ventas de Supabase (función calendario_temporada) y solo usa el Worker como respaldo.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  const iso = d => d.toISOString().slice(0, 10), hoy = new Date(), ultima = iso(new Date(hoy.getTime() - 864e5)), ym0 = ultima.slice(0, 7);
  const mes = n => { const d = new Date(Date.UTC(+ym0.slice(0, 4), +ym0.slice(5, 7) - 1 - n, 1)); return d.toISOString().slice(0, 7); };
  const categorias = []; for (let k = 23; k >= 0; k--) categorias.push({ categoria: 'Vitaminas', mes: mes(k), venta: 1000, unidades: 10, dias: 28 });
  const temp = { primera: mes(23) + '-01', ultima, categorias, canales: [], skus: [] };
  async function caso(modo) {
    const reg = { worker: 0, temp: 0 }, ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
    await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); const m = r.request().method(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
      if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); reg.worker++; const j = o => r.fulfill({ status: 200, headers: h, body: JSON.stringify(o) });
      if (u.pathname === '/calc/temporada') { reg.temp++; return j(temp); } if (u.pathname === '/ofertas') return j({ ofertas: [] }); if (u.pathname === '/promociones') return j({ promos: [] }); if (u.pathname === '/plan') return j({ plan: [] }); return j({ filas: [] }); });
    await ctx.addInitScript(({ modo, temp }) => { window.__rpc = []; window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) },
      rpc: async (n) => { window.__rpc.push(n); if (n !== 'calendario_temporada') return { data: true }; return modo === 'ok' ? { data: temp, error: null } : { data: null, error: { message: 'function public.calendario_temporada does not exist' } }; } }) }; }, { modo, temp });
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await pg.waitForTimeout(1500);
    const o = { rpc: await pg.evaluate(() => window.__rpc), temp: reg.temp, tieneHistorico: await pg.evaluate(() => !!(S.temp && S.temp.categorias && S.temp.categorias.length === 24)), errs }; await ctx.close(); return o;
  }
  let o = await caso('ok'); ok('con la función: lee de Supabase', o.rpc.includes('calendario_temporada') && o.tieneHistorico, o);
  ok('con la función: no llama a /calc/temporada del Worker', o.temp === 0 && !o.errs.length, o);
  o = await caso('falta'); ok('sin la función: usa el Worker de respaldo y carga igual', o.tieneHistorico && o.temp === 1 && !o.errs.length, o);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
