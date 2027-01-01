// Comercial · Centro de conciliación de SKU · «Descargar errores» de la vista previa (paso 6 del flujo de Comercial).
// Casos: el botón solo aparece si hay filas que no se aplicarán; el archivo trae cada una con su motivo; los ceros iniciales se conservan como texto; no cambia nada en el almacén.
// Datos sintéticos; nada se escribe fuera del navegador.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright'); const fs = require('fs'); const C = require(RAIZ + '/herramientas/conciliacion-sku.js');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (typeof x === 'string' ? x : JSON.stringify(x))); };
  const enc = 'SKU maestro,Nombre,Marca,Presentación,Concentración,Contenido,Laboratorio,Estado';
  const prod = [['8.2E+12', 'Tableta Gamma', '8200000000035'], ['6.5E+12', 'Jarabe Alfa 120 ml', '6500000000012'], ['7.8E+12', 'Crema Delta 30 g', '7800000000013'], ['9.1E+12', 'Gotas Épsilon 15 ml', '9100000000014'], ['5.4E+12', 'Pomada Zeta 20 g', '5400000000015'], ['4.3E+12', 'Capsula Eta 500 mg', '4300000000016']];
  const ventas = prod.map(([s, n], i) => ({ sku: s, producto: n, categoria: 'Prueba', fecha: '2026-12-0' + (i + 1), unidades: 5 + i, venta: 500 + i }));
  const cat = [enc].concat(prod.map(([, n, m]) => `="${m}",${n},M,Tableta,10 mg,30,Lab,Activo`)).join('\r\n');
  const escrituras = [];
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort()); await ctx.addInitScript(() => { window.tailwind = {}; });
    ctx.on('request', r => { if (!/^file:/.test(r.url()) && r.method() !== 'GET') escrituras.push(r.method() + ' ' + r.url()); });
    const p = await ctx.newPage(), errs = [], consola = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') consola.push(m.text()); });
    await p.goto('file://' + RAIZ + '/herramientas/Comercial.html?conciliacion=1'); await p.waitForTimeout(1000); await p.evaluate(() => cambiarVista('conciliacion')); await p.waitForTimeout(300);
    await p.evaluate(v => { window.__v = JSON.stringify(v); const q = { or() { return q; }, order() { return q; }, range(a) { return Promise.resolve({ data: a === 0 ? JSON.parse(window.__v) : [], error: null }); }, select() { return q; } }; ConciliacionUI.montar(document.getElementById('panel-conciliacion'), { cliente: { from: () => q } }); }, ventas);
    // función real envuelta: cuenta las llamadas y, según el modo, la deja correr, la hace fallar de verdad (cancela y restaura) o lanza una excepción
    await p.click('#cs-cargar'); await p.waitForTimeout(400); await p.setInputFiles('#cs-cat', { name: 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(cat) }); await p.waitForTimeout(400);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#cs-exportar')]); const filas = C.leerCSV(fs.readFileSync(await d.path(), 'utf8'));
    // «aplicar» = { nombre del producto: SKU maestro que se propone }; el resto se deja pendiente.
    const archivo = (nombre, aplicar) => ({ name: nombre, mimeType: 'text/csv', buffer: Buffer.from(C.aCSV(filas.map(f => { const g = Object.assign({}, f), sku = aplicar[f['Nombre original']]; g['Acción'] = sku ? 'proponer' : 'dejar_pendiente'; g['SKU maestro'] = sku || ''; return g; }))) });
    const M = n => prod.find(x => x[1] === n)[2];   // cada archivo propone productos distintos: un mismo SKU maestro no se propone para dos registros
    const estado = () => p.evaluate(() => ({ lotes: ConciliacionUI._estado.almacen.s.lotes.size, boton: !!document.getElementById('cs-errores') }));
    const importar = async (nombre, aplicar, extra) => { await p.setInputFiles('#cs-importar', archivo(nombre, aplicar, extra)); await p.waitForTimeout(300); };
    // archivo con 1 fila válida, 1 fila con ID inexistente y 1 «aprobar» (requiere identidad) con SKU maestro que empieza en cero
    const lista = filas.map(f => Object.assign({}, f)); const mal = Object.assign({}, lista[0]); mal['ID registro'] = 'cr_noexiste'; mal['Acción'] = 'proponer'; mal['SKU maestro'] = '0082000000011';
    const bueno = lista.find(f => f['Nombre original'] === 'Tableta Gamma'); bueno['Acción'] = 'proponer'; bueno['SKU maestro'] = M('Tableta Gamma');
    const apr = lista.find(f => f['Nombre original'] === 'Jarabe Alfa 120 ml'); apr['Acción'] = 'aprobar'; apr['SKU maestro'] = '06500000000012';
    lista.forEach(f => { if (f !== bueno && f !== apr) f['Acción'] = 'dejar_pendiente'; });
    await p.setInputFiles('#cs-importar', { name: 'con_errores.csv', mimeType: 'text/csv', buffer: Buffer.from(C.aCSV(lista.concat([mal]))) }); await p.waitForTimeout(300);
    let s = await estado();
    ok(`${w} px · con filas que no se aplicarán aparece «Descargar errores»`, s.boton, s);
    const [d2] = await Promise.all([p.waitForEvent('download'), p.click('#cs-errores')]); const txt = fs.readFileSync(await d2.path(), 'utf8'), rep = C.leerCSV(txt);
    ok(`${w} px · el archivo trae solo las filas con problema (ID inexistente y decisión sin identidad) con su motivo`, rep.length === 2 && rep.every(r => r['Motivo'] && r['Resultado']) && rep.some(r => r['ID registro'] === 'cr_noexiste') && /identidad verificada/.test(txt), rep);
    ok(`${w} px · los ceros iniciales del SKU maestro se conservan como texto`, /0082000000011/.test(txt) && /06500000000012/.test(txt), txt.slice(0, 400));
    ok(`${w} px · ni el botón ni la descarga cambian el almacén`, (await estado()).lotes === 0, await estado());
    await p.click('#cs-descartar'); await p.waitForTimeout(100);
    await importar('solo_validas.csv', { 'Tableta Gamma': M('Tableta Gamma') });
    s = await estado(); ok(`${w} px · sin filas problemáticas no aparece «Descargar errores»`, !s.boton, s);
    ok(`${w} px · sin errores de página`, !errs.length, errs); await ctx.close();
  }
  ok('sin escrituras externas', escrituras.length === 0, escrituras);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
