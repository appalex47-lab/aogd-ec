/* Eventos comerciales y registro de descargas de clientes, compartidos por Tráfico y Conversión y Comercial.
   Cada página llama a Seguimiento.init({ cfg: () => S.config, guardar: () => { persistirEstado(); renderTodo(); } }). */
window.Seguimiento = (function () {
    let usuarioActual = '';
    let H = { cfg: () => ({}), guardar: () => {}, nube: () => null };
    const TABLA = 'eventos_comerciales';
    const cl = () => { try { return H.nube && H.nube(); } catch (e) { return null; } };
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const corta = iso => { const [, m, d] = String(iso || '').split('-'); return d ? `${d}/${m}` : '—'; };
    const suma = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    const lista = () => Array.isArray(H.cfg().eventos) ? H.cfg().eventos : [];
    const eventoEn = f => lista().find(e => e.desde && f >= e.desde && f <= (e.hasta || e.desde)) || null;
    function nombresEn(ini, fin) { const s = new Set(); for (let f = ini; f <= fin; f = suma(f, 1)) { const e = eventoEn(f); if (e) s.add(e.nombre); } return [...s]; }
    function diasExcluidos(bIni, bFin) { let n = 0; for (let f = bIni; f <= bFin; f = suma(f, 1)) if (eventoEn(f)) n++; return n; }
    // Cuadro de diálogo propio (sustituye a alert, confirm y prompt del navegador). Devuelve una promesa: valor del campo, true o false.
    function dialogo({ titulo, texto, campo, valor, ok, peligro }) {
        return new Promise(res => {
            const d = document.createElement('div'); d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'sg-dlg-t');
            d.className = 'fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4';
            d.innerHTML = `<form class="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-5"><h3 id="sg-dlg-t" class="text-sm font-extrabold text-slate-900">${esc(titulo)}</h3>${texto ? `<p class="mt-1.5 text-xs text-slate-600">${esc(texto)}</p>` : ''}
                ${campo ? `<label class="block mt-3 text-xs font-bold text-slate-600">${esc(campo)}<input id="sg-dlg-in" maxlength="40" value="${esc(valor || '')}" class="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal"></label><p id="sg-dlg-err" class="hidden mt-1 text-xs font-bold text-rose-700"></p>` : ''}
                <div class="mt-4 flex justify-end gap-2"><button type="button" data-no class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50">Cancelar</button><button type="submit" class="px-3 py-1.5 rounded-xl text-white text-xs font-bold ${peligro ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-700'}">${esc(ok || 'Aceptar')}</button></div></form>`;
            const cerrar = v => { d.remove(); res(v); };
            d.querySelector('[data-no]').onclick = () => cerrar(campo ? null : false);
            d.onkeydown = e => { if (e.key === 'Escape') cerrar(campo ? null : false); };
            d.querySelector('form').onsubmit = e => { e.preventDefault(); if (!campo) return cerrar(true); const v = d.querySelector('#sg-dlg-in').value.trim(); if (!v) { const er = d.querySelector('#sg-dlg-err'); er.textContent = 'Escribe tu nombre para continuar.'; er.classList.remove('hidden'); return; } cerrar(v); };
            document.body.appendChild(d); (d.querySelector('#sg-dlg-in') || d.querySelector('[data-no]')).focus();
        });
    }
    const aviso = (id, msg) => { const f = document.getElementById(id); if (!f) return; let p = document.getElementById('ev-err'); if (!p) { p = document.createElement('p'); p.id = 'ev-err'; p.setAttribute('role', 'alert'); p.className = 'w-full text-xs font-bold text-rose-700'; f.closest('form').appendChild(p); } p.textContent = msg; };
    return {
        init(h) { H = Object.assign({ nube: () => null }, h); },
        // Lista única compartida por Comercial, Tráfico y Demanda (tabla eventos_comerciales). Sin nube (demostración o sin conexión) la lista es local.
        async sincronizar() {
            const c = cl(); if (!c) return;
            try {
                const { data, error } = await c.from(TABLA).select('id,nombre,desde,hasta').order('desde'); if (error) throw error;
                const locales = lista().filter(e => e.id && e.nombre && e.desde && e.hasta);
                if (!data.length && locales.length) {   // primera vez: sube lo que esta herramienta ya tenía
                    const { error: e2 } = await c.from(TABLA).upsert(locales.map(e => ({ id: e.id, nombre: e.nombre, desde: e.desde, hasta: e.hasta }))); if (e2) throw e2; return;
                }
                const igual = JSON.stringify(data) === JSON.stringify([...lista()].sort((a, b) => a.desde.localeCompare(b.desde)).map(e => ({ id: e.id, nombre: e.nombre, desde: e.desde, hasta: e.hasta })));
                if (!igual) { H.cfg().eventos = data.map(e => ({ id: e.id, nombre: e.nombre, desde: e.desde, hasta: e.hasta })); H.guardar(); }
            } catch (e) { console.error('Eventos compartidos:', e); }
        },
        dialogo,
        eventoEn,
        // Aviso para el resumen: el periodo toca un evento y/o el benchmark dejó fuera días de eventos
        aviso(ini, fin, bIni, bFin) {
            const n = nombresEn(ini, fin), x = diasExcluidos(bIni, bFin); if (!n.length && !x) return '';
            return `<p class="text-xs text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-2.5 py-1.5">${n.length ? `Este periodo incluye ${esc(n.join(', '))}: sus días pueden ser atípicos. ` : ''}${x ? `El benchmark no usa ${x} día${x === 1 ? '' : 's'} de eventos anteriores.` : ''}</p>`;
        },
        htmlEventos() {
            const L = [...lista()].sort((a, b) => (a.desde || '').localeCompare(b.desde || ''));
            return `<div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"><h3 class="text-sm font-extrabold text-slate-900">Eventos comerciales</h3>
                <p class="text-xs text-slate-600 leading-relaxed">Los días de un evento (Buen Fin, Hot Sale, una campaña fuerte) no se usan en el benchmark contra el que se compara el periodo, para que no distorsionen las alertas. El resumen avisa cuando el periodo toca un evento. ${cl() ? 'Esta lista es única y se comparte con Comercial, Tráfico y Conversión y Demanda: un evento que agregues aquí excluye sus días del comparativo en las tres herramientas. La Revisión Diaria no usa eventos.' : 'Sin conexión a la nube esta lista solo existe en este navegador y solo afecta a esta herramienta; con la nube activa se comparte con Comercial, Tráfico y Conversión y Demanda.'}</p>
                <form onsubmit="Seguimiento.agregar(event)" class="flex flex-wrap items-end gap-2 text-xs">
                    <label class="flex flex-col gap-0.5 font-bold text-slate-600">Evento<input id="ev-nombre" required maxlength="60" placeholder="Buen Fin" class="rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal w-44"></label>
                    <label class="flex flex-col gap-0.5 font-bold text-slate-600">Desde<input id="ev-desde" type="date" required class="rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal"></label>
                    <label class="flex flex-col gap-0.5 font-bold text-slate-600">Hasta<input id="ev-hasta" type="date" required class="rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-normal"></label>
                    <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Agregar</button></form>
                <ul class="divide-y divide-slate-100">${L.length ? L.map(e => `<li class="py-2 flex items-center justify-between gap-3 text-sm"><span><strong class="text-slate-900">${esc(e.nombre)}</strong> <span class="text-xs text-slate-500">${corta(e.desde)} – ${corta(e.hasta || e.desde)} · ${(e.desde || '').slice(0, 4)} · ${diasExcluidos(e.desde, e.hasta || e.desde)} ${diasExcluidos(e.desde, e.hasta || e.desde) === 1 ? 'día excluido' : 'días excluidos'} del comparativo</span></span><button type="button" onclick="Seguimiento.quitar('${esc(e.id)}')" aria-label="Quitar ${esc(e.nombre)}" class="px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:border-rose-400 hover:text-rose-700">Quitar</button></li>`).join('') : '<li class="py-3 text-xs text-slate-500">Aún no hay eventos. Agrega las fechas de Buen Fin, Hot Sale o campañas.</li>'}</ul></div>`;
        },
        async agregar(e) {
            e.preventDefault(); const n = document.getElementById('ev-nombre').value.trim(), d = document.getElementById('ev-desde').value, h = document.getElementById('ev-hasta').value;
            if (!n || !d || !h) { aviso('ev-nombre', 'Completa el nombre y las dos fechas.'); return; }
            if (h < d) { aviso('ev-nombre', '"Hasta" no puede ser anterior a "Desde". Corrige las fechas.'); return; }
            const cruza = lista().find(x => x.desde && d <= (x.hasta || x.desde) && h >= x.desde);
            if (cruza) { aviso('ev-nombre', `Las fechas se traslapan con «${cruza.nombre}» (${corta(cruza.desde)} – ${corta(cruza.hasta || cruza.desde)}). Ajusta las fechas o quita ese evento primero.`); return; }
            const nuevo = { id: 'e' + Date.now().toString(36), nombre: n, desde: d, hasta: h }, c = cl();
            if (c) { const { error } = await c.from(TABLA).insert(nuevo); if (error) { aviso('ev-nombre', 'No se pudo guardar el evento en la nube. Revisa tu conexión e inténtalo de nuevo.'); return; } }
            H.cfg().eventos = [...lista(), nuevo]; H.guardar();
        },
        async quitar(id) {
            const e = lista().find(x => x.id === id); if (!e) return; const n = diasExcluidos(e.desde, e.hasta || e.desde);
            if (!await dialogo({ titulo: `¿Quitar «${e.nombre}»?`, texto: `Sus ${n} ${n === 1 ? 'día volverá' : 'días volverán'} a entrar al comparativo y las alertas pueden cambiar.`, ok: 'Quitar', peligro: true })) return;
            const c = cl(); if (c) { const { error } = await c.from(TABLA).delete().eq('id', id); if (error) { await dialogo({ titulo: 'No se pudo quitar el evento', texto: 'Falló la conexión con la nube; el evento sigue en la lista. Inténtalo de nuevo.', ok: 'Entendido' }); return; } }
            H.cfg().eventos = lista().filter(x => x.id !== id); H.guardar();
        },
        // ---- Descargas de listas con identificadores de clientes ----
        // Devuelve una promesa: true si la persona confirma y escribe su nombre; false si cancela. Sin nombre no hay descarga.
        async confirmarClientes() {
            let previo = ''; try { previo = localStorage.getItem('aogd_usuario') || ''; } catch (e) {}
            const u = await dialogo({ titulo: 'Descargar archivo con clientes', texto: 'Contiene Cliente_ID y pedidos. Úsalo solo para análisis o seguimiento internos. Se anota tu nombre, la fecha y el archivo.', campo: '¿Quién descarga?', valor: previo, ok: 'Descargar' });
            if (!u) return false; usuarioActual = u.slice(0, 40); try { localStorage.setItem('aogd_usuario', usuarioActual); } catch (e) {} return true;
        },
        usuario() { if (usuarioActual) return usuarioActual; try { return localStorage.getItem('aogd_usuario') || 'Sin nombre'; } catch (e) { return 'Sin nombre'; } },
        registrarDescarga(que, n) { const c = H.cfg(), l = Array.isArray(c.descargas) ? c.descargas : []; l.unshift({ f: new Date().toISOString(), por: this.usuario(), que, n }); c.descargas = l.slice(0, 200); H.guardar(); },
        htmlDescargas() {
            const L = Array.isArray(H.cfg().descargas) ? H.cfg().descargas : [];
            return `<div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"><h3 class="text-sm font-extrabold text-slate-900">Registro de descargas de archivos con clientes</h3>
                <p class="text-xs text-slate-600 leading-relaxed">Los archivos con Cliente_ID y pedido (machote completo) quedan registrados aquí: fecha, quién y qué. El nombre lo escribe quien descarga y no se verifica. Se guardan las últimas 200. Úsalos solo para análisis o seguimiento internos y no los compartas fuera del equipo.</p>
                <div class="overflow-x-auto"><table class="w-full text-left text-xs num-tabular"><thead class="bg-slate-50 uppercase text-slate-500"><tr><th class="px-3 py-2">Fecha</th><th class="px-2 py-2">Quién</th><th class="px-2 py-2">Qué</th><th class="px-2 py-2 text-right">Filas</th></tr></thead><tbody>${L.length ? L.slice(0, 50).map(d => `<tr class="border-t border-slate-100"><td class="px-3 py-2 whitespace-nowrap">${esc(new Date(d.f).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }))}</td><td class="px-2 py-2 font-semibold">${esc(d.por)}</td><td class="px-2 py-2">${esc(d.que)}</td><td class="px-2 py-2 text-right">${new Intl.NumberFormat('es-MX').format(d.n)}</td></tr>`).join('') : '<tr><td colspan="4" class="px-3 py-4 text-slate-500">Todavía no se ha descargado ningún archivo con clientes.</td></tr>'}</tbody></table></div></div>`;
        }
    };
})();
