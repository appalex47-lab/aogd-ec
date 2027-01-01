// Hoy · «Tu parte de hoy»: pendientes primero, máximo 3 hallazgos, decisión y borradores armados por reglas con lo que Hoy ya recibe.
// Reloj controlado: la prueba usa fechas de diciembre de 2026 y antes dependía de la fecha real (falló desde el 1-ene-2027). El reloj se fija en el 28-dic-2026; FECHA_PRUEBA solo sirve para reproducir otro día concreto (no todos los días dan el mismo resultado).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  for (const [w, h] of [[1280, 900], [390, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.clock.setFixedTime(new Date((process.env.FECHA_PRUEBA || '2026-12-28') + 'T12:00:00')); await pg.goto('file://' + RAIZ + '/index.html'); await pg.waitForTimeout(700);
    const r = await pg.evaluate(() => {
      const o = {}, tx = id => (document.getElementById(id) || { innerText: '' }).innerText, iso = n => new Date(Date.now() - n * 864e5).toISOString(), dia = n => hoyISO(new Date(Date.now() - n * 864e5));
      // Un lunes fijo para que el día tenga agenda
      hoyFecha = new Date(2026, 11, 28); hoyRol = 'ambos'; hoyAcc.estado = 'sin-cargar'; renderHoy();
      o.sinCargar = /Cargar el resumen/.test(tx('centro-estado')) && !document.getElementById('hoy-asesor') && /Centro de Dirección/.test(tx('hoy-puente'));
      const f = n => hoyISO(new Date(2026, 11, 28 + n));
      hoyAcc.estado = 'ok'; hoyAcc.pac = { corte: f(-1) }; hoyAcc.ult = { venta: f(-1), trafico: f(-1), negados: f(-1), busquedas: f(-1) };
      hoyAcc.lista = [
        { origen: 'Revisión Diaria', id: 1, titulo: 'Validar evento de carrito', responsable: 'Analista', estatus: 'Pendiente', comp: f(-3), cancelada: false },
        { origen: 'Revisión Diaria', id: 2, titulo: 'Pedir costo a la agencia', responsable: 'Gerente', estatus: 'En curso', comp: f(-1), cancelada: false },
        { origen: 'Comercial', id: 3, titulo: 'Cargar historial', responsable: 'Analista', estatus: 'Pendiente', comp: f(1), cancelada: false },
        { origen: 'Comercial', id: 4, titulo: 'Ya hecha', responsable: 'Analista', estatus: 'Completada', comp: f(-9), cancelada: false }];
      const it = (t, tipo, pri, extra) => Object.assign({ t, x: 'Detalle de ' + t, tipo, pri }, extra || {});
      hoyAcc.res = {
        tc: { actualizado: iso(0), items: [it('Directo cae 14.8 %', 'decidir', 'alta', { por: [['Producto → Carrito', '−9 pp', 'mal']], causa: 'Fuga en Producto → Carrito' }), it('Taboola sin pedidos', 'semana', 'media'), it('Google CPC mejora', 'oportunidad', 'impulsar')] },
        rd: { actualizado: iso(0), items: [it('Ritmo bajo el plan', 'semana', 'alta'), it('Cierre proyectado justo', 'semana', 'media'), it('Meta de app', 'semana', 'media')] },
        co: { actualizado: iso(0), items: [it('Google Orgánico: brecha contra sus pares', 'vigilar', 'vigilar', { por: [['Brecha contra pares', '≈ 108 pedidos', 'neutro']], href: 'herramientas/Trafico_y_Conversion.html#vista=fuentes' })] }
      };
      renderHoy();
      const P = hoyParte(), t = tx('hoy-asesor');
      o.encabezado = P.dia && /Lunes/.test(P.dia.n) && /Lunes/.test(tx('hoy-board')) && !!document.querySelector('#centro-raiz #hoy-asesor') && !document.querySelector('#hoy-board #hoy-asesor') && !/Directo cae 14\.8/.test(tx('hoy-board')) && !document.getElementById('hoy-detalle').closest('#hoy-board');
      o.seccionesCentro = ['Decisiones para hoy · 1', 'Para atender esta semana · 4', 'Seguimiento y lo que va bien'].every(x => t.includes(x)) && !/Pendientes de antes|Necesita tu atención/.test(t) && /Hay 1 decisión para hoy y 4 asuntos de la semana/.test(tx('hoy-puente'));
      const ac = tx('hoy-acciones'); o.vencidasPrimero = P.venc.length === 2 && P.venc[0].a.titulo === 'Validar evento de carrito' && P.venc[0].dias === 3 && /Vencidas \(2\)/.test(ac) && ac.indexOf('Validar evento de carrito') >= 0 && !/Ya hecha/.test(ac);
      o.porVencer = P.pronto.length === 1 && !/Cargar historial/.test(ac) && /1 acción\(es\) vence\(n\) en los próximos 7 días/.test(ac) && !/Taboola|Ritmo bajo/.test(ac);
      o.max3 = P.atencion.length === 3 && P.otros.length === 2 && /Otros 2 hallazgos menores/.test(t);
      o.ordenImpacto = P.atencion[0].t === 'Directo cae 14.8 %' && P.atencion[1].t === 'Ritmo bajo el plan' && P.atencion[1].pri === 'alta';
      o.reglaDueno = P.atencion[0].dueno === 'Gerente' && P.atencion[0].fecha === f(0) && P.atencion[1].dueno === 'Analista' && P.atencion[1].fecha === f(1);
      o.causa = /Atender la causa que muestra la herramienta: Fuga en Producto → Carrito/.test(t) && /el resumen no trae la causa/.test(t) && /vigilar: Producto → Carrito −9 pp/.test(t);
      o.vaBien = /Va bien/.test(t) && /Google CPC mejora/.test(t) && !P.atencion.some(i => /Google CPC/.test(i.t));
      o.vigilar = P.vigilar.length === 1 && /Solo vigilar/.test(t) && /referencia, no es pérdida/.test(t) && /Brecha contra pares ≈ 108 pedidos/.test(t) && /SOLO VIGILAR/.test(hoyParteTexto(P));
      o.vigilarNoCuenta = !P.atencion.concat(P.otros, P.bien).some(i => /Orgánico/.test(i.t)) && hoyResumenItems().every(x => x.it.tipo !== 'vigilar') && document.querySelectorAll('#hoy-asesor a.hoy-reg').length === 3 && !/Google Orgánico/.test(tx('hoy-resumen'));
      o.sinVigilarNoHayBloque = (() => { const g = hoyAcc.res.co.items; hoyAcc.res.co.items = []; renderHoy(); const r = !/Solo vigilar/.test(tx('hoy-asesor')); hoyAcc.res.co.items = g; renderHoy(); return r; })();
      o.noSePuedeSaber = /No se puede saber/.test(t) && /Demanda: aún no publica su resumen/.test(t);
      o.decision = !!P.dec && P.dec.recomienda === 'a' && /Decisión para ti/.test(t) && /Recomiendo actuar hoy/.test(t) && /Gano:.*Pierdo:/s.test(t);
      o.registrar = document.querySelectorAll('#hoy-asesor a.hoy-reg').length === 3 && [...document.querySelectorAll('#hoy-asesor a.hoy-reg')].every(a => /^herramientas\/Acciones\.html#/.test(a.getAttribute('href')) && /propuesta/i.test(decodeURIComponent(a.getAttribute('href'))));
      const ta = [...document.querySelectorAll('#hoy-asesor textarea')];
      o.borradores = ta.length === 3 && ta.every(x => x.readOnly) && /Causa que muestra el tablero/.test(ta[0].value) && /No se envía nada/.test(document.getElementById('hoy-asesor').textContent);
      o.copiar = hoyParteTexto(P).startsWith('TU PARTE DE HOY') && /PENDIENTES DE ANTES/.test(hoyTextos.parte) && /DECISIÓN PARA TI/.test(hoyTextos.parte) && !/<|undefined|NaN/.test(hoyTextos.parte);
      o.arriba = document.getElementById('hoy-asesor').compareDocumentPosition(document.getElementById('hoy-detalle')) & Node.DOCUMENT_POSITION_FOLLOWING;
      o.detallePlegado = !document.getElementById('hoy-detalle').open && !!document.querySelector('#hoy-detalle #hoy-resumen');
      o.sinNaN = !/NaN|undefined|Infinity/.test(tx('hoy-board'));
      // Promociones y Calendario: faltan hasta que publican; sus acciones se registran en Comercial
      o.nuevasFaltan = /Promociones: aún no publica su resumen/.test(tx('hoy-asesor')) && /Calendario: aún no publica su resumen/.test(tx('hoy-asesor'));
      hoyAcc.res.pr = { actualizado: iso(0), items: [it('2 ofertas llevan 7 días sin ventas', 'decidir', 'alta', { href: 'herramientas/Promociones.html#vista=ofertas' })] };
      hoyAcc.res.ca = { actualizado: iso(0), items: [it('Calendario: sin plan cargado', 'vigilar', 'vigilar', { href: 'herramientas/Calendario.html#vista=plan' })] };
      renderHoy();
      const rg = [...document.querySelectorAll('#hoy-asesor a.hoy-reg')].find(a => /7\+d|7 d/.test(decodeURIComponent(a.getAttribute('href'))));
      o.registraEnComercial = !!rg && /[#&]o=co(&|$)/.test(rg.getAttribute('href')) && /Promociones/.test(tx('hoy-asesor')) && !/Promociones: aún no publica/.test(tx('hoy-asesor'));
      o.nuevasVigilar = /Calendario: sin plan cargado/.test(tx('hoy-asesor')) && !/Calendario: aún no publica/.test(tx('hoy-asesor')) && hoyParte().atencion.every(i => i.t !== 'Calendario: sin plan cargado');
      delete hoyAcc.res.pr; delete hoyAcc.res.ca;
      // Excepción: sin acciones y sin hallazgos
      hoyAcc.lista = []; hoyAcc.res = { rd: { actualizado: iso(0), items: [] }, tc: { actualizado: iso(0), items: [] }, co: { actualizado: iso(0), items: [] }, de: { actualizado: iso(0), items: [] } }; renderHoy();
      o.excepcion = /Ninguna decisión para hoy/.test(tx('hoy-asesor')) && /Nada que atender esta semana/.test(tx('hoy-asesor')) && /No hay acciones vencidas ni que venzan hoy/.test(tx('hoy-acciones')) && !/Decisión para ti/.test(tx('hoy-asesor')) && !/Borradores/.test(tx('hoy-asesor'));
      // Escapa HTML
      hoyAcc.res.tc.items = [it('<img src=x onerror=alert(1)>', 'decidir', 'alta')]; renderHoy(); o.escapa = !document.querySelector('#hoy-asesor img');
      return o;
    });
    if (w === 1280) Object.entries(r).forEach(([k, v]) => ok(k, v)); else ok('móvil 390: mismas comprobaciones', Object.values(r).every(Boolean), r);
    if (w === 390) { const dsc = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok('móvil: sin desborde horizontal nuevo', dsc <= 12, dsc); }
    ok(`sin errores de página (${w})`, !errs.length, errs.join('|')); await ctx.close();
  }
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
