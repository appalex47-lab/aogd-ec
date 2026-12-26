const RAIZ = require('path').resolve(__dirname, '../../..');
// Hallazgos de Promociones y Calendario para «Hoy»: salen de los cálculos existentes, con tope, sin inventar y sin NaN
const OC = require(RAIZ + '/herramientas/ofertas-calculo.js'), RC = require(RAIZ + '/herramientas/resumen-calculo.js'), CC = require(RAIZ + '/herramientas/calendario-calculo.js'), PR = require(RAIZ + '/herramientas/publicar-resumen.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } };
const hoy = '2026-06-30', d = n => OC.suma(hoy, n), filas = [];
// A sube; Z vendía antes y no vende con la oferta; D tiene descuento alto sin efecto
[['A', 10, 2.0, 30], ['Z', 8, 0.0, 15], ['D', 9, 1.0, 40]].forEach(([sku, lam, ef]) => { for (let i = -59; i <= 0; i++) filas.push({ sku, fecha: d(i), unidades: Math.round(lam * (i >= -9 ? ef : 1)), venta: Math.round(lam * (i >= -9 ? ef : 1)) * 100 }); });
const ofertas = [['A', 30], ['Z', 15], ['D', 40]].map(([sku, desc], i) => ({ id: 'o' + i, sku, categoria: 'Vit', descuento: desc, desde: d(-9), hasta: '' }));
const ctx = { idx: OC.indexar(filas), ultima: hoy, primera: d(-59), eventos: [], otras: ofertas };
const med = ofertas.map(o => ({ of: o, nombre: '', m: OC.medir(o, ctx) }));
const pr = [{ p: {}, r: { estado: 'ok', real: { venta: 80 }, esp: { venta: 100 }, incremento: -20, tono: 'mal', n: 4 } }, { p: {}, r: { estado: 'ok', real: { venta: 130 }, esp: { venta: 100 }, incremento: 30, tono: 'bien', n: 4 } }];
const C = RC.consolidar(med, pr, {}), H = RC.hallazgosHoy(C);
const tipos = H.map(i => i.tipo + ':' + i.pri);
t('hay una oferta que dejó de vender → decidir alta', H.some(i => i.tipo === 'decidir' && i.pri === 'alta' && /sin una sola venta/.test(i.t)), tipos);
t('el dinero va como estimado', H.filter(i => i.est).every(i => /estimado|menos que lo esperado/.test(i.est.u)) && H.every(i => !('imp' in i)));
t('banner que no funcionó → semana media, con la pérdida', H.some(i => i.tipo === 'semana' && /banner no funcionó/.test(i.t) && /≈ \$20 menos/.test(i.x)));
t('lo que funcionó → oportunidad', H.some(i => i.tipo === 'oportunidad' && i.pri === 'impulsar' && /1 banner/.test(i.t)));
t('tope: 4 renglones y 2 de contexto', H.filter(i => i.tipo !== 'vigilar').length <= 4 && H.filter(i => i.tipo === 'vigilar').length <= 2);
t('cada renglón trae lo que Hoy necesita', H.every(i => i.t && i.x && ['decidir', 'semana', 'oportunidad', 'vigilar'].includes(i.tipo) && Array.isArray(i.por) && /^herramientas\/Promociones\.html#vista=[a-z]+$/.test(i.href)));
t('sin NaN ni undefined', !/NaN|undefined|Infinity/.test(JSON.stringify(H)));
t('sin nada que medir no publica hallazgos falsos', RC.hallazgosHoy(RC.consolidar([], [], {})).length === 0 && RC.hallazgosHoy(null).length === 0);
// Calendario
const alertas = [
  { tipo: 'pico-sin-plan', categoria: 'Vitaminas', ym: '2027-02', idx: 1.38, confianza: 'media', urgente: true, inicio: '2027-01-12', texto: 'Vitaminas suele subir.' },
  { tipo: 'pico-sin-plan', categoria: 'Colágeno', ym: '2027-05', idx: 1.2, confianza: 'alta', urgente: false, inicio: '2027-04-10', texto: 'x' },
  { tipo: 'plan-en-valle', categoria: 'Higiene', ym: '2027-03', idx: 0.7, item: 'a', texto: 'Cae en el mes más flojo.' },
  { tipo: 'traslape', categoria: 'Higiene', ym: '2027-03', item: 'a', texto: 'Dos acciones coinciden.' }];
const K = CC.hallazgosHoy(alertas, 5);
t('pico urgente → semana alta con índice y confianza', K[0].tipo === 'semana' && K[0].pri === 'alta' && /Vitaminas en febrero/.test(K[0].t) && K[0].por.some(p => p[1] === '1.38×'), K[0]);
t('valle y traslape → semana media', K.some(i => /Plan en el mes más flojo/.test(i.t) && i.pri === 'media') && K.some(i => /se traslapan/.test(i.t) && i.pri === 'media'));
t('pico con tiempo → solo vigilar, no urgencia', K.some(i => i.tipo === 'vigilar' && /1 pico próximo sin plan/.test(i.t) && /Colágeno \(mayo\)/.test(i.x)) && !K.some(i => i.tipo !== 'vigilar' && /Colágeno/.test(i.t)));
const sinPlan = CC.hallazgosHoy(alertas, 0);
t('sin plan cargado no marca picos: dice que no se puede saber', sinPlan.length === 1 && sinPlan[0].tipo === 'vigilar' && /no se puede saber/.test(sinPlan[0].x), sinPlan);
t('calendario sin alertas no publica nada', CC.hallazgosHoy([], 3).length === 0);
t('href del calendario válido', K.every(i => /^herramientas\/Calendario\.html#vista=[a-z]+$/.test(i.href)));
// Publicador con un cliente simulado
const mk = fila => { const L = []; const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: fila, error: null }), update: v => { L.push(['update', v]); return { eq: async () => ({ error: null }) }; }, insert: async v => { L.push(['insert', v]); return { error: null }; } }; return { L, client: { from: () => q } }; };
(async () => {
  const items = H.concat(H, H);   // de más: debe recortar
  const a = mk(null); const r1 = await PR.publicar({ client: a.client, tabla: 'promociones_estado', items, filtro: 'x' });
  t('primera vez inserta con tope', r1 === 'publicado' && a.L[0][0] === 'insert' && a.L[0][1].config.resumenHoy.items.length <= PR.MAX + PR.MAX_VIGILAR && a.L[0][1].config.resumenHoy.items.every(i => /^\d{4}-\d{2}-\d{2}$/.test(i.desde)));
  const guardado = a.L[0][1];
  const b = mk({ id: 'principal', version: 3, config: guardado.config, acciones: [] }); const r2 = await PR.publicar({ client: b.client, tabla: 'promociones_estado', items });
  t('igual y reciente: no escribe', r2 === 'igual' && b.L.length === 0, [r2, b.L.length]);
  const viejo = JSON.parse(JSON.stringify(guardado.config)); viejo.resumenHoy.actualizado = new Date(Date.now() - 7 * 3600e3).toISOString(); viejo.resumenHoy.items[0].desde = '2026-01-01';
  const c = mk({ id: 'principal', version: 3, config: Object.assign({ otra: 1 }, viejo), acciones: [] }); const r3 = await PR.publicar({ client: c.client, tabla: 'promociones_estado', items });
  t('pasadas 6 horas: actualiza, conserva «desde» y el resto de config', r3 === 'publicado' && c.L[0][0] === 'update' && c.L[0][1].version === 4 && c.L[0][1].config.otra === 1 && c.L[0][1].config.resumenHoy.items[0].desde === '2026-01-01', c.L[0]);
  let err = ''; try { await PR.publicar({ client: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: { message: 'relation does not exist' } }) }) }) }) }, tabla: 'x', items }); } catch (e) { err = e.message; }
  t('si la tabla no existe, lanza para que la herramienta lo registre y no se atasque', /does not exist/.test(err));
  console.log(`${ok} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
})();
