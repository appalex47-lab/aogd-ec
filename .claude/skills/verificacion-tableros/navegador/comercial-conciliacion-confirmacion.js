// Comercial · Centro de conciliación de SKU · la casilla de confirmación vale para un solo intento (hallazgo M-2 de la revisión independiente).
// Casos: aplicación correcta, rechazo real (la función de aplicar cancela el lote y restaura), excepción, reintento tras un fallo, doble clic, cambio de archivo tras confirmar y confirmación nueva obligatoria.
// Datos sintéticos; la función real de aplicar se envuelve para contarla y forzar el fallo (la lógica de conciliación no se toca). Nada se escribe fuera del navegador.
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
    await p.evaluate(() => { const orig = ConciliacionSku.confirmarImportacion; window.__n = 0; window.__modo = 'real'; ConciliacionSku.confirmarImportacion = function (v, c) { window.__n++; if (window.__modo === 'rechazo') return orig.call(this, v, Object.assign({}, c, { fallaEn: 1 })); if (window.__modo === 'excepcion') throw new Error('error simulado'); return orig.call(this, v, c); }; });
    await p.click('#cs-cargar'); await p.waitForTimeout(400); await p.setInputFiles('#cs-cat', { name: 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(cat) }); await p.waitForTimeout(400);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#cs-exportar')]); const filas = C.leerCSV(fs.readFileSync(await d.path(), 'utf8'));
    // «aplicar» = { nombre del producto: SKU maestro que se propone }; el resto se deja pendiente.
    const archivo = (nombre, aplicar) => ({ name: nombre, mimeType: 'text/csv', buffer: Buffer.from(C.aCSV(filas.map(f => { const g = Object.assign({}, f), sku = aplicar[f['Nombre original']]; g['Acción'] = sku ? 'proponer' : 'dejar_pendiente'; g['SKU maestro'] = sku || ''; return g; }))) });
    const M = n => prod.find(x => x[1] === n)[2];   // cada archivo propone productos distintos: un mismo SKU maestro no se propone para dos registros
    const estado = () => p.evaluate(() => ({ n: window.__n, lotes: ConciliacionUI._estado.almacen.s.lotes.size, marcada: !!(ConciliacionUI._estado.vista && ConciliacionUI._estado.vista.marcada), hayCasilla: !!document.getElementById('cs-confirma'), casilla: !!(document.getElementById('cs-confirma') || {}).checked, hayBoton: !!document.getElementById('cs-aplicar'), msg: ConciliacionUI._estado.msg }));
    const importar = async (nombre, aplicar) => { await p.setInputFiles('#cs-importar', archivo(nombre, aplicar)); await p.waitForTimeout(300); if (process.env.DEPURAR) console.log(nombre, await p.evaluate(() => [...document.querySelectorAll('[aria-label="Qué pasará al confirmar"] > div > div')].map(e => e.innerText.replace(/\n+/g, ' ')).join(' ; ') + ' ## ' + ConciliacionUI._estado.msg)); await p.waitForSelector('#cs-confirma', { timeout: 5000 }); };
    const modo = m => p.evaluate(m => { window.__modo = m; }, m);
    const marcarYAplicar = async () => { await p.check('#cs-confirma'); await p.click('#cs-aplicar'); await p.waitForTimeout(150); };

    // 7. sin marcar no se llama a la función de aplicar
    await importar('trabajado.csv', { 'Tableta Gamma': M('Tableta Gamma'), 'Jarabe Alfa 120 ml': M('Jarabe Alfa 120 ml') }); let s = await estado();
    ok(`${w} px · la vista previa trae aplicables y la casilla empieza desmarcada`, s.hayCasilla && !s.casilla && !s.marcada && s.hayBoton, s);
    await p.click('#cs-aplicar'); await p.waitForTimeout(100); s = await estado();
    ok(`${w} px · sin marcar la casilla no se llama a aplicar y se pide la confirmación`, s.n === 0 && s.lotes === 0 && /Marca la confirmación/.test(s.msg), s);

    // 2. rechazo real: la función cancela el lote completo y restaura; la casilla debe quedar desmarcada
    await modo('rechazo'); await marcarYAplicar(); s = await estado();
    ok(`${w} px · rechazo: se intentó una vez, no se registró ningún lote y se explica el motivo (sin aparentar éxito)`, s.n === 1 && s.lotes === 0 && /Se canceló el lote completo/.test(s.msg) && !/Lote lote_/.test(s.msg), s);
    ok(`${w} px · rechazo: la casilla queda desmarcada (en pantalla y en el estado) y la vista previa sigue ahí para reintentar`, s.hayCasilla && !s.casilla && !s.marcada && s.hayBoton, s);
    ok(`${w} px · rechazo: el mensaje dice cómo reintentar (marcar la confirmación otra vez)`, /marca la confirmación otra vez/.test(s.msg), s.msg);
    // 7. un nuevo intento sin volver a marcar no llama a aplicar
    await p.click('#cs-aplicar'); await p.waitForTimeout(100); s = await estado();
    ok(`${w} px · tras un rechazo, aplicar sin confirmar de nuevo no llama a aplicar (sigue en 1 intento) y pide confirmación`, s.n === 1 && s.lotes === 0 && /Marca la confirmación/.test(s.msg), s);

    // 3. excepción: se muestra (no se oculta), se registra en consola y la casilla se limpia
    await modo('excepcion'); const antesC = consola.length; await marcarYAplicar(); s = await estado();
    ok(`${w} px · excepción: se muestra un mensaje de error inesperado (con el detalle) y no se registra ningún lote`, s.n === 2 && s.lotes === 0 && /error inesperado \(error simulado\)/.test(s.msg), s);
    ok(`${w} px · excepción: la casilla queda desmarcada y la excepción queda en la consola (no se traga)`, s.hayCasilla && !s.casilla && !s.marcada && consola.length > antesC, { s, consola });
    await p.click('#cs-aplicar'); await p.waitForTimeout(100); s = await estado();
    ok(`${w} px · tras una excepción, aplicar sin confirmar de nuevo no llama a aplicar (sigue en 2 intentos)`, s.n === 2 && s.lotes === 0, s);

    // 4. reintento después de un fallo, con confirmación nueva
    await modo('real'); await marcarYAplicar(); s = await estado();
    ok(`${w} px · reintento tras el fallo con confirmación nueva: se registra un solo lote y la vista previa se cierra`, s.n === 3 && s.lotes === 1 && /Lote lote_/.test(s.msg) && !s.hayCasilla && !s.hayBoton, s);

    // 1/5. éxito y doble clic: dos clics seguidos solo aplican una vez
    await importar('segundo.csv', { 'Crema Delta 30 g': M('Crema Delta 30 g') }); await p.check('#cs-confirma'); await p.dblclick('#cs-aplicar'); await p.waitForTimeout(200); s = await estado();
    ok(`${w} px · doble clic con la casilla marcada: se aplica una sola vez (un lote más, una llamada más)`, s.n === 4 && s.lotes === 2 && !s.hayBoton, s);
    // doble clic en el mismo instante (dos clics en la misma tarea) con un rechazo: la segunda no reutiliza la confirmación
    await importar('tercero.csv', { 'Gotas Épsilon 15 ml': M('Gotas Épsilon 15 ml') }); await modo('rechazo'); await p.check('#cs-confirma');
    await p.evaluate(() => { const bt = document.getElementById('cs-aplicar'); bt.click(); bt.click(); }); await p.waitForTimeout(150); s = await estado();
    ok(`${w} px · dos clics en el mismo instante con un rechazo: una sola llamada, sin lote, casilla desmarcada`, s.n === 5 && s.lotes === 2 && s.hayCasilla && !s.casilla && !s.marcada, s);

    // 6. cambio de lote después de confirmar: marcar y luego importar otro archivo no arrastra la confirmación
    await modo('real'); await p.check('#cs-confirma'); s = await estado();
    ok(`${w} px · la casilla marcada se guarda en el estado de esta vista previa`, s.marcada && s.casilla, s);
    await importar('cuarto.csv', { 'Pomada Zeta 20 g': M('Pomada Zeta 20 g') }); s = await estado();
    ok(`${w} px · al importar otro archivo después de marcar, la casilla del archivo nuevo empieza desmarcada`, s.hayCasilla && !s.casilla && !s.marcada && s.n === 5, s);
    await p.check('#cs-confirma'); await p.click('#cs-descartar'); await p.waitForTimeout(100); await importar('quinto.csv', { 'Capsula Eta 500 mg': M('Capsula Eta 500 mg') }); s = await estado();
    ok(`${w} px · descartar una vista previa marcada y abrir otra tampoco arrastra la confirmación`, s.hayCasilla && !s.casilla && !s.marcada && s.n === 5, s);

    ok(`${w} px · sin errores de página ni escrituras externas`, !errs.length, errs); await ctx.close();
  }
  ok('sin escrituras externas', escrituras.length === 0, escrituras);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
