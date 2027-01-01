// Centro de conciliación de SKU: escenarios 1–22 del encargo, volumen, transacciones y protección regulatoria. Datos sintéticos (sin ventas reales).
const path = require('path'), fs = require('fs'), RAIZ = path.resolve(__dirname, '../../..');
const C = require(path.join(RAIZ, 'herramientas/conciliacion-sku.js')), CX = require(path.join(RAIZ, 'herramientas/calendario-contexto.js')), CS = require(path.join(RAIZ, 'herramientas/calendario-sku.js'));
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300))); };
const reglas = C.crearReglas(CX.EXCLUIR_SKU, CX.EXCLUIR_PATRONES);
const VERIF = { nombre: 'Persona de prueba', verificada: true, permisos: ['conciliar', 'revertir'] }, SINVERIF = { nombre: 'Escrito a mano' };
let reloj = 0; const ahora = () => '2027-01-0' + (1 + (reloj++ % 9)) + 'T10:00:00Z';
const catFilas = [
    { 'SKU maestro': '8200000000011', Nombre: 'Jarabe Alfa 120 ml', Marca: 'Alfa', 'Presentación': 'Jarabe', 'Concentración': '5 mg', Contenido: '120 ml', Laboratorio: 'Lab Uno', Estado: 'Activo' },
    { 'SKU maestro': '8200000000028', Nombre: 'Jarabe Alfa 120 ml', Marca: 'Beta', 'Presentación': 'Jarabe', 'Concentración': '5 mg', Contenido: '120 ml', Laboratorio: 'Lab Dos', Estado: 'Activo' },
    { 'SKU maestro': '8200000000035', Nombre: 'Tableta Gamma', Marca: 'Gamma', 'Presentación': 'Tableta', 'Concentración': '10 mg', Contenido: '30', Laboratorio: 'Lab Uno', Estado: 'Activo' },
    { 'SKU maestro': '8200000000042', Nombre: 'Crema Delta', Marca: 'Delta', 'Presentación': 'Crema', 'Concentración': '1 %', Contenido: '30 g', Laboratorio: 'Lab Tres', Estado: 'Inactivo' },
    { 'SKU maestro': '7501109930555', Nombre: 'Producto excluido de prueba', Marca: '', 'Presentación': '', 'Concentración': '', Contenido: '', Laboratorio: '', Estado: 'Activo' }
];
const { catalogo } = C.cargarCatalogo(catFilas, { version: 'v1', origen: 'prueba.csv', fecha: '2027-01-01' });
// Ventas sintéticas. «8.2E+12» es compatible con los SKU 82000000000xx de prueba; «7.50111E+12» lo es con el excluido 7501109930555.
const L = (sku, producto, f, u, v) => ({ sku, producto, categoria: 'Prueba', fecha: f, canal: 'Web', unidades: u, venta: v });
const lineas = [L('8.2E+12', 'Tableta Gamma', '2026-12-01', 2, 200), L('8.2E+12', 'Tableta Gamma', '2026-12-05', 3, 300), L('8.2E+12', 'Jarabe Alfa 120 ml', '2026-12-02', 1, 90), L('8.2E+12', 'Producto sin ficha', '2026-12-03', 4, 400),
    L('7.50111E+12', 'Producto sin ficha dos', '2026-12-04', 5, 500), L('8200000000011', 'Jarabe Alfa 120 ml', '2026-12-06', 7, 700), L('8.2E+12', 'Solución inyectable de prueba', '2026-12-07', 1, 50), L('0008200000000035', 'Tableta Gamma', '2026-12-08', 1, 100)];
const regs = C.agruparAmbiguos(lineas);
t('solo los SKU ambiguos entran a la bandeja (los equivalentes y exactos no)', regs.length === 5 && regs.every(r => CS.esAmbiguo(r.skuOriginal)), regs.map(r => r.skuOriginal));
t('la unidad es SKU + nombre: el mismo texto con tres nombres son registros distintos', regs.filter(r => r.skuOriginal === '8.2E+12').length === 4);
const reg = nombre => regs.find(r => r.nombre === nombre);
const almacen0 = () => C.crearAlmacen(), bandeja = (al, extra) => C.construirBandeja(regs, Object.assign({ reglas, almacen: al, catalogo }, extra || {}));
const ctxImp = (al, b, extra) => Object.assign({ reglas, catalogo, almacen: al, bandeja: b, ahora, origen: 'prueba', confirmado: true }, extra || {});

// 1 sin coincidencia
{ const s = C.sugerir(reg('Producto sin ficha'), catalogo); t('1 SKU ambiguo sin coincidencia: sin candidatos y queda pendiente', s.candidatos.length === 0 && !s.unica && bandeja(almacen0()).filas.find(f => f.nombre === 'Producto sin ficha').estado === 'pendiente'); }
// 2 coincidencia exacta (número + nombre) pero nunca automática
{ const s = C.sugerir(reg('Tableta Gamma'), catalogo); t('2 coincidencia exacta: sugiere un solo maestro, sin aplicarlo solo', s.unica && s.candidatos[0].skuMaestro === '8200000000035' && s.candidatos[0].base === 'numero+nombre' && s.aplicadaAuto === false); }
// 3 mismo nombre, marca distinta
t('3 mismo nombre con marca distinta: dos candidatos, no es única; el cotejo detecta la contradicción', (() => { const s = C.sugerir(reg('Jarabe Alfa 120 ml'), catalogo); const a = C.cotejar({ nombre: 'Jarabe Alfa 120 ml', marca: 'Alfa' }, catalogo.items.get('8200000000028')); return s.candidatos.length === 2 && !s.unica && a.estado === 'contradiccion' && a.detalle.marca === 'contradice'; })());
// 4 presentación distinta, 5 concentración diferente
t('4 presentación distinta: contradicción que bloquea', C.cotejar({ nombre: 'Jarabe Alfa 120 ml', presentacion: 'Tableta' }, catalogo.items.get('8200000000011')).estado === 'contradiccion');
t('5 concentración diferente: contradicción que bloquea', C.cotejar({ nombre: 'Jarabe Alfa 120 ml', concentracion: '10 mg' }, catalogo.items.get('8200000000011')).estado === 'contradiccion');
t('cotejo con información insuficiente: queda pendiente, no se aprueba por defecto', C.cotejar({ nombre: 'Jarabe Alfa 120 ml' }, catalogo.items.get('8200000000011')).estado === 'insuficiente');
t('cotejo suficiente solo si las seis comparaciones coinciden', C.cotejar({ nombre: 'Tableta Gamma', marca: 'Gamma', presentacion: 'Tableta', concentracion: '10 mg', contenido: '30', laboratorio: 'Lab Uno' }, catalogo.items.get('8200000000035')).estado === 'suficiente');

const filaBase = (b, nombre, extra) => Object.assign({ 'ID registro': b.filas.find(f => f.nombre === nombre).id, 'Acción': 'proponer', 'SKU maestro': '8200000000035' }, extra || {});
{ const al = almacen0(), b = bandeja(al);
  // 6 maestro inexistente
  const v6 = C.validarImportacion([filaBase(b, 'Tableta Gamma', { 'SKU maestro': '8299999999999' })], ctxImp(al, b)); t('6 maestro inexistente: fila inválida con motivo', v6.filas[0].estado === 'invalida' && /no existe en el catálogo/.test(v6.filas[0].errores.join()));
  // 7 duplicadas
  const v7 = C.validarImportacion([filaBase(b, 'Tableta Gamma'), filaBase(b, 'Tableta Gamma')], ctxImp(al, b)); t('7 filas duplicadas: ambas inválidas y señaladas', v7.filas.every(f => f.estado === 'invalida' && /duplicado/.test(f.errores.join())));
  // 8 columnas faltantes, 9 adicionales
  const v8 = C.validarImportacion([{ 'ID registro': 'x' }], ctxImp(al, b)); t('8 columnas faltantes: se rechaza el archivo completo antes de leer filas', !v8.estructura.ok && v8.estructura.faltantes.includes('Acción') && !v8.aplicable);
  const v9 = C.validarImportacion([filaBase(b, 'Tableta Gamma', { 'Columna rara': 'x' })], ctxImp(al, b)); t('9 columnas adicionales: se ignoran y se avisan; la fila se valida', v9.estructura.ok && v9.estructura.extras.includes('Columna rara') && v9.filas[0].estado === 'valida'); }
// 10 importación repetida, 11 corrección válida, 12 inválida
{ const al = almacen0(), b = bandeja(al), filas = [filaBase(b, 'Tableta Gamma'), filaBase(b, 'Jarabe Alfa 120 ml', { 'SKU maestro': '8200000000011', Marca: 'Beta' }), filaBase(b, 'Producto sin ficha', { 'SKU maestro': '8200000000011' })];
  const vp = C.validarImportacion(filas, ctxImp(al, b)); t('vista previa: cuenta válidas, inválidas y bloqueadas sin cambiar nada', vp.resumen.total === 3 && al.s.equivalencias.size === 0 && al.s.lotes.size === 0);
  t('12 corrección inválida: marca contradictoria queda inválida', vp.filas[1].estado === 'invalida' && /contradice marca/.test(vp.filas[1].errores.join()));
  t('11 corrección válida: la fila correcta pasa; un nombre que no coincide con el maestro también se rechaza', vp.filas[0].estado === 'valida' && vp.filas[2].estado === 'invalida' && /contradice nombre/.test(vp.filas[2].errores.join()), vp.filas.map(f => f.estado));
  const sinConfirmar = C.confirmarImportacion(vp, ctxImp(al, b, { confirmado: false })); t('sin confirmación explícita no se aplica nada', !sinConfirmar.ok && al.s.equivalencias.size === 0);
  const r = C.confirmarImportacion(vp, ctxImp(al, b, { identidad: SINVERIF })); t('las filas válidas se aplican aparte de las inválidas y el lote conserva los errores', r.ok && r.lote.aplicadas === 1 && r.lote.errores.length === 2 && r.lote.errores.every(e => e.estado === 'invalida'));
  t('con identidad no verificada solo se «proponen» equivalencias y se rotula «no verificado»', al.s.equivalencias.size === 1 && [...al.s.equivalencias.values()].every(e => e.estado === 'propuesta' && e.autor.verificada === false && /no verificado/.test(e.autor.etiqueta)));
  const b2 = bandeja(al); t('en la bandeja: los propuestos pasan a «en revisión»', b2.resumen.en_revision === 1 && b2.resumen.corregido === 0);
  const vp2 = C.validarImportacion(filas, ctxImp(al, b2)); const r2 = C.confirmarImportacion(vp2, ctxImp(al, b2));
  t('10 importación repetida: no crea equivalencias duplicadas ni un lote nuevo (no hubo cambios efectivos)', !r2.ok && r2.efectivo === false && r2.resumen.sinCambios === 1 && al.s.lotes.size === 1 && [...al.s.equivalencias.values()].filter(e => e.estado === 'propuesta' && e.registroId === filas[0]['ID registro']).length === 1, [...al.s.equivalencias.values()].map(e => e.estado)); }
// 13 conflicto de equivalencias
{ const al = almacen0(), b = bandeja(al), id = b.filas.find(f => f.nombre === 'Tableta Gamma').id;
  const a1 = C.validarImportacion([filaBase(b, 'Tableta Gamma', { 'Acción': 'aprobar' })], ctxImp(al, b)); C.confirmarImportacion(a1, ctxImp(al, b, { identidad: VERIF }));
  const b2 = bandeja(al), v = C.validarImportacion([filaBase(b2, 'Tableta Gamma', { 'SKU maestro': '8200000000011', 'Acción': 'proponer' })], ctxImp(al, b2));
  t('13 conflicto de equivalencias: no se acepta otro maestro sobre un registro con equivalencia activa', v.filas[0].estado === 'invalida' && /Conflicto/.test(v.filas[0].errores.join()), v.filas[0]);
  const e = al.activas()[0]; t('la equivalencia activa conserva SKU original, maestro, ID, autor, fecha, lote, versión e historial', e && e.skuOriginal === '8.2E+12' && e.skuMaestro === '8200000000035' && e.registroId === id && e.autor.verificada && e.fecha && e.lote && e.version === 1 && Array.isArray(e.historial)); }
// 14–16 regulatorio
{ const al = almacen0(), b = bandeja(al);
  t('14 SKU excluido exacto: bloqueado como excluido', C.evaluarRegulatorio({ skuOriginal: '7501109930555', nombre: 'x', tipo: 'otro' }, reglas).tipo === 'excluido');
  const pos = b.filas.find(f => f.nombre === 'Producto sin ficha dos'); t('15 ambiguo compatible con un SKU excluido: bloqueado y «pendiente de Regulatorio»', pos.regulatorio.tipo === 'posible_excluido' && pos.estado === 'pendiente_regulatorio' && pos.regulatorio.skus.includes('7501109930555'));
  const iny = b.filas.find(f => f.nombre === 'Solución inyectable de prueba'); t('el patrón de nombre (inyectable) también queda pendiente de Regulatorio', iny.estado === 'pendiente_regulatorio' && iny.regulatorio.tipo === 'patron');
  const v = C.validarImportacion([{ 'ID registro': pos.id, 'Acción': 'aprobar', 'SKU maestro': '7501109930555' }, filaBase(b, 'Tableta Gamma', { 'SKU maestro': '7501109930555' }), { 'ID registro': iny.id, 'Acción': 'proponer', 'SKU maestro': '8200000000035' }], ctxImp(al, b));
  t('16 intento de habilitar un excluido por importación masiva: bloqueado en todas las rutas', v.filas.every(f => f.estado === 'bloqueada') && v.resumen.bloqueadas === 3 && !v.aplicable, v.filas.map(f => f.estado));
  const r = C.confirmarImportacion(v, ctxImp(al, b, { identidad: VERIF })); t('no hay nada aplicable: el lote no se crea', !r.ok && al.s.equivalencias.size === 0 && al.s.lotes.size === 0);
  t('la bandeja separa «pendientes de Regulatorio» en su resumen', b.resumen.pendiente_regulatorio === 2);
  t('un maestro excluido, ya activo en una equivalencia, no se aplica a las ventas (defensa en profundidad)', (() => { const eq = [{ id: 'e1', registroId: C.idRegistro('8.2E+12', 'Producto sin ficha'), skuMaestro: '7501109930555', estado: 'activa' }]; const r2 = C.aplicarEquivalencias(lineas, eq, reglas); return r2.omitidas.length === 1 && r2.lineas.every(x => x.sku !== '7501109930555'); })()); }
// 20 permisos
{ const al = almacen0(), b = bandeja(al), v = C.validarImportacion([filaBase(b, 'Tableta Gamma', { 'Acción': 'aprobar' }), filaBase(b, 'Jarabe Alfa 120 ml', { 'Acción': 'rechazar', 'SKU maestro': '' })], ctxImp(al, b));
  const r = C.confirmarImportacion(v, ctxImp(al, b, { identidad: SINVERIF })); t('20 permisos insuficientes: sin identidad verificada no se aprueba ni se rechaza (todo queda registrado como error del lote)', !r.ok || (r.lote.aplicadas === 0 && al.activas().length === 0), r);
  t('un nombre escrito a mano nunca cuenta como identidad verificada', !C.puedeDecidir({ nombre: 'Admin', verificada: true }) && !C.puedeDecidir(SINVERIF) && !C.puedeDecidir(null) && !C.puedeDecidir({ nombre: 'X', verificada: false, permisos: ['conciliar'] }) && C.puedeDecidir(VERIF) && !C.puedeDecidir({ nombre: 'X', verificada: true, permisos: ['otro'] }));
  const rv = C.revertirLote(al, 'lote_0001', { identidad: SINVERIF }); t('revertir también exige identidad verificada', !rv.ok); }
// 17 reversión, 18 conservación, 19 consolidación, 21 auditoría
{ const al = almacen0(), b = bandeja(al), v = C.validarImportacion([filaBase(b, 'Tableta Gamma', { 'Acción': 'aprobar' })], ctxImp(al, b)), antes = JSON.stringify(lineas);
  const r = C.confirmarImportacion(v, ctxImp(al, b, { identidad: VERIF })); t('aprobar con identidad verificada crea una equivalencia activa', r.ok && al.activas().length === 1);
  const ap = C.aplicarEquivalencias(lineas, al.activas(), reglas), suma = x => [x.reduce((s, l) => s + l.unidades, 0), x.reduce((s, l) => s + l.venta, 0)];
  t('18 el SKU original se conserva en cada línea y la entrada no se modifica', JSON.stringify(lineas) === antes && ap.lineas.filter(l => l.equivalenciaId).every(l => l.skuOriginal === '8.2E+12' && l.sku === '8200000000035') && ap.lineas.filter(l => l.equivalenciaId).length === 2);
  t('19 consolidación sin duplicar ventas: mismas líneas, mismas unidades y mismo monto', ap.lineas.length === lineas.length && JSON.stringify(suma(ap.lineas)) === JSON.stringify(suma(lineas)));
  t('la consolidación es reproducible (misma entrada, misma salida)', JSON.stringify(C.aplicarEquivalencias(lineas, al.activas(), reglas)) === JSON.stringify(ap));
  t('un producto distinto con el mismo texto truncado NO se fusiona', ap.lineas.filter(l => l.skuOriginal === '8.2E+12' && l.producto !== 'Tableta Gamma').length === 0 && ap.lineas.filter(l => l.sku === '8.2E+12').length === 3);
  const rv = C.revertirLote(al, r.lote.id, { identidad: VERIF, ahora }); t('17 reversión: la equivalencia deja de estar activa y las ventas vuelven al estado original', rv.ok && al.activas().length === 0 && JSON.stringify(C.aplicarEquivalencias(lineas, al.activas(), reglas).lineas) === JSON.stringify(lineas));
  const e = [...al.s.equivalencias.values()][0]; t('la reversión conserva el registro y su historial (nada se borra)', e && e.estado === 'revertida' && e.historial.some(h => h.a === 'revertida') && al.s.lotes.get(r.lote.id).estado === 'revertido');
  t('no se puede revertir dos veces el mismo lote', !C.revertirLote(al, r.lote.id, { identidad: VERIF }).ok);
  t('21 auditoría: cada operación deja evento con autor, lote y número consecutivo', al.s.auditoria.length >= 3 && al.s.auditoria.every((x, i) => x.n === i + 1 && x.evento) && al.s.auditoria.some(x => x.evento === 'lote_revertido') && al.s.auditoria.some(x => x.evento === 'lote_aplicado' && x.autor && x.lote)); }
// transacciones
{ const al = almacen0(), b = bandeja(al), v = C.validarImportacion([filaBase(b, 'Tableta Gamma', { 'Acción': 'aprobar' }), filaBase(b, 'Producto sin ficha', { 'Acción': 'aprobar', 'SKU maestro': '8200000000011' })], ctxImp(al, b)), antes = al.snap();
  const r = C.confirmarImportacion(v, ctxImp(al, b, { identidad: VERIF, fallaEn: 1 })); t('si algo falla a mitad del lote, no queda ningún cambio (todo o nada)', !r.ok && al.snap() === antes, r.error); }
// archivos: CSV, SKU protegido, no depende del orden
{ const al = almacen0(), b = bandeja(al), filas = C.exportarFilas(b), csv = C.aCSV(filas), vuelta = C.leerCSV(csv);
  t('exportación: una fila por registro, ID estable y todas las columnas pedidas', filas.length === 5 && C.COLUMNAS_EXPORT.every(c => c in filas[0]) && new Set(filas.map(f => f['ID registro'])).size === 5);
  t('exportación: no depende del orden de entrada de las ventas', JSON.stringify(C.exportarFilas(C.construirBandeja(C.agruparAmbiguos(lineas.slice().reverse()), { reglas, almacen: al, catalogo }))) === JSON.stringify(filas));
  t('exportación: el SKU maestro sugerido sale protegido como texto para que Excel no lo convierta, y al leerlo vuelve igual', /="{2}8200000000035"{2}/.test(csv) && vuelta.find(f => f['Nombre original'] === 'Tableta Gamma')['SKU maestro sugerido'] === '8200000000035');
  t('exportación: lo bloqueado por Regulatorio sale sin sugerencia y con el aviso', filas.filter(f => /Bloqueado/.test(f['Comentarios'])).every(f => f['SKU maestro sugerido'] === ''));
  t('el CSV con comas, comillas y saltos de línea en los textos se lee de vuelta idéntico', (() => { const x = [{ 'ID registro': 'a', 'Acción': 'proponer', 'Comentarios': 'Dice "hola", y\nsigue' }]; const y = C.leerCSV(C.aCSV(x, ['ID registro', 'Acción', 'Comentarios'])); return y[0]['Comentarios'] === x[0]['Comentarios']; })());
  t('un archivo que Excel pasó a notación científica en el SKU maestro se rechaza (formato ambiguo)', (() => { const r = C.cargarCatalogo([{ 'SKU maestro': '8.2E+12', Nombre: 'X' }], {}); return r.errores.length === 1 && /ambiguo/.test(r.errores[0].error); })());
  t('catálogo: duplicados, vacíos, estados inválidos y columnas obligatorias se informan por fila', (() => { const r = C.cargarCatalogo([{ 'SKU maestro': '1234567890123', Nombre: 'A' }, { 'SKU maestro': '1234567890123', Nombre: 'B' }, { 'SKU maestro': '', Nombre: 'C' }, { 'SKU maestro': '1234567890124', Nombre: 'D', Estado: 'raro' }], {}); return r.errores.length === 3 && r.catalogo.items.size === 1 && C.cargarCatalogo([{ Nombre: 'A' }]).catalogo === null; })());
  t('catálogo: guarda versión, origen y fecha; no completa atributos que no vienen', catalogo.meta.version === 'v1' && catalogo.meta.origen === 'prueba.csv' && catalogo.items.get('8200000000042').marca === 'Delta' && catalogo.items.get('7501109930555').marca === ''); }
// 22 regresión del Calendario: calendario-sku.js copia idéntica
{ const crypto = require('crypto'), h = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); let ref = null; try { ref = require('child_process').execFileSync('git', ['show', '6bcbe98553e266c55154a6a24528dfe2d035c64f:herramientas/calendario-sku.js'], { cwd: RAIZ, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) {}
  if (ref) t('22 regresión del Calendario: calendario-sku.js es copia idéntica a la del PR #294 (no habrá conflicto al integrarlo)', crypto.createHash('sha256').update(ref).digest('hex') === h(path.join(RAIZ, 'herramientas/calendario-sku.js'))); else console.log('OMITIDA  22 (sin el commit del PR en este clon)');
  t('22 el módulo no cambia la clasificación de formatos del Calendario', CS.formatoSku('7.50108E+12').estado === 'ambiguo' && CS.formatoSku('0007501081234567').estado === 'equivalente' && CS.formatoSku('7501081234567.0').estado === 'equivalente'); }
// volumen y rendimiento
{ const N = 20000, lin = []; for (let i = 0; i < N; i++) lin.push(L('6.' + String(500 + (i % 400)).padStart(3, '0') + 'E+12', 'Producto ' + i, '2026-12-' + String(1 + i % 28).padStart(2, '0'), 1 + i % 5, 10 + i % 50));
  const cat = []; for (let i = 0; i < 5000; i++) cat.push({ 'SKU maestro': String(8200000000000 + i * 101), Nombre: 'Producto ' + i, Estado: 'Activo' });
  const t0 = Date.now(), rg = C.agruparAmbiguos(lin), c2 = C.cargarCatalogo(cat, {}).catalogo, al = C.crearAlmacen(), b = C.construirBandeja(rg, { reglas, almacen: al, catalogo: c2 }), ex = C.exportarFilas(b), csv = C.aCSV(ex), lec = C.leerCSV(csv), vp = C.validarImportacion(lec.map(f => Object.assign({}, f, { 'Acción': 'proponer' })), { reglas, catalogo: c2, almacen: al, bandeja: b }), ms = Date.now() - t0;
  t('volumen: 20 000 registros se agrupan, sugieren, exportan, leen y validan en menos de 15 s', rg.length === N && ex.length === N && lec.length === N && vp.resumen.total === N && ms < 15000, { ms });
  t('volumen: el archivo exportado y leído conserva todos los IDs', new Set(lec.map(f => f['ID registro'])).size === N); }
// ---- Correcciones de la revisión visual: columnas, estados, conteos y lotes sin cambios
{ const al = almacen0(), b = bandeja(al), ex = C.exportarFilas(b), csv = C.aCSV(ex), vuelta = C.leerCSV(csv);
  t('columnas: lo que se exporta es exactamente lo que el importador reconoce (sin «columnas extra» en un archivo recién exportado)', (() => { const v = C.validarImportacion(vuelta, ctxImp(al, b)); return v.estructura.ok && v.estructura.extras.length === 0; })());
  t('columnas: «SKU maestro» y «SKU maestro sugerido» existen por separado en la exportación y en el archivo leído', C.COLUMNAS_EXPORT.includes('SKU maestro') && C.COLUMNAS_EXPORT.includes('SKU maestro sugerido') && ex.every(f => f['SKU maestro'] === '') && 'SKU maestro' in vuelta[0]);
  t('columnas: las instrucciones aclaran que «sugerido» es informativo y que se llena «SKU maestro»', /sugerido.*solo informativos/.test(C.INSTRUCCIONES) && /escribe en «SKU maestro»/.test(C.INSTRUCCIONES));
  t('columnas: toda columna que lee el importador está en la lista oficial', ['ID registro', 'Acción', 'SKU maestro', 'SKU maestro sugerido', 'Marca', 'Presentación', 'Concentración', 'Contenido', 'Laboratorio'].every(c => C.COLUMNAS_EXPORT.includes(c)));
  const fila = { 'ID registro': b.filas.find(f => f.nombre === 'Tableta Gamma').id, 'Acción': 'proponer', 'SKU maestro': '', 'SKU maestro sugerido': '8200000000035' };
  const vf = C.validarImportacion([fila], ctxImp(al, b)); t('si «SKU maestro» está vacío se usa el sugerido y se avisa', vf.filas[0].estado === 'valida' && vf.filas[0].skuMaestro === '8200000000035' && /se usó «SKU maestro sugerido»/.test(vf.filas[0].avisos.join()));
  const vp = C.validarImportacion([Object.assign({}, fila, { 'SKU maestro': '8200000000011' })], ctxImp(al, b)); t('si «SKU maestro» trae un valor, manda sobre el sugerido', vp.filas[0].skuMaestro === '8200000000011' || vp.filas[0].estado === 'invalida'); }
// estados de la vista previa y conteos que se anticipan
{ const al = almacen0(), b = bandeja(al), iny = b.filas.find(f => f.nombre === 'Solución inyectable de prueba');
  const filas = [filaBase(b, 'Tableta Gamma'), filaBase(b, 'Producto sin ficha', { 'SKU maestro': '8200000000011' }), { 'ID registro': iny.id, 'Acción': 'proponer', 'SKU maestro': '8200000000035' }, filaBase(b, 'Jarabe Alfa 120 ml', { 'Acción': 'aprobar', 'SKU maestro': '8200000000011' }), filaBase(b, 'Producto sin ficha dos', { 'Acción': 'rechazar', 'SKU maestro': '' })];
  const v = C.validarImportacion(filas, ctxImp(al, b));
  t('estado: válida aplicable, inválida y bloqueada se distinguen; las decisiones quedan marcadas como «requiere identidad»', v.filas[0].estado === 'valida' && !v.filas[0].requiereIdentidad && v.filas[1].estado === 'invalida' && v.filas[2].estado === 'bloqueada' && v.filas[3].requiereIdentidad && v.filas[4].requiereIdentidad && v.resumen.requierenIdentidad >= 1, v.filas.map(f => [f.estado, f.requiereIdentidad]));
  t('motivos separados: lo regulatorio no se mezcla con la contradicción de nombre', v.filas[2].motivosRegulatorios.length >= 1 && v.filas[2].motivosRegulatorios.every(m => /Regulatorio/.test(m)) && !v.filas[2].motivosDatos.some(m => /Regulatorio/.test(m)) && v.filas[1].motivosDatos.some(m => /contradice nombre/.test(m)) && v.filas[1].motivosRegulatorios.length === 0);
  t('un nombre que contradice al maestro y un bloqueo regulatorio en la misma fila se listan en categorías distintas', (() => { const x = C.validarImportacion([{ 'ID registro': iny.id, 'Acción': 'proponer', 'SKU maestro': '8200000000011' }], ctxImp(al, b)).filas[0]; return x.estado === 'bloqueada' && x.motivosDatos.some(m => /contradice nombre/.test(m)) && x.motivosRegulatorios.some(m => /Regulatorio/.test(m)); })());
  t('los avisos nombran los campos con acento y espacios, no con claves internas', !/presentacion|concentracion/.test(v.filas.map(f => f.avisos.concat(f.errores).join()).join()) && /presentación/.test(C.validarImportacion([filaBase(b, 'Tableta Gamma', { 'Acción': 'aprobar' })], ctxImp(al, b)).filas[0].avisos.join()));
  const antes = al.snap(), sim = C.simularImportacion(v, ctxImp(al, b, { identidad: SINVERIF }));
  t('simulación: no cambia el almacén y anticipa los conteos', al.snap() === antes && sim.efectivo && sim.resumen.aplicadas === 1 && sim.resumen.requierenIdentidad === 2 && sim.resumen.invalidas === 1 && sim.resumen.bloqueadas === 1, sim);
  const real = C.confirmarImportacion(v, ctxImp(al, b, { identidad: SINVERIF }));
  t('los conteos anticipados son exactamente los que se aplican al confirmar', real.ok && real.resumen.aplicadas === sim.resumen.aplicadas && real.lote.aplicadas === sim.resumen.aplicadas && real.resumen.requierenIdentidad === sim.resumen.requierenIdentidad && JSON.stringify(real.detalle) === JSON.stringify(sim.detalle));
  const simV = C.simularImportacion(v, ctxImp(al, b, { identidad: VERIF }));
  t('con identidad verificada la simulación sí cuenta aprobar y rechazar; sin ella no', simV.resumen.requierenIdentidad === 0 && sim.resumen.requierenIdentidad === 2); }
// lotes sin cambios efectivos
{ const al = almacen0(), b = bandeja(al), v = C.validarImportacion([filaBase(b, 'Tableta Gamma')], ctxImp(al, b)), r1 = C.confirmarImportacion(v, ctxImp(al, b, { identidad: SINVERIF }));
  const b2 = bandeja(al), v2 = C.validarImportacion([filaBase(b2, 'Tableta Gamma')], ctxImp(al, b2)), antes = al.snap(), r2 = C.confirmarImportacion(v2, ctxImp(al, b2, { identidad: SINVERIF }));
  t('lote sin cambios: repetir lo ya registrado no crea lote ni auditoría', r1.ok && !r2.ok && r2.lote === null && al.s.lotes.size === 1 && al.snap() === antes && /No hay cambios/.test(r2.error));
  const al3 = almacen0(), b3 = bandeja(al3), v3 = C.validarImportacion([filaBase(b3, 'Tableta Gamma', { 'Acción': 'aprobar' }), filaBase(b3, 'Producto sin ficha', { 'Acción': 'rechazar', 'SKU maestro': '' })], ctxImp(al3, b3)), r3 = C.confirmarImportacion(v3, ctxImp(al3, b3, { identidad: SINVERIF }));
  t('lote sin cambios: solo decisiones sin identidad verificada → no se registra lote, nada aprobado ni rechazado', !r3.ok && al3.s.lotes.size === 0 && al3.s.equivalencias.size === 0 && al3.s.auditoria.length === 0 && r3.resumen.requierenIdentidad === 2 && r3.resumen.aplicadas === 0);
  const al4 = almacen0(), b4 = bandeja(al4), v4 = C.validarImportacion([filaBase(b4, 'Tableta Gamma', { 'Acción': 'dejar_pendiente' })], ctxImp(al4, b4)), r4 = C.confirmarImportacion(v4, ctxImp(al4, b4, { identidad: SINVERIF }));
  t('«dejar pendiente» no cambia ningún estado: no crea lote', !r4.ok && al4.s.lotes.size === 0 && r4.resumen.sinCambios === 1);
  const al5 = almacen0(), b5 = bandeja(al5), v5 = C.validarImportacion([filaBase(b5, 'Tableta Gamma'), filaBase(b5, 'Jarabe Alfa 120 ml', { 'Acción': 'aprobar', 'SKU maestro': '8200000000011' })], ctxImp(al5, b5)), r5 = C.confirmarImportacion(v5, ctxImp(al5, b5, { identidad: SINVERIF }));
  t('con al menos un cambio efectivo sí se registra el lote y las decisiones quedan como error «sin permiso»', r5.ok && al5.s.lotes.size === 1 && r5.lote.aplicadas === 1 && r5.lote.errores.some(e => e.estado === 'sin_permiso') && al5.activas().length === 0); }
// reportes descargables (errores de la vista previa y resultado del lote)
{ const al = almacen0(), b = bandeja(al), v = C.validarImportacion([filaBase(b, 'Tableta Gamma'), filaBase(b, 'Jarabe Alfa 120 ml', { 'Acción': 'aprobar', 'SKU maestro': '0082000000011' }), { 'ID registro': 'cr_noexiste', 'Acción': 'proponer', 'SKU maestro': '8200000000029' }], ctxImp(al, b));
  const snapV = JSON.stringify(v), rep = C.reporteErrores(v), csv = C.aCSV(rep.filas, rep.columnas);
  t('reporte de errores: solo lo que NO se aplicará (inválida o que requiere identidad), no las válidas', rep.filas.length === 2 && !rep.filas.some(f => f['Resultado'] === 'Válida') && JSON.stringify(v) === snapV);
  t('reporte de errores: cada fila trae fila del archivo, ID, resultado y motivo legible', rep.filas.every(f => f['Fila del archivo'] >= 2 && f['ID registro'] && f['Resultado'] && f['Motivo'] && !/undefined|\[object/.test(f['Motivo'])));
  t('reporte de errores: conserva los ceros iniciales del SKU maestro como texto (no lo convierte en número)', /0082000000011/.test(csv) && !/[,\r\n]82000000011[,\r\n]/.test(csv));
  t('reporte de errores: sin filas problemáticas el reporte queda vacío', C.reporteErrores(C.validarImportacion([filaBase(b, 'Tableta Gamma')], ctxImp(al, b))).filas.length === 0 && C.reporteErrores(null).filas.length === 0);
  const r = C.confirmarImportacion(v, ctxImp(al, b, { identidad: SINVERIF })), lote = r.lote, rl = C.reporteLote(lote);
  t('reporte del lote: una fila por cambio aplicado y una por fila no aplicada, con lote, autor y fecha', r.ok && rl.filas.length === lote.cambios.length + lote.errores.length && rl.filas.every(f => f['Lote'] === lote.id && f['Autor'] && f['Fecha']) && rl.filas.some(f => f['Tipo'] === 'Cambio aplicado' && f['A'] === 'propuesta') && rl.filas.some(f => f['Tipo'] === 'No aplicada' && f['Motivo']));
}
// validación por producto, propuestas en un paso y alerta de SKU normal con otro nombre
{ const al = almacen0(), b = bandeja(al), ve = n => C.validarRegistro(b.filas.find(f => f.nombre === n)).veredicto;
  t('validar producto: número y nombre coinciden con un solo candidato → sugerencia clara', ve('Tableta Gamma') === 'clara');
  t('validar producto: dos candidatos compatibles (mismo nombre, dos SKU) → dudosa, no clara', ve('Jarabe Alfa 120 ml') === 'dudosa' && /más de un candidato/.test(C.validarRegistro(b.filas.find(f => f.nombre === 'Jarabe Alfa 120 ml')).razones.join()));
  t('validar producto: sin producto del mismo nombre en el catálogo → sin candidato', ve('Producto sin ficha') === 'sin_candidato');
  t('validar producto: código compatible con un SKU excluido → bloqueada por Regulatorio, nunca clara', ve('Producto sin ficha dos') === 'bloqueada' && ve('Solución inyectable de prueba') === 'bloqueada');
  t('validar producto: sin catálogo no hay candidato', C.validarRegistro(C.construirBandeja(regs, { reglas, almacen: almacen0(), catalogo: null }).filas[0]).veredicto !== 'clara');
  const filas = C.filasPropuesta(b), ctx = { reglas, catalogo, almacen: al, bandeja: b, identidad: SINVERIF, origen: 'propuestas claras' };
  t('propuestas en un paso: solo las claras, con Acción = proponer y el SKU del catálogo', filas.length === 1 && filas[0]['Acción'] === 'proponer' && filas[0]['SKU maestro'] === '8200000000035' && filas[0]['ID registro'] === b.filas.find(f => f.nombre === 'Tableta Gamma').id);
  t('propuestas en un paso: pedir una que no es clara no genera filas', C.filasPropuesta(b, [b.filas.find(f => f.nombre === 'Jarabe Alfa 120 ml').id]).length === 0 && C.filasPropuesta(b, ['cr_inexistente']).length === 0);
  const v = C.validarImportacion(filas, ctx), antes = al.snap();
  t('propuestas en un paso: pasan por la misma validación y no cambian nada hasta confirmar', v.resumen.validas === 1 && v.resumen.invalidas === 0 && v.resumen.bloqueadas === 0 && al.snap() === antes);
  const r = C.confirmarImportacion(v, Object.assign({ confirmado: true }, ctx));
  const b2 = bandeja(al);
  t('propuestas en un paso: al confirmar queda una propuesta (no una corrección vigente)', r.ok && r.lote.aplicadas === 1 && b2.filas.find(f => f.nombre === 'Tableta Gamma').estado === 'en_revision');
  t('propuestas en un paso: repetirlas no duplica (ya tiene propuesta)', C.filasPropuesta(b2).length === 0 && C.validarRegistro(b2.filas.find(f => f.nombre === 'Tableta Gamma')).veredicto === 'ya_propuesta');
  const lin = lineas.concat([L('8200000000035', 'Tableta Otra Cosa', '2026-12-09', 1, 80), L('8200000000035', 'Tableta Otra Cosa', '2026-12-10', 2, 120)]), al2 = C.skuConOtroNombre(lin, catalogo);
  t('alerta de SKU normal con otro nombre: agrupa, suma y muestra ambos nombres', al2.length === 1 && al2[0].registros === 2 && al2[0].venta === 200 && al2[0].nombreVentas === 'Tableta Otra Cosa' && al2[0].nombreCatalogo === 'Tableta Gamma');
  t('alerta de SKU normal: no marca los que coinciden (incluido el cero inicial) ni los dañados, ni sin catálogo', C.skuConOtroNombre(lineas, catalogo).length === 0 && C.skuConOtroNombre(lin, null).length === 0);
}
console.log(`conciliacion-sku: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '')); process.exit(mal ? 1 : 0);
