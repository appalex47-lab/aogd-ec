/* Pestaña «Resumen» de Promociones: ¿en total, las promociones suman o restan? Junta ofertas de producto y banners.
   Se carga después de promociones-ofertas.js y usa sus utilidades (S, NUBE, API, esc, fmtM, fmtN, fmtPct, chip, tarjeta, render, resultado).
   El cálculo vive en resumen-calculo.js (sumas ponderadas, partes que cuadran). No pide datos nuevos. */
(function () {
    const RC = window.ResumenCalculo, CC = window.CalendarioCalculo, F = window.Formato;
    if (!RC || !F) { window.vistaResumen = () => '<section class="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert"><strong>Hay una versión vieja guardada en el navegador.</strong> Recarga la página con Ctrl + F5 (o Cmd + Shift + R) para ver esta pestaña.</section>'; window.resumenAlRender = () => {}; return; }
    S.cal = { estado: 'idle', alertas: [], nPlan: 0 };
    const { dec1, conSigno: u, mesCorto: nMes } = F;
    // Iconos de estado (SVG, una sola familia); siempre van con texto al lado
    const ICO = { sube: '<path d="M8 3 14 13H2z"/>', baja: '<path d="M8 13 2 3h12z"/>', igual: '<circle cx="8" cy="8" r="4.5"/>' };
    const ico = k => `<svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" aria-hidden="true" class="inline-block align-[-1px]">${ICO[k]}</svg>`;
    const col = v => v < 0 ? 'text-rose-700' : v > 0 ? 'text-emerald-700' : 'text-slate-700';
    const BTN = 'px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold hover:bg-slate-50';

    async function apiR(metodo, ruta, cuerpo) {
        const { data: { session } } = await NUBE.client.auth.getSession(); if (!session) throw new Error('sin sesión');
        const r = await fetch(API + ruta, { method: metodo, headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
        const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status)); return d;
    }
    // Calendario comercial: solo las alertas (picos sin plan, plan en mes flojo, traslapes). Una lectura por visita; sin reintentos solos.
    async function cargarCal() {
        const c = S.cal; if (S.demo || !CC || c.estado !== 'idle' || !NUBE.activo || !NUBE.client || !S.datos.listo) return;
        c.estado = 'cargando'; render();
        try {
            let t = null; try { const r = await NUBE.client.rpc('calendario_temporada', { top_skus: 400 }); if (!r.error && r.data && r.data.categorias && r.data.skus) t = r.data; } catch (e) { console.warn(e); }
            if (!t) t = await apiR('POST', '/calc/temporada', { top_skus: 400 });   // respaldo: el Worker, como antes
            if (!t.primera || !t.categorias) throw new Error('sin histórico');
            let plan = []; try { plan = ((await apiR('GET', '/plan')).plan || []).filter(p => p.estado !== 'Cancelado'); } catch (e) { console.error(e); }
            const catSku = {}; (t.skus || []).forEach(r => { catSku[r.sku] = r.categoria; });
            c.alertas = CC.alertas(CC.indices(t.categorias, { primera: t.primera, ultima: t.ultima }), plan, hoyISO(), catSku); c.nPlan = plan.length; c.estado = 'ok';
        } catch (e) { console.error(e); c.estado = 'error'; }
        render();
    }
    // Fotos semanales: una lectura por semana (lunes) guardada en Turso para ver la tendencia. Se guarda sola al abrir el Resumen con datos reales.
    const FOTO = { estado: 'idle', lista: [], guardada: '', errGuardar: false };
    async function fotos() {
        if (S.demo || !NUBE.activo || !NUBE.client || !S.datos.listo) return;
        if (FOTO.estado === 'idle') { FOTO.estado = 'cargando'; try { FOTO.lista = (await apiR('GET', '/resumen-foto')).fotos || []; FOTO.estado = 'ok'; } catch (e) { console.error(e); FOTO.estado = 'error'; } render(); return; }
        const f = window._resumenFoto, sem = RC.lunesDe(hoyISO()), clave = sem + JSON.stringify(f || '');
        if (FOTO.estado !== 'ok' || !f || !window._resumenFotoOk || FOTO.guardada === clave) return;
        FOTO.guardada = clave;   // solo se guarda con la lectura estándar (sin sumar las de poca venta) y cuando hay ofertas con veredicto
        try { await apiR('PUT', '/resumen-foto', { semana: sem, datos: f }); FOTO.errGuardar = false; FOTO.lista = [{ semana: sem, datos: f }, ...FOTO.lista.filter(x => x.semana !== sem)]; } catch (e) { console.error(e); FOTO.errGuardar = true; }
        render();
    }
    function bloqueTendencia() {
        if (S.demo || FOTO.estado === 'idle' || FOTO.estado === 'cargando') return '';
        if (FOTO.estado === 'error') return '<div class="rounded-lg bg-white border border-slate-200 p-4"><h3 class="text-sm font-extrabold">Tendencia semanal</h3><p class="mt-1 text-xs text-slate-600">No se pudo leer el historial semanal. El resto del resumen no cambia.</p></div>';
        const filas = RC.tendencia(FOTO.lista, 8), sem = RC.lunesDe(hoyISO());
        const nota = '<p class="text-xs text-slate-600">Cada fila es la última lectura guardada de esa semana (se guarda sola al abrir esta pestaña). La lista de ofertas y los días medidos cambian de una semana a otra: compara la dirección, no el decimal.</p>';
        if (filas.length < 2) return `<div class="rounded-lg bg-white border border-slate-200 p-4 space-y-1"><h3 class="text-sm font-extrabold">Tendencia semanal</h3><p class="text-xs text-slate-700">${filas.length ? 'Ya hay una lectura guardada (' + esc(fechaCorta(filas[0].semana)) + '). Desde la segunda semana aquí se verá si el cambio sube o baja.' : 'Todavía no hay lecturas guardadas. Cada semana se guarda una al abrir esta pestaña con datos reales.'}</p></div>`;
        const fila = r => `<tr class="border-t border-slate-100"><td class="px-3 py-2 font-semibold" data-label="Semana del">${esc(fechaCorta(r.semana))}${r.semana === sem ? ' <span class="text-xs font-normal text-slate-600">(en curso)</span>' : ''}</td>
            <td class="px-2 py-2 text-right num-tabular ${r.of_pct === null ? '' : col(r.of_pct)}" data-label="Cambio en ofertas">${r.of_pct === null ? '—' : fmtPct(r.of_pct)}${r.of_dias !== null && r.of_dias < RC.DIAS_FIRME ? '<span class="block text-xs font-normal text-slate-600">preliminar</span>' : ''}</td>
            <td class="px-2 py-2 text-right num-tabular ${r.dPp === null ? '' : col(r.dPp)}" data-label="Frente a la semana anterior">${r.dPp === null ? '—' : (r.dPp > 0 ? ico('sube') : r.dPp < 0 ? ico('baja') : ico('igual')) + ' ' + u(r.dPp) + ' pp'}</td>
            <td class="px-2 py-2 text-right num-tabular ${r.of_extra_dia === null ? '' : col(r.of_extra_dia)}" data-label="Unidades extra por día">${r.of_extra_dia === null ? '—' : u(r.of_extra_dia)}</td>
            <td class="px-2 py-2 text-right num-tabular" data-label="Con veredicto">${fmtN(r.of_medidas)} de ${fmtN(r.of_total)}</td>
            <td class="px-2 py-2 text-right num-tabular" data-label="Cobertura">${r.of_cobertura === null ? '—' : dec1(r.of_cobertura) + ' %'}</td></tr>`;
        return `<div class="rounded-lg bg-white border border-slate-200 overflow-hidden"><div class="px-4 pt-3 space-y-1"><h3 class="text-sm font-extrabold">Tendencia semanal</h3>${nota}${FOTO.errGuardar ? '<p role="status" class="text-xs text-amber-900">No se pudo guardar la lectura de esta semana; se intentará de nuevo al volver a abrir.</p>' : ''}</div>
            <div class="overflow-x-auto"><table class="w-full text-left text-xs tabla-tarjetas"><thead class="bg-slate-50 text-slate-600"><tr><th scope="col" class="px-3 py-2">Semana del</th><th scope="col" class="px-2 py-2 text-right">Cambio en ofertas</th><th scope="col" class="px-2 py-2 text-right">Frente a la semana anterior</th><th scope="col" class="px-2 py-2 text-right">Unidades extra por día</th><th scope="col" class="px-2 py-2 text-right">Con veredicto</th><th scope="col" class="px-2 py-2 text-right">Cobertura</th></tr></thead><tbody>${filas.map(fila).join('')}</tbody></table></div></div>`;
    }
    window.resumenReintentarCal = function () { S.cal.estado = 'idle'; render(); };
    window.resumenAlRender = function () { cargarCal(); fotos(); };
    window.resumenCopiar = async function () {
        const t = window._resumenTxt || ''; if (!t) return;
        try { await navigator.clipboard.writeText(t); }
        catch (e) { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e2) {} a.remove(); }
        toast('Resumen copiado. Pégalo en un correo o en la minuta.');
    };
    window.resumenIr = function (donde) {
        if (donde === 'resultados') { irVista('resultados'); return; }
        if (donde === 'metodo') { const d = document.getElementById('res-metodo'); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); const t = d.querySelector('summary'); if (t) t.focus(); } return; }
        ofertasAtajo(donde); irVista('ofertas');
    };

    const barra = (v, max) => { const w = max > 0 ? Math.min(100, Math.abs(v) / max * 100) : 0; return `<span class="block h-2 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true"><span class="block h-2 rounded-full ${v < 0 ? 'bg-rose-500' : 'bg-emerald-500'}" style="width:${w.toFixed(1)}%"></span></span>`; };
    function tablaReparto(titulo, nota, grupos, tot, nombre, ordenar) {
        const { filas, resto } = RC.topConResto(grupos, 8, { ordenar: ordenar !== false }), todas = resto ? [...filas, resto] : filas, max = Math.max(0, ...todas.map(g => Math.abs(g.extraDia)));
        const fila = g => `<tr class="border-t border-slate-100"><td class="px-3 py-2 font-semibold" data-label="${esc(nombre)}">${esc(g.k)}</td><td class="px-2 py-2 text-right num-tabular" data-label="Ofertas medidas">${fmtN(g.n)}</td>
            <td class="px-2 py-2 text-right num-tabular font-semibold ${col(g.extraDia)}" data-label="Unidades extra por día">${u(g.extraDia)}</td><td class="px-2 py-2 w-28" data-label="">${barra(g.extraDia, max)}</td>
            <td class="px-2 py-2 text-right num-tabular ${col(g.pct)}" data-label="Cambio">${g.pct === null ? '—' : fmtPct(g.pct)}${g.claro === false ? '<span class="block text-xs font-normal text-slate-600">no concluyente</span>' : ''}</td><td class="px-2 py-2 text-right num-tabular ${col(g.extraVenta)}" data-label="Venta extra">${fmtM(g.extraVenta)}</td></tr>`;
        return `<div class="rounded-lg bg-white border border-slate-200 overflow-hidden"><div class="px-4 pt-3"><h3 class="text-sm font-extrabold">${titulo}</h3><p class="text-xs text-slate-500">${nota}</p></div>
            <div class="overflow-x-auto"><table class="w-full text-left text-xs tabla-tarjetas"><thead class="bg-slate-50 text-slate-500"><tr><th scope="col" class="px-3 py-2">${esc(nombre)}</th><th scope="col" class="px-2 py-2 text-right">Ofertas</th><th scope="col" class="px-2 py-2 text-right">Unidades extra por día</th><th scope="col" class="px-2 py-2"><span class="sr-only">Tamaño</span></th><th scope="col" class="px-2 py-2 text-right">Cambio</th><th scope="col" class="px-2 py-2 text-right">Venta extra</th></tr></thead>
            <tbody>${todas.map(fila).join('')}<tr class="border-t-2 border-slate-300 bg-slate-50 font-bold"><td class="px-3 py-2" data-label="Total">Total</td><td class="px-2 py-2 text-right num-tabular" data-label="Ofertas medidas">${fmtN(tot.n)}</td><td class="px-2 py-2 text-right num-tabular ${col(tot.extraDia)}" data-label="Unidades extra por día">${u(tot.extraDia)}</td><td class="px-2 py-2"></td><td class="px-2 py-2 text-right num-tabular ${col(tot.pct)}" data-label="Cambio">${tot.pct === null ? '—' : fmtPct(tot.pct)}</td><td class="px-2 py-2 text-right num-tabular ${col(tot.extraVenta)}" data-label="Venta extra">${fmtM(tot.extraVenta)}</td></tr></tbody></table></div></div>`;
    }

    window.tablaRepartoOfertas = tablaReparto;

    function bloqueCal() {
        let calHtml = '';
        if (S.demo) calHtml = '<p class="text-xs text-slate-500">El calendario comercial no se incluye en el ejemplo; se ve en su propio tablero.</p>';
        else if (S.cal.estado === 'cargando') calHtml = '<p role="status" class="text-xs text-slate-600">Leyendo el calendario comercial…</p>';
        else if (S.cal.estado === 'error') calHtml = `<p class="text-xs text-slate-600">No se pudo leer el calendario comercial. <button type="button" class="underline font-bold" onclick="resumenReintentarCal()">Reintentar</button></p>`;
        else if (S.cal.estado === 'ok') {
            const A = S.cal.alertas, urg = A.filter(a => a.urgente), lista = [...urg, ...A.filter(a => !a.urgente)].slice(0, 4), ct = t => A.filter(a => a.tipo === t).length;
            calHtml = A.length ? `<p class="text-xs text-slate-700"><strong>${ct('pico-sin-plan')}</strong> pico(s) de temporada sin plan${urg.length ? ` (<strong>${urg.length}</strong> urgente${urg.length > 1 ? 's' : ''})` : ''} · <strong>${ct('plan-en-valle')}</strong> acción(es) en mes flojo · <strong>${ct('traslape')}</strong> traslape(s).</p><ul class="mt-1 space-y-1 text-xs text-slate-600">${lista.map(a => `<li>${a.urgente ? '<strong class="text-rose-700">Urgente:</strong> ' : ''}${esc(a.texto)}</li>`).join('')}</ul><p class="mt-1 text-xs text-slate-500">Detalle y plan completo en el tablero «Calendario comercial».</p>` : `<p class="text-xs text-slate-700">Sin alertas de calendario para los próximos 12 meses${S.cal.nPlan ? '' : ' (todavía no hay plan cargado)'}.</p>`;
        }
        const cal = calHtml ? `<div class="rounded-lg bg-white border border-slate-200 p-4 space-y-1"><h3 class="text-sm font-extrabold">Mirando adelante: calendario comercial</h3>${calHtml}</div>` : '';

        return cal;
    }

    window.vistaResumen = function () {
        const v = S.ventas, listo = S.datos.listo || S.demo;
        const medirOk = S.demo || (listo && v.estado === 'ok');
        const hayOf = S.ofertas.length > 0, iniciadas = S.promos.filter(p => p.desde <= hoyISO());
        let estado = '';
        if (!S.promos.length && !hayOf) return `<section class="space-y-4">${avisosDatos()}<div class="rounded-lg bg-white border border-slate-200 p-6 text-center"><h2 class="text-sm font-extrabold">Todavía no hay nada que resumir</h2><p class="mt-1 text-xs text-slate-600">Registra banners en «Registro» o carga productos en oferta en «Ofertas de producto». El resumen junta el resultado de ambos.</p><div class="mt-3 flex flex-wrap justify-center gap-2"><button class="${BTN}" onclick="irVista('registro')">Registrar un banner</button><button class="${BTN}" onclick="irVista('ofertas')">Cargar ofertas</button></div></div>${bloqueCal()}</section>`;
        if (!listo) estado = `<p role="status" class="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">${esc(S.datos.error || 'Esperando las ventas de Comercial…')}</p>`;
        else if (hayOf && v.estado === 'cargando') estado = '<p role="status" class="text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5">Leyendo las ventas de los productos en oferta…</p>';
        else if (hayOf && v.estado === 'error') estado = `<p role="alert" class="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">${esc(v.error)} <button type="button" onclick="ofertasReintentar()" class="underline font-bold">Reintentar</button></p>`;
        const med = hayOf && medirOk ? ofertasMedidas() : [], pr = listo ? iniciadas.map(p => ({ p, r: resultado(p) })) : [];
        const C = RC.consolidar(med, pr, { incluirPoca: S.incPoca }), O = C.ofertas, B = C.banners, ult = S.datos.ultima;
        const verO = O.medidas > 0 || O.incluidas > 0;

        // ---- 1. Cómo vamos ----
        const tonoO = !verO ? '' : O.claro ? (O.pct > 0 ? 'verde' : 'rojo') : 'ambar';
        const etqO = !verO ? '' : O.claro ? (O.pct > 0 ? ico('sube') + ' Subieron' : ico('baja') + ' Bajaron') : ico('igual') + ' Sin cambio claro';
        const tonoB = B.medidas === 0 || B.pct === null ? '' : B.incremento > 0 && B.funcionaron >= B.noFuncionaron ? 'verde' : B.incremento < 0 ? 'rojo' : 'ambar';
        const porRev = [O.dejaron.n ? `${O.dejaron.n} dejaron de vender (venta que dejó de entrar: ${fmtM(O.dejaron.venta)})` : '', O.sinEfecto.n ? `${O.sinEfecto.n} con descuento alto sin efecto${O.sinEfecto.conDato ? ` (descuento estimado: ${fmtM(O.sinEfecto.regalado)})` : ''}` : ''].filter(Boolean);
        const cards = [
            hayOf ? tarjeta('Cambio en ofertas de producto', verO ? fmtPct(O.pct) : '—', verO ? `${etqO} · ${u(O.extraDia)} unidades por día y ${fmtM(O.extraVenta)} de venta frente a los días previos. ${O.subieron} subieron, ${O.bajaron} ${O.bajaron === 1 ? 'bajó' : 'bajaron'} y ${O.sinCambio} sin cambio claro (${O.incluidas} ofertas).` : 'cuando haya ofertas con veredicto', tonoO) : '',
            iniciadas.length ? tarjeta('Banners y espacios', B.pct === null ? '—' : fmtPct(B.pct), B.medidas ? `${fmtM(B.incremento)} de venta sobre lo esperado · ${B.funcionaron} funcionaron, ${B.noFuncionaron} no (${B.medidas} medidos)` : 'aún sin días suficientes para medir', tonoB) : '',
            hayOf && verO ? tarjeta('Ofertas por revisar', O.revisar, (porRev.length ? porRev.join(' · ') : 'ninguna requiere atención ahora') + ' · <button type="button" onclick="resumenIr(\'metodo\')" class="underline font-bold">Cómo se calcula</button>', O.revisar ? 'ambar' : '') : '',
            hayOf ? tarjeta('Cobertura de la medición', O.cobertura === null ? '—' : `${(O.cobertura * 100).toFixed(0)}%`, `${O.medidas} de ${O.vivas} ofertas iniciadas tienen veredicto${O.futuras ? ` · ${O.futuras} aún no inician` : ''}`, O.cobertura !== null && O.cobertura < .5 ? 'ambar' : '') : ''
        ].filter(Boolean);
        const notas = [];
        if ((verO && O.preliminar) || (B.medidas && B.preliminar)) notas.push(`<strong>Lectura preliminar.</strong> ${verO && O.preliminar ? `Las ofertas medidas llevan una mediana de ${dec1(O.diasMediana)} días` : `Los banners medidos llevan una mediana de ${dec1(B.diasMediana)} días`}: sirve para detectar problemas, pero la conclusión se afirma a partir de unos ${RC.DIAS_FIRME} días, cuando el ruido diario pesa menos.`);
        if (verO && O.concentracion.uTot > 0 && O.concentracion.total >= 10 && O.concentracion.n80 <= Math.max(3, O.concentracion.total * .15)) notas.push(`<strong>Pocos productos pesan mucho.</strong> ${O.concentracion.n80} de ${O.concentracion.total} ofertas con ventas reúnen el 80 % de las unidades vendidas en oferta: el cambio total depende de ellas.`);
        const prelim = notas.map(n => `<div role="note" class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">${n}</div>`).join('');
        const veredicto = verO || B.medidas ? `<p class="text-sm text-slate-900">${verO ? `<strong>Ofertas:</strong> ${fmtPct(O.pct)} en unidades por día y ${fmtM(O.extraVenta)} de venta frente a los días previos${O.claro ? '' : ' (dentro del ruido esperado)'}.` : ''} ${B.medidas ? `<strong>Banners:</strong> ${B.pct === null ? 'sin base' : fmtPct(B.pct)} sobre lo esperado (${fmtM(B.incremento)}).` : ''}${notas.length ? ' Lectura preliminar.' : ''}</p>` : '';
        const dentro = `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">${cards.join('')}</div>${prelim}`;

        // ---- 2. Por qué ----
        const P = O.partes, parte = (n, g, cls) => `<tr class="border-t border-slate-100"><td class="px-3 py-2 font-semibold" data-label="Parte">${n}</td><td class="px-2 py-2 text-right num-tabular" data-label="Ofertas">${fmtN(g.n)}</td><td class="px-2 py-2 text-right num-tabular font-semibold ${cls}" data-label="Unidades extra por día">${u(g.extraDia)}</td><td class="px-2 py-2 text-right num-tabular ${cls}" data-label="Venta extra">${fmtM(g.extraVenta)}</td></tr>`;
        const descomp = verO ? `<div class="rounded-lg bg-white border border-slate-200 overflow-hidden"><div class="px-4 pt-3"><h3 class="text-sm font-extrabold">De dónde sale el cambio neto</h3><p class="text-xs text-slate-500">Lo que ganaron unas ofertas se compensa con lo que perdieron otras. Las tres partes suman el total.</p></div>
            <div class="overflow-x-auto"><table class="w-full text-left text-xs tabla-tarjetas"><thead class="bg-slate-50 text-slate-500"><tr><th scope="col" class="px-3 py-2">Parte</th><th scope="col" class="px-2 py-2 text-right">Ofertas</th><th scope="col" class="px-2 py-2 text-right">Unidades extra por día</th><th scope="col" class="px-2 py-2 text-right">Venta extra</th></tr></thead><tbody>
            ${parte(ico('sube') + ' Subieron', P.subieron, 'text-emerald-700')}${parte(ico('baja') + ' Bajaron', P.bajaron, 'text-rose-700')}${parte(ico('igual') + ' Sin cambio claro', P.sinCambio, 'text-slate-700')}
            <tr class="border-t-2 border-slate-300 bg-slate-50 font-bold"><td class="px-3 py-2" data-label="Neto">Neto</td><td class="px-2 py-2 text-right num-tabular" data-label="Ofertas">${fmtN(O.incluidas)}</td><td class="px-2 py-2 text-right num-tabular ${col(O.extraDia)}" data-label="Unidades extra por día">${u(O.extraDia)}</td><td class="px-2 py-2 text-right num-tabular ${col(O.extraVenta)}" data-label="Venta extra">${fmtM(O.extraVenta)}</td></tr></tbody></table></div>
            ${O.concentracion.uTot > 0 ? `<p class="px-4 pb-3 text-xs text-slate-600"><strong>Concentración:</strong> ${O.concentracion.n80} de ${O.concentracion.total} ofertas con ventas reúnen el 80 % de las unidades vendidas en oferta.</p>` : ''}</div>` : '';
        const reparto = verO ? tablaReparto('Por categoría', 'Cambio en unidades por día de cada categoría contra sus días previos. Las de menor movimiento se juntan en «Otras».', O.categorias, { n: O.incluidas, extraDia: O.extraDia, extraVenta: O.extraVenta, pct: O.pct }, 'Categoría')
            + tablaReparto('Por nivel de descuento', '¿Descontar más rinde más? Compara los tramos entre sí.', O.tramos, { n: O.incluidas, extraDia: O.extraDia, extraVenta: O.extraVenta, pct: O.pct }, 'Descuento', false)
            + tablaReparto('Por mes de oferta', 'Tendencia mes a mes según la fecha de inicio de cada oferta, del más reciente al más antiguo.', [...O.meses].reverse().map(m => ({ ...m, k: nMes(m.k) })), { n: O.incluidas, extraDia: O.extraDia, extraVenta: O.extraVenta, pct: O.pct }, 'Mes', false) : '';
        const discrepa = verO && [...O.categorias, ...O.tramos, ...O.meses].some(g => g.extraDia > 0 && g.extraVenta < 0);
        const repartoHtml = verO ? `<details class="group"><summary class="cursor-pointer py-1 text-sm font-extrabold text-slate-900">Ver por categoría, por nivel de descuento y por mes</summary><div class="mt-2 space-y-4">${discrepa ? '<p class="text-xs text-slate-600" role="note">Un grupo puede subir en unidades y restar en venta: pasa cuando el descuento baja el precio medio más de lo que suben las unidades.</p>' : ''}${reparto}</div></details>` : '';
        const ban = iniciadas.length ? `<div class="rounded-lg bg-white border border-slate-200 p-4 space-y-2"><h3 class="text-sm font-extrabold">Banners y espacios del sitio</h3>
            ${B.medidas ? `<p class="text-xs text-slate-700">De ${B.total} promociones iniciadas se midieron ${B.medidas}: venta real <strong>${fmtM(B.venta)}</strong> contra <strong>${fmtM(B.esperada)}</strong> esperada (${B.pct === null ? 'sin base' : fmtPct(B.pct)}); <strong>${B.funcionaron}</strong> funcionaron, <strong>${B.noFuncionaron}</strong> no y <strong>${B.sinCambio}</strong> sin efecto claro.${B.sinMedir ? ` ${B.sinMedir} aún no tienen días o base suficientes.` : ''}</p>` : `<p class="text-xs text-slate-600">Aún no hay banners con días suficientes para medir.</p>`}
            <p class="text-xs text-slate-500">No se suma a las ofertas de producto: un banner puede llevar a las mismas compras que una oferta, y juntarlas contaría doble.</p></div>` : '';

        // ---- 3. Qué hacer ----
        const acc = [];
        if (O.dejaron.n) acc.push({ imp: O.dejaron.venta, t: `${O.dejaron.n} oferta(s) dejaron de vender`, d: `Vendían en los 28 días previos y llevan 7 días o más sin una venta: la venta diaria que dejó de entrar suma ${fmtM(O.dejaron.venta)}. Revisa que estén publicadas y con stock.`, ir: 'dejaron' });
        if (O.sinEfecto.n) acc.push({ imp: O.sinEfecto.regalado, t: `${O.sinEfecto.n} oferta(s) con descuento alto que no subió las ventas`, d: `Descuento de 20 % o más sin cambio claro hacia arriba${O.sinEfecto.conDato ? `; el descuento estimado entregado en las ${O.sinEfecto.conDato} donde el precio sí bajó es ${fmtM(O.sinEfecto.regalado)}` : ''}. Revisa si conviene bajar el descuento.`, ir: 'sinefecto' });
        if (B.noFuncionaron) acc.push({ imp: Math.abs(B.perdida), t: `${B.noFuncionaron} banner(s) por debajo de lo esperado`, d: `Quedaron ${fmtM(Math.abs(B.perdida))} bajo lo esperado en conjunto: cambia el creativo o libera el espacio.`, ir: 'resultados' });
        if (O.bajaron) acc.push({ imp: null, t: `${O.bajaron} oferta(s) bajaron contra sus días previos`, d: 'Revisa quiebres de stock, precio o eventos que coincidan.', ir: 'peores' });
        if (O.subieron) acc.push({ imp: null, t: `${O.subieron} oferta(s) subieron: ¿repetir o ampliar?`, d: 'Empieza por las de más unidades extra por día.', ir: 'extra' });
        acc.sort((a, b) => (b.imp === null ? -1 : b.imp) - (a.imp === null ? -1 : a.imp));
        const accHtml = acc.length ? `<div class="rounded-lg bg-white border border-slate-200 p-4 space-y-2"><h3 class="text-sm font-extrabold">Qué hacer primero</h3><p class="text-xs text-slate-500">Ordenado por el dinero que está en juego.</p><ul class="divide-y divide-slate-100">${acc.map(a => `<li class="py-2 flex flex-wrap items-start justify-between gap-2"><div class="min-w-0 basis-64 grow"><div class="text-sm font-semibold text-slate-900">${esc(a.t)}</div><div class="text-xs text-slate-500">${esc(a.d)}</div></div><span class="flex flex-wrap gap-2 shrink-0"><button type="button" class="${BTN} shrink-0" onclick="resumenIr('${a.ir}')">Ver el detalle</button>${enlaceAccion(a, 'Resumen')}</span></li>`).join('')}</ul></div>` : '';

        const cal = bloqueCal();
        window._resumenFoto = RC.foto(C); window._resumenFotoOk = RC.hayFoto(C) && !S.incPoca && !S.demo;
        const tend = bloqueTendencia();
        const I = !S.demo && listo ? RC.integridad(S.datos.dias, S.datos.ultima, hoyISO()) : null;
        const integ = !I || !I.hayDatos ? '' : I.alDia
            ? `<p class="text-xs text-slate-600">${ico('igual')} Datos al día: ventas hasta el ${esc(fechaCorta(I.ultima))}, sin días faltantes en los últimos ${I.ventana}.</p>`
            : `<p role="status" class="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"><strong>Revisa los datos antes de leer los números:</strong> las ventas llegan hasta el ${esc(fechaCorta(I.ultima))}${I.atraso > 1 ? ` (hace ${I.atraso} días)` : ''}${I.total ? `; en los últimos ${I.ventana} días faltan ${['Web', 'App'].filter(c => I.faltan[c].length).map(c => `${I.faltan[c].length} en ${c}`).join(' y ')}` : ''}. Lo que falte hace ver las ofertas más flojas de lo real.</p>`;
        window._resumenTxt = RC.texto(C, { corte: ult ? `${ult.slice(8, 10)}/${ult.slice(5, 7)}/${ult.slice(0, 4)}` : '', acciones: acc.map(a => ({ t: a.t, d: a.d })), topCategorias: RC.topConResto(O.categorias, 3).filas.map(g => ({ k: g.k, extraDia: g.extraDia })) });
        const metodo = `<details id="res-metodo" class="rounded-lg bg-white border border-slate-200 p-4"><summary class="cursor-pointer text-sm font-extrabold">Cómo se calcula</summary><ul class="mt-2 list-disc pl-5 space-y-1 text-xs text-slate-700">
            <li><strong>Ofertas de producto:</strong> cada oferta se compara en unidades por día contra los mismos días justo antes (o contra los 28 días previos si el producto vende poco). El cambio total es Σ unidades por día en oferta ÷ Σ unidades por día de la base − 1; no es un promedio de porcentajes.</li>
            <li><strong>Unidades extra por día</strong> = Σ (unidades por día en oferta − en la base). <strong>Venta extra</strong> = Σ (venta en oferta − venta esperada de la base).</li>
            <li><strong>«Subió» o «bajó»</strong> solo si el cambio supera el ruido esperado de esa oferta (mínimo 10 %); si no, es «sin cambio claro». Sin 5 unidades de base se dice «sin base», no un porcentaje.</li>
            <li><strong>Banners:</strong> venta real de la vigencia contra la esperada según los 28 días previos, ajustada por día de la semana; el cambio es Σ incremento ÷ Σ esperado.</li>
            <li><strong>Venta en riesgo</strong> = venta diaria de los 28 días previos × días sin ventas (ofertas que dejaron de vender) + descuento estimado entregado, venta × d ÷ (100 − d), en ofertas con descuento alto sin efecto donde el precio sí bajó.</li>
            <li>Es una comparación antes y después: no prueba causa. Estacionalidad, eventos, quiebres de stock u otras promociones pueden mover el resultado${ult ? `. Ventas hasta el ${fechaCorta(ult)}` : ''}.</li></ul>
            ${hayOf ? `<label class="mt-3 inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer"><input type="checkbox" ${S.incPoca ? 'checked' : ''} onchange="ofertasIncPoca(this.checked)"> Incluir ofertas de poca venta (sin base suficiente) en los totales: son lecturas no concluyentes</label>` : ''}</details>`;

        return `<section class="space-y-4">${avisosDatos()}${estado}
            <div class="flex flex-wrap items-end justify-between gap-2"><div><h2 class="text-sm font-extrabold">Cómo vamos</h2><p class="text-xs text-slate-500">¿Las promociones suman o restan, en total? Ofertas de producto y banners, lado a lado.</p></div>
                <div class="flex flex-wrap gap-2"><button type="button" class="${BTN}" onclick="resumenCopiar()" title="Copia un resumen en texto plano para pegarlo en un correo o una minuta">Copiar resumen</button>${window.Glosario ? `<button type="button" class="${BTN}" onclick="Glosario.abrir()">Glosario</button>` : ''}</div></div>
            ${integ}
            ${veredicto}
            ${dentro}
            ${accHtml}
            ${verO || B.medidas ? `<h2 class="text-sm font-extrabold pt-1">Por qué</h2>${descomp}${repartoHtml}${ban}` : ''}
            ${tend}${cal}${metodo}</section>`;
    };
    // ---- Resumen para «Hoy»: lo que falla, lo que revisar y lo que mejorar, publicado con la misma metodología que las demás herramientas ----
    const PUB = { t: null, ultima: '', en: 0, fallo: false };
    function hallazgosParaHoy() {
        if (S.demo || !S.datos.listo || !NUBE.activo || !NUBE.client) return null;
        const hayOf = S.ofertas.length > 0; if (hayOf && S.ventas.estado !== 'ok') return null;
        const med = hayOf ? ofertasMedidas() : [], pr = S.promos.filter(p => p.desde <= hoyISO()).map(p => ({ p, r: resultado(p) }));
        if (!med.length && !pr.length) return null;
        return RC.hallazgosHoy(RC.consolidar(med, pr, { incluirPoca: false }));
    }
    async function publicarParaHoy() {
        try {
            if (PUB.fallo || !window.PublicarResumen) return;
            const items = hallazgosParaHoy(); if (!items) return;
            const firma = JSON.stringify(items); if (firma === PUB.ultima && Date.now() - PUB.en < 6 * 3600e3) return;
            await window.PublicarResumen.publicar({ client: NUBE.client, tabla: 'promociones_estado', items, filtro: 'Ofertas de producto y banners · lectura estándar' });
            PUB.ultima = firma; PUB.en = Date.now();
        } catch (e) { PUB.fallo = true; console.warn('Promociones: no se pudo publicar el resumen para Hoy', e && e.message || e); }
    }
    (function () { const o = render; render = function () { const r = o.apply(this, arguments); clearTimeout(PUB.t); PUB.t = setTimeout(publicarParaHoy, 4000); return r; }; })();
})();
