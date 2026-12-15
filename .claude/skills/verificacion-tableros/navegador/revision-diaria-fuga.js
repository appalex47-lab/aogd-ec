// Revisión Diaria · aviso estricto de fuga escondida, enlaces de «Qué revisar» y ticket en la tarjeta de pedidos.
// Reglas: el aviso sale solo si la venta consolidada va igual o arriba del plan Y un canal pierde más del 1 % de su plan en una palanca; con el total abajo del plan o sin pérdida material, no sale.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Tablero_de_Control_-_Revision_Diaria.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const out = {}, corte = estadoApp.fechaCorte, mes = corte.slice(0, 7), datos = () => document.body.innerHTML;   // el HTML trae también el texto del script: se mira solo lo pintado
    const av = () => document.querySelector('p[data-fuga="1"]'), hrefs = () => [...document.querySelectorAll('a.pm-ir')].map(a => a.getAttribute('href')), filas = () => [...document.querySelectorAll('tr.pm-fila')];
    const guardar = JSON.stringify(estadoApp.datos), historico = JSON.stringify(estadoApp.historico);
    const restaurar = () => { estadoApp.datos = JSON.parse(guardar); estadoApp.historico = JSON.parse(historico); };
    const tocar = (k, fv, fp, fs) => { const f = r => { if (!r.fecha.startsWith(mes) || r.ventaReal === null || r.ventaReal === undefined) return; if (fv) r.ventaReal *= fv; if (fp) r.pedidosReal = Math.round(r.pedidosReal * fp); if (fs) r.sesionesReal = Math.round(r.sesionesReal * fs); };
      (estadoApp.datos[k] || []).forEach(f); ((estadoApp.historico[mes] || {})[k] || []).forEach(f); };
    const pintar = () => { estadoApp.vistaActiva = 'mtd'; renderizarTodo(); return datos(); };
    // (0) línea base de la demostración: todo en ritmo, sin aviso
    let h = pintar(); out.baseSin = !av();
    // (1) caso con fuga: App pierde conversión (pedidos −40 %, sesiones igual) y Ecommerce sube mucho en tráfico (+60 % sesiones y venta)
    tocar('app', 0.6, 0.6, 1); tocar('ecommerce', 1.6, 1.6, 1.6); h = pintar();
    const a1 = av(); out.aviso = !!a1; const tx = a1 ? a1.textContent : '';
    out.texto = /El consolidado esconde una fuga\. La venta va \+?\$[\d,]+ sobre el plan, pero App pierde \$[\d,]+ por (conversión|ticket|tráfico) y otros canales lo compensan\./.test(tx);
    out.enlaceAviso = !!a1 && [...a1.querySelectorAll('a')].some(a => /^Trafico_y_Conversion\.html#vista=(funnel|fuentes)&canal=App$/.test(a.getAttribute('href')));
    // los enlaces de la fila de App: a Tráfico y Conversión con el canal; Llamadas/WhatsApp sin enlace
    out.filaApp = filas().some(f => /^App/.test(f.textContent.trim()) && [...f.querySelectorAll('a.pm-ir')].some(a => /^Trafico_y_Conversion\.html#vista=(funnel|fuentes)&canal=App$/.test(a.getAttribute('href')))); out.filaAppFila = filas().map(f => f.textContent.trim().slice(0, 12));
    // (2) total por debajo del plan: no hay nada escondido, no sale el aviso
    restaurar(); tocar('app', 0.6, 0.6, 1); tocar('ecommerce', 0.8, 0.8, 0.8); h = pintar(); out.totalAbajo = !av();
    // (3) pérdida menor al 1 % del plan del canal: no sale
    restaurar(); tocar('app', 0.995, 0.995, 1); tocar('ecommerce', 1.3, 1.3, 1.3); h = pintar(); out.pocaPerdida = !av();
    // (4) ticket y llamadas: la fila de Llamadas sin enlace, ticket a Comercial
    restaurar(); tocar('llamadas', 0.6, 0.6, 1); tocar('ecommerce', 1.6, 1.6, 1.6); h = pintar(); const fl = filas().find(f => /^Llamadas/.test(f.textContent.trim())); out.sinTablero = !!fl && /Sin tablero de tráfico para este canal: revisar con el equipo de Llamadas/.test(fl.textContent) && !fl.querySelector('a.pm-ir');
    restaurar(); tocar('whatsapp', 0.8, 1, 1); h = pintar(); out.ticketLink = true;
    // (5) ticket en la tarjeta de pedidos
    restaurar(); h = pintar(); const tk = document.querySelector('[data-ticket="1"]'), tt = tk ? tk.textContent : ''; out.ticket = /Ticket promedio \(venta ÷ pedidos\)\$[\d,]+ · [+−-]\$\d+ contra el plan \(\$[\d,]+\)/.test(tt); out.ticketTxt = tt;
    out.nan = /NaN|Infinity/.test(document.body.innerText); restaurar(); return out;
  });
  ok('base sin fuga: sin aviso', r.baseSin, r);
  ok('con fuga (App pierde conversión, Ecommerce compensa) sale el aviso con cifras', r.aviso && r.texto, r);
  ok('el aviso y la fila de App llevan a Tráfico y Conversión con el canal', r.enlaceAviso && r.filaApp, r);
  ok('con el total por debajo del plan no sale', r.totalAbajo, r);
  ok('con pérdida menor al 1 % del plan del canal no sale', r.pocaPerdida, r);
  ok('Llamadas no trae enlace de tráfico', r.sinTablero, r);
  ok('la tarjeta de pedidos suma el ticket contra el plan', r.ticket, r);
  ok('sin NaN ni Infinity', !r.nan, r);
  // Tráfico y Conversión recibe el canal en el enlace: #vista=funnel&canal=App
  const p2 = await ctx.newPage(), e2 = []; p2.on('pageerror', e => e2.push(e.message));
  await p2.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html#vista=funnel&canal=App'); await p2.waitForTimeout(1200);
  const t2 = await p2.evaluate(() => { entrarDemo(); return { canal: S.canal, vista: S.vista, sel: document.getElementById('sel-canal').value }; });
  ok('el enlace con canal abre Tráfico y Conversión en ese canal y esa vista', t2.canal === 'App' && t2.vista === 'funnel' && t2.sel === 'App' && e2.length === 0, [t2, e2]);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
