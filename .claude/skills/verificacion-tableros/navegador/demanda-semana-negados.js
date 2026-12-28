// Demanda · Negados: «Qué hacer esta semana» con lista completa, solicitado a Abasto (individual y en lote con deshacer), acciones sin duplicar y «Datos cargados» como chip con popup.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(() => {
    const o = {}; entrarDemo(); S.vista = 'negados'; renderTodo();
    let L = S._negLista; const pe = () => S._negLista.filter(x => x.pri === 'a'); o.hayPedir = pe().length >= 3;
    const html = document.getElementById('panel-negados').innerText;
    o.secciones = /1 · Pedir a Abasto/.test(html) && /2 · Avisar a Abasto y Planeación|2 · Avisar/.test(html) && /3 · Dar seguimiento/.test(html);
    o.sucPiezas = /: \d+ pzs/.test(document.getElementById('panel-negados').innerHTML) && !/LAN-007<\/div>.*Centro \d+ ·/.test(html);
    // un producto con pocos clientes se queda fuera del lote
    const skuPoco = pe()[0].sku; S.negCli = { key: S.corte + '|' + SEMANAS, hay: true, desde: null, mapa: new Map(pe().map((x, i) => [x.sku, { clientes: x.sku === skuPoco ? 3 : 40, veces: 5, recurrentes: 0 }])) }; S._negCliCarga = S.negCli.key; renderTodo();
    const antes = pe().length, P = pendientesPedir(S._negLista); o.loteExcluye = P.ok.length === antes - 1 && P.espera.length === 1 && P.espera[0].sku === skuPoco;
    // un producto ya cubierto no se toca
    const cub = pe()[1]; cambiarEstadoProducto(S._negLista.indexOf(cub), 'cubierto'); const fCub = JSON.stringify(Object.keys(pedidosCfg()).filter(k => k.startsWith(cub.sku + '|')).map(k => pedidosCfg()[k]));
    solicitarLote(); const rp = x => resumenPedido(S._negLista.find(y => y.sku === x));
    o.lote = pe().filter(x => x.sku !== skuPoco && x.sku !== cub.sku).every(x => resumenPedido(x) === 'solicitado') && rp(skuPoco) === 'pendiente' && rp(cub.sku) === 'cubierto' && JSON.stringify(Object.keys(pedidosCfg()).filter(k => k.startsWith(cub.sku + '|')).map(k => pedidosCfg()[k])) === fCub;
    o.chip = /Solicitado a Abasto · \d\d\/\d\d/.test(document.getElementById('panel-negados').innerText);
    deshacerLote(); o.deshacer = pe().filter(x => x.sku !== skuPoco && x.sku !== cub.sku).every(x => resumenPedido(x) === 'pendiente') && rp(cub.sku) === 'cubierto' && !S._lote;
    // individual y fecha prometida
    const u = pe().find(x => x.sku !== skuPoco && x.sku !== cub.sku), i = S._negLista.indexOf(u); solicitarProducto(i); fijarPrometida(i, '2027-01-05');
    o.fecha = datosPedido(S._negLista[i]).prom === '2027-01-05' && resumenPedido(S._negLista[i]) === 'solicitado';
    // acción por producto: ya llena y sin duplicar
    registrarNeg(i); o.modal = !document.getElementById('modal-accion').classList.contains('hidden') && /^Pedir a Abasto: /.test(document.getElementById('acc-titulo').value) && document.getElementById('acc-fecha').value === '2027-01-05' && window.accRefPendiente && window.accRefPendiente.ref === 'neg:' + u.sku;
    guardarAccion({ preventDefault() {} }); const n1 = S.acciones.length; registrarNeg(S._negLista.indexOf(S._negLista.find(x => x.sku === u.sku)));
    o.sinDuplicar = S.acciones.length === n1 && document.getElementById('acc-id').value === S.acciones[0].id; cerrarAccion();
    // una sola acción con la lista
    accionLoteAbasto(); o.lista = /productos \(corte/.test(document.getElementById('acc-titulo').value) && document.getElementById('acc-detalle').value.split('\n').filter(l => l.startsWith('•')).length === pe().length && /: \d+ pzs\/sem — /.test(document.getElementById('acc-detalle').value); cerrarAccion();
    // datos cargados: chip + popup con las mismas funciones
    pintarPanelDatos(); const bt = document.querySelector('#datos-cargados button'); o.chipDatos = !!bt && /Datos cargados/.test(bt.innerText) && !document.querySelector('#datos-cargados h3');
    abrirDatos('negados'); const m = document.getElementById('modal-datos'); o.popup = !m.classList.contains('hidden') && /Agregar más datos/.test(m.innerText) && /Borrar/.test(m.innerText); cerrarDatos(); o.cierra = m.classList.contains('hidden');
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
