// Demanda · SEO · «Todo el año»: conmutador, tres secciones, tabla resumen, acciones, carga desde el Worker y errores.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  // Reloj controlado: los datos de la prueba son de 2026 (diciembre es el mes en curso). Sin esto el resultado dependía de la fecha real (falla desde el 31-dic-2026). FECHA_PRUEBA permite probar otros días.
  await p.clock.setFixedTime(new Date((process.env.FECHA_PRUEBA || '2026-12-15') + 'T12:00:00Z'));
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}, esp = ms => new Promise(res => setTimeout(res, ms)); entrarDemo(); cambiarVista('seo'); await esp(200);
    const el = document.getElementById('panel-seo'); let t = el.innerText;
    o.conmutador = /Ahora · últimas semanas/.test(t) && /Todo el año/.test(t) && el.querySelector('button[aria-pressed="true"]').textContent.includes('Ahora');
    o.vistaActualIntacta = /Evolución del año/.test(t) && /Optimizar ya/.test(t);
    el.querySelectorAll('button[aria-pressed]')[1].click(); await esp(250); t = el.innerText;
    o.secciones = ['Cayendo', 'CTR bajo para su posición', 'Escalar a posición 1–3'].every(x => new RegExp(x).test(t)) && /Dónde está el dinero/.test(t);
    o.resumen = el.querySelectorAll('table').length >= 7 && el.querySelectorAll('a[href^="#seo-sec-"]').length === 7 && /Primero Abasto/.test(t);
    o.pantallaAnio = !/Evolución del año/.test(t) && !/Optimizar ya/.test(t);
    o.cayendo = /paracetamol 500 mg/.test(t) && /Perdió posición/.test(t) && /Cae la demanda/.test(t);
    o.ctr = /reescribir título y descripción/.test(t) && /Estimado/.test(t);
    o.techo = /Techo estimado/.test(t) && /Si llega a la posición 3/.test(t);
    o.unaVez = (() => { const nombres = [...el.querySelectorAll('section[id^="seo-sec-"] tbody tr td:first-child')].map(x => x.innerText.trim()); return nombres.length > 0 && new Set(nombres).size === nombres.length; })();
    guardarMarcaSEO('acme'); await esp(250); t = el.innerText;
    o.nuevas = ['Subir a primera página', 'Defender', 'Demanda emergente', 'Por tema'].every(x => new RegExp(x).test(t)) && /vitamina c efervescente/.test(t) && /Marca/.test(t) && /suplemento de colágeno/.test(t) && /Confirmar si hay producto, inventario y página/.test(t);
    o.tema = /vitamina/.test(document.querySelector('#seo-sec-temas').innerText) && /Lectura/.test(document.querySelector('#seo-sec-temas').innerText);
    o.honesto = /Cómo se leen las cifras/.test(t) && /una sola vez/.test(t);
    o.sinRotos = !/NaN|undefined|Infinity/.test(el.innerHTML);
    // acción prellenada
    document.querySelector('#seo-sec-cae button').click(); await esp(150); const modal = document.querySelector('#modal-accion, [id*="modal-acc"]'); o.accion = !!document.body.innerText.match(/SEO · /) || !!modal;
    document.querySelectorAll('[onclick*="cerrar"], .modal-cerrar').forEach(x => { try { x.click(); } catch (e) {} });
    // ---- cruce con negados: primero Abasto ----
    const seoExtrasOrig = window.seoExtras; window.seoExtras = () => ({ productos: [{ sku: 'PA', n: 'Pañales etapa 3', pri: 'a' }, { sku: 'JA', n: 'Jarabe para la tos niños', pri: 'm' }, { sku: 'SU', n: 'Suero oral sabor fresa' }], busquedas: null });
    renderSEO(); await esp(250); const sa = document.querySelector('#seo-sec-aba').innerText, st3 = document.querySelector('#seo-sec-top3').innerText;
    o.abasto = /pañales etapa 3/.test(sa) && /se niega: pedir abasto/.test(sa) && /Una sola acción por producto/.test(sa) && /Primero Abasto: su producto se niega/.test(sa) && !/pañales etapa 3/.test(st3);
    o.abastoParcial = /jarabe para la tos niños/.test(st3) && /avisar a Abasto/.test(st3) && /Sus productos no se niegan: se puede empujar/.test(st3);
    const bA = [...document.querySelectorAll('#seo-sec-aba tbody button')].find(b => /Registrar acción/.test(b.textContent)); bA.click(); await esp(150);
    const ev = id => document.getElementById(id).value; o.abastoAccion = /Primero Abasto/.test(ev('acc-detalle')) && ev('acc-resp') === 'Abasto' && window.accRefPendiente && window.accRefPendiente.ref === 'seoanio:aba:Pañales etapa 3' ? true : [ev('acc-titulo'), ev('acc-resp'), window.accRefPendiente && window.accRefPendiente.ref]; cerrarAccion();
    window.seoExtras = () => ({ productos: [], busquedas: null }); renderSEO(); await esp(200); o.sinProductos = !document.querySelector('#seo-sec-aba') && el.querySelectorAll('a[href^="#seo-sec-"]').length === 6;
    window.seoExtras = seoExtrasOrig; renderSEO(); await esp(150);
    // ---- por página ----
    const sp = document.querySelector('#seo-sec-paginas').innerText;
    o.paginaSeccion = /Por página/.test(sp) && /\/salud\//.test(sp) && /Revisar esta página una sola vez/.test(sp) && /Cayendo 1/.test(sp);
    o.paginaEnFila = /Va con la página «\/salud\/»/.test(document.querySelector('#seo-sec-cae').innerText + document.querySelector('#seo-sec-ctr').innerText);
    const bp = [...document.querySelectorAll('#seo-sec-paginas tbody button')].find(b => /Registrar acción/.test(b.textContent)); bp.click(); await esp(150);
    o.paginaAccion = /^SEO · página \/(salud|bebe)\//.test(document.getElementById('acc-titulo').value) && window.accRefPendiente && /^seoanio:pag:https:\/\/www\.ejemplo\.com\/(salud|bebe)\/$/.test(window.accRefPendiente.ref) && document.getElementById('acc-resp').value === 'SEO'; cerrarAccion();
    // ---- mazo de acciones ----
    o.mazoTexto = /Revisar qué cambió en la página/.test(t) && /No es tarea de SEO/.test(t) && /Se cierra con:/.test(t) && /Revisar en 28 días/.test(t) && /Solo vigilar/.test(t) && /Solo vigilar la posición cada semana/.test(t);
    o.mazoSinPlaceholders = !/undefined|NaN/.test(document.querySelector('#seo-sec-cae').innerText + document.querySelector('#seo-sec-defender, #seo-sec-def').innerText);
    document.querySelectorAll('#seo-sec-cae tbody button').forEach(b => { if (/Registrar acción/.test(b.textContent) && !window._b1) window._b1 = b; }); window._b1.click(); await esp(150);
    const v = id => document.getElementById(id).value; o.prellenada = /^SEO · /.test(v('acc-titulo')) && /Se cierra con:/.test(v('acc-detalle')) && ['SEO', 'Catálogo / Comercial'].includes(v('acc-resp')) && /^\d{4}-\d\d-\d\d$/.test(v('acc-fecha')) && v('acc-metrica') !== '' && !!window.accRefPendiente && /^seoanio:/.test(window.accRefPendiente.ref);
    const refGuardada = window.accRefPendiente && window.accRefPendiente.ref; guardarAccion({ preventDefault() {} }); await esp(250);
    o.guardaConRef = S.acciones.some(a => a.ref === refGuardada && a.estatus === 'Pendiente') && /Acción abierta/.test(el.innerText);
    o.paginaCompartida = /^seoanio:pag:/.test(refGuardada) && /Acción abierta/.test(document.querySelector('#seo-sec-ctr').innerText) && /Acción abierta/.test(document.querySelector('#seo-sec-paginas').innerText) && S.acciones.filter(x => /^seoanio:pag:/.test(x.ref || '')).length === 1;
    // descartar
    window.prompt = () => 'La búsqueda no encaja'; const bd = [...document.querySelectorAll('#seo-sec-top3 tbody button')].find(b => /Descartar/.test(b.textContent)), nomD = bd && bd.closest('tr').querySelector('td').innerText.trim();
    bd.click(); await esp(250); o.descarta = !!nomD && S.acciones.some(a => a.ref === 'seoanio-desc:' + nomD && a.estatus === 'Completada' && /Descartada/.test(a.resultado)) && !document.querySelector('#seo-sec-top3').innerText.includes(nomD);
    // tema
    const st = document.querySelector('#seo-sec-temas'); o.temaAccion = /Qué hacer/.test(st.innerText) && !!st.querySelector('tbody button') && /Una acción para todo el tema|Sin tarea/.test(st.innerText);
    // tope de 5 abiertas
    const abiertasAntes = S.acciones.filter(a => /^seoanio:/.test(a.ref || '') && a.estatus !== 'Completada').length;
    for (let k = abiertasAntes; k < 5; k++) S.acciones.unshift({ id: 'z' + k, titulo: 'x', estatus: 'Pendiente', ref: 'seoanio:relleno:' + k }); renderSEO(); await esp(200);
    o.tope = /5 de 5/.test(el.innerText) && /Cierra una de las 5 abiertas primero/.test(el.innerText) && ![...document.querySelectorAll('#seo-sec-top3 tbody button')].some(b => /Registrar (acción|vigilancia)/.test(b.textContent));
    S.acciones = S.acciones.filter(a => !/^seoanio:relleno/.test(a.ref || '')); renderSEO(); await esp(150);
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
    o.sinAvisoDeBloqueo = !/Turso bloqueó/.test(el.innerText);
    TURSO.bloqueado = () => 'Turso bloqueó'; renderSEO(); await esp(100); o.avisoBloqueo = /Turso bloqueó las lecturas/.test(el.innerText) && /límite mensual/.test(el.innerText) && /Reintentar/.test(el.innerText); TURSO.bloqueado = () => null;
    falla = false; cargarSEOAnual(true); await esp(300); o.reintenta = /Cayendo/.test(el.innerText) && !/No se pudo leer el año/.test(el.innerText);
    // sin mes completo
    S.seoEvo = { estado: 'ok', key: seoCfg().marca.join('|'), datos: { desde: '2026-12-01', hasta: '2026-12-01', marca: [], meses: [fila('2026-12', 1, 10, 5)] } }; S.seoAnio = null; renderSEO(); await esp(150); o.sinMes = /Aún no hay un mes completo/.test(el.innerText);
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
