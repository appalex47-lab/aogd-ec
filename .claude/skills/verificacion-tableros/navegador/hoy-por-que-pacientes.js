// Revisión Diaria · Excepciones del corte: (1) llamadas y mensajes se llaman así, no «sesiones»; (2) los canales en o sobre su pacing
// explican por qué van arriba; (3) cada canal muestra pacientes nuevos y recurrentes (mismo cálculo que el puente de la Revisión Diaria).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Tablero_de_Control_-_Revision_Diaria.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const corte = estadoApp.fechaCorte, mes = corte.slice(0, 7), out = {};
    // Escenario controlado: App bajo plan; Llamadas arriba (más llamadas, conversión y ticket); WhatsApp arriba por conversión con menos mensajes
    const poner = (k, o) => (estadoApp.datos[k] || []).forEach(x => { if (x.fecha.startsWith(mes) && x.fecha <= corte) Object.assign(x, { ventaPlan: 1000, pedidosPlan: 10, sesionesPlan: 100 }, o); });
    poner('ecommerce', { ventaReal: 1000, pedidosReal: 10, sesionesReal: 100 }); poner('app', { ventaReal: 600, pedidosReal: 8, sesionesReal: 100 });
    poner('llamadas', { ventaReal: 1920, pedidosReal: 16, sesionesReal: 120 }); poner('whatsapp', { ventaReal: 1300, pedidosReal: 13, sesionesReal: 50 });
    estadoApp.vista = 'mtd'; estadoApp.dhGrp = { alta: true, media: true, sin: true, ok: true }; const pc = (c, a, b) => ({ venta: a + b, vn: a, vr: b, cn: Math.round(a / 100), cr: Math.round(b / 100), ok: true });
    const m = new Map([['Web', pc('w', 1000, 5000)], ['App', pc('a', 2000, 3000)], ['Llamadas', pc('l', 4000, 9000)], ['WhatsApp', pc('x', 500, 1500)], ['Total', pc('t', 7500, 18500)]]);
    NR.k = 'prueba'; NR.datos = { cur: m, prev: new Map([...m].map(([k, v]) => [k, { ...v, cn: Math.round(v.cn * 0.8), cr: Math.round(v.cr * 1.1) }])), base: true, mes: null, baseMes: false };
    const origCargar = cargarNuevosRec; window.cargarNuevosRec = () => {};
    try { renderizarDecidirHoy(); } catch (e) { out.err = e.message; }
    const el = document.getElementById('decidir-hoy'); out.txt = el ? el.textContent.replace(/\s+/g, ' ') : '';
    out.L = clasificarExcepcionesHoy().map(x => ({ n: x.nombre, g: x.g, causa: x.causa, por: (x.por || []).map(q => q[0]).join('/') }));
    return out;
  });
  const L = n => (r.L || []).find(x => x.n === n) || {};
  ok('hay excepciones y la tabla se pinta', r.txt.length > 200 && !r.err, r);
  ok('Llamadas usa «Llamadas» y no «Sesiones» en el por qué', /Llamadas/.test(L('Llamadas').por || '') && !/Sesiones/.test(L('Llamadas').por || ''), L('Llamadas'));
  ok('WhatsApp usa «Mensajes» en el por qué', /Mensajes/.test(L('WhatsApp').por || ''), L('WhatsApp'));
  ok('Ecommerce y App conservan «Sesiones»', /Sesiones/.test(L('App').por || ''), L('App'));
  ok('canal arriba de su plan explica qué lo impulsa', /impuls/.test(L('Llamadas').causa || ''), L('Llamadas'));
  ok('Llamadas arriba por llamadas, conversión y ticket', /llamadas/.test(L('Llamadas').causa) && /conversión/.test(L('Llamadas').causa) && /ticket/.test(L('Llamadas').causa), L('Llamadas'));
  ok('el canal bajo su plan sigue diciendo qué afecta', /afecta/.test(L('App').causa || ''), L('App'));
  ok('aparece «Pacientes: … nuevos … recurrentes» por canal', (r.txt.match(/Pacientes:/g) || []).length >= 3, (r.txt.match(/Pacientes:/g) || []).length);
  ok('compara pacientes contra el año anterior', /Contra el año anterior: nuevos/.test(r.txt), r.txt.slice(0, 300));
  ok('sin NaN ni Infinity', !/NaN|Infinity/.test(r.txt));
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
