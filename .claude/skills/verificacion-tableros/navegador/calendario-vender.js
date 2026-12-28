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
    categorias.push({ categoria: 'Vitaminas , Minerales', mes: ym, venta: ene ? 20000 : 5000, unidades: 10, dias: 28 }, { categoria: 'Cuidado Personal', mes: ym, venta: 8000, unidades: 10, dias: 28 });
    categorias.push({ categoria: 'Respiratorios', mes: ym, venta: ene ? 3000 : 1000, unidades: 10, dias: 28 }, { categoria: 'Endocrinología', mes: ym, venta: ene && ym.slice(0, 4) === String(fin.getUTCFullYear() - 1) ? 9000 : 5000, unidades: 10, dias: 28 });
    skus.push({ sku: 'V1', producto: 'REDOXON VITAMINA C 1 G TAB EFERV', categoria: 'Vitaminas , Minerales', mes: ym, unidades: 3, venta: 150 });
    skus.push({ sku: 'X9', producto: 'Antirretroviral de alta especialidad', categoria: 'Infectología', mes: ym, unidades: 30, venta: ene ? 90000 : 40000 });
    skus.push({ sku: 'E1', producto: 'Protector invierno', categoria: 'Vitaminas , Minerales', mes: ym, unidades: ene ? 60 : 5, venta: ene ? 9000 : 400 },
              { sku: 'E2', producto: 'Plano de marzo', categoria: 'Vitaminas , Minerales', mes: ym, unidades: m === 3 ? 60 : ene ? 20 : 5, venta: ene ? 900 : 300 },
              { sku: 'E3', producto: 'Constante', categoria: 'Cuidado Personal', mes: ym, unidades: 10, venta: 200 }); });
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
  ok('aparece «Lo que sí se mueve en enero»', /Lo que sí se mueve en enero/.test(tx), tx.slice(0, 300));
  ok('lo más vendido del enero pasado: Protector invierno con venta real', /Lo que más vendió en Enero/.test(tx) && /Protector invierno[\s\S]{0,80}\$9,000/.test(tx), tx.slice(-900));
  ok('«También suben»: Plano de marzo, firme', /También suben en enero[\s\S]*Plano de marzo[\s\S]{0,80}firme/.test(tx), tx.slice(-900));
  ok('categoría en pico con su producto', /Vitaminas , Minerales[\s\S]{0,40}× lo normal/.test(tx) && /Con qué aprovechar las categorías en pico/.test(tx));
  ok('el producto constante no aparece como «suben»', !/También suben en enero[\s\S]*Constante[\s\S]{0,60}× su mes típico/.test(tx));
  await pg.screenshot({ path: process.env.CAPTURA || '/tmp/calendario-vender.png', fullPage: true });
  ok('por defecto solo se promociona venta libre: la alta especialidad no aparece', !/Antirretroviral de alta especialidad/.test(tx) && /Solo categorías que se pueden promocionar/.test(tx), tx.slice(-1200));
  ok('«Posible por la temporada» con su leyenda y los puntos con certeza', /Posible por la temporada en enero/.test(tx) && /Verificado con fuente/.test(tx) && /Criterio general/.test(tx) && /Hipótesis por comprobar/.test(tx), tx.slice(0, 600));
  ok('la fuente verificada es un enlace con fecha de consulta', await pg.locator('main a[href^="https://www.nmas.com.mx"]').count() === 1 && /consultada/.test(tx));
  ok('Respiratorios: sus ventas lo confirman (sube los dos años)', /Respiratorios[^\n]*2\.5\d×[^\n]*2\.5\d×[^\n]*Tus ventas lo confirman/.test(tx), tx.match(/Respiratorios[^\n]*/g));
  ok('Endocrinología: sin patrón (un año sí y otro no) y pide validar con Regulatorio', /Endocrinología[^\n]*Sin patrón/.test(tx) && /Validar con Regulatorio/.test(tx), tx.match(/Endocrinología[^\n]*/g));
  ok('una categoría del contexto sin ventas lo dice (Gastroenterología)', /Gastroenterología[^\n]*Sin ventas de esa categoría/.test(tx));
  ok('«Para probar»: principios activos y marcas por categoría', /Para probar:[^\n]*principios activos:[^\n]*Ambroxol[^\n]*marcas:[^\n]*Bisolvon/.test(tx), tx.match(/Para probar[^\n]*/g));
  ok('marca el activo y la marca que ya aparecen entre tus productos', /Vitamina C \(ya tienes 1\)/.test(tx) && /Redoxon \(ya tienes 1\)/.test(tx) && !/Ambroxol \(ya tienes/.test(tx), tx.match(/Para probar[^\n]*/g));
  ok('Endocrinología no trae marcas ni activos para promocionar', await pg.evaluate(() => { const li = [...document.querySelectorAll('main li')].find(x => /Salud metabólica/.test(x.innerText)); return !!li && !/Para probar/.test(li.innerText); }));
  ok('lo flojo en ventas invita a probar', /candidato para probar/.test(tx), tx.match(/Sin ventas de esa categoría[^\n]*/g));
  await pg.uncheck('#chk-promo'); await pg.waitForTimeout(200); const tx2 = await pg.locator('main').innerText();
  ok('al quitar el filtro aparece también la alta especialidad', /Antirretroviral de alta especialidad/.test(tx2));
  ok('primero lo que sí se mueve y después lo posible por temporada', tx.indexOf('Lo que sí se mueve en enero') > -1 && tx.indexOf('Lo que sí se mueve en enero') < tx.indexOf('Posible por la temporada en enero'), [tx.indexOf('Lo que sí se mueve'), tx.indexOf('Posible por la temporada')]);
  ok('lo que ya estaba no se movió: categorías, acciones del año pasado y productos de temporada van antes', tx.indexOf('Categorías, de más a menos oportunidad') < tx.indexOf('Acciones de Enero') && tx.indexOf('Productos que suelen subir en Enero') < tx.indexOf('Lo que sí se mueve en enero'));
  ok('sin errores de página', !errs.length, errs);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
