/* Accesibilidad compartida: teclado en elementos clicables, nombres accesibles, foco visible y movimiento reducido. */
(function () {
    const st = document.createElement('style');
    st.textContent = '[role="button"]:focus-visible,button:focus-visible,a:focus-visible,select:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid #2563eb;outline-offset:2px;border-radius:6px}' +
        '@media (max-width:639px){.overflow-x-auto table th:first-child{position:sticky;left:0;z-index:2;background:#f8fafc}.overflow-x-auto table td:first-child{position:sticky;left:0;z-index:1;background:#fff;box-shadow:1px 0 0 #e2e8f0}}' +
        '@media (max-width:639px){nav.overflow-x-auto.fm-fade-der{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 34px),transparent)}nav.overflow-x-auto.fm-fade-izq{-webkit-mask-image:linear-gradient(to left,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(to left,#000 calc(100% - 34px),transparent)}nav.overflow-x-auto.fm-fade-der.fm-fade-izq{-webkit-mask-image:linear-gradient(to right,transparent,#000 30px,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(to right,transparent,#000 30px,#000 calc(100% - 34px),transparent)}}' +
        '@media (max-width:639px){.overflow-x-auto.fm-tabla-der{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 32px),transparent)}}' +
        '@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}';
    document.head.appendChild(st);

    const NATIVOS = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|SUMMARY|OPTION)$/;
    function marcar(raiz) {
        if (!raiz || !raiz.querySelectorAll) return;
        raiz.querySelectorAll('[onclick]').forEach(el => {
            if (NATIVOS.test(el.tagName) || el.hasAttribute('role') || el.closest('[data-a11y-skip]')) return;
            el.setAttribute('role', 'button');
            if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
        });
        raiz.querySelectorAll('button:not([aria-label]),a:not([aria-label])').forEach(el => {
            if (!el.textContent.trim() && el.title) el.setAttribute('aria-label', el.title);
        });
        // Campos sin nombre accesible: se usa la etiqueta o el texto vecino (p. ej. "Corte:" o el <label> anterior sin "for")
        raiz.querySelectorAll('input:not([type=hidden]):not([type=file]),select,textarea').forEach(el => {
            if (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby') || (el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label')) return;
            const p = el.parentElement; let t = '';
            const ant = el.previousElementSibling; if (ant && /^(LABEL|SPAN|DIV|P)$/.test(ant.tagName) && ant.textContent.trim().length < 90) t = ant.textContent.trim();
            if (!t && p) { const l = p.querySelector('label,span'); if (l && l !== el && l.textContent.trim().length < 90) t = l.textContent.trim(); }
            if (!t && p && p.parentElement) { const l = p.parentElement.querySelector('label'); if (l) t = l.textContent.trim(); }
            if (!t) t = el.title || el.placeholder || ''; if (t) el.setAttribute('aria-label', t.replace(/[:\s]+$/, ''));
        });
        raiz.querySelectorAll('#toast,#toast-notification,#nube-estado').forEach(el => {
            if (!el.hasAttribute('role')) { el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); }
        });
    }
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = e.target;
        if (el && el.getAttribute && el.getAttribute('role') === 'button' && !NATIVOS.test(el.tagName)) { e.preventDefault(); el.click(); }
    });
    // Pestañas con scroll horizontal: pista visual (degradado) y la pestaña activa se centra al cambiar de vista
    function actualizarFade(nav) { const max = nav.scrollWidth - nav.clientWidth; nav.classList.toggle('fm-fade-der', max > 4 && nav.scrollLeft < max - 4); nav.classList.toggle('fm-fade-izq', nav.scrollLeft > 4); }
    function ajustarTabs() {
        document.querySelectorAll('header nav.overflow-x-auto').forEach(nav => {
            if (!nav._fade) { nav._fade = true; nav.addEventListener('scroll', () => actualizarFade(nav), { passive: true }); }
            const act = nav.querySelector('.border-blue-600'), clave = act ? act.textContent.trim() : '';
            if (act && nav._ultima !== clave) { nav._ultima = clave; nav.scrollLeft = act.offsetLeft - (nav.clientWidth - act.offsetWidth) / 2; }
            actualizarFade(nav);
        });
    }
    // Tablas con scroll horizontal: degradado a la derecha mientras haya más columnas por ver (solo móvil)
    function ajustarTablas() {
        document.querySelectorAll('.overflow-x-auto').forEach(c => {
            if (c.tagName === 'NAV' || !c.querySelector('table')) return;
            if (!c._fadeT) { c._fadeT = true; c.addEventListener('scroll', () => c.classList.toggle('fm-tabla-der', c.scrollWidth - c.clientWidth > 4 && c.scrollLeft < c.scrollWidth - c.clientWidth - 4), { passive: true }); }
            c.classList.toggle('fm-tabla-der', c.scrollWidth - c.clientWidth > 4 && c.scrollLeft < c.scrollWidth - c.clientWidth - 4);
        });
    }
    window.addEventListener('resize', () => { ajustarTabs(); ajustarTablas(); });
    // Campos extra de las acciones (impacto estimado, métrica esperada) y marcas de seguimiento (vista de origen y fecha de cierre)
    const hoyLocal = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    window.accFecha = a => { if (a.estatus === 'Completada') a.fechaCompletada = a.fechaCompletada || hoyLocal(); else delete a.fechaCompletada; };
    window.accExtra = (datos, existente) => {
        const gi = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; }, imp = gi('acc-impacto');
        datos.impacto = imp !== '' && !isNaN(Number(imp)) ? Number(imp) : null; datos.metrica = gi('acc-metrica');
        datos.fechaCompletada = datos.estatus === 'Completada' ? ((existente && existente.fechaCompletada) || hoyLocal()) : null;
        if (!existente) { const v = (typeof S !== 'undefined' && S && S.vista) || (typeof estadoApp !== 'undefined' && estadoApp && estadoApp.vista); if (v) datos.vista = v; }
        if (!existente && !datos.creada) datos.creada = hoyLocal();
        if (!existente && window.accRefPendiente) { datos.ref = window.accRefPendiente.ref; datos.base = window.accRefPendiente.base || null; window.accRefPendiente = null; }
    };

    // Seguimiento de una acción ligada a un renglón (ref): compara lo que había al registrarla (base) contra lo de hoy.
    window.accRefPendiente = null;
    window.accSeg = (ref, actual, defs) => {
        const raiz = (typeof S !== 'undefined' && S && S.acciones) ? S : ((typeof estadoApp !== 'undefined' && estadoApp) ? estadoApp : null), a = raiz && (raiz.acciones || []).find(x => x.ref === ref); if (!a) return null;
        const partes = defs.map(d => { const b = a.base ? a.base[d.k] : null, v = actual[d.k]; if (b === undefined || b === null || v === undefined || v === null || isNaN(b) || isNaN(v)) return null; const dif = v - b, igual = Math.abs(dif) < (d.tol === undefined ? 0.5 : d.tol), mejora = d.mejor === 'bajo' ? dif < 0 : dif > 0;
            return { nombre: d.nombre, antes: d.fmt(b), ahora: d.fmt(v), dif: (dif >= 0 ? '+' : '−') + (d.fmtDif ? d.fmtDif(Math.abs(dif)) : d.fmt(Math.abs(dif))).replace('−', ''), estado: igual ? 'igual' : mejora ? 'mejora' : 'empeora' }; }).filter(Boolean);
        return { a, partes };
    };
    window.accSegHtml = seg => {
        if (!seg) return ''; const e = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), cr = seg.a.creada || seg.a.fechaRef || '', f = cr ? cr.slice(8, 10) + '/' + cr.slice(5, 7) : '—';
        const cls = { mejora: 'bg-emerald-100 text-emerald-800', empeora: 'bg-rose-100 text-rose-800', igual: 'bg-slate-100 text-slate-700' }, txt = { mejora: 'mejora', empeora: 'empeora', igual: 'sin cambio' };
        return `<div class="mt-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 px-2 py-1.5 text-xs text-slate-800 whitespace-normal"><b>Seguimiento:</b> acción del ${f} (${e(seg.a.estatus || 'Pendiente')}). ${seg.partes.length ? seg.partes.map(p => `${e(p.nombre)}: ${e(p.antes)} → <b>${e(p.ahora)}</b> <span class="px-1.5 py-0.5 rounded-full font-bold ${cls[p.estado]}">${p.dif} · ${txt[p.estado]}</span>`).join(' · ') : 'Todavía no hay una cifra para comparar.'}</div>`;
    };
    // Enlace profundo desde Acciones: #vista=<id> abre la herramienta en esa pestaña
    (function () { const m = location.hash.match(/vista=([a-z0-9_-]+)/i); if (!m) return;
        window.addEventListener('load', () => setTimeout(() => { try { if (typeof cambiarVista === 'function' && (document.getElementById('panel-' + m[1]) || document.getElementById('view-' + m[1]))) cambiarVista(m[1]); } catch (e) {} }, 900)); })();
    let pend = false;
    function programar() { if (pend) return; pend = true; setTimeout(() => { pend = false; marcar(document.body); ajustarTabs(); ajustarTablas(); }, 120); }
    function iniciar() { marcar(document.body); ajustarTabs(); ajustarTablas(); new MutationObserver(programar).observe(document.body, { childList: true, subtree: true }); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
