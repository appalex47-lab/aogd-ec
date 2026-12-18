// Tráfico y Conversión · «Dos números, dos preguntas»: la brecha contra el promedio de las fuentes se presenta como referencia (no pérdida), salvo en una Fuga de tráfico.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    entrarDemo(); const A = analisis(), uni = A.porFuente.uniF || null, out = { n: 0 };
    const mk = (perfilNombre, cr) => { const g = A.porFuente.find(f => f.volumenOk && f.diag); if (!g) return null; const copia = { ...g, cr, perfil: { ...(g.perfil || {}), nombre: perfilNombre, lectura: 'x', accion: '' } }; return detalleCompacto(copia, { crU: 2 * (cr || 1) + 1 }, '', 'fuente', 't', true); };
    out.base = mk('Base estable', 0.5); out.fuga = mk('Fuga de tráfico', 0.5); out.sinBrecha = (() => { const g = A.porFuente.find(f => f.volumenOk && f.diag); return detalleCompacto({ ...g, perfil: { nombre: 'Base estable', lectura: 'x', accion: '' } }, { crU: 0 }, '', 'fuente', 't', true); })();
    // pares del mismo tipo: el promedio sale de las otras fuentes de su tipo, sin contarse a sí misma
    const pf = A.porFuente.filter(f => f.uniRef && f.uniRef.ref); out.conPares = pf.length;
    out.paresOk = pf.every(f => { const o = A.porFuente.filter(x => x !== f && x.volumenOk && tipoFuente(x.fuente) === f.uniRef.ref), c = o.reduce((a, x) => a + x.t.ped, 0) / o.reduce((a, x) => a + x.t.ses, 0) * 100; return Math.abs(c - f.uniRef.crU) < 1e-9 && Math.abs(f.efic - f.cr / c) < 1e-9; });
    out.sinParesTotal = A.porFuente.filter(f => f.uniRef && !f.uniRef.ref).every(f => f.uniRef.crU === A.total.cr);
    return out;
  });
  ok('el promedio sale de los pares del mismo tipo (sin contarse) y la eficiencia lo usa', r.conPares > 0 && r.paresOk, r);
  ok('sin pares con volumen se compara contra el total del canal', r.sinParesTotal);
  ok('hay datos para probar', r.base && r.fuga, r);
  ok('perfil normal: referencia, no pérdida, con «pedidos de brecha»', /referencia, no es pérdida/.test(r.base) && /pedidos de brecha/.test(r.base) && !/pedidos que no llegan/.test(r.base), r.base);
  ok('Fuga de tráfico: conserva «pedidos que no llegan»', /pedidos que no llegan/.test(r.fuga) && !/referencia, no es pérdida/.test(r.fuga));
  ok('sin brecha: en línea o por encima', /en línea o por encima/.test(r.sinBrecha));
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
