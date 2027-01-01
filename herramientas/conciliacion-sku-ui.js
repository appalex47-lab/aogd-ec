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
    const E = { avisoAbierto: false, host: null, ctx: null, registros: [], catalogo: null, almacen: null, vista: null, filtro: { texto: '', estado: '' }, msg: '', cargando: false, declarado: '', reglas: null, valida: null };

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
        if (!E.ctx.cliente) { E.msg = E.ctx.demo ? 'Modo demostración: el Centro no lee ventas de ejemplo. Sal de la demostración y conéctate a la nube para leer los SKU ambiguos.' : 'Sin conexión a la nube: no hay ventas que leer.'; return pintar(); }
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
        const a = inp.files && inp.files[0]; if (!a) return; try { armarVista(await filasDeArchivo(a), a.name); } catch (e) { E.msg = 'No se pudo leer el archivo: ' + e.message; } pintar();
    }
    /* Toda corrección, venga de un archivo o de un botón, pasa por la misma validación, vista previa y confirmación. */
    function armarVista(filas, origen) { const b = bandeja(), ctxV = { reglas: E.reglas, catalogo: E.catalogo, almacen: E.almacen, bandeja: b, identidad: identidad(), origen }, v = C.validarImportacion(filas, ctxV); E.vista = { archivo: origen, filas, v, sim: C.simularImportacion(v, ctxV) }; E.msg = ''; }
    function proponer(ids, origen) { const filas = C.filasPropuesta(bandeja(), ids); if (!filas.length) { E.msg = 'No hay sugerencias claras para proponer.'; return pintar(); } armarVista(filas, origen); pintar(); const pv = document.getElementById('cs-previa-filas'); if (pv) { pv.focus({ preventScroll: true }); pv.scrollIntoView({ block: 'start' }); } }
    function confirmar() {
        const v = E.vista, ok = document.getElementById('cs-confirma');
        if (!v || !ok || !ok.checked) { E.msg = 'Marca la confirmación para aplicar las filas válidas.'; return pintar(); }
        /* La confirmación vale para este intento y no para el siguiente: se consume antes de aplicar. Si algo falla (rechazo o excepción), la casilla queda
           desmarcada y hay que marcarla de nuevo; un doble clic o un reintento no reutilizan la anterior. */
        v.marcada = false; ok.checked = false;
        let r;
        try { r = C.confirmarImportacion(v.v, { reglas: E.reglas, catalogo: E.catalogo, almacen: E.almacen, bandeja: bandeja(), identidad: identidad(), origen: v.archivo, confirmado: true }); }
        catch (e) { console.error(e); E.msg = 'No se pudo aplicar el lote por un error inesperado (' + (e && e.message ? e.message : 'sin detalle') + '). Revisa la bandeja y vuelve a marcar la confirmación para reintentar.'; return pintar(); }
        const m = r.resumen || {};
        if (r.ok) { E.msg = 'Lote ' + r.lote.id + ' registrado: ' + fmt(m.aplicadas) + (m.aplicadas === 1 ? ' fila aplicada' : ' filas aplicadas') + ' como propuesta' + (m.aplicadas === 1 ? '' : 's') + '. No se aplicaron: ' + fmt(m.requierenIdentidad) + ' por falta de identidad verificada, ' + fmt(m.invalidas) + ' inválidas, ' + fmt(m.bloqueadas) + ' bloqueadas por Regulatorio; ' + fmt(m.sinCambios) + ' sin cambios. No se tocaron las ventas.'; E.vista = null; guardar(); }
        else E.msg = r.error + (r.resumen ? ' (' + fmt(m.sinCambios) + ' sin cambios, ' + fmt(m.requierenIdentidad) + ' requieren identidad verificada, ' + fmt(m.invalidas) + ' inválidas, ' + fmt(m.bloqueadas) + ' bloqueadas por Regulatorio). Para reintentar, marca la confirmación otra vez.' : '. Para reintentar, marca la confirmación otra vez.');
        pintar();
    }
    const selector = (id, etiqueta, nombre) => `<div class="text-xs font-bold text-slate-600"><span id="${id}-t">${etiqueta}</span><div class="mt-1 flex flex-wrap items-center gap-2"><label class="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-slate-900">Elegir archivo<input id="${id}" type="file" accept=".csv,.xlsx,.xls" aria-labelledby="${id}-t" class="sr-only"></label><span class="break-all font-normal text-slate-500">${nombre ? esc(nombre) : 'Ningún archivo seleccionado'}</span></div></div>`;
    const dato = (t, v) => `<div><dt class="text-slate-500">${t}</dt><dd class="font-bold tabular-nums">${v}</dd></div>`;
    function textoSugerencia(f) {
        const c = f.sugerencias.candidatos[0];
        return f.regulatorio.bloqueado ? `<span class="text-rose-700"><b>Bloqueado por Regulatorio:</b> ${esc(f.regulatorio.motivo)}</span>` : c ? `${esc(c.skuMaestro)} · ${esc(c.nombre)} <span class="text-slate-500">(${c.base === 'numero+nombre' ? 'número y nombre' : 'solo nombre'}${f.sugerencias.unica ? '' : ', hay más de una opción'})</span>` : '<span class="text-slate-500">Sin sugerencia</span>';
    }
    /* Solo aviso: SKU con formato normal que ya existe en el catálogo pero con otro nombre en las ventas. Nunca corrige ni reemplaza. */
    function alertaNormales() {
        if (!E.catalogo || !E.ctx || !Array.isArray(E.ctx.normales)) return '';
        const al = C.skuConOtroNombre(E.ctx.normales, E.catalogo); if (!al.length) return '';
        return `<details class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" data-cs-alerta><summary class="min-h-[44px] cursor-pointer py-2 font-bold">Aviso: ${fmt(al.length)} ${al.length === 1 ? 'SKU normal aparece' : 'SKU normales aparecen'} con otro nombre que en el catálogo</summary>
          <p class="mt-1 text-xs">Solo es un aviso: estos códigos no están dañados y <b>no se corrigen ni se reemplazan aquí</b>. Puede ser un producto renombrado o un código mal asignado; confírmalo con Comercial.</p>
          <ul class="mt-2 space-y-2">${al.slice(0, 50).map(x => `<li class="rounded-lg bg-white p-3 text-xs text-slate-800"><span class="font-mono font-bold">${esc(x.sku)}</span><br>En ventas: <b>${esc(x.nombreVentas)}</b><br>En catálogo: <b>${esc(x.nombreCatalogo)}</b><br><span class="text-slate-600">${fmt(x.registros)} registros · $${fmt(Math.round(x.venta))}</span></li>`).join('')}</ul>${al.length > 50 ? '<p class="mt-2 text-xs">Se muestran los primeros 50.</p>' : ''}</details>`;
    }
    function detalleValidacion(f) {
        const v = C.validarRegistro(f), c = v.candidato, col = v.veredicto === 'clara' ? 'text-emerald-800' : v.veredicto === 'bloqueada' ? 'text-rose-700' : 'text-amber-800';
        const par = (t, a, b) => `<div class="min-w-0"><dt class="text-slate-500">${t}</dt><dd class="break-words font-bold">${a}</dd>${b === undefined ? '' : `<dd class="break-words text-slate-600">${b}</dd>`}</div>`;
        return `<div role="region" aria-label="Validación de ${esc(f.nombre)}" data-cs-detalle class="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
          <p class="font-bold ${col}">${esc(v.etiqueta)}</p>
          ${c ? `<dl class="grid grid-cols-1 gap-2 sm:grid-cols-3">${par('Código dañado', '<span class="font-mono">' + esc(f.skuOriginal) + '</span>')}${par('SKU del catálogo', '<span class="font-mono">' + esc(c.skuMaestro) + '</span>')}${par('¿Número compatible?', c.base === 'numero+nombre' ? 'Sí' : 'No')}${par('Nombre en ventas', esc(f.nombre))}${par('Nombre en catálogo', esc(c.nombre))}</dl>` : ''}
          ${v.razones.length ? `<ul class="list-disc space-y-1 pl-5 text-slate-700">${v.razones.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
          ${v.veredicto === 'clara' ? `<div class="flex flex-wrap items-center gap-2"><button type="button" data-cs-proponer="${esc(f.id)}" class="min-h-[44px] rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white">Proponer este SKU</button><span class="text-slate-600">Abre la vista previa; todavía no se cambia nada.</span></div>` : ''}
        </div>`;
    }
    /* Con propuesta o corrección ya registrada no hay nada que validar: el botón queda inactivo y se dice por qué. */
    const botonValidar = f => { const v = C.validarRegistro(f).veredicto; if (v === 'ya_propuesta' || v === 'ya_corregida') return `<button type="button" disabled data-cs-validar="${esc(f.id)}" class="mt-1 min-h-[44px] cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500">Validar</button><p class="mt-1 text-xs text-slate-600">${v === 'ya_propuesta' ? 'Ya tiene una propuesta registrada.' : 'Ya tiene una corrección vigente.'}</p>`; return botonValidarActivo(f); };
    const botonValidarActivo = f => `<button type="button" data-cs-validar="${esc(f.id)}" aria-expanded="${E.valida === f.id}" class="mt-1 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold">${E.valida === f.id ? 'Ocultar validación' : 'Validar'}</button>${E.valida === f.id ? detalleValidacion(f) : ''}`;
    function filaTabla(f) {
        return `<tr class="border-b border-slate-100 align-top"><td class="py-1.5 pr-3 font-mono">${esc(f.skuOriginal)}</td><td class="pr-3">${esc(f.nombre)}<span class="block text-slate-500 lg:hidden">${esc(f.categoria)}</span></td><td class="hidden pr-3 lg:table-cell">${esc(f.categoria)}</td><td class="pr-3 text-right tabular-nums">${f.meses.length}</td><td class="pr-3 text-right tabular-nums">${fmt(f.registros)}</td><td class="pr-3 text-right tabular-nums">${fmt(f.venta)}</td><td class="pr-3"><span class="inline-block whitespace-nowrap rounded-full px-2 py-0.5 font-bold ${COLOR[f.estado]}">${ETQ[f.estado]}</span></td><td>${textoSugerencia(f)}<div>${botonValidar(f)}</div></td></tr>`;
    }
    function tarjeta(f) {
        return `<article class="space-y-2 rounded-xl border border-slate-200 p-3" data-cs-tarjeta><div class="flex items-start justify-between gap-2"><div class="min-w-0"><div class="break-all font-mono text-xs">${esc(f.skuOriginal)}</div><div class="text-sm font-bold">${esc(f.nombre)}</div><div class="text-xs text-slate-500">${esc(f.categoria)}</div></div><span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${COLOR[f.estado]}">${ETQ[f.estado]}</span></div>
          <dl class="grid grid-cols-3 gap-2 text-xs">${dato('Meses', f.meses.length)}${dato('Registros', fmt(f.registros))}${dato('Venta ($)', fmt(f.venta))}</dl><p class="text-xs"><span class="font-bold text-slate-600">Sugerencia: </span>${textoSugerencia(f)}</p>${botonValidar(f)}</article>`;
    }
    /* Cambia de página sin volver a pintar toda la pantalla (así no se pierde la casilla de confirmación ni la posición). */
    function irAPagina(n) {
        if (!E.vista || !E.vista.bloque) return; E.vista.pag = n; const c = document.getElementById('cs-previa-filas'); if (!c) return;
        c.innerHTML = E.vista.bloque(); cablearPagina(); c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'start' });
    }
    function cablearPagina() {
        const h = E.host; if (!h || !E.vista) return;
        h.querySelectorAll('[data-cs-pag]').forEach(x => x.onclick = () => irAPagina((E.vista.pag || 1) + (x.dataset.csPag === 'sig' ? 1 : -1)));
        h.querySelectorAll('[data-cs-pag-ir]').forEach(x => x.onchange = () => irAPagina(+x.value));
    }
    function pintar() {
        const h = E.host; if (!h) return; const b = bandeja(), r = b.resumen, filas = C.filtrarBandeja(b.filas, E.filtro).slice(0, 300);
        const chip = (k, n, t) => `<button type="button" data-cs-estado="${k}" aria-pressed="${E.filtro.estado === k}" class="min-h-[44px] rounded-xl border px-3 py-2 text-left ${E.filtro.estado === k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white'}"><div class="text-lg font-black tabular-nums">${fmt(n)}</div><div class="text-xs font-bold">${t}</div></button>`;
        h.innerHTML = `
        ${E.ctx.sinDatos ? '<div class="rounded-2xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900"><b>No necesitas cargar el CSV de ventas de Comercial</b> para usar este Centro: lee los SKU ambiguos de la nube (solo lectura).</div>' : ''}
        <details data-cs-aviso class="rounded-2xl border border-amber-200 bg-amber-50 text-sm text-amber-900 sm:hidden"${E.avisoAbierto ? ' open' : ''}><summary class="min-h-[44px] cursor-pointer px-3 py-3 font-bold">Preparación, no aplicación: nada cambia las ventas <span class="font-normal">(ver detalle)</span></summary><div class="px-3 pb-3"><b>Preparación, no aplicación.</b> Relaciona códigos dañados (notación científica) con un catálogo maestro; nada cambia las ventas. Aprobar y rechazar están desactivados hasta que exista identidad verificada: hoy solo se puede <b>proponer</b>. Las propuestas se guardan solo en este navegador.</div></details>
        <div class="hidden rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:block"><b>Preparación, no aplicación.</b> Relaciona códigos dañados (notación científica) con un catálogo maestro; nada cambia las ventas. Aprobar y rechazar están desactivados hasta que exista identidad verificada: hoy solo se puede <b>proponer</b>. Las propuestas se guardan solo en este navegador.</div>
        <div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div class="flex flex-wrap items-end gap-3">
            <button type="button" id="cs-cargar" ${E.cargando ? 'disabled' : ''} class="min-h-[44px] rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600">Leer SKU ambiguos de la nube</button>
            <label class="text-xs font-bold text-slate-600">Tu nombre (opcional, <b>no verificado</b>)<input id="cs-nombre" value="${esc(E.declarado)}" class="mt-1 block min-h-[44px] w-52 max-w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal"></label>
            ${selector('cs-cat', 'Catálogo maestro (CSV o Excel)', E.catalogo ? E.catalogo.meta.origen : '')}
            <button type="button" id="cs-plantilla" class="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Descargar plantilla del catálogo</button>
          </div>
          <p class="text-xs text-slate-500">${E.catalogo ? `Catálogo vigente: <b>${esc(E.catalogo.meta.version)}</b> · origen ${esc(E.catalogo.meta.origen)} · ${fmt(E.catalogo.items.size)} SKU.` : 'Aún no hay catálogo maestro: sin él no hay sugerencias.'} Columnas del catálogo: ${C.COLUMNAS_CATALOGO.join(' · ')}.</p>
          ${E.msg ? `<p role="status" class="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">${esc(E.msg)}</p>` : ''}
        </div>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">${chip('', r.total, 'Total')}${chip('pendiente', r.pendiente, 'Pendientes')}${chip('en_revision', r.en_revision, 'En revisión')}${chip('corregido', r.corregido, 'Corregidos')}${chip('rechazado', r.rechazado, 'Rechazados')}${chip('conflicto', r.conflicto, 'Conflictos')}${chip('pendiente_regulatorio', r.pendiente_regulatorio, 'Pendientes de Regulatorio')}</div>
        <div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div class="flex flex-wrap items-end gap-3"><label class="text-xs font-bold text-slate-600">Buscar<input id="cs-buscar" value="${esc(E.filtro.texto)}" placeholder="SKU o nombre" class="mt-1 block min-h-[44px] w-56 max-w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal"></label>
            <button type="button" id="cs-exportar" ${b.filas.length ? '' : 'disabled'} class="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">Exportar para trabajar en Excel (CSV)</button>
            ${(() => { const n = b.filas.filter(f => C.validarRegistro(f).veredicto === 'clara').length; return `<button type="button" id="cs-proponer-claras" ${n ? '' : 'disabled'} class="min-h-[44px] rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600">Proponer las sugerencias claras (${fmt(n)})</button>`; })()}
            ${selector('cs-importar', 'Importar archivo trabajado', E.vista ? E.vista.archivo : '')}</div>
          <details class="text-xs text-slate-700"><summary class="min-h-[44px] cursor-pointer py-3 font-bold">¿Qué columnas llenar en el archivo de trabajo?</summary><ul class="mt-1 list-disc space-y-1 pl-5"><li><b>SKU maestro sugerido</b> y <b>Nombre maestro sugerido</b>: los calcula el sistema. Son informativos y nunca se aplican solos.</li><li><b>SKU maestro</b>: el código del catálogo que tú propones o apruebas. Si lo dejas vacío se usa el sugerido.</li><li><b>Acción</b>: proponer, aprobar, rechazar o dejar_pendiente. Aprobar y rechazar requieren identidad verificada.</li><li><b>Estado</b> de este archivo es el de la conciliación; el «Estado» del catálogo (activo o inactivo) es otro archivo.</li></ul></details>
          <div class="hidden overflow-x-auto md:block"><table class="w-full text-left text-xs"><caption class="sr-only">Registros por conciliar</caption><thead><tr class="border-b text-slate-500"><th scope="col" class="py-1.5 pr-3">SKU original</th><th scope="col" class="pr-3">Nombre</th><th scope="col" class="hidden pr-3 lg:table-cell">Categoría</th><th scope="col" class="pr-3 text-right">Meses</th><th scope="col" class="pr-3 text-right">Registros</th><th scope="col" class="whitespace-nowrap pr-3 text-right">Venta ($)</th><th scope="col" class="pr-3">Estado</th><th scope="col">Sugerencia</th></tr></thead><tbody>
          ${filas.length ? filas.map(filaTabla).join('') : `<tr><td colspan="7" class="py-6 text-center text-slate-500">${b.filas.length ? 'Ningún registro coincide con el filtro.' : 'No hay registros cargados. Lee los SKU ambiguos de la nube.'}</td></tr>`}</tbody></table></div>
          <div class="space-y-2 md:hidden" aria-label="Registros por conciliar">${filas.length ? filas.map(tarjeta).join('') : `<p class="py-4 text-center text-sm text-slate-500">${b.filas.length ? 'Ningún registro coincide con el filtro.' : 'No hay registros cargados. Lee los SKU ambiguos de la nube.'}</p>`}</div>
          ${b.filas.length > 300 ? '<p class="text-xs text-slate-500">Se muestran los primeros 300; el archivo exportado trae todos.</p>' : ''}
        </div>
        ${alertaNormales()}
        ${E.vista ? vistaPrevia() : ''}`;
        const q = id => h.querySelector('#' + id);
        q('cs-cargar').onclick = cargarAmbiguos; q('cs-cat').onchange = e => cargarCatalogoArchivo(e.target); q('cs-importar').onchange = e => leerImportacion(e.target);
        q('cs-plantilla').onclick = () => bajar('plantilla_catalogo_maestro.csv', C.aCSV([], C.COLUMNAS_CATALOGO));
        q('cs-exportar').onclick = () => bajar('conciliacion_sku_' + new Date().toISOString().slice(0, 10) + '.csv', C.aCSV(C.exportarFilas(bandeja())));
        q('cs-nombre').onchange = e => { E.declarado = e.target.value.trim(); guardar(); };
        q('cs-buscar').oninput = e => { E.filtro.texto = e.target.value; const p = e.target.selectionStart; pintar(); const n = h.querySelector('#cs-buscar'); n.focus(); n.setSelectionRange(p, p); };
        h.querySelectorAll('[data-cs-estado]').forEach(x => x.onclick = () => { E.filtro.estado = x.dataset.csEstado; pintar(); });
        const pc = h.querySelector('#cs-proponer-claras'); if (pc) pc.onclick = () => proponer(null, 'Sugerencias claras');
        h.querySelectorAll('[data-cs-validar]').forEach(x => x.onclick = () => { const id = x.dataset.csValidar; E.valida = E.valida === id ? null : id; pintar(); const n = [...h.querySelectorAll('[data-cs-validar="' + id + '"]')].find(y => y.offsetParent !== null); if (n) { n.focus({ preventScroll: true }); if (E.valida) { const d = n.parentElement.querySelector('[data-cs-detalle]'); if (d) d.scrollIntoView({ block: 'nearest' }); } } });
        h.querySelectorAll('[data-cs-proponer]').forEach(x => x.onclick = () => { const f = bandeja().filas.find(y => y.id === x.dataset.csProponer); proponer([x.dataset.csProponer], 'Propuesta de ' + (f ? f.nombre : 'un producto')); });
        cablearPagina(); const ck = h.querySelector('#cs-confirma'); if (ck) ck.onchange = () => { E.vista.marcada = ck.checked; }; const av = h.querySelector('[data-cs-aviso]'); if (av) av.ontoggle = () => { E.avisoAbierto = av.open; };
        const c = h.querySelector('#cs-aplicar'); if (c) c.onclick = confirmar; const d = h.querySelector('#cs-descartar'); if (d) d.onclick = () => { E.vista = null; pintar(); }; const er = h.querySelector('#cs-errores'); if (er) er.onclick = () => { const r = C.reporteErrores(E.vista.v); bajar('errores_importacion_' + new Date().toISOString().slice(0, 10) + '.csv', C.aCSV(r.filas, r.columnas)); };
    }
    /* Cuatro resultados distintos, siempre con texto (no solo color). El efecto («se aplicará», «requiere identidad», «sin cambios») sale de la simulación. */
    function etiquetaFila(f, d) {
        if (f.estado === 'bloqueada') return { t: 'Bloqueada por Regulatorio', c: 'bg-rose-100 text-rose-800' };
        if (f.estado === 'invalida') return { t: 'Inválida', c: 'bg-amber-100 text-amber-800' };
        const r = d && d.resultado;
        if (r === 'sin_permiso') return { t: 'Válida, pero requiere identidad verificada', c: 'bg-violet-100 text-violet-800' };
        if (r === 'sin_cambios') return { t: f.accion === 'dejar_pendiente' ? 'Válida, sin cambios (se deja pendiente)' : 'Válida, sin cambios (ya registrada)', c: 'bg-slate-100 text-slate-700' };
        return { t: 'Válida y aplicable', c: 'bg-emerald-100 text-emerald-800' };
    }
    function motivos(f) {
        const lin = (cls, tit, arr) => arr.length ? `<div class="${cls}"><b>${tit}</b> ${esc(arr.join(' · '))}</div>` : '';
        return lin('text-rose-700', 'Regulatorio:', f.motivosRegulatorios || []) + lin('text-amber-800', 'Datos:', f.motivosDatos || f.errores || []) + lin('text-slate-600', 'Aviso:', f.avisos || []);
    }
    /* Paginación de la vista previa: solo presentación. Todas las filas del archivo se validan, se simulan y se cuentan; aquí únicamente se reparte su lista en páginas. */
    const FILAS_POR_PAGINA = 50;
    const listaFilas = n => n.length > 12 ? n.slice(0, 12).join(', ') + '… (' + n.length + ' en total)' : n.join(', ');
    function vistaPrevia() {
        const v = E.vista.v, sim = E.vista.sim; if (!v.estructura.ok) return `<div class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"><b>El archivo no se puede leer.</b> Faltan las columnas: ${esc(v.estructura.faltantes.join(', '))}. No se cambió nada. <button type="button" id="cs-descartar" class="ml-2 min-h-[44px] underline">Cerrar</button></div>`;
        const porFila = new Map((sim.detalle || []).map(d => [d.fila, d])), m = sim.resumen || { aplicadas: 0, sinCambios: 0, requierenIdentidad: 0, invalidas: 0, bloqueadas: 0 }, todas = v.filas;
        const hay = sim.efectivo && m.aplicadas > 0, noSe = m.filas - m.aplicadas;
        const cont = (n, t, cls) => `<div class="rounded-xl border border-slate-200 px-3 py-2"><div class="text-lg font-black tabular-nums ${cls}">${fmt(n)}</div><div class="text-xs font-bold text-slate-600">${t}</div></div>`;
        const aplic = f => f.estado === 'valida' && (porFila.get(f.fila) || {}).resultado === 'aplicada';
        const fila = f => { const e = etiquetaFila(f, porFila.get(f.fila)); return `<tr class="border-b border-slate-100 align-top ${aplic(f) ? 'bg-emerald-50' : ''}"${aplic(f) ? ' data-cs-aplicable' : ''}><td class="py-1 pr-3 tabular-nums">${f.fila}<span class="block break-all font-mono text-slate-500 lg:hidden">${esc(f.id)}</span><span class="block text-slate-500 lg:hidden">${esc(f.accion)}</span></td><td class="hidden pr-3 font-mono lg:table-cell">${esc(f.id)}</td><td class="hidden pr-3 lg:table-cell">${esc(f.accion)}</td><td class="pr-3">${esc(f.skuMaestro)}</td><td class="min-w-[7.5rem] pr-3 lg:min-w-[10rem]"><span class="inline-block rounded-lg px-2 py-0.5 font-bold ${e.c}">${e.t}</span></td><td>${motivos(f)}</td></tr>`; };
        const tarj = f => { const e = etiquetaFila(f, porFila.get(f.fila)); return `<article class="space-y-1.5 rounded-xl border p-3 text-xs ${aplic(f) ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200'}" data-cs-fila-previa${aplic(f) ? ' data-cs-aplicable' : ''}><div class="flex flex-wrap items-center justify-between gap-2"><span class="font-bold">Fila ${f.fila} · ${esc(f.accion || 'sin acción')}</span><span class="rounded-lg px-2 py-0.5 font-bold ${e.c}">${e.t}</span></div><div class="break-all font-mono text-slate-600">${esc(f.id)}</div>${f.skuMaestro ? `<div><span class="text-slate-500">SKU maestro: </span><span class="font-mono">${esc(f.skuMaestro)}</span></div>` : ''}${motivos(f)}</article>`; };
        const bloque = () => {
          const paginas = Math.max(1, Math.ceil(todas.length / FILAS_POR_PAGINA)), pag = Math.min(Math.max(1, E.vista.pag || 1), paginas); E.vista.pag = pag;
          const desde = (pag - 1) * FILAS_POR_PAGINA, hasta = Math.min(todas.length, desde + FILAS_POR_PAGINA), filas = todas.slice(desde, hasta), apPag = filas.filter(aplic).length;
          const nav = (pie) => paginas < 2 ? '' : `<nav aria-label="Paginación de la vista previa${pie ? ' (final de la lista)' : ''}" class="flex flex-wrap items-center justify-center gap-2 text-xs sm:justify-start"><button type="button" data-cs-pag="ant" ${pag <= 1 ? 'disabled' : ''} class="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 font-bold disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">‹ Anterior</button><span role="status" aria-live="polite" class="order-first w-full text-center text-sm font-bold text-slate-700 sm:order-none sm:w-auto sm:flex-1 sm:text-xs">Página ${pag} de ${paginas} · registros ${fmt(desde + 1)}–${fmt(hasta)} de ${fmt(todas.length)}${apPag ? ' · ' + fmt(apPag) + (apPag === 1 ? ' aplicable' : ' aplicables') + ' en esta página' : ''}</span><button type="button" data-cs-pag="sig" ${pag >= paginas ? 'disabled' : ''} class="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 font-bold disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">Siguiente ›</button><label class="inline-flex items-center gap-2 font-bold text-slate-600">Ir a la página <select data-cs-pag-ir class="min-h-[44px] rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal">${Array.from({ length: paginas }, (_, k) => `<option value="${k + 1}" ${k + 1 === pag ? 'selected' : ''}>${k + 1}</option>`).join('')}</select></label></nav>`;
          return nav(false) + `
          <div class="hidden overflow-x-auto md:block"><table class="w-full text-left text-xs"><caption class="sr-only">Resultado de cada fila del archivo</caption><thead><tr class="border-b text-slate-500"><th scope="col" class="py-1 pr-3">Fila<span class="sr-only lg:hidden"> con ID y acción</span></th><th scope="col" class="hidden pr-3 lg:table-cell">ID</th><th scope="col" class="hidden pr-3 lg:table-cell">Acción</th><th scope="col" class="pr-3">SKU maestro</th><th scope="col" class="pr-3">Resultado</th><th scope="col">Motivo</th></tr></thead><tbody>${filas.map(fila).join('')}</tbody></table></div>
          <div class="space-y-2 md:hidden" aria-label="Resultado de cada fila del archivo">${filas.map(tarj).join('')}</div>
          ` + (paginas > 1 ? `<p class="text-xs text-slate-500">Cada página muestra ${FILAS_POR_PAGINA} registros. Al confirmar se consideran los ${fmt(todas.length)} registros, no solo los de esta página.</p>` : '') + nav(true);
        };
        E.vista.bloque = bloque;
        return `<div class="space-y-3 rounded-2xl border border-slate-300 bg-white p-4"><h3 class="text-sm font-black">Vista previa de «${esc(E.vista.archivo)}» <span class="font-normal text-slate-500">(todavía no se cambió nada)</span></h3>
          <p class="text-sm">${fmt(v.resumen.total)} filas: <b class="text-emerald-700">${v.resumen.validas} válidas</b> · <b class="text-amber-700">${v.resumen.invalidas} inválidas</b> · <b class="text-rose-700">${v.resumen.bloqueadas} bloqueadas por Regulatorio</b>.${v.estructura.extras.length ? ' Columnas extra ignoradas: ' + esc(v.estructura.extras.join(', ')) + '.' : ''}</p>
          <div role="group" aria-label="Qué pasará al confirmar" class="space-y-1"><p class="text-xs font-bold text-slate-600">Al confirmar:</p><div class="grid grid-cols-2 gap-2 sm:grid-cols-5">${cont(m.aplicadas, 'se aplicarán', 'text-emerald-700')}${cont(m.requierenIdentidad, 'requieren identidad verificada (no se aplicarán)', 'text-violet-700')}${cont(m.sinCambios, 'sin cambios (ya registradas o «dejar pendiente»)', 'text-slate-700')}${cont(m.invalidas, 'inválidas (no se aplicarán)', 'text-amber-700')}${cont(m.bloqueadas, 'bloqueadas por Regulatorio', 'text-rose-700')}</div>${m.aplicadas ? `<p class="text-sm" data-cs-lista-aplicables><b class="text-emerald-700">Se aplicará${m.aplicadas === 1 ? ' la fila ' : 'n las filas '}${esc(listaFilas(v.filas.filter(aplic).map(f => f.fila)))}</b> (resaltada${m.aplicadas === 1 ? '' : 's'} en verde).</p>` : ''}</div>
          <div id="cs-previa-filas" tabindex="-1" class="scroll-mt-44 space-y-3 outline-none">${bloque()}</div>
          ${hay ? `<label class="flex min-h-[44px] items-start gap-3 text-sm"><input id="cs-confirma" type="checkbox" ${E.vista.marcada ? 'checked' : ''} class="mt-0.5 h-6 w-6 min-h-[24px] min-w-[24px] shrink-0 grow-0"> <span class="min-w-0">Confirmo aplicar ${fmt(m.aplicadas)} ${m.aplicadas === 1 ? 'fila' : 'filas'}. Las otras ${fmt(noSe)} no se aplicarán${m.requierenIdentidad ? ': aprobar y rechazar quedan sin efecto mientras no exista identidad verificada' : ''}.</span></label>` : `<p role="note" class="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"><b>No hay cambios que aplicar.</b> ${m.requierenIdentidad ? 'Las decisiones de aprobar y rechazar necesitan identidad verificada. ' : ''}No se registrará ningún lote.</p>`}
          <div class="flex flex-wrap gap-2"><button type="button" id="cs-aplicar" ${hay ? '' : 'disabled'} class="min-h-[44px] rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600">${hay ? 'Aplicar ' + fmt(m.aplicadas) + (m.aplicadas === 1 ? ' fila' : ' filas') : 'Nada que aplicar'}</button>${v.resumen.invalidas + v.resumen.bloqueadas + m.requierenIdentidad > 0 ? '<button type="button" id="cs-errores" class="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Descargar errores</button>' : ''}<button type="button" id="cs-descartar" class="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Descartar</button></div></div>`;
    }
    function montar(host, ctx) { if (!root.ConciliacionSku || !root.CalendarioContexto) { host.innerHTML = '<div class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">No cargó el módulo de conciliación.</div>'; return; } E.host = host; E.ctx = ctx || {}; if (!E.almacen) recuperar(); host.className = 'panel-vista space-y-4'; pintar(); }
    root.ConciliacionUI = { montar, habilitada, _estado: E };
})(typeof window !== 'undefined' ? window : globalThis);
