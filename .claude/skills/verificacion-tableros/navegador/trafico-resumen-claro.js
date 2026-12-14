// Tráfico y Conversión · Resumen: (1) advertencias de datos cerradas; (2) si el total mejora no se llama crisis ni fuga y se invita a ver qué lo empuja;
// (3) Valor del tráfico y Comportamiento diario visibles (no plegados) y antes del cierre de mes, sin repetir el ticket; (4) cierre con año anterior y plan del mes.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(async () => {
    entrarDemo(); const out = {}, A = analisis();
    // (1) advertencias: una fila con más pedidos que sesiones
    const V = A.V, fila = S.registros.find(x => x.f >= V.bIni && x.f <= V.fin); const copia = { ...fila }; fila.ped = fila.ses + 5;
    document.body.insertAdjacentHTML('beforeend', '<div id="t-aviso">' + avisoDatos(V) + '</div>'); const d = document.querySelector('#t-aviso details');
    out.avisoDetails = !!d; out.avisoAbierto = d ? d.open : null; out.avisoTexto = d ? d.querySelector('summary').textContent.trim() : ''; Object.assign(fila, copia);
    // (2) semáforos con el total al alza y un segmento con fuga
    const fake = (dSes, dCR) => ({ total: { baseOk: true, sesDia: 1000 * (1 + dSes / 100), sesDiaB: 1000, cr: 0.0180, crB: 0.0152, delta: dCR, t: {} }, alertas: [{ sev: 'alta', nivel: 'alta', causa: { tipo: 'conversion' } }] });
    const vtxt = v => Object.values(v).map(x => x.titulo + ' ' + x.resto + ' ' + x.boton.replace(/<[^>]+>/g, '')).join(' ');
    const mejora = vtxt(veredictos(fake(-15.5, 18.4))), fuga = vtxt(veredictos(fake(-15.5, -20)));
    out.mejoraTitulo = /Mejora de conversión, no es fuga/.test(mejora); out.mejoraSinFuga = !/Fuga de conversión: 1/.test(mejora); out.mejoraBoton = /Ver qué la impulsa en Paso 2/.test(mejora); out.mejoraSegmento = /1 segmento con fuga de conversión/.test(mejora);
    out.fugaSigue = /Fuga de conversión: 1 alerta/.test(fuga) && /Investigar en Paso 2/.test(fuga);
    // (3) orden y plegado
    const html = document.getElementById('panel-resumen').innerHTML;
    out.valorVisible = !!document.querySelector('section#det-valor') && !document.querySelector('details#det-valor'); out.graficoVisible = !!document.querySelector('section#det-grafico canvas') && !document.querySelector('details#det-grafico');
    out.ordenValor = html.indexOf('id="det-valor"') > 0 && html.indexOf('id="det-valor"') < html.indexOf('Cierre de mes proyectado');
    out.ecuacion = !!document.getElementById('ecuacion') && /Sesiones/.test(html) && html.indexOf('id="ecuacion"') < html.indexOf('id="det-grafico"') && html.indexOf('id="det-grafico"') < html.indexOf('id="det-valor"');
    out.ordenGrafico = html.indexOf('id="det-grafico"') < html.indexOf('Cierre de mes proyectado');
    VALOR.k = null; pintarValor(A); const v = document.getElementById('valor-trafico').textContent; out.valorSinTicket = !/Ticket promedio/.test(v); out.valorTarjetas = /Ingreso por sesión/.test(v) && /Pedidos de clientes recurrentes/.test(v) && /Venta de clientes recurrentes/.test(v) && /Conv\. real/.test(v);
    // (4) cierre: año anterior y plan del mes
    const [y, m] = S.mes.split('-'), mesAA = `${Number(y) - 1}-${m}`, base = S.registros.filter(x => x.f.startsWith(S.mes))[0];
    for (let i = 1; i <= 31; i++) { const f = `${mesAA}-${String(i).padStart(2, '0')}`; ['Web', 'iOS', 'Android'].forEach(c => S.registros.push({ ...base, f, c, ses: 1000, ped: 20, car: 100, chk: 50, pdp: 300 })); }
    PLANRD.h = { [S.mes]: { ecommerce: Array.from({ length: 31 }, () => ({ sesionesPlan: 5000, pedidosPlan: 120 })), app: Array.from({ length: 31 }, () => ({ sesionesPlan: 1000, pedidosPlan: 50 })) } }; PLANRD.cargado = true;
    const A2 = analisis(), pac = panelPacing(A2), txt = pac.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    out.pacAA = new RegExp(etiquetaMes(mesAA) + ': ').test(txt); out.pacPlan = /Plan del mes \(Revisión Diaria\): 186,000/.test(txt) && /Para cumplirlo faltan/.test(txt) && /por día \(ritmo normal/.test(txt); out.pacPedidosNota = /GA4 cuenta más/.test(txt);
    out.pacSinCR = !/CR al cierre/.test(txt) && !/Plan del mes \(Revisión Diaria\): [\d.]+ ?% con pedidos reales/.test(txt) && !/Plan del mes \(Revisión Diaria\): [\d,]+ pedidos/.test(txt);
    const rs = document.getElementById('panel-resumen');
    out.sinSemaforosAparte = !/Tráfico · Sesiones/.test(html) && (html.match(/Mayor fuga vs benchmark/g) || []).length === 0;
    out.unaVezCadaCifra = (html.match(/>Sesiones</g) || []).length === 1 && (html.match(/>CR sesión → pedido</g) || []).length === 1 && (html.match(/>Pedidos</g) || []).length === 1;
    const fr = renderResumen.toString(); out.pieAlFinal = fr.indexOf('${avisoDatos(V)}') > fr.indexOf('${panelPacing(A)}') && fr.indexOf('${avisoDatos(V)}') > fr.indexOf('${seccionAlertas');
    const dAl = document.getElementById('det-alertas'); out.alertasPlegable = !dAl || (dAl.tagName === 'DETAILS' && /Alertas/.test(dAl.querySelector('summary').textContent));
    PLANRD.h = null; out.pacSinPlan = !/Plan del mes \(Revisión Diaria\)/.test(panelPacing(analisis()));
    out.nan = /NaN|Infinity/.test(html + pac); return out;
  });
  ok('advertencias de datos: es un desplegable cerrado', r.avisoDetails && r.avisoAbierto === false, r);
  ok('advertencias: el resumen dice «Ver advertencias de datos (n)»', /^Ver advertencias de datos \(\d+\)$/.test(r.avisoTexto), r.avisoTexto);
  ok('total al alza: «Mejora de conversión, no es fuga» y no «Fuga de conversión»', r.mejoraTitulo && r.mejoraSinFuga, r);
  ok('mejora: invita a ver qué la impulsa en el Paso 2 y menciona el segmento con fuga', r.mejoraBoton && r.mejoraSegmento, r);
  ok('total a la baja: sigue diciendo «Fuga de conversión» e «Investigar»', r.fugaSigue, r);
  ok('Valor del tráfico y Comportamiento diario ya no están plegados', r.valorVisible && r.graficoVisible, r);
  ok('van antes del cierre de mes proyectado', r.ordenValor && r.ordenGrafico, r);
  ok('Valor del tráfico no repite el ticket y conserva sus tarjetas y la conversión real/GA4', r.valorSinTicket && r.valorTarjetas, r);
  ok('el cierre muestra el mismo mes del año anterior', r.pacAA, r);
  ok('el cierre muestra el plan del mes y lo que falta por día', r.pacPlan, r);
  ok('el cierre ya no trae tarjeta de CR ni plan de pedidos/CR', r.pacSinCR, r);
  ok('«Cómo vamos» abre el resumen, antes del gráfico y del valor del tráfico', r.ecuacion, r);
  ok('sin semáforos aparte ni tarjeta «Mayor fuga»: cada cifra aparece una sola vez', r.sinSemaforosAparte && r.unaVezCadaCifra, r);
  ok('las advertencias de datos van al pie, después del cierre', r.pieAlFinal, r);
  ok('las alertas van en una sección plegable', r.alertasPlegable, r);
  ok('pedidos al cierre aclara que el plan es de pedidos reales', r.pacPedidosNota, r);
  ok('sin plan cargado no inventa ninguno', r.pacSinPlan, r);
  ok('sin NaN ni Infinity', !r.nan, r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
