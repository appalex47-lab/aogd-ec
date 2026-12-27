// Pruebas del Worker para el Id de cliente de los negados: /lote|limpiar|cobertura|borrar|filas/negados_cli y /calc/negados-clientes.
// Uso (desde la raíz del repo): node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-clientes.mjs
import { montar, probador } from './arnes-turso.mjs';
const { llamar, db, env } = await montar(); const { ok, listo } = probador();
const f = (fecha, sucursal, sku, cliente) => ({ fecha, sucursal, sku, cliente });
const t0 = '2026-12-15T10:00:00.000Z', corte = '2026-12-13';
let s, j;
[s, j] = await llamar('POST', '/calc/negados-clientes', { corte, semanas: 12 }); ok('sin datos: lista vacía', s === 200 && j.filas.length === 0 && j.desde === null, [s, j]);
// A: un solo cliente (c1) lo pide en 4 semanas distintas · B: tres clientes distintos, uno de ellos (d1) en dos semanas · C: fuera de la ventana
const reg = [f('2026-12-12', 'Centro', 'A', 'c1'), f('2026-12-05', 'Centro', 'A', 'c1'), f('2026-11-28', 'Norte', 'A', 'c1'), f('2026-11-21', 'Norte', 'A', 'c1'),
  f('2026-12-11', 'Centro', 'B', 'd1'), f('2026-12-02', 'Centro', 'B', 'd1'), f('2026-12-10', 'Sur', 'B', 'd2'), f('2026-12-09', 'Sur', 'B', 'd3'),
  f('2026-06-01', 'Centro', 'C', 'e1')];
[s, j] = await llamar('POST', '/lote/negados_cli', { t0, registros: reg }); ok('carga el lote', s === 200 && j.escritas === 9 && j.rechazadas.length === 0, [s, j]);
[s, j] = await llamar('POST', '/calc/negados-clientes', { corte, semanas: 12 });
const A = j.filas.find(r => r.sku === 'A'), B = j.filas.find(r => r.sku === 'B');
ok('un solo cliente que repite: 1 cliente, vuelve a pedirlo, 4 veces', A.clientes === 1 && A.recurrentes === 1 && A.max_veces === 4 && A.veces === 4, A);
ok('varios clientes: 3 distintos, solo uno recurrente', B.clientes === 3 && B.recurrentes === 1 && B.max_veces === 2 && B.veces === 4, B);
ok('lo que cae fuera de la ventana no cuenta', !j.filas.some(r => r.sku === 'C'), j.filas.map(r => r.sku));
ok('trae la cobertura (desde cuándo hay Id de cliente)', j.desde === '2026-06-01' && j.hasta === '2026-12-12' && j.n === 9, j);
[, j] = await llamar('POST', '/calc/negados-clientes', { corte, semanas: 2 }); ok('una ventana corta (2 semanas) deja solo lo reciente', j.filas.find(r => r.sku === 'A').veces === 2 && !j.filas.some(r => r.sku === 'C'), j.filas);
ok('el resultado no trae códigos de cliente', !JSON.stringify(j).includes('c1') && !JSON.stringify(j).includes('d1'), j);
await llamar('POST', '/lote/negados_cli', { t0, registros: [f('2026-12-12', 'Centro', 'A', 'c1')] });
[, j] = await llamar('POST', '/calc/negados-clientes', { corte, semanas: 12 }); ok('recargar la misma fila no duplica (también la caché)', j.filas.find(r => r.sku === 'A').veces === 4, j.filas);
[s, j] = await llamar('POST', '/filas/negados_cli', { a: '2026-01-01', z: '2026-12-31' }); ok('el tipo privado no se puede exportar con /filas', s === 403 && !JSON.stringify(j).includes('c1'), [s, j]);
const t1 = '2026-12-16T10:00:00.000Z';
await llamar('POST', '/lote/negados_cli', { t0: t1, registros: [f('2026-12-12', 'Centro', 'A', 'c9')] });
[, j] = await llamar('POST', '/limpiar/negados_cli', { a: '2026-12-12', z: '2026-12-12', t0: t1 }); ok('limpiar reemplaza lo viejo de ese rango', j.borradas === 1, j);
[, j] = await llamar('POST', '/calc/negados-clientes', { corte, semanas: 12 }); ok('después de limpiar el día solo queda el cliente nuevo', j.filas.find(r => r.sku === 'A').clientes === 2, j.filas);
[, j] = await llamar('POST', '/cobertura/negados_cli', {}); ok('cobertura por mes', j.filas >= 8 && j.meses['2026-12'], j);
[, j] = await llamar('POST', '/resumen/negados_cli', {}); ok('resumen por mes funciona sin columnas de suma', Array.isArray(j.meses) && j.meses.some(m => m.mes === '2026-12' && m.n === 6), j);
[, j] = await llamar('POST', '/lote/negados_cli', { t0, registros: [f('2026-12-07', 'Centro', '', 'x'), f('2026-12-07', 'Centro', 'Z', ''), f('no', 'Centro', 'Z', 'x')] }); ok('rechaza filas sin SKU, sin cliente o con fecha inválida', j.escritas === 0 && j.rechazadas.length === 3, j);
for (const [n, b] of [['fecha inválida', { corte: 'ayer', semanas: 12 }], ['semanas fuera de rango', { corte, semanas: 0 }]]) { [s] = await llamar('POST', '/calc/negados-clientes', b); ok('rechaza ' + n, s === 400, s); }
[, j] = await llamar('POST', '/borrar/negados_cli', { a: '2025-01-01', z: '2026-12-31' }); ok('borrar por rango', j.borradas >= 8, j);
[, j] = await llamar('POST', '/calc/negados-clientes', { corte, semanas: 12 }); ok('después de borrar no queda nada (también la caché)', j.filas.length === 0, j);
// El nombre o Id nunca se guarda: solo el código con la clave secreta del Worker
await llamar('POST', '/borrar/negados_cli', { a: '2020-01-01', z: '2030-12-31' });
const nombre = 'ana torres ruiz';
await llamar('POST', '/lote/negados_cli', { t0, registros: [f('2026-12-01', 'Centro', 'P', nombre), f('2026-12-02', 'Sur', 'P', nombre), f('2026-12-02', 'Sur', 'Q', 'luis perez soto')] });
const guardado = db.prepare('SELECT cliente FROM demanda_negados_cli ORDER BY fecha, sku').all().map(x => x.cliente);
ok('lo guardado son códigos de 16 caracteres, no el nombre', guardado.length === 3 && guardado.every(c => /^[0-9a-f]{16}$/.test(c)) && !guardado.some(c => nombre.includes(c)), guardado);
ok('el mismo nombre da el mismo código y otro nombre da otro', guardado[0] === guardado[1] && guardado[0] !== guardado[2], guardado);
ok('el nombre no aparece en ninguna columna de ninguna tabla', !JSON.stringify(db.prepare('SELECT * FROM demanda_negados_cli').all()).includes('ana') && !JSON.stringify(db.prepare('SELECT * FROM demanda_cache').all()).includes('ana torres'), 0);
const sal0 = env.CLIENTE_SAL; env.CLIENTE_SAL = 'otra-clave';
await llamar('POST', '/lote/negados_cli', { t0, registros: [f('2026-12-03', 'Centro', 'P', nombre)] });
const otro = db.prepare("SELECT cliente FROM demanda_negados_cli WHERE fecha = '2026-12-03'").get().cliente; env.CLIENTE_SAL = sal0;
ok('con otra clave el mismo nombre da otro código (sin la clave no se puede comprobar)', otro !== guardado[0] && /^[0-9a-f]{16}$/.test(otro), [otro, guardado[0]]);
env.CLIENTE_SAL = undefined; const antes = db.prepare('SELECT count(*) n FROM demanda_negados_cli').get().n;
[s, j] = await llamar('POST', '/lote/negados_cli', { t0, registros: [f('2026-12-04', 'Centro', 'P', nombre)] });
ok('sin la clave el Worker se niega a guardar y no escribe nada', s === 503 && db.prepare('SELECT count(*) n FROM demanda_negados_cli').get().n === antes && !JSON.stringify(j).includes('ana'), [s, j]); env.CLIENTE_SAL = sal0;
[, j] = await llamar('POST', '/lote/negados_cli', { t0, registros: [f('no', 'Centro', 'P', nombre)] }); ok('una fila rechazada devuelve el código, no el nombre', j.rechazadas.length === 1 && !JSON.stringify(j).includes('ana') && /^[0-9a-f]{16}$/.test(j.rechazadas[0].fila.cliente), j);
listo();
