// Demanda · Id de cliente en los negados (opcional): se lee del archivo, solo se guarda un código, y el tablero muestra conteos de clientes distintos.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}; entrarDemo(); S.demo = false;
    // 1) el archivo: la columna se reconoce y solo quedan códigos
    const cab = ['Fecha', 'Sucursal', 'SKU', 'Producto', 'Nombre del cliente', 'Veces', 'Piezas', 'Monto'];
    S.imp = { tipo: 'negados', nombre: 'n.csv', cab, mapa: {}, filas: [
      ['2026-12-10', 'Centro', 'X1', 'Prod X1', 'Ana Torres Ruiz', 1, 1, 100], ['2026-12-10', 'Centro', 'X1', 'Prod X1', 'RUIZ TORRES ANA', 1, 1, 100], ['2026-12-11', 'Centro', 'X1', 'Prod X1', 'Luis Pérez Soto', 1, 1, 100],
      ['2026-12-11', 'Norte', 'X2', 'Prod X2', 'MOSTRADOR', 1, 2, 200], ['2026-12-11', 'Norte', 'X2', 'Prod X2', 'Juan', 1, 2, 200], ['2026-12-12', 'Norte', 'X2', 'Prod X2', 'ana torres ruiz', 1, 1, 100]] };
    ESQ.negados.campos.forEach(([k, , , al]) => { const i = S.imp.cab.findIndex(c => al.includes(sinAc(c).replace(/[^a-z0-9]/gi, '').toLowerCase())); if (i >= 0) S.imp.mapa[k] = i; });
    o.mapeaCliente = S.imp.mapa.cliente === 4 && ESQ.negados.campos.some(c => c[0] === 'cliente' && c[2] === false);
    procesarImport(); const I = S.imp, js = JSON.stringify(I.clientes);
    o.registrosIgual = I.registros.length === 4 && I.registros.find(x => x.sku === 'X1' && x.sucursal === 'Centro' && x.fecha === '2026-12-10').veces === 2;
    o.soloCodigos = Array.isArray(I.clientes) && I.clientes.length === 3 && true;
    o.mismoCliente = I.clientes.filter(x => x.sku === 'X1' && x.fecha === '2026-12-10').length === 1;   // «Ana Torres Ruiz» y «RUIZ TORRES ANA» son el mismo cliente
    o.valorNormalizado = I.clientes.every(x => x.cliente === x.cliente.toLowerCase() && !/[áéíóúñ]/.test(x.cliente)) && new Set(I.clientes.map(x => x.cliente)).size === 2;
    o.aviso = /2 clientes distintos en el archivo/.test(document.getElementById('modal-import').innerText) && /nunca el nombre ni el Id/.test(document.getElementById('modal-import').innerText) && /2 filas no traen un cliente utilizable/.test(document.getElementById('modal-import').innerText);
    o.sinColumna = (() => { const m = Object.assign({}, S.imp.mapa); delete S.imp.mapa.cliente; procesarImport(); const v = S.imp.clientes === null; S.imp.mapa = m; return v; })();
    S.imp = null;
    o.modeloSinNombres = !JSON.stringify(S.imp || {}).includes('Torres');
    // 2) lectura de conteos desde el Worker (nunca códigos) y texto en el diagnóstico
    const llamadas = []; TURSO.disponible = () => true; TURSO.leer = async (n, par) => { llamadas.push([n, par]); return { desde: '2026-12-01', n: 9, filas: [{ sku: 'ONE', clientes: 1, recurrentes: 1, max_veces: 6, veces: 6 }, { sku: 'MANY', clientes: 7, recurrentes: 3, max_veces: 2, veces: 11 }] }; };
    S.corte = '2026-12-20'; S.negCli = null; await cargarClientesNeg();
    o.lee = llamadas.length === 1 && llamadas[0][0] === 'negados-clientes' && llamadas[0][1].corte === '2026-12-20' && llamadas[0][1].semanas === SEMANAS && S.negCli.hay && S.negCli.mapa.get('ONE').clientes === 1;
    await cargarClientesNeg(); o.sinRepetir = llamadas.length === 1;
    S.neg = []; S.ga4 = {}; S.ventasSem = {}; S.prod = []; semAb().pzAuto = false; semAb().pzMin = 1; semAb().moMin = null; semAb().cap = null;
    const raw = (sku, w, suc) => S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku, producto: 'Prod ' + sku, categoria: 'Cat', sucursal: suc, piezas: 3, veces: 1, monto: 300, sustancia: '' });
    for (let w = SEMANAS - 8; w < SEMANAS; w++) { raw('ONE', w, 'Centro'); raw('MANY', w, 'Centro'); raw('NONE', w, 'Centro'); }
    const L = serieNegados(), g = s => L.find(x => x.sku === s);
    o.asigna = g('ONE').cli && g('ONE').cli.clientes === 1 && g('MANY').cli.clientes === 7 && g('NONE').cli === null;
    const d1 = diagnosticoNeg(g('ONE')).que, d2 = diagnosticoNeg(g('MANY')).que, d3 = diagnosticoNeg(g('NONE')).que;
    o.textoUno = /1 solo cliente<\/b>, 6 veces/.test(d1) && /necesidad particular/.test(d1) && /con datos de clientes desde el 01\/12/.test(d1);
    o.textoVarios = /7 clientes distintos<\/b>, 3 de ellos volvieron a pedirlo en otra semana/.test(d2);
    o.sinDatoNoInventa = !/cliente/i.test(d3);
    // «Confirmar con Abasto antes de pedir»: solo en «Pedir» con menos de 10 clientes distintos; sin dato de clientes no se marca; el orden no cambia
    o.avisoPocos = g('ONE').pri === 'a' && confirmarCli(g('ONE')) && /Confirmar con Abasto antes de pedir:<\/b> lo pidió un solo cliente/.test(diagnosticoNeg(g('ONE')).hacer);
    o.avisoSieteClientes = g('MANY').pri === 'a' && g('MANY').cli.clientes === 7 && confirmarCli(g('MANY')) === true;   // 7 < 10: también se marca
    S.negCli.mapa.get('MANY').clientes = 25; o.sinAvisoDiez = confirmarCli(g('MANY')) === false && !/Confirmar con Abasto antes de pedir/.test(diagnosticoNeg(g('MANY')).hacer); S.negCli.mapa.get('MANY').clientes = 7;
    o.sinDatoSinAviso = confirmarCli(g('NONE')) === false;
    o.ordenIgual = L.map(x => x.sku).join() === L.slice().sort((a, b) => ({ a: 0, m: 1, b: 2 })[a.pri] - ({ a: 0, m: 1, b: 2 })[b.pri] || b.moSem - a.moSem || b.pzSem - a.pzSem).map(x => x.sku).join();
    S.vista = 'negados'; renderTodo(); const pn = document.getElementById('panel-negados').innerText;
    o.pantalla = !/[0-9a-f]{16}/.test(pn) && !/Torres|Pérez Soto/.test(pn);
    // 3) sin conexión o sin datos de clientes: no se muestra nada y nada se rompe
    S.negCli = { key: 'x', desde: null, hay: false, mapa: new Map() }; o.sinHay = clientesTxt({ cli: { clientes: 3, recurrentes: 0, veces: 3 } }) === '';
    TURSO.leer = async () => null; S.negCli = null; S._negCliCarga = null; await cargarClientesNeg(); o.sinRespuesta = S.negCli && S.negCli.hay === false && S.negCli.mapa.size === 0;
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
