// Pruebas del Worker para productos por campaña: /lote|limpiar|cobertura|existentes|borrar/campanas y /calc/campanas-productos.
// Uso (desde la raíz del repo): node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-campanas.mjs
import { montar, probador } from './arnes-turso.mjs';
const { llamar, db } = await montar(); const { ok, listo } = probador();
const f = (fecha, campana, sku, vistas, carritos, compras, x = {}) => ({ fecha, canal: 'Web', campana, sku, producto: 'P' + sku, vistas, carritos, checkouts: carritos, compras, ingreso: compras * 100, ...x });
const t0 = '2026-12-15T10:00:00.000Z';
let s, j;
[s, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-01', hasta: '2026-12-14' }); ok('sin datos: lista vacía y cobertura nula', s === 200 && j.filas.length === 0 && j.cobertura.desde === null, [s, j]);
const reg = [];
for (let i = 1; i <= 7; i++) reg.push(f('2026-12-10', 'av_pmax', 'S' + i, i * 10, i, i > 5 ? 1 : 0));
reg.push(f('2026-12-11', 'av_pmax', 'S7', 5, 1, 0), f('2026-12-10', '(direct)', 'S1', 999, 9, 9), f('2026-12-10', '(not set)', 'S1', 999, 9, 9), f('2026-12-10', 'av_sem', 'S1', 40, 4, 1, { canal: 'App' }));
[s, j] = await llamar('POST', '/lote/campanas', { t0, registros: reg }); ok('carga el lote', s === 200 && j.escritas === 11 && j.rechazadas.length === 0, [s, j]);
[s, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-01', hasta: '2026-12-14' });
const pm = j.filas.filter(r => r.campana === 'av_pmax');
ok('solo los 5 productos con más vistas, de mayor a menor', pm.length === 5 && pm[0].sku === 'S7' && pm[4].sku === 'S3', pm.map(r => r.sku));
ok('suma los días de un mismo producto', pm[0].vistas === 75 && pm[0].carritos === 8, pm[0]);
ok('trae el total de vistas de la campaña', pm[0].vistas_campana === 285, pm[0]);
ok('excluye (direct) y (not set)', !j.filas.some(r => r.campana.startsWith('(')), j.filas.map(r => r.campana));
ok('incluye otra campaña y la cobertura', j.filas.some(r => r.campana === 'av_sem') && j.cobertura.hasta === '2026-12-11' && j.cobertura.desde === '2026-12-10', j.cobertura);
[, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-11', hasta: '2026-12-14' }); ok('respeta el rango', j.filas.length === 1 && j.filas[0].vistas === 5, j.filas);
await llamar('POST', '/lote/campanas', { t0, registros: [f('2026-12-11', 'av_pmax', 'S7', 50, 5, 1)] });
[, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-11', hasta: '2026-12-14' }); ok('recargar el mismo día reemplaza y no duplica (también la caché)', j.filas.length === 1 && j.filas[0].vistas === 50, j.filas);
[, j] = await llamar('POST', '/existentes/campanas', { dias: ['2026-12-10', '2026-12-12'], canales: ['Web'] }); ok('existentes: solo el día con datos', j.dias.join() === '2026-12-10', j);
[, j] = await llamar('POST', '/cobertura/campanas', {}); ok('cobertura por mes', j.filas === 11 && j.meses['2026-12'].dias === 2, j);
const t1 = '2026-12-16T10:00:00.000Z';
await llamar('POST', '/lote/campanas', { t0: t1, registros: [f('2026-12-10', 'av_pmax', 'S1', 3, 0, 0)] });
[, j] = await llamar('POST', '/limpiar/campanas', { a: '2026-12-10', z: '2026-12-10', t0: t1, canales: ['Web'] }); ok('limpiar borra lo viejo del rango, no lo recién cargado', j.borradas >= 7, j);
[, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-10', hasta: '2026-12-10' }); ok('después de limpiar solo queda lo nuevo (y la campaña de App)', j.filas.filter(r => r.campana === 'av_pmax').length === 1 && j.filas.some(r => r.campana === 'av_sem'), j.filas);
for (const [n, b] of [['fecha inválida', { desde: 'ayer', hasta: '2026-12-14' }], ['rango al revés', { desde: '2026-12-14', hasta: '2026-12-01' }]]) { [s] = await llamar('POST', '/calc/campanas-productos', b); ok('rechaza ' + n + ' (400)', s === 400, s); }
[, j] = await llamar('POST', '/lote/campanas', { t0, registros: [f('2026-12-10', '', 'S1', 1, 0, 0), f('no', 'x', 'S1', 1, 0, 0), f('2026-12-10', 'x', '', 1, 0, 0)] }); ok('rechaza filas sin campaña, sin SKU o con fecha mala', j.escritas === 0 && j.rechazadas.length === 3, j);
// Grupo de canales de la sesión (opcional): solo cuentan los grupos de pago; sin grupo se conserva como antes.
await llamar('POST', '/borrar/campanas', { a: '2026-12-01', z: '2026-12-31' });
await llamar('POST', '/lote/campanas', { t0, registros: [
  f('2026-12-10', 'av_mix', 'S1', 100, 10, 2, { grupo: 'Paid Search' }), f('2026-12-10', 'av_mix', 'S2', 500, 20, 1, { grupo: 'Email' }), f('2026-12-10', 'av_mix', 'S3', 300, 9, 1, { grupo: 'Paid Social' }),
  f('2026-12-10', 'news_dic', 'S1', 900, 9, 0, { grupo: 'Email' }), f('2026-12-10', 'av_viejo', 'S1', 80, 8, 1)] });
[, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-01', hasta: '2026-12-14' });
const mix = j.filas.filter(r => r.campana === 'av_mix');
ok('con grupo: el producto de Email no entra a la campaña de pago', mix.length === 2 && !mix.some(r => r.sku === 'S2') && mix[0].vistas_campana === 400, mix);
ok('con grupo: una campaña que solo viene de Email desaparece', !j.filas.some(r => r.campana === 'news_dic'), j.filas.map(r => r.campana));
ok('con grupo: devuelve los grupos de pago de la campaña', mix[0].grupos.split(',').sort().join() === 'Paid Search,Paid Social', mix[0]);
ok('sin grupo en el archivo: se conserva y no lista grupos', j.filas.some(r => r.campana === 'av_viejo' && !r.grupos), j.filas.filter(r => r.campana === 'av_viejo'));
await llamar('POST', '/lote/campanas', { t0, registros: [f('2026-12-10', 'av_mix', 'S1', 7, 1, 0, { grupo: 'Direct' })] });
[, j] = await llamar('POST', '/cobertura/campanas', {}); ok('el grupo es parte de la llave: el mismo producto en dos grupos son dos filas', j.filas === 6, j);
[, j] = await llamar('POST', '/borrar/campanas', { a: '2026-12-01', z: '2026-12-31' }); [, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-01', hasta: '2026-12-31' }); ok('borrar vacía la tabla y la caché', j.filas.length === 0 && j.cobertura.desde === null, j);
[s] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-01', hasta: '2026-12-14' }, { sesion: false }); ok('sin sesión = 401', s === 401);
[s] = await llamar('POST', '/lote/campanas', { t0, registros: [f('2026-12-10', 'x', 'S1', 1, 0, 0)] }, { sesion: false }); ok('cargar sin sesión = 401', s === 401);
// Filas sin ID (sku «nombre:…»): cruce con Comercial por nombre exacto normalizado (sin acentos ni mayúsculas), fuera de la caché.
await llamar('POST', '/borrar/campanas', { a: '2026-12-01', z: '2026-12-31' });
await llamar('POST', '/lote/campanas', { t0, registros: [
  f('2026-12-10', 'av_nom', 'nombre:producto ñandú 10mg', 90, 9, 2, { producto: 'Producto Ñandú  10MG' }), f('2026-12-10', 'av_nom', 'nombre:repetido', 80, 8, 1, { producto: 'Repetido 5MG' }),
  f('2026-12-10', 'av_nom', 'nombre:no existe', 70, 7, 1, { producto: 'No existe 1MG' }), f('2026-12-10', 'av_nom', 'S9', 60, 6, 1, { producto: 'Con ID' })] });
const ic = db.prepare('INSERT INTO comercial_registros (fecha, canal, sku, producto, categoria, unidades, venta, pedidos) VALUES (?,?,?,?,?,?,?,?)');
ic.run('2026-12-10', 'Web', 'C1', 'PRODUCTO ÑANDÚ 10MG', 'x', 3, 300, 2); ic.run('2026-12-11', 'App', 'C1', 'PRODUCTO ÑANDÚ 10MG', 'x', 2, 200, 1);
ic.run('2026-12-10', 'Web', 'R1', 'Repetido 5MG', 'x', 1, 50, 1); ic.run('2026-12-10', 'Web', 'R2', 'REPETIDO 5MG', 'x', 1, 60, 1); ic.run('2026-12-20', 'Web', 'C1', 'PRODUCTO ÑANDÚ 10MG', 'x', 9, 999, 1);
[, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-01', hasta: '2026-12-14' });
const nm = Object.fromEntries(j.filas.filter(r => r.campana === 'av_nom').map(r => [r.sku, r]));
ok('cruce por nombre: coincidencia exacta sin acentos ni mayúsculas, solo del periodo', nm['nombre:producto ñandú 10mg'].cruce === 'nombre' && nm['nombre:producto ñandú 10mg'].comercial.sku === 'C1' && nm['nombre:producto ñandú 10mg'].comercial.unidades === 5 && nm['nombre:producto ñandú 10mg'].comercial.venta === 500, nm);
ok('cruce por nombre: un nombre con varios SKU es ambiguo y no suma', nm['nombre:repetido'].cruce === 'ambiguo' && nm['nombre:repetido'].coincidencias === 2 && !nm['nombre:repetido'].comercial, nm['nombre:repetido']);
ok('cruce por nombre: sin coincidencia y las filas con ID no se tocan', nm['nombre:no existe'].cruce === 'sin' && nm.S9.cruce === undefined && nm.S9.comercial === undefined, [nm['nombre:no existe'], nm.S9]);
ic.run('2026-12-12', 'Web', 'C1', 'PRODUCTO ÑANDÚ 10MG', 'x', 1, 100, 1);
[, j] = await llamar('POST', '/calc/campanas-productos', { desde: '2026-12-01', hasta: '2026-12-14' });
ok('cruce por nombre: sigue a Comercial aunque la caché de campañas no cambie', j.filas.find(r => r.sku === 'nombre:producto ñandú 10mg').comercial.venta === 600, j.filas.find(r => r.sku === 'nombre:producto ñandú 10mg'));
process.exit(listo() ? 0 : 1);
