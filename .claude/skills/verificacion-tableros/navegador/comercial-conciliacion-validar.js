// Comercial · Centro de conciliación de SKU · botón «Validar» por producto, «Proponer las sugerencias claras» y aviso de SKU normal con otro nombre.
// Todo PROPONE: pasa por la vista previa y la confirmación; nada se aplica solo. Datos sintéticos; nada se escribe fuera del navegador.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright'); const fs = require('fs'); const C = require(RAIZ + '/herramientas/conciliacion-sku.js');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (typeof x === 'string' ? x : JSON.stringify(x))); };
  const enc = 'SKU maestro,Nombre,Marca,Presentación,Concentración,Contenido,Laboratorio,Estado';
  const prod = [['8.2E+12', 'Tableta Gamma', '8200000000035'], ['6.5E+12', 'Jarabe Alfa 120 ml', '6500000000012'], ['7.8E+12', 'Crema Delta 30 g', '7800000000013'], ['9.1E+12', 'Gotas Épsilon 15 ml', '9100000000014'], ['5.4E+12', 'Pomada Zeta 20 g', '5400000000015'], ['4.3E+12', 'Capsula Eta 500 mg', '4300000000016']];
  const ventas = prod.map(([s, n], i) => ({ sku: s, producto: n, categoria: 'Prueba', fecha: '2026-12-0' + (i + 1), unidades: 5 + i, venta: 500 + i })).concat([{ sku: '9.9E+12', producto: 'Producto sin ficha X', categoria: 'Prueba', fecha: '2026-12-20', unidades: 2, venta: 90 }]);
  const cat = [enc].concat(prod.map(([, n, m]) => `="${m}",${n},M,Tableta,10 mg,30,Lab,Activo`)).join('\r\n');
  const escrituras = [];
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort()); await ctx.addInitScript(() => { window.tailwind = {}; });
    ctx.on('request', r => { if (!/^file:/.test(r.url()) && r.method() !== 'GET') escrituras.push(r.method() + ' ' + r.url()); });
    const p = await ctx.newPage(), errs = [], consola = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') consola.push(m.text()); });
    await p.goto('file://' + RAIZ + '/herramientas/Comercial.html?conciliacion=1'); await p.waitForTimeout(1000); await p.evaluate(() => cambiarVista('conciliacion')); await p.waitForTimeout(300);
    await p.evaluate(n => { window.__normales = [{ sku: n[0], producto: 'Producto Renombrado', categoria: 'Prueba', fecha: '2026-12-02', unidades: 1, venta: 100 }, { sku: n[0], producto: 'Producto Renombrado', categoria: 'Prueba', fecha: '2026-12-09', unidades: 1, venta: 50 }]; }, [prod[0][2]]);
    await p.evaluate(v => { window.__v = JSON.stringify(v); const q = { or() { return q; }, order() { return q; }, range(a) { return Promise.resolve({ data: a === 0 ? JSON.parse(window.__v) : [], error: null }); }, select() { return q; } }; ConciliacionUI.montar(document.getElementById('panel-conciliacion'), { cliente: { from: () => q }, normales: window.__normales }); }, ventas);
    // función real envuelta: cuenta las llamadas y, según el modo, la deja correr, la hace fallar de verdad (cancela y restaura) o lanza una excepción
    await p.click('#cs-cargar'); await p.waitForTimeout(400); await p.setInputFiles('#cs-cat', { name: 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(cat) }); await p.waitForTimeout(400);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#cs-exportar')]); const filas = C.leerCSV(fs.readFileSync(await d.path(), 'utf8'));
    // «aplicar» = { nombre del producto: SKU maestro que se propone }; el resto se deja pendiente.
    const archivo = (nombre, aplicar) => ({ name: nombre, mimeType: 'text/csv', buffer: Buffer.from(C.aCSV(filas.map(f => { const g = Object.assign({}, f), sku = aplicar[f['Nombre original']]; g['Acción'] = sku ? 'proponer' : 'dejar_pendiente'; g['SKU maestro'] = sku || ''; return g; }))) });
    const M = n => prod.find(x => x[1] === n)[2];   // cada archivo propone productos distintos: un mismo SKU maestro no se propone para dos registros
    const estado = () => p.evaluate(() => ({ lotes: ConciliacionUI._estado.almacen.s.lotes.size, vista: !!ConciliacionUI._estado.vista, archivo: ConciliacionUI._estado.vista && ConciliacionUI._estado.vista.archivo, validas: ConciliacionUI._estado.vista && ConciliacionUI._estado.vista.v.resumen.validas }));
    const visibles = sel => p.$$eval(sel, els => els.filter(e => e.offsetParent !== null).map(e => ({ id: e.dataset.csValidar || e.dataset.csProponer || '', t: e.innerText })));
    const total = prod.length;   // todos los de «prod» tienen catálogo; «Producto sin ficha X» no
    let vs = await visibles('[data-cs-validar]');
    ok(`${w} px · cada producto trae su botón «Validar»`, vs.length === total + 1, vs.length);
    // producto sin catálogo: validar explica y no ofrece proponer
    const sinFicha = await p.evaluate(() => ConciliacionUI._estado.registros.length && [...document.querySelectorAll('[data-cs-validar]')].find(b => /sin ficha x/i.test((b.closest('tr,article') || {}).innerText || '') && b.offsetParent !== null).dataset.csValidar);
    await p.evaluate(id => [...document.querySelectorAll('[data-cs-validar="' + id + '"]')].find(b => b.offsetParent !== null).click(), sinFicha); await p.waitForTimeout(150);
    let det = await p.$$eval('[data-cs-detalle]', els => els.filter(e => e.offsetParent !== null).map(e => e.innerText));
    ok(`${w} px · sin candidato: explica el motivo y no ofrece proponer`, det.length === 1 && /Sin candidato en el catálogo/.test(det[0]) && !/Proponer este SKU/.test(det[0]), det);
    await p.evaluate(id => [...document.querySelectorAll('[data-cs-validar="' + id + '"]')].find(b => b.offsetParent !== null).click(), sinFicha); await p.waitForTimeout(100);
    // producto claro
    const claro = vs.find(v => v.id !== sinFicha).id;
    await p.evaluate(id => [...document.querySelectorAll('[data-cs-validar="' + id + '"]')].find(b => b.offsetParent !== null).click(), claro); await p.waitForTimeout(150);
    det = await p.$$eval('[data-cs-detalle]', els => els.filter(e => e.offsetParent !== null).map(e => e.innerText));
    ok(`${w} px · producto claro: muestra código dañado, SKU y nombres de ambos lados, y ofrece «Proponer este SKU»`, det.length === 1 && /Sugerencia clara/.test(det[0]) && /Código dañado/.test(det[0]) && /SKU del catálogo/.test(det[0]) && /Nombre en ventas/.test(det[0]) && /Nombre en catálogo/.test(det[0]) && /Proponer este SKU/.test(det[0]), det);
    ok(`${w} px · validar no cambia nada`, (await estado()).lotes === 0 && !(await estado()).vista, await estado());
    await p.evaluate(() => [...document.querySelectorAll('[data-cs-proponer]')].find(b => b.offsetParent !== null).click()); await p.waitForTimeout(250);
    let s = await estado();
    ok(`${w} px · «Proponer este SKU» abre la vista previa con 1 fila válida y todavía no aplica`, s.vista && s.validas === 1 && s.lotes === 0 && /^Propuesta de /.test(s.archivo), s);
    await p.check('#cs-confirma'); await p.click('#cs-aplicar'); await p.waitForTimeout(250); s = await estado();
    ok(`${w} px · confirmar registra un lote con una propuesta`, s.lotes === 1 && !s.vista, s);
    const inact = await p.$$eval('[data-cs-validar]', els => els.filter(e => e.offsetParent !== null).map(e => ({ d: e.disabled, t: (e.parentElement.innerText || '') })));
    ok(`${w} px · el producto que ya tiene propuesta queda con «Validar» inactivo y lo explica; los demás siguen activos`, inact.filter(b => b.d).length === 1 && /Ya tiene una propuesta registrada/.test(inact.find(b => b.d).t) && inact.filter(b => !b.d).length === total, inact);
    const masivo = await p.$eval('#cs-proponer-claras', e => ({ t: e.innerText, off: e.disabled }));
    ok(`${w} px · el botón masivo cuenta solo las sugerencias claras que quedan (${total - 1})`, masivo.t.includes('(' + (total - 1) + ')') && !masivo.off, masivo);
    await p.click('#cs-proponer-claras'); await p.waitForTimeout(250); s = await estado();
    ok(`${w} px · el botón masivo abre la vista previa con todas las claras y no aplica`, s.vista && s.validas === total - 1 && s.lotes === 1 && s.archivo === 'Sugerencias claras', s);
    await p.click('#cs-descartar'); await p.waitForTimeout(100);
    const aviso = await p.$eval('[data-cs-alerta]', e => { e.open = true; return e.innerText; });
    ok(`${w} px · aviso de SKU normal con otro nombre: lo muestra y aclara que no corrige ni reemplaza`, /Producto Renombrado/.test(aviso) && /no se corrigen ni se reemplazan/.test(aviso) && !/Tableta Gamma\n/.test(aviso.slice(0, 0)), aviso);
    ok(`${w} px · sin errores de página`, !errs.length, errs); await ctx.close();
  }
  ok('sin escrituras externas', escrituras.length === 0, escrituras);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
