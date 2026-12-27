// Demanda · SEO · Evolución del año: se ve con datos de ejemplo y con datos reales (simulados), marca, meses faltantes, tabla y errores.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Demanda.html'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}, esp = ms => new Promise(res => setTimeout(res, ms)); entrarDemo(); cambiarVista('seo'); await esp(150);
    const el = document.getElementById('panel-seo'); let t = el.innerText;
    o.bloque = /Evolución del año/.test(t) && el.querySelectorAll('svg[role="img"]').length === 6;
    o.cuatro = ['Clics', 'Impresiones', 'CTR', 'Posición promedio'].every(k => new RegExp(k).test(t)) && /Clics: marca y no marca/.test(t) && /Impresiones por tramo de posición/.test(t);
    o.antes = el.innerHTML.indexOf('Evolución del año') < el.innerHTML.indexOf('Oportunidades') && el.innerHTML.indexOf('Evolución del año') > el.innerHTML.indexOf('Palabras de marca');
    o.conservaLoDemas = /Optimizar ya/.test(t) && /Demanda emergente/.test(t) && /Lo que se busca en tu sitio/.test(t) === /Lo que se busca en tu sitio/.test(t);
    o.variaciones = /vs año anterior/.test(t) && /pp vs año anterior/.test(t) && /(mejoró|bajó|igual) [\d.,]+ vs año anterior|igual vs año anterior/.test(t);
    o.tabla = el.querySelector('details details table') !== null && /Ver como tabla/.test(t);
    o.ayudas = [...el.querySelectorAll('svg title')].some(x => /mismo mes del año anterior/.test(x.textContent));
    o.sinRotos = !/NaN|undefined|Infinity/.test(el.innerHTML);
    o.movil = (() => { document.body.style.width = '390px'; const m = el.scrollWidth <= 392; document.body.style.width = ''; return m; })();
    // datos reales simulados: llamada al Worker con la marca, meses faltantes, mes incompleto y año anterior ausente
    S.demo = false; S.seoEvo = null; TURSO.disponible = () => true; window.turOk = () => true; S.seo = { estado: 'ok', datos: seoDemo() };
    const fila = (mes, c, i, p, x = {}) => Object.assign({ mes, clics: c, impr: i, posimp: p * i, clics_marca: Math.round(c * 0.3), impr_marca: 10, posimp_marca: 10, consultas: 20, dias: 4, ult: mes + '-26', i_t1: 0, c_t1: 0, q_t1: 0, i_t2: i, c_t2: c, q_t2: 20, i_t3: 0, c_t3: 0, q_t3: 0, i_t4: 0, c_t4: 0, q_t4: 0 }, x);
    const llamadas = []; TURSO.leer = async (n, par) => { llamadas.push([n, par]); if (n !== 'seo-serie') return null; return { desde: '2026-02-01', hasta: '2026-12-26', marca: par.marca, meses: ['2026-02', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'].map((m, k) => fila(m, 100 + k * 10, 5000, 7)).concat([fila('2026-12', 30, 1500, 7, { ult: '2026-12-07' })]) }; };
    seoCfg().marca = ['hogar farmacia']; renderSEO(); await esp(200); t = el.innerText;
    o.llamaWorker = llamadas.length === 1 && llamadas[0][0] === 'seo-serie' && llamadas[0][1].meses === 24 && llamadas[0][1].marca[0] === 'hogar farmacia';
    o.noRepite = (renderSEO(), await esp(100), llamadas.length === 1);
    o.hueco = /No hay datos cargados de mar 26/.test(t) && /como hueco, no como cero/.test(t);
    o.incompleto = /diciembre 2026\) está incompleto/.test(t) && /cifras grandes: noviembre 2026/.test(t);
    o.sinAnioAnterior = /Todavía no hay un año anterior para comparar/.test(t) && /sin año anterior/.test(t);
    o.marcaTexto = /de los clics fueron de marca/.test(t) && /30 %/.test(t);
    // cambiar las palabras de marca vuelve a pedir la serie
    guardarMarcaSEO('otra marca'); await esp(250); o.recarga = llamadas.length === 2 && llamadas[1][1].marca[0] === 'otra marca';
    // sin palabras de marca: aviso en lugar de la gráfica
    guardarMarcaSEO(''); await esp(250); t = el.innerText; o.sinMarca = /Escribe tus palabras de marca arriba/.test(t) && el.querySelectorAll('svg[role="img"]').length === 5;
    // error del Worker: aviso con reintento y el resto de la pestaña sigue
    TURSO.leer = async n => n === 'seo-serie' ? null : null; S.seoEvo = null; renderSEO(); await esp(200); t = el.innerText;
    o.error = /No se pudo leer la evolución del año/.test(t) && /Reintentar/.test(t) && /Optimizar ya/.test(t);
    // «Cómo estamos»: resumen corto con cifras, visible arriba y copiable
    const caida = ['2026-08', '2026-09', '2026-10', '2026-11'].map((m, k) => fila(m, [90000, 88000, 81848, 68235][k], [8e6, 8e6, 8444541, 6254492][k], [7, 6.9, 6.9, 6.5][k], { consultas: [50000, 50000, 51430, 45030][k], ult: m + '-01', i_t1: 0 }));
    TURSO.leer = async () => ({ desde: '2026-08-01', hasta: '2026-11-01', marca: [], meses: caida }); seoCfg().marca = []; S.seoEvo = null; renderSEO(); await esp(250); t = el.innerText;
    o.comoEstamos = /Cómo estamos/.test(t) && /Noviembre cayó contra octubre: clics −17 % \(81,848 → 68,235\), impresiones −26 %/.test(t) && /no peor ranking/.test(t) && /Atención/.test(t);
    o.arribaDeGraficas = el.innerHTML.indexOf('Cómo estamos') < el.innerHTML.indexOf('Evolución del año');
    o.corto = (el.innerHTML.match(/<li>/g) || []).length <= 12 && S._seoLectura.secciones.every(x => x[1].length <= 2);
    let copiado = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async x => { copiado = x; } }, configurable: true }); copiarLecturaSEO(); await esp(50);
    o.copia = /^Cómo estamos en SEO/.test(copiado || '') && /Atención:\n- Noviembre cayó/.test(copiado || '');
    // sin datos de ejemplo cargados todavía
    TURSO.leer = async () => ({ desde: null, hasta: null, marca: [], meses: [] }); S.seoEvo = null; renderSEO(); await esp(200); o.vacio = !/Evolución del año/.test(el.innerText) && /Oportunidades/.test(el.innerText);
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
