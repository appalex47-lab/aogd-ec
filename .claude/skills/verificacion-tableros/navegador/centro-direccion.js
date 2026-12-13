// Centro de Dirección Comercial (index.html): lee el pacing, el resumen y las acciones que ya existen, sin tocar la nube.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  for (const [w, h] of [[1280, 900], [390, 800], [320, 700]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + RAIZ + '/index.html'); await pg.waitForTimeout(700);
    const sinNube = await pg.evaluate(() => ({ activo: document.getElementById('mgr-panel-centro') && !document.getElementById('mgr-panel-centro').classList.contains('hidden'), est: (document.getElementById('centro-estado') || {}).innerText || '', tab: document.getElementById('mgr-tab-centro').getAttribute('aria-current') }));
    if (w === 1280) ok('es la vista inicial del Gerente y, sin nube, dice por qué no hay lectura', sinNube.activo && sinNube.tab === 'page' && /Sin conexión|clave|Cargar|Cargando/i.test(sinNube.est), sinNube);
    // Con datos simulados (no se escribe nada)
    const r = await pg.evaluate(() => {
      const hoy = hoyISO(new Date()), ayer = hoyISO(new Date(Date.now() - 864e5)), futuro = hoyISO(new Date(Date.now() + 5 * 864e5));
      hoyAcc.estado = 'ok'; hoyAcc.ult = {};
      hoyAcc.pac = { corte: hoy, ventana: 'Mes a la fecha', actualizado: new Date().toISOString(), canales: [
        { c: 'ecommerce', nombre: 'Web', g: 'ok', pct: 105, real: 1050000, plan: 1000000 }, { c: 'app', nombre: 'App', g: 'alta', pct: 80, real: 400000, plan: 500000, causa: 'afectan: pedidos' },
        { c: 'whatsapp', nombre: 'WhatsApp', g: 'sin', real: null, plan: null }, { c: 'llamadas', nombre: 'Llamadas', g: 'ok', pct: 100, real: 90000, plan: 90000 }] };
      hoyAcc.res = { rd: { actualizado: new Date().toISOString(), items: [{ tipo: 'decidir', pri: 'alta', t: 'Decidir ahora: App fuera de su pacing', causa: 'pedidos', por: [['Pedidos', '−12 %', 'mal']], href: 'herramientas/Comercial.html#vista=categorias' }, { tipo: 'semana', pri: 'media', t: 'Vigilar Web' }] },
        co: { actualizado: new Date().toISOString(), items: [{ tipo: 'oportunidad', pri: 'impulsar', t: 'Impulsar: Vitaminas', href: 'https://malo.example/x' }] } };
      hoyAcc.lista = [{ origen: 'Revisión Diaria', titulo: 'Revisar App', responsable: 'Ana', estatus: 'Pendiente', comp: ayer }, { origen: 'Comercial', titulo: 'Empujar vitaminas', responsable: '', estatus: 'En curso', comp: futuro }, { origen: 'Comercial', titulo: 'Cerrada', responsable: 'Luis', estatus: 'Completada', comp: ayer, resultado: 'Subió' }, { origen: 'Comercial', titulo: 'Cancelada', responsable: 'Luis', estatus: 'Pendiente', comp: ayer, cancelada: true }];
      centroNivel = 'gerente'; renderCentro(); const q = id => document.getElementById(id), tx = id => q(id).innerText;
      const o = { resultado: /\$1,540,000/.test(tx('centro-resultado')) && /96\.9 %/.test(tx('centro-resultado')) && /3 de 4 canales/.test(tx('centro-resultado')), noProyecta: /no es proyección/i.test(tx('centro-resultado'))
        , canales: q('centro-canales').querySelectorAll('tbody tr').length === 4 && /Sin datos/.test(tx('centro-canales')) && /Influencia/.test(tx('centro-canales')) && /denominadores/.test(tx('centro-canales'))
        , atencion: /Crítica/i.test(tx('centro-atencion')) && /Decidir ahora: App/.test(tx('centro-atencion')), oport: /Impulsar: Vitaminas/.test(tx('centro-oportunidades'))
        , enlaceSeguro: !/malo\.example/.test(q('centro-oportunidades').innerHTML) && !!q('centro-atencion').querySelector('a[href^="herramientas/Comercial.html#vista=categorias"]')
        , acc: /Abiertas/i.test(tx('centro-acciones')) && q('centro-acciones').querySelectorAll('tbody tr').length === 2 && /Vencida/.test(tx('centro-acciones')) && !/Cancelada/.test(tx('centro-acciones').replace(/canceladas no cuentan/i, '')) && /sin responsable/.test(tx('centro-acciones')) }
      o.sinNaN = !/NaN|undefined|Infinity/.test(document.getElementById('centro-raiz').innerText);
      centroNivelSet('analista'); o.analista = /Evidencia/.test(tx('centro-atencion')) && /afectan: pedidos/.test(tx('centro-canales')) && /Concluidas/.test(tx('centro-acciones'));
      const raiz = document.getElementById('centro-raiz'), con = document.documentElement.scrollWidth; raiz.style.display = 'none'; const sin = document.documentElement.scrollWidth; raiz.style.display = ''; o.sinDesbordeNuevo = con <= sin;   // el portal ya tenía ~11 px de más a 320 px por otros bloques; el Centro no suma
      hoyAcc.pac = null; hoyAcc.res = {}; hoyAcc.lista = []; centroNivelSet('gerente'); o.vacio = /Sin lectura de pacing/.test(tx('centro-resultado')) && /Sin acciones abiertas/.test(tx('centro-acciones')) && !/NaN|undefined/.test(document.getElementById('centro-raiz').innerText);
      return o; });
    ok(`contenido y bloques A–E a ${w} px`, Object.values(r).every(Boolean), r);
    ok(`sin errores de página a ${w} px`, errs.length === 0, errs.join('|'));
    await ctx.close();
  }
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
