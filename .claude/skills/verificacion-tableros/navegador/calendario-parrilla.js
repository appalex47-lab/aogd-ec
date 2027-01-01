// «¿Qué promocionamos en…?» · Parrilla del Home: enero curado con cifras vivas, otros meses como borrador, reglas revisadas y bandejas.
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
  const temp = { primera: meses[0] + '-01', ultima, categorias, canales: [], skus };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
  await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); return r.fulfill({ status: 200, headers: h, body: JSON.stringify(u.pathname === '/ofertas' ? { ofertas: [] } : u.pathname === '/promociones' ? { promos: [] } : u.pathname === '/plan' ? { plan: [] } : { filas: [] }) }); });
  await ctx.addInitScript(t => { window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => n === 'calendario_temporada' ? { data: t, error: null } : n === 'calendario_ideas_sku' ? { data: { skus: [] }, error: null } : { data: true } }) }; }, temp);
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await pg.waitForTimeout(1500);
  ok('la parrilla ya no es pestaña aparte: vive dentro de «Mes», sección «Home del mes»', (await pg.locator('#tab-parrilla').count()) === 0 && await pg.locator('#tab-mes').innerText() === 'Mes');
  await pg.click('#tab-mes'); await pg.click('nav a[data-sec=home]'); await pg.waitForTimeout(400);
  ok('la sección «Home del mes» abre con la parrilla dentro y sin selector de mes duplicado', (await pg.locator('#ms-home .pg').count()) === 1 && (await pg.locator('#sel-mes').count()) === 1);
  const opts = await pg.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value)), enero = opts.find(v => v.endsWith('-01')), febrero = opts.find(v => v.endsWith('-02'));
  await pg.selectOption('#sel-mes', enero); await pg.waitForTimeout(600);
  const t1 = await pg.locator('#ms-home').innerText();
  ok('enero: textos y SKU curados con las cifras vivas', /Textos y SKU curados por Comercial/.test(t1) && /Tu nutrición especializada hasta la puerta de tu casa/.test(t1), t1.slice(0, 400));
  ok('enero: las 4 reglas dicen «Cumple»', (t1.match(/Cumple/g) || []).length === 4 && !/Revisar\n/.test(t1.split('Vista previa del grid')[0]), t1.slice(0, 700));
  ok('hero: la flecha pasa al slide 2 (monitoreo)', await (async () => { await pg.click('[data-a="pg-slide"][data-d="1"]'); await pg.waitForTimeout(150); return /Empieza el año con el monitoreo de tu salud al día/.test(await pg.locator('.pg-slide.on').innerText()); })());
  ok('el Home trae los 6 accesos, 4 carruseles, el banner doble y el cierre institucional', await pg.evaluate(() => document.querySelectorAll('.pg-ac').length === 6 && document.querySelectorAll('.pg-fila').length === 4 && document.querySelectorAll('.pg-ban').length === 2 && !!document.querySelector('.pg-cierre')));
  ok('ni Erleada ni los productos «solo oferta» salen en el Home', !/ERLEADA|Mounjaro|Wegovy|Ozempic/i.test(await pg.locator('.pg-scroll').innerText()));
  ok('sin palabras prohibidas en el Home', !/\b(cura|curar|control|remedio|previene|garantiza\w*)\b/i.test((await pg.locator('.pg-scroll').innerText()).replace(/Curación y Cuidado/g, '')));
  await pg.click('[data-a="pg-vista"][data-v="oper"]'); await pg.waitForTimeout(200);
  const t2 = await pg.locator('#ms-home').innerText();
  ok('operativo: SKU exactos, cifras vivas de Supportan y las bandejas', /7501052716022/.test(t2) && /1,805/.test(t2) && /Exclusiones regulatorias/.test(t2) && /7501082243727/.test(t2) && /Por agregar al catálogo/.test(t2) && /Ambroxol/.test(t2) && /Gaviscon/.test(t2), t2.slice(0, 300));
  ok('operativo: la zona de cada bloque está rotulada (base real, apuesta de temporada, cross-selling)', /Base real/.test(t2) && /Apuesta de temporada/.test(t2) && /Cross-selling/.test(t2));
  ok('operativo: cada bloque trae su ficha de activación onsite (qué activar, prioridad, módulo, indicadores y por qué)', await pg.evaluate(() => document.querySelectorAll('[data-a="pg-ficha"]').length >= 9) && /Mensaje comercial sugerido:/.test(t2) && /Lenguaje a cuidar:/.test(t2) && /Objetivo comercial:/.test(t2) && /Exposición recomendada:/.test(t2) && /Periodo:/.test(t2) && /Restricciones regulatorias:/.test(t2) && /Responsable de validación:/.test(t2) && /Indicadores de seguimiento:/.test(t2) && !/Pauta|Redes \(/.test(t2) && /Lo que ya se vende en enero/.test(t2) && /Propuesta, valida con Comercial y Regulatorio/.test(t2), t2.slice(0, 200));
  ok('la ficha de enero cita la temporada con su fuente y una cifra real de Supportan', /Fuente: N\+/.test(t2) && /\$113,370 y 1,805 unidades en enero 2026/.test(t2), t2.slice(0, 100));
  ok('«Copiar ficha» deja la ficha de activación onsite lista para copiar', await (async () => { await pg.evaluate(() => { window.__c = ''; navigator.clipboard.writeText = async t => { window.__c = t; }; }); await pg.click('[data-a="pg-ficha"] >> nth=3'); await pg.waitForTimeout(200); const c = await pg.evaluate(() => window.__c); return /^FICHA DE ACTIVACIÓN COMERCIAL ONSITE/.test(c) && /MENSAJE COMERCIAL SUGERIDO/.test(c) && /JUSTIFICACIÓN HISTÓRICA/.test(c) && /INDICADORES DE SEGUIMIENTO/.test(c) && /Canal: E-commerce y App/.test(c); })());
  await pg.selectOption('#sel-mes', febrero); await pg.waitForTimeout(500); await pg.click('[data-a="pg-vista"][data-v="grid"]'); await pg.waitForTimeout(200);
  const t3 = await pg.locator('#ms-home').innerText();
  ok('febrero: sale como borrador con textos propuestos del mes, como enero y sin «Revisar texto»', /Borrador: los productos y las cifras/.test(t3) && /Respira mejor este febrero/.test(t3) && /Botiquín para la temporada de frío/.test(t3) && !/Revisar texto/.test(t3), JSON.stringify({ a: /Borrador: los productos y las cifras/.test(t3), b: /Respira mejor este febrero/.test(t3), c: /Botiquín para la temporada de frío/.test(t3), d: /Revisar texto/.test(t3) }));
  { const tx = await pg.locator('.pg-scroll').innerText(); ok('febrero: Erleada no sale en el Home; lo más vendido OTC sí', !/ERLEADA/i.test(tx) && /SUPPORTAN|JARABE RESPIRA/i.test(tx), tx.slice(0,100)); }
  ok('febrero: las reglas se revisan también en el borrador', (t3.match(/Cumple/g) || []).length === 4, t3.slice(0, 500));
  ok('sin errores de página', !errs.length, errs);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
