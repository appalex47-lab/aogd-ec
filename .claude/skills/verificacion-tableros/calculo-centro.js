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

// Proyección de cierre: Σ cierre ÷ Σ meta de los canales que la publican (nunca el promedio de sus %), y aparte de lo observado
const pacP = { corte: '2026-12-09', ventana: 'Mes', canales: [
  { c: 'a', nombre: 'A', g: 'ok', pct: 100, real: 100, plan: 100, proy: { cierre: 1100, piso: 1000, techo: 1150, meta: 1000, diasRestantes: 10 } },
  { c: 'b', nombre: 'B', g: 'ok', pct: 100, real: 50, plan: 50, proy: { cierre: 400, piso: 380, techo: 420, meta: 500, diasRestantes: 10 } },
  { c: 'c', nombre: 'C', g: 'ok', pct: 100, real: 10, plan: 10 }, { c: 'd', nombre: 'D', g: 'ok', pct: 100, real: 10, plan: 10, proy: { cierre: 90, meta: 0 } }] };
const RP = CC.resultado(pacP);
t('proyección total = Σ cierre ÷ Σ meta', RP.proyTotal && RP.proyTotal.cierre === 1500 && RP.proyTotal.meta === 1500 && cerca(RP.proyTotal.pct, 100) && RP.proyTotal.brecha === 0, RP.proyTotal);
t('proyección: solo canales con cierre y meta válidos; cobertura dicha', RP.proyTotal.cobertura.con === 2 && RP.proyTotal.cobertura.de === 4 && RP.canales[2].proy === null && RP.canales[3].proy === null);
t('piso y techo suman solo si todos los canales los traen', RP.proyTotal.piso === 1380 && RP.proyTotal.techo === 1570);
t('promedio de % ≠ proyección ponderada (canal A 110 %, B 80 %)', Math.abs(RP.proyTotal.pct - (110 + 80) / 2) > 1);
t('sin proyección publicada: proyTotal null, sin NaN', CC.resultado(pac).proyTotal === null && !/NaN|Infinity/.test(JSON.stringify(RP)));
// Impacto, persistencia y niveles
const hoy2 = '2026-12-14', res2 = { rd: { items: [
  { tipo: 'semana', pri: 'media', t: 'M-viejo', desde: '2026-12-09', imp: 500, impTipo: 'observado' }, { tipo: 'semana', pri: 'media', t: 'M-nuevo', desde: '2026-12-14', imp: 9000, impTipo: 'observado' },
  { tipo: 'decidir', pri: 'alta', t: 'C-sin-cifra', desde: '2026-12-14' }, { tipo: 'decidir', pri: 'alta', t: 'C-pesos', desde: '2026-12-13', imp: 700, impTipo: 'proyectado' },
  { tipo: 'decidir', pri: 'alta', t: 'C-estimado', desde: '2026-12-14', est: { n: 40, u: 'pedidos que no llegan' } }, { tipo: 'semana', pri: 'media', t: 'M-negativo', imp: -5 }] } };
const H2 = CC.hallazgos(res2, { nombres: { rd: 'RD' }, hoy: hoy2 }), nm = n => H2.items.find(h => h.t === n);
t('media con ≥ 3 días publicado sube a Alta; nunca a Crítica', nm('M-viejo').nivel === 'Alta' && nm('M-viejo').nivelBase === 'Media' && nm('M-nuevo').nivel === 'Media' && CC.PERSISTENCIA_DIAS === 3);
t('la persistencia queda explicada en los motivos', nm('M-viejo').motivos.some(m => /Persiste 5 días/.test(m)) && nm('M-nuevo').dias === 0);
t('orden en el nivel: pesos primero, luego estimado en otra unidad, luego sin cifra', H2.items.filter(h => h.nivel === 'Crítica').map(h => h.t).join() === 'C-pesos,C-estimado,C-sin-cifra', H2.items.map(h => h.t));
t('impacto en pesos solo si es positivo y trae su tipo', nm('M-negativo').imp === null && nm('C-pesos').impTipo === 'proyectado' && nm('M-viejo').impTipo === 'observado');
t('estimado en otra unidad no se vuelve pesos', nm('C-estimado').imp === null && nm('C-estimado').est.n === 40 && /pedidos/.test(nm('C-estimado').est.u));
t('sin fecha de publicación: no inventa persistencia', CC.hallazgos({ rd: { items: [{ tipo: 'semana', pri: 'media', t: 'x' }] } }, { hoy: hoy2 }).items[0].dias === null);
// Perfil: el Gerente solo ve lo que le toca (rol g); el Analista, todo
const resR = { rd: { items: [{ tipo: 'decidir', pri: 'alta', rol: ['g'], t: 'Para gerente' }, { tipo: 'semana', pri: 'media', rol: ['a'], t: 'Solo analista' }, { tipo: 'semana', pri: 'media', t: 'Sin rol (ambos)' }] } };
t('rol g: sin lo exclusivo del analista; rol a y sin rol: todo lo suyo', CC.hallazgos(resR, { rol: 'g' }).items.map(h => h.t).join() === 'Para gerente,Sin rol (ambos)' && CC.hallazgos(resR, {}).items.length === 3 && CC.hallazgos(resR, { rol: 'a' }).items.map(h => h.t).join() === 'Solo analista,Sin rol (ambos)');
console.log(mal ? `HAY FALLAS: ${mal}` : `Centro de Dirección: ${ok} comprobaciones`); process.exit(mal ? 1 : 0);
