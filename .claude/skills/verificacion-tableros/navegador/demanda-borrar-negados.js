// Demanda · «Borrar…» de negados: borra negados y clientes juntos o ninguno, y dice qué borró. Todo con copias simuladas (nada toca datos reales).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}; entrarDemo(); S.demo = false; NUBE.activo = true; window.toast = m => { window._t = m; };
    const llamadas = []; let cuenta = 0, falloCli = false;
    NUBE.client = { from: () => ({ delete: () => ({ gte: () => ({ lte: async () => ({ error: null, count: cuenta }) }) }) }) };
    TURSO.disponible = () => true; TURSO.espejoBorrar = () => { llamadas.push('espejo'); }; TURSO.borrar = async tipo => { llamadas.push(tipo); if (tipo === 'negados_cli' && falloCli) throw new Error('x'); return { borradas: tipo === 'negados_cli' ? 7 : 5 }; };
    const preparar = () => { llamadas.length = 0; document.getElementById('bor-confirmar').disabled = false; S.bor = { tipo: 'negados', modo: 'rango', rango: ['2026-01-01', '2026-09-30'], n: 5, resp: false, texto: 'BORRAR', ks: [] }; };
    // 1) la nube borra 0 filas sin error (por ejemplo, sin autorización): no se toca Turso ni los clientes
    cuenta = 0; preparar(); await confirmarBorrar();
    o.ceroNoToca = llamadas.length === 0 && /no borró ninguna fila|No se pudo borrar/.test(window._t || '');
    // 2) borra bien: primero negados en Turso y luego clientes, y avisa de ambos
    cuenta = 5; preparar(); await confirmarBorrar();
    o.ambos = llamadas.join(',') === 'negados,negados_cli' && /5 filas borradas y 7 registros de clientes/.test(window._t || '');
    // 3) los clientes fallan después de borrar negados: lo dice claramente
    cuenta = 5; falloCli = true; preparar(); await confirmarBorrar();
    o.avisaClientes = llamadas.join(',') === 'negados,negados_cli' && /5 filas borradas\./.test(window._t || '') && /No se pudieron borrar sus clientes/.test(window._t || '');
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
