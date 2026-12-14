// Revisión Diaria publica para el Centro EXACTAMENTE lo que muestra en sus tarjetas (venta real, cumplimiento, cierre proyectado, meta)
// y conserva la fecha desde la que persiste cada hallazgo. Si esto falla, el Centro y la Revisión Diaria dirían cosas distintas.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + RAIZ + '/herramientas/Tablero_de_Control_-_Revision_Diaria.html'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const o = {}, m = mesHoy('consolidado'), txt = document.body.innerText;
    o.hayMes = !!m && m.real > 0 && m.meta > 0 && m.piso <= m.techo + 1;
    // lo publicado aparece tal cual en la pantalla de la Revisión Diaria
    o.realEnPantalla = txt.includes(fmtMoneda(m.real)); o.cierreEnPantalla = txt.includes(fmtMoneda(m.cierre)); o.metaEnPantalla = txt.includes(fmtMoneda(m.meta)); o.cumplEnPantalla = txt.includes(m.cumpl.toFixed(1));
    // puente exacto
    o.puenteCuadra = !!m.puente && Math.abs(m.puente.trafico + m.puente.conversion + m.puente.ticket + m.puente.sinCaptura + m.puente.sinBase - m.puente.total) <= 3 && m.puente.total === m.brecha;
    // cada canal publica lo mismo que la tarjeta cuando se elige ese canal
    const antes = estadoApp.canal; o.canalesIguales = Object.keys(CONFIG_CANALES).every(c => { estadoApp.canal = c; const mt = calcularMetricasCalendarioMTD(obtenerRegistrosCanalActivo(), estadoApp.fechaCorte), p = mesHoy(c); return !mt.diasCapturadosCount ? p === null : (p.real === Math.round(mt.ventaRealObservada) && p.cierre === (mt.pronosticoCierreBase === null ? null : Math.round(mt.pronosticoCierreBase)) && p.meta === Math.round(mt.presupuestoTotalMes)); }); estadoApp.canal = antes;
    o.sinDatos = mesHoy('canal_inexistente') === null;
    // publicar con la nube simulada: el mes viaja en el pacing y «desde» se conserva
    const hoyI = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    const items = resumenHoyItems(); o.hayItems = items.length > 0;
    NUBE.activo = true; estadoApp.canal = 'consolidado'; window.nubeProgramarGuardado = () => { }; window.nubeGuardar = () => { };
    estadoApp.config = estadoApp.config || {}; estadoApp.config.resumenHoy = { actualizado: '2020-01-01T00:00:00Z', items: [{ t: items[0].t, desde: '2026-01-01' }] };
    publicarResumenHoy();
    const pub = estadoApp.config.resumenHoy.items, pc = estadoApp.config.pacingCanal;
    o.conservaDesde = pub[0].desde === '2026-01-01' && (pub.length < 2 || pub[1].desde === hoyI);
    o.pacingConMes = pc.mes && pc.mes.real === m.real && pc.mes.cierre === m.cierre && pc.canales.every(c => c.mes && c.mes.meta > 0);
    return o; });
  ok('lo que publica la Revisión Diaria para el Centro es lo que muestra en pantalla y se conserva la persistencia', Object.values(r).every(Boolean), r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
