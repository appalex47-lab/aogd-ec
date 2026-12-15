// Centro de Dirección · alertas Alta o Crítica contra acciones abiertas, por herramienta. Cruce por herramienta; sin lectura de acciones no hay ceros.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/index.html'); await pg.waitForTimeout(700);
  const r = await pg.evaluate(() => {
    const hoy = hoyISO(new Date()), ayer = hoyISO(new Date(Date.now() - 864e5)), fut = hoyISO(new Date(Date.now() + 5 * 864e5)), now = new Date().toISOString(), o = {}, tx = id => (document.getElementById(id) || { innerText: '' }).innerText;
    hoyAcc.estado = 'ok'; hoyAcc.ult = {}; hoyAcc.pac = null;
    hoyAcc.res = { de: { actualizado: now, items: [{ tipo: 'decidir', pri: 'alta', t: 'Pedir a Abasto: Humalog', x: 'Cubrir 100 pzs', imp: 5000, impTipo: 'proyectado', desde: hoy }] }, rd: { actualizado: now, items: [{ tipo: 'decidir', pri: 'alta', t: 'Decidir ahora: Web fuera de su pacing', desde: hoy }] }, co: { actualizado: now, items: [{ tipo: 'semana', pri: 'alta', t: 'Recuperar: Bebé', desde: hoy }] } };
    hoyAcc.lista = [{ origen: 'Revisión Diaria', titulo: 'a', responsable: 'Ana', estatus: 'Pendiente', comp: ayer }, { origen: 'Comercial', titulo: 'b', responsable: 'Luis', estatus: 'En curso', comp: fut }];
    centroNivel = 'gerente'; renderCentro();
    const c = document.getElementById('centro-cobertura'); o.hay = !!c && c.getAttribute('data-cob') === '1';
    const filas = c ? [...c.querySelectorAll('tbody tr')].map(f => f.innerText.replace(/\s+/g, ' ')) : [];
    o.filas = filas.length === 3 && /Demanda.*1.*0.*Sin acción/.test(filas.find(f => /Demanda/.test(f))) && /Acción vencida/.test(filas.find(f => /Revisión Diaria/.test(f))) && /Con acción/.test(filas.find(f => /Comercial/.test(f)));
    const a = c.querySelector('a[href*="Acciones.html#nueva=1"]'), P = a ? new URLSearchParams(a.getAttribute('href').split('#')[1]) : null;
    o.registrar = !!P && P.get('titulo') === 'Pedir a Abasto: Humalog' && P.get('o') === 'de' && P.get('impacto') === '5000' && P.get('ref') === 'Centro de Dirección' && c.querySelectorAll('a[href*="nueva=1"]').length === 1;
    o.gerenteSinTitulos = !/Recuperar: Bebé/.test(c.innerText); centroNivelSet('analista'); o.analistaTitulos = /Recuperar: Bebé/.test(tx('centro-cobertura'));
    hoyAcc.lista = [{ origen: 'Demanda', titulo: 'x', estatus: 'Pendiente', comp: fut }, { origen: 'Revisión Diaria', titulo: 'y', estatus: 'Pendiente', comp: fut }, { origen: 'Comercial', titulo: 'z', estatus: 'Pendiente', comp: fut }]; renderCentro();
    o.todas = /Todas las alertas altas tienen una acción abierta/.test(tx('centro-cobertura')) && !document.querySelector('#centro-cobertura a[href*="nueva=1"]');
    hoyAcc.lista = null; renderCentro(); o.sinLectura = /Sin lectura de acciones/.test(tx('centro-atencion')) && !/NaN|undefined/.test(tx('centro-raiz'));
    hoyAcc.res = {}; hoyAcc.lista = []; renderCentro(); o.vacio = !document.getElementById('centro-cobertura');
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
