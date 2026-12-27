// Demanda · pestaña Oportunidades: mapa por producto (Primero Abasto, Capitalizar ya, Interés sin compra).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}; entrarDemo();
    const tabs = VISTAS.map(v => v.n); o.pestana = tabs.indexOf('Oportunidades') === tabs.indexOf('SEO') + 1;
    // datos propios: 25 productos normales y tres con oportunidad
    S.demo = false; S.corte = '2026-12-25'; S.ventana = 28; S.neg = []; S.seo = { estado: 'ok', datos: { ventana: { corte: '2026-12-31', ini: '2026-12-03' }, total: {}, filas: [], cobertura: {} } };
    S.prod = []; S.ga4Win = []; for (let i = 0; i < 25; i++) { S.prod.push({ sku: 'N' + i, n: 'Normal ' + i, cat: 'X', uAct: 10, uPrev: 10, vAct: 1000, vPrev: 1000 }); S.ga4Win.push({ sku: 'N' + i, n: 'Normal ' + i, visAct: 400, visPrev: 400, compAct: 20 }); }
    S.prod.push({ sku: 'INT', n: 'Lo ven y no compran', cat: 'X', uAct: 3, uPrev: 3, vAct: 600, vPrev: 600 }); S.ga4Win.push({ sku: 'INT', n: 'Lo ven y no compran', visAct: 1000, visPrev: 800, compAct: 5 });
    S.vista = 'oportunidades'; renderTodo();
    const el = document.getElementById('panel-oportunidades'), t = el.innerText;
    o.visible = !el.classList.contains('hidden');
    o.tarjetas = /Primero Abasto/.test(t) && /Capitalizar ya/.test(t) && /Interés sin compra/.test(t) && /responsable: Comercial/.test(t);
    o.fila = /Lo ven y no compran/.test(t) && /proyectado/.test(t) && /Conversión típica de la ficha: 5\.0 %/.test(t);
    o.faltan = /Sin Search Console \(SEO\), negados/.test(t) || /Sin .*negados/.test(t);
    o.lectura = /Qué se puede capitalizar/.test(t) && /no se cuenta dos veces/.test(t);
    // filtros
    fijarFiltroOpo('tipo', 'abasto'); o.filtro = /Ningún producto con ese filtro/.test(document.getElementById('panel-oportunidades').innerText); fijarFiltroOpo('tipo', 'todos');
    fijarFiltroOpo('resp', 'Comercial'); o.resp = /Lo ven y no compran/.test(document.getElementById('panel-oportunidades').innerText); fijarFiltroOpo('resp', 'todos');
    // acción prellenada
    accionOportunidad(0); o.accion = /Interés sin compra: Lo ven y no compran/.test(document.getElementById('acc-titulo').value) && Number(document.getElementById('acc-impacto').value) > 0 && /Revisar ficha/.test(document.getElementById('acc-detalle').value);
    // búsquedas del sitio: variantes de escritura juntas y catálogo faltante en el mapa
    S.busq = [{ fecha: '2026-12-20', termino: 'Cinta glucosa 0,5', veces: 60, sin_resultado: 60, canal: 'Web' }, { fecha: '2026-12-21', termino: 'cinta glucosa 0.5', veces: 40, sin_resultado: 40, canal: 'Web' }, { fecha: '2026-12-22', termino: 'cinta  GLUCOSA 0,5', veces: 10, sin_resultado: 10, canal: 'Web' }, { fecha: '2026-12-22', termino: 'mounjaro', veces: 30, sin_resultado: 0, canal: 'Web' }];
    const AB = analisisBusquedas(); const cg = AB.filas.find(x => x.sr === 110);
    o.variantes = AB.filas.length === 2 && cg && cg.v === 110 && cg.nVar === 3 && cg.t === 'Cinta glucosa 0,5' && AB.filas.some(x => x.t === 'mounjaro');
    S.vista = 'oportunidades'; renderOportunidades(); const t2 = document.getElementById('panel-oportunidades').innerText;
    o.catalogo = /Catálogo faltante/.test(t2) && /Cinta glucosa 0,5/.test(t2) && /Tema \(sin producto\)/.test(t2) && /3 variantes de escritura/.test(t2);
    o.catalogoAccion = (() => { const i = S._opoLista.findIndex(x => x.tipo === 'catalogo'); accionOportunidad(i); return /Catálogo faltante: Cinta glucosa/.test(document.getElementById('acc-titulo').value) && document.getElementById('acc-metrica').value === 'Búsquedas sin resultado por semana'; })();
    o.tarjetas6 = ['Demanda emergente', 'Catálogo faltante', 'Estrella sin visibilidad'].every(x => new RegExp(x).test(t2));
    // sin datos
    S.prod = null; S.ga4Win = null; S.busq = []; S.vista = 'oportunidades'; renderOportunidades(); o.vacio = /Todavía no hay oportunidades|Armando el mapa/.test(document.getElementById('panel-oportunidades').innerText);
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
