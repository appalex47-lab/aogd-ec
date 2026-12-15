// Tráfico y Conversión · Web y App al mismo tiempo (canal Total): línea «Web | App» en cada casilla y aviso cuando el total esconde una diferencia.
// Reglas: sentidos opuestos (cada canal al menos el umbral), o un canal con 70 % o más del cambio; parejos no dicen nada; con poco volumen no compara.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    entrarDemo(); const out = {};
    // (1) con el canal en Total: línea Web | App en las casillas de Sesiones, CR, Pedidos y Ticket, y el reparto suma exacto
    let A = analisis(), C = porCanalWA(A), html = panelEcuacion(A);
    out.hayC = !!C; out.lineas = (html.match(/data-canales="linea"/g) || []).length;
    if (C) {
      const esp = C.Web.pedEsp + C.App.pedEsp, pb = A.pedBench;
      out.suma = Math.abs((C.Web.t.ped - C.Web.pedEsp) + (C.App.t.ped - C.App.pedEsp) - (A.total.t.ped - pb)) < 1e-6 && Math.abs(esp - pb) < 1e-6;
      out.sesSuman = C.Web.t.ses + C.App.t.ses === A.total.t.ses;
    }
    // (2) misma altura de casillas
    document.getElementById('panel-resumen').innerHTML = ''; renderResumen(A);
    const hs = [...document.querySelectorAll('#ecuacion > div.grid > div')].map(x => Math.round(x.getBoundingClientRect().height)); out.hs = hs; out.parejas = hs.length >= 4 && Math.max(...hs) - Math.min(...hs) <= 1;
    // (3) con el canal en Web o App no sale nada de esto
    ['Web', 'App'].forEach(c => { S.canal = c; const A2 = analisis(); out['solo' + c] = !porCanalWA(A2) && !/data-canales/.test(panelEcuacion(A2)); }); S.canal = 'Total';
    // (4) reglas del aviso con cifras armadas
    const g = (ped, esp, vol = true) => ({ t: { ped }, pedEsp: esp, volumenOk: vol, baseOk: vol });
    const tx = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); };
    const opuestos = tx(avisoCanales({ Web: g(223, 204), App: g(1090, 1184) }, 1313));
    out.opuestos = /El total esconde una diferencia: Web sube 9\.3 % \(\+19 pedidos\) y App baja 7\.9 % \(−94 pedidos\)/.test(opuestos) && /Ver solo App/.test(opuestos) && /Web \+19 \+ App −94/.test(opuestos) && /= Web \+19/.test(opuestos);
    const conc = tx(avisoCanales({ Web: g(198, 200), App: g(1000, 1184) }, 1198));
    out.conc = /El 99 % del cambio de pedidos viene de App/.test(conc) && /Ver solo App/.test(conc);
    const concW = tx(avisoCanales({ Web: g(300, 200), App: g(1190, 1184) }, 1490));
    out.concWeb = /viene de Web/.test(concW) && /Ver solo Web/.test(concW);
    out.parejos = avisoCanales({ Web: g(212, 208), App: g(1190, 1175) }, 1402) === '';
    out.repartidos = avisoCanales({ Web: g(240, 200), App: g(1250, 1184) }, 1490) === '';   // suben los dos y ninguno llega al 70 %: sin aviso
    const poco = tx(avisoCanales({ Web: g(223, 204), App: g(10, 10, false) }, 233));
    out.poco = /App con poco volumen: no se compara Web contra App/.test(poco);
    out.sinC = avisoCanales(null, 0) === '';
    // (5) el enlace cambia el filtro de canal y la lista desplegable
    verSoloCanal('App'); out.enlace = S.canal === 'App' && document.getElementById('sel-canal').value === 'App'; verSoloCanal('Total');
    // (6) los enlaces llevan a lo que hay que investigar: la vista de la causa, con la fila abierta y resaltada
    const A6 = analisis(), top = alertaDeVeredicto(A6, 'trafico');
    out.hayTop = !!top;
    if (top) {
      irAVeredicto('trafico', false); const dest = destinoAlerta(top); out.vistaTop = S.vista === dest;
      const fila = [...document.querySelectorAll('#panel-' + dest + ' tr[data-clave]')].find(r => r.dataset.clave === top.titulo);
      out.filaAbierta = !fila || (document.getElementById(fila.id.replace('fila-', 'det-')) ? !document.getElementById(fila.id.replace('fila-', 'det-')).classList.contains('hidden') : true);
      out.filaResaltada = !fila || fila.classList.contains('foco-fila');
    }
    cambiarVista('resumen');
    // alerta «Investigar →»: lleva con foco, no a la vista a secas
    out.botonFoco = /onclick="irAFoco\('[a-z]+', &quot;/.test(itemAlerta(A6.alertas[0], true)) || /onclick="irAFoco\('[a-z]+', "/.test(itemAlerta(A6.alertas[0], true));
    // veredicto con mejora: a lo que más rinde por encima de su normal (o al funnel/fuentes si no hay)
    irAVeredicto('conversion', true); out.mejoraVista = ['fuentes', 'campanas', 'dispositivo', 'funnel'].includes(S.vista);
    // «Ver solo App»: cambia el canal y cae en la vista de la causa de ese canal (no se queda en el Resumen)
    cambiarVista('resumen'); verSoloCanal('App'); out.verSoloVista = S.canal === 'App' && S.vista !== 'resumen'; verSoloCanal('Total');
    cambiarVista('resumen');
    out.nan = /NaN|Infinity|undefined/.test(html + document.getElementById('panel-resumen').innerHTML); return out;
  });
  ok('con el canal en Total hay línea Web | App en las cuatro casillas', r.hayC && r.lineas === 4, r);
  ok('el cambio de pedidos del total = Web + App (suma exacta) y las sesiones cuadran', r.suma && r.sesSuman, r);
  ok('las casillas siguen midiendo lo mismo', r.parejas, r.hs);
  ok('con Web o App solo no sale ninguna línea ni aviso', r.soloWeb && r.soloApp, r);
  ok('sentidos opuestos: dice el total esconde una diferencia, con pedidos y reparto', r.opuestos, r);
  ok('concentración: el 99 % del cambio viene de App (y de Web si es el caso)', r.conc && r.concWeb, r);
  ok('parejos o repartidos: no sale aviso', r.parejos && r.repartidos, r);
  ok('con poco volumen no compara', r.poco, r);
  ok('sin datos de canales no hay aviso', r.sinC, r);
  ok('«Ver solo App» cambia el canal y el selector', r.enlace, r);
  ok('el veredicto con problema lleva a la vista de la alerta de mayor impacto, con su fila abierta y resaltada', r.hayTop && r.vistaTop && r.filaAbierta && r.filaResaltada, r);
  ok('«Investigar →» de una alerta lleva con foco al segmento', r.botonFoco, r);
  ok('el veredicto con mejora lleva a lo que más rinde, no al tablero completo', r.mejoraVista, r);
  ok('«Ver solo App» cambia el canal y lleva a la causa, no se queda en el Resumen', r.verSoloVista, r);
  ok('sin NaN, Infinity ni undefined', !r.nan, r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
