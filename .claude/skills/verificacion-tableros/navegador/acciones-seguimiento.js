// Acciones · pendientes que no arrancan (>14 días en «Pendiente»), resultados por herramienta y acciones abiertas repetidas. Sin datos nuevos.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Acciones.html'); await p.waitForTimeout(1000);
  const r = await p.evaluate(() => {
    const o = {}, d = n => addDias(hoy(), -n);
    const A = (origen, titulo, estatus, creada, x = {}) => ({ origen, id: titulo + creada, titulo, contexto: '', responsable: x.resp ?? 'Marketing', estatus, fechaCompromiso: x.fc || addDias(hoy(), 5), resultado: x.res || '', creada, extra: '', impacto: x.imp ?? null, logrado: x.log ?? null, metrica: '', vista: '', fechaCompletada: x.fcomp || '' });
    const L = [A('tc', 'Revisar pauta de google / cpc', 'Pendiente', d(21)), A('de', 'Reponer Humalog', 'Pendiente', d(17), { resp: '' }), A('co', 'Ajustar precio Bebé', 'Pendiente', d(15)), A('co', 'Nueva', 'Pendiente', d(14)), A('co', 'En marcha', 'En curso', d(40)),
      A('de', 'Revisar pauta de google / cpc', 'En curso', d(3)), A('rd', 'Hecha', 'Completada', d(30), { imp: 1000, log: 800, res: 'ok' }), A('rd', 'Hecha 2', 'Completada', d(30), { imp: 500, log: null }), A('rd', 'Cancelada vieja', 'Cancelada', d(60))];
    o.sa = sinArrancar(L).map(x => x.a.titulo + ':' + x.dias);
    o.rep = repetidas(L).map(g => g.length);
    o.repAcentos = repetidas([A('tc', 'Revisión de pauta', 'Pendiente', d(1)), A('de', 'revision de PAUTA.', 'En curso', d(1))]).length === 1 && repetidas([A('tc', 'x', 'Completada', d(1)), A('de', 'x', 'Pendiente', d(1))]).length === 0;
    const ph = porHerramienta(L), rd = ph.find(x => x.o === 'rd');
    o.ph = ph.length === 4 && rd.est === 1000 && rd.log === 800 && rd.pocaBase === true;
    o.unaSola = porHerramienta(L.filter(a => a.origen === 'co')).length === 0;
    S.acciones = L; S.cargado = true; render();
    o.dom = { sa: !!document.querySelector('[data-sin-arrancar="1"]'), ph: !!document.querySelector('[data-por-herramienta="1"]'), rp: !!document.querySelector('[data-repetidas="1"]'), t: document.querySelector('[data-sin-arrancar="1"]').textContent };
    S.acciones = [A('co', 'Solo una', 'Pendiente', d(2))]; render();
    o.vacio = !document.querySelector('[data-sin-arrancar="1"]') && !document.querySelector('[data-por-herramienta="1"]') && !document.querySelector('[data-repetidas="1"]');
    return o;
  });
  ok('sin arrancar: solo >14 días y Pendiente, de más a menos', JSON.stringify(r.sa) === JSON.stringify(['Revisar pauta de google / cpc:21', 'Reponer Humalog:17', 'Ajustar precio Bebé:15']), r.sa);
  ok('repetidas abiertas', JSON.stringify(r.rep) === '[2]' && r.repAcentos, r.rep);
  ok('por herramienta: estimado/logrado solo con ambos montos y poca base', r.ph && r.unaSola);
  ok('bloques en pantalla', r.dom.sa && r.dom.ph && r.dom.rp && /3 acciones llevan más de 14 días/.test(r.dom.t) && /\(sin responsable\)/.test(r.dom.t), r.dom);
  ok('sin nada que mostrar no hay bloques', r.vacio);
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
