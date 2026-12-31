// Comercial · Centro de conciliación de SKU (pantalla). Apagado por omisión; con la bandera lee, sugiere, exporta, importa con vista previa y NO toca ventas. Datos sintéticos.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (typeof x === 'string' ? x : JSON.stringify(x))); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  await ctx.addInitScript(() => { window.tailwind = {}; });
  const ir = async q => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('file://' + RAIZ + '/herramientas/Comercial.html' + q); await p.waitForTimeout(1200); return p; };
  // 1) Sin bandera: Comercial queda como estaba
  let p = await ir('');
  ok('sin bandera: no hay botón de conciliación y la vista no se abre', (await p.locator('#btn-conciliacion').isHidden()) && await p.evaluate(() => { cambiarVista('conciliacion'); return document.getElementById('panel-conciliacion').classList.contains('hidden') || !document.getElementById('panel-conciliacion').innerHTML.trim(); }));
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
  const C = await p.evaluate(() => 0); const filas = require('fs').readFileSync(await d.path(), 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/);
  const enc = filas[0], idx = enc.split(','), iAcc = idx.indexOf('Acción'), nuevo = [enc].concat(filas.slice(1).map(l => { const c = l.split(','); return c.map((x, i) => i === iAcc ? (/Tableta/.test(l) ? 'aprobar' : '') : x).join(','); }));
  await p.setInputFiles('#cs-importar', { name: 'trabajado.csv', mimeType: 'text/csv', buffer: Buffer.from(nuevo.join('\r\n')) }); await p.waitForTimeout(400); txt = await p.locator('#panel-conciliacion').innerText();
  ok('vista previa: cuenta válidas, inválidas y bloqueadas y dice que todavía no se cambió nada', /todavía no se cambió nada/.test(txt) && /válidas/.test(txt) && /inválidas/.test(txt) && /bloqueadas/.test(txt), txt.slice(-600));
  ok('la vista previa no cambió nada (sin propuestas guardadas)', await p.evaluate(() => !localStorage.getItem('comercial_conciliacion_v1') || JSON.parse(localStorage.getItem('comercial_conciliacion_v1')).almacen.equivalencias.length === 0));
  await p.click('#cs-aplicar'); await p.waitForTimeout(300); txt = await p.locator('#panel-conciliacion').innerText();
  ok('sin marcar la confirmación no se aplica', /Marca la confirmación/.test(txt));
  await p.check('#cs-confirma'); await p.click('#cs-aplicar'); await p.waitForTimeout(400); txt = await p.locator('#panel-conciliacion').innerText();
  ok('«aprobar» sin identidad verificada no se aplica: queda registrado como sin permiso y no hay equivalencias activas', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('comercial_conciliacion_v1')); return !d || d.almacen.equivalencias.filter(e => e.estado === 'activa').length === 0; }) && !/Corregidos\s*\n?\s*[1-9]/.test(txt.replace(/\n/g, ' ')));
  ok('el estado de Comercial y sus ventas no cambió (S.registros intacto, sin escrituras a la nube)', await p.evaluate(() => (window.__tablas || []).every(t => t === 'comercial_registros') && S.registros.length === 0));
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(300);
  ok('a 390 px la página no se desplaza horizontalmente (la tabla se desplaza dentro de su caja)', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
  ok('sin errores de página', !p.errs.length, p.errs);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
