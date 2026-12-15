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
    out.mejoraTitulo = /Mejora de conversión, no es fuga/.test(mejora); out.mejoraSinFuga = !/Fuga de conversión: 1/.test(mejora); out.mejoraBoton = /Ver qué la impulsa · Paso 2/.test(mejora); out.mejoraSegmento = /1 segmento con fuga de conversión/.test(mejora);
    out.fugaSigue = /Fuga de conversión: 1 alerta/.test(fuga) && /Investigar · Paso 2/.test(fuga);
    // (2b) banda de detalle bajo las casillas: sin guiones vacíos y sin repetir la frase del total cuando el total no cae
    const fg0 = A.fuga, tx = f => { const d = document.createElement('div'); d.innerHTML = panelEcuacion({ ...A, fuga: f }); return d.textContent.replace(/\s+/g, ' '); };
    if (fg0) {
      const solo = tx({ ...fg0, bajoTotal: false, seg: { Dispositivo: null, Fuente: null, 'Campaña': { nombre: 'aw_x', delta: -17.6 } } }), cae = tx({ ...fg0, bajoTotal: true, perdidos: 74, seg: { Dispositivo: { nombre: 'Móvil', delta: -15 }, Fuente: null, 'Campaña': null } });
      out.bandaSolo = /el total no cae/.test(solo) && /Campaña: aw_x \(-17\.6%\)/.test(solo) && !/Dispositivo:/.test(solo) && !/Fuente:/.test(solo) && !/—/.test(solo) && !/De cada 100/.test(solo);
      out.bandaCae = /Dónde se concentra la fuga/.test(cae) && /≈ 74 pedidos menos/.test(cae) && /Dispositivo: Móvil/.test(cae) && !/Campaña:/.test(cae);
    } else { out.bandaSolo = out.bandaCae = true; }
    // (2c) usuarios de GA4: solo si la columna viene completa; reparto exacto entre usuarios y frecuencia; usuarios necesarios para el plan
    const viejo = S.registros.map(r => r.usr); S.registros.forEach(r => { r.usr = null; });
    const sinUsr = panelEcuacion(analisis()) + ''; out.usrNada = !/usuarios por día/.test(sinUsr) && !/Qué mueve las sesiones/.test(sinUsr) && !usuariosAnalisis(analisis());
    S.registros.forEach((r, i) => { r.usr = Math.max(1, Math.round(r.ses / (r.f >= analisis().V.ini ? 1.25 : 1.1))); });
    const AU = analisis(), U = usuariosAnalisis(AU), eqU = (() => { const d = document.createElement('div'); d.innerHTML = panelEcuacion(AU); return d.textContent.replace(/\s+/g, ' '); })();
    out.usrCalc = !!U && Math.abs(U.pU + U.pF - U.dS) < 1e-6 && Math.abs(U.usrDia * U.frec - AU.total.sesDia) < 1e-6;
    out.usrCasilla = /usuarios por día · \d\.\d\d sesiones por usuario \(normal \d\.\d\d\)/.test(eqU);
    out.usrCausa = Math.abs(U.dS) < 1 || /Qué mueve las sesiones: por día (suben|bajan) [\d.]+ %: ([+−][\d.]+ puntos por (más|menos)|sin cambio por) usuarios y ([+−][\d.]+ por (más|menos)|sin cambio por) sesiones por usuario/.test(eqU);
    out.usrResumen = /- Usuarios: ≈ [\d,]+ por día/.test(textoResumenEjecutivo(AU));
    VALOR.k = null; pintarValor(AU); VALOR.k = null; pintarValor(AU); out.usrValor = /Pedidos por usuario \(real\)/.test(document.getElementById('valor-trafico').textContent);
    // cobertura parcial (la mitad de las filas sin usuarios): no se calcula ni se muestra
    S.registros.forEach((r, i) => { if (i % 2) r.usr = null; }); out.usrParcial = !usuariosAnalisis(analisis());
    S.registros.forEach((r, i) => { r.usr = viejo[i]; }); VALOR.k = null;
    // (3) orden y plegado
    const html = document.getElementById('panel-resumen').innerHTML;
    out.valorVisible = !!document.querySelector('section#det-valor') && !document.querySelector('details#det-valor'); out.graficoVisible = !!document.querySelector('section#det-grafico canvas') && !document.querySelector('details#det-grafico');
    out.ordenValor = html.indexOf('id="det-valor"') > 0 && html.indexOf('id="det-valor"') < html.indexOf('Cierre de mes proyectado');
    out.ecuacion = !!document.getElementById('ecuacion') && /Sesiones/.test(html) && html.indexOf('id="ecuacion"') < html.indexOf('id="det-grafico"') && html.indexOf('id="det-grafico"') < html.indexOf('id="det-valor"');
    out.ordenGrafico = html.indexOf('id="det-grafico"') < html.indexOf('Cierre de mes proyectado');
    VALOR.k = null; pintarValor(A); const v = document.getElementById('valor-trafico').textContent; out.valorSinTicket = !/Ticket promedio/.test(v); out.valorTarjetas = /Ingreso por sesión/.test(v) && /Pedidos de clientes recurrentes/.test(v) && /Venta de clientes recurrentes/.test(v) && /Conv\. real/.test(v);
    // (3b) conversión real: con su «lo normal» y, si hay plan, contra la meta de la Revisión Diaria (pedidos reales de Comercial)
    const cd = () => document.getElementById('conv-doble');
    PLANRD.h = { [S.mes]: { ecommerce: Array.from({ length: 31 }, () => ({ sesionesPlan: 5000, pedidosPlan: 120 })), app: Array.from({ length: 31 }, () => ({ sesionesPlan: 1000, pedidosPlan: 50 })) } }; PLANRD.cargado = true;
    VALOR.k = null; pintarValor(A); VALOR.k = null; pintarValor(A);
    const pl = planVentanaRD(A.V.ini, A.V.fin), tc = cd() ? cd().textContent : '', real = cd() ? parseFloat(cd().querySelector('[data-conv="real"]').textContent) : NaN;
    const esper = pl ? pl.ped / pl.ses * 100 : null;
    out.realNormal = /Lo normal \d+\.\d\d%/.test(tc) && !!cd().querySelector('.num-tabular');
    const mm = tc.match(/Meta \(Revisión Diaria\): ([\d.]+)% · vas ([\d.]+) pp (arriba|abajo)/);   // las cifras salen redondeadas a 2 decimales: se compara con tolerancia
    out.metaTexto = !!pl && !!esper && !!mm && Math.abs(parseFloat(mm[1]) - esper) < 0.006 && Math.abs(parseFloat(mm[2]) - Math.abs(real - esper)) < 0.02 && (mm[3] === 'arriba') === (real >= esper - 0.0051);
    PLANRD.h = null; VALOR.k = null; pintarValor(A); VALOR.k = null; pintarValor(A); out.sinMeta = !/Meta \(Revisión Diaria\)/.test(cd() ? cd().textContent : '');
    // (4) cierre: año anterior y plan del mes
    const [y, m] = S.mes.split('-'), mesAA = `${Number(y) - 1}-${m}`, base = S.registros.filter(x => x.f.startsWith(S.mes))[0];
    for (let i = 1; i <= 31; i++) { const f = `${mesAA}-${String(i).padStart(2, '0')}`; ['Web', 'iOS', 'Android'].forEach(c => S.registros.push({ ...base, f, c, ses: 1000, ped: 20, car: 100, chk: 50, pdp: 300 })); }
    PLANRD.h = { [S.mes]: { ecommerce: Array.from({ length: 31 }, () => ({ sesionesPlan: 5000, pedidosPlan: 120 })), app: Array.from({ length: 31 }, () => ({ sesionesPlan: 1000, pedidosPlan: 50 })) } }; PLANRD.cargado = true;
    const A2 = analisis(), pac = panelPacing(A2), txt = pac.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    out.pacAA = new RegExp(etiquetaMes(mesAA) + ': ').test(txt); out.pacPlan = /Plan del mes \(Revisión Diaria\): 186,000/.test(txt) && /Para cumplirlo faltan/.test(txt) && /por día \(ritmo normal/.test(txt); out.pacPedidosNota = /GA4 cuenta más/.test(txt);
    out.pacSinCR = !/CR al cierre/.test(txt) && !/Plan del mes \(Revisión Diaria\): [\d.]+ ?% con pedidos reales/.test(txt) && !/Plan del mes \(Revisión Diaria\): [\d,]+ pedidos/.test(txt);
    const rs = document.getElementById('panel-resumen');
    out.sinSemaforosAparte = !/Tráfico · Sesiones/.test(html) && (html.match(/Mayor fuga vs benchmark/g) || []).length === 0;
    out.unaVezCadaCifra = (html.match(/>Sesiones</g) || []).length === 1 && (html.match(/>CR sesión → pedido · GA4</g) || []).length === 1 && (html.match(/>Pedidos</g) || []).length === 1;
    const fr = renderResumen.toString(); out.pieAlFinal = fr.indexOf('${avisoDatos(V)}') > fr.indexOf('${panelPacing(A)}') && fr.indexOf('${avisoDatos(V)}') > fr.indexOf('${seccionAlertas');
    const dAl = document.getElementById('det-alertas'); out.alertasVisibles = !!dAl && dAl.tagName !== 'DETAILS' && !document.querySelector('details#det-alertas');
    out.alertasDesglose = /en total: \d+ de tráfico .* y \d+ de conversión/.test(dAl ? dAl.textContent : '');
    const cs = [...document.querySelectorAll('#ecuacion > div.grid > div')].map(x => Math.round(x.getBoundingClientRect().height)); out.alturas = cs;
    out.casillasParejas = cs.length >= 4 && Math.max(...cs) - Math.min(...cs) <= 1;
    out.graficoAmbas = /interaction: \{ mode: 'index', intersect: false \}/.test(dibujarGraficoDiario.toString()) && /CR sesión → pedido: /.test(dibujarGraficoDiario.toString()) && /Sesiones: /.test(dibujarGraficoDiario.toString());
    S.registros.forEach(r => { r.usr = Math.max(1, Math.round(r.ses / 1.2)); }); PLANRD.h = { [S.mes]: { ecommerce: Array.from({ length: 31 }, () => ({ sesionesPlan: 5000, pedidosPlan: 120 })), app: Array.from({ length: 31 }, () => ({ sesionesPlan: 1000, pedidosPlan: 50 })) } };
    const txtU = panelPacing(analisis()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); out.usrPlan = /Eso equivale a ≈ [\d,]+ usuarios por día a 1\.20 sesiones por usuario \(ritmo normal: ≈ [\d,]+\)/.test(txtU);
    S.registros.forEach(r => { r.usr = null; }); out.usrPlanSin = !/usuarios por día/.test(panelPacing(analisis()).replace(/<[^>]+>/g, ' '));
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
  ok('la conversión real muestra «lo normal» y su cambio', r.realNormal, r);
  ok('la conversión real se compara con la meta de la Revisión Diaria (arriba/abajo en pp)', r.metaTexto, r);
  ok('sin plan cargado no muestra meta', r.sinMeta, r);
  ok('la banda bajo las casillas: con total que no cae, solo los segmentos con fuga y sin la frase del total', r.bandaSolo, r);
  ok('la banda bajo las casillas: con total que cae, dice cuánto y solo las dimensiones que tienen segmento', r.bandaCae, r);
  ok('sin columna de usuarios no sale ninguna cifra de usuarios', r.usrNada, r);
  ok('usuarios: sesiones = usuarios × frecuencia y las dos partes suman el cambio de sesiones', r.usrCalc && r.usrCausa, r);
  ok('la casilla Sesiones y el resumen ejecutivo traen usuarios y sesiones por usuario', r.usrCasilla && r.usrResumen, r);
  ok('Valor del tráfico trae pedidos por usuario (real)', r.usrValor, r);
  ok('con usuarios en menos del 95 % de las sesiones no se calcula', r.usrParcial, r);
  ok('el cierre dice cuántos usuarios por día hacen falta para el plan', r.usrPlan && r.usrPlanSin, r);
  ok('el cierre muestra el mismo mes del año anterior', r.pacAA, r);
  ok('el cierre muestra el plan del mes y lo que falta por día', r.pacPlan, r);
  ok('el cierre ya no trae tarjeta de CR ni plan de pedidos/CR', r.pacSinCR, r);
  ok('«Cómo vamos» abre el resumen, antes del gráfico y del valor del tráfico', r.ecuacion, r);
  ok('sin semáforos aparte ni tarjeta «Mayor fuga»: cada cifra aparece una sola vez', r.sinSemaforosAparte && r.unaVezCadaCifra, r);
  ok('las advertencias de datos van al pie, después del cierre', r.pieAlFinal, r);
  ok('las alertas están siempre desplegadas y dicen cuántas son de tráfico y de conversión', r.alertasVisibles && r.alertasDesglose, r);
  ok('las casillas de «Cómo vamos» miden lo mismo (ninguna se estira por su veredicto)', r.casillasParejas, r.alturas);
  ok('el gráfico muestra sesiones y CR al poner el cursor sobre cualquier día', r.graficoAmbas, r);
  ok('pedidos al cierre aclara que el plan es de pedidos reales', r.pacPedidosNota, r);
  ok('sin plan cargado no inventa ninguno', r.pacSinPlan, r);
  ok('sin NaN ni Infinity', !r.nan, r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
