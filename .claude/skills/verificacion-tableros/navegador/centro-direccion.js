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
      const hace5 = hoyISO(new Date(Date.now() - 5 * 864e5)), hoy = hoyISO(new Date()), ayer = hoyISO(new Date(Date.now() - 864e5)), futuro = hoyISO(new Date(Date.now() + 5 * 864e5));
      hoyAcc.estado = 'ok'; hoyAcc.ult = {};
      const mes = (real, plan, cierre, meta, x) => Object.assign({ real, plan, cumpl: Math.round(1000 * real / plan) / 10, brecha: real - plan, parcial: false, diasCapturados: 9, diasRestantes: 21, cierre, piso: cierre && Math.round(cierre * 0.97), techo: cierre && Math.round(cierre * 1.03), meta }, x || {});
      hoyAcc.pac = { corte: hoy, ventana: 'Mes a la fecha', actualizado: new Date().toISOString(), mes: mes(1540000, 1590000, 4700000, 4800000, { puente: { trafico: -30000, conversion: -15000, ticket: -5000, sinCaptura: 0, sinBase: 0, total: -50000 } }), canales: [
        { c: 'ecommerce', nombre: 'Web', g: 'ok', pct: 105, real: 1050000, plan: 1000000, mes: mes(1050000, 1000000, 3300000, 3000000) }, { c: 'app', nombre: 'App', g: 'alta', pct: 80, real: 400000, plan: 500000, causa: 'afectan: pedidos', mes: mes(400000, 500000, 1200000, 1500000) },
        { c: 'whatsapp', nombre: 'WhatsApp', g: 'sin', real: null, plan: null, mes: null }, { c: 'llamadas', nombre: 'Llamadas', g: 'ok', pct: 100, real: 90000, plan: 90000, mes: mes(90000, 90000, 270000, 300000) }] };
      hoyAcc.res = { rd: { actualizado: new Date().toISOString(), items: [{ tipo: 'decidir', pri: 'alta', t: 'Decidir ahora: App fuera de su pacing', causa: 'pedidos', por: [['Pedidos', '−12 %', 'mal']], href: 'herramientas/Comercial.html#vista=categorias', imp: 100000, impTipo: 'observado', desde: ayer }, { tipo: 'semana', pri: 'media', t: 'Vigilar Web', desde: hace5 }, { tipo: 'semana', pri: 'media', rol: ['a'], t: 'Revisar captura (solo analista)' }] },
        tc: { actualizado: new Date().toISOString(), items: [{ tipo: 'semana', pri: 'alta', t: 'Ajustar campaña X', est: { n: 40, u: 'pedidos que no llegan' }, desde: hoy }] },
        co: { actualizado: new Date().toISOString(), items: [{ tipo: 'oportunidad', pri: 'impulsar', t: 'Impulsar: Vitaminas', href: 'https://malo.example/x' }] } };
      hoyAcc.lista = [{ origen: 'Revisión Diaria', titulo: 'Revisar App', responsable: 'Ana', estatus: 'Pendiente', comp: ayer }, { origen: 'Comercial', titulo: 'Empujar vitaminas', responsable: '', estatus: 'En curso', comp: futuro }, { origen: 'Comercial', titulo: 'Cerrada', responsable: 'Luis', estatus: 'Completada', comp: ayer, resultado: 'Subió' }, { origen: 'Comercial', titulo: 'Cancelada', responsable: 'Luis', estatus: 'Pendiente', comp: ayer, cancelada: true }];
      centroNivel = 'gerente'; renderCentro(); const q = id => document.getElementById(id), tx = id => q(id).innerText;
      const o = { resultado: /\$1,540,000/.test(tx('centro-resultado')) && /\$1,590,000/.test(tx('centro-resultado')) && /96\.9 %/.test(tx('centro-resultado')) && /3 de 4 canales/.test(tx('centro-resultado')), noProyecta: /no es proyección/i.test(tx('centro-resultado'))
        , canales: q('centro-canales').querySelectorAll('tbody tr').length === 4 && /Sin datos/.test(tx('centro-canales')) && /Influencia/.test(tx('centro-canales')) && /denominadores/.test(tx('centro-canales'))
        , atencion: /Crítica/i.test(tx('centro-atencion')) && /Decidir ahora: App/.test(tx('centro-atencion')), oport: /Impulsar: Vitaminas/.test(tx('centro-oportunidades'))
        , enlaceSeguro: !/malo\.example/.test(q('centro-oportunidades').innerHTML) && !!q('centro-atencion').querySelector('a[href^="herramientas/Comercial.html#vista=categorias"]')
        , acc: /Abiertas/i.test(tx('centro-acciones')) && q('centro-acciones').querySelectorAll('tbody tr').length === 2 && /Vencida/.test(tx('centro-acciones')) && !/Cancelada/.test(tx('centro-acciones').replace(/canceladas no cuentan/i, '')) && /sin responsable/.test(tx('centro-acciones')) }
      o.proyeccion = /\$4,700,000/.test(tx('centro-proyeccion')) && /\$4,800,000/.test(tx('centro-proyeccion')) && /97\.9 %/.test(tx('centro-proyeccion')) && /no es venta confirmada/.test(tx('centro-resultado')) && /\$3,300,000/.test(tx('centro-canales')) && /Ritmo reciente/.test(tx('centro-canales')) && /\$30,000|−\$30,000/.test(tx('centro-puente'));
      o.igualAlPortal = (() => { const hero = (selectHeroChannel(1), document.getElementById('hero-pacing').innerText); return /80\.0 %/.test(hero) && /\$400,000/.test(hero) && /\$1,200,000/.test(hero) && /Ritmo reciente/.test(hero); })();
      o.impacto = /\$100,000/.test(tx('centro-atencion')) && /observado/.test(tx('centro-atencion')) && /≈ 40/.test(tx('centro-atencion')) && /pedidos que no llegan \(estimado\)/.test(tx('centro-atencion')) && /sin cifra publicada/.test(tx('centro-atencion'));
      o.persistencia = /sube por persistencia/.test(tx('centro-atencion'));
      o.rolGerente = !/solo analista/.test(tx('centro-atencion')) && !document.getElementById('ger-decidir') && !/Qué decidir hoy/.test(document.getElementById('mgr-panel-estrategia').textContent);
      o.sinNaN = !/NaN|undefined|Infinity/.test(document.getElementById('centro-raiz').innerText);
      centroNivelSet('analista'); o.analista = /solo analista/.test(tx('centro-atencion')) && /Por qué este nivel/.test(tx('centro-atencion')) && /Persiste 5 días/.test(tx('centro-atencion')) && /Evidencia/.test(tx('centro-atencion')) && /afectan: pedidos/.test(tx('centro-canales')) && /Concluidas/.test(tx('centro-acciones'));
      const raiz = document.getElementById('centro-raiz'), con = document.documentElement.scrollWidth; raiz.style.display = 'none'; const sin = document.documentElement.scrollWidth; raiz.style.display = ''; o.sinDesbordeNuevo = con <= sin;   // el portal ya tenía ~11 px de más a 320 px por otros bloques; el Centro no suma
      hoyAcc.pac = null; hoyAcc.res = {}; hoyAcc.lista = []; centroNivelSet('gerente'); o.vacio = /Sin lectura de pacing/.test(tx('centro-resultado')) && /Sin acciones abiertas/.test(tx('centro-acciones')) && !/NaN|undefined/.test(document.getElementById('centro-raiz').innerText);
      return o; });
    ok(`contenido y bloques A–E a ${w} px`, Object.values(r).every(Boolean), r);
    ok(`sin errores de página a ${w} px`, errs.length === 0, errs.join('|'));
    await ctx.close();
  }
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
