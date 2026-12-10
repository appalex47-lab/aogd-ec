// Pruebas del Worker para el Calendario comercial: /calc/temporada, /calc/ventas-sku y /plan.
// Uso (desde la raíz del repo): node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-calendario.mjs
import { montar, probador } from './arnes-turso.mjs';
const { llamar, db } = await montar(); const { ok, listo } = probador();
const ins = db.prepare('INSERT INTO comercial_registros (fecha, canal, sku, producto, categoria, unidades, venta, pedidos) VALUES (?,?,?,?,?,?,?,?)');
// Cardiología: SKU A vende 2 u/día ($100) en 2026-01 y 4 u/día en 2026-02 (Web), más 1 u/día por WhatsApp en enero. Dermatología: SKU B 1 u/día en enero.
for (let d = 1; d <= 31; d++) { const f = '2026-01-' + String(d).padStart(2, '0'); ins.run(f, 'Web', 'A', 'Aspirina', 'Cardiología', 2, 200, 1); ins.run(f, 'WhatsApp', 'A', 'Aspirina', 'Cardiología', 1, 100, 1); ins.run(f, 'Web', 'B', 'Crema', 'Dermatología', 1, 50, 1); }
for (let d = 1; d <= 28; d++) { const f = '2026-02-' + String(d).padStart(2, '0'); ins.run(f, 'Web', 'A', 'Aspirina v2', 'Cardiología', 4, 400, 2); }
let s, j;
[s, j] = await llamar('POST', '/calc/temporada', { top_skus: 50 }); ok('temporada responde', s === 200 && j.categorias && j.skus && j.canales, [s, j]);
ok('rango de fechas', j.primera === '2026-01-01' && j.ultima === '2026-02-28', [j.primera, j.ultima]);
const cEne = j.categorias.find(x => x.categoria === 'Cardiología' && x.mes === '2026-01'), cFeb = j.categorias.find(x => x.categoria === 'Cardiología' && x.mes === '2026-02');
ok('categoría por mes: enero $9,300, 93 u, 31 días', cEne && cEne.venta === 31 * 300 && cEne.unidades === 93 && cEne.dias === 31, cEne);
ok('categoría por mes: febrero $11,200, 112 u, 28 días', cFeb && cFeb.venta === 28 * 400 && cFeb.unidades === 112 && cFeb.dias === 28, cFeb);
ok('hay Dermatología', j.categorias.some(x => x.categoria === 'Dermatología' && x.mes === '2026-01' && x.venta === 1550));
const wEne = j.canales.find(x => x.canal === 'WhatsApp' && x.mes === '2026-01'); ok('canal por mes (WhatsApp enero)', wEne && wEne.venta === 3100 && wEne.unidades === 31, wEne);
const aFeb = j.skus.find(x => x.sku === 'A' && x.mes === '2026-02'); ok('SKU por mes con el último nombre y categoría', aFeb && aFeb.producto === 'Aspirina v2' && aFeb.categoria === 'Cardiología' && aFeb.unidades === 112, aFeb);
[s, j] = await llamar('POST', '/calc/temporada', { top_skus: 1 }); ok('top_skus limita a los SKU de mayor venta (solo A)', j.skus.every(x => x.sku === 'A') && j.skus.length === 2, j.skus.map(x => x.sku));
[s] = await llamar('POST', '/calc/temporada', { top_skus: 0 }); ok('top_skus fuera de rango = 400', s === 400);
[s, j] = await llamar('POST', '/calc/ventas-sku', { skus: ['A'], desde: '2026-02-01' }); ok('ventas-sku filtra por SKU y fecha', s === 200 && j.filas.length === 28 && j.filas.every(x => x.sku === 'A' && x.fecha >= '2026-02-01'), j.filas && j.filas.length);
[s, j] = await llamar('POST', '/calc/ventas-sku', { skus: ['A'], desde: '2026-01-31' }); ok('ventas-sku trae un renglón por canal y día', j.filas.filter(x => x.fecha === '2026-01-31').length === 2 && j.filas.some(x => x.canal === 'WhatsApp'));
[s, j] = await llamar('POST', '/calc/ventas-sku', { skus: [], desde: '2026-02-01' }); ok('ventas-sku sin SKU = vacío', s === 200 && j.filas.length === 0);
[s] = await llamar('POST', '/calc/ventas-sku', { skus: ['A'], desde: 'ayer' }); ok('ventas-sku con fecha inválida = 400', s === 400);
[s] = await llamar('POST', '/calc/temporada', { top_skus: 50 }, { sesion: false }); ok('temporada sin sesión = 401', s === 401);
// Plan
const p = (id, x = {}) => ({ id, nivel: 'Categoría', categoria: 'Dermatología', accion: 'Hot Sale dermatología', mecanica: 'Descuento', descuento: 20, canal: 'Exclusivo e-commerce', desde: '2026-05-25', hasta: '2026-06-02', estado: 'Planeado', origen: 'marketing', ...x });
[s, j] = await llamar('GET', '/plan'); ok('plan vacío', s === 200 && j.plan.length === 0);
[s, j] = await llamar('PUT', '/plan', { plan: [p('p1'), p('p2', { nivel: 'Producto', sku: 'A', categoria: '', accion: 'Aspirina 2×1', descuento: null, canal: 'Web' }), p('p3', { nivel: 'Fecha clave', categoria: '', accion: 'Buen Fin', mecanica: '', descuento: null, canal: 'Todos', desde: '2026-11-13', hasta: '2026-11-16' })] }); ok('guarda un lote de 3', s === 200 && j.guardadas === 3, [s, j]);
[s, j] = await llamar('GET', '/plan'); ok('lista: ordenada por fecha (la fecha clave de noviembre al final), con exclusivo e-commerce', j.plan.length === 3 && j.plan[2].id === 'p3' && j.plan.find(x => x.id === 'p1').canal === 'Exclusivo e-commerce' && j.plan.find(x => x.id === 'p2').descuento === null, j.plan);
await llamar('PUT', '/plan', { plan: [p('p1', { estado: 'Confirmado', descuento: 25 })] }); [, j] = await llamar('GET', '/plan'); ok('reenviar el mismo id actualiza', j.plan.length === 3 && j.plan.find(x => x.id === 'p1').estado === 'Confirmado' && j.plan.find(x => x.id === 'p1').descuento === 25);
for (const [n, b] of [['sin acción', p('x1', { accion: '' })], ['categoría sin categoría', p('x2', { categoria: '' })], ['producto sin SKU', p('x3', { nivel: 'Producto', sku: '' })], ['canal inválido', p('x4', { canal: 'Radio' })], ['estado inválido', p('x5', { estado: 'Soñado' })], ['descuento 150', p('x6', { descuento: 150 })], ['fecha inválida', p('x7', { desde: '2026-13-01' })], ['fin antes de inicio', p('x8', { hasta: '2026-05-01' })], ['id con comilla', p("a'b")], ['mecánica inválida', p('x9', { mecanica: 'Magia' })]]) { [s] = await llamar('PUT', '/plan', { plan: [b] }); ok('plan rechaza ' + n, s === 400); }
[s] = await llamar('PUT', '/plan', { plan: [p('b1'), p('b2', { descuento: -5 })] }); [, j] = await llamar('GET', '/plan'); ok('un lote con una fila mala se rechaza completo', s === 400 && !j.plan.some(x => x.id === 'b1'));
await llamar('DELETE', '/plan/p2'); [, j] = await llamar('GET', '/plan'); ok('borrar quita solo esa', j.plan.length === 2 && !j.plan.some(x => x.id === 'p2'));
[s] = await llamar('GET', '/plan', undefined, { sesion: false }); ok('plan sin sesión = 401', s === 401);
process.exit(listo() ? 0 : 1);
