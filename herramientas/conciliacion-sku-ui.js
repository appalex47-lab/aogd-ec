/* Centro de conciliación de SKU · pantalla (dentro de Comercial). Solo prepara y consulta: no aplica nada a las ventas.
   Se muestra únicamente con la bandera «comercial_conciliacion_sku» = 1 (localStorage) o con ?conciliacion=1 en la dirección; sin ella Comercial es idéntico.
   Hasta que exista identidad verificada y la migración aprobada, las propuestas viven SOLO en este navegador (clave comercial_conciliacion_v1).
   ConciliacionUI.montar(host, { cliente, demo }) */
(function (root) {
    'use strict';
    const C = root.ConciliacionSku, CX = root.CalendarioContexto, CLAVE = 'comercial_conciliacion_v1';
    const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = n => Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 0 });
    const ETQ = { pendiente: 'Pendiente', en_revision: 'En revisión', corregido: 'Corregido', rechazado: 'Rechazado', conflicto: 'Conflicto', pendiente_regulatorio: 'Pendiente de Regulatorio' };
    const COLOR = { pendiente: 'bg-slate-100 text-slate-700', en_revision: 'bg-blue-100 text-blue-800', corregido: 'bg-emerald-100 text-emerald-800', rechazado: 'bg-slate-200 text-slate-600', conflicto: 'bg-amber-100 text-amber-800', pendiente_regulatorio: 'bg-rose-100 text-rose-800' };
    const habilitada = () => { try { return /[?&]conciliacion=1\b/.test(root.location.search) || root.localStorage.getItem('comercial_conciliacion_sku') === '1'; } catch (e) { return false; } };
    const E = { host: null, ctx: null, registros: [], catalogo: null, almacen: null, vista: null, filtro: { texto: '', estado: '' }, msg: '', cargando: false, declarado: '', reglas: null };

    function guardar() { try { root.localStorage.setItem(CLAVE, JSON.stringify({ almacen: E.almacen.exportar(), catalogoFilas: E.catalogoFilas || null, catalogoMeta: E.catalogo ? E.catalogo.meta : null, declarado: E.declarado })); } catch (e) { console.error(e); } }
    function recuperar() {
        E.reglas = C.crearReglas(CX.EXCLUIR_SKU, CX.EXCLUIR_PATRONES); E.almacen = C.crearAlmacen();
        try { const d = JSON.parse(root.localStorage.getItem(CLAVE) || 'null'); if (d) { E.almacen = C.crearAlmacen(d.almacen); E.declarado = d.declarado || ''; if (d.catalogoFilas) { E.catalogoFilas = d.catalogoFilas; E.catalogo = C.cargarCatalogo(d.catalogoFilas, d.catalogoMeta).catalogo; } } } catch (e) { console.error(e); }
    }
    const identidad = () => ({ nombre: E.declarado, verificada: false });   // sin verificador: nunca verificada
    const bandeja = () => C.construirBandeja(E.registros, { reglas: E.reglas, almacen: E.almacen, catalogo: E.catalogo });
    function bajar(nombre, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo || 'text/csv;charset=utf-8' })); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); }
    function filasDeArchivo(archivo) {
        return new Promise((ok, mal) => { const fr = new FileReader(); fr.onerror = () => mal(new Error('No se pudo leer el archivo')); const xls = /\.xlsx?$/i.test(archivo.name);
            fr.onload = () => { try { if (xls) { const wb = root.XLSX.read(fr.result, { type: 'array' }); ok(root.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { raw: false, defval: '' })); } else ok(C.leerCSV(fr.result)); } catch (e) { mal(e); } };
            xls ? fr.readAsArrayBuffer(archivo) : fr.readAsText(archivo, 'utf-8'); });
    }
    async function cargarAmbiguos() {
        if (!E.ctx.cliente) { E.msg = 'Sin conexión a la nube: no hay ventas que leer.'; return pintar(); }
        E.cargando = true; E.msg = 'Leyendo los SKU en notación científica (solo lectura)…'; pintar(); const out = []; let pag = 0;
        try { for (;;) { const { data, error } = await E.ctx.cliente.from('comercial_registros').select('sku,producto,categoria,fecha,unidades,venta').or('sku.ilike.%E+%,sku.ilike.%E-%').order('fecha').order('sku').range(pag * 1000, pag * 1000 + 999); if (error) throw error; out.push(...data); if (data.length < 1000) break; pag++; }
            E.registros = C.agruparAmbiguos(out); E.msg = 'Se leyeron ' + fmt(out.length) + ' líneas y se agruparon en ' + fmt(E.registros.length) + ' registros por conciliar. No se modificó ninguna venta.'; }
        catch (e) { console.error(e); E.msg = 'No se pudo leer: ' + (e.message || e); }
        E.cargando = false; pintar();
    }
    async function cargarCatalogoArchivo(inp) {
        const a = inp.files && inp.files[0]; if (!a) return; try { const filas = await filasDeArchivo(a), r = C.cargarCatalogo(filas, { version: 'v' + new Date().toISOString().slice(0, 10), origen: a.name, fecha: new Date().toISOString().slice(0, 10) });
            if (!r.catalogo) E.msg = r.errores[0].error; else { E.catalogo = r.catalogo; E.catalogoFilas = filas; E.catalogoErr = r.errores; E.msg = 'Catálogo cargado: ' + fmt(r.catalogo.items.size) + ' SKU' + (r.errores.length ? ' · ' + r.errores.length + ' filas con error (no se cargaron)' : '') + '. Las ventas no cambiaron.'; guardar(); } } catch (e) { E.msg = 'No se pudo leer el catálogo: ' + e.message; } pintar();
    }
    async function leerImportacion(inp) {
        const a = inp.files && inp.files[0]; if (!a) return; try { const filas = await filasDeArchivo(a), b = bandeja(); E.vista = { archivo: a.name, filas, v: C.validarImportacion(filas, { reglas: E.reglas, catalogo: E.catalogo, almacen: E.almacen, bandeja: b }) }; E.msg = ''; } catch (e) { E.msg = 'No se pudo leer el archivo: ' + e.message; } pintar();
    }
    function confirmar() {
        const ok = document.getElementById('cs-confirma'); if (!E.vista || !ok || !ok.checked) { E.msg = 'Marca la confirmación para aplicar las filas válidas.'; return pintar(); }
        const r = C.confirmarImportacion(E.vista.v, { reglas: E.reglas, catalogo: E.catalogo, almacen: E.almacen, bandeja: bandeja(), identidad: identidad(), origen: E.vista.archivo, confirmado: true });
        E.msg = r.ok ? 'Lote ' + r.lote.id + ': ' + r.lote.aplicadas + ' filas aplicadas, ' + r.lote.errores.length + ' con error o sin permiso, ' + r.lote.sinCambios + ' sin cambios. Solo son propuestas: no se tocaron las ventas.' : r.error; if (r.ok) { E.vista = null; guardar(); } pintar();
    }
    function pintar() {
        const h = E.host; if (!h) return; const b = bandeja(), r = b.resumen, filas = C.filtrarBandeja(b.filas, E.filtro).slice(0, 300);
        const chip = (k, n, t) => `<button type="button" data-cs-estado="${k}" aria-pressed="${E.filtro.estado === k}" class="rounded-xl border px-3 py-2 text-left ${E.filtro.estado === k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white'}"><div class="text-lg font-black tabular-nums">${fmt(n)}</div><div class="text-[11px] font-bold">${t}</div></button>`;
        h.innerHTML = `
        <div class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><b>Preparación, no aplicación.</b> Aquí se relacionan códigos de producto dañados (notación científica) con un catálogo maestro. Ninguna propuesta cambia las ventas. Aprobar y rechazar están desactivados hasta que exista una identidad verificada: hoy solo se puede <b>proponer</b>. Las propuestas se guardan solo en este navegador.</div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div class="flex flex-wrap items-end gap-3">
            <label class="text-xs font-bold text-slate-600">Tu nombre (opcional, <b>no verificado</b>)<input id="cs-nombre" value="${esc(E.declarado)}" class="mt-1 block w-52 rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal"></label>
            <button type="button" id="cs-cargar" ${E.cargando ? 'disabled' : ''} class="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white">Leer SKU ambiguos de la nube</button>
            <label class="text-xs font-bold text-slate-600">Catálogo maestro (CSV o Excel)<input id="cs-cat" type="file" accept=".csv,.xlsx,.xls" class="mt-1 block text-xs font-normal"></label>
            <button type="button" id="cs-plantilla" class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Descargar plantilla del catálogo</button>
          </div>
          <p class="text-xs text-slate-500">${E.catalogo ? `Catálogo vigente: <b>${esc(E.catalogo.meta.version)}</b> · origen ${esc(E.catalogo.meta.origen)} · ${fmt(E.catalogo.items.size)} SKU.` : 'Aún no hay catálogo maestro: sin él no hay sugerencias.'} Columnas: ${C.COLUMNAS_CATALOGO.join(' · ')}.</p>
          ${E.msg ? `<p role="status" class="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">${esc(E.msg)}</p>` : ''}
        </div>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">${chip('', r.total, 'Total')}${chip('pendiente', r.pendiente, 'Pendientes')}${chip('en_revision', r.en_revision, 'En revisión')}${chip('corregido', r.corregido, 'Corregidos')}${chip('rechazado', r.rechazado, 'Rechazados')}${chip('conflicto', r.conflicto, 'Conflictos')}${chip('pendiente_regulatorio', r.pendiente_regulatorio, 'Pendientes de Regulatorio')}</div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div class="flex flex-wrap items-end gap-3"><label class="text-xs font-bold text-slate-600">Buscar<input id="cs-buscar" value="${esc(E.filtro.texto)}" placeholder="SKU o nombre" class="mt-1 block w-56 rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal"></label>
            <button type="button" id="cs-exportar" ${b.filas.length ? '' : 'disabled'} class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Exportar para trabajar en Excel (CSV)</button>
            <label class="text-xs font-bold text-slate-600">Importar archivo trabajado<input id="cs-importar" type="file" accept=".csv,.xlsx,.xls" class="mt-1 block text-xs font-normal"></label></div>
          <div class="overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="border-b text-slate-500"><th class="py-1.5 pr-3">SKU original</th><th class="pr-3">Nombre</th><th class="pr-3">Categoría</th><th class="pr-3 text-right">Meses</th><th class="pr-3 text-right">Registros</th><th class="pr-3 text-right">Venta ($)</th><th class="pr-3">Estado</th><th>Sugerencia</th></tr></thead><tbody>
          ${filas.length ? filas.map(f => { const c = f.sugerencias.candidatos[0]; return `<tr class="border-b border-slate-100 align-top"><td class="py-1.5 pr-3 font-mono">${esc(f.skuOriginal)}</td><td class="pr-3">${esc(f.nombre)}</td><td class="pr-3">${esc(f.categoria)}</td><td class="pr-3 text-right tabular-nums">${f.meses.length}</td><td class="pr-3 text-right tabular-nums">${fmt(f.registros)}</td><td class="pr-3 text-right tabular-nums">${fmt(f.venta)}</td><td class="pr-3"><span class="rounded-full px-2 py-0.5 font-bold ${COLOR[f.estado]}">${ETQ[f.estado]}</span></td><td>${f.regulatorio.bloqueado ? `<span class="text-rose-700">Bloqueado: ${esc(f.regulatorio.motivo)}</span>` : c ? `${esc(c.skuMaestro)} · ${esc(c.nombre)} <span class="text-slate-400">(${c.base === 'numero+nombre' ? 'número y nombre' : 'solo nombre'}${f.sugerencias.unica ? '' : ', hay más de una opción'})</span>` : '<span class="text-slate-400">Sin sugerencia</span>'}</td></tr>`; }).join('') : `<tr><td colspan="8" class="py-6 text-center text-slate-500">${b.filas.length ? 'Ningún registro coincide con el filtro.' : 'No hay registros cargados. Lee los SKU ambiguos de la nube.'}</td></tr>`}</tbody></table></div>
          ${b.filas.length > 300 ? '<p class="text-xs text-slate-500">Se muestran los primeros 300; el archivo exportado trae todos.</p>' : ''}
        </div>
        ${E.vista ? vistaPrevia() : ''}`;
        const q = id => h.querySelector('#' + id);
        q('cs-cargar').onclick = cargarAmbiguos; q('cs-cat').onchange = e => cargarCatalogoArchivo(e.target); q('cs-importar').onchange = e => leerImportacion(e.target);
        q('cs-plantilla').onclick = () => bajar('plantilla_catalogo_maestro.csv', C.aCSV([], C.COLUMNAS_CATALOGO));
        q('cs-exportar').onclick = () => bajar('conciliacion_sku_' + new Date().toISOString().slice(0, 10) + '.csv', C.aCSV(C.exportarFilas(bandeja())));
        q('cs-nombre').onchange = e => { E.declarado = e.target.value.trim(); guardar(); };
        q('cs-buscar').oninput = e => { E.filtro.texto = e.target.value; const p = e.target.selectionStart; pintar(); const n = h.querySelector('#cs-buscar'); n.focus(); n.setSelectionRange(p, p); };
        h.querySelectorAll('[data-cs-estado]').forEach(x => x.onclick = () => { E.filtro.estado = x.dataset.csEstado; pintar(); });
        const c = h.querySelector('#cs-aplicar'); if (c) c.onclick = confirmar; const d = h.querySelector('#cs-descartar'); if (d) d.onclick = () => { E.vista = null; pintar(); };
    }
    function vistaPrevia() {
        const v = E.vista.v; if (!v.estructura.ok) return `<div class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"><b>El archivo no se puede leer.</b> Faltan las columnas: ${esc(v.estructura.faltantes.join(', '))}. No se cambió nada. <button type="button" id="cs-descartar" class="ml-2 underline">Cerrar</button></div>`;
        const pinta = f => `<tr class="border-b border-slate-100 align-top"><td class="py-1 pr-3 tabular-nums">${f.fila}</td><td class="pr-3 font-mono">${esc(f.id)}</td><td class="pr-3">${esc(f.accion)}</td><td class="pr-3">${esc(f.skuMaestro)}</td><td class="pr-3 font-bold ${f.estado === 'valida' ? 'text-emerald-700' : f.estado === 'bloqueada' ? 'text-rose-700' : 'text-amber-700'}">${f.estado === 'valida' ? 'Válida' : f.estado === 'bloqueada' ? 'Bloqueada' : 'Inválida'}</td><td>${esc(f.errores.concat(f.avisos).join(' · '))}</td></tr>`;
        return `<div class="rounded-2xl border border-slate-300 bg-white p-4 space-y-3"><h3 class="text-sm font-black">Vista previa de «${esc(E.vista.archivo)}» <span class="font-normal text-slate-500">(todavía no se cambió nada)</span></h3>
          <p class="text-sm">${fmt(v.resumen.total)} filas: <b class="text-emerald-700">${v.resumen.validas} válidas</b> · <b class="text-amber-700">${v.resumen.invalidas} inválidas</b> · <b class="text-rose-700">${v.resumen.bloqueadas} bloqueadas</b>.${v.estructura.extras.length ? ' Columnas extra ignoradas: ' + esc(v.estructura.extras.join(', ')) + '.' : ''} Las filas válidas se aplican aunque otras fallen; las demás se guardan con su motivo.</p>
          <div class="max-h-72 overflow-auto"><table class="w-full text-left text-xs"><thead><tr class="border-b text-slate-500"><th class="py-1 pr-3">Fila</th><th class="pr-3">ID</th><th class="pr-3">Acción</th><th class="pr-3">SKU maestro</th><th class="pr-3">Resultado</th><th>Motivo</th></tr></thead><tbody>${v.filas.slice(0, 200).map(pinta).join('')}</tbody></table></div>
          <label class="flex items-start gap-2 text-sm"><input id="cs-confirma" type="checkbox" class="mt-1"> Confirmo aplicar solo las filas válidas. Aprobar y rechazar quedarán sin efecto mientras no exista identidad verificada.</label>
          <div class="flex gap-2"><button type="button" id="cs-aplicar" ${v.aplicable ? '' : 'disabled'} class="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Aplicar filas válidas</button><button type="button" id="cs-descartar" class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Descartar</button></div></div>`;
    }
    function montar(host, ctx) { if (!root.ConciliacionSku || !root.CalendarioContexto) { host.innerHTML = '<div class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">No cargó el módulo de conciliación.</div>'; return; } E.host = host; E.ctx = ctx || {}; if (!E.almacen) recuperar(); host.className = 'panel-vista space-y-4'; pintar(); }
    root.ConciliacionUI = { montar, habilitada, _estado: E };
})(typeof window !== 'undefined' ? window : globalThis);
