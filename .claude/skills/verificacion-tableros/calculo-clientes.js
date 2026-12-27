// Demanda · cliente (nombre o Id) en los negados: la normalización junta las variantes de un mismo nombre y descarta lo que no identifica; las estadísticas cuadran con las del Worker.
const C = require('../../../herramientas/demanda-clientes.js');
let ok = 0, mal = 0; const t = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x)); } };
const N = C.normalizar;
t('mayúsculas, acentos y espacios no cambian al cliente', N('  Juan  PÉREZ López ') === N('juan perez lopez'));
t('el orden de las palabras no importa', N('PEREZ LOPEZ JUAN') === N('Juan Pérez López') && N('López, Juan Pérez') === N('Juan Pérez López'));
t('títulos y partículas no cuentan', N('Dra. Ana de la Torre') === N('Ana Torre') && N('Sr. Luis del Río') === N('Luis Río'));
t('personas distintas son clientes distintos', N('Ana Torres Ruiz') !== N('Ana Torres Soto') && N('Juan Pérez') !== N('Juan Pérez López'));
t('un número de cliente se conserva sin acentos ni mayúsculas', N(' C-1001 ') === 'c-1001' && N(1001) === '1001' && N('C-1001') !== N('C-1002'));
const malos = ['', '  ', null, undefined, '0', '000', 'NULL', 'N/A', 'na', '-', 'Mostrador', 'PÚBLICO EN GENERAL', 'Sin cliente', 'anónimo', 'aaaaa', '11111111', 'Juan', 'JUAN', 'Dr. Juan', 'de la'];
t('vacío, genérico y un solo nombre no cuentan como cliente', malos.every(x => N(x) === ''), malos.filter(x => N(x) !== ''));
t('un nombre con dígitos mezclados se trata como número', N('Cliente 4521') === 'cliente 4521');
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
