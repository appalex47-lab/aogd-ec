const RAIZ = require('path').resolve(__dirname, '../../..');
// Centro de Dirección: el consolidado suma antes de dividir, los canales sin dato no se rellenan con cero y las acciones cuadran
const CC = require(RAIZ + '/herramientas/centro-calculo.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } }, cerca = (a, b) => Math.abs(a - b) < 1e-6;
// El Centro NO recalcula el mes: usa lo que publica la Revisión Diaria (mismas cifras que sus tarjetas)
const mes = (real, plan, cierre, meta, extra) => Object.assign({ real, plan, cumpl: Math.round(1000 * real / plan) / 10, brecha: real - plan, parcial: false, diasCapturados: 9, diasRestantes: 21, cierre, piso: cierre && Math.round(cierre * 0.97), techo: cierre && Math.round(cierre * 1.03), meta }, extra || {});
const pac = { corte: '2026-12-09', ventana: 'Mes a la fecha', actualizado: '2026-12-09T10:00:00Z',
  mes: mes(1540, 1590, 4700, 4800, { puente: { trafico: -30, conversion: -15, ticket: -5, sinCaptura: 0, sinBase: 0, total: -50 } }),
  canales: [
    { c: 'ecommerce', nombre: 'Web', g: 'ok', pct: 105, mes: mes(1050, 1000, 3300, 3000) }, { c: 'app', nombre: 'App', g: 'alta', pct: 80, mes: mes(400, 500, 1200, 1500) },
    { c: 'whatsapp', nombre: 'WhatsApp', g: 'sin', mes: null }, { c: 'llamadas', nombre: 'Llamadas', g: 'ok', pct: 100, mes: mes(90, 90, 270, 300) }] };
const R = CC.resultado(pac);
t('el total del mes es EXACTAMENTE el que publicó la Revisión Diaria (no una suma propia)', R.total.real === 1540 && R.total.plan === 1590 && R.total.pct === pac.mes.cumpl && R.total.brecha === -50, R.total);
t('la proyección del Centro es la publicada (aunque la suma de canales diera otra cifra)', R.proyTotal.cierre === 4700 && R.proyTotal.meta === 4800 && 3300 + 1200 + 270 !== 4700 && cerca(R.proyTotal.pct, 100 * 4700 / 4800), R.proyTotal);
t('cada canal trae su mes tal como lo publicó (real, plan, cumplimiento, brecha, cierre)', R.canales[1].real === 400 && R.canales[1].plan === 500 && R.canales[1].pct === 80 && R.canales[1].brecha === -100 && R.canales[1].proy.cierre === 1200);
t('canal sin mes publicado: sin datos, no cero', R.canales[2].real === null && R.canales[2].pct === null && R.canales[2].proy === null && R.canales[2].estado === 'sin datos' && R.cobertura.con === 3 && R.cobertura.de === 4);
t('el ritmo reciente (ventana) es otra lectura y queda aparte del mes', R.canales[0].estado === 'en pacing' && R.canales[0].ritmoPct === 105 && R.canales[1].estado === 'fuera de pacing');
t('puente: tráfico + conversión + ticket + sin captura + sin base = total (exacto)', R.puente && R.puente.trafico + R.puente.conversion + R.puente.ticket + R.puente.sinCaptura + R.puente.sinBase === R.puente.total);
t('puente con una parte faltante: no se pinta', CC.resultado({ canales: [], mes: mes(10, 20, 30, 40, { puente: { trafico: 1 } }) }).puente === null);
const v = CC.resultado(null), v2 = CC.resultado({ canales: [{ c: 'a', g: 'sin' }] }), v3 = CC.resultado({ canales: [{ c: 'a', g: 'ok', mes: { real: 10, plan: 0 } }], mes: { real: 5, plan: 0 } });
t('sin mes publicado o con plan 0: sin total ni NaN', v.hay === false && v.total === null && v2.total === null && v2.enFormatoViejo === true && v3.total === null && v3.canales[0].real === null && !/NaN|Infinity/.test(JSON.stringify([v, v2, v3])));
t('sin cierre ni meta: no hay proyección (no se inventa)', CC.resultado({ canales: [], mes: { real: 10, plan: 20, cumpl: 50 } }).proyTotal === null);
t('captura parcial queda marcada', CC.resultado({ canales: [], mes: mes(10, 20, 30, 40, { parcial: true }) }).total.parcial === true);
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
// Cobertura: alertas Alta o Crítica de cada herramienta contra sus acciones abiertas (cruce por herramienta)
const NM = { rd: 'Revisión Diaria', tc: 'Tráfico y Conversión', co: 'Comercial', de: 'Demanda' }, hoyC = '2026-12-14';
const resC = { de: { items: [{ tipo: 'decidir', pri: 'alta', t: 'D1' }, { tipo: 'semana', pri: 'alta', t: 'D2' }] }, rd: { items: [{ tipo: 'decidir', pri: 'alta', t: 'R1' }] }, co: { items: [{ tipo: 'semana', pri: 'alta', t: 'C1' }] }, tc: { items: [{ tipo: 'semana', pri: 'baja', t: 'T-info' }] } };
const listaC = [{ origen: 'Revisión Diaria', estatus: 'Pendiente', comp: '2026-12-10' }, { origen: 'Comercial', estatus: 'En curso', comp: '2026-12-20' }, { origen: 'Comercial', estatus: 'Pendiente', comp: '' },
  { origen: 'Demanda', estatus: 'Completada', comp: '2026-12-20' }, { origen: 'Demanda', estatus: 'Pendiente', cancelada: true, comp: '2026-12-20' }, { origen: 'Tráfico y Conversión', estatus: 'Pendiente', comp: '2026-12-30' }];
const cobC = CC.modelo({ res: resC, lista: listaC, hoy: hoyC, nombres: NM }).cobertura, cb = k => cobC.find(x => x.o === k);
t('cobertura: sin acción cuando no hay ninguna abierta (completada y cancelada no cuentan)', cb('de').estado === 'sin' && cb('de').altas.length === 2 && cb('de').abiertas === 0);
t('cobertura: acción vencida si todas las abiertas tienen compromiso pasado', cb('rd').estado === 'vencida' && cb('rd').vencidas === 1 && cb('rd').vence === '2026-12-10');
t('cobertura: con acción si hay una vigente (con o sin fecha)', cb('co').estado === 'con' && cb('co').vigentes === 2);
t('cobertura: solo acciones y sin alertas altas', cb('tc').estado === 'sinAltas' && cb('tc').altas.length === 0);
t('cobertura: sin lista de acciones no hay lectura (null, no ceros)', CC.modelo({ res: resC, lista: null, hoy: hoyC, nombres: NM }).cobertura === null);
t('cobertura: herramienta sin alertas ni acciones no aparece', !CC.cobertura([], [], hoyC, { de: 'Demanda' }).length);
// Estado de actualización: días desde el último dato (0 o 1 = al día; 2 a 4 = con retraso; 5 o más = atrasado); sin fecha no es alerta
const NMA = { rd: 'Revisión Diaria', tc: 'Tráfico y Conversión', co: 'Comercial', de: 'Demanda' };
const AC = CC.actualizacion({ hoy: '2026-12-15', nombres: NMA, pac: { corte: '2026-12-14' }, ult: { venta: '2026-12-14', trafico: '2026-12-11', negados: '2026-12-10', busquedas: '2026-12-15' },
  res: { rd: { actualizado: '2026-12-15T14:12:00Z' }, tc: { actualizado: '2026-12-11T10:00:00Z' }, co: { actualizado: '2026-12-14T23:40:00Z' }, de: { actualizado: '2026-12-10T10:00:00Z' } }, viejo: () => false });
const fa = n => AC.filas.find(z => z.dato === n), ra = o => AC.resumenes.find(z => z.o === o);
t('actualización: ayer y hoy = al día; 4 días = con retraso; 5 = atrasado', fa('Venta capturada por canal').estado === 'ok' && fa('Venta capturada por canal').dias === 1 && fa('Búsquedas del sitio').dias === 0 && fa('Búsquedas del sitio').estado === 'ok' && fa('Sesiones y pedidos').dias === 4 && fa('Sesiones y pedidos').estado === 'retraso' && fa('Negados').dias === 5 && fa('Negados').estado === 'atrasado');
t('actualización: resúmenes por días de calendario y nivel general', ra('rd').estado === 'ok' && ra('co').estado === 'ok' && ra('tc').estado === 'retraso' && ra('de').estado === 'atrasado' && AC.nivel === 'rojo' && AC.atrasados === 2 && AC.retrasos === 2);
t('actualización: sin fecha es «sin lectura» y no cuenta como alerta', (() => { const z = CC.actualizacion({ hoy: '2026-12-15', nombres: NMA, ult: {}, res: {} }); return z.filas.every(f => f.estado === 'sin' && f.hasta === null && f.dias === null) && z.nivel === 'ok' && z.resumenes.every(r => r.estado === 'sin'); })());
t('actualización: resumen de un mes anterior cuenta como atrasado', CC.actualizacion({ hoy: '2026-12-15', nombres: { rd: 'RD' }, ult: {}, res: { rd: { actualizado: '2026-12-15T10:00:00Z' } }, viejo: () => true }).resumenes[0].estado === 'atrasado');
t('actualización: todo al día = nivel ok', CC.actualizacion({ hoy: '2026-12-15', nombres: NMA, pac: { corte: '2026-12-15' }, ult: { venta: '2026-12-14', trafico: '2026-12-14', negados: '2026-12-15', busquedas: '2026-12-14' }, res: { rd: { actualizado: '2026-12-15T10:00:00Z' }, tc: { actualizado: '2026-12-15T10:00:00Z' }, co: { actualizado: '2026-12-14T10:00:00Z' }, de: { actualizado: '2026-12-15T10:00:00Z' } } }).nivel === 'ok');
console.log(mal ? `HAY FALLAS: ${mal}` : `Centro de Dirección: ${ok} comprobaciones`); process.exit(mal ? 1 : 0);
