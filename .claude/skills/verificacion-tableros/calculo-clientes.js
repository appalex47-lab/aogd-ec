// Demanda · Id de cliente en los negados: el código es irreversible y estable, el Id no se guarda, y las estadísticas cuadran con las del Worker.
const crypto = require('crypto'), C = require('../../../herramientas/demanda-clientes.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } };
// SHA-256: vectores oficiales y comparación con Node en textos de todo tipo (acentos, emojis, largos)
t('sha256 de «abc»', C.sha256('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
t('sha256 del texto vacío', C.sha256('') === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
t('sha256 del vector de 448 bits', C.sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq') === '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
const rnd = ['á é í ó ú ñ', 'cliente-12345', '😀 emoji', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'x'.repeat(1000), 'Ñandú – Ünïcode ✓'];
t('sha256 coincide con Node en textos variados', rnd.every(x => C.sha256(x) === crypto.createHash('sha256').update(x, 'utf8').digest('hex')), rnd.filter(x => C.sha256(x) !== crypto.createHash('sha256').update(x, 'utf8').digest('hex')));
// código del cliente
const c1 = C.codigo('C-1001');
t('el código tiene 16 caracteres hexadecimales y no contiene el Id', /^[0-9a-f]{16}$/.test(c1) && !c1.includes('1001'), c1);
t('mayúsculas, espacios y acentos no cambian el código', C.codigo('  c-1001 ') === c1 && C.codigo('C-1001') === c1 && C.codigo('Ánge  López') === C.codigo('ange lopez'));
t('ids distintos dan códigos distintos', C.codigo('C-1001') !== C.codigo('C-1002') && C.codigo(1001) === C.codigo('1001'));
t('es estable: el mismo Id da el mismo código siempre', C.codigo('C-1001') === c1 && C.codigo('C-1001') === C.codigo('C-1001'));
t('vacío y genéricos no cuentan como cliente', ['', '  ', null, undefined, '0', '000', 'NULL', 'N/A', 'na', '-', 'Mostrador', 'PÚBLICO EN GENERAL', 'Sin cliente', 'anónimo', 'aaaaa', '11111111'].every(x => C.codigo(x) === ''), ['', '  ', null, undefined, '0', '000', 'NULL', 'N/A', 'na', '-', 'Mostrador', 'PÚBLICO EN GENERAL', 'Sin cliente', 'anónimo', 'aaaaa', '11111111'].filter(x => C.codigo(x) !== ''));
// estadísticas (mismo caso que el Worker, con códigos)
const f = (fecha, sucursal, sku, cliente) => ({ fecha, sucursal, sku, cliente });
const filas = [f('2026-12-12', 'Centro', 'A', 'c1'), f('2026-12-05', 'Centro', 'A', 'c1'), f('2026-11-28', 'Norte', 'A', 'c1'), f('2026-11-21', 'Norte', 'A', 'c1'),
    f('2026-12-11', 'Centro', 'B', 'd1'), f('2026-12-02', 'Centro', 'B', 'd1'), f('2026-12-10', 'Sur', 'B', 'd2'), f('2026-12-09', 'Sur', 'B', 'd3'), f('2026-06-01', 'Centro', 'C', 'e1')];
const E = C.estadisticas(filas, '2026-12-13', 12), A = E.find(x => x.sku === 'A'), B = E.find(x => x.sku === 'B');
t('un solo cliente que repite', A.clientes === 1 && A.recurrentes === 1 && A.max_veces === 4 && A.veces === 4, A);
t('varios clientes, uno recurrente', B.clientes === 3 && B.recurrentes === 1 && B.max_veces === 2 && B.veces === 4, B);
t('lo de fuera de la ventana no cuenta', !E.some(x => x.sku === 'C'), E);
t('ventana corta', C.estadisticas(filas, '2026-12-13', 2).find(x => x.sku === 'A').veces === 2);
t('sin filas no hay estadísticas', C.estadisticas([], '2026-12-13', 12).length === 0);
console.log(`${ok} bien, ${mal} fallas`); process.exit(mal ? 1 : 0);
