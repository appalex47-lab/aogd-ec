const RAIZ = require('path').resolve(__dirname, '../../..');
// Centro de Dirección: el consolidado suma antes de dividir, los canales sin dato no se rellenan con cero y las acciones cuadran
const CC = require(RAIZ + '/herramientas/centro-calculo.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } }, cerca = (a, b) => Math.abs(a - b) < 1e-6;
const pac = { corte: '2026-12-09', ventana: 'Mes a la fecha', canales: [
  { c: 'ecommerce', nombre: 'Web', g: 'ok', pct: 105, real: 1050, plan: 1000 }, { c: 'app', nombre: 'App', g: 'alta', pct: 80, real: 400, plan: 500 },
  { c: 'whatsapp', nombre: 'WhatsApp', g: 'sin', real: null, plan: null }, { c: 'llamadas', nombre: 'Llamadas', g: 'ok', pct: 100, real: 90, plan: 90 }] };
const R = CC.resultado(pac);
t('consolidado = Σ real ÷ Σ plan (no promedio de %)', cerca(R.total.pct, 100 * 1540 / 1590) && R.total.real === 1540 && R.total.plan === 1590, R.total);
t('promedio de porcentajes sería distinto', Math.abs(R.total.pct - (105 + 80 + 100) / 3) > 1);
t('canal sin dato no es cero ni entra al total', R.canales[2].estado === 'sin datos' && R.canales[2].pct === null && R.cobertura.con === 3 && R.cobertura.de === 4);
t('brecha por canal = real − plan', R.canales[1].brecha === -100 && R.canales[0].brecha === 50);
t('las brechas de los canales con dato suman la brecha total', cerca(R.canales.filter(c => c.brecha !== null).reduce((s, c) => s + c.brecha, 0), R.total.brecha));
const v = CC.resultado(null), v2 = CC.resultado({ canales: [{ c: 'a', g: 'sin' }] }), v3 = CC.resultado({ canales: [{ c: 'a', g: 'ok', real: 10, plan: 0 }] });
t('sin pacing: sin total ni NaN', v.hay === false && v.total === null && v2.total === null && v3.total === null && !/NaN|Infinity/.test(JSON.stringify([v, v2, v3])));
// Hallazgos
t('nivel: decidir+alta = Crítica', CC.nivelDe({ tipo: 'decidir', pri: 'alta' }) === 'Crítica' && CC.nivelDe({ tipo: 'semana', pri: 'alta' }) === 'Alta' && CC.nivelDe({ tipo: 'semana', pri: 'media' }) === 'Media' && CC.nivelDe({ tipo: 'oportunidad', pri: 'impulsar' }) === 'Informativa' && CC.nivelDe(null) === 'Informativa');
const res = { rd: { items: [{ tipo: 'semana', pri: 'media', t: 'M' }, { tipo: 'decidir', pri: 'alta', t: 'C' }] }, co: { items: [{ tipo: 'oportunidad', pri: 'impulsar', t: 'O' }, { tipo: 'semana', pri: 'alta', t: 'A' }] }, de: { items: [{ tipo: 'decidir', pri: 'alta', t: 'VIEJO' }] } };
const H = CC.hallazgos(res, { viejo: k => k === 'de', nombres: { rd: 'RD', co: 'CO', de: 'DE' } });
t('ordena Crítica → Alta → Media → Informativa', H.items.map(h => h.t).join() === 'C,A,M,O', H.items.map(h => h.t));
t('un resumen de mes anterior no se mezcla', !H.items.some(h => h.t === 'VIEJO') && H.frescura.find(f => f.o === 'de').viejo === true);
t('riesgos + oportunidades = total', H.riesgos.length + H.oportunidades.length === H.items.length && H.oportunidades.length === 1);
t('por nivel suma el total', Object.values(H.porNivel).reduce((a, b) => a + b, 0) === H.items.length);
t('hallazgos vacíos sin error', CC.hallazgos(null).items.length === 0 && CC.hallazgos({ rd: {} }).items.length === 0);
// Acciones
const hoy = '2026-12-09', L = [
  { origen: 'RD', estatus: 'Pendiente', comp: '2026-12-01', responsable: 'Ana' }, { origen: 'RD', estatus: 'En curso', comp: '2026-12-12', responsable: '' },
  { origen: 'Comercial', estatus: 'Completada', comp: '2026-11-30', responsable: 'Luis', resultado: 'Subió 3 %' }, { origen: 'Comercial', estatus: 'Completada', comp: '', responsable: 'Luis', resultado: '' },
  { origen: 'Comercial', estatus: 'Pendiente', comp: '2026-12-05', responsable: 'Luis', cancelada: true }, { origen: 'Demanda', estatus: 'Pendiente', comp: '', responsable: 'Eva' }];
const A = CC.acciones(L, hoy);
t('abiertas = pendientes + en curso (la cancelada no cuenta)', A.abiertas === 3 && A.porEstado.Pendiente === 2 && A.porEstado['En curso'] === 1 && A.porEstado.Cancelada === 1, A.porEstado);
t('vencidas: abierta con compromiso anterior a hoy', A.vencidas.length === 1 && A.vencidas[0].comp === '2026-12-01');
t('abiertas = vencidas + próximas + sin fecha', A.abiertas === A.vencidas.length + A.proximas.length + A.sinFecha.length);
t('abiertas + concluidas + canceladas = total', A.abiertas + A.cerradas + A.porEstado.Cancelada === A.total);
t('por origen suma las abiertas', Object.values(A.porOrigen).reduce((s, p) => s + p.abiertas, 0) === A.abiertas);
t('resultado registrado ≠ impacto: solo cuenta lo escrito', A.conResultado.length === 1 && A.sinResp === 1);
t('prioritarias: vencidas primero', A.prioritarias[0].comp === '2026-12-01');
const AV = CC.acciones(null, hoy); t('sin acciones: ceros, sin error', AV.total === 0 && AV.abiertas === 0 && !/NaN/.test(JSON.stringify(AV)));
const M = CC.modelo({ pac, res, lista: L, hoy, viejo: k => k === 'de', nombres: { rd: 'RD', tc: 'TC', co: 'CO', de: 'DE' } });
t('modelo junta las tres fuentes y avisa qué falta', M.resultado.hay && M.hallazgos.items.length === 4 && M.acciones.abiertas === 3 && M.faltan.join() === 'TC');
console.log(mal ? `HAY FALLAS: ${mal}` : `Centro de Dirección: ${ok} comprobaciones`); process.exit(mal ? 1 : 0);
