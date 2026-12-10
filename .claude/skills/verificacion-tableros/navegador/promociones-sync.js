const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  const T = []; const ok = (n, c) => { T.push(!!c); console.log(c ? 'OK  ' : 'FAIL', n); };
  const store = new Map(); const log = []; let modo = 'ok';
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
  await ctx.route(/^https?:\/\/(?!file)/, async r => {
    const u = new URL(r.request().url()), m = r.request().method();
    if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort();
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (modo === '404') return r.fulfill({ status: 404, headers: cors, body: JSON.stringify({ error: 'Ruta no encontrada.' }) });
    const parts = u.pathname.split('/').filter(Boolean).slice(1), body = r.request().postData() ? JSON.parse(r.request().postData()) : {}; log.push(m + ' ' + parts.join('/') + (body.img !== undefined ? ' [img]' : ''));
    const j = (o, st = 200) => r.fulfill({ status: st, headers: cors, body: JSON.stringify(o) });
    if (!parts[0] && m === 'GET') return j({ promos: [...store.values()].map(x => ({ ...x.p, img: x.p.img_url || '', tieneArchivo: !!x.archivo })) });
    if (parts[1] === 'imagen') return x => 0, store.get(parts[0]) && store.get(parts[0]).archivo ? j({ img: store.get(parts[0]).archivo }) : j({ error: 'Sin imagen.' }, 404);
    if (m === 'PUT') { const prev = store.get(parts[0]) || {}; const { img, ...p } = body; let archivo = prev.archivo || null, img_url = prev.p ? prev.p.img_url : null; if (img !== undefined) { archivo = img.startsWith('data:') ? img : null; img_url = img.startsWith('https') ? img : null; } store.set(parts[0], { p: { id: parts[0], ...p, img_url, act: new Date().toISOString() + Math.random() }, archivo }); return j({ ok: true, act: store.get(parts[0]).p.act }); }
    if (m === 'DELETE') { store.delete(parts[0]); return j({ ok: true }); }
    return j({ error: 'x' }, 404);
  });
  await ctx.addInitScript(() => { const q = new Proxy({}, { get: (t, k) => k === 'then' ? res => res({ data: [], error: null }) : () => q }); window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => ({ data: n === 'tablero_es_dispositivo_autorizado' ? true : { dias: [] }, error: null }), from: () => q }) }; });
  const jpg = 'data:image/jpeg;base64,' + Buffer.from('imagen-de-prueba-123').toString('base64');
  const mk = (id, n, esp, canal, resp, d, h, extra) => ({ id, nombre: n, tipo: 'Carrusel', espacio: esp, canal, desde: d, hasta: h, objetivo: 'Venta', oferta: '', alcance: '', responsable: resp, ...extra });
  // 1) migración: el navegador trae 3 promos y la nube está vacía
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(([jpg]) => { if (!localStorage.getItem('promociones_cache_v1')) localStorage.setItem('promociones_cache_v1', JSON.stringify([
    { id: 'a1', nombre: 'Hot Sale', tipo: 'Banner principal', espacio: 'Home 1', canal: 'Web', desde: '2026-11-20', hasta: '2026-11-30', objetivo: 'Venta', oferta: '', alcance: '', responsable: 'Ana', img: jpg, ga4: { imp: 1000, clics: 20, ped: 2, ing: 900 } },
    { id: 'a2', nombre: 'Envío gratis', tipo: 'Barra de aviso', espacio: 'Header', canal: 'Web y App', desde: '2026-12-01', hasta: '2026-12-31', objetivo: 'Conversión', oferta: '', alcance: '', responsable: 'Luis' },
    { id: 'a3', nombre: 'Popup app', tipo: 'Ventana emergente', espacio: 'Home 1', canal: 'App', desde: '2026-10-01', hasta: '2026-10-10', objetivo: 'Venta', oferta: '', alcance: '', responsable: '' }])); }, [jpg]);
  await pg.goto('file://' + RAIZ + '/herramientas/Promociones.html'); await pg.waitForTimeout(1200);
  ok('migración sube las 3 promos', store.size === 3); ok('la imagen subió como archivo', store.get('a1') && store.get('a1').archivo === jpg);
  ok('GA4 llegó a la nube', store.get('a1').p.ga4 && store.get('a1').p.ga4.clics === 20);
  // 2) editar sin tocar imagen: no reenvía img y conserva GA4
  log.length = 0;
  await pg.evaluate(() => { irVista('registro'); editarPromo('a1'); }); await pg.fill('#f-nombre', 'Hot Sale 2'); await pg.click('button:has-text("Guardar cambios")'); await pg.waitForTimeout(1300);
  ok('editar: PUT sin img', log.some(l => l === 'PUT a1') && !log.some(l => l.includes('[img]')));
  ok('editar conserva GA4 y lectura', await pg.evaluate(() => S.promos.find(p => p.id === 'a1').ga4.clics === 20) && store.get('a1').p.ga4.clics === 20 && store.get('a1').p.nombre === 'Hot Sale 2');
  // 3) borrar
  log.length = 0; await pg.evaluate(() => { S.promos = S.promos.filter(p => p.id !== 'a3'); persistir(); }); await pg.waitForTimeout(1300);
  ok('borrar manda DELETE', log.includes('DELETE a3') && !store.has('a3'));
  // 4) otro navegador limpio: baja la lista y luego la imagen
  const pg2 = await ctx.newPage(); await pg2.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await pg2.goto('file://' + RAIZ + '/herramientas/Promociones.html'); await pg2.waitForTimeout(1500);
  ok('otro equipo ve 2 promos', await pg2.evaluate(() => S.promos.length) === 2);
  ok('imagen cargada tras la lista', await pg2.evaluate(() => imgValida(S.promos.find(p => p.id === 'a1').img)));
  // 5) filtros
  await pg2.evaluate(() => irVista('registro')); await pg2.selectOption('select[onchange*="canal"]', 'App');
  ok('canal App incluye "Web y App"', await pg2.evaluate(() => listaFiltrada('reg').length) === 1);
  await pg2.evaluate(() => setFiltro('canal', 'todos')); await pg2.fill('#flt-texto', 'envío'); ok('buscar por texto', await pg2.evaluate(() => listaFiltrada('reg').length) === 1 && await pg2.evaluate(() => document.activeElement.id) === 'flt-texto');
  await pg2.evaluate(() => { limpiarFiltros(); setFiltro('espacio', 'home 1'); }); ok('filtrar por ubicación', await pg2.evaluate(() => listaFiltrada('reg').length) === 1);
  await pg2.evaluate(() => { limpiarFiltros(); setFiltro('ga4', 'con'); }); ok('con totales de GA4', await pg2.evaluate(() => listaFiltrada('reg').map(p => p.id).join()) === 'a1');
  await pg2.evaluate(() => { limpiarFiltros(); setFiltro('mes', '2026-12'); }); ok('mes (traslape)', await pg2.evaluate(() => listaFiltrada('reg').map(p => p.id).join()) === 'a2');
  await pg2.evaluate(() => { limpiarFiltros(); setFiltro('resp', '(sin responsable)'); }); ok('sin responsable', await pg2.evaluate(() => listaFiltrada('reg').length) === 0);
  await pg2.evaluate(() => { limpiarFiltros(); setFiltro('canal', 'Web'); irVista('mes'); }); ok('Por mes respeta filtros', (await pg2.textContent('main')).includes('Mostrando 2 de 2'));
  await pg2.evaluate(() => { limpiarFiltros(); setFiltro('tipo', 'Otro'); }); ok('sin coincidencias ofrece limpiar', (await pg2.textContent('main')).includes('Limpiar filtros'));
  await pg2.evaluate(() => { limpiarFiltros(); irVista('registro'); setFiltro('canal', 'Web'); });
  await pg2.screenshot({ path: require('path').join(require('os').tmpdir(), 'filtros.png') });
  // 6) Worker aún sin desplegar (404): modo local, sin romper
  modo = '404'; const pg3 = await ctx.newPage(); await pg3.goto('file://' + RAIZ + '/herramientas/Promociones.html'); await pg3.waitForTimeout(1200);
  ok('404: avisa que la base no está lista', (await pg3.textContent('#nube-estado')).includes('aún no está lista'));
  console.log('errores JS', errs); console.log(T.every(Boolean) ? 'TODO OK' : 'HAY FALLAS'); await b.close();
})();
