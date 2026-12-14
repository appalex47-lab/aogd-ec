// Clasificación: con ventana «Día de corte» y un corte sin venta cargada (la información llega a día vencido) no debe romperse.
// Antes fallaba al armar la tabla de impulsores de ticket (ticket nulo cuando la ventana no tiene pedidos).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Comercial.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    entrarDemo();
    const ult = S.dias.map(d => d.f).sort().pop(), corte = addDias(ult, 3), out = {};
    S.corte = corte; S.mes = corte.slice(0, 7); S.ventana = 1; S.canal = 'Total';
    cambiarVista('clasificacion'); const el = document.getElementById('panel-clasificacion');
    out.sinError = !/No se pudo mostrar/.test(el.textContent); out.hayContenido = el.textContent.length > 100; out.corte = corte;
    // con venta en la ventana vuelve a mostrar la tabla y el filtro de impulsor de ticket funciona
    S.corte = ult; S.mes = ult.slice(0, 7); S.ventana = 7; S.adacClase = 'T'; cambiarVista('clasificacion');
    out.conVentaSinError = !/No se pudo mostrar/.test(el.textContent);
    return out;
  });
  ok('corte sin venta y ventana de un día: la Clasificación no se rompe', r.sinError && r.hayContenido, r);
  ok('con venta en la ventana y filtro de impulsor de ticket sigue funcionando', r.conVentaSinError, r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
