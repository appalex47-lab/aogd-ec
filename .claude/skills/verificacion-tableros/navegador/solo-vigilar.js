// «Solo vigilar»: Tráfico publica la brecha contra pares como contexto; no cuenta como riesgo ni pendiente (Centro, Hoy).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    entrarDemo(); const A = analisis(), o = {};
    const cand = A.porFuente.filter(g => g.volumenOk && g.cr !== null && g.uniRef && g.uniRef.ref && g.uniRef.crU && !(g.perfil && g.perfil.nombre === 'Fuga de tráfico')).map(g => ({ g, gap: (g.uniRef.crU - g.cr) / 100 * g.t.ses })).filter(z => z.gap >= 10).sort((a, b) => b.gap - a.gap).slice(0, 2);
    const V = resumenHoyItems().filter(i => i.tipo === 'vigilar');
    o.hayCandidatas = cand.length > 0; o.publica = V.length === cand.length && V.every((i, k) => i.t.startsWith(cand[k].g.fuente) && i.pri === 'vigilar' && /referencia, no es pérdida/.test(i.x) && /^≈ /.test(i.por[0][1]) && /vista=fuentes$/.test(i.href));
    o.noEsPerdida = V.every(i => !/no llegan/.test(i.x + i.t));
    o.sinDuplicar = new Set(V.map(i => i.t)).size === V.length;
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v, r));
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.goto('file://' + RAIZ + '/index.html'); await q.waitForTimeout(700);
  const c = await q.evaluate(() => {
    const todos = [{ tipo: 'semana', pri: 'alta', t: 'a' }, { tipo: 'vigilar', pri: 'vigilar', t: 'v' }];
    const H = CentroCalculo.hallazgos({ tc: { actualizado: new Date().toISOString(), items: todos } }, { hoy: new Date().toISOString().slice(0, 10), nombres: { tc: 'Tráfico' } });
    return H.items.length === 1 && H.items[0].t === 'a';
  });
  ok('el Centro ignora lo que es solo vigilar', c);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
