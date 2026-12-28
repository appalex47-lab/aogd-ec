// Pruebas del Worker para Search Console: /lote|limpiar|cobertura|existentes|borrar/seo y /calc/seo-oportunidades.
// Uso (desde la raíz del repo): node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-seo.mjs
import { montar, probador } from './arnes-turso.mjs';
const { llamar } = await montar(); const { ok, listo } = probador();
const f = (fecha, consulta, pagina, clics, impresiones, pos) => ({ fecha, consulta, pagina, clics, impresiones, pos_imp: pos * impresiones });
const t0 = '2026-12-15T10:00:00.000Z', corte = '2026-12-13';   // domingo; semanas (lunes): act 2026-11-23..12-07 + 11-16… ver abajo
let s, j;
[s, j] = await llamar('POST', '/calc/seo-oportunidades', { corte, dias: 28 }); ok('sin datos: totales en cero y lista vacía', s === 200 && j.filas.length === 0 && j.total.impr_act === 0 && j.cobertura.desde === null, [s, j]);
// Ventana actual: lunes 2026-11-23, 11-30, 12-07 y 11-16? (fecha > corte-28 = 11-15): 11-16, 11-23, 11-30, 12-07. Previa: 10-19..11-09 (entre 10-19 y 11-15 => 10-19,10-26,11-02,11-09). Año anterior: 364 días atrás.
const reg = [
  f('2026-12-07', 'protector solar', '/p/solar', 30, 1000, 6), f('2026-11-30', 'protector solar', '/p/solar', 20, 1000, 6), f('2026-11-30', 'protector solar', '/p/otra', 1, 100, 12),
  f('2026-11-02', 'protector solar', '/p/solar', 10, 1500, 7),
  f('2025-12-08', 'protector solar', '/p/solar', 8, 900, 5),
  f('2026-12-07', 'metformina', '/p/met', 2, 500, 14), f('2026-12-07', 'fuera de rango', '/x', 9, 9, 3), f('2026-08-03', 'muy viejo', '/x', 5, 50, 4)];
[s, j] = await llamar('POST', '/lote/seo', { t0, registros: reg }); ok('carga el lote', s === 200 && j.escritas === 8 && j.rechazadas.length === 0, [s, j]);
[s, j] = await llamar('POST', '/calc/seo-oportunidades', { corte, dias: 28 });
const sol = j.filas.find(r => r.consulta === 'protector solar');
ok('ordena por impresiones de la ventana actual', j.filas[0].consulta === 'protector solar' && j.filas[1].consulta === 'metformina', j.filas.map(r => r.consulta));
ok('suma páginas y toma la principal', sol.clics_act === 51 && sol.impr_act === 2100 && sol.paginas === 2 && sol.pagina === '/p/solar', sol);
ok('previa y año anterior', sol.clics_prev === 10 && sol.impr_prev === 1500 && sol.clics_ya === 8 && sol.impr_ya === 900, sol);
ok('posición ponderada por impresiones', Math.abs(sol.posimp_act / sol.impr_act - (6 * 2000 + 12 * 100) / 2100) < 1e-9, sol);
ok('no trae consultas fuera de las tres ventanas', !j.filas.some(r => r.consulta === 'muy viejo'), j.filas.map(r => r.consulta));
ok('totales de todas las filas', j.total.impr_act === 2609 && j.total.clics_act === 62 && j.total.impr_prev === 1500 && j.total.semanas_act === 2, j.total);
ok('cobertura', j.cobertura.desde === '2025-12-08' && j.cobertura.hasta === '2026-12-07', j.cobertura);
[, j] = await llamar('POST', '/calc/seo-oportunidades', { corte, dias: 28, top: 1 }); ok('top limita las filas pero no los totales', j.filas.length === 1 && j.total.impr_act === 2609, j);
await llamar('POST', '/lote/seo', { t0, registros: [f('2026-12-07', 'protector solar', '/p/solar', 90, 1000, 6)] });
[, j] = await llamar('POST', '/calc/seo-oportunidades', { corte, dias: 28 }); ok('recargar la misma semana reemplaza y no duplica (también la caché)', j.filas.find(r => r.consulta === 'protector solar').clics_act === 111, j.filas[0]);
[, j] = await llamar('POST', '/existentes/seo', { dias: ['2026-12-07', '2026-12-14'] }); ok('existentes: solo la semana con datos', j.dias.join() === '2026-12-07', j);
[, j] = await llamar('POST', '/cobertura/seo', {}); ok('cobertura por mes', j.filas === 8 && j.meses['2026-12'] && j.meses['2026-12'].n >= 1, j);
const t1 = '2026-12-16T10:00:00.000Z';
await llamar('POST', '/lote/seo', { t0: t1, registros: [f('2026-12-07', 'metformina', '/p/met', 3, 600, 13)] });
[, j] = await llamar('POST', '/limpiar/seo', { a: '2026-12-07', z: '2026-12-07', t0: t1 }); ok('limpiar borra lo viejo del rango y deja lo recién cargado', j.borradas >= 2, j);
[, j] = await llamar('POST', '/calc/seo-oportunidades', { corte, dias: 28 }); ok('después de limpiar solo queda lo nuevo de esa semana', j.filas.find(r => r.consulta === 'metformina').impr_act === 600 && j.filas.find(r => r.consulta === 'protector solar').impr_act === 1100, j.filas);
for (const [n, b] of [['fecha inválida', { corte: 'ayer', dias: 28 }], ['días fuera de rango', { corte, dias: 0 }], ['top inválido', { corte, dias: 28, top: 99999 }]]) { [s] = await llamar('POST', '/calc/seo-oportunidades', b); ok('rechaza ' + n, s === 400, s); }
[, j] = await llamar('POST', '/lote/seo', { t0, registros: [f('2026-12-07', '', '/x', 1, 1, 1), f('no', 'x', '/x', 1, 1, 1)] }); ok('rechaza filas sin consulta o con fecha inválida', j.escritas === 0 && j.rechazadas.length === 2, j);
[, j] = await llamar('POST', '/borrar/seo', { a: '2025-01-01', z: '2026-12-31' }); ok('borrar por rango', j.borradas >= 5, j);
[, j] = await llamar('POST', '/calc/seo-oportunidades', { corte, dias: 28 }); ok('después de borrar no queda nada (también la caché)', j.filas.length === 0, j);
// Export mensual: filas con fecha = día 1 del mes; el mes actual, el anterior y el mismo mes del año pasado
await llamar('POST', '/lote/seo', { t0, registros: [f('2026-12-01', 'wegovy', '/w', 500, 20000, 4), f('2026-11-01', 'wegovy', '/w', 300, 15000, 5), f('2025-12-01', 'wegovy', '/w', 100, 9000, 7), f('2026-10-01', 'wegovy', '/w', 999, 99999, 9)] });
const mes = { corte: '2026-12-31', dias: 31, prev_ini: '2026-11-01', prev_fin: '2026-11-30', ya_ini: '2025-11-30', ya_fin: '2025-12-31' };
[s, j] = await llamar('POST', '/calc/seo-oportunidades', mes); ok('mensual: cada ventana toma su mes (diciembre, noviembre y diciembre del año pasado) y deja fuera octubre', s === 200 && j.total.clics_act === 500 && j.total.impr_act === 20000 && j.total.clics_prev === 300 && j.total.clics_ya === 100 && j.total.impr_ya === 9000, j);
[s, j] = await llamar('POST', '/calc/seo-oportunidades', { ...mes, ya_ini: 'hoy' }); ok('mensual: rechaza una fecha inválida del año anterior', s === 400, [s, j]);
[, j] = await llamar('POST', '/calc/seo-oportunidades', { ...mes, ya_ini: '2025-10-31', ya_fin: '2025-12-31' }); ok('mensual: la ventana del año anterior no se queda en la caché del cálculo por defecto', j.total.clics_ya === 100, j.total);
// Evolución mensual (/calc/seo-serie): totales por mes, marca y tramos de posición
await llamar('POST', '/borrar/seo', { a: '2020-01-01', z: '2030-12-31' });
const g = (fecha, consulta, clics, impresiones, pos) => ({ fecha, consulta, pagina: '/p', clics, impresiones, pos_imp: pos * impresiones });
await llamar('POST', '/lote/seo', { t0, registros: [
  g('2026-10-05', 'Hogar Farmacia sucursal', 40, 200, 1), g('2026-10-12', 'protector solar', 10, 1000, 6), g('2026-10-12', 'metformina', 1, 500, 14), g('2026-10-19', 'protector solar', 20, 1000, 8),
  g('2026-11-02', 'hogar farmacia', 50, 250, 1.2), g('2026-11-02', 'protector solar', 30, 1000, 2), g('2026-11-02', 'pañal etapa 3', 1, 400, 30), g('2026-11-09', 'pañal etapa 3', 1, 600, 22),
  g('2025-11-03', 'protector solar', 5, 500, 9)] });
[s, j] = await llamar('POST', '/calc/seo-serie', { meses: 3, marca: ['Hogar Farmacia'], hasta: '2026-11-30' });
const oct = j.meses.find(m => m.mes === '2026-10'), nov = j.meses.find(m => m.mes === '2026-11');
ok('una fila por mes dentro de la ventana, en orden', s === 200 && j.meses.map(m => m.mes).join() === '2026-09,2026-10,2026-11'.split(',').slice(1).join() && j.desde === '2026-09-01', [s, j.meses.map(m => m.mes), j.desde]);
ok('totales del mes', oct.clics === 71 && oct.impr === 2700 && Math.abs(oct.posimp / oct.impr - (200 * 1 + 1000 * 6 + 500 * 14 + 1000 * 8) / 2700) < 1e-9, oct);
ok('la marca se separa sin importar mayúsculas ni acentos', oct.clics_marca === 40 && oct.impr_marca === 200 && nov.clics_marca === 50, [oct, nov]);
ok('tramos de posición por consulta y mes (1–3, 4–10, 11–20, más de 20)', oct.q_t1 === 1 && oct.q_t2 === 1 && oct.q_t3 === 1 && oct.q_t4 === 0 && nov.q_t1 === 2 && nov.q_t4 === 1 && nov.i_t4 === 1000 && nov.q_t3 === 0, [oct, nov]);
ok('la posición de la consulta se pondera por todas sus filas del mes', oct.i_t2 === 2000 && oct.c_t2 === 30, oct);
ok('los tramos suman el total del mes', [oct, nov].every(m => m.i_t1 + m.i_t2 + m.i_t3 + m.i_t4 === m.impr && m.q_t1 + m.q_t2 + m.q_t3 + m.q_t4 === m.consultas), [oct, nov]);
ok('días con datos y última fecha del mes', oct.dias === 3 && oct.ult === '2026-10-19' && nov.ult === '2026-11-09', [oct, nov]);
ok('lo anterior a la ventana no entra', !j.meses.some(m => m.mes === '2025-11'), j.meses.map(m => m.mes));
[s, j] = await llamar('POST', '/calc/seo-serie', { meses: 24 }); ok('sin marca ni «hasta»: toma el último mes cargado y la marca queda en cero', s === 200 && j.hasta === '2026-11-09' && j.meses.find(m => m.mes === '2026-10').clics_marca === 0 && j.meses.some(m => m.mes === '2025-11'), [s, j.hasta]);
[s] = await llamar('POST', '/calc/seo-serie', { meses: 99 }); ok('rechaza meses fuera de rango', s === 400, s);
[s] = await llamar('POST', '/calc/seo-serie', { meses: 3 }, { sesion: false }); ok('sin sesión da 401', s === 401, s);
// Año por consulta (/calc/seo-anual): ventanas recientes y previas en meses completos
await llamar('POST', '/borrar/seo', { a: '2020-01-01', z: '2030-12-31' });
const h = (fecha, consulta, clics, impresiones, pos) => ({ fecha, consulta, pagina: '/p', clics, impresiones, pos_imp: pos * impresiones });
const meses6 = ['2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01'];
await llamar('POST', '/lote/seo', { t0, registros: [
  ...meses6.map((m, k) => h(m, 'cae mucho', [100, 100, 100, 100, 30, 30][k], 10000, k < 4 ? 5 : 7)), ...meses6.map(m => h(m, 'estable', 50, 8000, 4)), h('2026-11-01', 'nueva', 1, 6000, 9), h('2026-01-01', 'muy vieja', 5, 50, 3)] });
[s, j] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-11', recientes: 2, previos: 3 });
const ca = j.filas.find(r => r.consulta === 'cae mucho'), es = j.filas.find(r => r.consulta === 'estable'), nu = j.filas.find(r => r.consulta === 'nueva');
ok('ventana del año en meses completos y ventanas de comparación', s === 200 && j.ini === '2026-06' && j.rec_ini === '2026-10' && j.prev_ini === '2026-07' && j.prev_fin === '2026-09' && !j.filas.some(r => r.consulta === 'muy vieja'), [s, j.ini, j.rec_ini, j.prev_ini, j.prev_fin]);
ok('suma del año, recientes y previas por consulta', ca.c === 460 && ca.i === 60000 && ca.c_r === 60 && ca.c_p === 300 && ca.i_r === 20000 && ca.i_p === 30000, ca);
ok('la posición se ve ponderada en cada ventana', Math.abs(ca.p_r / ca.i_r - 7) < 1e-9 && Math.abs(ca.p_p / ca.i_p - 5) < 1e-9, ca);
ok('una consulta nueva no tiene previas', nu.c_p === 0 && nu.i_p === 0 && nu.i_r === 6000, nu);
ok('ordena por impresiones del año', j.filas[0].consulta === 'cae mucho' && j.filas[1].consulta === 'estable', j.filas.map(r => r.consulta));
ok('totales de todas las consultas', j.total.consultas === 3 && j.total.clics === 460 + 300 + 1 && j.total.meses === 6 && j.mes_fin === '2026-11', j.total);
[, j] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-11', top: 1 }); ok('top limita la lista pero no los totales', j.filas.length === 1 && j.total.consultas === 3, [j.filas.length, j.total]);
[, j] = await llamar('POST', '/calc/seo-anual', { meses: 6 }); ok('sin mes_fin toma el último mes cargado', j.mes_fin === '2026-11', j.mes_fin);
[s] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026/11' }); ok('rechaza un mes mal escrito', s === 400, s);
[s] = await llamar('POST', '/calc/seo-anual', { meses: 99 }); ok('rechaza meses fuera de rango', s === 400, s);
[s] = await llamar('POST', '/calc/seo-anual', { meses: 6 }, { sesion: false }); ok('sin sesión da 401', s === 401, s);
// Página principal de cada consulta (/calc/seo-anual): la que más impresiones recibe
await llamar('POST', '/borrar/seo', { a: '2020-01-01', z: '2030-12-31' });
const hp = (fecha, consulta, pagina, clics, impresiones, pos) => ({ fecha, consulta, pagina, clics, impresiones, pos_imp: pos * impresiones });
await llamar('POST', '/lote/seo', { t0, registros: [
  hp('2026-10-01', 'dos paginas', '/a', 5, 100, 5), hp('2026-11-01', 'dos paginas', '/b', 9, 300, 5), hp('2026-11-01', 'dos paginas', '/a', 1, 100, 5),   // /a = 200, /b = 300
  hp('2026-11-01', 'empate', '/z', 1, 100, 4), hp('2026-11-01', 'empate', '/m', 1, 100, 4),                                                          // empate: /m (alfabético)
  hp('2026-11-01', 'sin pagina', '', 1, 100, 4), hp('2026-01-01', 'fuera de ventana', '/f', 1, 100, 4)] });
[s, j] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-11' });
const pf = n => j.filas.find(r => r.consulta === n);
ok('página principal: la que más impresiones recibe', s === 200 && pf('dos paginas').pagina === '/b' && Math.abs(pf('dos paginas').pag_pct - 0.6) < 1e-9, pf('dos paginas'));
ok('página principal: en empate gana la alfabética', pf('empate').pagina === '/m' && Math.abs(pf('empate').pag_pct - 0.5) < 1e-9, pf('empate'));
ok('página principal: sin página queda nula', pf('sin pagina').pagina === null && pf('sin pagina').pag_pct === null, pf('sin pagina'));
ok('la página no cambia las cifras de la consulta', pf('dos paginas').c === 15 && pf('dos paginas').i === 500, pf('dos paginas'));
ok('las consultas fuera de la ventana no aparecen', !pf('fuera de ventana'), j.filas.map(r => r.consulta));
[, j] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-11', top: 1 }); ok('con top solo trae la página de las consultas de la lista', j.filas.length === 1 && j.filas[0].consulta === 'dos paginas' && j.filas[0].pagina === '/b', j.filas);
// Turso bloquea las lecturas cuando el plan llega a su límite: aviso claro (503), no un error genérico
const fetchOrig = globalThis.fetch, MSG = 'Operation was blocked: SQL read operations are forbidden (reads are blocked, do you need to upgrade your plan?)';
globalThis.fetch = async () => new Response(JSON.stringify({ error: MSG }), { status: 403 });
[s, j] = await llamar('POST', '/calc/seo-anual', { meses: 6 }); ok('bloqueo por HTTP: 503 con aviso del límite del plan', s === 503 && /límite mensual/.test(j.error) && /subir de plan/.test(j.error), [s, j]);
globalThis.fetch = async () => new Response(JSON.stringify({ results: [{ type: 'error', error: { message: MSG } }] }), { status: 200 });
[s, j] = await llamar('POST', '/calc/seo-serie', { meses: 6 }); ok('bloqueo dentro del resultado: 503 con el mismo aviso', s === 503 && /límite mensual/.test(j.error), [s, j]);
globalThis.fetch = async () => new Response('boom', { status: 500 });
[s, j] = await llamar('POST', '/calc/seo-anual', { meses: 6 }); ok('otro fallo de la base sigue siendo 502', s === 502 && !/límite mensual/.test(j.error), [s, j]);
globalThis.fetch = fetchOrig;
[s] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-11' }); ok('después del bloqueo todo vuelve a funcionar', s === 200, s);
// Menos lecturas: totales de la consulta única de «todo el año» y cobertura sin contar todas las filas
[, j] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-11' }); ok('la cobertura de SEO no cuenta filas (evita recorrer la tabla)', j.cobertura && j.cobertura.hasta && j.cobertura.filas === undefined, j.cobertura);
// Medición de lecturas: Turso informa rows_read por consulta; el Worker lo suma por ruta y día y lo expone en GET /uso
globalThis.fetch = async (...a) => { const r = await fetchOrig(...a), d = await r.json(); (d.results || []).forEach(x => { if (x.response && x.response.result) x.response.result.rows_read = 1000; }); return new Response(JSON.stringify(d), { status: r.status }); };
await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-10' }); await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-10' });   // la segunda sale del caché
[s, j] = await llamar('GET', '/uso'); const u = (j.uso || []).find(x => x.ruta === 'seo-anual' && x.dia === new Date().toISOString().slice(0, 10));
ok('GET /uso: cuenta las llamadas por ruta y día', s === 200 && u && u.llamadas >= 2, [s, j]);
ok('GET /uso: suma las filas leídas que informa Turso', u && u.filas >= 3000 && u.max >= 2000 && u.max < u.filas, u);
globalThis.fetch = fetchOrig;
[s, j] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-09' }); [s, j] = await llamar('GET', '/uso');
ok('sin rows_read (arnés local) la medición no rompe nada', s === 200 && Array.isArray(j.uso));
[s] = await llamar('POST', '/calc/seo-anual', { meses: 6, mes_fin: '2026-11' }); ok('las lecturas siguen funcionando con la medición', s === 200, s);
listo();
