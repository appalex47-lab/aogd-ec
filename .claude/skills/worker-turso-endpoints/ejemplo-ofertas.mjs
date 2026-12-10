// Pruebas del Worker para /ofertas (ofertas de producto). Uso (desde la raíz del repo): node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-ofertas.mjs
import { montar, probador } from './arnes-turso.mjs';
const { llamar, db } = await montar(); const { ok, listo } = probador();
const o = (id, extra = {}) => ({ id, sku: '7501', producto: 'Vitamina C', categoria: 'Vitaminas', descuento: 30, desde: '2026-11-20', hasta: '', ...extra });
let s, j;
[s, j] = await llamar('GET', '/ofertas'); ok('lista vacía', s === 200 && j.ofertas.length === 0);
[s, j] = await llamar('PUT', '/ofertas', { ofertas: [o('o1'), o('o2', { sku: '7502', descuento: 12.5, hasta: '2026-12-04' })] }); ok('guarda un lote', s === 200 && j.guardadas === 2);
[s, j] = await llamar('GET', '/ofertas'); ok('la lista trae las dos, con descuento decimal y fin vacío', j.ofertas.length === 2 && j.ofertas.find(x => x.id === 'o2').descuento === 12.5 && j.ofertas.find(x => x.id === 'o1').hasta === '');
await llamar('PUT', '/ofertas', { ofertas: [o('o1', { descuento: 40, hasta: '2026-12-01' })] }); [s, j] = await llamar('GET', '/ofertas');
ok('reenviar el mismo id actualiza y no duplica', j.ofertas.length === 2 && j.ofertas.find(x => x.id === 'o1').descuento === 40 && j.ofertas.find(x => x.id === 'o1').hasta === '2026-12-01');
for (const [n, b] of [['sin SKU', o('x1', { sku: '' })], ['descuento 0', o('x2', { descuento: 0 })], ['descuento 101', o('x3', { descuento: 101 })], ['descuento texto', o('x4', { descuento: 'abc' })], ['fecha inválida', o('x5', { desde: '2026-13-40' })], ['fin antes del inicio', o('x6', { hasta: '2026-11-01' })], ['id con comilla', o("a'b")]]) {
    [s] = await llamar('PUT', '/ofertas', { ofertas: [b] }); ok('rechaza ' + n, s === 400);
}
[s] = await llamar('PUT', '/ofertas', { ofertas: [o('b1'), o('b2', { descuento: -1 })] }); [, j] = await llamar('GET', '/ofertas'); ok('un lote con una fila mala rechaza el lote completo', s === 400 && !j.ofertas.some(x => x.id === 'b1'));
[s] = await llamar('PUT', '/ofertas', { ofertas: [] }); ok('lote vacío = 400', s === 400);
[s] = await llamar('PUT', '/ofertas', { ofertas: Array.from({ length: 501 }, (_, i) => o('m' + i)) }); ok('más de 500 = 400', s === 400);
await llamar('DELETE', '/ofertas/o1'); [, j] = await llamar('GET', '/ofertas'); ok('borrar quita solo esa oferta', j.ofertas.length === 1 && j.ofertas[0].id === 'o2');
[s] = await llamar('DELETE', "/ofertas/a'b"); ok('borrar con id raro = 400', s === 400);
await llamar('PUT', '/ofertas', { ofertas: [o('t1'), o('t2'), o('t3')] });
[s, j] = await llamar('POST', '/ofertas/borrar', { ids: ['t1', 't2'] }); [, j] = await llamar('GET', '/ofertas'); ok('borrar en bloque quita solo esos ids', s === 200 && !j.ofertas.some(x => ['t1', 't2'].includes(x.id)) && j.ofertas.some(x => x.id === 't3') && j.ofertas.some(x => x.id === 'o2'));
for (const [n, b] of [['sin ids', { ids: [] }], ['id raro', { ids: ["a'b"] }], ['más de 500', { ids: Array.from({ length: 501 }, (_, i) => 'k' + i) }], ['sin lista', {}]]) { [s] = await llamar('POST', '/ofertas/borrar', b); ok('borrar en bloque rechaza ' + n, s === 400); }
[s] = await llamar('POST', '/ofertas/borrar', { ids: ['t3'] }, { sesion: false }); ok('borrar en bloque sin sesión = 401', s === 401 && db.prepare("select count(*) n from ofertas_producto where id='t3'").get().n === 1);
await llamar('POST', '/ofertas/borrar', { ids: ['t3'] });
[s] = await llamar('GET', '/ofertas', undefined, { sesion: false }); ok('sin sesión = 401', s === 401);
[s] = await llamar('PUT', '/ofertas', { ofertas: [o('s1')] }, { sesion: false }); ok('guardar sin sesión = 401', s === 401 && db.prepare('select count(*) n from ofertas_producto').get().n === 1);
process.exit(listo() ? 0 : 1);
