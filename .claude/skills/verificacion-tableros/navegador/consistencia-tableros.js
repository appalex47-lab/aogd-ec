// Revisión Diaria y Comercial deben decir lo mismo del mes: venta real, plan, cumplimiento, meta y cierre proyectado (con piso y techo).
// Se alimentan los dos tableros con LOS MISMOS datos y se comparan sus resultados. Comercial calcula con su propia copia de la fórmula,
// así que esta prueba es la que avisa si alguna de las dos cambia y dejan de coincidir.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const errs = [], rd = await ctx.newPage(), co = await ctx.newPage(); rd.on('pageerror', e => errs.push('RD ' + e.message)); co.on('pageerror', e => errs.push('CO ' + e.message));
  await rd.goto('file://' + RAIZ + '/herramientas/Tablero_de_Control_-_Revision_Diaria.html'); await co.goto('file://' + RAIZ + '/herramientas/Comercial.html'); await rd.waitForTimeout(1500); await co.waitForTimeout(1000);
  const cercaN = (a, c, t) => a !== null && c !== null && Math.abs(a - c) <= (t || 1);
  for (const corte of ['2026-11-10', '2026-11-20']) {
    const D = await rd.evaluate(c => { estadoApp.fechaCorte = c; return { m: mesHoy('consolidado'), datos: estadoApp.datos, mes: estadoApp.mesActivo }; }, corte);
    const C = await co.evaluate(({ datos, corte, mes }) => {
      S.demo = false; S.mes = mes; S.corte = corte; const NM = { ecommerce: 'Web', app: 'App', whatsapp: 'WhatsApp', llamadas: 'Llamadas' }; S.dias = []; S.planDia = {}; S.planPed = {};
      for (const [k, arr] of Object.entries(datos)) for (const r of arr) { if (r.ventaReal !== null && r.ventaReal !== undefined && r.fecha <= corte) S.dias.push({ f: r.fecha, c: NM[k], p: r.pedidosReal || 0, u: 0, v: r.ventaReal }); S.planDia[NM[k] + '|' + r.fecha] = r.ventaPlan; S.planPed[NM[k] + '|' + r.fecha] = r.pedidosPlan; }
      S.planOk = true; const t = calcularMes(['Web', 'App', 'WhatsApp', 'Llamadas']).total; return { real: t.real, plan: t.planMTD, pron: t.pron, piso: t.pronPiso, techo: t.pronTecho, meta: t.presupuesto, cumpl: t.cumplMTD }; }, { datos: D.datos, corte, mes: D.mes });
    const m = D.m;
    ok(`corte ${corte}: venta real, plan y meta iguales en Revisión Diaria y Comercial`, m && cercaN(m.real, C.real) && cercaN(m.plan, C.plan) && cercaN(m.meta, C.meta), { rd: m, co: C });
    ok(`corte ${corte}: cumplimiento igual`, m && cercaN(m.cumpl, C.cumpl, 0.06), { rd: m && m.cumpl, co: C.cumpl });
    ok(`corte ${corte}: cierre proyectado, piso y techo iguales`, m && cercaN(m.cierre, C.pron) && cercaN(m.piso, C.piso) && cercaN(m.techo, C.techo), { rd: m, co: C });
  }
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
