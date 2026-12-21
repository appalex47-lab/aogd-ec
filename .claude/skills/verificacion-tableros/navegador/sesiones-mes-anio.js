// Tráfico y Conversión · sesiones contra el mes pasado y el año pasado (mismos días, por día), bloque en el detalle de la fuente y resumen de arriba.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    const out = {}, fila = (f, s, ses) => ({ f, c: 'Web', s, k: '(sin nombre de campaña)', d: 'Desktop', ses, usr: Math.round(ses / 1.2), nue: null, pdp: Math.round(ses * 0.5), car: Math.round(ses * 0.05), chk: Math.round(ses * 0.03), ped: Math.round(ses * 0.01), ing: null });
    const dias = (ini, n) => Array.from({ length: n }, (_, i) => addDias(ini, i)), reg = [];
    const per = (ini, n, vals) => dias(ini, n).forEach(f => Object.entries(vals).forEach(([s, v]) => reg.push(fila(f, s, v))));
    per('2026-12-01', 17, { 'google / organic': 100, 'bing / organic': 100, 'nuevo / referral': 100, 'chico / referral': 2 });   // hoy
    per('2026-11-01', 17, { 'google / organic': 90, 'bing / organic': 100, 'chico / referral': 2 });                            // mes pasado
    per('2025-12-01', 17, { 'google / organic': 120, 'bing / organic': 98, 'chico / referral': 2 });                            // año pasado
    S.demo = true; S.registros = reg; S.mes = '2026-12'; S.corte = '2026-12-17'; S.ventana = 'mtd'; S.canal = 'Total'; renderTodo();
    const A = analisis(), g = n => A.porFuente.find(x => x.fuente === n), sc = n => g(n).sesComp;
    out.periodos = A.sesComp.periodos.mes.ini === '2026-11-01' && A.sesComp.periodos.mes.fin === '2026-11-17' && A.sesComp.periodos.anio.ini === '2025-12-01' && A.sesComp.periodos.anio.fin === '2025-12-17';
    out.gana = sc('google / organic').mes.estado === 'gana' && Math.abs(sc('google / organic').mes.delta - 11.111) < 0.01 && Math.round(sc('google / organic').mes.dSes) === 170;
    out.pierde = sc('google / organic').anio.estado === 'pierde' && Math.abs(sc('google / organic').anio.delta + 16.667) < 0.01 && Math.round(sc('google / organic').anio.dSes) === -340;
    out.estable = sc('bing / organic').mes.estado === 'estable' && sc('bing / organic').anio.estado === 'estable';
    out.nueva = sc('nuevo / referral').mes.estado === 'nueva' && sc('nuevo / referral').anio.estado === 'nueva';
    out.poco = sc('chico / referral').mes.estado === 'poco';
    out.total = A.sesComp.periodos.mes.total.estado === 'gana' && A.sesComp.periodos.anio.total.estado !== 'sinDato';
    // por día: si hoy tiene un día sin datos, no se castiga el total
    const panel = document.getElementById('panel-fuentes').innerHTML;
    out.resumen = /data-resumen-sesiones/.test(panel) && /Mes pasado<\/strong> \(01\/11|Mes pasado/.test(panel) && /irAFuente\(/.test(panel);
    const i = A.porFuente.findIndex(x => x.fuente === 'google / organic'); irAFuente(i);
    const det = document.getElementById(`det-fuentes-${i}`); out.detalle = !!det && !det.classList.contains('hidden') && /Mes pasado/.test(det.textContent) && /Año pasado/.test(det.textContent) && /Crece contra el mes pasado pero sigue por debajo del año pasado/.test(det.textContent);
    // sin el año pasado en el archivo: «sin dato», sin números inventados
    S.registros = reg.filter(r => !r.f.startsWith('2025')); renderTodo(); const A2 = analisis();
    out.sinAnio = A2.sesComp.periodos.anio.total.estado === 'sinDato' && A2.porFuente.every(x => x.sesComp.anio.estado === 'sinDato') && /Año pasado:<\/strong> sin dato/.test(document.getElementById('panel-fuentes').innerHTML);
    out.nan = /NaN|undefined|Infinity/.test(document.getElementById('panel-fuentes').textContent);
    return out;
  });
  Object.entries(r).forEach(([k, v]) => ok(k === 'nan' ? 'sin NaN ni undefined' : k, k === 'nan' ? !v : v, r));
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
