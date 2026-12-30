// Configuración central del Calendario: valores acordados, validación, fuente única, pruebas de frontera de cada parámetro
// (inmediatamente debajo, igual y encima del umbral, con el valor inicial y con otro valor) e invariantes con la configuración en sus extremos.
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '../../..');
const CFG = require(RAIZ + '/herramientas/calendario-config.js'), CP = require(RAIZ + '/herramientas/calendario-copiar.js'), CX = require(RAIZ + '/herramientas/calendario-contexto.js'), CC = require(RAIZ + '/herramientas/calendario-calculo.js');
let ok = 0, mal = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x))); };
const con = (cfg, fn) => { try { CFG.usar(cfg); return fn(); } finally { CFG.restablecer(); } };   // la configuración siempre se restablece
const falla = fn => { try { fn(); return false; } catch (e) { return e.message; } };

// ---- Valores acordados y validación ----
t('valores iniciales acordados: 3 meses, 80 %, 20 %, 1.12×', CFG.valor('MESES_MIN_CON_VENTA') === 3 && CFG.valor('CONCENTRACION_COMPRA_PUNTUAL_PCT') === 80 && CFG.valor('CAIDA_UNIDADES_PRINCIPAL_PCT') === 20 && CFG.valor('INDICE_MIN_P2') === 1.12);
t('son exactamente cuatro parámetros', CFG.NOMBRES.length === 4 && JSON.stringify([...CFG.NOMBRES].sort()) === JSON.stringify(['CAIDA_UNIDADES_PRINCIPAL_PCT', 'CONCENTRACION_COMPRA_PUNTUAL_PCT', 'INDICE_MIN_P2', 'MESES_MIN_CON_VENTA']));
t('cada parámetro documenta qué controla, cómo se aplica, qué pasa al subir y bajar, módulos y quién lo valida', CFG.NOMBRES.every(n => { const d = CFG.PARAMETROS[n]; return ['controla', 'calculo', 'subir', 'bajar', 'unidad', 'valida'].every(k => typeof d[k] === 'string' && d[k].length > 5 || k === 'unidad' && d[k]) && Array.isArray(d.modulos) && d.modulos.length >= 1 && d.min < d.valor && d.valor <= d.max && d.valida === 'Comercial'; }));
t('la configuración está congelada: no se cambia desde fuera', (() => { try { CFG.PARAMETROS.INDICE_MIN_P2.valor = 9; } catch (e) {} try { CFG.PARAMETROS.INDICE_MIN_P2 = null; } catch (e) {} return CFG.PARAMETROS.INDICE_MIN_P2.valor === 1.12 && CFG.valor('INDICE_MIN_P2') === 1.12; })());
t('valores inválidos se rechazan con el nombre del parámetro (fuera de rango, no numérico, no entero, desconocido)', [
    [{ MESES_MIN_CON_VENTA: 0 }, 'MESES_MIN_CON_VENTA'], [{ MESES_MIN_CON_VENTA: 13 }, 'MESES_MIN_CON_VENTA'], [{ MESES_MIN_CON_VENTA: 2.5 }, 'MESES_MIN_CON_VENTA'], [{ MESES_MIN_CON_VENTA: '3' }, 'MESES_MIN_CON_VENTA'],
    [{ CONCENTRACION_COMPRA_PUNTUAL_PCT: 49.9 }, 'CONCENTRACION'], [{ CONCENTRACION_COMPRA_PUNTUAL_PCT: 100.1 }, 'CONCENTRACION'], [{ CONCENTRACION_COMPRA_PUNTUAL_PCT: NaN }, 'CONCENTRACION'],
    [{ CAIDA_UNIDADES_PRINCIPAL_PCT: 0 }, 'CAIDA'], [{ CAIDA_UNIDADES_PRINCIPAL_PCT: -20 }, 'CAIDA'], [{ CAIDA_UNIDADES_PRINCIPAL_PCT: 101 }, 'CAIDA'], [{ CAIDA_UNIDADES_PRINCIPAL_PCT: Infinity }, 'CAIDA'],
    [{ INDICE_MIN_P2: 0.99 }, 'INDICE_MIN_P2'], [{ INDICE_MIN_P2: 3.01 }, 'INDICE_MIN_P2'], [{ INDICE_MIN_P2: null }, 'INDICE_MIN_P2'], [{ NO_EXISTE: 1 }, 'desconocido']
].every(([cfg, nom]) => { const m = falla(() => CFG.usar(cfg)); CFG.restablecer(); return m && m.includes(nom); }));
t('todo o nada: si un valor es inválido, no cambia ninguno y siguen los valores iniciales', (() => { falla(() => CFG.usar({ MESES_MIN_CON_VENTA: 5, INDICE_MIN_P2: 0.5 })); const r = CFG.actual(); CFG.restablecer(); return JSON.stringify(r) === JSON.stringify(CFG.porDefecto()) && r.MESES_MIN_CON_VENTA === 3; })());
t('valor() de un parámetro desconocido falla (no devuelve undefined en silencio)', !!falla(() => CFG.valor('X')));
t('los extremos válidos se aceptan', [{ MESES_MIN_CON_VENTA: 1 }, { MESES_MIN_CON_VENTA: 12 }, { CONCENTRACION_COMPRA_PUNTUAL_PCT: 50 }, { CONCENTRACION_COMPRA_PUNTUAL_PCT: 100 }, { CAIDA_UNIDADES_PRINCIPAL_PCT: 1 }, { CAIDA_UNIDADES_PRINCIPAL_PCT: 100 }, { INDICE_MIN_P2: 1 }, { INDICE_MIN_P2: 3 }].every(c => !falla(() => CFG.usar(c)) && (CFG.restablecer(), true)));

// ---- Fuente única: nadie repite los valores ni conserva constantes viejas ----
const fuente = f => fs.readFileSync(path.join(RAIZ, 'herramientas', f), 'utf8');
const codigoSinComentarios = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const MODS = fs.readdirSync(path.join(RAIZ, 'herramientas')).filter(f => /^calendario-.*\.js$/.test(f) && f !== 'calendario-config.js');
t('ningún módulo conserva las constantes antiguas ni un valor duplicado de los cuatro parámetros', MODS.every(f => { const c = codigoSinComentarios(fuente(f)); return !/MESES_MIN_TIPICO|CAIDA_MAX|CONCENTRACION_MAX|IDX_SOBRE/.test(c) && !/idx\s*>=\s*1\.12|>\s*0\.8\b.*puntual|<=\s*-20\b|MESES_MIN\s*=\s*3/.test(c); }), MODS);
t('cada parámetro lo lee al menos un módulo del motor, con su nombre', CFG.NOMBRES.every(n => MODS.some(f => fuente(f).includes("CFG.valor('" + n + "')"))), CFG.NOMBRES);
t('cada módulo que lee la configuración la carga del mismo archivo', ['calendario-copiar.js', 'calendario-contexto.js'].every(f => fuente(f).includes("require('./calendario-config.js')") && fuente(f).includes('root.CalendarioConfig')));
t('Calendario.html carga calendario-config.js antes que copiar, contexto y parrilla', (() => { const h = fuente('Calendario.html').replace(/\?v=\d+/g, ''), i = h.indexOf('calendario-config.js'); return i > 0 && i < h.indexOf('calendario-contexto.js') && i < h.indexOf('calendario-copiar.js') && i < h.indexOf('calendario-parrilla.js'); })());
t('copiar y contexto usan el mismo objeto de configuración que este archivo de pruebas', CP.CONFIG === CFG && CX.CONFIG === CFG);
t('el umbral de pico del cálculo (0.12) y el valor inicial de P2 (1.12) son coherentes: P2 sin patrón no exige menos que un pico', Math.abs(CFG.porDefecto().INDICE_MIN_P2 - (1 + CC.UMBRAL_PICO)) < 1e-9);

// ---- Fronteras ----
const sm = (ym, n) => CP.sumaMes(ym, n);
const serie = (sku, vals) => vals.map((v, i) => ({ sku, producto: 'P', categoria: 'Nutrición', mes: sm('2025-01', i), venta: v * 100, unidades: v })).filter(x => x.unidades);
const evSerie = (vals, ref) => [...CP.evidencia(serie('S', vals), ref || '2026-01', '2026-12', '2025-01').values()][0];
const filaR = (e, extra) => Object.assign({ sku: 'S', producto: 'P', categoria: 'Nutrición', ideas: [], motivos: [], notas: [], origen: ['vendido'], nivel: e.nivel || 'bajo', tipo: 'banner', prio: 'P1', canalTema: '', objetivo: 'o', sel: true, ev: e }, extra || {});
const evMan = x => Object.assign({ sku: 'S', producto: 'P', venta: 5000, unidades: 50, previoVenta: 0, previoUnidades: 0, tipico: 100, razon: 5, mesesVentana: 12, mesesActivos: 6, pocaHistoria: false, concentracion: 0.5, nivel: 'validado' }, x);
// meses con venta: k meses de venta entre feb-2025 y dic-2025 (la ventana de enero-2026), más 30 unidades en enero-2026 sin venta en enero-2025
const kMeses = k => { const v = Array(24).fill(0); for (let i = 0; i < k; i++) v[1 + i] = 4; v[12] = 30; for (let i = 13; i < 24; i++) v[i] = 2; return v; };   // vigente: sigue vendiendo después
const A = r => CP.clasificar(r).codigos.includes('A');

// MESES_MIN_CON_VENTA
const mm = k => { const e = evSerie(kMeses(k)); return { poca: e.pocaHistoria, razon: e.razon, A: A(filaR(e)), activos: e.mesesActivos }; };
t('MESES_MIN_CON_VENTA = 3: con 2 meses es sin historia (sin repunte ni A); con 3 y con 4 ya hay mes típico', (() => { const a = mm(2), b = mm(3), c = mm(4); return a.activos === 2 && a.poca && a.razon === null && !a.A && b.activos === 3 && !b.poca && b.razon !== null && b.A && !c.poca && c.A; })());
t('MESES_MIN_CON_VENTA = 4 (otro valor): el límite se mueve: 3 meses ya no bastan, 4 sí', con({ MESES_MIN_CON_VENTA: 4 }, () => { const a = mm(3), b = mm(4); return a.poca && a.razon === null && !a.A && !b.poca && b.A; }));
t('MESES_MIN_CON_VENTA = 1: un solo mes con venta basta para tener mes típico; con 0 meses no', con({ MESES_MIN_CON_VENTA: 1 }, () => !mm(1).poca && mm(0).poca));
const evMeses = k => [...CP.evidencia(serie('S', [...Array(k).fill(4), ...Array(12 - k).fill(0), 30]), '2026-01', '2026-12', '2025-01').values()][0];
t('MESES_MIN_CON_VENTA = 12 (máximo): 11 meses con venta son pocos; 12 bastan', con({ MESES_MIN_CON_VENTA: 12 }, () => evMeses(11).pocaHistoria === true && evMeses(12).pocaHistoria === false && evMeses(12).mesesActivos === 12));
t('MESES_MIN_CON_VENTA: clasificar usa el valor vigente aunque la evidencia se haya calculado antes', (() => { const e = evSerie(kMeses(3)); const a = A(filaR(e)); const b = con({ MESES_MIN_CON_VENTA: 5 }, () => A(filaR(e))); return a && !b; })());

// CONCENTRACION_COMPRA_PUNTUAL_PCT (más de; igual no cuenta)
const cc = x => A(filaR(evMan({ concentracion: x })));
t('CONCENTRACION = 80 %: 79.99 % y 80 % siguen siendo demanda (A); 80.01 % es compra puntual (no A)', cc(0.7999) && cc(0.8) && !cc(0.800101));
t('CONCENTRACION = 80 %: con datos reales cuya concentración sale exactamente 0.8 (40 000 de 50 000) no es compra puntual', (() => { const fila = (mes, venta, unidades) => ({ sku: 'S', producto: 'P', categoria: 'Nutrición', mes, venta, unidades }), e = [...CP.evidencia([fila('2026-01', 40000, 40), fila('2025-06', 5000, 5), fila('2025-08', 5000, 5)], '2026-01', '2026-12', '2025-01').values()][0]; return e.concentracion === 0.8 && !(CP.clasificar(filaR(e)).falta.some(f => /Venta concentrada/.test(f))); })());
t('CONCENTRACION = 70 %: 69.99 % es demanda; 70 % lo sigue siendo; 70.01 % es compra puntual', con({ CONCENTRACION_COMPRA_PUNTUAL_PCT: 70 }, () => cc(0.6999) && cc(0.7) && !cc(0.700101) && !cc(0.75)));
t('CONCENTRACION = 100 % (máximo): ningún mes es compra puntual', con({ CONCENTRACION_COMPRA_PUNTUAL_PCT: 100 }, () => cc(0.99) && cc(1)));
t('CONCENTRACION: si vendió ese mismo mes el año anterior no es compra puntual aunque supere el umbral', A(filaR(evMan({ concentracion: 0.95, previoVenta: 300, previoUnidades: 3 }))));
t('CONCENTRACION: la compra puntual con unidades suficientes cae en D explicada, nunca en A+D', (() => { const c = CP.clasificar(filaR(evMan({ concentracion: 0.9 }))); return c.codigos.join('') === 'D' && /compra puntual/.test(c.texto) && c.falta.some(f => /Venta concentrada: este mes reúne 90 %/.test(f)); })());

// CAIDA_UNIDADES_PRINCIPAL_PCT (≤ −umbral restringe; −19.99 % no)
const caida = (u) => { const r = filaR(evMan({ unidades: u, previoUnidades: 100, venta: u * 100, previoVenta: 10000, razon: 1.5, concentracion: 0.2 })); return { cl: CP.clasificar(r), x: CP.exposicion(r, 'x') }; };
t('CAIDA = 20 %: con −19 % sigue principal; con −20 % (igual) y −21 % baja a secundaria y conserva A', (() => { const a = caida(81), b = caida(80), c = caida(79); return a.x.nivel === 'principal' && a.cl.caida === null && b.x.nivel === 'secundaria' && b.cl.caida === -20 && c.x.nivel === 'secundaria' && b.cl.codigos.includes('A') && c.cl.codigos.includes('A'); })());
t('CAIDA = 20 %: el crecimiento y la caída de 19.99 % nunca restringen', (() => { const a = caida(120), b = caida(80.01); return a.x.nivel === 'principal' && b.x.nivel === 'principal'; })());
t('CAIDA = 10 % (otro valor): −9 % principal; −10 % y −11 % secundaria', con({ CAIDA_UNIDADES_PRINCIPAL_PCT: 10 }, () => caida(91).x.nivel === 'principal' && caida(90).x.nivel === 'secundaria' && caida(89).x.nivel === 'secundaria'));
t('CAIDA = 100 % (máximo): una caída de −95 % ya no restringe (solo una caída total lo haría, y con menos de 5 unidades no aplica)', con({ CAIDA_UNIDADES_PRINCIPAL_PCT: 100 }, () => caida(5).x.nivel === 'principal' && caida(5).cl.caida === null));
t('CAIDA: sin base el año anterior (menos de 5 unidades) no hay restricción por caída', (() => { const r = filaR(evMan({ unidades: 6, previoUnidades: 4, venta: 600, previoVenta: 1000, razon: 1.5, concentracion: 0.2 })); return CP.clasificar(r).caida === null; })());

// INDICE_MIN_P2 (≥ umbral)
const p2 = (idx, conf) => CX.prioridadTema({ certeza: 'general', categorias: ['Respiratorios'] }, () => ({ idx, n: 1, confianza: conf || 'baja', tipo: null, relevante: true })).p;
t('INDICE_MIN_P2 = 1.12: 1.1199 es P3; 1.12 (igual) y 1.1201 son P2', p2(1.1199) === 'P3' && p2(1.12) === 'P2' && p2(1.1201) === 'P2');
t('INDICE_MIN_P2 = 1.5 (otro valor): 1.49 es P3; 1.5 y 1.51 son P2', con({ INDICE_MIN_P2: 1.5 }, () => p2(1.49) === 'P3' && p2(1.5) === 'P2' && p2(1.51) === 'P2'));
t('INDICE_MIN_P2 = 1 (mínimo): 0.999 es P3; 1.00 ya es P2', con({ INDICE_MIN_P2: 1 }, () => p2(0.999) === 'P3' && p2(1) === 'P2'));
t('INDICE_MIN_P2 = 3 (máximo): 2.99 es P3; 3 es P2', con({ INDICE_MIN_P2: 3 }, () => p2(2.99) === 'P3' && p2(3) === 'P2'));
t('INDICE_MIN_P2 no cambia P1: un pico confirmado en categoría relevante es P1 con cualquier valor', [1, 1.12, 2, 3].every(v => con({ INDICE_MIN_P2: v }, () => CX.prioridadTema({ certeza: 'general', categorias: ['Respiratorios'] }, () => ({ idx: 1.3, n: 2, confianza: 'media', tipo: 'pico', relevante: true })).p === 'P1')));
t('INDICE_MIN_P2: el texto de P3 cita el umbral vigente, no uno fijo', (() => { const w = con({ INDICE_MIN_P2: 1.5 }, () => CX.prioridadTema({ certeza: 'general', categorias: ['Respiratorios'] }, () => ({ idx: 1.3, n: 1, confianza: 'baja', tipo: null, relevante: true })).why); return /1\.50×/.test(w) && !/1\.12×/.test(w); })());
t('INDICE_MIN_P2: la prioridad con un solo año de datos no puede ser P1 con ningún valor', [1, 1.12, 3].every(v => con({ INDICE_MIN_P2: v }, () => CX.prioridadTema({ certeza: 'verificado', categorias: ['Respiratorios'] }, () => ({ idx: 2.9, n: 1, confianza: 'una', tipo: null, relevante: true })).p !== 'P1')));

// ---- Invariantes: ninguna combinación válida de la configuración genera recomendaciones inválidas ----
let sd = 777; const R = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; }, pick = a => a[Math.floor(R() * a.length)];
const num = () => pick([null, 0, 0, 1, 3, 5, 8, 40, 400, 12000]);
const EXT = { MESES_MIN_CON_VENTA: [1, 3, 12], CONCENTRACION_COMPRA_PUNTUAL_PCT: [50, 80, 100], CAIDA_UNIDADES_PRINCIPAL_PCT: [1, 20, 100], INDICE_MIN_P2: [1, 1.12, 3] };
const combos = []; EXT.MESES_MIN_CON_VENTA.forEach(a => EXT.CONCENTRACION_COMPRA_PUNTUAL_PCT.forEach(b => EXT.CAIDA_UNIDADES_PRINCIPAL_PCT.forEach(c => EXT.INDICE_MIN_P2.forEach(d => combos.push({ MESES_MIN_CON_VENTA: a, CONCENTRACION_COMPRA_PUNTUAL_PCT: b, CAIDA_UNIDADES_PRINCIPAL_PCT: c, INDICE_MIN_P2: d })))));
let fallo = '';
combos.forEach(cfg => con(cfg, () => {
    for (let i = 0; i < 120 && !fallo; i++) {
        const ev = R() < 0.1 ? null : { venta: num(), unidades: num(), previoVenta: num(), previoUnidades: num(), tipico: num(), razon: pick([null, 0.5, 1.4, 3]), mesesVentana: pick([0, 5, 12]), mesesActivos: pick([0, 2, 3, 6, 12]), concentracion: pick([null, 0.3, 0.8, 0.9, 1]), nivel: pick(['validado', 'bajo', 'sinmes', 'inactivo']) };
        const r = { sku: pick(['', 'S1']), producto: 'P' + i, categoria: pick(['Respiratorios', 'Bienestar Sexual', 'Dermocosméticos']), ideas: pick([[], ['i']]), motivos: [], notas: [], origen: pick([[], ['vendido'], ['probar'], ['catalogo']]), nivel: pick(['validado', 'bajo', 'sinmes', 'inactivo', 'ausente']), tipo: pick(['banner', 'oferta', '']), prio: pick(['P1', 'P2', 'P3']), canalTema: pick(['', 'validar']), objetivo: 'o', sel: true, ev };
        let c, x, rg, fila; try { c = CP.clasificar(r); x = CP.exposicion(r, 'x'); rg = CP.regulatorioDe(r); fila = CP.paraExcel([r], '2026-01').split('\n')[1].split('\t'); } catch (e) { fallo = 'excepción ' + e.message + ' ' + JSON.stringify(cfg); return; }
        const mal = m => { fallo = m + ' ' + JSON.stringify(cfg) + ' ' + JSON.stringify(r); };
        if (c.codigos.includes('D') && c.codigos.some(k => k !== 'D')) mal('D con otra clase');
        else if (x.nivel === 'principal' && !(c.codigos.includes('A') || c.codigos.includes('B'))) mal('principal sin A/B');
        else if (x.nivel === 'principal' && (r.prio !== 'P1' || r.tipo !== 'banner' || rg.estatus !== 'Pendiente de revisión' || c.caida !== null || !(ev && ev.unidades >= 5))) mal('principal con prioridad, regulación, caída o base inválida');
        else if (r.tipo === 'oferta' && x.nivel !== 'ninguna') mal('oferta con exposición');
        else if (c.codigos.includes('B') && !(ev && ev.previoUnidades >= 5 && ev.unidades >= 5 && ev.previoVenta > 0)) mal('B sin base');
        else if (c.insuficiente && c.codigos.length) mal('insuficiente con códigos');
        else if (c.caida !== null && x.nivel === 'principal') mal('caída fuerte con espacio principal');
        else if (fila.length !== 36 || fila.some(v => /NaN|undefined|Infinity|null/.test(v))) mal('Excel corrupto');
        const pr = CX.prioridadTema({ certeza: pick(['verificado', 'general', 'hipotesis']), categorias: ['Respiratorios'] }, () => R() < 0.2 ? null : { idx: 0.5 + R() * 2.5, n: pick([1, 2, 3]), confianza: pick(['una', 'baja', 'media', 'alta']), tipo: pick([null, 'pico', 'valle']), relevante: R() < 0.5 });
        if (!['P1', 'P2', 'P3'].includes(pr.p) || !pr.why) mal('prioridad inválida');
    }
}));
t('invariantes con 81 combinaciones de configuración (extremos válidos) × 120 casos: sin D con A/B/C, sin principal inválido, sin B sin base, sin caída con principal, sin oferta expuesta, sin Excel corrupto, prioridades válidas', fallo === '', fallo.slice(0, 400));
t('P1 exige pico confirmado y categoría relevante con cualquier configuración', combos.every(cfg => con(cfg, () => { for (let i = 0; i < 60; i++) { const cel = { idx: 0.5 + R() * 2.5, n: pick([1, 2, 3]), confianza: pick(['una', 'baja', 'media', 'alta']), tipo: pick([null, 'pico']), relevante: pick([true, false, null]) }; const p = CX.prioridadTema({ certeza: 'general', categorias: ['Respiratorios'] }, () => cel).p; if (p === 'P1' && !(cel.tipo === 'pico' && cel.relevante === true)) return false; } return true; })));
t('la configuración se restablece sola después de cada prueba', JSON.stringify(CFG.actual()) === JSON.stringify(CFG.porDefecto()));

// ---- El documento maestro describe los cuatro parámetros ----
const doc = fs.readFileSync(path.join(RAIZ, 'docs/AOGD/calendario_maestro_2027.md'), 'utf8');
t('el documento maestro nombra cada parámetro con su valor inicial', CFG.NOMBRES.every(n => doc.includes('`' + n + '`') && new RegExp('`' + n + '`[^\\n]*\\|\\s*' + String(CFG.PARAMETROS[n].valor).replace('.', '\\.') + '\\s*\\|').test(doc)), CFG.NOMBRES);
console.log('calendario-config: ' + ok + ' OK' + (mal ? ', ' + mal + ' FALLAN' : '')); process.exit(mal ? 1 : 0);
