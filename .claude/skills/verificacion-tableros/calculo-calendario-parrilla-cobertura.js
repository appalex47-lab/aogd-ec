// Cobertura completa de la parrilla del Home (N8): hero (todas las diapositivas), todos los carruseles y el banner doble, en los 12 meses.
// Productos sin ventas, SKU excluidos en distintos formatos, SKU vecinos legítimos y datos incompletos. Ninguna vista puede meter un SKU excluido. Series sintéticas.
const RAIZ = require('path').resolve(__dirname, '../../..');
const PA = require(RAIZ + '/herramientas/calendario-parrilla.js'), CX = require(RAIZ + '/herramientas/calendario-contexto.js'), CP = require(RAIZ + '/herramientas/calendario-copiar.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const mes = i => CP.sumaMes('2025-01', i), claveSku = CX.claveSku, EXC = CX.EXCLUIR_SKU.map(x => x.sku);
const FORMATOS = [s => s, s => '0' + s, s => s + '.0', s => s + '.00', s => '"' + s + '"', s => '  ' + s + ' ', s => Number(s)];
const vecino = s => s.slice(0, -1) + String((+s.slice(-1) + 1) % 10);
const OTC = ['Vitaminas , Minerales', 'Dermocosméticos', 'Nutrición', 'Cuidado Personal'];
const filas = [];
for (let i = 0; i < 24; i++) {
    for (let k = 0; k < 14; k++) filas.push({ sku: '7509900' + String(k).padStart(6, '0'), producto: 'PRODUCTO OTC ' + k, categoria: OTC[k % 4], mes: mes(i), unidades: 20 + k, venta: 2000 * (k + 1) + (i >= 12 ? 3000 * k : 0) });
    EXC.forEach((s, k) => filas.push({ sku: FORMATOS[k % FORMATOS.length](s), producto: 'MEDICAMENTO ' + k, categoria: 'Cuidado Personal', mes: mes(i), unidades: 50, venta: 90000 + k }));   // las ventas más altas: la tentación de entrar al Home
    EXC.forEach((s, k) => filas.push({ sku: FORMATOS[(k + 2) % FORMATOS.length](vecino(s)), producto: 'VECINO LEGÍTIMO ' + k, categoria: OTC[k % 4], mes: mes(i), unidades: 30, venta: 40000 + k * 10 }));
    if (i === 0) filas.push({ sku: 'SINVENTA1', producto: 'PRODUCTO SIN VENTAS EN 2026', categoria: 'Nutrición', mes: mes(i), unidades: 5, venta: 70000 });   // solo vendió en enero de 2025
    filas.push({ sku: 'INC1', producto: 'UNIDADES NULAS', categoria: 'Nutrición', mes: mes(i), unidades: null, venta: 30000 }, { sku: 'INC2', producto: 'UNIDADES VACÍAS', categoria: 'Dermocosméticos', mes: mes(i), unidades: '', venta: 31000 });
    if (i >= 12) filas.push({ sku: 'INC3', producto: 'SIN AÑO ANTERIOR', categoria: 'Nutrición', mes: mes(i), unidades: 9, venta: 32000 });
}
const clavesExc = new Set(EXC.map(claveSku)), esExc = x => clavesExc.has(claveSku(x.sku)) || !!CX.excluido(x.sku, x.nombre);
const contenedores = p => [].concat(p.hero.map((s, i) => ['hero ' + (i + 1), s.skus]), p.car.map((c, i) => ['carrusel ' + (i + 1), c.items]), p.dos.map((d, i) => ['banner doble ' + (i + 1), d.skus]), p.car2.map((c, i) => ['carrusel cruzado ' + (i + 1), c.items]));
let cont = 0, intrusiones = 0, detectadas = 0, vecinosEnHome = 0, mesesBorrador = 0, fallasReglas = 0;
for (let mm = 1; mm <= 12; mm++) {
    const ref = '2026-' + String(mm).padStart(2, '0'), ev = CP.evidencia(filas, ref, '2026-12-31', '2025-01'), temas = CX.temas(mm), indice = c => 1.2;
    const ctx = { CP, CX, ref, ev, temas, tipoDe: (s, p, c) => CX.comunicacion(c, s, p), indice, ausentes: [{ categoria: 'Respiratorios', nombre: 'Gaviscon' }] };
    let p = null, error = null; try { p = PA.armar(mm, ctx); } catch (e) { error = e.message; }
    t(`mes ${mm}: la parrilla se arma con datos incompletos y SKU en varios formatos sin error`, p && !error, error); if (!p) continue;
    if (p.borrador) mesesBorrador++;
    const C = contenedores(p);
    C.forEach(([nom, lista]) => { cont++; const malos = lista.filter(esExc); t(`mes ${mm} · ${nom}: ningún SKU excluido, en ningún formato`, malos.length === 0, malos.map(x => x.sku)); });
    const todos = PA.skusDelHome(p); t(`mes ${mm}: el Home tiene productos en hero, carruseles y banner doble (no está vacío)`, C.length >= 4 && todos.length > 0, C.map(c => c[0]));
    t(`mes ${mm}: las reglas del Home pasan (sin excluidos, zona alta, lenguaje y «por agregar»)`, PA.reglas(p, ctx).every(r => r.ok), PA.reglas(p, ctx).filter(r => !r.ok).map(r => r.texto)); if (!PA.reglas(p, ctx).every(r => r.ok)) fallasReglas++;
    if (p.borrador) {
        t(`mes ${mm}: el producto sin ventas del mes no entra al Home`, !todos.some(x => x.sku === 'SINVENTA1'));
        todos.forEach(x => { if (EXC.map(vecino).some(v => claveSku(v) === claveSku(x.sku))) vecinosEnHome++; });
        const tray = new Set(Object.values(p.bandejas.excl).flat().map(x => claveSku(x[0])));
        t(`mes ${mm}: los SKU excluidos con venta van a la bandeja «solo oferta» (en todos sus formatos), no se pierden`, EXC.some(s => tray.has(claveSku(s))), [...tray].slice(0, 5));
    }
    t(`mes ${mm}: ningún texto de la parrilla trae undefined, NaN ni null`, !/undefined|NaN|\bnull\b/.test(JSON.stringify(PA.textosDelHome(p))));
    // intrusión: un excluido colado en CADA contenedor y en cada formato equivalente debe ser detectado por la regla
    C.forEach(([nom, lista], idx) => { FORMATOS.forEach(f => { const m = JSON.parse(JSON.stringify(p)), C2 = contenedores(m); C2[idx][1].push({ sku: f(EXC[idx % EXC.length]), nombre: 'COLADO', cat: 'Cuidado Personal' }); intrusiones++; if (PA.reglas(m, ctx)[0].ok === false) detectadas++; }); });
}
t('se revisaron todos los contenedores (hero, carruseles, banner doble y carrusel cruzado) en los 12 meses', cont >= 12 * 4, cont);
t('11 meses son borrador automático y uno es curado', mesesBorrador === 11, mesesBorrador);
t('la regla detecta el excluido colado en cada contenedor y formato equivalente: ' + intrusiones + ' intrusiones simuladas', intrusiones > 100 && detectadas === intrusiones, [intrusiones, detectadas]);
t('los SKU vecinos legítimos de los excluidos sí pueden entrar al Home (no se excluyen por parecerse)', vecinosEnHome > 0, vecinosEnHome);
console.log(`calendario-parrilla-cobertura: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
