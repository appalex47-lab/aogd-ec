// Revisión Diaria publica para el Centro: cierre proyectado por canal, impacto observado y fecha desde la que persiste cada hallazgo.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext(); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + RAIZ + '/herramientas/Tablero_de_Control_-_Revision_Diaria.html'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const o = {}, cs = Object.keys(CONFIG_CANALES), P = cs.map(c => proyeccionCanalHoy(c));
    o.proyecciones = P.every(p => p && p.cierre > 0 && p.meta > 0 && p.piso <= p.techo + 1e-6);
    // sin datos del canal: null, no cero
    o.sinDatos = proyeccionCanalHoy('canal_inexistente') === null;
    // publicar con la nube simulada: conserva «desde» de un hallazgo que ya estaba y fecha hoy a los nuevos
    const hoyI = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    const items = resumenHoyItems(); o.hayItems = items.length > 0;
    NUBE.activo = true; estadoApp.canal = 'consolidado'; window.nubeProgramarGuardado = () => { }; window.nubeGuardar = () => { };
    estadoApp.config = estadoApp.config || {}; estadoApp.config.resumenHoy = { actualizado: '2020-01-01T00:00:00Z', items: [{ t: items[0].t, desde: '2026-01-01' }] };
    publicarResumenHoy();
    const pub = estadoApp.config.resumenHoy.items;
    o.conservaDesde = pub[0].desde === '2026-01-01' && (pub.length < 2 || pub[1].desde === hoyI);
    o.pacing = estadoApp.config.pacingCanal.canales.every(c => c.proy && c.proy.meta > 0);
    return o; });
  ok('la Revisión Diaria publica proyección por canal, la conserva solo con datos y mantiene la fecha de persistencia', Object.values(r).every(Boolean), r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
