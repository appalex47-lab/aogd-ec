// Hoy · engrane con el estado de actualización: hasta qué día llega cada dato y cuándo publicó cada herramienta su resumen. Solo lee fechas que Hoy ya consulta.
// Reloj controlado: la prueba usa fechas de diciembre de 2026 y antes dependía de la fecha real (falló desde el 1-ene-2027). El reloj se fija en el 28-dic-2026; FECHA_PRUEBA solo sirve para reproducir otro día concreto (no todos los días dan el mismo resultado).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  for (const [w, h] of [[1280, 900], [390, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.route(/^https?:\/\/(?!file)/, r => r.request().url().includes('tailwindcss') ? r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind = {};' }) : r.abort());
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.clock.setFixedTime(new Date((process.env.FECHA_PRUEBA || '2026-12-28') + 'T12:00:00')); await pg.goto('file://' + RAIZ + '/index.html'); await pg.waitForTimeout(700);
    const r = await pg.evaluate(() => {
      const o = {}, dia = n => hoyISO(new Date(Date.now() - n * 864e5)), iso = n => new Date(Date.now() - n * 864e5).toISOString(), tx = id => (document.getElementById(id) || { innerText: '' }).innerText;
      o.engrane = !!document.getElementById('hoy-engrane'); // antes de cargar: sin aviso
      hoyFecha = null; renderHoy(); o.sinAviso = !document.getElementById('hoy-engrane-aviso');
      hoyEstadoVer(true); o.sinLectura = /Sin lectura de fechas|Leyendo/.test(tx('hoy-estado')) && !/NaN|undefined/.test(tx('hoy-board'));
      hoyEstadoVer(false);
      hoyAcc.estado = 'ok'; hoyAcc.pac = { corte: dia(1) }; hoyAcc.ult = { venta: dia(1), trafico: dia(4), negados: dia(5), busquedas: dia(1) };
      hoyAcc.res = { rd: { actualizado: iso(0), items: [] }, tc: { actualizado: iso(4), items: [] }, co: { actualizado: iso(1), items: [] }, de: { actualizado: iso(5), items: [] } };
      renderHoy(); const av = document.getElementById('hoy-engrane-aviso'); o.aviso = !!av && av.classList.contains('is-bad') && av.textContent.trim() === '4';
      document.getElementById('hoy-engrane').click();
      const filas = [...document.querySelectorAll('#hoy-estado tbody tr')].map(f => f.innerText.replace(/\s+/g, ' '));
      o.tabla = filas.length === 5 && /Tráfico.*Con retraso/.test(filas.find(f => /Sesiones/.test(f))) && /Negados.*Atrasado/.test(filas.find(f => /Negados/.test(f))) && /Venta diaria.*Al día/.test(filas.find(f => /Venta diaria/.test(f)));
      o.resumenes = /hace 4 días/.test(tx('hoy-board')) && /hace 5 días/.test(tx('hoy-board')) && /hoy/.test(tx('hoy-board'));
      o.aviso2 = /4 datos con retraso/.test(tx('hoy-board'));
      o.enlaces = [...document.querySelectorAll('#hoy-estado a')].every(a => /^herramientas\//.test(a.getAttribute('href')) && a.getAttribute('rel') === 'noopener') && document.querySelectorAll('#hoy-estado a').length === 5;
      o.sinNaN = !/NaN|undefined|Infinity/.test(tx('hoy-board'));
      hoyEstadoVer(false); o.vuelve = !!document.getElementById('hoy-engrane') && !document.getElementById('hoy-estado');
      hoyAcc.pac = { corte: dia(0) }; hoyAcc.ult = { venta: dia(1), trafico: dia(1), negados: dia(0), busquedas: dia(1) }; hoyAcc.res = { rd: { actualizado: iso(0) }, tc: { actualizado: iso(0) }, co: { actualizado: iso(0) }, de: { actualizado: iso(0) } };
      renderHoy(); o.sinAvisoTodoOk = !document.getElementById('hoy-engrane-aviso'); document.getElementById('hoy-engrane').click(); o.todoAlDia = /Todo está al día/.test(tx('hoy-board'));
      return o;
    });
    if (w === 1280) Object.entries(r).forEach(([k, v]) => ok(k, v)); else ok('móvil 390: mismas comprobaciones', Object.values(r).every(Boolean), r);
    if (w === 390) { const dsc = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok('móvil: sin desborde horizontal nuevo', dsc <= 12, dsc); }
    ok(`sin errores de página (${w})`, !errs.length, errs.join('|')); await ctx.close();
  }
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
