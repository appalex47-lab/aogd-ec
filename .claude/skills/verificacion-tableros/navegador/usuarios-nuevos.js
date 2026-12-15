// Tráfico y Conversión · Usuarios nuevos y recurrentes (columna opcional «Usuarios nuevos» de GA4).
// Reglas: recurrentes = usuarios − nuevos; el cambio de usuarios por día = nuevos + recurrentes (exacto); solo con la columna en el 95 % o más de las sesiones; sin ella todo igual que antes.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    entrarDemo(); const out = {};
    // (1) con la columna: análisis y suma exacta
    let A = analisis(), NR = nuevosAnalisis(A); out.hay = !!NR;
    if (NR) { out.suma = Math.abs(NR.dN + NR.dR - NR.dUsr) < 1e-6; out.recur = Math.abs(NR.recDia + NR.nueDia - usuariosAnalisis(A).usrDia) < 1e-6; out.pct = NR.pN > 0 && NR.pN < 100; }
    // (2) la línea «Quién trae los usuarios» sale cuando hay cambio de mezcla: lo forzamos subiendo nuevos en la ventana actual
    const V = A.V; S.registros.forEach(x => { if (x.f >= V.ini && x.f <= V.fin && x.usr) x.nue = Math.min(x.usr, Math.round(x.nue * 1.5)); });
    A = analisis(); NR = nuevosAnalisis(A); const html = panelEcuacion(A), d = document.createElement('div'); d.innerHTML = html; const tx = d.textContent.replace(/\s+/g, ' ');
    out.linea = /Quién trae los usuarios: [\d,]+ nuevos por día \(\d+ %; lo normal \d+ %\) y [\d,]+ recurrentes\. El cambio de usuarios por día \([+−][\d,]+\) = nuevos [+−][\d,]+/.test(tx);
    out.casilla = /% nuevos \(normal \d+ %\)/.test(d.querySelector('[data-usuarios="casilla"]').textContent);
    out.subio = NR.dPP > 2;
    // (3) por segmento: columna en Fuentes
    const cF = document.createElement('div'); cF.innerHTML = tablaCompacta({ id: 'fuentes', titulo: 'x', col1: 'Fuente', items: A.porFuente, uni: { crU: A.total.cr }, nota: '', filaDe: f => ({ nombre: f.fuente, clave: f.fuente, mix: f.mix, alertas: [], tituloAccion: f.fuente }), tipoAccion: 'Fuente' });
    out.seg = cF.querySelectorAll('[data-usr="nuevos"]').length === A.porFuente.length && /% nuevos \(normal \d+ %\)/.test(cF.textContent);
    // (4) cobertura incompleta: sin la columna en menos del 95 % de las sesiones no se muestra nada
    const guardado = S.registros.map(x => x.nue); S.registros.forEach((x, i) => { if (i % 2 === 0) x.nue = null; });
    A = analisis(); out.sinCob = nuevosAnalisis(A) === null && !/data-usuarios="nuevos"/.test(panelEcuacion(A)) && !S._usr.nueOk;
    // (5) sin la columna: todo igual que antes y sin errores
    S.registros.forEach(x => { x.nue = null; }); A = analisis(); out.sinCol = nuevosAnalisis(A) === null && !!usuariosAnalisis(A) && !/% nuevos/.test(panelEcuacion(A)) && !/nuevos/.test(textoResumenEjecutivo(A).replace(/Usuarios nuevos/g, ''));
    S.registros.forEach((x, i) => { x.nue = guardado[i]; });
    // (6) lectura del archivo: «Usuarios nuevos» no se confunde con «Usuarios»; nuevos > usuarios se descarta con aviso
    const f0 = S.corte; window.XLSX = { utils: { sheet_to_json: ws => ws } };   // la librería de Excel viene de un CDN: se simula con filas ya leídas
    const filas = [{ Fecha: f0, Canal: 'Web', Fuente_Medio: 'google / cpc', Campaña: 'A', Dispositivo: 'Móvil', Sesiones: 100, 'Usuarios nuevos': 40, Usuarios: 80, Pedidos: 3 },
                   { Fecha: f0, Canal: 'Web', Fuente_Medio: 'google / cpc', Campaña: 'B', Dispositivo: 'Móvil', Sesiones: 100, 'Usuarios nuevos': 90, Usuarios: 80, Pedidos: 3 }];
    const R = parsearLibro({ SheetNames: ['h'], Sheets: { h: filas } }), a = R.registros.find(x => x.k === 'A'), bb = R.registros.find(x => x.k === 'B');
    out.parse = !!a && a.usr === 80 && a.nue === 40 && !!bb && bb.usr === 80 && bb.nue === null && R.advertencias.some(w => /más Usuarios nuevos que Usuarios/.test(w));
    // (7) base de datos: se guarda solo si hay dato; ida y vuelta
    out.bd = filaABD({ f: 'x', c: 'Web', s: 's', k: '', d: 'Móvil', ses: 1, usr: 1, nue: 1, pdp: 0, car: 0, chk: 0, ped: 0 }).usuarios_nuevos === 1 && !('usuarios_nuevos' in filaABD({ f: 'x', c: 'Web', s: 's', k: '', d: 'Móvil', ses: 1, usr: 1, nue: null, pdp: 0, car: 0, chk: 0, ped: 0 })) && filaDeBD({ fecha: 'x', usuarios_nuevos: 7 }).nue === 7 && filaDeBD({ fecha: 'x' }).nue === null;
    out.nan = /NaN|Infinity|undefined/.test(panelEcuacion(analisis())); return out;
  });
  ok('con la columna hay análisis de nuevos y recurrentes', r.hay && r.pct, r);
  ok('nuevos + recurrentes = usuarios; el cambio de usuarios = nuevos + recurrentes (exacto)', r.suma && r.recur, r);
  ok('la banda explica quién trae los usuarios, con cifras', r.linea && r.subio, r);
  ok('la casilla de Sesiones dice % de nuevos contra lo normal', r.casilla, r);
  ok('Fuentes muestra % de nuevos por segmento', r.seg, r);
  ok('con la columna en menos del 95 % de las sesiones no se muestra nada', r.sinCol !== undefined && r.sinCob, r);
  ok('sin la columna todo queda como antes', r.sinCol, r);
  ok('el archivo distingue «Usuarios nuevos» de «Usuarios» y descarta nuevos > usuarios con aviso', r.parse, r);
  ok('a la base se manda solo si hay dato y vuelve igual', r.bd, r);
  ok('sin NaN ni undefined', !r.nan, r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
