// Demanda · cargar el export de GA4 con campaña y producto (columnas del export de Looker; el grupo de canales de la sesión es opcional).
// Se guarda solo en Turso: sin conexión no escribe nada local y lo dice.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const o = {}; entrarDemo();
    const cab = ['Fecha', 'Plataforma', 'ID de artículo', 'Nombre del artículo', 'Campaña de la sesión', 'Artículos vistos', 'Artículos añadidos al carrito', 'Artículos con compra iniciada', 'Artículos comprados', 'Ingresos del artículo'];
    const filas = [['28/10/2026', 'iOS', 34126, 'BEYFORTUS 100MG', 'av_fesa_ecomm_do_pmax_feed_ao', 10, 4, 3, 2, '$336,800.00'], ['28/10/2026', 'Android', 34126, 'BEYFORTUS 100MG', 'av_fesa_ecomm_do_pmax_feed_ao', 5, 1, 1, 1, '$1,000.00'], ['28/10/2026', 'web', 34126, 'BEYFORTUS 100MG', 'av_fesa_ecomm_do_pmax_feed_ao', 7, 2, 1, 1, '$500.00'],
      ['28/10/2026', 'web', 34126, 'BEYFORTUS 100MG', 'av_fesa_ecomm_do_pmax_feed_ao', 3, 0, 0, 0, '$0.00'], ['29/10/2026', 'web', 33077, 'GARDASIL 9', '(direct)', 1, 48, 30, 20, '$100.00'], ['29/10/2026', 'web', 33077, 'GARDASIL 9', '', 2, 0, 0, 0, '$0.00'], ['no es fecha', 'web', 1, 'X', 'c', 1, 1, 1, 1, '$1'], ['30/10/2026', 'web', '(not set)', '', 'c', 1, 1, 1, 1, '$1']];
    abrirImport('campanas'); o.titulo = /productos por campaña/i.test(document.getElementById('imp-titulo').textContent) && /grupo de canales/i.test(document.getElementById('imp-ayuda').textContent);
    S.imp.cab = cab; S.imp.filas = filas; S.imp.nombre = 'export.csv'; S.imp.mapa = {}; ESQ.campanas.campos.forEach(([k, , , al]) => { const j = S.imp.cab.findIndex(c => al.includes(sinAc(c))); if (j >= 0) S.imp.mapa[k] = j; });
    o.columnas = ['fecha', 'sku', 'producto', 'campana', 'vistas', 'carritos', 'canal', 'checkouts', 'compras', 'ingreso'].every(k => S.imp.mapa[k] !== undefined);
    procesarImport(); const R = S.imp.registros;
    const be = R.filter(q => q.sku === '34126');
    o.web = be.length === 2 && be.some(q => q.canal === 'App') && be.some(q => q.canal === 'Web');   // iOS y Android cuentan como App
    const app = be.find(q => q.canal === 'App'), web = be.find(q => q.canal === 'Web');
    o.suma = app.vistas === 15 && app.carritos === 5 && app.compras === 3 && Math.abs(app.ingreso - 337800) < 1e-6 && web.vistas === 10 && web.carritos === 2 && web.checkouts === 1 && web.compras === 1 && web.campana === 'av_fesa_ecomm_do_pmax_feed_ao';
    o.sinCampana = R.some(q => q.campana === '(direct)') && R.some(q => q.campana === '(not set)' && q.sku === '33077');
    o.omitidas = R.length === 4 && document.getElementById('imp-omit').textContent === '2';   // fecha inválida y SKU (not set)
    o.aviso = /sin campaña de pago/.test(document.getElementById('imp-warn').textContent);
    o.vista = document.getElementById('imp-tabla').textContent.includes('campana') && document.getElementById('imp-tabla').textContent.includes('av_fesa_ecomm_do_pmax_feed_ao');
    // sin conexión (demo): no escribe nada local y lo explica
    document.getElementById('imp-confirmar').disabled = false; await confirmarImport();
    o.sinConexion = /conexión a la nube/.test(document.getElementById('toast')?.textContent || document.body.textContent) && !(S.ga4Rows || []).some(q => q.campana);
    // con conexión (Turso simulado): manda el lote y el rango, y respeta «solo agregar días nuevos»
    const llamadas = []; TURSO.disponible = () => true; TURSO.importar = async (...a) => { llamadas.push(a); return []; }; TURSO.existentes = async () => ['2026-10-28']; S.demo = false;
    abrirImport('campanas'); S.imp.cab = cab; S.imp.filas = filas; S.imp.nombre = 'export.csv'; S.imp.mapa = {}; ESQ.campanas.campos.forEach(([k, , , al]) => { const j = S.imp.cab.findIndex(c => al.includes(sinAc(c))); if (j >= 0) S.imp.mapa[k] = j; }); procesarImport();
    await new Promise(res => setTimeout(res, 100)); S.imp.solo = true; document.getElementById('imp-confirmar').disabled = false; await confirmarImport();
    o.importa = llamadas.length === 1 && llamadas[0][0] === 'campanas' && llamadas[0][1].length === 2 && llamadas[0][1].every(q => q.fecha === '2026-10-29') && llamadas[0][4] === true;
    S.demo = true; abrirImport('campanas'); S.imp.cab = cab; S.imp.filas = filas; S.imp.mapa = {}; ESQ.campanas.campos.forEach(([k, , , al]) => { const j = S.imp.cab.findIndex(c => al.includes(sinAc(c))); if (j >= 0) S.imp.mapa[k] = j; }); procesarImport(); S.demo = false; TURSO.existentes = async () => []; S.imp.solo = false; document.getElementById('imp-confirmar').disabled = false; await confirmarImport();
    o.reemplaza = llamadas.length === 2 && llamadas[1][1].length === 4 && llamadas[1][2] === '2026-10-28' && llamadas[1][3] === '2026-10-29' && llamadas[1][4] === false;
    o.avisoSinGrupo = /no trae el grupo de canales/.test(document.getElementById('imp-warn').textContent);
    // con el grupo de canales de la sesión (opcional): se reconoce, entra en la llave y el aviso lo resume
    S.demo = true; abrirImport('campanas');
    const cab2 = ['Fecha', 'Plataforma', 'Grupo de canales predeterminados de la sesión', 'ID de artículo', 'Nombre del artículo', 'Campaña de la sesión', 'Artículos vistos', 'Artículos añadidos al carrito', 'Artículos con compra iniciada', 'Artículos comprados', 'Ingresos del artículo'];
    const filas2 = [['28/10/2026', 'web', 'Paid Search', 34126, 'BEYFORTUS 100MG', 'av_pmax', 10, 4, 3, 2, '$100.00'], ['28/10/2026', 'web', 'Email', 34126, 'BEYFORTUS 100MG', 'av_pmax', 50, 5, 1, 1, '$10.00'], ['28/10/2026', 'web', 'Paid Search', 34126, 'BEYFORTUS 100MG', 'av_pmax', 5, 1, 1, 0, '$0.00'], ['28/10/2026', 'web', '', 33077, 'GARDASIL 9', 'av_pmax', 2, 0, 0, 0, '$0.00']];
    S.imp.cab = cab2; S.imp.filas = filas2; S.imp.nombre = 'grupo.csv'; S.imp.mapa = {}; ESQ.campanas.campos.forEach(([k, , , al]) => { const j = S.imp.cab.findIndex(c => al.includes(sinAc(c))); if (j >= 0) S.imp.mapa[k] = j; }); procesarImport();
    const R2 = S.imp.registros, ps = R2.filter(q => q.sku === '34126' && q.grupo === 'Paid Search'), em = R2.filter(q => q.sku === '34126' && q.grupo === 'Email');
    o.grupoMapeado = S.imp.mapa.grupo === 2 && S.imp.mapa.canal === 1;
    o.grupoSepara = R2.length === 3 && ps.length === 1 && ps[0].vistas === 15 && em.length === 1 && em[0].vistas === 50 && R2.some(q => q.sku === '33077' && q.grupo === '');
    o.grupoAviso = /Grupos de canales en el archivo: .*Paid Search \(1\)/.test(document.getElementById('imp-warn').textContent) && !/no trae el grupo de canales/.test(document.getElementById('imp-warn').textContent);
    o.grupoVista = /grupo/.test(document.getElementById('imp-tabla').textContent) && document.getElementById('imp-tabla').textContent.includes('Paid Search');
    // filas sin ID de producto: con nombre se identifican por el nombre; sin nombre se omiten y se explica
    S.imp.filas = [['28/10/2026', 'web', 'Paid Search', '(not set)', 'Producto Sin ID 10MG', 'av_pmax', 10, 4, 3, 2, '$1.00'], ['28/10/2026', 'web', 'Paid Search', '', 'producto  sin id 10mg', 'av_pmax', 5, 1, 1, 0, '$1.00'], ['28/10/2026', 'web', 'Paid Search', '(not set)', '', 'av_pmax', 7, 1, 1, 0, '$1.00'], ['28/10/2026', 'web', 'Paid Search', '', '(not set)', 'av_pmax', 7, 1, 1, 0, '$1.00']]; procesarImport();
    const W = document.getElementById('imp-warn').textContent, RN = S.imp.registros;
    o.porNombre = RN.length === 1 && RN[0].sku === 'nombre:producto sin id 10mg' && /^producto +sin id 10mg$/i.test(RN[0].producto) && RN[0].vistas === 15 && /2 filas no traen ID del producto y se guardaron identificadas por su nombre/.test(W);
    o.omitidasMotivo = /2 filas se omitieron porque su «ID del producto \(SKU\)» está vacío o es \(not set\) y tampoco traen nombre/.test(W);
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v));
  // la tarjeta de datos cargados aparece en Productos y dice que necesita conexión
  await p.evaluate(() => { S.demo = true; entrarDemo(); S.vista = 'productos'; renderTodo(); pintarPanelDatos(); }); await p.waitForTimeout(300);
  const t = await p.evaluate(() => (document.getElementById('datos-cargados') || {}).textContent || '');
  ok('tarjeta Productos por campaña', /Productos por campaña/.test(t) && /dispositivo autorizado/.test(t), t.slice(0, 300));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
