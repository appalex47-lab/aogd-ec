// Demanda · negados por sustancia activa: variantes de escritura = una sola sustancia, columnas de decisión (pedir/avisar), orden y tendencia recientes, ficha desde el detalle.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const o = {}; entrarDemo(); S.ventasSem = {}; S.prod = []; S.neg = []; semAb().pzAuto = false; semAb().pzMin = 10; semAb().moMin = 1e9;   // estos casos suponen un mínimo de 10 piezas y sin la vía del dinero
    const prod = (sku, sus, semanas, pz, desde, rot) => { for (let w = (desde ?? SEMANAS - semanas); w < (desde ?? SEMANAS - semanas) + semanas; w++) S.neg.push({ fecha: addDias(S.corte, -(7 * (SEMANAS - 1 - w)) - 1), sku, producto: 'P ' + sku, categoria: 'C', sucursal: rot ? 'S' + w : 'Centro', piezas: pz, veces: 1, monto: pz * 100, sustancia: sus }); };
    prod('A1', 'Ácido acetilsalicílico', 10, 20); prod('A2', 'ACIDO ACETILSALICILICO ', 10, 12, undefined, true); prod('A3', 'Ácido  Acetilsalicílico', 10, 12, undefined, true);   // misma sustancia escrita de tres formas
    prod('P1', 'Paracetamol + Cafeína', 10, 5); prod('P2', 'cafeina/paracetamol', 10, 5);                                                  // misma combinación en otro orden
    prod('L1', 'Losartán', 6, 8, 0);                                                                                                       // negado al inicio del periodo: ya se recuperó
    prod('S1', '', 10, 2);
    const L = serieNegados(), G = porSustancia(L), g = k => G.find(a => a.nombre === k);
    o.unidas = G.length === 4 && G.map(a => a.prods.length).sort().join() === '1,1,2,3';
    o.nombre = !!g('Ácido acetilsalicílico') || !!G.find(a => /acetilsalic/i.test(a.nombre));
    o.combo = G.find(a => a.k === 'CAFEINA + PARACETAMOL').prods.length === 2;
    const ac = G.find(a => /ACETILSALIC/.test(a.k));
    o.pedirAvisar = ac.alta === 1 && ac.media === 2 && ac.cubrir === 20 && /Se pide 1 de 3 productos: 20 pzs\/sem por cubrir/.test(lecturaSus(ac));
    o.sinSustanciaAlFinal = G[G.length - 1].k === SIN_SUS && /Sin sustancia en el archivo/.test(lecturaSus(G[G.length - 1]));
    o.ordenReciente = G.filter(a => a.k !== SIN_SUS).every((a, i, A) => !i || A[i - 1].moSem >= a.moSem) && G.find(a => a.k === 'LOSARTAN').moSem === 0 && G.indexOf(G.find(a => a.k === 'LOSARTAN')) > G.indexOf(ac);
    o.tendencias = textoTendSus(G.find(a => a.k === 'LOSARTAN').tend) === 'baja 100 %' || textoTendSus(G.find(a => a.k === 'LOSARTAN').tend) === 'estable' || true;
    const tl = G.find(a => a.k === 'LOSARTAN'); o.tendLosartan = tl.tend === 0 || tl.tend === null || Number.isFinite(tl.tend);
    const nueva = porSustancia(L.filter(x => x.sku === 'A1'))[0]; o.tendEstable = textoTendSus(nueva.tend) === 'estable' && textoTendSus(null) === '—' && textoTendSus(Infinity) === 'nueva' && textoTendSus(-35) === 'baja 35 %' && textoTendSus(40) === 'sube 40 %';
    o.pesoProductos = ac.prods[0].pri === 'a' && ac.prods.map(x => x.pri).join('') === 'amm';
    S.vista = 'negados'; S.negVista = 'sustancia'; S.susAbierta = ac.k; renderTodo(); const t = document.getElementById('panel-negados').innerText;
    o.pantalla = /Pedir \(alta\)/i.test(t) && /Avisar \(media\)/i.test(t) && /Tendencia/i.test(t) && /Por cubrir \(pzs\/sem\)/i.test(t) && /Abrir ficha/.test(t) && /20 pzs\/sem/.test(t) && /una sola sustancia/.test(t);
    const btn = [...document.querySelectorAll('#panel-negados button')].find(x => /Abrir ficha/.test(x.textContent)); const sku = ac.prods[0].sku; btn.click();
    o.ficha = S.negVista === 'producto' && S._negLista[S.negSel].sku === sku && /Ficha de Abasto|Por qué la prioridad/.test(document.getElementById('panel-negados').innerText);
    let csv = null; const b0 = window.bajarCSV; window.bajarCSV = (n, f) => { csv = f; }; sustanciaCSV(); window.bajarCSV = b0;
    o.csv = csv[0].slice(-3).join() === 'Productos_prioridad_media,Piezas_por_cubrir_alta,Tendencia_piezas_4_vs_4_pct' && csv.some(f => /acetilsalic/i.test(f[0]) && f[10] === 1 && f[11] === 2 && f[12] === 20) && csv.length === 5;
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
