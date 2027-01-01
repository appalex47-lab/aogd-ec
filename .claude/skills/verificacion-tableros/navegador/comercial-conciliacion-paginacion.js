// Comercial · Centro de conciliación de SKU · paginación de la vista previa con un archivo grande (más de 200 filas) en 390, 768 y 1280 px.
// Datos sintéticos; no se confirma ningún lote ni se escribe nada fuera del navegador. Los conteos esperados se calculan aquí con el escenario construido, no están en el código de la pantalla.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright'); const fs = require('fs'); const C = require(RAIZ + '/herramientas/conciliacion-sku.js');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (typeof x === 'string' ? x : JSON.stringify(x))); };
  const enc = 'SKU maestro,Nombre,Marca,Presentación,Concentración,Contenido,Laboratorio,Estado', N = 260, nom = i => `Producto Vol ${String(i).padStart(4, '0')}`, sku = i => '8200000' + String(i).padStart(6, '0');
  const ventas = Array.from({ length: N }, (_, i) => ({ sku: i % 10 === 8 ? '7.50111E+12' : '8.2E+12', producto: nom(i), categoria: 'Prueba', fecha: '2026-12-' + String(1 + i % 28).padStart(2, '0'), unidades: 1 + (i % 5), venta: 100 + i }));
  const cat = [enc].concat(Array.from({ length: N }, (_, i) => `="${sku(i)}",${nom(i)},M,Tableta,10 mg,30,Lab,Activo`)).concat(['="7501109930555",Producto excluido de prueba,,,,,,Activo']).join('\r\n');
  const escrituras = [];
  for (const [w, h] of [[390, 844], [768, 1024], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort()); await ctx.addInitScript(() => { window.tailwind = {}; }); ctx.on('request', r => { if (!/^file:/.test(r.url()) && r.method() !== 'GET') escrituras.push(r.method() + ' ' + r.url()); });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + RAIZ + '/herramientas/Comercial.html?conciliacion=1'); await p.waitForTimeout(1000); await p.evaluate(() => cambiarVista('conciliacion')); await p.waitForTimeout(300);
    await p.evaluate(v => { window.__v = JSON.stringify(v); const q = { or() { return q; }, order() { return q; }, range(a) { return Promise.resolve({ data: a === 0 ? JSON.parse(window.__v) : [], error: null }); }, select() { return q; } }; ConciliacionUI.montar(document.getElementById('panel-conciliacion'), { cliente: { from: () => q } }); }, ventas);
    await p.click('#cs-cargar'); await p.waitForTimeout(500); await p.setInputFiles('#cs-cat', { name: 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(cat) }); await p.waitForTimeout(500);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#cs-exportar')]); const fil = C.leerCSV(fs.readFileSync(await d.path(), 'utf8'));
    // Escenario: por índice i del producto → acción y resultado esperado
    const esperado = new Map();   // fila del archivo → etiqueta esperada
    fil.forEach(f => { const i = +/(\d{4})$/.exec(f['Nombre original'])[1], k = i % 10; if (k < 4) { f['Acción'] = 'proponer'; f['SKU maestro'] = sku(i); f._e = 'Válida y aplicable'; } else if (k < 6) { f['Acción'] = 'dejar_pendiente'; f._e = 'Válida, sin cambios (se deja pendiente)'; } else if (k === 6) { f['Acción'] = 'proponer'; f['SKU maestro'] = '8299999999999'; f._e = 'Inválida'; } else if (k === 7) { f['Acción'] = 'proponer'; f['SKU maestro'] = sku(0); f._e = 'Inválida'; } else if (k === 8) { f['Acción'] = 'proponer'; f['SKU maestro'] = sku(i); f._e = 'Bloqueada por Regulatorio'; } else { f['Acción'] = 'rechazar'; f['SKU maestro'] = sku(i); f._e = 'Válida, pero requiere identidad verificada'; } });
    // dos filas duplicadas a propósito (una aplicable y una «dejar pendiente»): el original y la copia deben quedar inválidos
    const aplicable = fil.find(f => f._e === 'Válida y aplicable'), pend = fil.find(f => f._e === 'Válida, sin cambios (se deja pendiente)'); const copias = [aplicable, pend].map(f => Object.assign({}, f)); aplicable._e = pend._e = 'Inválida'; copias.forEach(f => { f._e = 'Inválida'; });
    const todas = fil.concat(copias); todas.forEach((f, i) => esperado.set(i + 2, f._e)); const filasCSV = todas.map(f => { const g = Object.assign({}, f); delete g._e; return g; });
    const total = {}; esperado.forEach(e => { total[e] = (total[e] || 0) + 1; });
    const t0 = Date.now(); await p.setInputFiles('#cs-importar', { name: 'volumen.csv', mimeType: 'text/csv', buffer: Buffer.from(C.aCSV(filasCSV)) }); await p.waitForSelector('#cs-previa-filas', { timeout: 20000 }); const ms = Date.now() - t0;
    ok(`${w} px · el archivo trae ${todas.length} filas (más de 200) y la vista previa tarda menos de 3 s`, todas.length > 250 && ms < 3000, { filas: todas.length, ms });
    const contadores = await p.evaluate(() => [...document.querySelectorAll('[aria-label="Qué pasará al confirmar"] > div > div')].map(e => e.innerText.replace(/\n+/g, ' ')));
    const num = re => { const x = contadores.find(c => re.test(c)); return x ? +x.split(' ')[0].replace(/,/g, '') : null; };
    const cuenta = { ap: num(/se aplicarán/), sin: num(/sin cambios/), inv: num(/inválidas/), blq: num(/bloqueadas/), ident: num(/identidad/) };
    ok(`${w} px · los conteos generales coinciden con el escenario construido (suman ${todas.length})`, cuenta.ap === total['Válida y aplicable'] && cuenta.sin === total['Válida, sin cambios (se deja pendiente)'] && cuenta.inv === total['Inválida'] && cuenta.blq === total['Bloqueada por Regulatorio'] && cuenta.ident === total['Válida, pero requiere identidad verificada'] && cuenta.ap + cuenta.sin + cuenta.inv + cuenta.blq + cuenta.ident === todas.length, { cuenta, total });
    // recorrer todas las páginas
    const leer = () => p.evaluate(() => { const vis = e => e.offsetParent !== null; const t = [...document.querySelectorAll('#cs-previa-filas table')].find(vis); const filas = t ? [...t.querySelectorAll('tbody tr')].map(tr => ({ fila: +tr.children[0].firstChild.textContent.trim(), e: (tr.querySelector('span.inline-block.rounded-lg') || {}).textContent, ap: tr.hasAttribute('data-cs-aplicable') })) : [...document.querySelectorAll('#cs-previa-filas [data-cs-fila-previa]')].filter(vis).map(a => ({ fila: +/Fila (\d+)/.exec(a.textContent)[1], e: (a.querySelector('span.rounded-lg') || {}).textContent, ap: a.hasAttribute('data-cs-aplicable') })); const st = [...document.querySelectorAll('#cs-previa-filas [role=status]')].map(e => e.innerText); return { filas, st, ant: [...document.querySelectorAll('[data-cs-pag=ant]')].map(x => x.disabled), sig: [...document.querySelectorAll('[data-cs-pag=sig]')].map(x => x.disabled) }; });
    const vistas = new Map(), orden = []; let pag = 1, primera = null, ultima = null, tamPag = []; const paginas = Math.ceil(todas.length / 50);
    await p.check('#cs-confirma');   // la marca debe sobrevivir a la navegación
    for (;;) { const r = await leer(); if (pag === 1) primera = r; tamPag.push(r.filas.length); r.filas.forEach(f => { if (vistas.has(f.fila)) vistas.set(f.fila, 'DUP'); else vistas.set(f.fila, f); orden.push(f.fila); }); ultima = r; if (r.sig[0]) break; await p.click('[data-cs-pag=sig] >> nth=0'); pag++; await p.waitForTimeout(80); }
    ok(`${w} px · se recorren ${paginas} páginas y se pueden consultar los ${todas.length} registros`, pag === paginas && vistas.size === todas.length, { pag, paginas, vistas: vistas.size });
    ok(`${w} px · ningún registro desaparece ni se duplica al cambiar de página (filas únicas, de la 2 a la ${todas.length + 1})`, ![...vistas.values()].includes('DUP') && Math.min(...orden) === 2 && Math.max(...orden) === todas.length + 1 && orden.length === todas.length, { orden: orden.length });
    ok(`${w} px · las páginas traen 50 registros y la última trae el resto (${todas.length % 50 || 50})`, tamPag.slice(0, -1).every(x => x === 50) && tamPag[tamPag.length - 1] === (todas.length % 50 || 50), tamPag);
    const por = {}; let mal = 0, apMarcadas = 0; vistas.forEach((f, fila) => { por[f.e] = (por[f.e] || 0) + 1; if (f.e !== esperado.get(fila)) mal++; if (f.ap) apMarcadas++; });
    ok(`${w} px · cada registro conserva su clasificación (aplicable, sin cambios, inválido, bloqueado, identidad, duplicados) y los totales por etiqueta suman ${todas.length}`, mal === 0 && Object.entries(total).every(([k, v]) => por[k] === v), { mal, por, total });
    ok(`${w} px · las filas aplicables quedan resaltadas en todas las páginas (${total['Válida y aplicable']})`, apMarcadas === total['Válida y aplicable'], apMarcadas);
    ok(`${w} px · «Anterior» está desactivado en la primera página y «Siguiente» en la última; hay controles arriba y abajo`, primera.ant.every(x => x) && !primera.sig.some(x => x) && ultima.sig.every(x => x) && !ultima.ant.some(x => x) && primera.st.length === 2 && /Página 1 de 6 · registros 1–50 de 262/.test(primera.st[0]), { st: primera.st });
    const marca = await p.evaluate(() => document.getElementById('cs-confirma').checked); ok(`${w} px · la casilla de confirmación sigue marcada tras recorrer las páginas`, marca);
    await p.selectOption('[data-cs-pag-ir] >> nth=0', '3'); await p.waitForTimeout(80); const r3 = await leer(); ok(`${w} px · «Ir a la página» lleva a la página 3 (registros 101–150)`, /Página 3 de 6 · registros 101–150/.test(r3.st[0]) && r3.filas[0].fila === 102, r3.st);
    ok(`${w} px · tras navegar siguen los conteos generales y el botón dice cuántas filas se aplicarán`, await p.evaluate(() => /Aplicar \d+ filas/.test(document.getElementById('cs-aplicar').textContent) && document.querySelectorAll('[aria-label="Qué pasará al confirmar"] > div > div').length === 5));
    // confirmación bloqueada hasta marcar la casilla (se desmarca y se intenta aplicar: no debe registrar nada)
    await p.uncheck('#cs-confirma'); await p.click('#cs-aplicar'); await p.waitForTimeout(250);
    const post = await p.evaluate(() => ({ msg: (document.body.innerText.match(/Marca la confirmación[^\n]*/) || [''])[0], lotes: JSON.parse(localStorage.getItem('comercial_conciliacion_v1') || '{}').almacen && JSON.parse(localStorage.getItem('comercial_conciliacion_v1')).almacen.lotes.length }));
    ok(`${w} px · sin la casilla marcada no se aplica nada («Marca la confirmación…») y no se registra ningún lote`, /Marca la confirmación/.test(post.msg) && !post.lotes, post);
    ok(`${w} px · sin desplazamiento horizontal de la página`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    ok(`${w} px · sin errores de página`, !errs.length, errs); await ctx.close();
  }
  ok('sin escrituras externas', escrituras.length === 0, escrituras);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
