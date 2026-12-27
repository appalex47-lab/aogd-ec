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
    semAb().pzAuto = false; semAb().pzMin = 10; semAb().moMin = 1e9;   // estos casos prueban un mínimo de 10 piezas y sin la vía del dinero; el valor por omisión (1) se prueba al final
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
    o.tresPiezas = g('MEDIA1').pri === 'm' && g('MEDIA1').estado === 'minimo' && g('MEDIA1').aCubrir === 3;   // se repite en la misma sucursal con pocas piezas: avisar, surtido mínimo
    o.pocasSemanas = g('BAJA1').estado === 'formando' && g('BAJA1').sem === 2;   // 2 semanas con 50 pzs: se está formando, se avisa
    o.limite = g('LIMITE').pri === 'a' && g('JUSTO-').pri === 'm' && g('JUSTO-').estado === 'minimo';
    o.razones = razonPri(g('ALTA1')).length === 3 && razonPri(g('ALTA1'))[1][1] === true && razonPri(g('MEDIA1'))[1][1] === false && /surtido mínimo/.test(razonCorta(g('MEDIA1'))) && /Ya está pasando/.test(razonCorta(g('ALTA1')));
    // el mínimo es configurable
    semAb().pzMin = 3; const L2 = serieNegados(); o.config = L2.find(x => x.sku === 'MEDIA1').pri === 'a' && L2.find(x => x.sku === 'JUSTO-').pri === 'a'; semAb().pzMin = 10;
    // orden: altas, medias, bajas
    o.orden = L.map(x => 'amb'.indexOf(x.pri)).every((v, i, A) => !i || A[i - 1] <= v);
    // pantalla
    S.vista = 'negados'; S._negLista = null; renderTodo(); const t = document.getElementById('panel-negados').innerText;
    o.grupos = /Pedir a Abasto · ya está pasando · 2 productos/.test(t) && /Avisar a Abasto · se está formando, repartido o con surtido mínimo · 3 productos/.test(t) && /Avisar a Abasto y Planeación, sin pedir refuerzo/i.test(t) && /Avisar a Abasto y Planeación: 3 productos/.test(t) && /2 con surtido mínimo/.test(t) && /tener al menos 9 en Centro/.test(t) && /sin reforzar inventario/.test(t);
    o.pedidoSoloAlta = (() => { let csv = ''; const o0 = window.bajarCSV; window.bajarCSV = (n, f) => { csv = JSON.stringify(f); }; try { pedidoSucursalCSV(); } catch (e) { } window.bajarCSV = o0; return /ALTA1/.test(csv) && /LIMITE/.test(csv) && !/MEDIA1/.test(csv) && !/BAJA1/.test(csv); })();
    // Mínimo visible en la pantalla de negados: con un mínimo alto avisa por qué no hay prioridad alta y deja probar otros mínimos
    semAb().pzMin = 50; S.vista = 'negados'; S.negVista = 'producto'; renderTodo(); const tn = document.getElementById('panel-negados').innerText;
    o.avisoSinAlta = /Hoy ningún producto llega a prioridad alta/.test(tn) && /20 pzs\/sem por cubrir/.test(tn) && !!document.getElementById('pzmin-neg') && [...document.querySelectorAll('#panel-negados button')].some(x => /^5 pzs\/sem → \d+ producto/.test(x.textContent.trim()));
    const b5 = [...document.querySelectorAll('#panel-negados button')].find(x => /^5 pzs\/sem/.test(x.textContent.trim())); b5.click();
    o.fijaMinimo = semAb().pzMin === 5 && serieNegados().filter(x => x.pri === 'a').length >= 2 && !/Hoy ningún producto llega/.test(document.getElementById('panel-negados').innerText) && document.getElementById('pzmin-neg').value === '5';
    semAb().pzMin = 10; fijarPzMin(10); o.vuelve = semAb().pzMin === 10;
    // Regla por omisión (1 pz/sem): lo que dice «Qué hacer» y la prioridad coinciden, y el mínimo de 10 guardado antes se migra una sola vez
    S.config.abasto = { semMin: 6, semAlta: 8, pzMin: 10 }; o.migra = semAb().pzMin === 1 && semAb().v === 2; S.config.abasto = { semMin: 6, semAlta: 8, pzMin: 3, v: 2 }; o.respeta = semAb().pzMin === 3; S.config.abasto = {}; o.defecto = semAb().pzMin === 1 && semAb().pzAuto === true && semAb().cap === null; semAb().pzAuto = false; semAb().moMin = 1e9;
    S.neg = []; prod('LENZ', 10, 2, 'Sur'); prod('DISP', 7, 1, 'A'); for (let w = SEMANAS - 6; w < SEMANAS; w++) S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku: 'FINO', producto: 'P FINO', categoria: 'C', sucursal: 'S' + w, piezas: 30, veces: 1, monto: 100, sustancia: '' });   // se repite 6 semanas, pero cada sucursal solo 1
    prod('RARO', 3, 40, 'Z');
    const L3 = serieNegados(), q = s => L3.find(x => x.sku === s);
    o.alta2pz = q('LENZ').pri === 'a' && q('LENZ').aCubrir === 2 && /Subir el pedido/.test(diagnosticoNeg(q('LENZ')).hacer);
    o.constanteSinPiezas = q('DISP').pri === 'a';
    o.sinConstancia = q('FINO').estado === 'repartido' && q('FINO').pri === 'm' && q('FINO').sem === 6 && q('FINO').aCubrirE === 0 && /surtido central/.test(diagnosticoNeg(q('FINO')).hacer);
    o.pocasSemanas2 = q('RARO').estado === 'pedir' && q('RARO').racha === 3 && q('RARO').nPat === 1;   // 3 semanas seguidas con 40 pzs en una sucursal: patrón seguido, aunque sean menos de 6 de 12
    semAb().pzMin = 5; const L4 = serieNegados(); const lz = L4.find(x => x.sku === 'LENZ'); o.coherente = lz.pri === 'm' && lz.estado === 'minimo' && !/Subir el pedido/.test(diagnosticoNeg(lz).hacer) && /surtido mínimo/.test(diagnosticoNeg(lz).hacer) && /al menos 2 en Sur/.test(diagnosticoNeg(lz).hacer); semAb().pzMin = 1;
    // Acciones: ya no repite las alertas
    S.vista = 'acciones'; renderTodo(); const ta = document.getElementById('panel-acciones').innerText;
    o.accionesSinAlertas = /Compromisos de Demanda/.test(ta) && /«Alertas tempranas»/.test(ta) && !document.querySelector('#panel-acciones [data-alerta], #panel-acciones .tarjeta-alerta') && /Nueva acción/.test(ta);
    o.nombreTab = [...document.querySelectorAll('#tabs-vista button')].map(x => x.textContent.trim()).includes('Acciones') && ![...document.querySelectorAll('#tabs-vista button')].some(x => /Alertas y acciones/.test(x.textContent));
    // Metodología: persistencia + magnitud + tendencia (negados, vistas de GA4 y unidades vendidas), con cuatro estados
    semAb().pzAuto = false; semAb().pzMin = 1; semAb().moMin = null; S.neg = []; S.ga4 = {}; S.ventasSem = {};
    const raw = (sku, w, pz, suc, monto) => S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku, producto: 'Prod ' + sku, categoria: 'Cat', sucursal: suc, piezas: pz, veces: 1, monto, sustancia: '' });
    for (let w = SEMANAS - 10; w < SEMANAS; w++) raw('PEDIR', w, 2, 'Sur', 200);
    for (let w = 0; w < 8; w++) raw('RECUP', w, 5, 'Sur', 500);
    for (let w = SEMANAS - 2; w < SEMANAS; w++) raw('FORM', w, 3, 'Sur', 300);
    for (let w = SEMANAS - 6; w < SEMANAS; w++) raw('REPAR', w, 30, 'S' + w, 30);   // muchas piezas, poco dinero, sin constancia
    for (let w = SEMANAS - 9; w < SEMANAS; w++) raw('CENTRAL', w, 1, 'S' + w, 9000);   // mucho dinero, repartido en sucursales distintas cada semana
    for (let w = SEMANAS - 4; w < SEMANAS; w++) raw('SEG', w, 5, 'Sur', 500);   // 4 semanas seguidas en una sucursal
    raw('OCAS', 3, 20, 'A', 8000); raw('OCAS', 8, 20, 'B', 8000); raw('OCAS', 11, 20, 'C', 8000);   // varias sucursales, una vez cada una
    for (let w = 0; w < 8; w++) raw('RECSUC', w, 4, 'Vieja', 400); for (let w = SEMANAS - 7; w < SEMANAS; w++) raw('RECSUC', w, 3, 'Activa', 300);
    for (let w = SEMANAS - 8; w < SEMANAS; w++) raw('DINERO', w, 1, 'Sur', 5000);
    for (let k = 0; k < 6; k++) for (let w = SEMANAS - 8; w < SEMANAS; w++) raw('BAJO' + k, w, 1, 'Sur', 20);
    raw('VISTAS', SEMANAS - 1, 8, 'Sur', 800); raw('SINVIS', SEMANAS - 1, 8, 'Sur', 800);
    S.ga4.VISTAS = { vis: [5, 5, 5, 5, 5, 5, 5, 5, 8, 9, 10, 12], car: Array(12).fill(0) }; S.ga4.PEDIR = { vis: [30, 30, 30, 30, 30, 30, 30, 30, 10, 10, 10, 10], car: Array(12).fill(0) };
    S.ventasSem.PEDIR = Array(12).fill(20);
    semAb().pzMin = 3; const L5 = serieNegados(); semAb().pzMin = 1; const L6 = serieNegados(), e = (L, k) => L.find(x => x.sku === k);
    o.estPedir = e(L6, 'PEDIR').estado === 'pedir' && e(L6, 'PEDIR').pri === 'a' && e(L6, 'PEDIR').racha === 10;
    o.estRecuperado = e(L6, 'RECUP').estado === 'vigilar' && e(L6, 'RECUP').pri === 'b' && e(L6, 'RECUP').racha === 0 && /ya no se niega/.test(razonCorta(e(L6, 'RECUP')));
    o.estFormando = e(L6, 'FORM').estado === 'formando' && e(L6, 'FORM').pri === 'm' && e(L6, 'FORM').sube && /Todavía no es constante/.test(diagnosticoNeg(e(L6, 'FORM')).que);
    o.estRepartido = e(L6, 'REPAR').estado === 'repartido' && e(L6, 'REPAR').pri === 'm' && /sin una sucursal con constancia/.test(razonCorta(e(L6, 'REPAR'))) && /surtido central/.test(diagnosticoNeg(e(L6, 'REPAR')).hacer);
    // Se cubre la sucursal, no el producto: mucho dinero repartido en sucursales sin patrón NO es «Pedir»
    o.dineroSinPatron = e(L6, 'CENTRAL').estado === 'repartido' && e(L6, 'CENTRAL').nPat === 0 && e(L6, 'CENTRAL').aCubrir === 0 && e(L6, 'CENTRAL').pri === 'm';
    o.patronSeguido = e(L6, 'SEG').estado === 'pedir' && e(L6, 'SEG').nPat === 1 && e(L6, 'SEG').sucl[0].sem === 4 && e(L6, 'SEG').sucl[0].racha === 4 && e(L6, 'SEG').aCubrir === 5;   // 4 semanas seguidas aunque no lleguen a 6 de 12
    o.sinPatronOcasional = e(L6, 'OCAS').nPat === 0 && e(L6, 'OCAS').estado !== 'pedir' && e(L6, 'OCAS').sucl.every(x => !x.pat);
    o.sucursalYaNoNiega = e(L6, 'RECSUC').sucl.find(x => x.suc === 'Vieja').pat === false && e(L6, 'RECSUC').sucl.find(x => x.suc === 'Activa').pat === true && e(L6, 'RECSUC').aCubrir === 3;
    o.dineroRescata = e(L5, 'DINERO').estado === 'pedir' && e(L5, 'BAJO0').estado === 'minimo' && e(L5, 'BAJO0').pri === 'm';   // pocas piezas (1 < 3) pero mucho dinero
    o.dineroEditable = (() => { semAb().pzMin = 3; semAb().moMin = 1e6; const L = serieNegados(); const r = e(L, 'DINERO').estado !== 'pedir'; semAb().moMin = null; semAb().pzMin = 1; return r; })();
    o.vistasFormando = e(L6, 'VISTAS').estado === 'formando' && e(L6, 'VISTAS').visTend === 'alza' && e(L6, 'SINVIS').estado === 'vigilar';
    o.lecturaDemanda = e(L6, 'PEDIR').visTend === 'baja' && e(L6, 'PEDIR').venTend === 'estable' && /reponer sin sobrepedir/.test(diagnosticoNeg(e(L6, 'PEDIR')).hacer) && /vistas bajan/.test(razonPri(e(L6, 'PEDIR'))[2][0]);
    o.sinGa = e(L6, 'FORM').visTend === null && !/vistas/.test(diagnosticoNeg(e(L6, 'FORM')).hacer);
    o.razonesTres = razonPri(e(L6, 'PEDIR')).length === 3 && razonPri(e(L6, 'PEDIR'))[0][0].includes('10 semanas seguidas');
    o.skuAA = skuBase('7501050615617AA') === '7501050615617' && skuBase('7501050615617') === '7501050615617' && skuBase('7501048690046AB') === '7501048690046' && skuBase('7501048690046AC') === '7501048690046AC' && skuBase('ABCAA') === 'ABCAA' && skuBase(null) === '';
    S.ga4Cob = { hasta: addDias(S.corte, -14) }; S.ga4 = { Z: { vis: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 0, 0], car: [] } }; S.neg = []; for (let w = SEMANAS - 3; w < SEMANAS; w++) raw('Z', w, 5, 'Sur', 500); const z = serieNegados().find(x => x.sku === 'Z');
    o.ga4Incompleto = z.visTend === 'estable'; S.ga4Cob = null; const z2 = serieNegados().find(x => x.sku === 'Z'); o.ga4Incompleto = o.ga4Incompleto && z2.visTend === 'baja';   // con la cobertura, las semanas sin GA4 no cuentan como cero vistas
    // Autocalibración: mínimo automático (mediana), manual que se respeta, tope de capacidad y prueba con el historial
    semAb().pzAuto = true; semAb().cap = null; semAb().moMin = 1e12; S.neg = []; S.ga4 = {}; S.ventasSem = {};
    const rawA = (sku, w, pz, suc, monto) => S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku, producto: 'Prod ' + sku, categoria: 'Cat', sucursal: suc, piezas: pz, veces: 1, monto, sustancia: '' });
    [['A1', 1], ['A2', 2], ['A3', 4], ['A4', 6], ['A5', 9]].forEach(([k, pz], i) => { for (let w = SEMANAS - 8; w < SEMANAS; w++) rawA(k, w, pz, 'Sur', pz * 100 * (i + 1)); });
    let La = serieNegados(); o.autoMediana = S._pzEf.auto && S._pzEf.v === 4 && S._pzEf.n === 5 && pzMinEf() === 4 && La.find(x => x.sku === 'A3').pri === 'a' && La.find(x => x.sku === 'A2').estado === 'minimo' && La.find(x => x.sku === 'A4').pri === 'a';
    semAb().pzAuto = false; semAb().pzMin = 2; La = serieNegados(); o.manualGana = !S._pzEf.auto && pzMinEf() === 2 && La.find(x => x.sku === 'A2').pri === 'a' && La.find(x => x.sku === 'A1').estado === 'minimo';
    fijarPzMin(''); o.vaciaVuelveAuto = semAb().pzAuto === true; volverPzAuto(); serieNegados();
    S.neg = S.neg.filter(x => x.sku !== 'A5' && x.sku !== 'A4'); semAb().pzAuto = true; serieNegados(); o.pocaBase = S._pzEf.poca && S._pzEf.v === 1 && pzMinEf() === 1;
    // tope de capacidad: por dinero por cubrir, los solicitados ocupan lugar y no se mueven
    S.neg = []; [['C1', 9], ['C2', 8], ['C3', 7], ['C4', 6], ['C5', 5]].forEach(([k, pz], i) => { for (let w = SEMANAS - 8; w < SEMANAS; w++) rawA(k, w, pz, 'Sur', pz * 100 * (6 - i)); });
    semAb().pzAuto = false; semAb().pzMin = 1; semAb().cap = null; let Lc = serieNegados(); o.sinTope = Lc.filter(x => x.pri === 'a').length === 5 && !Lc.some(x => x.enCola);
    semAb().cap = 2; Lc = serieNegados(); const pedC = Lc.filter(x => x.pri === 'a').map(x => x.sku).sort(), colaC = Lc.filter(x => x.enCola).sort((a, b) => a.colaLugar - b.colaLugar).map(x => x.sku);
    o.topeDinero = pedC.join() === 'C1,C2' && colaC.join() === 'C3,C4,C5' && Lc.find(x => x.sku === 'C3').pri === 'm' && Lc.find(x => x.sku === 'C3').estado === 'repartido' && S._cupo.cap === 2 && S._cupo.cumplen === 5 && S._cupo.cola === 3;
    const dg = diagnosticoNeg(Lc.find(x => x.sku === 'C3')); o.textoCola = dg.tipo === 'cola' && /en cola/i.test(dg.que) && /lugar 1/.test(dg.que) && /libere un lugar/.test(dg.hacer);
    // un producto ya solicitado conserva su lugar aunque tenga menos dinero y ocupa uno; los nuevos solo ocupan el resto
    pedidosCfg()['C5|Sur'] = { e: 'solicitado', f: hoyISO() }; Lc = serieNegados(); o.solicitadoConserva = (q => q('C5').pri === 'a' && q('C1').pri === 'a' && q('C2').enCola === true && q('C3').enCola === true && S._cupo.solic === 1 && S._cupo.nuevos === 1)(k => Lc.find(x => x.sku === k));
    pedidosCfg()['C5|Sur'] = { e: 'cubierto', f: hoyISO() }; Lc = serieNegados(); o.cubiertoNoOcupa = Lc.find(x => x.sku === 'C5').pri === 'a' && Lc.filter(x => x.pri === 'a').length === 3 && S._cupo.solic === 0;
    delete pedidosCfg()['C5|Sur'];
    // pantalla: campos, etiqueta automático/manual y el texto de la cola
    S.vista = 'negados'; S.negVista = 'producto'; semAb().pzAuto = true; semAb().cap = 2; renderTodo(); const tc = document.getElementById('panel-negados').innerText;
    o.pantallaAuto = !!document.getElementById('cap-neg') && document.getElementById('cap-neg').value === '2' && /Automático/.test(tc) && /Capacidad de Abasto/.test(tc) && /Hoy cumplen 3: 0 ya solicitados, entran 2 nuevos y 1 queda en cola/.test(tc) && /en cola por capacidad/.test(tc);
    fijarPzMin(3); o.pantallaManual = /Manual/.test(document.getElementById('panel-negados').innerText) && /Volver a automático/.test(document.getElementById('panel-negados').innerText) && semAb().pzAuto === false;
    fijarCapNeg(''); o.capVacio = semAb().cap === null; fijarCapNeg(0); o.capInvalido = semAb().cap === null; fijarCapNeg(4); o.capFija = semAb().cap === 4; semAb().cap = null; semAb().pzAuto = true;
    // prueba con el historial: con 16 semanas de negados constantes, los «Pedir» de cortes pasados siguieron negándose
    S.neg = []; for (let w = -4; w < SEMANAS; w++) for (const k of ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9']) S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku: k, producto: 'P ' + k, categoria: 'C', sucursal: 'Sur', piezas: 5, veces: 1, monto: 500, sustancia: '' });
    semAb().pzAuto = false; semAb().pzMin = 1; const corteAntes = S.corte, ev = evidenciaNeg(); o.evidencia = ev.cortes === 4 && ev.n === 36 && ev.ok === 36 && S.corte === corteAntes;
    S.neg = S.neg.slice(0, 20); o.evidenciaPoca = evidenciaNeg().n < 8; semAb().pzAuto = true; semAb().cap = null; semAb().pzMin = 1; semAb().moMin = null; S.neg = [];
    S.neg = []; S.ga4 = {}; S.ventasSem = {};
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
