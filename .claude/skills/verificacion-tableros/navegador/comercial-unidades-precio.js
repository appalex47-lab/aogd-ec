// Comercial · ¿unidades o precio? Cada categoría reparte su cambio de venta contra lo normal entre unidades y precio por unidad (suma exacta)
// y la recomendación de recuperación cambia según la causa. Sin base, sin unidades, con poco volumen o con cambio menor a 2 %: no se reparte.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Comercial.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const out = {}, cerca = (a, b2) => Math.abs(a - b2) < 1e-6;
    const med = causaUP({ v: 27046, u: 910, vb: 30457, ub: 1000, sh: 5 }), beb = causaUP({ v: 72592, u: 970, vb: 84112, ub: 1000, sh: 20 }), der = causaUP({ v: 45900, u: 1020, vb: 40800, ub: 1000, sh: 12 });
    out.suma = [med, beb, der].every(q => q && cerca(q.eu + q.ep, q.dV));
    out.med = med.dom === 'unidades' && Math.round(med.eu) === -2708 && Math.round(med.ep) === -703;
    out.beb = beb.dom === 'precio' && Math.round(beb.eu) === -2382 && Math.round(beb.ep) === -9138;
    out.der = der.dom === 'precio' && der.dV > 0;
    out.mixta = causaUP({ v: 80, u: 80, vb: 100, ub: 100, sh: 5 }) === null || causaUP({ v: 64, u: 80, vb: 100, ub: 100, sh: 5 }).dom === 'mixta';
    // no se reparte
    out.sinReparto = causaUP({ v: 90, u: 90, vb: 100, ub: 100, sh: 0.5 }) === null && causaUP({ v: 99, u: 99, vb: 100, ub: 100, sh: 5 }) === null && causaUP({ v: 90, u: 90, vb: 100, ub: 0, sh: 5 }) === null
      && causaUP({ v: 90, u: 0, vb: 100, ub: 100, sh: 5 }) === null && causaUP({ v: 90, u: 90, vb: null, ub: null, sh: 5 }) === null && causaUP({ v: 0, u: 0, vb: 100, ub: 100, sh: 5 }) === null;
    // parejos y con signos opuestos (unidades suben, precio baja): el título dice quién compensa y la recomendación va al factor mayor
    const op = causaUP({ v: 90, u: 130, vb: 100, ub: 100, sh: 5 }), opT = textoCat({ c: { n: 'O', v: 90, u: 130, vb: 100, ub: 100, sh: 5 }, m: null, cierre: 87, brecha: -1, g: -20, sube: 0, baja: 0, rc: {}, gr: 'r' });
    out.opuestos = !!op && op.opuestos && op.rec === op.mayor && /el (precio|unidades) lo compensa en parte/.test(opT.que.replace(/<[^>]+>/g, ''));
    // textos y recomendación según la causa
    const base = c => ({ c, m: null, cierre: 87, brecha: -20371, g: -11.2, sube: 0, baja: 0, rc: {}, gr: 'r' });
    const tx = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    const tM = textoCat(base({ n: 'Medicamentos', v: 27046, u: 910, vb: 30457, ub: 1000, sh: 5 })), tB = textoCat(base({ n: 'Bebé', v: 72592, u: 970, vb: 84112, ub: 1000, sh: 20 })), tG = textoCat(base({ n: 'X', v: 27046, u: 910, vb: 30457, ub: null, sh: 5 }));
    out.textoUnid = /Pierde por unidades: unidades −9\.0 % \(−\$2,708\) y precio por unidad −2\.4 % \(−\$703\)\. Suman −\$3,411\./.test(tx(tM.que)) && /disponibilidad/.test(tM.hacer) && /Demanda\.html#vista=negados/.test(tM.hacer);
    out.textoPrecio = /Pierde por precio/.test(tx(tB.que)) && /promociones, descuentos y cambio de mezcla/.test(tB.hacer) && /cambiarVista\('productos'\)/.test(tB.hacer);
    out.generico = !/Pierde/.test(tx(tG.que)) && /Revisar precio y promociones publicadas \(B8\) y los negados de la categoría\./.test(tG.hacer);
    const tD = textoCat({ ...base({ n: 'Dermo', v: 45900, u: 1020, vb: 40800, ub: 1000, sh: 12 }), gr: 'i', cierre: 110, g: 29.7, sube: 2, rc: { desde: '2026-12-01' } });
    out.impulsar = /Crece sobre todo por precio/.test(tx(tD.que)) && /El volumen casi no se mueve/.test(tD.hacer);
    // demostración: la tarjeta aparece, cada categoría suma exacto y no hay NaN
    entrarDemo(); cambiarVista('resumen'); const A = analizar(), L = A.cats.map(c => ({ c, q: causaUP(c) })).filter(x => x.q);
    out.demoCats = L.length >= 2 && L.every(x => cerca(x.q.eu + x.q.ep, x.c.v - x.c.vb));
    const det = document.getElementById('det-resumen-porque'); if (det) det.open = true; S.porQue = true; renderResumen(A);
    const card = document.querySelector('[data-up="1"]'); out.tarjeta = !!card && /unidades \+ precio por unidad = su cambio de venta/.test(card.textContent);
    out.nan = /NaN|Infinity|undefined/.test(document.getElementById('panel-resumen').innerText);
    cambiarVista('categorias'); out.filas = document.querySelectorAll('[data-causa-up]').length > 0;
    out.nan2 = /NaN|Infinity|undefined/.test(document.getElementById('panel-categorias').innerText); return out;
  });
  ok('unidades + precio = cambio de la categoría (exacto)', r.suma && r.demoCats, r);
  ok('Medicamentos: pierde por unidades (−$2,708 y −$703)', r.med, r);
  ok('Bebé y maternidad: pierde por precio (−$9,138 y −$2,382)', r.beb, r);
  ok('Dermocosmética: crece por precio', r.der, r);
  ok('sin base, sin unidades, poco volumen o cambio menor a 2 %: no se reparte', r.sinReparto, r);
  ok('por unidades: dice disponibilidad y enlaza a Negados', r.textoUnid, r);
  ok('por precio: dice promociones y mezcla y enlaza a Estrella vs. ancla', r.textoPrecio, r);
  ok('si una causa compensa a la otra, el título lo dice y la recomendación va a la mayor', r.opuestos, r);
  ok('sin causa calculable: queda la recomendación de siempre', r.generico, r);
  ok('categoría que crece por precio: avisa que el volumen no se mueve', r.impulsar, r);
  ok('la tarjeta «unidades y precio» sale en «Por qué se movió la venta» y las filas traen la causa', r.tarjeta && r.filas, r);
  ok('sin NaN ni undefined', !r.nan && !r.nan2, r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
