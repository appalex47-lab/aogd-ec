// Pruebas del Worker para /promociones. Plantilla para otro tablero: copiar, cambiar rutas y casos.
// Uso (desde la raíz del repo): node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-promociones.mjs
import { montar, probador } from './arnes-turso.mjs';
const { llamar, db } = await montar(); const { ok, listo } = probador();
const base = { nombre: 'Hot Sale', tipo: 'Carrusel', espacio: 'Home 1', canal: 'Web', desde: '2026-12-01', hasta: '2026-12-10', objetivo: 'Venta', oferta: '2x1', alcance: '', responsable: 'Ana', lectura: '' };
const archivo = 'data:image/jpeg;base64,' + Buffer.from('imagen-de-prueba').toString('base64');
let s, j;
[s, j] = await llamar('GET', '/promociones'); ok('lista vacía', s === 200 && j.promos.length === 0);
[s, j] = await llamar('PUT', '/promociones/p1', { ...base, ga4Nombre: 'HOT_SALE_2X1', img: archivo, ga4: { imp: 1000, clics: 20, ped: 2, ing: 900, cap: '2026-12-10' } }); ok('crear con archivo y GA4', s === 200 && !!j.act);
[s, j] = await llamar('GET', '/promociones'); const p = j.promos[0];
ok('el nombre en GA4 se guarda y vuelve en la lista', p.ga4Nombre === 'HOT_SALE_2X1');
ok('la lista no trae los datos de la imagen, solo la bandera', j.promos.length === 1 && p.tieneArchivo === true && p.img === '' && p.ga4.clics === 20 && !JSON.stringify(j).includes(archivo.slice(30)));
[s, j] = await llamar('GET', '/promociones/p1/imagen'); ok('imagen por id', s === 200 && j.img === archivo);
[s] = await llamar('PUT', '/promociones/p1', { ...base, nombre: 'Hot Sale v2', lectura: 'repetir', ga4: { imp: 1000, clics: 20, ped: 2, ing: 900 } });
[s, j] = await llamar('GET', '/promociones/p1/imagen'); ok('editar sin mandar img conserva la imagen', s === 200 && j.img === archivo);
await llamar('PUT', '/promociones/p1', { ...base, img: 'https://cdn.ejemplo.com/a.jpg' }); [s] = await llamar('GET', '/promociones/p1/imagen'); ok('cambiar a URL borra el archivo', s === 404);
[s, j] = await llamar('GET', '/promociones'); ok('la URL aparece y GA4 omitido queda nulo', j.promos[0].img === 'https://cdn.ejemplo.com/a.jpg' && j.promos[0].tieneArchivo === false && j.promos[0].ga4 === null);
await llamar('PUT', '/promociones/p1', { ...base, img: '' }); [s, j] = await llamar('GET', '/promociones'); ok('quitar imagen', j.promos[0].img === '');
for (const [n, b] of [['canal inválido', { ...base, canal: 'X' }], ['fechas invertidas', { ...base, desde: '2026-12-11' }], ['clics mayores que impresiones', { ...base, ga4: { imp: 10, clics: 20 } }], ['URL http', { ...base, img: 'http://x.com/a.jpg' }], ['esquema javascript:', { ...base, img: 'javascript:alert(1)' }], ['imagen enorme', { ...base, img: 'data:image/jpeg;base64,' + 'A'.repeat(450000) }], ['sin nombre', { ...base, nombre: ' ' }]]) { [s] = await llamar('PUT', '/promociones/p2', b); ok('rechaza ' + n, s === 400); }
[s] = await llamar('PUT', "/promociones/a'b", base); ok('id con comilla', s === 400);
[s, j] = await llamar('GET', '/promociones'); ok('nada inválido se guardó', j.promos.length === 1);
await llamar('DELETE', '/promociones/p1'); [s, j] = await llamar('GET', '/promociones'); ok('borrar quita la promoción y su imagen', j.promos.length === 0 && db.prepare('select count(*) n from promociones_imagenes').get().n === 0);
await llamar('PUT', '/promociones/q1', { ...base, img: archivo }); await llamar('PUT', '/promociones/q2', base); await llamar('PUT', '/promociones/q3', base);
[s, j] = await llamar('POST', '/promociones/borrar', { ids: ['q1', 'q2'] }); [, j] = await llamar('GET', '/promociones'); ok('borrar en bloque quita esas promociones y sus imágenes', s === 200 && j.promos.length === 1 && j.promos[0].id === 'q3' && db.prepare('select count(*) n from promociones_imagenes').get().n === 0);
[s] = await llamar('POST', '/promociones/borrar', { ids: [] }); ok('borrar en bloque sin ids = 400', s === 400);
[s] = await llamar('POST', '/promociones/borrar', { ids: ['q3'] }, { sesion: false }); ok('borrar en bloque sin sesión = 401', s === 401);
await llamar('POST', '/promociones/borrar', { ids: ['q3'] });
[s] = await llamar('GET', '/promociones', undefined, { sesion: false }); ok('sin sesión = 401', s === 401);
process.exit(listo() ? 0 : 1);
