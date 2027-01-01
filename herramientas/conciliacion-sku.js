/* Centro de conciliación de SKU · lógica pura (sin pantalla, sin red, sin base de datos).
   Qué resuelve: los SKU «ambiguos» (p. ej. notación científica 7.50108E+12, donde Excel ya borró dígitos) no pueden unirse al historial por texto.
   Aquí se prepara su conciliación contra un catálogo maestro que importa Comercial, SIN modificar nunca las ventas originales:
   - La unidad de conciliación es (SKU original tal cual + nombre normalizado): el mismo texto truncado puede cubrir varios productos.
   - Las sugerencias (compatibilidad numérica + nombre) NUNCA se aplican solas. Lo que no se identifica sin duda queda pendiente.
   - Las exclusiones regulatorias prevalecen sobre cualquier equivalencia. Un ambiguo compatible con un SKU excluido queda bloqueado y pendiente de Regulatorio.
   - Decidir (aprobar o rechazar una equivalencia) exige una identidad VERIFICADA. Hoy no existe: el módulo lo rechaza hasta que se conecte un verificador real.
   - Lotes de importación auditables y reversibles; la reversión conserva el historial. Persistencia: interfaz «Almacen» (aquí en memoria; la propuesta para Supabase está en docs/AOGD/conciliacion_sku.md y NO está aplicada).
   Depende de calendario-sku.js (formato del SKU). Las listas de exclusión se reciben por parámetro (la vigente es calendario-contexto.js: EXCLUIR_SKU y EXCLUIR_PATRONES). */
(function (root) {
    'use strict';
    const CS = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./calendario-sku.js') : root.CalendarioSku;
    const ESTADOS = ['pendiente', 'en_revision', 'corregido', 'rechazado', 'conflicto', 'pendiente_regulatorio'];
    const ACCIONES = ['proponer', 'aprobar', 'rechazar', 'dejar_pendiente'];
    const ACCIONES_DECISION = ['aprobar', 'rechazar'];
    const CAMPOS = ['marca', 'presentacion', 'concentracion', 'contenido', 'laboratorio'];
    const COLUMNAS_CATALOGO = ['SKU maestro', 'Nombre', 'Marca', 'Presentación', 'Concentración', 'Contenido', 'Laboratorio', 'Estado'];
    const COLUMNAS_EXPORT = ['ID registro', 'SKU original', 'Nombre original', 'Marca', 'Presentación', 'Concentración', 'Contenido', 'Laboratorio', 'SKU maestro sugerido', 'Nombre maestro sugerido', 'SKU maestro', 'Acción', 'Estado', 'Comentarios', 'Instrucciones'];
    const ETQ_CAMPO = { nombre: 'nombre', marca: 'marca', presentacion: 'presentación', concentracion: 'concentración', contenido: 'contenido', laboratorio: 'laboratorio' };
    const nombresCampos = (det, valor) => Object.keys(det).filter(k => det[k] === valor).map(k => ETQ_CAMPO[k] || k);
    const INSTRUCCIONES = '«SKU maestro sugerido» y «Nombre maestro sugerido» son solo informativos: los calcula el sistema y no se aplican solos. Para proponer o aprobar, escribe en «SKU maestro» un código del catálogo vigente (si lo dejas vacío se usa el sugerido). Llena «Acción» con proponer, aprobar, rechazar o dejar_pendiente. No cambies «ID registro». Aprobar y rechazar requieren identidad verificada.';

    const sinAcento = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const normalizarNombre = s => sinAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const norm = s => normalizarNombre(s);
    // Resumen estable de 64 bits en texto (FNV-1a doble). No es criptográfico: identifica registros, no protege nada.
    function huella(txt) { let a = 0x811c9dc5, b = 0x01000193 ^ 0xdeadbeef; for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x85ebca6b) >>> 0; b = (b ^ (b >>> 13)) >>> 0; } return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0'); }
    const idRegistro = (skuOriginal, nombre) => 'cr_' + huella(String(skuOriginal == null ? '' : skuOriginal).trim() + '|' + norm(nombre));

    /* ---------- compatibilidad numérica de un SKU científico con un SKU completo (sin pasar por números de JavaScript) ---------- */
    function mantisaExp(txt) { const m = /^([+-]?)(\d*)\.?(\d*)[eE]([+-]?\d+)$/.exec(String(txt).trim()); if (!m || m[1] === '-') return null; const digitos = (m[2] + m[3]).replace(/^0+/, ''); if (!digitos) return null; const exp = Number(m[4]) + m[2].replace(/^0+/, '').length - 1; return { digitos, exp }; }
    function sumaUno(d) { const a = d.split(''); let i = a.length - 1; while (i >= 0) { if (a[i] === '9') { a[i] = '0'; i--; } else { a[i] = String(Number(a[i]) + 1); break; } } return i < 0 ? { d: '1' + a.join(''), acarreo: true } : { d: a.join(''), acarreo: false }; }
    /* ¿El texto científico es el redondeo (o el truncado) de este SKU completo? Se acepta ambos porque las hojas de cálculo no son uniformes. */
    function compatibleCientifica(textoCientifico, skuCompleto) {
        const me = mantisaExp(textoCientifico), s = String(skuCompleto == null ? '' : skuCompleto).trim().replace(/^0+(?=.)/, '');
        if (!me || !/^\d+$/.test(s) || s.length < 2) return false;
        const n = me.digitos.replace(/0+$/, '').length || 1, nn = Math.max(n, me.digitos.length);
        if (s.length - 1 !== me.exp && s.length !== me.exp) return false;
        const cand = new Set(); const corte = nn; const cabeza = s.slice(0, corte).padEnd(corte, '0');
        cand.add(cabeza + '|' + (s.length - 1));
        if (s.length > corte) { const r = s[corte] >= '5' ? sumaUno(cabeza) : { d: cabeza, acarreo: false }; cand.add(r.d.slice(0, corte).padEnd(corte, '0') + '|' + (s.length - 1 + (r.acarreo ? 1 : 0))); }
        return cand.has(me.digitos.padEnd(corte, '0') + '|' + me.exp);
    }

    /* ---------- agrupar las líneas de venta en registros de conciliación (solo los SKU ambiguos) ---------- */
    function agruparAmbiguos(lineas) {
        const m = new Map();
        for (const l of lineas || []) {
            const f = CS.formatoSku(l.sku); if (f.estado !== 'ambiguo') continue;
            const original = String(l.sku).trim(), id = idRegistro(original, l.producto);
            let r = m.get(id); if (!r) { r = { id, skuOriginal: original, nombre: String(l.producto || '').trim(), nombreNorm: norm(l.producto), categoria: l.categoria || '', motivo: f.motivo, tipo: /científica/.test(f.motivo) ? 'cientifica' : 'otro', unidades: 0, venta: 0, registros: 0, meses: new Set(), primera: null, ultima: null }; m.set(id, r); }
            r.unidades += Number(l.unidades) || 0; r.venta += Number(l.venta) || 0; r.registros++; const f8 = String(l.fecha || '').slice(0, 10); if (f8) { r.meses.add(f8.slice(0, 7)); if (!r.primera || f8 < r.primera) r.primera = f8; if (!r.ultima || f8 > r.ultima) r.ultima = f8; }
        }
        return [...m.values()].map(r => Object.assign(r, { meses: [...r.meses].sort() })).sort((a, b) => a.id < b.id ? -1 : 1);
    }

    /* ---------- protección regulatoria ---------- */
    const claveExcl = x => CS.claveSku(typeof x === 'string' ? x : x.sku);
    function crearReglas(excluidos, patrones) { const set = new Map((excluidos || []).map(x => [claveExcl(x), (x && x.motivo) || 'SKU excluido'])); return { set, lista: [...set.keys()], patrones: patrones || [] }; }
    /* → { bloqueado, tipo: 'excluido' | 'posible_excluido' | 'patron' | '', motivo, skus } */
    function evaluarRegulatorio(registro, reglas) {
        const clave = CS.claveSku(registro.skuOriginal);
        if (reglas.set.has(clave)) return { bloqueado: true, tipo: 'excluido', motivo: reglas.set.get(clave), skus: [clave] };
        if (registro.tipo === 'cientifica') { const c = reglas.lista.filter(s => compatibleCientifica(registro.skuOriginal, s)); if (c.length) return { bloqueado: true, tipo: 'posible_excluido', motivo: 'El código truncado es compatible con un SKU excluido por Regulatorio: no se puede descartar que sea ese producto', skus: c }; }
        const n = norm(registro.nombre), p = reglas.patrones.find(x => x.re && x.re.test(n));
        if (p) return { bloqueado: true, tipo: 'patron', motivo: p.motivo || 'El nombre coincide con un patrón de exclusión: confirmar con Regulatorio', skus: [] };
        return { bloqueado: false, tipo: '', motivo: '', skus: [] };
    }
    const esMaestroExcluido = (skuMaestro, reglas) => reglas.set.has(CS.claveSku(skuMaestro));

    /* ---------- catálogo maestro ---------- */
    function cargarCatalogo(filas, meta) {
        const errores = [], items = new Map(), ayuda = (f, c) => String(f[c] == null ? '' : f[c]).trim();
        const cols = filas.length ? Object.keys(filas[0]) : [], faltan = COLUMNAS_CATALOGO.filter(c => !cols.includes(c)).filter(c => ['SKU maestro', 'Nombre'].includes(c));
        if (faltan.length) return { catalogo: null, errores: [{ fila: 0, error: 'Faltan columnas obligatorias: ' + faltan.join(', ') }], meta: null };
        filas.forEach((f, i) => {
            const n = i + 2, sku = ayuda(f, 'SKU maestro'), nombre = ayuda(f, 'Nombre'), est = ayuda(f, 'Estado').toLowerCase(), fm = CS.formatoSku(sku);
            if (!sku) return errores.push({ fila: n, error: 'SKU maestro vacío' });
            if (fm.estado === 'ambiguo') return errores.push({ fila: n, sku, error: 'SKU maestro en formato ambiguo (' + fm.motivo + '): corrige el archivo' });
            if (!nombre) return errores.push({ fila: n, sku, error: 'Nombre vacío' });
            if (est && !['activo', 'inactivo'].includes(est)) return errores.push({ fila: n, sku, error: 'Estado no reconocido: ' + est + ' (activo o inactivo)' });
            if (items.has(fm.clave)) return errores.push({ fila: n, sku, error: 'SKU maestro duplicado en el archivo' });
            const it = { sku: fm.clave, nombre, nombreNorm: norm(nombre), estado: est || 'activo' }; CAMPOS.forEach((c, k) => { const col = ['Marca', 'Presentación', 'Concentración', 'Contenido', 'Laboratorio'][k]; it[c] = ayuda(f, col); }); items.set(fm.clave, it);
        });
        const porNombre = new Map(); for (const it of items.values()) { if (!porNombre.has(it.nombreNorm)) porNombre.set(it.nombreNorm, []); porNombre.get(it.nombreNorm).push(it); }
        const m = Object.assign({ version: '', origen: '', fecha: '' }, meta || {}, { filas: items.size });
        return { catalogo: { items, porNombre, meta: m, lista: [...items.values()] }, errores, meta: m };
    }

    /* ---------- cotejo de atributos ---------- */
    function cotejar(a, b) {
        const det = {}; let contradicciones = 0, coinciden = 0, sinDato = 0;
        for (const c of ['nombre'].concat(CAMPOS)) { const x = norm(a && a[c]), y = norm(b && b[c]); if (!x || !y) { det[c] = 'sin_dato'; sinDato++; } else if (x === y) { det[c] = 'coincide'; coinciden++; } else { det[c] = 'contradice'; contradicciones++; } }
        return { estado: contradicciones ? 'contradiccion' : sinDato ? 'insuficiente' : 'suficiente', contradicciones, coinciden, sinDato, detalle: det };
    }
    function sugerir(registro, catalogo) {
        if (!catalogo) return { candidatos: [], unica: false };
        const mismos = catalogo.porNombre.get(registro.nombreNorm) || [], out = [];
        for (const it of mismos) { if (it.estado === 'inactivo') continue; const num = registro.tipo === 'cientifica' && compatibleCientifica(registro.skuOriginal, it.sku); out.push({ skuMaestro: it.sku, nombre: it.nombre, base: num ? 'numero+nombre' : 'solo_nombre', cotejo: cotejar({ nombre: registro.nombre }, it) }); }
        const fuertes = out.filter(c => c.base === 'numero+nombre');
        out.sort((x, y) => (x.base === y.base ? 0 : x.base === 'numero+nombre' ? -1 : 1) || (x.skuMaestro < y.skuMaestro ? -1 : 1));
        return { candidatos: out, unica: fuertes.length === 1, aplicadaAuto: false };   // nunca se aplica sola
    }

    /* ---------- almacén de equivalencias (interfaz; esta versión vive en memoria) ---------- */
    function crearAlmacen(inicial) {
        const s = { equivalencias: new Map(), lotes: new Map(), auditoria: [], seq: 0 };
        if (inicial) { for (const e of inicial.equivalencias || []) s.equivalencias.set(e.id, JSON.parse(JSON.stringify(e))); for (const l of inicial.lotes || []) s.lotes.set(l.id, JSON.parse(JSON.stringify(l))); s.auditoria = JSON.parse(JSON.stringify(inicial.auditoria || [])); s.seq = inicial.seq || 0; }
        const snap = () => JSON.stringify({ equivalencias: [...s.equivalencias.values()], lotes: [...s.lotes.values()], auditoria: s.auditoria, seq: s.seq });
        const restaurar = txt => { const d = JSON.parse(txt); s.equivalencias = new Map(d.equivalencias.map(e => [e.id, e])); s.lotes = new Map(d.lotes.map(l => [l.id, l])); s.auditoria = d.auditoria; s.seq = d.seq; };
        const aud = (evento, datos) => { s.seq++; s.auditoria.push(Object.assign({ n: s.seq, evento }, datos)); };
        return { s, snap, restaurar, aud, activas: () => [...s.equivalencias.values()].filter(e => e.estado === 'activa'), porRegistro: id => [...s.equivalencias.values()].filter(e => e.registroId === id), exportar: () => JSON.parse(snap()) };
    }
    const etiquetaIdentidad = id => id && id.verificada ? { nombre: id.nombre, verificada: true, etiqueta: id.nombre } : { nombre: id && id.nombre ? String(id.nombre) : '', verificada: false, etiqueta: (id && id.nombre ? id.nombre + ' ' : '') + '(no verificado)' };
    const puedeDecidir = (identidad, permiso) => !!(identidad && identidad.verificada === true && identidad.permisos && identidad.permisos.includes(permiso || 'conciliar'));

    /* ---------- bandeja ---------- */
    function construirBandeja(registros, ctx) {
        const reglas = ctx.reglas, almacen = ctx.almacen, catalogo = ctx.catalogo, estados = ctx.estados || {};
        const filas = registros.map(r => {
            const reg = evaluarRegulatorio(r, reglas), eqs = almacen ? almacen.porRegistro(r.id) : [], activa = eqs.find(e => e.estado === 'activa');
            const sug = catalogo ? sugerir(r, catalogo) : { candidatos: [], unica: false };
            let estado = estados[r.id] || 'pendiente';
            if (activa) estado = 'corregido'; else if (reg.bloqueado) estado = 'pendiente_regulatorio'; else if (eqs.some(e => e.estado === 'rechazada')) estado = 'rechazado';
            else if (eqs.filter(e => e.estado === 'propuesta').map(e => e.skuMaestro).filter((v, i, a) => a.indexOf(v) === i).length > 1) estado = 'conflicto';
            else if (eqs.some(e => e.estado === 'propuesta')) estado = 'en_revision';
            return Object.assign({}, r, { estado, regulatorio: reg, sugerencias: sug, equivalencia: activa || null, propuestas: eqs.filter(e => e.estado === 'propuesta') });
        });
        const total = {}; ESTADOS.forEach(e => total[e] = 0); filas.forEach(f => total[f.estado]++);
        return { filas, resumen: Object.assign({ total: filas.length }, total) };
    }
    function filtrarBandeja(filas, f) {
        f = f || {}; const q = norm(f.texto || '');
        return filas.filter(r => (!f.estado || r.estado === f.estado) && (!f.categoria || r.categoria === f.categoria) && (!q || norm(r.nombre).includes(q) || norm(r.skuOriginal).includes(q) || r.id.includes(q)) && (!f.soloBloqueados || r.regulatorio.bloqueado));
    }

    /* ---------- exportación / lectura de archivos (CSV con SKU protegido como texto) ---------- */
    const protegeTexto = v => (/^\d{9,}$/.test(String(v)) ? '="' + v + '"' : String(v == null ? '' : v));
    const quitaProteccion = v => { const t = String(v == null ? '' : v).trim(); const m = /^="(.*)"$/.exec(t); return m ? m[1] : t.replace(/^'(?=\d)/, ''); };
    function exportarFilas(bandeja, comentarios) {
        const ord = bandeja.filas.slice().sort((a, b) => a.id < b.id ? -1 : 1);
        return ord.map(f => { const c = f.sugerencias.candidatos[0]; return { 'ID registro': f.id, 'SKU original': f.skuOriginal, 'Nombre original': f.nombre, 'Marca': '', 'Presentación': '', 'Concentración': '', 'Contenido': '', 'Laboratorio': '', 'SKU maestro sugerido': c && !f.regulatorio.bloqueado ? c.skuMaestro : '', 'Nombre maestro sugerido': c && !f.regulatorio.bloqueado ? c.nombre : '', 'SKU maestro': '', 'Acción': '', 'Estado': f.estado, 'Comentarios': (comentarios && comentarios[f.id]) || (f.regulatorio.bloqueado ? 'Bloqueado: ' + f.regulatorio.motivo : ''), 'Instrucciones': INSTRUCCIONES }; });
    }
    const celda = v => { const t = protegeTexto(v); return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const aCSV = (filas, columnas) => '\ufeff' + [(columnas || COLUMNAS_EXPORT).join(',')].concat(filas.map(f => (columnas || COLUMNAS_EXPORT).map(c => celda(f[c])).join(','))).join('\r\n') + '\r\n';
    function leerCSV(texto) {
        const t = String(texto).replace(/^\ufeff/, ''), filas = []; let fila = [], cel = '', q = false;
        for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { cel += '"'; i++; } else if (c === '"') q = false; else cel += c; } else if (c === '"' && cel === '') q = true; else if (c === ',') { fila.push(cel); cel = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; fila.push(cel); cel = ''; if (fila.some(x => x !== '')) filas.push(fila); fila = []; } else cel += c; }
        if (cel !== '' || fila.length) { fila.push(cel); if (fila.some(x => x !== '')) filas.push(fila); }
        if (!filas.length) return [];
        const enc = filas[0].map(x => x.trim()); return filas.slice(1).map(r => { const o = {}; enc.forEach((c, i) => { o[c] = quitaProteccion(r[i] == null ? '' : r[i]); }); return o; });
    }

    /* ---------- importación masiva: validar → vista previa → confirmar ---------- */
    function validarImportacion(filas, ctx) {
        const reglas = ctx.reglas, catalogo = ctx.catalogo, almacen = ctx.almacen, porId = new Map(ctx.bandeja.filas.map(f => [f.id, f]));
        const obligatorias = ['ID registro', 'Acción'], cols = filas.length ? Object.keys(filas[0]) : [], faltantes = obligatorias.filter(c => !cols.includes(c));
        const extras = cols.filter(c => !COLUMNAS_EXPORT.includes(c));
        if (faltantes.length) return { estructura: { ok: false, faltantes, extras }, filas: [], resumen: { total: 0, validas: 0, invalidas: 0, bloqueadas: 0 }, aplicable: false };
        const vistos = new Map(); filas.forEach((f, i) => { const k = String(f['ID registro'] || '').trim(); if (k) vistos.set(k, (vistos.get(k) || []).concat(i)); });
        const res = filas.map((f, i) => {
            const id = String(f['ID registro'] || '').trim(), acc = String(f['Acción'] || '').trim().toLowerCase(), propio = quitaProteccion(f['SKU maestro'] || ''), sugeridoArchivo = quitaProteccion(f['SKU maestro sugerido'] || ''), maestro = CS.claveSku(propio || sugeridoArchivo), errores = [], regulatorio = [], avisos = [];
            const out = { fila: i + 2, id, accion: acc, skuMaestro: maestro, skuMaestroTexto: propio || sugeridoArchivo, estado: 'valida', errores, motivosDatos: errores, motivosRegulatorios: regulatorio, avisos, requiereIdentidad: false };
            if (!propio && sugeridoArchivo && ['proponer', 'aprobar'].includes(acc)) avisos.push('«SKU maestro» estaba vacío: se usó «SKU maestro sugerido»');
            if (!id) errores.push('Falta el ID de registro'); else if (!porId.has(id)) errores.push('El ID de registro no existe en la bandeja');
            if (!acc) errores.push('Falta la acción'); else if (!ACCIONES.includes(acc)) errores.push('Acción no reconocida: ' + acc);
            if (id && vistos.get(id).length > 1) errores.push('ID duplicado en el archivo (filas ' + vistos.get(id).map(x => x + 2).join(', ') + ')');
            const reg = porId.get(id);
            if (reg) {
                if (['proponer', 'aprobar'].includes(acc)) {
                    if (!maestro) errores.push('Falta el SKU maestro');
                    else if (!catalogo) errores.push('No hay catálogo maestro cargado');
                    else if (!catalogo.items.has(maestro)) errores.push('El SKU maestro no existe en el catálogo vigente');
                    else {
                        const m = catalogo.items.get(maestro); if (m.estado === 'inactivo') errores.push('El SKU maestro está inactivo');
                        if (esMaestroExcluido(maestro, reglas)) { regulatorio.push('El SKU maestro está excluido por Regulatorio: no se puede habilitar desde Comercial'); }
                        const co = cotejar({ nombre: reg.nombre, marca: f['Marca'], presentacion: f['Presentación'], concentracion: f['Concentración'], contenido: f['Contenido'], laboratorio: f['Laboratorio'] }, m);
                        if (co.estado === 'contradiccion') errores.push('Equivalencia incorrecta: contradice ' + nombresCampos(co.detalle, 'contradice').join(', '));
                        else if (co.estado === 'insuficiente' && acc === 'aprobar') avisos.push('Información insuficiente para afirmar que es el mismo producto: faltan ' + nombresCampos(co.detalle, 'sin_dato').join(', '));
                        if (reg.tipo === 'cientifica' && !compatibleCientifica(reg.skuOriginal, maestro) && !errores.length) avisos.push('El SKU maestro no es numéricamente compatible con el código truncado');
                        const otra = almacen && almacen.activas().find(e => e.registroId === id && e.skuMaestro !== maestro); if (otra) errores.push('Conflicto: el registro ya tiene una equivalencia activa con otro SKU maestro');
                    }
                }
                if (reg.regulatorio.bloqueado && ['proponer', 'aprobar'].includes(acc)) regulatorio.push('Pendiente de Regulatorio: ' + reg.regulatorio.motivo);
                if (ACCIONES_DECISION.includes(acc)) avisos.push('Decisión definitiva: requiere identidad verificada');
            }
            out.estado = regulatorio.length ? 'bloqueada' : errores.length ? 'invalida' : 'valida';
            out.errores = errores.concat(regulatorio);   // lista completa (compatibilidad); la pantalla usa motivosDatos y motivosRegulatorios por separado
            out.requiereIdentidad = out.estado === 'valida' && ACCIONES_DECISION.includes(acc);
            return out;
        });
        const resumen = { total: res.length, validas: res.filter(r => r.estado === 'valida').length, invalidas: res.filter(r => r.estado === 'invalida').length, bloqueadas: res.filter(r => r.estado === 'bloqueada').length, requierenIdentidad: res.filter(r => r.requiereIdentidad).length };
        return { estructura: { ok: true, faltantes: [], extras }, filas: res, resumen, aplicable: resumen.validas > 0 };
    }
    /* Aplica SOLO las filas válidas; las demás quedan en el lote con su error. Todo o nada si algo falla a mitad. */
    function confirmarImportacion(vista, ctx) {
        const almacen = ctx.almacen, ahora = ctx.ahora || (() => new Date().toISOString()), identidad = etiquetaIdentidad(ctx.identidad), antes = almacen.snap();
        if (!vista) return { ok: false, error: 'No hay filas válidas que aplicar', lote: null };
        if (!ctx.confirmado) return { ok: false, error: 'Falta la confirmación explícita', lote: null };
        const detalle = [];   // resultado fila por fila (no se guarda en el lote): aplicada, sin_cambios, sin_permiso, invalida, bloqueada
        const loteId = 'lote_' + String(almacen.s.lotes.size + 1).padStart(4, '0') + '_' + huella((ctx.origen || '') + ahora()).slice(0, 6);
        try {
            const lote = { id: loteId, fecha: ahora(), origen: ctx.origen || 'importación', autor: identidad, filas: vista.filas.length, aplicadas: 0, rechazadasPorFila: 0, sinCambios: 0, estado: 'aplicado', errores: [], cambios: [] };
            for (const f of vista.filas) {
                if (f.estado !== 'valida') { lote.errores.push({ fila: f.fila, id: f.id, estado: f.estado, errores: f.errores }); detalle.push({ fila: f.fila, resultado: f.estado === 'bloqueada' ? 'bloqueada' : 'invalida' }); continue; }
                if (ACCIONES_DECISION.includes(f.accion) && !puedeDecidir(ctx.identidad)) { lote.errores.push({ fila: f.fila, id: f.id, estado: 'sin_permiso', errores: ['La decisión definitiva (' + f.accion + ') requiere identidad verificada con permiso; hoy no existe'] }); lote.rechazadasPorFila++; detalle.push({ fila: f.fila, resultado: 'sin_permiso' }); continue; }
                if (f.accion === 'dejar_pendiente') { lote.sinCambios++; detalle.push({ fila: f.fila, resultado: 'sin_cambios' }); continue; }   // no cambia ningún estado: no cuenta como cambio
                const destino = f.accion === 'proponer' ? 'propuesta' : f.accion === 'aprobar' ? 'activa' : 'rechazada', repetida = almacen.porRegistro(f.id).find(p => p.estado === destino && p.skuMaestro === (f.skuMaestro || '')); if (repetida) { lote.sinCambios++; detalle.push({ fila: f.fila, resultado: 'sin_cambios' }); continue; }
                const id = 'eq_' + huella(f.id + '|' + f.skuMaestro + '|' + loteId).slice(0, 10), previo = almacen.porRegistro(f.id).filter(e => ['propuesta', 'activa'].includes(e.estado));
                const nueva = { id, registroId: f.id, skuOriginal: ctx.bandeja.filas.find(x => x.id === f.id).skuOriginal, nombre: ctx.bandeja.filas.find(x => x.id === f.id).nombre, skuMaestro: f.skuMaestro, estado: f.accion === 'proponer' ? 'propuesta' : f.accion === 'aprobar' ? 'activa' : 'rechazada', version: previo.length + 1, lote: loteId, motivo: ctx.motivo || '', autor: identidad, fecha: ahora(), historial: [] };
                if (f.accion === 'rechazar') nueva.skuMaestro = f.skuMaestro || '';
                for (const p of previo) { if (p.skuMaestro === nueva.skuMaestro && p.estado === nueva.estado) continue; p.historial.push({ de: p.estado, a: 'reemplazada', lote: loteId, fecha: ahora() }); p.estadoAnterior = p.estado; p.estado = 'reemplazada'; lote.cambios.push({ id: p.id, de: p.estadoAnterior, a: 'reemplazada' }); }
                almacen.s.equivalencias.set(id, nueva); lote.cambios.push({ id, de: null, a: nueva.estado }); lote.aplicadas++; detalle.push({ fila: f.fila, resultado: 'aplicada' });
                almacen.aud('equivalencia_' + nueva.estado, { lote: loteId, registro: f.id, equivalencia: id, skuMaestro: nueva.skuMaestro, autor: identidad });
                if (ctx.fallaEn && ctx.fallaEn === lote.aplicadas) throw new Error('falla simulada');
            }
            const resumen = { filas: vista.filas.length, aplicadas: lote.aplicadas, sinCambios: lote.sinCambios, requierenIdentidad: lote.rechazadasPorFila, invalidas: detalle.filter(d => d.resultado === 'invalida').length, bloqueadas: detalle.filter(d => d.resultado === 'bloqueada').length };
            if (!lote.cambios.length) { almacen.restaurar(antes); return { ok: false, error: vista.aplicable ? 'No hay cambios que aplicar: no se registró ningún lote' : 'No hay filas válidas que aplicar', lote: null, efectivo: false, resumen, detalle }; }   // un lote sin cambios efectivos no se registra
            almacen.s.lotes.set(loteId, lote); almacen.aud('lote_aplicado', { lote: loteId, aplicadas: lote.aplicadas, errores: lote.errores.length, autor: identidad });
            return { ok: true, lote, efectivo: true, resumen, detalle };
        } catch (e) { almacen.restaurar(antes); return { ok: false, error: 'Se canceló el lote completo sin cambios: ' + e.message, lote: null }; }
    }
    /* Anticipa, sin tocar nada, lo que haría «confirmarImportacion»: la ejecuta sobre una copia del almacén. */
    function simularImportacion(vista, ctx) {
        const copia = crearAlmacen(ctx.almacen.exportar()), r = confirmarImportacion(vista, Object.assign({}, ctx, { almacen: copia, confirmado: true }));
        return { efectivo: !!r.efectivo, resumen: r.resumen || null, detalle: r.detalle || [], error: r.ok ? '' : r.error };
    }
    function revertirLote(almacen, loteId, ctx) {
        ctx = ctx || {}; const lote = almacen.s.lotes.get(loteId), ahora = ctx.ahora || (() => new Date().toISOString());
        if (!lote) return { ok: false, error: 'El lote no existe' }; if (lote.estado === 'revertido') return { ok: false, error: 'El lote ya estaba revertido' };
        if (!puedeDecidir(ctx.identidad, 'revertir')) return { ok: false, error: 'Revertir requiere identidad verificada con permiso' };
        for (const c of lote.cambios.slice().reverse()) { const e = almacen.s.equivalencias.get(c.id); if (!e) continue; if (c.de === null) { e.historial.push({ de: e.estado, a: 'revertida', lote: loteId, fecha: ahora() }); e.estado = 'revertida'; } else { e.historial.push({ de: e.estado, a: e.estadoAnterior, lote: loteId, fecha: ahora(), reversion: true }); e.estado = e.estadoAnterior; delete e.estadoAnterior; } }
        lote.estado = 'revertido'; lote.revertidoEn = ahora(); lote.revertidoPor = etiquetaIdentidad(ctx.identidad); almacen.aud('lote_revertido', { lote: loteId, autor: lote.revertidoPor });
        return { ok: true, lote };
    }

    /* ---------- aplicar las equivalencias activas a las ventas (capa independiente; no modifica la entrada) ---------- */
    function aplicarEquivalencias(lineas, equivalencias, reglas) {
        const mapa = new Map(equivalencias.filter(e => e.estado === 'activa').map(e => [e.registroId, e])), salida = [], omitidas = [];
        for (const l of lineas) {
            const e = CS.formatoSku(l.sku).estado === 'ambiguo' ? mapa.get(idRegistro(String(l.sku).trim(), l.producto)) : null;
            if (!e) { salida.push(l); continue; }
            if (reglas && (esMaestroExcluido(e.skuMaestro, reglas) || reglas.set.has(CS.claveSku(l.sku)))) { omitidas.push({ linea: l, equivalencia: e.id, motivo: 'excluido por Regulatorio' }); salida.push(l); continue; }
            salida.push(Object.assign({}, l, { sku: e.skuMaestro, skuOriginal: l.sku, equivalenciaId: e.id }));
        }
        return { lineas: salida, omitidas };
    }
    /* ---------- validación por producto y propuestas en un paso (solo PROPONEN; nunca aplican) ---------- */
    const ETQ_VEREDICTO = { clara: 'Sugerencia clara: el número y el nombre coinciden', dudosa: 'Revisar: hay dudas', bloqueada: 'Bloqueada por Regulatorio', sin_candidato: 'Sin candidato en el catálogo', ya_corregida: 'Ya tiene una corrección vigente', ya_propuesta: 'Ya tiene una propuesta registrada', rechazada: 'Una propuesta anterior fue rechazada' };
    function validarRegistro(f) {
        const v = (veredicto, razones, candidato) => ({ veredicto, etiqueta: ETQ_VEREDICTO[veredicto], razones, candidato: candidato || null });
        if (f.regulatorio && f.regulatorio.bloqueado) return v('bloqueada', [f.regulatorio.motivo]);
        if (f.estado === 'corregido') return v('ya_corregida', ['Para cambiarla hay que hacerlo de forma explícita: este botón no la reemplaza.']);
        if (f.estado === 'en_revision' || f.estado === 'conflicto') return v('ya_propuesta', ['Revisa la propuesta existente antes de proponer otra.']);
        if (f.estado === 'rechazado') return v('rechazada', ['Confirma con Comercial antes de volver a proponer.']);
        const cs = (f.sugerencias && f.sugerencias.candidatos) || [];
        if (!cs.length) return v('sin_candidato', ['No hay un producto activo del catálogo con el mismo nombre (¿ya cargaste el catálogo maestro?).']);
        const c = cs[0], razones = [];
        if (c.base !== 'numero+nombre') razones.push('El nombre coincide, pero el número del código dañado no es compatible con ese SKU.');
        else if (!f.sugerencias.unica) razones.push('Hay más de un candidato compatible: elige uno en el archivo de trabajo.');
        if (c.cotejo && c.cotejo.estado === 'contradiccion') razones.push('Marca, presentación u otro atributo contradice al catálogo.');
        return v(razones.length ? 'dudosa' : 'clara', razones, c);
    }
    const esClara = f => validarRegistro(f).veredicto === 'clara';
    /* Filas en el formato de importación con Acción = proponer. Pasan por la misma vista previa y confirmación que un archivo. */
    function filasPropuesta(bandeja, ids) {
        const set = ids ? new Set(ids) : null, porId = new Map(bandeja.filas.map(f => [f.id, f]));
        return exportarFilas(bandeja).filter(r => { const f = porId.get(r['ID registro']); return f && (!set || set.has(f.id)) && esClara(f); })
            .map(r => Object.assign({}, r, { 'Acción': 'proponer', 'SKU maestro': porId.get(r['ID registro']).sugerencias.candidatos[0].skuMaestro }));
    }
    /* Alerta (solo aviso, jamás corrige): SKU con formato normal que existe en el catálogo pero con otro nombre en las ventas. */
    function skuConOtroNombre(lineas, catalogo) {
        if (!catalogo) return [];
        const m = new Map();
        for (const l of lineas || []) {
            const fm = CS.formatoSku(l.sku); if (fm.estado === 'ambiguo') continue;
            const it = catalogo.items.get(fm.clave); if (!it) continue;
            const nn = norm(l.producto); if (!nn || nn === it.nombreNorm) continue;
            const k = fm.clave + '|' + nn; let r = m.get(k); if (!r) { r = { sku: String(l.sku).trim(), nombreVentas: String(l.producto || '').trim(), skuCatalogo: it.sku, nombreCatalogo: it.nombre, registros: 0, venta: 0 }; m.set(k, r); }
            r.registros++; r.venta += Number(l.venta) || 0;
        }
        return [...m.values()].sort((a, b) => b.venta - a.venta);
    }
    /* Reporte descargable de la vista previa: una fila por registro que NO se aplicará (inválida, bloqueada o que exige identidad), con su motivo. */
    const COLUMNAS_ERRORES = ['Fila del archivo', 'ID registro', 'Acción', 'SKU maestro', 'Resultado', 'Motivo'];
    const ETQ_RESULTADO = { valida: 'Válida pero requiere identidad verificada', invalida: 'Inválida', bloqueada: 'Bloqueada por Regulatorio' };
    function reporteErrores(vista) {
        const filas = (vista && vista.filas || []).filter(f => f.estado !== 'valida' || f.requiereIdentidad).map(f => ({ 'Fila del archivo': f.fila, 'ID registro': f.id, 'Acción': f.accion, 'SKU maestro': f.skuMaestroTexto || f.skuMaestro || '', 'Resultado': ETQ_RESULTADO[f.estado] || f.estado, 'Motivo': f.requiereIdentidad ? 'La decisión definitiva (' + f.accion + ') requiere identidad verificada con permiso' : (f.errores || []).join(' · ') }));
        return { columnas: COLUMNAS_ERRORES, filas };
    }
    /* Resultado de un lote confirmado: qué se aplicó (con estado anterior y nuevo) y qué no, con el motivo. Sirve como evidencia. */
    const COLUMNAS_LOTE = ['Lote', 'Fecha', 'Autor', 'Origen', 'Tipo', 'ID registro o equivalencia', 'De', 'A', 'Fila del archivo', 'Motivo'];
    function reporteLote(lote) {
        const base = { 'Lote': lote.id, 'Fecha': lote.fecha, 'Autor': lote.autor, 'Origen': lote.origen };
        const filas = (lote.cambios || []).map(c => Object.assign({}, base, { 'Tipo': 'Cambio aplicado', 'ID registro o equivalencia': c.id, 'De': c.de || '', 'A': c.a || '', 'Fila del archivo': '', 'Motivo': '' }))
            .concat((lote.errores || []).map(e => Object.assign({}, base, { 'Tipo': 'No aplicada', 'ID registro o equivalencia': e.id, 'De': '', 'A': '', 'Fila del archivo': e.fila, 'Motivo': (e.errores || []).join(' · ') })));
        return { columnas: COLUMNAS_LOTE, filas };
    }
    const API = { validarRegistro, filasPropuesta, skuConOtroNombre, ETQ_VEREDICTO, reporteErrores, reporteLote, COLUMNAS_ERRORES, COLUMNAS_LOTE, ESTADOS, ACCIONES, COLUMNAS_CATALOGO, COLUMNAS_EXPORT, INSTRUCCIONES, normalizarNombre, idRegistro, compatibleCientifica, agruparAmbiguos, crearReglas, evaluarRegulatorio, esMaestroExcluido, cargarCatalogo, cotejar, sugerir, crearAlmacen, etiquetaIdentidad, puedeDecidir, construirBandeja, filtrarBandeja, exportarFilas, aCSV, leerCSV, validarImportacion, confirmarImportacion, simularImportacion, revertirLote, aplicarEquivalencias };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ConciliacionSku = API;
})(typeof window !== 'undefined' ? window : globalThis);
