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
    // seguimiento: registrar desde el mapa guarda la foto, no se duplica, mide antes y después y aprende
    S.acciones = []; S.vista = 'oportunidades'; renderOportunidades();
    const iInt = S._opoLista.findIndex(x => x.sku === 'INT'); accionOportunidad(iInt);
    o.refPrellenada = !!window.accRefPendiente && window.accRefPendiente.ref === 'opo:interes:INT' && Math.abs(window.accRefPendiente.base.conv - 0.005) < 1e-9 && window.accRefPendiente.base.vis === 1000;
    guardarAccion({ preventDefault() {} }); const acc = S.acciones[0];
    o.guardaRef = acc && acc.ref === 'opo:interes:INT' && acc.base && acc.base._corte === '2026-12-25' && Math.abs(acc.base.conv - 0.005) < 1e-9;
    renderOportunidades(); const tr = document.getElementById('panel-oportunidades').innerText;
    o.panelSeg = /Seguimiento de las acciones del mapa/.test(tr) && /Conversión de la ficha: 0\.5 % → 0\.5 %/.test(tr) && /Ver acción/.test(tr) && /Aún es pronto/.test(tr);
    const nAntes = S.acciones.length; accionOportunidad(S._opoLista.findIndex(x => x.sku === 'INT')); o.noDuplica = S.acciones.length === nAntes && document.getElementById('acc-id').value === acc.id; cerrarAccion();
    // mejora: sube la conversión; ya no es oportunidad; con 40 días cuenta para el aprendizaje
    S.ga4Win.find(x => x.sku === 'INT').compAct = 50; acc.creada = addDias(hoyISO(), -40); renderOportunidades(); const t3 = document.getElementById('panel-oportunidades').innerText;
    o.despues = /Conversión de la ficha: 0\.5 % → 5\.0 %/.test(t3) && /mejora/.test(t3) && /Ya no aparece como oportunidad/.test(t3) && /Interés sin compra: 1 de 1 mejoraron/.test(t3) && /Resultado: mejora/.test(t3);
    // empeora: baja la conversión y sigue como oportunidad
    S.ga4Win.find(x => x.sku === 'INT').compAct = 2; renderOportunidades(); const t4 = document.getElementById('panel-oportunidades').innerText; o.empeora = /empeora/.test(t4) && /Sigue como oportunidad/.test(t4) && /0 de 1 mejoraron/.test(t4);
    // una acción completada permite registrar otra para el mismo producto
    acc.estatus = 'Completada'; S.ga4Win.find(x => x.sku === 'INT').compAct = 5; renderOportunidades(); accionOportunidad(S._opoLista.findIndex(x => x.sku === 'INT')); o.nueva = document.getElementById('acc-id').value === '' && !!window.accRefPendiente; cerrarAccion();
    S.acciones = [];
    // Esta semana: una sola lista por responsable, real antes que estimado antes que proyectado
    o.tabSemana = VISTAS[0].id === 'semana' && VISTAS[0].n === 'Esta semana';
    S.vista = 'semana'; S.acciones = []; renderTodo(); const ps = document.getElementById('panel-semana'), ts = ps.innerText;
    o.semVisible = !ps.classList.contains('hidden') && /Esta semana · corte/.test(ts) && /Comercial\s*· 1 por atender/.test(ts) && /Interés sin compra/.test(ts) && /Lo ven y no compran/.test(ts) && /Proyectado por semana/i.test(ts) && /no se suman/.test(ts) && !/Abasto\s*· \d+ por atender/.test(ts);
    accionSemana(2, 0); o.semPrellena = !!window.accRefPendiente && window.accRefPendiente.ref === 'opo:interes:INT'; guardarAccion({ preventDefault() {} });
    o.semGuarda = S.acciones.length === 1 && S.acciones[0].ref === 'opo:interes:INT' && !!S.acciones[0].base; renderTodo(); o.semVerAccion = /Ver acción/.test(document.getElementById('panel-semana').innerText);
    accionSemana(2, 0); o.semNoDuplica = S.acciones.length === 1 && document.getElementById('acc-id').value === S.acciones[0].id; cerrarAccion();
    const D0 = semanaAnalisis(), tj = textoSemana(D0); o.semTexto = /^Esta semana en Demanda · corte/.test(tj) && /Comercial: 1 por atender/.test(tj) && /Interés sin compra: Lo ven y no compran/.test(tj) && /proyectado/.test(tj) && !/\p{Extended_Pictographic}/u.test(tj);
    S.acciones.push({ id: 'venc1', titulo: 'Revisar ficha vencida', estatus: 'Pendiente', fechaCompromiso: '2020-01-01', responsable: 'Ana', creada: hoyISO() }); renderTodo(); const tv = document.getElementById('panel-semana').innerText; o.semVencida = /Vencida: Revisar ficha vencida/.test(tv) && /Seguimiento · 2 acciones abiertas/.test(tv) && /vencidas \(1\)/.test(textoSemana(semanaAnalisis())); S.acciones = [];
    // Abasto: lo que ya se negó va primero, y lo que quedó en cola por capacidad se ve como una sola línea
    S.neg = []; for (const k of ['Q1', 'Q2', 'Q3', 'Q4', 'Q5']) for (let w = SEMANAS - 8; w < SEMANAS; w++) S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku: k, producto: 'Prod ' + k, categoria: 'Cat', sucursal: 'Sur', piezas: 5, veces: 1, monto: 500 * (1 + Number(k[1])), sustancia: '' });
    semAb().pzAuto = false; semAb().pzMin = 1; semAb().moMin = null; semAb().cap = 1; renderTodo(); const tq = document.getElementById('panel-semana').innerText;
    o.semAbasto = /Abasto\s*· 2 por atender/.test(tq) && /4 productos en cola por capacidad de Abasto/.test(tq) && /Pedido: pendiente/.test(tq) && /Real por semana/i.test(tq) && /Ver en Negados/.test(tq) && tq.indexOf('Abasto') < tq.indexOf('Comercial');
    // surtido mínimo: pocas piezas seguidas en la misma sucursal; en Esta semana va como una línea de Abasto que lleva a Negados
    semAb().cap = null; S.neg = []; for (let w = SEMANAS - 8; w < SEMANAS; w++) S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku: 'M1', producto: 'Prod M1', categoria: 'Cat', sucursal: 'Norte', piezas: 1, veces: 1, monto: 50, sustancia: '' });
    semAb().pzAuto = false; semAb().pzMin = 5; semAb().moMin = 1e9; renderTodo(); const tm = document.getElementById('panel-semana').innerText, dm = semanaAnalisis();
    o.semMinimo = serieNegados().find(x => x.sku === 'M1').estado === 'minimo' && /1 producto con surtido mínimo/.test(tm) && /Surtido mínimo/.test(tm) && /Ver en Negados/.test(tm) && /1 producto con surtido mínimo/.test(textoSemana(dm)) && !dm.A.filas.some(x => x.sku === 'M1');
    accionSemana(0, 0); o.semMinimoVa = S.vista === 'negados'; S.vista = 'semana'; semAb().pzAuto = true; semAb().pzMin = 1; semAb().moMin = null;
    semAb().cap = null; S.neg = []; S.acciones = []; S.vista = 'oportunidades'; renderTodo();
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
