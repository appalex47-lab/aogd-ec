// Tráfico y Conversión · conversión real contra su meta por canal, usuarios por segmento, aviso «mucha frecuencia, poca compra» y enlaces a los datos propios de cada canal.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    entrarDemo(); const out = {}, pl = () => { PLANRD.h = { [S.mes]: { ecommerce: Array.from({ length: 31 }, () => ({ sesionesPlan: 5000, pedidosPlan: 120 })), app: Array.from({ length: 31 }, () => ({ sesionesPlan: 1000, pedidosPlan: 50 })) } }; PLANRD.cargado = true; };
    const val = () => { VALOR.k = null; pintarValor(analisis()); VALOR.k = null; pintarValor(analisis()); return document.getElementById('valor-trafico'); };
    // (a) conversión real por canal contra su meta
    pl(); let el = val(); const cc = el.querySelector('#conv-canal'); out.hayTabla = !!cc && !!cc.querySelector('[data-conv-canal="Web"]') && !!cc.querySelector('[data-conv-canal="App"]');
    const num = t => parseFloat(t.replace(',', '.'));
    out.metas = ['Web', 'App'].map(k => { const c = cc && cc.querySelector(`[data-conv-canal="${k}"]`); if (!c) return false;
      const real = num(c.querySelector('span.text-lg').textContent), m = (c.querySelector(`[data-conv-meta="${k}"]`) || {}).textContent || '', mm = m.match(/Meta: ([\d.]+)% · vas ([\d.]+) pp (arriba|abajo)/); if (!mm) return false;
      const meta = parseFloat(mm[1]), dif = parseFloat(mm[2]) * (mm[3] === 'arriba' ? 1 : -1); return Math.abs(real - meta - dif) < 0.02 && Math.abs(meta - (k === 'Web' ? 2.4 : 5)) < 0.01; });
    // sin plan: se dice y no se inventa
    PLANRD.h = null; el = val(); out.sinMeta = /Sin meta de Revisión Diaria para este canal/.test((el.querySelector('#conv-canal') || {}).textContent || '') && !/Meta: /.test((el.querySelector('#conv-canal') || {}).textContent || '');
    // con Web o App solo no sale la tabla
    pl(); S.canal = 'Web'; out.soloWeb = !val().querySelector('#conv-canal'); S.canal = 'Total';
    // (b) usuarios por segmento: columnas en Fuentes y Dispositivo, línea en Campañas
    S.registros.forEach(r => { r.usr = Math.max(1, Math.round(r.ses / 1.2)); });
    let A = analisis(); out.usrOk = S._usr.ok;
    const cF = document.createElement('div'); cF.innerHTML = tablaCompacta({ id: 'fuentes', titulo: 'x', col1: 'Fuente', items: A.porFuente, uni: { crU: A.total.cr }, nota: '', filaDe: f => ({ nombre: f.fuente, clave: f.fuente, mix: f.mix, alertas: [], tituloAccion: f.fuente }), tipoAccion: 'Fuente' });
    out.cols = /Ped\.\/usuario/.test(cF.textContent) && cF.querySelectorAll('[data-usr="usuarios"]').length === A.porFuente.length && cF.querySelectorAll('[data-usr="pedidos"]').length === A.porFuente.length;
    out.colspan = /colspan="10"/.test(cF.innerHTML);
    // los usuarios por día cuadran con la suma de la ventana
    const g0 = A.porFuente[0], esperado = Math.round(g0.t.usr / A.V.dias); out.usrDia = cF.querySelector('[data-usr="usuarios"] .text-sm').textContent.replace(/\D/g, '') === String(esperado).replace(/\D/g, '');
    // sin usuarios: se esconden las columnas y no hay errores
    const guardado = S.registros.map(r => r.usr); S.registros.forEach(r => { r.usr = null; }); A = analisis(); out.sinUsr = !S._usr.ok;
    const cG = document.createElement('div'); cG.innerHTML = tablaCompacta({ id: 'fuentes', titulo: 'x', col1: 'Fuente', items: A.porFuente, uni: { crU: A.total.cr }, nota: '', filaDe: f => ({ nombre: f.fuente, clave: f.fuente, mix: f.mix, alertas: [], tituloAccion: f.fuente }), tipoAccion: 'Fuente' });
    out.sinCols = !/Ped\.\/usuario/.test(cG.textContent) && /colspan="8"/.test(cG.innerHTML) && !A.alertas.some(a => a.frecuencia);
    S.registros.forEach((r, i) => { r.usr = guardado[i]; });
    // (c) «mucha frecuencia, poca compra»: una fuente con 3 sesiones por usuario y 30 % del CR del total
    S.registros.forEach(r => { r.usr = Math.max(1, Math.round(r.ses / 1.2)); });
    const A00 = analisis(), conAl = new Set(A00.alertasPorDim.Fuente.map(a => a.titulo)), totSes = A00.porFuente.reduce((s, x) => s + x.t.ses, 0);
    // candidatas: fuentes sin otra alerta (con alerta propia ya sale en la lista); se prueba cada una porque con pocos pedidos la caída del CR puede ser ruido y no alertar
    const cands = A00.porFuente.filter(f => f.volumenOk && !conAl.has(f.fuente) && !/^\(direct\)/.test(f.fuente) && f.t.ses < 0.5 * totSes).sort((x, y) => y.t.ped - x.t.ped).map(f => f.fuente);
    const base = S.registros.map(r => ({ usr: r.usr, ped: r.ped, chk: r.chk, car: r.car }));
    let f0 = cands[0], al = null;
    for (const c of cands) {
      S.registros.forEach((r, i) => { r.usr = base[i].usr; r.ped = base[i].ped; r.chk = base[i].chk; r.car = base[i].car; if (r.s === c) { r.usr = Math.max(1, Math.round(r.ses / 3)); r.ped = Math.round(r.ses * 0.3 * A00.total.cr / 100); r.chk = Math.max(r.ped, Math.round(r.chk * 0.5)); r.car = Math.max(r.chk, r.car); } });
      A = analisis(); al = A.alertasPorDim.Fuente.find(a => a.frecuencia && a.titulo === c); f0 = c; if (al) break;
    }
    out.frec = !!al && al.sev === 'aviso' && /Mucha frecuencia, poca compra/.test(al.detalle) && /sesiones por usuario/.test(al.detalle);
    const veredAntes = veredictos(A); out.fueraVeredicto = !alertaDeVeredicto(A, 'conversion') || alertaDeVeredicto(A, 'conversion').titulo !== f0 || !alertaDeVeredicto(A, 'conversion').frecuencia;
    out.noEnVeredicto = !A.alertas.filter(a => a.sev !== 'aviso' && a.causa).some(a => a.frecuencia);
    // una fuente normal no la dispara: mismas sesiones por usuario que el total
    S.registros.forEach((r, i) => { r.usr = base[i].usr; r.ped = base[i].ped; r.chk = base[i].chk; r.car = base[i].car; });
    out.normalNo = !analisis().alertas.some(a => a.frecuencia);
    // (d) enlaces a los datos propios del canal
    const g = (ped, esp) => ({ t: { ped }, pedEsp: esp, volumenOk: true, baseOk: true });
    const conc = avisoCanales({ Web: g(198, 200), App: g(1000, 1184) }, 1198), opu = avisoCanales({ Web: g(223, 204), App: g(1090, 1184) }, 1313), concW = avisoCanales({ Web: g(300, 200), App: g(1190, 1184) }, 1490);
    out.enlaceApp = /Ver iOS y Android/.test(conc) && /Ver iOS y Android/.test(opu) && /verSoloCanal\('App', 'dispositivo'\)/.test(conc);
    out.enlaceWeb = /Ver fuentes y campañas de Web/.test(concW) && /verSoloCanal\('Web', 'fuentes'\)/.test(concW);
    cambiarVista('resumen'); verSoloCanal('App', 'dispositivo'); out.llegaApp = S.canal === 'App' && S.vista === 'dispositivo' && document.getElementById('sel-canal').value === 'App';
    cambiarVista('resumen'); verSoloCanal('Web', 'fuentes'); out.llegaWeb = S.canal === 'Web' && S.vista === 'fuentes'; verSoloCanal('Total'); cambiarVista('resumen');
    const hh = document.getElementById('valor-trafico').innerHTML + cF.innerHTML, mi = hh.search(/NaN|Infinity|undefined/); out.nan = mi >= 0 ? hh.slice(Math.max(0, mi - 100), mi + 30) : null; return out;
  });
  ok('hay tabla de conversión por canal con Web y App', r.hayTabla, r);
  ok('cada canal muestra su meta (plan de su canal) y la diferencia en pp cuadra con real − meta', r.metas.every(Boolean), r.metas);
  ok('sin plan no inventa meta', r.sinMeta, r);
  ok('con Web o App solo no sale la tabla', r.soloWeb, r);
  ok('Fuentes: columnas de usuarios y pedidos por usuario, con colspan acorde', r.usrOk && r.cols && r.colspan, r);
  ok('usuarios por día = usuarios de la ventana ÷ días', r.usrDia, r);
  ok('sin usuarios se esconden las columnas', r.sinUsr && r.sinCols, r);
  ok('«Mucha frecuencia, poca compra» sale como aviso y no entra a los veredictos', r.frec && r.noEnVeredicto, r);
  ok('un segmento normal no dispara el aviso', r.normalNo, r);
  ok('el aviso Web/App lleva a iOS y Android (App) o a fuentes (Web)', r.enlaceApp && r.enlaceWeb && r.llegaApp && r.llegaWeb, r);
  ok('sin NaN ni undefined', !r.nan, r);
  ok('sin errores de página', errs.length === 0, errs.join('|'));
  await b.close(); console.log(T.every(Boolean) ? 'Todo bien' : 'HAY FALLAS'); process.exit(T.every(Boolean) ? 0 : 1);
})();
