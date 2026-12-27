// Demanda · pestaña SEO (Search Console): carga semanal, vista de oportunidades, marca y ajustes.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}; entrarDemo();
    const tabs = VISTAS.map(v => v.n); o.pestana = tabs.indexOf('SEO') === tabs.indexOf('Canales propios') + 1;
    cambiarVista('seo'); await new Promise(res => setTimeout(res, 100));
    const el = document.getElementById('panel-seo'), t = el.innerText;
    o.visible = !el.classList.contains('hidden') && S.seo && S.seo.estado === 'ok';
    o.lectura = /Qué está pasando con el SEO/.test(t) && /Google mostró tu sitio/.test(t) && /estimado/.test(t);
    o.kpis = ['Clics', 'Impresiones', 'CTR', 'Posición promedio'].every(k => new RegExp(k, 'i').test(t)) && /año anterior/.test(t);
    o.grupos = /Optimizar ya/.test(t) && /Demanda emergente/.test(t) && /Defender/.test(t) && /No optimizar/.test(t);
    o.razones = /Hay demanda: .* → sí/.test(t) && /Pierde ≥ \d+ clics\/sem/.test(t);
    o.limites = /Solo cubre|solo Web y Google|Web y Google/.test(t) && /estimación/.test(t);
    const A = DemandaSEO.analizar(S.seo.datos, seoCfg()), g = c => A.filas.find(x => x.consulta === c);
    o.demoGrupos = g('protector solar spf 50').grupo === 'ya' && g('crema para rozaduras bebé').grupo === 'emergente' && g('paracetamol 500 mg').grupo === 'vigilar' && g('farmacia en línea').grupo === 'defender' && g('vitamina d3 2000 ui').grupo === 'no';
    // Entrega 2: cruce con productos, candado de Abasto, búsquedas del sitio y alerta temprana
    S.prod = [{ sku: 'X1', n: 'Protector solar SPF 50 120 ml', cat: 'Dermo', uAct: 10, uPrev: 8, vAct: 5000, vPrev: 4000 }]; S.busq = [{ fecha: addDias(S.seo.datos.ventana.corte, -3), canal: 'Web', termino: 'vitamina c efervescente', veces: 60, sin_resultado: 55 }]; renderSEO();
    let tx = document.getElementById('panel-seo').innerText;
    o.cruceChips = /Protector solar SPF 50 120 ml/.test(tx) && /Sin producto identificado por nombre/.test(tx);
    o.sinGoogle = /Lo que se busca en tu sitio y no llega por Google/.test(tx) && /vitamina c efervescente/.test(tx) && /55 sin resultado/.test(tx);
    const sn = serieNegados; S.neg = S.neg.length ? S.neg : [{}]; serieNegados = () => [{ sku: 'X1', n: 'Protector solar SPF 50 120 ml', sus: '', pri: 'a', sem: 9, aCubrir: 3 }]; renderSEO(); tx = document.getElementById('panel-seo').innerText;
    o.candado = /Primero Abasto/.test(tx) && /se niega: pedir abasto/.test(tx) && /primero Abasto, después optimizar/.test(tx); serieNegados = sn;
    cambiarVista('alertas'); const d0 = seoDemo(); d0.total.clics_act = d0.total.clics_prev * 0.6; S.seo = { estado: 'ok', datos: d0 }; renderTodo(); const ta = document.getElementById('panel-alertas').innerText;
    o.alertaSEO = /SEO \(Search Console\)/.test(ta) && /los clics de Google bajaron 40 %/.test(ta) && /Registrar acción/.test(ta);
    accionSEO(0); o.accionPrellena = /clics de Google bajaron/.test(document.getElementById('acc-titulo').value) && /Pedir a SEO/.test(document.getElementById('acc-detalle').value);
    o.ajusteAlerta = IG.modelo.ajustes.some(a => a.k === 'seo_alertaClics');
    S.prod = null; S.busq = []; S.vista = 'seo'; S.seo = { estado: 'ok', datos: seoDemo() };
    // marca
    guardarMarcaSEO('Pañal, farmacia'); o.marca = seoCfg().marca.join('|') === 'Pañal|farmacia' && DemandaSEO.analizar(S.seo.datos, seoCfg()).filas.find(x => x.consulta === 'pañal etapa 3').grupo === 'defender' && document.getElementById('seo-marca').value === 'Pañal, farmacia';
    guardarMarcaSEO(''); o.marcaVacia = seoCfg().marca.length === 0;
    // ajustes
    o.ajustes = IG.modelo.ajustes.some(a => a.k === 'seo_minImp') && IG.modelo.ajustes.some(a => a.k === 'seo_minClics') && IG.modelo.ajustes.some(a => a.k === 'seo_crece');
    IG_HOOKS.guardarAjustes ? 0 : 0; const hk = IG_HOOKS; (hk.guardarAjustes || (() => {}))({ seo_minImp: 80, seo_minClics: 9, seo_crece: 40 }); o.guardaAjustes = seoCfg().minImp === 80 && seoCfg().minClics === 9 && seoCfg().crece === 40; seoCfg().minImp = 50; seoCfg().minClics = 5; seoCfg().crece = 30;
    // carga: semanas completas, agrega por semana, ignora poco volumen, coma decimal, CTR ignorado
    S.imp = { tipo: 'seo', nombre: 'x.csv', cab: ['Date', 'Query', 'Landing Page', 'Url Clicks', 'Impressions', 'Site CTR', 'Average Position'], mapa: {},
      filas: [['2026-11-25', 'Protector Solar', 'https://e.com/p#x', 1, 50, '2%', '8,0'], ['2026-11-30', 'Protector  Solar', 'https://e.com/p', 10, 100, '10%', '6,0'], ['2026-12-02', 'protector solar', 'https://e.com/p', 20, 300, '6.6%', '8,0'], ['2026-12-06', 'protector solar', 'https://e.com/p', 0, 100, '0%', '12'],
              ['2026-12-02', 'rara', '/r', 0, 2, '0%', '5'], ['2026-12-08', 'protector solar', 'https://e.com/p', 9, 90, '10%', '5'], ['2026-12-01', '', '/x', 1, 10, '', '3'], ['2026-12-01', 'sin posicion', '/x', 1, 10, '', '']] };
    ESQ.seo.campos.forEach(([k, , , al]) => { const i = S.imp.cab.findIndex(c => al.includes(sinAc(c))); if (i >= 0) S.imp.mapa[k] = i; });
    o.mapeo = ['fecha', 'consulta', 'pagina', 'clics', 'impresiones', 'posicion'].every(k => S.imp.mapa[k] !== undefined) && Object.keys(S.imp.mapa).length === 6;
    procesarImport(); const R = S.imp.registros;
    o.semanal = R.length === 1 && R[0].fecha === '2026-11-30' && R[0].consulta === 'protector solar' && R[0].clics === 30 && R[0].impresiones === 500 && R[0].pagina === 'https://e.com/p';
    o.posPonderada = R.length === 1 && Math.abs(R[0].pos_imp - (6 * 100 + 8 * 300 + 12 * 100)) < 1e-9 && R[0].posicion === 8.4;
    const w = document.getElementById('imp-warn').innerText; o.avisos = /semanas incompletas/.test(w) && /menos de 3 impresiones/.test(w);
    o.numLat = numLat('8,3', true) === 8.3 && numLat('1,234') === 1234 && numLat('12.5%') === 12.5 && numLat('') === null && lunesDe('2026-12-06') === '2026-11-30' && lunesDe('2026-11-30') === '2026-11-30';
    o.soloTurso = enTurso('seo') && enTurso('campanas') && !enTurso('negados') && filasLocales('seo').length === 0;
    // carga mensual: «Enero» con año del nombre del archivo, pide el año si no lo trae, y no pisa la carga diaria
    S.imp = { tipo: 'seo', nombre: 'Machote_2026.csv', cab: ['Fecha', 'Consulta', 'Pagina', 'Clics', 'Impresiones', 'CTR', 'Posicion'], mapa: { fecha: 0, consulta: 1, pagina: 2, clics: 3, impresiones: 4, posicion: 6 },
      filas: [['Enero', 'wegovy', '/w', 100, 2000, 0.05, 4], ['enero', 'wegovy', '/w', 50, 1000, 0.05, 6], ['Febrero', 'wegovy', '/w', 80, 1500, 0.05, 5], ['Febrero', 'rara', '/r', 0, 4, 0, 5], ['Enero', 'mounjaro', '/m', 10, 500, 0.02, 9]] };
    procesarImport(); const RM = S.imp.registros, w1 = document.getElementById('imp-warn').innerText;
    o.mensual = RM.length === 3 && RM.every(x => /-01$/.test(x.fecha)) && RM.find(x => x.fecha === '2026-01-01' && x.consulta === 'wegovy').impresiones === 3000 && RM.find(x => x.fecha === '2026-01-01' && x.consulta === 'wegovy').clics === 150 && /Archivo mensual: 2 meses/.test(w1) && /se tomó el año 2026/.test(w1) && !document.getElementById('imp-anio').classList.contains('hidden');
    o.mensualMinimo = !RM.some(x => x.consulta === 'rara') && /menos de 10 impresiones|10 impresiones/.test(w1 + ' ' + document.getElementById('imp-warn').innerHTML);
    fijarAnioImport(2025); o.mensualAnio = S.imp.registros.every(x => x.fecha.startsWith('2025-')) && document.getElementById('imp-anio-v').value === '2025';
    o.mesDe = mesDe('Enero').m === 1 && mesDe('dic').m === 12 && mesDe('2026-03').y === 2026 && mesDe('Marzo de 2026').m === 3 && mesDe('2026-12-03') === null && mesDe('2026-12-03T00:00') === null && mesDe('hola') === null;
    // panel de datos cargados y plan de importación con meses (no días)
    o.estadoMesMensual = estadoMes('2026-01', { ini: '2026-01-01', fin: '2026-01-01' }, 'seo')[0] === 'ok' && estadoMes('2026-01', { ini: '2026-01-01', fin: '2026-01-01' }, 'campanas')[0] === 'par' && estadoMes('2026-01', { ini: '2026-01-05', fin: '2026-01-20' }, 'seo')[0] === 'par';
    document.getElementById('imp-plan').innerHTML = ''; S.imp.mensual = true; S.imp.mensualPlan = true; S.imp.dias = ['2026-02-01']; S.imp.existentes = new Set(); S.imp.solo = false; COB.seo = { estado: 'ok', desde: '2026-01-01', hasta: '2026-01-01', meses: { '2026-01': { ini: '2026-01-01', fin: '2026-01-01' } } }; renderPlanImport(); const pl = document.getElementById('imp-plan').innerText;
    o.planMensual = /meses nuevos que se agregan/.test(pl) && /meses que se reemplazan/.test(pl) && /ene 2026 a feb 2026|feb 2026 a feb 2026|2026 a/.test(pl) && !/días nuevos/.test(pl);
    // lectura mensual del panel
    S.seo = { estado: 'ok', datos: { ventana: { corte: '2026-12-31', ini: '2026-11-30', prev_ini: '2026-11-01', prev_fin: '2026-11-30', ya_ini: '2025-11-30', ya_fin: '2025-12-31', grano: 'mes' }, total: { clics_act: 3100, impr_act: 62000, posimp_act: 310000, clics_prev: 3000, impr_prev: 60000, posimp_prev: 300000, clics_ya: 0, impr_ya: 0, posimp_ya: 0 }, filas: [], cobertura: { desde: '2026-01-01', hasta: '2026-12-01' } } }; S.vista = 'seo'; renderSEO(); const tm = document.getElementById('panel-seo').innerText;
    o.panelMensual = /diciembre de 2026/.test(tm) && /el mes anterior/.test(tm);
    // sin conexión
    S.demo = false; S.seo = null; await cargarSEO(); S.vista = 'seo'; renderSEO(); o.sinConexion = S.seo.estado === 'sinconexion' && /conexión a la nube/.test(document.getElementById('panel-seo').innerText);
    // sin datos y vacío
    S.seo = { estado: 'vacio' }; renderSEO(); const tv = document.getElementById('panel-seo').innerText; o.vacio = /Aún no hay datos de Search Console/.test(tv) && /Descargar machote/.test(tv);
    S.seo = { estado: 'ok', datos: { ventana: { corte: '2026-12-13', ini: '2026-11-15' }, total: {}, filas: [], cobertura: { hasta: '2026-12-07' } } }; renderSEO(); o.sinSemanas = /No hay datos de Search Console en las últimas 4 semanas/.test(document.getElementById('panel-seo').innerText);
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
