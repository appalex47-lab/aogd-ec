// Demanda · SEO · «Todo el año»: conmutador, tres secciones, tabla resumen, acciones, carga desde el Worker y errores.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}, esp = ms => new Promise(res => setTimeout(res, ms)); entrarDemo(); cambiarVista('seo'); await esp(200);
    const el = document.getElementById('panel-seo'); let t = el.innerText;
    o.conmutador = /Ahora · últimas semanas/.test(t) && /Todo el año/.test(t) && el.querySelector('button[aria-pressed="true"]').textContent.includes('Ahora');
    o.vistaActualIntacta = /Evolución del año/.test(t) && /Optimizar ya/.test(t);
    el.querySelectorAll('button[aria-pressed]')[1].click(); await esp(250); t = el.innerText;
    o.secciones = ['Cayendo', 'CTR bajo para su posición', 'Escalar a posición 1–3'].every(x => new RegExp(x).test(t)) && /Dónde está el dinero/.test(t);
    o.resumen = el.querySelectorAll('table').length >= 6 && el.querySelectorAll('a[href^="#seo-sec-"]').length === 6;
    o.pantallaAnio = !/Evolución del año/.test(t) && !/Optimizar ya/.test(t);
    o.cayendo = /paracetamol 500 mg/.test(t) && /Perdió posición/.test(t) && /Cae la demanda/.test(t);
    o.ctr = /Revisar título y descripción de la página/.test(t) && /Estimado/.test(t);
    o.techo = /Techo estimado/.test(t) && /Si llega a la posición 3/.test(t);
    o.unaVez = (() => { const nombres = [...el.querySelectorAll('section[id^="seo-sec-"] tbody tr td:first-child')].map(x => x.innerText.trim()); return nombres.length > 0 && new Set(nombres).size === nombres.length; })();
    guardarMarcaSEO('acme'); await esp(250); t = el.innerText;
    o.nuevas = ['Subir a primera página', 'Defender', 'Demanda emergente', 'Por tema'].every(x => new RegExp(x).test(t)) && /vitamina c efervescente/.test(t) && /Marca/.test(t) && /suplemento de colágeno/.test(t) && /Confirma que la página responde|Crear o reforzar una página/.test(t);
    o.tema = /vitamina/.test(document.querySelector('#seo-sec-temas').innerText) && /Lectura/.test(document.querySelector('#seo-sec-temas').innerText);
    o.honesto = /Cómo se leen las cifras/.test(t) && /una sola vez/.test(t);
    o.sinRotos = !/NaN|undefined|Infinity/.test(el.innerHTML);
    // acción prellenada
    document.querySelector('#seo-sec-cae button').click(); await esp(150); const modal = document.querySelector('#modal-accion, [id*="modal-acc"]'); o.accion = !!document.body.innerText.match(/SEO · /) || !!modal;
    document.querySelectorAll('[onclick*="cerrar"], .modal-cerrar').forEach(x => { try { x.click(); } catch (e) {} });
    // datos reales simulados
    S.demo = false; S.seoVista = 'ahora'; S.seoEvo = null; S.seoAnio = null; TURSO.disponible = () => true; window.turOk = () => true; S.seo = { estado: 'ok', datos: seoDemo() };
    const fila = (mes, c, i, pos, x = {}) => Object.assign({ mes, clics: c, impr: i, posimp: pos * i, clics_marca: 0, impr_marca: 0, posimp_marca: 0, consultas: 20, dias: 1, ult: mes + '-01', i_t1: 0, c_t1: 0, q_t1: 0, i_t2: i, c_t2: c, q_t2: 0, i_t3: 0, c_t3: 0, q_t3: 0, i_t4: 0, c_t4: 0, q_t4: 0 }, x);
    const llamadas = []; let falla = false;
    TURSO.leer = async (n, par) => { llamadas.push([n, par]);
      if (n === 'seo-serie') return { desde: '2026-01-01', hasta: '2026-12-01', marca: [], meses: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map(m => fila(m, 100, 5000, 7)) };
      if (n === 'seo-anual') { if (falla) return null; const d = DemandaSEOAnual.demo(par.mes_fin); d.ini = '2026-01'; return d; } return null; };
    seoCfg().marca = []; cambiarSeoVista('anio'); await esp(400); t = el.innerText;
    const an = llamadas.filter(x => x[0] === 'seo-anual');
    o.pideAnual = an.length === 1 && an[0][1].mes_fin === '2026-11' && an[0][1].meses === 12 && an[0][1].recientes === 2 && an[0][1].previos === 3;   // diciembre es incompleto: el año termina en noviembre
    o.muestra = /Cayendo/.test(t) && /enero 2026 a noviembre 2026/.test(t);
    renderSEO(); await esp(150); o.noRepite = llamadas.filter(x => x[0] === 'seo-anual').length === 1;
    // palabras de marca: reclasifica sin volver a pedir
    const antes = el.querySelectorAll('section#seo-sec-top3 tbody tr, section#seo-sec-ctr tbody tr, section#seo-sec-cae tbody tr').length;
    guardarMarcaSEO('farmacia de turno, paracetamol'); await esp(300);
    o.marcaSinPedir = llamadas.filter(x => x[0] === 'seo-anual').length === 1 && !/paracetamol 500 mg/.test(document.querySelector('#seo-sec-cae').innerText);
    // error con reintento, sin ciclo
    S.seoAnio = null; falla = true; renderSEO(); await esp(300); t = el.innerText;
    o.error = /No se pudo leer el año por consulta/.test(t) && /Reintentar/.test(t); const n0 = llamadas.length; renderSEO(); await esp(200); o.sinCiclo = llamadas.length === n0;
    falla = false; cargarSEOAnual(true); await esp(300); o.reintenta = /Cayendo/.test(el.innerText) && !/No se pudo leer el año/.test(el.innerText);
    // sin mes completo
    S.seoEvo = { estado: 'ok', key: seoCfg().marca.join('|'), datos: { desde: '2026-12-01', hasta: '2026-12-01', marca: [], meses: [fila('2026-12', 1, 10, 5)] } }; S.seoAnio = null; renderSEO(); await esp(150); o.sinMes = /Aún no hay un mes completo/.test(el.innerText);
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
