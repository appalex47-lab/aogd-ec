// Parrilla del Home («¿Qué promocionamos en…?»): reglas de negocio, lenguaje sanitario, borrador automático y bandejas.
const RAIZ = require('path').resolve(__dirname, '../../..');
const PA = require(RAIZ + '/herramientas/calendario-parrilla.js'), CX = require(RAIZ + '/herramientas/calendario-contexto.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const e = (sku, producto, categoria, venta, razon) => [sku, { sku, producto, categoria, venta, unidades: 9, tipico: venta / (razon || 1), razon, nivel: 'bajo' }];
const ev = new Map([e('S1', 'SUPPORTAN CAPUCHINO', 'Vitaminas , Minerales', 900, 2.0), e('S2', 'REDOXON', 'Vitaminas , Minerales', 500, 1.0), e('S3', 'CERAVE CREMA', 'Dermocosméticos', 400, 1.0), e('7501109930555', 'ERLEADA 60 mg', 'Cuidado Personal', 5000, 1.0), e('R9', 'AMPOLLETA INY 5 ML', 'Respiratorios', 800, 1.0)]);
const ctx = { ev, temas: [], tipoDe: (s, p, c) => CX.comunicacion(c, s, p), indice: () => null, ausentes: [{ categoria: 'Respiratorios', nombre: 'Gaviscon' }] };
const c1 = PA.armar(1, ctx), c2 = PA.armar(2, ctx);
t('enero sale curado (no es borrador) y febrero sí', !c1.borrador && c2.borrador === true);
t('enero cumple las 4 reglas', PA.reglas(c1, ctx).every(r => r.ok), PA.reglas(c1, ctx));
t('borrador: Erleada y la ampolleta inyectable no entran a ningún espacio del Home', !PA.skusDelHome(c2).some(x => x.sku === '7501109930555' || x.sku === 'R9'), PA.skusDelHome(c2).map(x => x.sku));
t('borrador: lo más vendido OTC sí entra, y el «solo oferta» va a la bandeja de exclusiones', PA.skusDelHome(c2).some(x => x.sku === 'S1') && Object.values(c2.bandejas.excl).flat().some(x => x[0] === '7501109930555'));
t('borrador: «por agregar» llega de los datos', JSON.stringify(c2.bandejas.agregar).includes('Gaviscon'));
t('borrador: la zona alta es solo base real', PA.reglas(c2, ctx)[1].ok);
t('una regla detecta un «solo oferta» colado en el Home', (() => { const m = JSON.parse(JSON.stringify(c2)); m.car[0].items.push({ sku: '7501109930555', nombre: 'ERLEADA', cat: 'Cuidado Personal' }); return PA.reglas(m, ctx)[0].ok === false; })());
t('lenguaje sanitario: detecta las 5 palabras prohibidas y deja pasar «Curación y Cuidado»', ['cura tu gripe', 'Controla tu peso', 'remedio casero', 'previene gripas', 'Red Fría Garantizada'].every(PA.dicePro) && !PA.dicePro('Curación y Cuidado') && !PA.dicePro('Envíos en Red Fría'));
t('los textos curados de enero no usan palabras prohibidas', PA.textosDelHome(c1).every(x => !PA.dicePro(x)), PA.textosDelHome(c1).filter(PA.dicePro));
t('el borrador no repite un SKU entre carruseles', (() => { const l = [].concat(...c2.car.map(c => c.items), ...c2.car2.map(c => c.items)).map(x => x.sku); return new Set(l).size === l.length; })());
console.log(`calendario-parrilla: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
