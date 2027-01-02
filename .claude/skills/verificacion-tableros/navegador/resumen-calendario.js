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
  const RCx = require(RAIZ + '/herramientas/resumen-calculo.js'), hoyL = (() => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; })(), lunes = RCx.lunesDe(hoyL), lunesAnt = RCx.lunesDe(suma(lunes, -7));
  const FOTOS = [{ semana: lunesAnt, datos: { of_pct: 0.1, of_extra_dia: 1, of_extra_venta: 100, of_total: 1, of_medidas: 1, of_subieron: 1, of_bajaron: 0, of_cobertura: 100, of_revisar: 0, of_dias: 20, ban_pct: null, ban_incremento: null, ban_medidas: 0 }, act: 't' }], FOTOPUTS = [];
  store.set('o1', { id: 'o1', sku: 'A', producto: 'Vitamina C', categoria: 'Vitaminas', descuento: 30, desde, hasta: '', act: 't' });   // una oferta real con ventas: da una lectura con veredicto para la foto semanal
  const TEMP = () => {   const iso = d => d.toISOString().slice(0, 10), suma = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };   const ultima = suma(iso(new Date()), -1), ym0 = ultima.slice(0, 7);   const sumaMes = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); }, dias = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();   const categorias = [], skus = []; for (let k = 23, ym = sumaMes(ym0, -23); ym <= ym0; k--, ym = sumaMes(ym, 1)) { const m = +ym.slice(5, 7), f = m === 6 ? 1.6 : 1; categorias.push({ categoria: 'Vitaminas', mes: ym, venta: 1000 * f * dias(ym), unidades: 10 * f * dias(ym), dias: dias(ym) }, { categoria: 'Otra', mes: ym, venta: 500 * dias(ym), unidades: 5 * dias(ym), dias: dias(ym) }); skus.push({ sku: 'A', producto: 'Vitamina C', categoria: 'Vitaminas', mes: ym, unidades: 100 * f * dias(ym) / 10, venta: 1000 * f * dias(ym) }); }   const temp = { primera: sumaMes(ym0, -23) + '-01', ultima, categorias, canales: [], skus }; return temp; };
  const ctxBase = async (ctx) => {
    await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()), m = r.request().method(); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const body = r.request().postData() ? JSON.parse(r.request().postData()) : {}; log.push(m + ' ' + u.pathname + (body.ofertas ? ' n=' + body.ofertas.length : '')); const j = (o, st = 200) => r.fulfill({ status: st, headers: cors, body: JSON.stringify(o) });
      if (u.pathname === '/calc/temporada') return j(TEMP());
      if (u.pathname === '/plan' && m === 'GET') return j({ plan: [] });
      if (u.pathname === '/resumen-foto' && m === 'GET') return j({ fotos: FOTOS });
      if (u.pathname === '/resumen-foto' && m === 'PUT') { FOTOPUTS.push(body); return j({ ok: true }); }
      if (u.pathname === '/promociones') return j({ promos: [] });
      if (u.pathname === '/ofertas' && m === 'GET') return j({ ofertas: [...store.values()] });
      if (u.pathname === '/ofertas' && m === 'PUT') { body.ofertas.forEach(o => store.set(o.id, { ...o, act: 't' })); return j({ ok: true, guardadas: body.ofertas.length }); }
      if (u.pathname.startsWith('/ofertas/') && m === 'DELETE') { store.delete(u.pathname.split('/')[2]); return j({ ok: true }); } return j({ error: 'x' }, 404); });
    await ctx.exposeFunction('__rows', async (tabla, f) => { if (tabla === 'comercial_registros') { reg.vistas++; if (reg.falla) throw new Error('caída simulada'); let r = rows.filter(x => f.skus.includes(x.sku) && x.fecha >= f.gte && x.fecha <= f.lte); if (f.limit1) r = [rows[0]]; return r.slice(f.from, f.to + 1).map(x => ({ ...x })); } if (tabla === 'comercial_dia') return f.from === 0 ? [{ fecha: ultima, canal: 'Web', pedidos: 10, venta: 1000 }, { fecha: ultima, canal: 'App', pedidos: 5, venta: 500 }] : []; return []; });
    await ctx.addInitScript(() => { const mk = tabla => { const f = { skus: [], gte: '0000', lte: '9999', from: 0, to: 999, limit1: false }; const q = { select: () => q, in: (c, v) => (f.skus = v, q), gte: (c, v) => (f.gte = v, q), lte: (c, v) => (f.lte = v, q), order: () => q, limit: () => (f.limit1 = true, q), range: (a, z) => (f.from = a, f.to = z, q), then: res => window.__rows(tabla, f).then(d => res({ data: d, error: null }), e => res({ data: null, error: { message: 'caída' } })) }; return q; };
      window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => ({ data: n === 'tablero_es_dispositivo_autorizado' ? true : { dias: [] }, error: null }), from: t => mk(t) }) }; });
  };
  const ctx1 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctxBase(ctx1); const pg = await ctx1.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.goto('file://' + RAIZ + '/herramientas/Promociones.html'); await pg.waitForTimeout(1200); await pg.evaluate(() => irVista('resumen')); await pg.waitForTimeout(300);
  await pg.waitForTimeout(1500);
  const t = await pg.evaluate(() => document.getElementById('main').innerText);
  console.log(t.slice(t.indexOf('Mirando adelante'), t.indexOf('Mirando adelante') + 500));
  // El Calendario decide y Promociones mide: el Resumen ya no repite las alertas del Calendario, solo enlaza al mes siguiente y no lee nada del calendario.
  const d1 = new Date(); const sig = new Date(d1.getFullYear(), d1.getMonth() + 1, 1), ymSig = sig.getFullYear() + '-' + String(sig.getMonth() + 1).padStart(2, '0');
  const enl = await pg.evaluate(() => [...document.querySelectorAll('#main [data-bloque=calendario] a')].map(a => [a.textContent.trim(), a.getAttribute('href')]));
  ok('calendario: el bloque es un enlace corto al mes siguiente y a los 12 meses', enl.length === 2 && enl[0][1] === 'Calendario.html#vista=mes&mes=' + ymSig && /^Ver [a-záéíóú]+ en el Calendario$/i.test(enl[0][0]) && enl[1][1] === 'Calendario.html#vista=meses', enl);
  ok('calendario: ya no muestra alertas ni cifras del Calendario en el Resumen', !/pico\(s\) de temporada sin plan|acción\(es\) en mes flojo|traslape\(s\)/.test(t));
  ok('calendario: el Resumen ya no lee el histórico ni el plan del Calendario', !log.some(x => /\/calc\/temporada/.test(x)) && !log.some(x => x === 'GET /plan'), log.filter(x => /temporada|\/plan/.test(x)));
  ok('foto semanal: se guardó una vez, con el lunes de esta semana y los 13 campos', FOTOPUTS.length === 1 && FOTOPUTS[0].semana === lunes && Object.keys(FOTOPUTS[0].datos).length === 13, FOTOPUTS);
  ok('tendencia semanal: muestra la semana anterior y la actual con el cambio en pp', /Tendencia semanal/.test(t) && /\(en curso\)/.test(t) && /pp/.test(t.slice(t.indexOf('Tendencia semanal'))), t.slice(t.indexOf('Tendencia semanal'), t.indexOf('Tendencia semanal') + 400));
  ok('integridad: avisa de los días sin dato (el mock solo trae un día de comercial_dia)', /Revisa los datos antes de leer los números/.test(t) && /faltan \d+ en (Web|App)/.test(t), t.match(/Revisa los datos[^\n]*/));
  const lk = await pg.evaluate(() => [...document.querySelectorAll('#main a[href^="Acciones.html#"]')].map(x => new URLSearchParams(x.getAttribute('href').split('#')[1])).map(p => ({ n: p.get('nueva'), o: p.get('o'), t: p.get('titulo'), r: p.get('ref'), i: p.get('impacto') })));
  ok('«Registrar acción» en «Qué hacer primero»: abre Acciones prellenado (origen Comercial, referencia Promociones · Resumen)', lk.length >= 1 && lk.every(x => x.n === '1' && x.o === 'co' && x.t && /^Promociones · Resumen$/.test(x.r)), lk);
  ok('sin errores', errs.length === 0, errs.join('|'));
  await b.close();
})();
