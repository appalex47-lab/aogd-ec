// Demanda · negados: la prioridad dice qué hacer con Abasto. Alta = pedir (se repite y hay piezas por cubrir), Media = avisar sin reforzar, Baja = sin refuerzo.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const o = {}; entrarDemo(); S.corte = S.corte || hoyISO(); S.ventasSem = {}; S.prod = [];
    semAb().pzMin = 10;   // estos casos prueban un mínimo de 10; el valor por omisión (1) se prueba al final
    // un renglón por semana (las últimas), en la misma sucursal; piezas = pz
    const prod = (sku, semanas, pz, suc) => { for (let w = SEMANAS - semanas; w < SEMANAS; w++) S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku, producto: 'Prod ' + sku, categoria: 'Cat', sucursal: suc || 'Centro', piezas: pz, veces: 1, monto: pz * 100, sustancia: '' }); };
    S.neg = [];
    prod('ALTA1', 10, 20);            // se repite 10/12 y 20 pzs/sem
    prod('MEDIA1', 10, 3);            // se repite pero solo 3 pzs/sem (el caso de las «3 piezas»)
    prod('BAJA1', 2, 50);             // pocas semanas aunque sean muchas piezas
    prod('LIMITE', 10, 10);           // justo en el mínimo (10)
    prod('JUSTO-', 10, 9);            // un paso abajo
    const L = serieNegados(), g = s => L.find(x => x.sku === s);
    o.alta = g('ALTA1').pri === 'a' && g('ALTA1').aCubrir === 20;
    o.tresPiezas = g('MEDIA1').pri === 'm' && g('MEDIA1').aCubrir === 3;
    o.pocasSemanas = g('BAJA1').pri === 'b' && g('BAJA1').sem === 2;
    o.limite = g('LIMITE').pri === 'a' && g('JUSTO-').pri === 'm';
    o.razones = razonPri(g('ALTA1')).length === 3 && razonPri(g('ALTA1'))[1][1] === 1 && razonPri(g('MEDIA1'))[1][1] === 0 && /solo 3 pzs\/sem por cubrir/.test(razonCorta(g('MEDIA1'))) && /Se repite/.test(razonCorta(g('ALTA1')));
    // el mínimo es configurable
    semAb().pzMin = 3; const L2 = serieNegados(); o.config = L2.find(x => x.sku === 'MEDIA1').pri === 'a' && L2.find(x => x.sku === 'JUSTO-').pri === 'a'; semAb().pzMin = 10;
    // orden: altas, medias, bajas
    o.orden = L.map(x => 'amb'.indexOf(x.pri)).every((v, i, A) => !i || A[i - 1] <= v);
    // pantalla
    S.vista = 'negados'; S._negLista = null; renderTodo(); const t = document.getElementById('panel-negados').innerText;
    o.grupos = /Prioridad alta · pedir abasto · 2 productos/.test(t) && /Prioridad media · avisar, sin reforzar · 2 productos/.test(t) && /Avisar a Abasto y Planeación, sin pedir refuerzo/i.test(t) && /Avisar a Abasto y Planeación: 2 productos/.test(t) && /sin reforzar inventario/.test(t);
    o.pedidoSoloAlta = (() => { let csv = ''; const o0 = window.bajarCSV; window.bajarCSV = (n, f) => { csv = JSON.stringify(f); }; try { pedidoSucursalCSV(); } catch (e) { } window.bajarCSV = o0; return /ALTA1/.test(csv) && /LIMITE/.test(csv) && !/MEDIA1/.test(csv) && !/BAJA1/.test(csv); })();
    // Mínimo visible en la pantalla de negados: con un mínimo alto avisa por qué no hay prioridad alta y deja probar otros mínimos
    semAb().pzMin = 50; S.vista = 'negados'; S.negVista = 'producto'; renderTodo(); const tn = document.getElementById('panel-negados').innerText;
    o.avisoSinAlta = /Hoy ningún producto llega a prioridad alta/.test(tn) && /20 pzs\/sem por cubrir/.test(tn) && !!document.getElementById('pzmin-neg') && [...document.querySelectorAll('#panel-negados button')].some(x => /^5 pzs\/sem → \d+ producto/.test(x.textContent.trim()));
    const b5 = [...document.querySelectorAll('#panel-negados button')].find(x => /^5 pzs\/sem/.test(x.textContent.trim())); b5.click();
    o.fijaMinimo = semAb().pzMin === 5 && serieNegados().filter(x => x.pri === 'a').length >= 2 && !/Hoy ningún producto llega/.test(document.getElementById('panel-negados').innerText) && document.getElementById('pzmin-neg').value === '5';
    semAb().pzMin = 10; fijarPzMin(10); o.vuelve = semAb().pzMin === 10;
    // Regla por omisión (1 pz/sem): lo que dice «Qué hacer» y la prioridad coinciden, y el mínimo de 10 guardado antes se migra una sola vez
    S.config.abasto = { semMin: 6, semAlta: 8, pzMin: 10 }; o.migra = semAb().pzMin === 1 && semAb().v === 2; S.config.abasto = { semMin: 6, semAlta: 8, pzMin: 3, v: 2 }; o.respeta = semAb().pzMin === 3; S.config.abasto = {}; o.defecto = semAb().pzMin === 1;
    S.neg = []; prod('LENZ', 10, 2, 'Sur'); prod('DISP', 7, 1, 'A'); for (let w = SEMANAS - 6; w < SEMANAS; w++) S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku: 'FINO', producto: 'P FINO', categoria: 'C', sucursal: 'S' + w, piezas: 30, veces: 1, monto: 100, sustancia: '' });   // se repite 6 semanas, pero cada sucursal solo 1
    prod('RARO', 3, 40, 'Z');
    const L3 = serieNegados(), q = s => L3.find(x => x.sku === s);
    o.alta2pz = q('LENZ').pri === 'a' && q('LENZ').aCubrir === 2 && /Subir el pedido/.test(diagnosticoNeg(q('LENZ')).hacer);
    o.constanteSinPiezas = q('DISP').pri === 'a';
    o.sinConstancia = q('FINO').pri === 'm' && q('FINO').sem === 6 && q('FINO').aCubrirE === 0 && /No reforzar/.test(diagnosticoNeg(q('FINO')).hacer);
    o.pocasSemanas2 = q('RARO').pri === 'b';
    semAb().pzMin = 5; const L4 = serieNegados(); const lz = L4.find(x => x.sku === 'LENZ'); o.coherente = lz.pri === 'm' && !/Subir el pedido/.test(diagnosticoNeg(lz).hacer) && /Avisar a Abasto/.test(diagnosticoNeg(lz).hacer) && /sin reforzar/.test(diagnosticoNeg(lz).hacer); semAb().pzMin = 1;
    // Acciones: ya no repite las alertas
    S.vista = 'acciones'; renderTodo(); const ta = document.getElementById('panel-acciones').innerText;
    o.accionesSinAlertas = /Compromisos de Demanda/.test(ta) && /«Alertas tempranas»/.test(ta) && !document.querySelector('#panel-acciones [data-alerta], #panel-acciones .tarjeta-alerta') && /Nueva acción/.test(ta);
    o.nombreTab = [...document.querySelectorAll('#tabs-vista button')].map(x => x.textContent.trim()).includes('Acciones') && ![...document.querySelectorAll('#tabs-vista button')].some(x => /Alertas y acciones/.test(x.textContent));
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
