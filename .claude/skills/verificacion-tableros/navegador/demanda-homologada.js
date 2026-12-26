// Demanda: Resumen, Canales propios y Alertas tempranas abren igual, con las mismas etiquetas; la gráfica vive solo en Resumen y las alertas completas solo en Alertas tempranas.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const o = {}; entrarDemo(); const A = analisis(), cuantas = A.alertas.length + A.alertasPlan.length;
    const ver = v => { S.vista = v; renderTodo(); const el = document.getElementById('panel-' + v); return { t: el.innerText, h: el.innerHTML, el }; };
    const R = ver('resumen'), C = ver('canales'), L = ver('alertas');
    const lectura = bannerLectura(A).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    o.abrenIgual = [R, C, L].every(v => v.t.replace(/\s+/g, ' ').includes(lectura.slice(0, 30)) && v.el.firstElementChild.innerText.replace(/\s+/g, ' ').includes(lectura.slice(0, 30)));
    o.graficaSoloResumen = R.el.querySelectorAll('canvas').length === 1 && C.el.querySelectorAll('canvas').length === 0 && L.el.querySelectorAll('canvas').length === 0;
    o.alertasCompletasSoloAlertas = L.el.querySelectorAll('button[onclick^="abrirAccion"]').length >= A.alertas.length + A.alertasPlan.length && R.el.querySelectorAll('button[onclick^="abrirAccion"]').length === 0 && !/Qué hacer:/.test(R.t);
    o.resumenEnLineas = cuantas > 0 ? R.el.querySelectorAll('ul li').length === cuantas && /Alertas tempranas/.test(R.t) : true;
    o.hayAlertasDemo = cuantas > 0;
    const e = { c: /Valor vs\. esperado/i.test(C.t), r: /Valor vs\. esperado/i.test(R.t), v: !/Valor en riesgo/i.test(R.t), re: /Real/.test(R.t), es: /Esperado/.test(R.t), um: /Umbral/.test(R.t), pi: /Umbral mínimo de alerta/i.test(L.t), ca: !/\bCambio\b/.test(C.t), va: /Variación/i.test(C.t) };
    o.etiquetas = Object.values(e).every(Boolean) || JSON.stringify(e);
    o.sinDuplicarTitulo = (C.t.match(/Demanda diaria/g) || []).length === 0 && (R.t.match(/Demanda diaria/g) || []).length === 1;
    const link = [...R.el.querySelectorAll('button')].find(x => /Alertas tempranas/.test(x.textContent)); if (link) { link.click(); o.enlace = S.vista === 'alertas'; } else o.enlace = cuantas === 0;
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
