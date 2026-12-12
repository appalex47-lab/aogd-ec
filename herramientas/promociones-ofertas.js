/* Vista «Ofertas de producto» del tablero de Promociones: carga de ofertas, lectura de ventas por SKU desde Comercial,
   tabla de resultado y resumen por categoría y nivel de descuento. Se carga después del script principal de Promociones.html
   y usa sus utilidades (S, NUBE, esc, fmtM, fmtN, fmtPct, chip, toast, render, nubeEstado, API). El cálculo vive en ofertas-calculo.js. */
(function () {
    const OC = window.OfertasCalculo, CACHE_OF = 'ofertas_cache_v1';
    if (!OC || !OC.CONST || !OC.CONST.BASE_LARGA || !window.Formato) {   // el navegador guardó una versión vieja de ofertas-calculo.js: se pide recargar en vez de mostrar números mal
        window.vistaOfertas = () => '<section class="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert"><strong>Hay una versión vieja guardada en el navegador.</strong> Recarga la página con Ctrl + F5 (o Cmd + Shift + R) para ver esta pestaña.</section>';
        window.ofertasCargarCache = window.ofertasCargarNube = window.ofertasAlRender = window.ofertasEntrarDemo = window.ofertasSalirDemo = () => {}; return;
    }
    Object.assign(S, { ofertas: [], ordOf: { k: 'desde', d: -1 }, filtroOf: { texto: '', cat: 'todas', ver: 'todos', mes: 'todos' }, ventas: { idx: {}, primera: null, llave: '', estado: 'idle', nombres: {}, error: '' }, cargaOf: { texto: '', previa: null, abierto: false }, editOf: null });
    const V = () => S.ventas;
    const FILTRO_VER = [['todos', 'Todos'], ['bien', 'Subieron'], ['mal', 'Bajaron'], ['neutro', 'Sin cambio claro'], ['sinventas', 'No han vendido nada en la oferta'], ['dejaron', 'Vendían antes y dejaron de vender'], ['sinefecto', 'Descuento alto que no subió'], ['pocaventa', 'Vendieron poco (sin base para medir)'], ['futura', 'Aún no inician']];

    // ---------- Persistencia: la lista vive en Turso (vía Worker); las ventas se leen de Comercial ----------
    const sigOf = o => JSON.stringify([o.sku, o.producto, o.categoria, o.descuento, o.desde, o.hasta || '']);
    const cuerpoOf = o => ({ id: o.id, sku: o.sku, producto: o.producto || '', categoria: o.categoria || 'Sin categoría', descuento: o.descuento, desde: o.desde, hasta: o.hasta || '' });
    const marcarOf = o => { o._sig = sigOf(o); return o; };
    const pendienteOf = () => { try { return localStorage.getItem('ofertas_pendiente') === '1'; } catch (e) { return false; } };
    window.ofertasCargarCache = function () { try { const d = JSON.parse(localStorage.getItem(CACHE_OF) || 'null'); if (Array.isArray(d)) S.ofertas = d; } catch (e) {} };
    const guardarCacheOf = () => { if (S.demo) return; try { localStorage.setItem(CACHE_OF, JSON.stringify(S.ofertas)); } catch (e) {} };
    async function apiOf(metodo, ruta, cuerpo) {
        const { data: { session } } = await NUBE.client.auth.getSession(); if (!session) throw new Error('sin sesión');
        const r = await fetch(API + '/ofertas' + ruta, { method: metodo, headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
        const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || ('HTTP ' + r.status)); e.estado = r.status; throw e; } return d;
    }
    window.ofertasCargarNube = async function () {
        try {
            const j = await apiOf('GET', ''), local = new Map(S.ofertas.map(o => [o.id, o])), pend = pendienteOf(); let migrar = false; try { migrar = !localStorage.getItem('ofertas_en_turso'); } catch (e) {}
            const srv = j.ofertas.map(marcarOf); NUBE.idsOf = new Set(srv.map(o => o.id));
            let lista = srv;
            if (migrar || pend) { const ids = new Set(srv.map(o => o.id)); lista = [...srv.map(o => (pend && local.has(o.id)) ? local.get(o.id) : o), ...[...local.values()].filter(o => !ids.has(o.id)).map(o => { o._sig = undefined; return o; })]; }
            if (S.demo) S.realOf = lista; else S.ofertas = lista;
            try { localStorage.setItem('ofertas_en_turso', '1'); } catch (e) {}
            NUBE.ofertasOk = true; guardarCacheOf(); sincronizarOfertas();
        } catch (e) { console.error(e); NUBE.ofertasOk = false; }
    };
    function persistirOf() { if (S.demo) return; guardarCacheOf(); try { localStorage.setItem('ofertas_pendiente', '1'); } catch (e) {} if (!NUBE.ofertasOk) return; clearTimeout(NUBE.timerOf); NUBE.timerOf = setTimeout(sincronizarOfertas, 800); }
    async function sincronizarOfertas() {
        NUBE.timerOf = null; if (!NUBE.ofertasOk || S.demo) return;   // jamás sincronizar el ejemplo: borraría lo real de la nube
        if (NUBE.guardandoOf) { NUBE.timerOf = setTimeout(sincronizarOfertas, 1500); return; } NUBE.guardandoOf = true;
        try {
            const cambiadas = S.ofertas.filter(o => o._sig !== sigOf(o)), borradas = [...(NUBE.idsOf || [])].filter(id => !S.ofertas.some(o => o.id === id));
            if (cambiadas.length || borradas.length) nubeEstado('Guardando…');
            for (let i = 0; i < cambiadas.length; i += 200) { const lote = cambiadas.slice(i, i + 200); await apiOf('PUT', '', { ofertas: lote.map(cuerpoOf) }); lote.forEach(o => { marcarOf(o); NUBE.idsOf.add(o.id); }); }
            for (let i = 0; i < borradas.length; i += 500) {
                const ids = borradas.slice(i, i + 500);
                try { await apiOf('POST', '/borrar', { ids }); }
                catch (e) { if (e.estado === 404 || e.estado === 405) { for (const id of ids) await apiOf('DELETE', '/' + encodeURIComponent(id)); } else throw e; }   // Worker anterior sin borrado en bloque
                ids.forEach(id => NUBE.idsOf.delete(id));
            }
            try { localStorage.removeItem('ofertas_pendiente'); } catch (e) {} guardarCacheOf(); nubeEstado('Sincronizado', 'ok');
        } catch (e) { console.error(e); nubeEstado('Sin conexión: guardado solo en este equipo', 'error'); toast('No se pudieron guardar las ofertas en la nube' + (e.estado ? ` (${e.message})` : '') + '. Siguen en este equipo y se reintentan al guardar de nuevo.'); }
        finally { NUBE.guardandoOf = false; }
    }

    // ---------- Lectura de ventas por SKU (Comercial) ----------
    window.ofertasAlRender = function () { if (S.vista === 'ofertas' || S.vista === 'resumen') asegurarVentas(); };
    async function asegurarVentas() {
        const v = V(); if (S.demo || !S.ofertas.length || !S.datos.ultima || !NUBE.activo || !NUBE.client) return;
        const skus = [...new Set(S.ofertas.map(o => o.sku))].sort(), ultima = S.datos.ultima, ini = S.ofertas.map(o => OC.ventanaIni(o, ultima)).sort()[0], llave = skus.join('|') + '#' + ini + '#' + ultima;
        if (v.llave === llave && v.estado === 'ok') return;
        if (v.estado === 'error' && v.llaveError === llave) return;   // no reintentar solo: evita un bucle si la lectura falla; el botón «Reintentar» lo reabre
        if (v.estado === 'cargando') { v.repetir = true; return; }
        v.estado = 'cargando'; v.error = ''; render();
        try {
            const filas = [], nombres = {};
            const pr = await NUBE.client.from('comercial_registros').select('fecha').order('fecha', { ascending: true }).limit(1); if (pr.error) throw pr.error;
            for (let i = 0; i < skus.length; i += 60) {
                const lote = skus.slice(i, i + 60);
                for (let pg = 0; ; pg++) {
                    const { data, error } = await NUBE.client.from('comercial_registros').select('fecha,canal,sku,producto,categoria,unidades,venta').in('sku', lote).gte('fecha', ini).lte('fecha', ultima).order('fecha').order('canal').order('sku').range(pg * 1000, pg * 1000 + 999); if (error) throw error;
                    data.forEach(x => { filas.push(x); if (x.producto) nombres[x.sku] = { producto: x.producto, categoria: x.categoria }; });
                    if (data.length < 1000) break;
                }
            }
            Object.assign(v, { idx: OC.indexar(filas), primera: pr.data && pr.data[0] ? pr.data[0].fecha : null, llave, estado: 'ok', nombres });
        } catch (e) { console.error(e); v.estado = 'error'; v.llaveError = llave; v.error = 'No se pudieron leer las ventas por producto. Revisa tu conexión e inténtalo de nuevo.'; }
        const otra = v.repetir; v.repetir = false; render(); if (otra) asegurarVentas();
    }
    window.ofertasReintentar = function () { V().estado = 'idle'; V().llave = ''; render(); };

    // ---------- Cálculo para la vista ----------
    function medirTodas() {
        const v = V(), ctx = { idx: v.idx, ultima: S.datos.ultima, primera: v.primera, eventos: S.datos.eventos || [], otras: S.ofertas, baseAmpliada: S.baseAmpl !== false };
        return S.ofertas.map(o => { const n = v.nombres[o.sku] || {}; return { of: o, nombre: o.producto || n.producto || '', m: OC.medir(o, ctx) }; });
    }
    window.ofertasMedidas = medirTodas;   // para verificar el cálculo desde fuera (pruebas)
    const grupo = x => x.m.estado === 'ok' ? x.m.tono : x.m.estado === 'futura' ? 'futura' : 'sinbase';
    const sinVentas = x => !!x.m.oferta && x.m.estado !== 'futura' && x.m.oferta.u === 0;
    const DESC_ALTO = OC.CONST.DESC_ALTO;
    const sinEfecto = x => x.m.estado === 'ok' && x.of.descuento >= DESC_ALTO && x.m.tono !== 'bien';
    const dejoDeVender = x => !!(x.m.alertaCero && x.m.alertaCero.vendiaAntes);
    function cumpleVer(x, v) { if (v === 'todos') return true; if (v === 'dejaron') return dejoDeVender(x); if (v === 'sinefecto') return sinEfecto(x); if (v === 'sinventas') return sinVentas(x); if (v === 'pocaventa') return (x.m.estado === 'sinbase' || x.m.estado === 'pocos') && !sinVentas(x); return grupo(x) === v; }
    function filtradas(med, sinMes) {
        const f = S.filtroOf, t = f.texto.trim().toLowerCase();
        return med.filter(x => (!t || (x.of.sku + ' ' + x.nombre + ' ' + x.of.categoria).toLowerCase().includes(t)) && (f.cat === 'todas' || x.of.categoria === f.cat) && cumpleVer(x, f.ver) && (sinMes || f.mes === 'todos' || x.of.desde.slice(0, 7) === f.mes));
    }
    // Descuento de ese mismo SKU en el mes calendario anterior y en el mismo mes del año pasado (solo si esas ofertas están cargadas)
    const ymMas = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
    function dctoAntes(o) {
        const ym = o.desde.slice(0, 7), buscar = y => S.ofertas.filter(x => x.sku === o.sku && x.id !== o.id && x.desde.slice(0, 7) === y).sort((a, b) => b.desde.localeCompare(a.desde))[0] || null;
        const mp = buscar(ymMas(ym, -1)), aa = buscar(ymMas(ym, -12));
        return { mp, aa, dMes: mp ? o.descuento - mp.descuento : null, dAnio: aa ? o.descuento - aa.descuento : null };
    }
    const pp = d => d === null ? '' : ` (${d > 0 ? '+' : d < 0 ? '−' : ''}${dec1(Math.abs(d))} pp)`;
    const { MESES, nombreMes, dec1 } = Formato;
    const fCorta = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
    const mval = (x, k) => x.m.estado === 'fechas' || x.m.estado === 'sindatos' ? null : ({ desde: x.of.desde, producto: (x.nombre || x.of.sku).toLowerCase(), descuento: x.of.descuento, vMesP: x.m.mesPasado.v, vMesA: x.m.mesAnioPasado.v, vMesO: x.m.mesOferta.v,
        dPrevio: x.m.dPrevio ?? null, dAnio: x.m.dAnio ?? null, extraDia: x.m.extraDia ?? null, uOferta: x.m.oferta ? x.m.oferta.u : null, difMes: dctoAntes(x.of).dMes, difAnio: dctoAntes(x.of).dAnio }[k] ?? null);
    function ordenar(L) { const { k, d } = S.ordOf; return [...L].sort((a, b) => { const x = mval(a, k), y = mval(b, k); if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * d; }); }
    window.ofertasOrdenar = function (k) { S.ordOf = { k, d: S.ordOf.k === k ? -S.ordOf.d : (k === 'producto' ? 1 : -1) }; render(); const b = document.getElementById('ordof-' + k); if (b) b.focus(); };
    window.ofertasVerDiag = function () { S.ofDiagAbierto = true; render(); const e = document.getElementById('of-diag'); if (e) e.scrollIntoView({ block: 'start' }); };
    window.ofertasOrdenarSel = function (val) { const [k, d] = val.split(':'); S.ordOf = { k, d: +d }; render(); const e = document.getElementById('ordof-sel'); if (e) e.focus(); };
    window.ofertasFiltro = function (k, val) { S.filtroOf[k] = val; render(); const e = document.getElementById('of-f-' + k); if (e) { e.focus(); if (k === 'texto') e.setSelectionRange(val.length, val.length); } };

    // ---------- Carga por pegado o archivo, con revisión antes de guardar ----------
    window.ofertasTexto = function (v) { S.cargaOf.texto = v; };
    window.ofertasArchivo = async function (inp) {
        const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 2e6) { toast('El archivo pesa más de 2 MB.'); inp.value = ''; return; }
        S.cargaOf.texto = await f.text(); inp.value = ''; ofertasRevisar();
    };
    window.ofertasRevisar = function () { S.cargaOf.previa = OC.parsear(S.cargaOf.texto); S.cargaOf.abierto = true; render(); };
    window.ofertasCancelar = function () { S.cargaOf = { texto: '', previa: null, abierto: S.cargaOf.abierto }; render(); };
    function mezclar(filas) {
        let nuevas = 0, actualizadas = 0;
        filas.forEach(n => { const i = S.ofertas.findIndex(o => o.id === n.id || (o.sku === n.sku && o.desde === n.desde)); if (i >= 0) { actualizadas++; S.ofertas[i] = { ...S.ofertas[i], ...n, id: S.ofertas[i].id, producto: n.producto || S.ofertas[i].producto }; } else { nuevas++; S.ofertas.push(n); } });
        return { nuevas, actualizadas };
    }
    window.ofertasGuardarCarga = function () {
        const p = S.cargaOf.previa; if (!p || !p.filas.length) return;
        const r = mezclar(p.filas); S.cargaOf = { texto: '', previa: null, abierto: false }; persistirOf(); render();
        toast(`${r.nuevas} nueva(s) y ${r.actualizadas} actualizada(s)${S.demo ? ' (solo en el ejemplo, no se guarda)' : ''}.`);
    };
    window.ofertasBorrar = function (id) { const o = S.ofertas.find(x => x.id === id); if (!o) return; if (!confirm(`¿Borrar la oferta de ${o.producto || o.sku} del ${fCorta(o.desde)}?`)) return; S.ofertas = S.ofertas.filter(x => x.id !== id); persistirOf(); render(); };
    window.ofertasBorrarVarias = async function (todas) {
        const L = todas ? S.ofertas : filtradas(medirTodas()).map(x => x.of); if (!L.length) return;
        const ok = await Seguimiento.dialogo({ titulo: todas ? `¿Borrar las ${L.length} ofertas?` : `¿Borrar las ${L.length} ofertas que se muestran?`, texto: `Se quitan de la lista${S.demo ? '' : ' y de la nube, en todos los equipos'}. Las ventas de Comercial no se tocan. No se puede deshacer.`, ok: 'Borrar', peligro: true });
        if (!ok) return; const ids = new Set(L.map(o => o.id)); S.ofertas = S.ofertas.filter(o => !ids.has(o.id)); if (S.editOf && ids.has(S.editOf)) S.editOf = null; persistirOf(); render(); toast(`${L.length} oferta(s) borrada(s)${S.demo ? ' (solo en el ejemplo)' : ''}.`);
    };
    window.ofertasAtajo = function (a) {
        const A = { todas: ['todos', 'desde', -1], mejores: ['bien', 'dPrevio', -1], extra: ['todos', 'extraDia', -1], peores: ['mal', 'dPrevio', 1], sinventas: ['sinventas', 'desde', -1], dejaron: ['dejaron', 'desde', -1], sinefecto: ['sinefecto', 'descuento', -1], poca: ['pocaventa', 'uOferta', -1] }[a]; if (!A) return;
        S.filtroOf = { ...S.filtroOf, ver: A[0], ...(a === 'todas' ? { texto: '', cat: 'todas', mes: 'todos' } : {}) }; S.ordOf = { k: A[1], d: A[2] }; render();
    };
    window.ofertasBaseAmpl = function (v) { S.baseAmpl = !!v; render(); };
    window.ofertasIncPoca = function (v) { S.incPoca = !!v; render(); };
    window.ofertasEditar = function (id) { S.editOf = id; S.cargaOf.abierto = true; render(); const e = document.getElementById('of-sku'); if (e) { e.scrollIntoView({ block: 'center' }); e.focus(); } };
    window.ofertasCancelarEdicion = function () { S.editOf = null; render(); };
    window.ofertasGuardarForm = function (ev) {
        ev.preventDefault(); const g = id => String(document.getElementById(id).value ?? '').replace(/[\t\r\n]+/g, ' ').trim(), err = document.getElementById('of-err');
        const p = OC.parsear(['sku', 'producto', 'categoria', 'descuento', 'desde', 'hasta'].join('\t') + '\n' + [g('of-sku'), g('of-prod'), g('of-cat'), g('of-desc'), g('of-desde'), g('of-hasta')].join('\t'));
        if (!p.filas.length) { err.textContent = (p.errores[0] || { msg: 'Revisa los datos.' }).msg; err.classList.remove('hidden'); return; }
        const n = p.filas[0];
        if (S.editOf) { const o = S.ofertas.find(x => x.id === S.editOf); if (o) Object.assign(o, { ...n, id: o.id }); S.editOf = null; } else mezclar([n]);
        persistirOf(); render(); toast('Oferta guardada' + (S.demo ? ' (solo en el ejemplo, no se guarda).' : '.'));
    };
    function plantilla() {
        const enc = 'Producto,SKU,Categoría,% descuento,Fecha de oferta,Fecha fin (opcional)';
        const q = s => /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        const filas = S.demo ? S._demoPlantilla : [['Producto de ejemplo', 'SKU-0001', 'Categoría', '25', fCorta(hoyISO()), ''], ['Otro producto', 'SKU-0002', 'Categoría', '15%', fCorta(hoyISO()), '']];
        return '﻿' + [enc, ...filas.map(f => f.map(q).join(','))].join('\n');
    }
    window.ofertasDescargarPlantilla = function () {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([plantilla()], { type: 'text/csv;charset=utf-8' })); a.download = S.demo ? 'ofertas_ejemplo.csv' : 'plantilla_ofertas.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    window.ofertasUsarEjemplo = function () { S.cargaOf.texto = plantilla().replace(/^﻿/, ''); S.cargaOf.abierto = true; ofertasRevisar(); };

    // ---------- Pantalla ----------
    const inp = 'w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-normal';
    const tonoCls = x => x.m.estado !== 'ok' ? 'bg-slate-100 text-slate-600 border-slate-300' : x.m.tono === 'bien' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : x.m.tono === 'mal' ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-slate-100 text-slate-700 border-slate-300';
    const col = v => v < 0 ? 'text-rose-700' : v > 0 ? 'text-emerald-700' : '';

    function panelCarga() {
        const c = S.cargaOf, p = c.previa, ed = S.editOf ? S.ofertas.find(o => o.id === S.editOf) : null;
        const hayVentana = S.ofertas.length === 0 || c.abierto || p || ed;
        let prev = '';
        if (p) {
            const ex = p.filas.filter(f => S.ofertas.some(o => o.id === f.id || (o.sku === f.sku && o.desde === f.desde))).length;
            prev = `<div class="rounded-lg border ${p.errores.length ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50'} p-3 space-y-2" role="status">
                <p class="text-sm font-bold text-slate-900">${p.filas.length} oferta(s) listas para guardar${p.filas.length ? ` (${p.filas.length - ex} nuevas, ${ex} que actualizan una ya registrada)` : ''}${p.errores.length ? ` · ${p.errores.length} fila(s) con error que no se guardan` : ''}.</p>
                ${(() => { const cam = p.filas.map(f => { const o = S.ofertas.find(x => x.id === f.id || (x.sku === f.sku && x.desde === f.desde)); if (!o) return null; const t = []; if (o.descuento !== f.descuento) t.push(`${dec1(o.descuento)} % → ${dec1(f.descuento)} %`); if ((o.hasta || '') !== (f.hasta || '')) t.push(`fin ${o.hasta ? fCorta(o.hasta) : 'sin fecha'} → ${f.hasta ? fCorta(f.hasta) : 'sin fecha'}`); return t.length ? `${esc(f.sku)}: ${t.join(', ')}` : null; }).filter(Boolean); return `<p class="text-xs text-slate-600">Una oferta se <strong>actualiza</strong> cuando coincide el SKU y la fecha de oferta (se sobrescribe con lo nuevo); con otra fecha se agrega como oferta nueva.${cam.length ? ' Cambian: ' + cam.slice(0, 5).join(' · ') + (cam.length > 5 ? ` y ${cam.length - 5} más` : '') + '.' : ''}</p>`; })()}
                ${p.errores.length ? `<ul class="text-xs text-amber-900 list-disc pl-5 space-y-0.5">${p.errores.slice(0, 12).map(e => `<li>${e.linea ? 'Línea ' + e.linea + ': ' : ''}${esc(e.msg)}</li>`).join('')}${p.errores.length > 12 ? `<li>…y ${p.errores.length - 12} más.</li>` : ''}</ul>` : ''}
                ${p.avisos.length ? `<ul class="text-xs text-slate-700 list-disc pl-5 space-y-0.5">${p.avisos.slice(0, 6).map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
                <div class="flex flex-wrap gap-2"><button type="button" onclick="ofertasGuardarCarga()" ${p.filas.length ? '' : 'disabled'} class="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold disabled:opacity-40">Guardar ${p.filas.length} oferta(s)</button><button type="button" onclick="ofertasCancelar()" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold">Cancelar</button></div></div>`;
        }
        return `<details class="rounded-lg bg-white border border-slate-200" ${hayVentana ? 'open' : ''} ontoggle="S.cargaOf.abierto=this.open"><summary class="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2"><span class="text-sm font-extrabold text-slate-900">${ed ? 'Editar oferta' : 'Cargar ofertas'}</span><span class="text-xs text-slate-500">Pega desde Excel o sube un CSV: Producto, SKU, Categoría, % de descuento y Fecha de oferta (Fecha fin es opcional).</span></summary>
            <div class="px-4 pb-4 space-y-4">
                <div class="space-y-2"><label class="block text-xs font-bold text-slate-600">Pega aquí las filas de Excel, con el encabezado<textarea rows="5" oninput="ofertasTexto(this.value)" placeholder="Producto\tSKU\tCategoría\t% descuento\tFecha de oferta" class="mt-1 ${inp} font-mono text-xs">${esc(c.texto)}</textarea></label>
                    <div class="flex flex-wrap items-center gap-2"><button type="button" onclick="ofertasRevisar()" class="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold">Revisar</button>
                        <label class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold hover:bg-slate-50 cursor-pointer">Subir CSV<input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" class="sr-only" onchange="ofertasArchivo(this)"></label>
                        <button type="button" onclick="ofertasDescargarPlantilla()" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold">${S.demo ? 'Descargar CSV de ejemplo' : 'Descargar plantilla'}</button>
                        ${S.demo ? '<button type="button" onclick="ofertasUsarEjemplo()" class="px-3 py-2 rounded-lg border border-amber-400 bg-white text-xs font-bold text-amber-900">Probar con el ejemplo</button>' : ''}</div></div>
                ${prev}
                <form onsubmit="ofertasGuardarForm(event)" class="space-y-2 border-t border-slate-100 pt-3"><p class="text-xs font-bold text-slate-600">${ed ? 'Editar esta oferta' : 'O agrega una sola'}</p>
                    <div class="grid grid-cols-2 lg:grid-cols-6 gap-2">
                        <label class="text-xs font-bold text-slate-600">SKU<input id="of-sku" required maxlength="40" value="${esc(ed ? ed.sku : '')}" class="mt-1 ${inp}"></label>
                        <label class="text-xs font-bold text-slate-600 col-span-2 lg:col-span-2">Producto<input id="of-prod" maxlength="120" value="${esc(ed ? ed.producto : '')}" class="mt-1 ${inp}"></label>
                        <label class="text-xs font-bold text-slate-600">Categoría<input id="of-cat" maxlength="60" value="${esc(ed ? ed.categoria : '')}" class="mt-1 ${inp}"></label>
                        <label class="text-xs font-bold text-slate-600">% de descuento<input id="of-desc" required inputmode="decimal" value="${esc(ed ? ed.descuento : '')}" class="mt-1 ${inp}"></label>
                        <label class="text-xs font-bold text-slate-600">Fecha de oferta<input id="of-desde" type="date" required value="${esc(ed ? ed.desde : '')}" class="mt-1 ${inp}"></label>
                        <label class="text-xs font-bold text-slate-600">Fecha fin (opcional)<input id="of-hasta" type="date" value="${esc(ed ? ed.hasta : '')}" class="mt-1 ${inp}"></label></div>
                    <p id="of-err" role="alert" class="hidden text-xs font-bold text-rose-700"></p>
                    <div class="flex gap-2"><button type="submit" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold hover:bg-slate-50">${ed ? 'Guardar cambios' : 'Agregar oferta'}</button>${ed ? '<button type="button" onclick="ofertasCancelarEdicion()" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold">Cancelar</button>' : ''}</div></form></div></details>`;
    }

    function barraFiltros(med) {
        const f = S.filtroOf, cats = [...new Set(S.ofertas.map(o => o.categoria))].sort(), meses = [...new Set(S.ofertas.map(o => o.desde.slice(0, 7)))].sort().reverse();
        const sel = (k, opts) => `<select id="of-f-${k}" onchange="ofertasFiltro('${k}',this.value)" class="mt-1 ${inp}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${f[k] === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
        return `<div class="rounded-lg bg-white border border-slate-200 p-4"><div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <label class="text-xs font-bold text-slate-600 col-span-2 lg:col-span-1">Buscar<input id="of-f-texto" type="search" value="${esc(f.texto)}" oninput="ofertasFiltro('texto',this.value)" placeholder="SKU, producto o categoría" class="mt-1 ${inp}"></label>
            <label class="text-xs font-bold text-slate-600">Categoría${sel('cat', [['todas', 'Todas'], ...cats.map(c => [c, c])])}</label>
            <label class="text-xs font-bold text-slate-600">Resultado${sel('ver', FILTRO_VER)}</label>
            <label class="text-xs font-bold text-slate-600">Mes de la oferta${sel('mes', [['todos', 'Todos'], ...meses.map(m => [m, nombreMes(m)])])}</label></div></div>`;
    }

    function tablaResumen(titulo, nota, filas, tot) {
        if (!filas.length) return '';
        if (window.tablaRepartoOfertas && tot) return window.tablaRepartoOfertas(titulo, nota, filas, tot, titulo.startsWith('Por cat') ? 'Categoría' : 'Descuento', titulo.startsWith('Por cat'));
        return `<div class="rounded-lg bg-white border border-slate-200 overflow-hidden"><div class="px-4 py-3"><h2 class="text-sm font-extrabold">${titulo}</h2><p class="text-xs text-slate-500">${nota}</p></div>
            <div class="overflow-x-auto"><table class="w-full text-xs"><thead class="bg-slate-50"><tr><th scope="col" class="px-3 py-2 text-left font-bold text-slate-600">${titulo.startsWith('Por cat') ? 'Categoría' : 'Descuento'}</th><th scope="col" class="px-3 py-2 text-right font-bold text-slate-600">Ofertas</th><th scope="col" class="px-3 py-2 text-right font-bold text-slate-600">Subieron / bajaron</th><th scope="col" class="px-3 py-2 text-right font-bold text-slate-600">Unid./día antes → oferta</th><th scope="col" class="px-3 py-2 text-right font-bold text-slate-600">Cambio</th></tr></thead><tbody>
            ${filas.map(r => `<tr class="border-t border-slate-100"><td class="px-3 py-2 font-semibold">${esc(r.k)}</td><td class="px-3 py-2 text-right num-tabular">${r.n}${S.incPoca && r.medidas !== r.n ? `<span class="block text-xs font-normal text-slate-500">${r.medidas} con veredicto</span>` : ''}</td><td class="px-3 py-2 text-right num-tabular">${r.subieron} / ${r.bajaron}</td><td class="px-3 py-2 text-right num-tabular">${dec1(r.uPrevio)} → ${dec1(r.uOferta)}</td><td class="px-3 py-2 text-right num-tabular font-bold ${r.claro ? col(r.pct) : 'text-slate-500'}">${fmtPct(r.pct)}${r.claro ? '' : '<span class="block text-xs font-normal">no concluyente</span>'}</td></tr>`).join('')}</tbody></table></div></div>`;
    }

    function tablaMeses(med, L) {
        const meses = [...new Set(L.map(x => x.of.desde.slice(0, 7)))].sort().reverse(); if (!meses.length) return '';
        const base = filtradas(med, true), medio = ym => { const g = base.filter(x => x.of.desde.slice(0, 7) === ym); return g.length ? g.reduce((t, x) => t + x.of.descuento, 0) / g.length : null; };
        const celdaPp = (a, b) => a === null || b === null ? '<span class="text-slate-600">—</span>' : `<span class="${col(a - b)}">${(a - b) > 0 ? '+' : (a - b) < 0 ? '−' : ''}${dec1(Math.abs(a - b))} pp</span>`;
        const fl = ymMas;
        return `<div class="rounded-lg bg-white border border-slate-200 overflow-hidden"><div class="px-4 py-3"><h2 class="text-sm font-extrabold">Por mes de oferta</h2><p class="text-xs text-slate-500">Cómo cambió el descuento medio contra el mes anterior y el mismo mes del año pasado (con las ofertas cargadas) y qué tanto movió la venta cada mes.</p></div>
            <div class="overflow-x-auto"><table class="w-full text-xs"><thead class="bg-slate-50"><tr>${['Mes', 'Ofertas', 'Descuento medio', 'vs. mes anterior', 'vs. año pasado', 'Con veredicto', 'Subieron / bajaron', 'Unid./día antes → oferta', 'Cambio'].map((h, i) => `<th scope="col" class="px-3 py-2 ${i ? 'text-right' : 'text-left'} font-bold text-slate-600">${h}</th>`).join('')}</tr></thead><tbody>
            ${meses.map(ym => { const g = L.filter(x => x.of.desde.slice(0, 7) === ym), T = OC.resumen(g, { incluirPoca: S.incPoca }).total, d = medio(ym); return `<tr class="border-t border-slate-100"><td class="px-3 py-2 font-semibold">${esc(nombreMes(ym))}</td><td class="px-3 py-2 text-right num-tabular">${g.length}</td><td class="px-3 py-2 text-right num-tabular">${d === null ? '—' : dec1(d) + ' %'}</td><td class="px-3 py-2 text-right num-tabular">${celdaPp(d, medio(fl(ym, -1)))}</td><td class="px-3 py-2 text-right num-tabular">${celdaPp(d, medio(fl(ym, -12)))}</td><td class="px-3 py-2 text-right num-tabular">${T.medidas ?? 0}</td><td class="px-3 py-2 text-right num-tabular">${T.subieron} / ${T.bajaron}</td><td class="px-3 py-2 text-right num-tabular">${T.n ? dec1(T.uPrevio) + ' → ' + dec1(T.uOferta) : '—'}</td><td class="px-3 py-2 text-right num-tabular font-bold ${T.claro ? col(T.pct) : 'text-slate-500'}">${T.n ? fmtPct(T.pct) : '—'}${T.n && !T.claro ? '<span class="block text-xs font-normal">no concluyente</span>' : ''}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    }
    window.ofertasCSV = function () {
        const L = ordenar(filtradas(medirTodas())), neg = v => v === null || v === undefined || isNaN(v) ? '' : Math.round(v * 1000) / 1000;
        const cab = ['SKU', 'Producto', 'Categoría', '% descuento', 'Desde', 'Hasta', '% mes pasado', 'Dif. vs mes pasado (pp)', '% año pasado', 'Dif. vs año pasado (pp)', 'Venta mes pasado', 'Venta mismo mes año pasado', 'Venta mes de la oferta', 'Unid./día oferta', 'Unid./día antes', 'Unid./día año pasado', 'Cambio vs. días previos', 'Cambio vs. año pasado', 'Unidades extra por día', 'Resultado', 'Base de comparación', 'Avisos'];
        const f = L.map(x => { const a = dctoAntes(x.of), m = x.m, cal = m.porDia && m.estado !== 'futura'; return [x.of.sku, x.nombre, x.of.categoria, x.of.descuento, x.of.desde, x.of.hasta || '', a.mp ? a.mp.descuento : '', neg(a.dMes), a.aa ? a.aa.descuento : '', neg(a.dAnio), m.mesPasado ? Math.round(m.mesPasado.v) : '', m.mesAnioPasado ? Math.round(m.mesAnioPasado.v) : '', m.mesOferta && m.estado !== 'futura' ? Math.round(m.mesOferta.v) : '', cal ? neg(m.porDia.oferta) : '', cal ? neg(m.porDia.previo) : '', cal && !m.sinAnio ? neg(m.porDia.anio) : '', m.estado === 'ok' ? neg(m.dPrevio) : '', m.estado === 'ok' && !m.sinAnio ? neg(m.dAnio) : '', m.estado === 'ok' ? neg(m.extraDia) : '', m.veredicto, m.baseAmpliada ? '28 días previos' : 'mismos días previos', [...(m.alertas || []), ...(sinEfecto(x) ? ['Descuento alto que no subió'] : [])].join(' | ')]; });
        const csv = '﻿' + [cab, ...f].map(r => r.map(c => { const t = String(c ?? '').replace(/^[=+\-@]/, "'$&"); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(',')).join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `Ofertas_de_producto_${hoyISO()}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    function fila(x) {
        const o = x.of, m = x.m, v = V(), ok = m.estado === 'ok', cal = m.estado !== 'fechas' && m.estado !== 'sindatos';
        const det = cal && m.porDia && m.estado !== 'futura' ? `<details class="mt-0.5"><summary class="text-xs text-slate-600 cursor-pointer">Unidades por día</summary><span class="block text-xs text-slate-600 mt-0.5">Unid./día: oferta ${dec1(m.porDia.oferta)} · antes ${dec1(m.porDia.previo)} · año pasado ${m.sinAnio ? '—' : dec1(m.porDia.anio)}${m.dPrecio !== null ? ` · precio medio ${fmtPct(m.dPrecio)}` : ''}</span></details>` : '';
        const alertas = [...(m.alertas || []), ...(sinEfecto(x) ? [`${dec1(o.descuento)} % de descuento y no subió: puede estar regalando margen.`] : [])].map(a => `<span class="block text-xs text-amber-800 mt-0.5">Ojo: ${esc(a)}</span>`).join('');
        const nom = x.nombre || '', vm = (mv, ok2) => cal && ok2 !== false ? fmtM(mv) : '—';
        return `<tr class="border-t border-slate-100 align-top">
            <td class="px-3 py-2" data-label="Producto"><div class="min-w-0"><strong class="text-sm text-slate-900">${esc(nom || o.sku)}</strong><span class="block text-xs text-slate-500">${nom ? 'SKU ' + esc(o.sku) + ' · ' : ''}${esc(o.categoria)}</span>${det}${alertas}</div></td>
            <td class="px-3 py-2 text-right num-tabular font-semibold" data-label="% descuento"><div class="min-w-0">${dec1(o.descuento)} %${(() => { const a = dctoAntes(o); return `<span class="block text-xs font-normal text-slate-500">Mes pasado: ${a.mp ? dec1(a.mp.descuento) + ' %' + pp(a.dMes) : 'sin oferta'}</span><span class="block text-xs font-normal text-slate-500">Año pasado: ${a.aa ? dec1(a.aa.descuento) + ' %' + pp(a.dAnio) : 'sin oferta'}</span>`; })()}</div></td>
            <td class="px-3 py-2 text-right" data-label="Fecha de oferta"><div class="min-w-0">${fCorta(o.desde)}<span class="block text-xs text-slate-500">${o.hasta ? 'al ' + fCorta(o.hasta) : 'sin fecha fin'}</span></div></td>
            <td class="px-3 py-2 text-right num-tabular" data-label="Venta mes pasado"><div class="min-w-0">${vm(cal ? m.mesPasado.v : 0)}${cal ? `<span class="block text-xs text-slate-500">${fmtN(m.mesPasado.u)} unid.</span>` : ''}</div></td>
            <td class="px-3 py-2 text-right num-tabular" data-label="Venta mismo mes año pasado"><div class="min-w-0">${vm(cal ? m.mesAnioPasado.v : 0)}${cal ? `<span class="block text-xs text-slate-500">${fmtN(m.mesAnioPasado.u)} unid.</span>` : ''}</div></td>
            <td class="px-3 py-2 text-right num-tabular" data-label="Venta del mes de la oferta"><div class="min-w-0">${vm(cal ? m.mesOferta.v : 0, m.estado !== 'futura')}${cal && m.estado !== 'futura' ? `<span class="block text-xs text-slate-500">${fmtN(m.mesOferta.u)} unid. al ${fCorta(m.mesOfertaHasta)}</span>` : ''}</div></td>
            <td class="px-3 py-2 text-right num-tabular font-semibold ${ok ? col(m.dPrevio) : ''}" data-label="Cambio vs. días previos"><div class="min-w-0">${ok ? fmtPct(m.dPrevio) : '—'}</div></td>
            <td class="px-3 py-2 text-right num-tabular font-semibold ${ok && m.dAnio !== null ? col(m.dAnio) : 'text-slate-500'}" data-label="Cambio vs. año pasado"><div class="min-w-0">${ok ? (m.sinAnio ? 'Sin base' : fmtPct(m.dAnio)) : '—'}</div></td>
            <td class="px-3 py-2 text-right" data-label="Resultado"><div class="min-w-0">${chip(m.veredicto, tonoCls(x))}</div></td>
            <td class="px-3 py-2 text-right" data-label="Acciones"><div class="min-w-0"><span class="inline-flex gap-1"><button type="button" onclick="ofertasEditar('${esc(o.id)}')" class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold hover:bg-slate-50">Editar</button><button type="button" onclick="ofertasBorrar('${esc(o.id)}')" class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-rose-700 hover:border-rose-400">Borrar</button></span></div></td></tr>`;
    }

    window.vistaOfertas = function () {
        const v = V(), listo = S.datos.listo || S.demo;
        if (!S.ofertas.length) return `<section class="space-y-4">${avisosDatos()}${panelCarga()}<div class="rounded-lg bg-white border border-slate-200 p-6 text-center"><h2 class="text-sm font-extrabold">Aún no hay ofertas de producto</h2><p class="mt-1 text-xs text-slate-600">Carga los productos que pones en oferta, con su SKU, descuento y fecha. El tablero lee su venta de Comercial y mide cuánto cambió.</p></div></section>`;
        let estadoV = '';
        if (!listo) estadoV = `<p role="status" class="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">${esc(S.datos.error || 'Esperando las ventas de Comercial…')}</p>`;
        else if (v.estado === 'cargando') estadoV = '<p role="status" class="text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5">Leyendo las ventas de estos productos en Comercial…</p>';
        else if (v.estado === 'error') estadoV = `<p role="alert" class="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">${esc(v.error)} <button type="button" onclick="ofertasReintentar()" class="underline font-bold">Reintentar</button></p>`;
        const medirOk = S.demo || (listo && v.estado === 'ok');
        const cuerpo = medirOk ? contenido() : '';
        return `<section class="space-y-4">${avisosDatos()}${estadoV}${panelCarga()}${cuerpo}</section>`;
    };
    function contenido() {
        const med = medirTodas(), L = filtradas(med), R = OC.resumen(L, { incluirPoca: S.incPoca }), T = R.total, ult = S.datos.ultima;
        const cards = `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">${tarjeta('Ofertas con veredicto', R.total.medidas, `de ${L.length} en la lista`)}${tarjeta('Subieron', T.subieron, 'unidades por día sobre el umbral', T.subieron ? 'verde' : '')}${tarjeta('Bajaron', T.bajaron, 'bajo el umbral', T.bajaron ? 'rojo' : '')}${tarjeta('Unidades extra por día', T.n ? (T.extraDia > 0 ? '+' : T.extraDia < 0 ? '−' : '') + dec1(Math.abs(T.extraDia)) : '—', T.n ? `${fmtPct(T.pct)} · ${fmtM(T.extraVenta)} en venta frente a los días previos` : 'cuando haya ofertas medidas')}</div>`;
        const cnt = { sinv: L.filter(sinVentas).length, poca: L.filter(x => cumpleVer(x, 'pocaventa')).length, fut: L.filter(x => x.m.estado === 'futura').length, sinMedir: L.filter(x => x.m.estado !== 'ok' && x.m.estado !== 'futura').length };
        const diag = L.length > R.total.medidas ? `<div class="rounded-lg border border-slate-200 bg-white p-4 space-y-2" role="note"><h2 class="text-sm font-extrabold text-slate-900">Por qué no todas tienen veredicto (${L.length - R.total.medidas} de ${L.length})</h2>
            <p class="text-xs text-slate-700">Para dar un veredicto hacen falta <strong>3 días</strong> de oferta y al menos <strong>5 unidades</strong> vendidas en los mismos días justo antes. Con productos de poca rotación, una ventana corta casi nunca llega a 5.</p>
            <ul class="text-xs text-slate-700 list-disc pl-5 space-y-0.5"><li><strong>${fmtN(cnt.sinv)}</strong> no han vendido nada durante la oferta${cnt.sinv ? ' (filtro «No han vendido nada en la oferta»)' : ''}.</li><li><strong>${fmtN(cnt.poca)}</strong> sí vendieron, pero antes vendían menos de 5 unidades en esos días: no hay base para decir si subió.</li>${cnt.fut ? `<li><strong>${fmtN(cnt.fut)}</strong> aún no inician.</li>` : ''}</ul>
            <p class="text-xs text-slate-500">La ventana va de la fecha de oferta a la última venta cargada${ult ? ' (' + fCorta(ult) + ')' : ''}; cada día que pasa se completa más. Mientras, los totales de abajo pueden sumar las unidades de las de poca venta para tener una lectura por categoría.</p>
            <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer"><input type="checkbox" ${S.incPoca ? 'checked' : ''} onchange="ofertasIncPoca(this.checked)"> Incluir en los totales las ofertas de poca venta (se suman sus unidades)</label></div>` : '';
        const dej = L.filter(dejoDeVender), sef = L.filter(sinEfecto), dato = sef.filter(x => x.of.descuento < 100 && x.m.dPrecio !== null && x.m.dPrecio < -x.of.descuento / 200), regalado = dato.reduce((t, x) => t + x.m.oferta.v * x.of.descuento / (100 - x.of.descuento), 0);
        const fechas = {}; L.forEach(x => { fechas[x.of.desde] = (fechas[x.of.desde] || 0) + 1; }); const [fcomun, ncomun] = Object.entries(fechas).sort((a, b) => b[1] - a[1])[0] || ['', 0], masivas = ncomun >= 10 && ncomun >= L.length * 0.4;
        const aviso = (tono, html) => `<div class="rounded-lg border ${tono === 'rojo' ? 'border-rose-200 bg-rose-50 text-rose-900' : 'border-amber-200 bg-amber-50 text-amber-900'} px-4 py-3 text-xs" role="note">${html}</div>`;
        const sinVer = L.length - R.total.medidas, avisos = [
            dej.length ? aviso('rojo', `<strong>${fmtN(dej.length)}</strong> oferta(s) vendían antes y llevan ${OC.CONST.DIAS_CERO} días o más sin una sola venta desde que empezó la oferta: revisa que estén publicadas, con stock y con el precio correcto. <button type="button" onclick="ofertasAtajo('dejaron')" class="underline font-bold">Verlas</button>`) : '',
            sef.length ? aviso('ambar', `<strong>${fmtN(sef.length)}</strong> oferta(s) con ${DESC_ALTO} % o más de descuento <strong>no subieron</strong> sus unidades${dato.length ? `: el descuento otorgado en ${fmtN(dato.length)} de ellas (cuyo precio sí bajó) se estima en <strong>${fmtM(regalado)}</strong> (venta de la oferta × d ÷ (100 − d); es una estimación sin costos)` : ''}. <button type="button" onclick="ofertasAtajo('sinefecto')" class="underline font-bold">Verlas</button>`) : '',
            sinVer > 0 ? aviso('ambar', `<strong>${fmtN(sinVer)}</strong> de ${fmtN(L.length)} ofertas aún no tienen veredicto. <button type="button" onclick="ofertasVerDiag()" class="underline font-bold">Ver por qué</button>`) : '',
            masivas ? aviso('ambar', `<strong>${fmtN(ncomun)}</strong> de ${fmtN(L.length)} ofertas empiezan el mismo día (${fCorta(fcomun)}). Comparten fechas, temporada y eventos, así que su cambio se mezcla: lee los totales por categoría y descuento más que cada oferta suelta.`) : ''].join('');
        const AT = [['todas', 'Todas'], ['mejores', 'Mejor cambio'], ['extra', 'Más unidades extra por día'], ['peores', 'Peor cambio']];
        const atajos = `<div class="flex flex-wrap items-center gap-2" role="group" aria-label="Atajos de lista"><span class="text-xs font-bold text-slate-600">Ver rápido:</span>${AT.map(([a, n]) => `<button type="button" onclick="ofertasAtajo('${a}')" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold hover:bg-slate-50">${n}</button>`).join('')}<label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer sm:ml-auto"><input type="checkbox" ${S.baseAmpl !== false ? 'checked' : ''} onchange="ofertasBaseAmpl(this.checked)"> Usar 28 días previos como base en productos de poca venta</label></div>`;
        const ord = ordenar(L);
        const COL = [['producto', 'Producto', 'text-left'], ['descuento', '% desc.', 'text-right'], ['desde', 'Fecha de oferta', 'text-right'], ['vMesP', 'Venta mes pasado', 'text-right'], ['vMesA', 'Venta mismo mes año pasado', 'text-right'], ['vMesO', 'Venta del mes de la oferta', 'text-right'], ['dPrevio', 'Cambio vs. días previos', 'text-right'], ['dAnio', 'Cambio vs. año pasado', 'text-right']];
        const { k, d } = S.ordOf, th = ([c, n, al]) => `<th scope="col" aria-sort="${k === c ? (d > 0 ? 'ascending' : 'descending') : 'none'}" class="px-3 py-2 ${al} font-bold text-slate-600 align-bottom"><button type="button" id="ordof-${c}" onclick="ofertasOrdenar('${c}')" class="font-bold hover:text-slate-900 ${k === c ? 'text-slate-900' : ''}">${n}${k === c ? (d > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
        const opcOrden = [['desde', 'Fecha de oferta'], ...COL.map(c => [c[0], c[1]]), ['extraDia', 'Unidades extra por día'], ['uOferta', 'Unidades vendidas en la oferta'], ['difMes', 'Cambio de descuento vs. mes pasado'], ['difAnio', 'Cambio de descuento vs. año pasado']].filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i).map(([c, n]) => [c, c === k ? d : -1, n + (c === k ? (d > 0 ? ' ↑' : ' ↓') : '')]);
        const tabla = `<div class="rounded-lg bg-white border border-slate-200 overflow-hidden"><div class="px-4 py-3"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="text-sm font-extrabold">Productos en oferta (${L.length}${L.length !== S.ofertas.length ? ' de ' + S.ofertas.length : ''})</h2>
            <div class="flex flex-wrap gap-2"><button type="button" onclick="ofertasCSV()" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold hover:bg-slate-50">Descargar CSV${L.length !== S.ofertas.length ? ' (filtrado)' : ''}</button>${L.length !== S.ofertas.length && L.length ? `<button type="button" onclick="ofertasBorrarVarias(false)" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-rose-700 hover:border-rose-400">Borrar las ${L.length} mostradas</button>` : ''}<button type="button" onclick="ofertasBorrarVarias(true)" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-rose-700 hover:border-rose-400">Borrar todas (${S.ofertas.length})</button></div></div>
            <p class="text-xs text-slate-500">Las ventas son de Comercial${ult ? ' hasta el ' + fCorta(ult) : ''}. «Cambio» compara las unidades por día de la oferta contra los mismos días justo antes y contra las mismas fechas del año pasado (alineadas por día de la semana). Es una comparación antes y después: no prueba que la oferta sea la causa.</p>
            <label class="mt-2 block text-xs font-bold text-slate-600 sm:max-w-xs">Ordenar por<select id="ordof-sel" onchange="ofertasOrdenarSel(this.value)" class="mt-1 ${inp}">${opcOrden.map(([c, dd, n]) => `<option value="${c}:${dd}" ${k === c && d === dd ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
            ${L.length ? `<div class="overflow-x-auto"><table class="w-full text-xs tabla-tarjetas tabla-ofertas"><thead class="bg-slate-50"><tr>${COL.map(th).join('')}<th scope="col" class="px-3 py-2 text-right font-bold text-slate-600 align-bottom">Resultado</th><th scope="col" class="px-3 py-2 text-right font-bold text-slate-600 align-bottom"><span class="sr-only">Acciones</span></th></tr></thead><tbody>${ord.map(fila).join('')}</tbody></table></div>` : '<p class="px-4 pb-4 text-xs text-slate-600">Ninguna oferta coincide con los filtros.</p>'}</div>`;
        const reparto = `<details id="of-diag" class="rounded-lg border border-slate-200 bg-white" ${S.ofDiagAbierto ? 'open' : ''} ontoggle="S.ofDiagAbierto = this.open"><summary class="px-4 py-3 text-sm font-extrabold text-slate-900 cursor-pointer">Diagnóstico y reparto (categoría, descuento y mes)</summary><div class="p-4 pt-0 space-y-4">${diag}<div class="grid lg:grid-cols-2 gap-4">${tablaResumen('Por categoría', 'Unidades por día de las ofertas medidas, sumadas, contra los días previos.', R.categorias, T)}${tablaResumen('Por nivel de descuento', 'Qué tanto mueve la venta cada tramo de descuento.', R.tramos, T)}</div>${tablaMeses(med, L)}</div></details>`;
        return `${barraFiltros(med)}${cards}${avisos ? `<div class="space-y-2">${avisos}</div>` : ''}${atajos}${tabla}${reparto}`;
    }

    // ---------- Modo ejemplo: ofertas y ventas inventadas, sin tocar lo real ----------
    function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const semilla = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
    function poisson(l, r) { if (l > 40) return Math.max(0, Math.round(l + Math.sqrt(l) * (r() + r() + r() - 1.5) * 1.15)); const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
    function demoOfertas(hoy) {
        const d = n => OC.suma(hoy, n), FD = [.9, 1.05, 1.02, 1, 1.03, 1.1, .9], P = [
            ['D-1001', 'Vitamina C 500 mg ×60', 'Vitaminas', 3, 180, 30, -40, -26, 1.1, 1],
            ['D-1002', 'Omega 3 1000 mg ×90', 'Vitaminas', 2.5, 320, 20, -33, -19, .5, 1],
            ['D-1003', 'Protector solar FPS 50', 'Cuidado personal', 4, 260, 25, -60, -46, -.35, 1],
            ['D-1004', 'Shampoo anticaspa 400 ml', 'Cuidado personal', 5, 120, 10, -28, -14, .02, .1],
            ['D-1005', 'Termómetro digital', 'Salud', 1.2, 150, 15, -20, -6, .9, 1],
            ['D-1006', 'Gel antibacterial 500 ml', 'Higiene', 6, 85, 20, -12, null, .4, 1],
            ['D-1007', 'Pañales etapa 3 ×64', 'Bebés', 3.5, 410, 12, -92, -80, .6, 1],
            ['D-1008', 'Colágeno hidrolizado 300 g', 'Vitaminas', 2, 390, 25, -10, null, .8, 1],
            ['D-1009', 'Crema para manos 100 ml', 'Cuidado personal', .04, 75, 20, -30, -16, 0, 1],
            ['D-1010', 'Multivitamínico niños ×60', 'Vitaminas', 2, 210, 20, -2, null, .3, 1],
            ['D-1011', 'Cepillo dental eléctrico', 'Higiene', 1, 540, 30, 5, 19, 0, 1],
            ['D-1012', 'Probiótico 30 cápsulas', 'Vitaminas', 1.8, 480, 40, -55, -41, 1.6, 1],
            ['D-1013', 'Mascarilla facial hidratante', 'Cuidado personal', 2.2, 95, 35, -22, -8, .15, 1],
            ['D-1002', 'Omega 3 1000 mg ×90', 'Vitaminas', 2.5, 320, 25, -25, -12, .2, 1]
        ];
        const ofertas = P.map(([sku, prod, cat, , , desc, a, b], i) => ({ id: 'demo-of' + i, sku, producto: prod, categoria: cat, descuento: desc, desde: d(a), hasta: b === null ? '' : d(b) }));
        const ev = { desde: d(-90), hasta: d(-86) }, filas = [], ini = d(-500), fin = d(-1);
        const skus = {}; P.forEach(p => { skus[p[0]] = p; });
        const fechas = []; for (let f = ini; f <= fin; f = OC.suma(f, 1)) fechas.push(f);
        Object.values(skus).forEach(([sku, , , lam, precio]) => {
            const mias = ofertas.filter(o => o.sku === sku), real = P.filter(p => p[0] === sku);
            fechas.forEach((f, i) => {
                if (sku === 'D-1008' && f < d(-45)) return;   // producto nuevo: sin ventas el año pasado
                let l = lam * FD[new Date(f + 'T12:00:00Z').getUTCDay()] * (1 + i / fechas.length * .15), pr = precio, enO = false;
                if (f >= ev.desde && f <= ev.hasta) l *= 1.5;
                mias.forEach((o, j) => { if (f >= o.desde && f <= (o.hasta || fin)) { const cfg = real.filter(p => d(p[6]) === o.desde)[0] || real[j]; l *= 1 + cfg[8]; pr *= 1 - o.descuento / 100 * cfg[9]; enO = true; } });
                const r = mulberry(semilla(sku + i)), u = poisson(l, r); if (u > 0) filas.push({ sku, fecha: f, unidades: u, venta: Math.round(u * pr * (1 + (r() - .5) * .02)) });
            });
        });
        const plantilla = [[ofertas[0].producto, ofertas[0].sku, ofertas[0].categoria, '30%', fCorta(d(-40)), fCorta(d(-26))], [ofertas[11].producto, ofertas[11].sku, ofertas[11].categoria, '0.4', fCorta(d(-55)), ''],
            ['Producto con descuento mal escrito', 'D-1099', 'Higiene', 'abc', fCorta(d(-5)), ''], ['Producto con fecha imposible', 'D-1098', 'Higiene', '20', '31/02/' + hoy.slice(0, 4), '']];
        return { ofertas, idx: OC.indexar(filas), primera: ini, plantilla, nombres: Object.fromEntries(Object.values(skus).map(p => [p[0], { producto: p[1], categoria: p[2] }])) };
    }
    window.ofertasEntrarDemo = function (hoy) {
        const r = demoOfertas(hoy); S.realOf = S.ofertas; S.realVentas = S.ventas; S.realFiltroOf = { ...S.filtroOf }; S.realCarga = S.cargaOf;
        S.ofertas = r.ofertas; S.ventas = { idx: r.idx, primera: r.primera, llave: 'demo', estado: 'ok', nombres: r.nombres, error: '' }; S._demoPlantilla = r.plantilla;
        S.filtroOf = { texto: '', cat: 'todas', ver: 'todos', mes: 'todos' }; S.cargaOf = { texto: '', previa: null, abierto: false }; S.editOf = null; S.ordOf = { k: 'desde', d: -1 };
    };
    window.ofertasSalirDemo = function () {
        S.ofertas = S.realOf || []; S.ventas = S.realVentas || { idx: {}, primera: null, llave: '', estado: 'idle', nombres: {}, error: '' }; S.filtroOf = S.realFiltroOf || { texto: '', cat: 'todas', ver: 'todos', mes: 'todos' };
        S.cargaOf = S.realCarga || { texto: '', previa: null, abierto: false }; S.realOf = S.realVentas = S.realFiltroOf = S.realCarga = S._demoPlantilla = null; S.editOf = null;
        if (NUBE.ofertasOk && pendienteOf()) persistirOf();
    };
})();
