// Tráfico y Conversión · el brief nombra los productos de la campaña cuando Demanda tiene el export de GA4 por campaña.
// Sin archivo, sin conexión o sin equivalencia de nombre, el brief sale como siempre. La equivalencia la confirma una persona y se recuerda.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Trafico_y_Conversion.html'); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const o = {}; entrarDemo();
    const fin = S.corte, fila = (d, k, s, v) => ({ f: addDias(fin, -d), c: 'Web', s, k, d: 'Móvil', ses: 1000, usr: 900, nue: null, pdp: 400, car: v.car, chk: v.chk, ped: v.ped, ing: null });
    const R = []; for (let d = 0; d < 40; d++) { const ult = d < 7, mala = { car: 50, chk: 25, ped: 12 }, bien = { car: 120, chk: 60, ped: 30 };
      R.push(fila(d, 'AW FESA Ecom Dupi Max Feed AO', 'google / cpc', ult ? mala : bien), fila(d, '', 'google / organic', bien), fila(d, 'CampY', 'facebook / paid-social', bien)); }
    S.registros = R; S.vista = 'campanas'; renderTodo();
    const i = (S._campLista || []).findIndex(x => x.g.campana === 'AW FESA Ecom Dupi Max Feed AO'); o.hayCampana = i >= 0; if (i < 0) return o;
    const V = S._campA.V, fila5 = (campana, extra) => [['S1', 'GARDASIL 9', 1240, 210, 160, 140], ['S2', 'WEGOVY 2.4 MG', 3050, 80, 22, 15], ['S3', 'BEYFORTUS 100 MG', 1820, 96, 71, 48], ['S4', 'ZYTIGA 500 mg', 20, 0, 0, 0]].map(([sku, producto, vistas, carritos, checkouts, compras]) => ({ campana, sku, producto, vistas, carritos, checkouts, compras, vistas_campana: 6130, ...extra })).sort((x, y) => y.vistas - x.vistas);   // el Worker ya las entrega de más a menos vistas
    const nombreGA4 = 'av_fesa_ecomm_do_pmax_feed_ao', cob = { desde: addDias(fin, -200), hasta: fin };
    const ver = async (leer) => { TURSO.leer = leer; S._prod = null; await abrirBrief(i); return { texto: document.getElementById('brief-texto').textContent, panel: document.getElementById('brief-prod').innerHTML }; };
    const base = briefCampana(S._campLista[i], S._campA, hoyISO()).texto;
    // 1. sin conexión o sin archivo: el brief es el de siempre
    const a = await ver(async () => null); o.sinConexion = a.texto === base && a.panel === '' && /ubicaciones o productos con más clics/.test(a.texto);
    const b2 = await ver(async () => ({ cobertura: { desde: null, hasta: null }, filas: [] })); o.sinArchivo = b2.texto === base && b2.panel === '';
    const c = await ver(async () => ({ cobertura: { desde: addDias(fin, -400), hasta: addDias(fin, -300) }, filas: fila5(nombreGA4) })); o.fueraDeRango = c.texto === base && /fuera del periodo/.test(c.panel);
    // 2. el archivo trae la campaña con otro nombre: pide confirmar y no inventa productos
    const d = await ver(async () => ({ cobertura: cob, filas: fila5(nombreGA4).concat(fila5('av_fesa_ecomm_do_sem_brand_terms')) }));
    o.sinEquivalencia = d.texto === base && /ninguna se llama igual/.test(d.panel) && !!document.getElementById('brief-equiv') && document.getElementById('brief-equiv').options[0].value === nombreGA4;
    // 3. la persona confirma: el brief nombra los productos y se recuerda
    document.getElementById('brief-equiv').value = nombreGA4; confirmarEquivCamp();
    const t = document.getElementById('brief-texto').textContent;
    o.productos = /Productos que más vistas traen de esta campaña/.test(t) && /WEGOVY 2\.4 MG: 3,050 vistas \(50 % de las vistas de la campaña\), 80 carritos, 15 compras/.test(t) && /Traer a la revisión: gasto, CPC, CTR y las ubicaciones con más clics/.test(t);
    o.orden = t.indexOf('WEGOVY') < t.indexOf('BEYFORTUS') && t.indexOf('BEYFORTUS') < t.indexOf('GARDASIL');
    o.flojo = /WEGOVY[^\n]*Agrega al carrito mucho menos que el resto/.test(t) && !/GARDASIL[^\n]*Agrega al carrito mucho menos/.test(t) && !/ZYTIGA[^\n]*Agrega al carrito mucho menos/.test(t);
    o.guardada = S.config.equivCampanas && S.config.equivCampanas[nkCamp('AW FESA Ecom Dupi Max Feed AO')] === nombreGA4 && /tomados de la campaña «av_fesa_ecomm_do_pmax_feed_ao»/.test(document.getElementById('brief-prod').textContent);
    o.cabe = t.length > 0 && S._brief.texto === t;
    // 4. se recuerda al reabrir (sin volver a preguntar) y se puede quitar
    const e = await ver(async () => ({ cobertura: cob, filas: fila5(nombreGA4) })); o.recuerda = /Productos que más vistas/.test(e.texto) && !document.getElementById('brief-equiv');
    quitarEquivCamp(); o.quita = document.getElementById('brief-texto').textContent === base || /ninguna se llama igual/.test(document.getElementById('brief-prod').innerHTML);
    // 4b. si el archivo trae el grupo de canales de la sesión, el brief lo nombra; si no, sale como antes
    const g1 = await ver(async () => ({ cobertura: cob, filas: fila5('aw fesa ecom-dupi MAX feed ao', { grupos: 'Paid Search,Paid Social' }) })); o.conGrupo = /grupo de canales de la sesión: Paid Search, Paid Social/.test(g1.texto);
    const g2 = await ver(async () => ({ cobertura: cob, filas: fila5('aw fesa ecom-dupi MAX feed ao') })); o.sinGrupo = /Productos que más vistas/.test(g2.texto) && !/grupo de canales de la sesión/.test(g2.texto);
    // 4c. productos sin ID: el brief muestra el cruce con Comercial por nombre (referencia, no la venta de la campaña)
    const cr = await ver(async () => ({ cobertura: cob, filas: fila5('aw fesa ecom-dupi MAX feed ao').map((q, k) => k === 0 ? { ...q, sku: 'nombre:x', cruce: 'nombre', comercial: { sku: 'C1', unidades: 1250, venta: 98765 } } : k === 1 ? { ...q, sku: 'nombre:y', cruce: 'ambiguo', coincidencias: 2 } : k === 2 ? { ...q, sku: 'nombre:z', cruce: 'sin' } : q) }));
    o.cruceNombre = /Comercial \(cruce por nombre, todo el sitio en el periodo\): 1,250 piezas, \$98,765/.test(cr.texto) && /el nombre coincide con varios productos, sin cruce/.test(cr.texto) && /Sin coincidencia exacta de nombre en Comercial/.test(cr.texto) && (cr.texto.match(/Comercial/g) || []).length === 3;
    o.sinCruce = !/Comercial/.test(g2.texto);
    // 5. nombre igual salvo mayúsculas y símbolos: se une solo
    const f = await ver(async () => ({ cobertura: cob, filas: fila5('aw fesa ecom-dupi MAX feed ao') })); o.exacta = /Productos que más vistas/.test(f.texto) && /tomados de la campaña/.test(f.panel);
    // 6. el archivo llega antes del corte: lo dice
    const g = await ver(async () => ({ cobertura: { desde: cob.desde, hasta: addDias(fin, -3) }, filas: fila5('aw fesa ecom dupi max feed ao') })); o.hastaCorte = /el archivo de productos llega hasta ahí/.test(g.texto);
    // 7. acción desde el brief cabe y conserva los productos al inicio del recorte
    accionDesdeBrief(); o.accion = document.getElementById('acc-detalle').value.length <= 600; cerrarAccion();
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
