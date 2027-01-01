// Botón «?» del glosario (#glo-btn) en los seis tableros que cargan glosario.js (Calendario no lo carga), en 390, 768 y 1280 px:
// queda por encima del indicador #nube-estado sin tocarlo, no tapa el texto de sus mensajes, conserva nombre accesible, área táctil de 44 px y
// su funcionalidad (abre el glosario, busca, se cierra con Escape y devuelve el foco), y al final de la página no tapa contenido.
// Datos sintéticos locales (modo demostración de la página o acciones inventadas en memoria); sin red: lo externo se bloquea y se cuentan las escrituras.
const RAIZ = require('path').resolve(__dirname, '../../../..'); const { chromium } = require('playwright');
const CON_GLOSARIO = ['Acciones', 'Comercial', 'Demanda', 'Promociones', 'Tablero_de_Control_-_Revision_Diaria', 'Trafico_y_Conversion'];
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (typeof x === 'string' ? x : JSON.stringify(x))); }; const escrituras = [];
  for (const f of CON_GLOSARIO.concat(['Calendario'])) for (const [w, h] of [[390, 844], [768, 1024], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort()); await ctx.addInitScript(() => { window.tailwind = {}; }); ctx.on('request', r => { if (!/^file:/.test(r.url()) && r.method() !== 'GET') escrituras.push(f + ' ' + r.method()); });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + RAIZ + '/herramientas/' + f + '.html'); await p.waitForTimeout(1500);
    if (f === 'Calendario') { ok(`${f} · ${w} px · no carga el glosario (control: no hay «?» y el indicador sigue ahí)`, await p.evaluate(() => !document.getElementById('glo-btn') && !!document.getElementById('nube-estado')), ''); ok(`${f} · ${w} px · sin errores de página`, !errs.length, errs); await ctx.close(); continue; }
    const dat = await p.evaluate(async f => { const esp = ms => new Promise(r => setTimeout(r, ms));
      if (f === 'Acciones') { const mk = (i, o) => ({ id: 'a' + o + i, estatus: ['Abierta', 'En proceso', 'Completada', 'Abierta'][i % 4], titulo: 'Acción sintética ' + o + ' ' + i, accion: 'Acción sintética ' + o + ' ' + i, detalle: 'Detalle ' + i, hallazgo: 'Hallazgo ' + i, responsable: ['Ana', 'Luis', 'Marta'][i % 3], fechaCompromiso: i % 5 === 0 ? '2026-12-01' : '2027-01-1' + (i % 9), creada: '2026-12-0' + (1 + i % 8), impacto: i * 100 }); S.raw.rd = Array.from({ length: 12 }, (_, i) => mk(i, 'rd')); S.raw.tc = Array.from({ length: 9 }, (_, i) => mk(i, 'tc')); S.raw.co = Array.from({ length: 9 }, (_, i) => mk(i, 'co')); S.cargado = true; reconstruir(); render(); }
      else if (f !== 'Tablero_de_Control_-_Revision_Diaria') entrarDemo();
      await esp(900); return { alto: document.documentElement.scrollHeight, ventana: innerHeight }; }, f);
    ok(`${f} · ${w} px · hay scroll real para la prueba (${dat.alto} px en ventana de ${dat.ventana} px)`, dat.alto >= dat.ventana + 200, dat);
    // geometría del «?» frente a la barra, para cada estado y mensaje; el contenido bajo el «?» se mide al final de la página
    const medir = (tono, texto) => p.evaluate(async ([tono, texto]) => { nubeEstado(texto, tono); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); await new Promise(r => setTimeout(r, 250));
      const g = document.getElementById('glo-btn'), bar = document.getElementById('nube-estado'), rg = g.getBoundingClientRect(), rb = bar.getBoundingClientRect(), cb = getComputedStyle(bar).display !== 'none';
      const inter = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1;
      const rango = document.createRange(); rango.selectNodeContents(bar); const textoBajo = [...rango.getClientRects()].some(x => x.width > 0 && inter(x, rg));
      // área táctil real: puntos a 21 px del centro deben devolver el botón
      const cx = (rg.left + rg.right) / 2, cy = (rg.top + rg.bottom) / 2, golpe = [[cx - 21, cy], [cx + 21, cy], [cx, cy - 21], [cx, cy + 21]].every(([x, y]) => { const e = document.elementFromPoint(x, y); return e === g; });
      // contenido pintado bajo el «?» (se oculta el botón y la barra para ver qué hay debajo)
      g.style.visibility = 'hidden'; bar.style.visibility = 'hidden'; const bajo = [];
      for (const x of document.querySelectorAll('body *')) { if (x === g || x === bar || bar.contains(x) || !x.offsetParent) continue; const st = getComputedStyle(x); if (st.position === 'fixed' || st.visibility === 'hidden' || /^(SCRIPT|STYLE|TEMPLATE)$/.test(x.tagName)) continue; const hoja = /^(BUTTON|INPUT|SELECT|TEXTAREA|A|IMG|SUMMARY)$/.test(x.tagName) || [...x.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!hoja) continue; const a = x.getBoundingClientRect(); if (!(a.width > 0 && a.height > 0) || !inter(a, rg)) continue; const hit = document.elementFromPoint((Math.max(a.left, rg.left) + Math.min(a.right, rg.right)) / 2, (Math.max(a.top, rg.top) + Math.min(a.bottom, rg.bottom)) / 2); if (hit && x.contains(hit)) bajo.push(x.tagName + ':' + x.textContent.trim().slice(0, 24)); }
      g.style.visibility = ''; bar.style.visibility = '';
      return { barraVisible: cb, solapaBarra: cb && inter(rg, rb), textoBajo: cb && textoBajo, golpe, ancho: Math.round(rg.width), alto: Math.round(rg.height), derecha: Math.round(innerWidth - rg.right), pieAlBoton: Math.round(innerHeight - rg.bottom), barraAlto: Math.round(rb.height), bajo }; }, [tono, texto]);
    const e = await medir('error', 'Modo local (sin conexión a la nube)');
    ok(`${f} · ${w} px · error: el «?» queda por encima de la barra sin tocarla y no tapa su texto`, e.barraVisible && !e.solapaBarra && !e.textoBajo && e.pieAlBoton >= e.barraAlto, e);
    const largo = await medir('error', 'No se pudo guardar el plan: se conserva en este equipo y se reintenta'); ok(`${f} · ${w} px · mensaje largo (hasta 2 líneas): el «?» no lo tapa ni lo toca`, !largo.solapaBarra && !largo.textoBajo && largo.pieAlBoton >= largo.barraAlto, largo);
    const ne = await medir('', 'Guardando…'); ok(`${f} · ${w} px · estado neutro: sin superposición`, !ne.solapaBarra && !ne.textoBajo, ne);
    const oka = await medir('ok', 'Sincronizado'); if (w < 640) ok(`${f} · ${w} px · estado «ok» (barra oculta en móvil): el «?» vuelve al borde inferior y no deja hueco`, !oka.barraVisible && oka.pieAlBoton === 16, oka); else ok(`${f} · ${w} px · estado «ok» visible: sin superposición`, oka.barraVisible && !oka.solapaBarra, oka);
    ok(`${f} · ${w} px · tamaño: ${w < 640 ? '40 px en móvil' : '44 px'}, área táctil de 44 px como mínimo, margen lateral ${w < 640 ? '12' : '16'} px`, (w < 640 ? e.ancho === 40 && e.alto === 40 && e.derecha === 12 : e.ancho === 44 && e.alto === 44 && e.derecha === 16) && e.golpe, e);
    ok(`${f} · ${w} px · al llegar al final de la página el «?» no deja ningún texto ni control debajo`, !e.bajo.length && !largo.bajo.length && !oka.bajo.length, [e.bajo, largo.bajo]);
    // accesibilidad y funcionamiento
    const a = await p.evaluate(() => { const g = document.getElementById('glo-btn'); return { etiqueta: g.getAttribute('aria-label'), tab: g.tabIndex, tag: g.tagName, tipo: g.type, titulo: g.title, contraste: (() => { const lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }; const cs = getComputedStyle(g), [l1, l2] = [lum(cs.color.match(/[\d.]+/g).map(Number)), lum(cs.backgroundColor.match(/[\d.]+/g).map(Number))].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); })() }; });
    ok(`${f} · ${w} px · accesibilidad: botón con nombre «Abrir glosario de términos», enfocable y con contraste ≥ 4,5 : 1`, a.tag === 'BUTTON' && a.etiqueta === 'Abrir glosario de términos' && a.tab === 0 && a.contraste >= 4.5, a);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.focus('#glo-btn'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    const m = await p.evaluate(() => { const d = document.getElementById('glo-modal'); return { abierto: !!d, rol: d && d.querySelector('[role=dialog]') ? 'dialog' : '', terminos: d ? d.querySelectorAll('dt').length : 0 }; });
    await p.fill('#glo-modal input', 'pacing'); await p.waitForTimeout(150); const filtrados = await p.evaluate(() => document.querySelectorAll('#glo-modal dt').length);
    await p.keyboard.press('Escape'); await p.waitForTimeout(150); const cierre = await p.evaluate(() => ({ cerrado: !document.getElementById('glo-modal'), foco: document.activeElement && document.activeElement.id }));
    ok(`${f} · ${w} px · funcionamiento: se abre con el teclado, lista los términos, filtra la búsqueda, cierra con Escape y devuelve el foco al botón`, m.abierto && m.rol === 'dialog' && m.terminos > 10 && filtrados > 0 && filtrados < m.terminos && cierre.cerrado && cierre.foco === 'glo-btn', { m, filtrados, cierre });
    ok(`${f} · ${w} px · sin errores de página`, !errs.length, errs); await ctx.close();
  }
  ok('sin escrituras externas', escrituras.length === 0, escrituras);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
