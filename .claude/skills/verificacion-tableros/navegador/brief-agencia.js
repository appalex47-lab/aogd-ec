// Tráfico y Conversión · Brief para la agencia: quién corrige un paso (campaña, sitio o mixto), meta de recuperación y texto copiable. Solo con lo que el tablero ya calcula.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const o = {}; entrarDemo(); const U = S.config.umbral;
    o.umbral = U === 5;
    o.dueno = [duenoPaso(-30, 0, 5), duenoPaso(-30, -2, 5), duenoPaso(-12, -8, 5), duenoPaso(-30, -8, 5), duenoPaso(-30, -4, 5), duenoPaso(null, 0, 5), duenoPaso(-30, null, 5)].join('|') === 'campana|campana|sitio|mixto|mixto|sinPaso|sinComparacion';
    const m1 = metaCampana(1.2, 5.1, 2, true), m2 = metaCampana(1.0, 1.0, 2, false), m3 = metaCampana(3, 3, 2, false);
    o.meta = Math.abs(m1.cr14 - 3.15) < 1e-9 && m1.cr28 === 5.1 && m2.tipo === 'promedio' && Math.abs(m2.cr28 - 1.4) < 1e-9 && m3 === null && metaCampana(null, 1, 1, true) === null;
    // datos sintéticos: 40 días; la campaña X cae en PDP → carrito la última semana
    const fin = S.corte, fila = (d, k, s, v) => ({ f: addDias(fin, -d), c: 'Web', s, k, d: 'Móvil', ses: 1000, usr: 900, nue: null, pdp: 400, car: v.car, chk: v.chk, ped: v.ped, ing: null });
    const gen = (caeX, caeResto, sinEmb) => { const R = []; for (let d = 0; d < 40; d++) { const ult = d < 7, mala = { car: 50, chk: 25, ped: 12 }, ok = { car: 120, chk: 60, ped: 30 };
      const z = sinEmb ? { car: 0, chk: 0, ped: Math.round(30) } : null;
      R.push(fila(d, 'CampX', 'google / cpc', z ? { ...z, ped: ult && caeX ? 12 : 30 } : (ult && caeX ? mala : ok)), fila(d, '', 'google / organic', z || (ult && caeResto ? mala : ok)), fila(d, 'CampY', 'facebook / paid-social', z || (ult && caeResto ? mala : ok))); } return R; };
    const brief = (reg) => { S.registros = reg; S.vista = 'campanas'; renderTodo(); const L = S._campLista || [], i = L.findIndex(x => x.g.campana === 'CampX'); return i < 0 ? null : { i, b: briefCampana(L[i], S._campA, '2026-12-15'), gr: L[i].gr }; };
    const c1 = brief(gen(true, false, false));
    o.campana = !!c1 && c1.b.quien === 'campana' && /audiencias/.test(c1.b.texto) && /Bajar presupuesto/.test(c1.b.texto) && /No parece problema del sitio/.test(c1.b.texto) && /Qué pedimos a la agencia \(respuesta en 3 días hábiles\)/.test(c1.b.texto) && /gasto, CPC, CTR/.test(c1.b.texto);
    o.estructura = !!c1 && ['Campaña: CampX · google / cpc', 'Qué vemos', 'Lectura', 'Qué hacemos nosotros', 'Cómo mediremos', 'Revisión a los 7 días: 22/12'].every(t => c1.b.texto.includes(t)) && /Estado: CAÍDA/.test(c1.b.texto) && !/NaN|undefined|Infinity/.test(c1.b.texto);
    o.metaTxt = !!c1 && /Meta: llevar la conversión de .* en 14 días \(la mitad de la brecha\) y a su normal, .*, en 28\./.test(c1.b.texto);
    const c2 = brief(gen(true, true, false)); o.sitio = !!c2 && c2.b.quien === 'sitio' && /problema del sitio, no de la campaña/.test(c2.b.texto) && /Ecom y TI/.test(c2.b.texto) && /Mantener la campaña como está/.test(c2.b.texto);
    const c3 = brief(gen(true, false, true)); o.sinEmbudo = !!c3 && c3.b.quien === 'sinEmbudo' && /No se puede separar si el problema es del sitio o del tráfico/.test(c3.b.texto) && /No escalar hasta tener el diagnóstico/.test(c3.b.texto);
    // interfaz: botón, modal, copiar y acción prellenada
    const c4 = brief(gen(true, false, false)); document.querySelector(`[data-brief="${c4.i}"]`).click();
    o.modal = !document.getElementById('modal-brief').classList.contains('hidden') && /Campaña: CampX/.test(document.getElementById('brief-texto').textContent) && /Brief para la agencia · CampX/.test(document.getElementById('brief-titulo').textContent);
    accionDesdeBrief(); o.accion = document.getElementById('modal-brief').classList.contains('hidden') && /Brief a la agencia: «CampX»/.test(document.getElementById('acc-titulo').value) && document.getElementById('acc-detalle').value.length <= 600 && /Campaña: CampX/.test(document.getElementById('acc-detalle').value);
    cerrarAccion(); o.criterios = !!document.getElementById('criterios-campanas') && /Caída/.test(document.getElementById('criterios-campanas').textContent) && /Quién actúa/.test(document.getElementById('criterios-campanas').textContent);
    o.sinBotonMantener = [...document.querySelectorAll('[data-brief]')].length === (S._campLista || []).filter(x => x.gr !== 'm').length;
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
