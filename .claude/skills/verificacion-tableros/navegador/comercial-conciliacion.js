// Comercial · Centro de conciliación de SKU (pantalla). Apagado por omisión; con la bandera lee, sugiere, exporta, importa con vista previa y NO toca ventas. Datos sintéticos.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (typeof x === 'string' ? x : JSON.stringify(x))); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  await ctx.addInitScript(() => { window.tailwind = {}; }); const escrituras = []; ctx.on('request', r => { if (!/^file:/.test(r.url()) && r.method() !== 'GET') escrituras.push(r.method() + ' ' + r.url()); });
  const ir = async q => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('file://' + RAIZ + '/herramientas/Comercial.html' + q); await p.waitForTimeout(1200); return p; };
  // 1) Sin bandera: Comercial queda como estaba
  let p = await ir('');
  ok('sin bandera: no hay botón de conciliación y la vista no se abre', (await p.locator('#btn-conciliacion').isHidden()) && await p.evaluate(() => { cambiarVista('conciliacion'); return document.getElementById('panel-conciliacion').classList.contains('hidden') || !document.getElementById('panel-conciliacion').innerHTML.trim(); }));
  ok('sin bandera: Comercial conserva su aviso «Todavía no hay datos comerciales»', await p.locator('#vacio').isVisible());
  ok('sin bandera: sin errores', !p.errs.length, p.errs); await p.close();
  // 2) Con bandera
  p = await ir('?conciliacion=1');
  ok('con bandera: aparece el botón', await p.locator('#btn-conciliacion').isVisible());
  const filasNube = [['8.2E+12', 'Tableta Gamma', 10, 1000], ['8.2E+12', 'Tableta Gamma', 5, 500], ['7.50111E+12', 'Producto de prueba dos', 4, 400], ['6.1E+12', 'Jarabe sin catalogo', 3, 300]].map(([sku, producto, unidades, venta], i) => ({ sku, producto, categoria: 'Prueba', fecha: '2026-12-0' + (i + 1), unidades, venta }));
  await p.evaluate(f => { window.__ventas = JSON.stringify(f); const q = { or() { return q; }, order() { return q; }, range() { return Promise.resolve({ data: JSON.parse(window.__ventas), error: null }); }, select() { return q; } }; window.__cliente = { from: t => { window.__tablas = (window.__tablas || []).concat(t); return q; } }; ConciliacionUI.montar(document.getElementById('panel-conciliacion'), { cliente: window.__cliente }); document.getElementById('panel-conciliacion').classList.remove('hidden'); }, filasNube);
  ok('pantalla: aviso de que no aplica nada, identidad no verificada y proponer solamente', /no aplicación/.test(await p.locator('#panel-conciliacion').innerText()) && /no verificado/i.test(await p.locator('#panel-conciliacion').innerText()));
  await p.click('#cs-cargar'); await p.waitForTimeout(400);
  let txt = await p.locator('#panel-conciliacion').innerText();
  ok('lee solo de comercial_registros (solo lectura) y arma 3 registros (mismo texto, dos nombres + otro)', await p.evaluate(() => [...new Set(window.__tablas)].join() === 'comercial_registros') && /Total\s*\n?\s*3|3\s*\n?\s*Total/.test(txt) || /Se leyeron 4 líneas y se agruparon en 3 registros/.test(txt), txt.slice(0, 400));
  ok('la fila compatible con un SKU excluido sale «Pendiente de Regulatorio» y bloqueada', /Pendiente de Regulatorio/.test(txt) && /Bloqueado/.test(txt));
  // catálogo
  const cat = 'SKU maestro,Nombre,Marca,Presentación,Concentración,Contenido,Laboratorio,Estado\r\n="8200000000035",Tableta Gamma,,,,,,Activo\r\n';
  await p.setInputFiles('#cs-cat', { name: 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(cat) }); await p.waitForTimeout(400); txt = await p.locator('#panel-conciliacion').innerText();
  ok('catálogo cargado con versión y origen; sugiere el SKU maestro sin aplicarlo', /Catálogo vigente/.test(txt) && /catalogo\.csv/.test(txt) && /8200000000035/.test(txt) && /número y nombre/.test(txt));
  // exportar
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#cs-exportar')]); const fs = require('fs'), csv = fs.readFileSync(await d.path(), 'utf8');
  ok('exporta CSV con todas las columnas y el SKU maestro protegido como texto', /ID registro,SKU original,Nombre original/.test(csv) && /Instrucciones/.test(csv) && /=""8200000000035""/.test(csv) && csv.trim().split('\n').length === 4, csv.slice(0, 300));
  // importar: completar la acción
  const filas = require('fs').readFileSync(await d.path(), 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/);
  const enc = filas[0], idx = enc.split(','), iAcc = idx.indexOf('Acción');
  ok('columnas: la exportación trae «SKU maestro» y «SKU maestro sugerido» como columnas distintas', idx.includes('SKU maestro') && idx.includes('SKU maestro sugerido') && idx.indexOf('SKU maestro') !== idx.indexOf('SKU maestro sugerido'), idx);
  const accion = l => /Tableta/.test(l) ? 'proponer' : /Jarabe/.test(l) ? 'rechazar' : /Producto de prueba dos/.test(l) ? 'proponer' : '';
  const nuevo = [enc].concat(filas.slice(1).map(l => { const c = l.split(','); return c.map((x, i) => i === iAcc ? accion(l) : x).join(','); }));
  const archivoTrabajado = { name: 'trabajado.csv', mimeType: 'text/csv', buffer: Buffer.from(nuevo.join('\r\n')) };
  ok('selector de archivos en español (sin «Choose File»)', /Elegir archivo/.test(txt) && !/Choose File|No file chosen/i.test(txt) && /Ningún archivo seleccionado/.test(txt) && /catalogo\.csv/.test(txt), txt.slice(0, 500));
  await p.setInputFiles('#cs-importar', archivoTrabajado); await p.waitForTimeout(400); txt = await p.locator('#panel-conciliacion').innerText();
  ok('vista previa: cuenta válidas, inválidas y bloqueadas y dice que todavía no se cambió nada', /todavía no se cambió nada/.test(txt) && /válidas/.test(txt) && /inválidas/.test(txt) && /bloqueadas por Regulatorio/.test(txt), txt.slice(-700));
  ok('columnas: el archivo recién exportado se importa sin «columnas extra ignoradas»', !/Columnas extra ignoradas/.test(txt));
  ok('vista previa: distingue «válida y aplicable», «válida pero requiere identidad verificada» y «bloqueada por Regulatorio»', /Válida y aplicable/.test(txt) && /Válida, pero requiere identidad verificada/.test(txt) && /Bloqueada por Regulatorio/.test(txt), txt.slice(-900));
  ok('vista previa: motivos regulatorios y de datos separados', /Regulatorio:/.test(txt));
  ok('vista previa: anticipa cuántas filas se aplicarán (1) y el botón lo dice', /se aplicarán/.test(txt) && /Aplicar 1 fila/.test(txt) && /Confirmo aplicar 1 fila\. Las otras 2 no se aplicarán/.test(txt), txt.slice(-700));
  ok('la vista previa no cambió nada (sin propuestas guardadas)', await p.evaluate(() => !localStorage.getItem('comercial_conciliacion_v1') || JSON.parse(localStorage.getItem('comercial_conciliacion_v1')).almacen.equivalencias.length === 0));
  await p.click('#cs-aplicar'); await p.waitForTimeout(300); txt = await p.locator('#panel-conciliacion').innerText();
  ok('sin marcar la confirmación no se aplica', /Marca la confirmación/.test(txt));
  await p.check('#cs-confirma'); await p.click('#cs-aplicar'); await p.waitForTimeout(400); txt = await p.locator('#panel-conciliacion').innerText();
  ok('lo anticipado coincide con lo aplicado: 1 fila como propuesta, 1 por falta de identidad verificada, 1 bloqueada', /Lote lote_0001_\w+ registrado: 1 fila aplicada como propuesta/.test(txt) && /1 por falta de identidad verificada/.test(txt) && /1 bloqueadas por Regulatorio/.test(txt), txt.slice(0, 700));
  ok('sin identidad verificada no hay equivalencias activas ni rechazadas, solo una propuesta en revisión', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('comercial_conciliacion_v1')); const e = d.almacen.equivalencias; return e.length === 1 && e[0].estado === 'propuesta' && e[0].autor.verificada === false && d.almacen.lotes.length === 1; }));
  ok('no hay botones de aprobar, rechazar ni revertir', !(await p.locator('#panel-conciliacion button').allInnerTexts()).some(t => /aprobar|rechazar|revertir/i.test(t)));
  // repetir el mismo archivo: nada cambia, no se crea otro lote y el botón lo dice
  await p.setInputFiles('#cs-importar', archivoTrabajado); await p.waitForTimeout(400); txt = await p.locator('#panel-conciliacion').innerText();
  ok('repetir el archivo: «No hay cambios que aplicar», sin casilla y con el botón desactivado', /No hay cambios que aplicar/.test(txt) && await p.locator('#cs-confirma').count() === 0 && await p.locator('#cs-aplicar').isDisabled() && /Nada que aplicar/.test(txt), txt.slice(-500));
  ok('repetir el archivo no registró otro lote', await p.evaluate(() => JSON.parse(localStorage.getItem('comercial_conciliacion_v1')).almacen.lotes.length === 1));
  await p.click('#cs-descartar'); await p.waitForTimeout(200);
  // archivo con solo decisiones: tampoco hay lote
  const soloDecisiones = [enc].concat(filas.slice(1).map(l => { const c = l.split(','); return c.map((x, i) => i === iAcc ? (/Tableta/.test(l) ? 'aprobar' : /Jarabe/.test(l) ? 'rechazar' : '') : x).join(','); }));
  await p.setInputFiles('#cs-importar', { name: 'decisiones.csv', mimeType: 'text/csv', buffer: Buffer.from(soloDecisiones.join('\r\n')) }); await p.waitForTimeout(400); txt = await p.locator('#panel-conciliacion').innerText();
  ok('solo aprobar/rechazar sin identidad: «requiere identidad verificada», nada que aplicar y ningún lote', /Válida, pero requiere identidad verificada/.test(txt) && /Nada que aplicar/.test(txt) && await p.locator('#cs-aplicar').isDisabled() && await p.evaluate(() => JSON.parse(localStorage.getItem('comercial_conciliacion_v1')).almacen.lotes.length === 1));
  await p.click('#cs-descartar'); await p.waitForTimeout(200);
  ok('el estado de Comercial y sus ventas no cambió (S.registros intacto, sin escrituras a la nube)', await p.evaluate(() => (window.__tablas || []).every(t => t === 'comercial_registros') && S.registros.length === 0));
  // aviso de «sin datos comerciales»: el Centro no lo muestra encima y explica que no necesita el CSV de Comercial
  { const q = await ir('?conciliacion=1'); await q.evaluate(() => cambiarVista('conciliacion')); await q.waitForTimeout(500);
    ok('sin datos de Comercial: el aviso «Todavía no hay datos comerciales» no tapa el Centro y se explica que no hace falta el CSV', await q.locator('#vacio').isHidden() && /No hace falta cargar un CSV de ventas/.test(await q.locator('#panel-conciliacion').innerText()));
    await q.evaluate(() => entrarDemo()); await q.waitForTimeout(800); await q.evaluate(() => cambiarVista('conciliacion')); await q.waitForTimeout(400); await q.click('#cs-cargar'); await q.waitForTimeout(300);
    ok('modo demostración: el mensaje explica por qué no lee ventas', /Modo demostración: el Centro no lee ventas de ejemplo/.test(await q.locator('#panel-conciliacion').innerText())); await q.close(); }
  // 390, 768 y 1280 px: tarjetas en móvil, tablas en escritorio, sin desbordes
  const carp = process.env.CAPTURAS || '';
  for (const w of [390, 768, 1280]) {
    await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(200); await p.setInputFiles('#cs-importar', archivoTrabajado); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { const vis = e => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden'; const tj = [...document.querySelectorAll('[data-cs-tarjeta]')].filter(vis), pj = [...document.querySelectorAll('[data-cs-fila-previa]')].filter(vis), tb = [...document.querySelectorAll('#panel-conciliacion table')].filter(vis);
      const dentro = e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; };
      return { tarjetas: tj.length, previas: pj.length, tablas: tb.length, tarjetasDentro: tj.concat(pj).every(dentro), sinCorte: tj.concat(pj).every(e => e.scrollWidth <= e.clientWidth + 1), desborde: document.documentElement.scrollWidth > innerWidth + 1, texto: Math.min(...[...document.querySelectorAll('#panel-conciliacion article, #panel-conciliacion td')].filter(vis).map(e => parseFloat(getComputedStyle(e).fontSize))) }; });
    if (w < 768) ok(`${w} px · bandeja y vista previa en tarjetas, sin tablas, dentro de la pantalla y sin texto cortado`, m.tarjetas === 3 && m.previas === 3 && m.tablas === 0 && m.tarjetasDentro && m.sinCorte && !m.desborde && m.texto >= 12, m);
    else ok(`${w} px · bandeja y vista previa en tablas (las tarjetas se ocultan) y sin desborde de página`, m.tablas === 2 && m.tarjetas === 0 && m.previas === 0 && !m.desborde, m);
    ok(`${w} px · «Aplicar» y «Descartar» miden al menos 44 px de alto`, await p.evaluate(() => ['cs-aplicar', 'cs-descartar'].every(i => { const e = document.getElementById(i); return !e || e.getBoundingClientRect().height >= 44 - 0.5; })));
    if (carp) { await p.screenshot({ path: `${carp}/sku_pantalla_${w}.png`, fullPage: true }); }
    await p.click('#cs-descartar'); await p.waitForTimeout(150); if (carp) await p.screenshot({ path: `${carp}/sku_bandeja_${w}.png`, fullPage: true });
  }
  ok('sin escrituras externas: ninguna petición que no sea GET en todo el recorrido', escrituras.length === 0, escrituras);
  ok('sin errores de página', !p.errs.length, p.errs);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
