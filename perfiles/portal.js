// Perfiles del equipo dentro del portal: Inicio, Procesos y flujos, Tableros y herramientas, Documentación.
// Se carga después del script principal de index.html y lee directo sus arreglos (processDocsData, kpisData, raciRows…):
// no hay copia del contenido ni paso de extracción. Los textos «Por validar» son propuestas y se marcan.
(function () {
    const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const ir = (ruta, txt) => `<a class="ds-link" href="#ir=${ruta}">${txt}</a>`;
    const pv = '<span class="ds-pill is-warn is-plain">Por validar</span>';
    const tabla = (cab, filas) => `<div class="ds-table-wrap"><table class="ds-table ds-table-stack"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map((c, i) => `<td data-label="${esc(cab[i])}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const tarjeta = (titulo, cuerpo, id, meta) => `<section class="ds-card"${id ? ` id="${id}"` : ''}><div class="ds-card-h"><h2>${titulo}</h2>${meta ? `<span class="ds-card-meta">${meta}</span>` : ''}</div><div class="ds-card-b">${cuerpo}</div></section>`;
    const cab = (titulo, texto) => `<div class="ds-card"><div class="ds-card-b"><h1 class="ds-t-h1">${titulo}</h1><p class="ds-lead">${texto}</p></div></div>`;
    const grid = (n, items) => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(${n}px,1fr));gap:var(--ds-s-3)">${items.join('')}</div>`;

    const paso = (t, d, fondo) => `<div style="border:1px solid var(--ds-line);border-radius:var(--ds-r-2,8px);padding:var(--ds-s-3);background:${fondo || 'var(--ds-surface)'}"><b class="ds-t-strong">${t}</b><div class="ds-mut" style="margin-top:var(--ds-s-1)">${d}</div></div>`;
    const flujo = () => grid(170, [
        paso('Analista', 'Observa, valida, investiga, diagnostica y recomienda.', 'var(--ds-ok-bg)'),
        paso('Entregable', 'Información confiable, evidencia, hallazgos y recomendaciones.'),
        paso('Gerencia', 'Evalúa, decide, prioriza, coordina y da dirección.', 'var(--ds-acc-bg)'),
        paso('Resultado', 'Acciones comerciales implementadas y objetivos que se persiguen.'),
        paso('Retroalimentación', 'El Analista mide el resultado, documenta el impacto y lo comunica para futuras decisiones.', 'var(--ds-ok-bg)')
    ]) + '<p class="ds-mut" style="margin:var(--ds-s-3) 0 0">El Analista no es un segundo Gerente, y el Gerente no rehace el análisis operativo.</p>';

    function inicio() {
        const resp = fourPilarsData.reduce((s, p) => s + p.items.length, 0);
        const perfil = (nombre, etiqueta, clase, lema, enfoque, resultado, existe, no, ruta) => `<section class="ds-card"><div class="ds-card-h"><h2>${nombre}</h2><span class="ds-pill ${clase}">${etiqueta}</span></div><div class="ds-card-b ds-stack">
            <div class="ds-t-h2">${lema}</div>
            <p><b class="ds-t-strong">Enfoque.</b> ${enfoque}</p>
            <p><b class="ds-t-strong">Resultado que busca.</b> ${resultado}</p>
            <p><b class="ds-t-strong">Existe para</b> ${existe} ${pv}</p>
            <p class="ds-mut">${no}</p>
            <div><a class="ds-btn ds-btn-sm" href="#ir=perfiles/${ruta}">Ver perfil completo</a></div></div></section>`;
        return `<div class="ds-stack">${cab('Perfiles del equipo de E-commerce', 'Dos puestos que se complementan: uno dirige y hace crecer el negocio digital; el otro vigila, investiga y explica para que las decisiones se tomen con información confiable.')}
        <div class="ds-grid ds-grid-2">
            ${perfil('Gerente de E-commerce y Canales Digitales', 'Dirección', 'is-info', 'Dirigir y hacer crecer', 'Alcanzar las metas comerciales, establecer prioridades, tomar decisiones y coordinar la operación de los canales digitales.', heroGoals.map(o => esc(String(o.title).toLowerCase())).join(', ') + ': cumplir y hacer crecer las ventas por canal.', 'que alguien responda por las metas comerciales digitales y coordine a las áreas que intervienen.', 'No administra CRM ni campañas, no programa, no maneja inventarios ni autoriza precios.', 'gerente')}
            ${perfil('Analista de E-commerce', 'Control y análisis', 'is-ok', 'Vigilar, investigar y explicar', 'Controlar el desempeño, validar información, investigar desviaciones, diagnosticar, recomendar acciones y medir resultados.', 'Información confiable, hallazgos con evidencia, recomendaciones y la medición de si cada acción funcionó.', 'que la Gerencia decida con evidencia y para detectar y explicar a tiempo lo que se sale de lo esperado.', 'No define prioridades, no aprueba precios ni programa; investiga y escala, no corrige sistemas.', 'analista')}
        </div>
        ${tarjeta('Cómo se complementan', '<p class="ds-mut" style="margin:0 0 var(--ds-s-3)">Un ciclo: el Analista informa, la Gerencia decide y el Analista mide qué pasó.</p>' + flujo())}
        ${tarjeta('Dónde profundizar', `<div class="ds-stack" style="gap:0">${[
            ['#ir=hoy', 'Hoy', 'El tablero del día: acciones para hoy, actividades del Analista y del Gerente, y si los datos están al día.'],
            ['#ir=perfiles/gerente', 'Gerente', `${fourPilarsData.length} pilares, ${resp} responsabilidades, límites de decisión.`],
            ['#ir=perfiles/analista', 'Analista', `${analystTasksData.length} actividades en 5 áreas, con su entregable y su indicador.`],
            ['#ir=perfiles/procesos', 'Procesos y flujos', `${processDocsData.length} procesos y políticas, cadencias y escalamiento.`],
            ['#ir=perfiles/tableros', 'Tableros y herramientas', `${TABLEROS.length} tableros con su uso en cada perfil.`],
            ['#ir=perfiles/documentacion', 'Documentación', `${kpisData.length} indicadores, ${raciRows.length} matrices RACI, ${glossaryTerms.length} términos.`]
        ].map(([h, t, d], i) => `<a href="${h}" class="ds-row-click" style="display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:var(--ds-s-1) var(--ds-s-4);padding:var(--ds-s-3) 0;${i ? 'border-top:1px solid var(--ds-line);' : ''}text-decoration:none;color:inherit"><b class="ds-link">${t}</b><span class="ds-mut">${d}</span></a>`).join('')}</div>`)}</div>`;
    }

    function procesos() {
        return `<div class="ds-stack">${cab('Procesos y flujos', 'Cómo se mueve el trabajo entre los dos puestos: ciclos de decisión, cadencias, escalamiento y los procesos y políticas documentados.')}
        ${tarjeta('El ciclo entre Analista y Gerente', flujo())}
        ${tarjeta('Cadencias de seguimiento', `<div class="ds-grid ds-grid-2">${reglasCadencia.map(c => `<div><h3 class="ds-t-h3">${esc(c.tema)}</h3><p class="ds-mut" style="margin:var(--ds-s-1) 0 var(--ds-s-2)">${esc(c.lema)}</p><ul class="ds-list" style="list-style:disc;padding-left:var(--ds-s-5)">${c.pasos.map(p => `<li><b class="ds-t-strong">${esc(p.cuando)}.</b> ${esc(p.pregunta)} ${esc(p.entrega ? '→ ' + p.entrega : '')}</li>`).join('')}</ul></div>`).join('')}</div>
            <p style="margin:var(--ds-s-3) 0 0">${ir('gerente/operacion', 'Operación, cadencia y crisis (Gerente)')} · ${ir('analista/agenda', 'Agenda y cadencias (Analista)')} · ${ir('gerente/hub', 'Simulador de escalamiento')}</p>`)}
        ${tarjeta(`${processDocsData.length} procesos, políticas y formatos`, `<div class="ds-table-wrap"><table class="ds-table ds-table-stack"><thead><tr><th>Código</th><th>Tipo</th><th>Nombre</th><th>Responsable</th><th>Estado</th></tr></thead><tbody>${processDocsData.map(p => `<tr><td data-label="Código">${esc(p.code)}</td><td data-label="Tipo">${esc(p.typeLabel)}</td><td data-label="Nombre"><b class="ds-t-strong">${esc(p.title)}</b><div class="ds-mut">${esc(p.summary)}</div></td><td data-label="Responsable">${esc(p.owner)}</td><td data-label="Estado">${esc(p.status)}</td></tr>`).join('')}</tbody></table></div><p style="margin:var(--ds-s-3) 0 0">${ir('gerente/procesos', 'Abrir el texto completo de cada documento')}</p>`)}</div>`;
    }

    // Los tableros y su descripción salen de los paneles de Herramientas del propio portal.
    const IDS = ['tablero', 'trafico', 'comercial', 'demanda', 'promociones', 'calendario', 'acciones', 'guia'];
    const CLAVES = { tablero: 'revision diaria', trafico: 'trafico', comercial: 'comercial', demanda: 'demanda', promociones: 'promociones', calendario: 'calendario', acciones: 'acciones' };
    let TABLEROS = [];
    function leerTableros() {
        TABLEROS = IDS.map(id => { const p = document.getElementById('tool-panel-' + id); if (!p) return null; const h = p.querySelector('h2'), d = p.querySelector('p'), f = p.querySelector('[data-src]'); return { id, titulo: h ? h.textContent.trim() : id, descripcion: d ? d.textContent.trim().replace(/\s+/g, ' ') : '', archivo: f ? f.getAttribute('data-src') : null }; }).filter(Boolean);
    }
    function tableros() {
        return `<div class="ds-stack">${cab('Tableros y herramientas', `Los ${TABLEROS.length} tableros del portal, para qué sirven y cuánto los usa el Analista en su catálogo de actividades.`)}
        <div class="ds-grid ds-grid-3">${TABLEROS.map(t => { const k = CLAVES[t.id], n = k ? analystTasksData.filter(a => norm([a.tool, a.input, a.deliverable].join(' ')).includes(k)).length : null;
            return `<section class="ds-card"><div class="ds-card-b ds-stack"><h3 class="ds-t-h3">${esc(t.titulo)}</h3><p>${esc(t.descripcion)}</p>${n === null ? '' : `<div><span class="ds-pill is-ok is-plain">Analista</span> <span class="ds-mut">Mencionado en ${n} de ${analystTasksData.length} actividades.</span></div>`}<div>${ir('herramientas/' + t.id, 'Abrir en el portal')}</div></div></section>`; }).join('')}</div>
        ${tarjeta('Herramientas del Analista', `<div class="ds-grid ds-grid-2">${ecosystemToolsData.map(h => `<div><b class="ds-t-strong">${esc(h.title)}</b><div class="ds-mut">${esc(h.badge)}</div><div>${esc(h.desc)}</div></div>`).join('')}</div>`)}</div>`;
    }

    function documentacion() {
        const niveles = [...new Set(kpisData.map(k => k.label))];
        return `<div class="ds-stack">${cab('Documentación', 'Indicadores, matrices, fuentes de verdad y glosario. Lo que respalda a los dos perfiles.')}
        <div class="ds-row" style="align-items:center"><input type="search" id="perf-buscar" class="ds-input" style="max-width:420px" placeholder="Buscar en toda la documentación" aria-label="Buscar en la documentación"><span class="ds-mut" id="perf-cuenta"></span></div>
        ${tarjeta(`${kpisData.length} indicadores en ${niveles.length} niveles`, niveles.map(n => `<h3 class="ds-t-h3" style="margin:var(--ds-s-3) 0 var(--ds-s-2)">${esc(n)}</h3>${tabla(['Indicador', 'Frecuencia', 'Qué mide'], kpisData.filter(k => k.label === n).map(k => [k.title, k.target, k.desc]))}`).join(''), 'perf-kpis')}
        ${tarjeta(`Responsabilidades (RACI): ${raciRows.length} procesos`, tabla(['Proceso', 'Papel de E-commerce', 'Área'], raciRows.map(r => [r.proc, r.ecom, r.area])) + `<p style="margin:var(--ds-s-3) 0 0">Más matrices (autoridad, gobierno de datos, calidad de datos) en ${ir('gerente/hub', 'Hub, gobernanza y equipo')}.</p>`, 'perf-raci')}
        ${tarjeta(`Bloques de trabajo del Analista: ${analystBlocks.length}`, `<p class="ds-mut" style="margin:0 0 var(--ds-s-3)">Las ${analystTasksData.length} actividades del catálogo se agrupan en ${analystBlocks.length} bloques de trabajo: varias actividades comparten bloque. El bloque es la unidad con la que se calcula la carga y la capacidad semanal; la actividad es la unidad de entregable e indicador. No es una diferencia por corregir.</p>` + tabla(['Bloque', 'Nombre', 'Frecuencia y compromiso', 'Entregable', 'Indicador'], analystBlocks.map(b => [b.id, b.title, (b.freq || '') + ' · ' + (b.commitment || ''), b.entregable || '', b.kpi || ''])), 'perf-bloques')}
        ${tarjeta('Fuentes de verdad', tabla(['Pregunta', 'Fuente oficial'], sourceOfTruthRows.map(r => [r.q, r.src])), 'perf-fuentes')}
        ${tarjeta(`Glosario (${glossaryTerms.length} términos)`, tabla(['Término', 'Definición'], glossaryTerms.map(g => [g.term, g.def])), 'perf-glosario')}</div>`;
    }
    function filtrarDoc() {
        const q = norm(document.getElementById('perf-buscar').value); let n = 0, total = 0;
        document.querySelectorAll('#perfiles-contenido tbody tr').forEach(tr => { total++; const ok = !q || norm(tr.textContent).includes(q); tr.hidden = !ok; if (ok) n++; });
        document.getElementById('perf-cuenta').textContent = q ? `${n} de ${total} filas coinciden.` : '';
    }


    // ---------- Perfil con índice (Gerente y Analista) ----------
    const prop = t => `<div class="ds-notice is-warn"><div>${pv} ${t}</div></div>`;
    const bloques = (k, B) => B.map((b, i) => `<section class="ds-card" id="perf-${k}-${b[2]}" data-b="${b[2]}" style="scroll-margin-top:var(--ds-s-4)"><div class="ds-card-h"><h2>${esc(b[0])}</h2></div><div class="ds-card-b ds-stack">${b[1]}</div></section>`).join('');
    function perfilBase(k, nombre, etiqueta, clase, lema, B) {
        const otro = k === 'g' ? ['analista', 'Analista'] : ['gerente', 'Gerente'];
        return `<div class="ds-stack"><div class="ds-mut"><a class="ds-link" href="#ir=perfiles/inicio">Perfiles del equipo</a> › ${esc(nombre)}</div>
        <div class="ds-card"><div class="ds-card-b ds-stack"><div class="ds-row" style="align-items:center;gap:var(--ds-s-3)"><h1 class="ds-t-h1">${esc(nombre)}</h1><span class="ds-pill ${clase}">${etiqueta}</span></div><div class="ds-t-h2">${esc(lema)}</div>
            <div class="ds-row"><a class="ds-btn ds-btn-sm" href="#ir=perfiles/${otro[0]}">Ver al ${otro[1]}</a><a class="ds-btn ds-btn-sm ds-btn-ghost" href="#ir=perfiles/inicio">Volver a la vista general</a></div></div></div>
        <div style="display:grid;grid-template-columns:minmax(180px,230px) minmax(0,1fr);gap:var(--ds-s-4);align-items:start" class="perf-layout">
            <nav class="ds-nav perf-indice" aria-label="Bloques del perfil" style="position:sticky;top:var(--ds-s-4)">${B.map((b, i) => `<a class="ds-nav-item" href="#perf-${k}-${b[2]}" data-b="${b[2]}"><span>${i + 1}. ${esc(b[0])}</span></a>`).join('')}</nav>
            <div class="ds-stack" style="min-width:0">${bloques(k, B)}</div></div></div>`;
    }
    function activarIndice(c) {
        const enlaces = [...c.querySelectorAll('.perf-indice a')]; if (!enlaces.length) return;
        enlaces.forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ block: 'start' }); }));
        if (!('IntersectionObserver' in window)) return;
        const marcar = id => enlaces.forEach(a => { const on = a.dataset.b === id; a.classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        const vistos = new Map();
        const io = new IntersectionObserver(es => { es.forEach(e => vistos.set(e.target.dataset.b, e.isIntersecting ? e.boundingClientRect.top : null)); const sel = [...vistos].filter(([, t]) => t !== null).sort((a, b) => b[1] - a[1])[0]; if (sel) marcar(sel[0]); }, { rootMargin: '0px 0px -60% 0px' });
        c.querySelectorAll('section[data-b]').forEach(sec => io.observe(sec)); marcar(enlaces[0].dataset.b);
    }
    // Texto del Gerente que vive en el HTML de su pestaña «Estrategia y pilares»: se lee de ahí, no se copia.
    const filasDe = id => { const sec = document.getElementById(id) && document.getElementById(id).closest('section'); return sec ? [...sec.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent.replace(/\s+/g, ' ').trim())) : []; };
    const metaGerente = () => { const o = {}; document.querySelectorAll('#mgr-panel-estrategia .ds-meta > div').forEach(d => { const dd = d.querySelector('dd').cloneNode(true); dd.querySelectorAll('button').forEach(b => b.remove()); o[d.querySelector('dt').textContent.trim()] = dd.textContent.replace(/\s+/g, ' ').trim(); }); return o; };
    const siNo = (si, no, extra) => `<div class="ds-grid ds-grid-2"><div><h3 class="ds-t-h3" style="margin-bottom:var(--ds-s-2)">Qué sí hace</h3>${tabla(['Frente', 'Qué hace'], si)}</div><div><h3 class="ds-t-h3" style="margin-bottom:var(--ds-s-2)">Qué no hace</h3>${tabla(['Frente', 'Área dueña'], no)}</div></div>${extra || ''}`;
    const lista = items => `<ul class="ds-list" style="list-style:disc;padding-left:var(--ds-s-5)">${items.join('')}</ul>`;

    function perfilGerente() {
        const m = metaGerente(), lema = (document.querySelector('#mgr-panel-estrategia .ds-lead') || {}).textContent || '';
        const prop1 = [...document.querySelectorAll('section[aria-labelledby="h-limites"] .ds-prose p')].map(p => p.textContent.replace(/\s+/g, ' ').trim()).join(' ');
        const nResp = fourPilarsData.reduce((n, p) => n + p.items.length, 0), nAct = Object.values(routineData).reduce((n, x) => n + x.tasks.length, 0);
        const B = [
            ['Identidad y propósito', `<p>${esc(lema.trim())}</p><p>${esc(prop1)}</p><p class="ds-mut">Puesto: Gerente de E-commerce y Canales Digitales. Área: Gerencia de E-commerce y Canales Digitales (el nombre del área y el del puesto no son variantes: «Gerencia» es la función y «Gerente» es quien la dirige).</p>
                <dl class="ds-kv"><dt>Reporta a</dt><dd>${esc(m['Reporta a'])}</dd><dt>Equipo directo</dt><dd>${esc(m['Equipo directo'])}</dd><dt>Modelo y relación transversal</dt><dd>${esc(m['Modelo y relación transversal'])}</dd></dl>
                <h3 class="ds-t-h3">Alcance sobre los 4 canales</h3><div class="ds-grid ds-grid-2">${heroChannels.map(c => `<div><b class="ds-t-strong">${esc(c.name)}</b> <span class="ds-pill is-plain">${esc(c.type)}</span><div>${esc(c.desc)}</div></div>`).join('')}</div>`, 'identidad'],
            ['¿Por qué existe y qué necesidad resuelve?', prop('Que haya una sola persona que responda por vender, crecer y cumplir las metas de los canales digitales, y que coordine a las áreas que intervienen. Hoy el portal describe el propósito y el mandato, pero no este porqué en una frase.'), 'existe'],
            ['Resultado principal esperado', `<div class="ds-grid ds-grid-3">${heroGoals.map(o => `<div><h3 class="ds-t-h3">${esc(o.title)}</h3>${lista(o.bullets.map(b => `<li>${esc(b)}</li>`))}</div>`).join('')}</div>`, 'resultado'],
            ['Responsabilidades y grandes frentes', `<p class="ds-mut">${fourPilarsData.length} pilares y ${nResp} responsabilidades.</p>${fourPilarsData.map(p => `<div><h3 class="ds-t-h3">${esc(p.code)} · ${esc(p.title)}</h3><p class="ds-mut">${esc(p.objective)}</p>${lista(p.items.map(i => `<li><b class="ds-t-strong">${esc(i.title)}.</b> ${esc(i.text)}</li>`))}</div>`).join('')}`, 'responsabilidades'],
            ['Actividades y entregables', `<p class="ds-mut">Qué hace el Gerente en cada cadencia, qué controla y qué decide. ${nAct} actividades.</p>${Object.values(routineData).map(x => `<div class="ds-stack"><h3 class="ds-t-h3">${esc(x.bannerTitle)}</h3>${x.tasks.map(t => `<details class="ds-disclosure"><summary><span class="ds-pill is-plain is-wrap">${esc(t.timing)}</span> <b class="ds-t-strong" style="text-align:left;white-space:normal;min-width:0;flex:1 1 200px">${esc(t.title)}</b></summary><div class="ds-disclosure-b"><dl class="ds-kv">${[['Responsable', t.owner], ['Qué hace', t.desc], ['Qué controla', t.control], ['Qué decide', t.decide]].filter(f => f[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div></details>`).join('')}</div>`).join('')}`, 'actividades'],
            ['Qué sí hace y qué no hace', siNo(filasDe('h-si'), filasDe('h-no'), prop('Línea nueva para «Qué no hace»: margen, porcentaje de ganancia, rentabilidad, contribución financiera y costos de adquisición no son responsabilidad del Gerente. El portal actual no se los asigna, pero tampoco lo dice.')), 'sino'],
            ['Facultades y límites de decisión', `<p class="ds-mut">Qué decide el Gerente y con qué autoridad.</p>${tabla(['Decisión', 'Autoridad'], authorityRows.map(r => [r.dec, r.auth]))}`, 'facultades'],
            ['Relación con otras áreas y con el Analista', `<p class="ds-mut">El Hub Digital agrupa a las áreas con las que coordina.</p><div class="ds-grid ds-grid-3">${clustersData.map(c => `<div><b class="ds-t-strong">${esc(c.title)}</b><div class="ds-mut">${esc(c.badge)}</div><div>${esc(c.roleTitle)}</div></div>`).join('')}</div><p>Recibe del Analista información, hallazgos y recomendaciones. Matriz completa: <a class="ds-link" href="#ir=perfiles/documentacion">Documentación › Responsabilidades (RACI)</a>.</p>`, 'relaciones'],
            ['Indicadores y criterios de evaluación', `<p class="ds-mut">La evaluación distingue resultados directamente controlables, compartidos y dependientes de otras áreas.</p>${tabla(['Dimensión', 'Qué evalúa'], filasDe('h-exito'))}<p>Los ${kpisData.length} indicadores en 5 niveles están en <a class="ds-link" href="#ir=perfiles/documentacion">Documentación</a>.</p>`, 'indicadores'],
            ['Cadencias, herramientas y documentación', `<div class="ds-stack" style="gap:0">${[['#ir=perfiles/procesos', 'Procesos y flujos', `Cadencia, escalamiento, crisis, ${processDocsData.length} procesos.`], ['#ir=perfiles/tableros', 'Tableros', 'Centro de Dirección, Revisión Diaria, Comercial, Demanda, Acciones.'], ['#ir=perfiles/documentacion', 'Documentación', 'Indicadores, matrices, glosario.']].map(([h, t, d], i) => `<a href="${h}" style="display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:var(--ds-s-1) var(--ds-s-4);padding:var(--ds-s-3) 0;${i ? 'border-top:1px solid var(--ds-line);' : ''}text-decoration:none;color:inherit"><b class="ds-link">${t}</b><span class="ds-mut">${d}</span></a>`).join('')}</div><p>${ir('gerente/operacion', 'Ver Operación, cadencia y crisis')} · ${ir('gerente/centro', 'Abrir el Centro de Dirección')}</p>`, 'recursos']
        ];
        return perfilBase('g', 'Gerente de E-commerce y Canales Digitales', 'Dirección', 'is-info', 'Dirigir y hacer crecer', B);
    }

    const AREAS = () => [...new Set(analystTasksData.map(a => a.pillarLabel))];
    const CATS = { control_fijo: 'Control fijo', analisis_recurrente: 'Análisis recurrente', automatizables: 'Automatizable', prioridades_dinamicas: 'Prioridad dinámica', dependencias_externas: 'Dependencia externa' };
    function actividad(a) {
        const f = [['Entregable', a.deliverable], ['Decisión que habilita', a.decision], ['Herramienta', a.tool], ['Insumo', a.input], ['Indicador', a.kpi], ['Participan', a.participants], ['Depende de', a.dependency]].filter(x => x[1]);
        return `<details class="ds-disclosure" data-area="${esc(a.pillarLabel)}" data-q="${esc(norm([a.id, a.title, a.pillarLabel, a.freq, a.kpi, a.tool, a.deliverable].join(' ')))}"><summary><span class="ds-pill is-ok is-plain">${esc(a.id)}</span> <b class="ds-t-strong" style="text-align:left;white-space:normal;min-width:0;flex:1 1 200px">${esc(a.title)}</b> <span class="ds-mut">${esc(a.freq)} · ${esc(a.pillarLabel)} · ${esc(CATS[a.category] || a.category)}</span></summary><div class="ds-disclosure-b"><dl class="ds-kv">${f.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div></details>`;
    }
    function filtrarActividades() {
        const c = document.getElementById('perfiles-contenido'), on = c.querySelector('#perf-filtros-act [aria-pressed="true"]'), area = on ? on.dataset.area : '', q = norm((document.getElementById('perf-buscar-act') || {}).value || '');
        let n = 0; c.querySelectorAll('#perf-lista-act details').forEach(d => { const ok = (!area || d.dataset.area === area) && (!q || d.dataset.q.includes(q)); d.hidden = !ok; if (ok) n++; });
        document.getElementById('perf-cuenta-act').textContent = `Mostrando ${n} de ${analystTasksData.length} actividades.`;
    }
    function perfilAnalista() {
        const areas = AREAS(), porCat = Object.keys(CATS).map(k => [CATS[k], analystTasksData.filter(a => a.category === k).length]);
        const sec = document.querySelector('section[aria-labelledby="h-an-limites"]');
        const marco = sec ? sec.querySelector('p.ds-mut').textContent.replace(/\s+/g, ' ').trim() : '';
        const prop1 = sec ? [...sec.querySelectorAll('.ds-prose p')].map(p => p.textContent.replace(/\s+/g, ' ').trim()).join(' ') : '';
        const equipo = (metaGerente()['Equipo directo'] || '1 Analista de E-commerce');
        const B = [
            ['Identidad y propósito', `<p>${esc(marco)}</p><p>${esc(prop1)}</p><p><b class="ds-t-strong">Reporta al Gerente</b> (es su equipo directo: ${esc(equipo)}).</p>`, 'identidad'],
            ['¿Por qué existe y qué necesidad resuelve?', prop('Que alguien vigile a diario la operación, valide que la información sea confiable y explique las desviaciones, para que la Gerencia decida con evidencia en lugar de con intuición.'), 'existe'],
            ['Resultado principal esperado', `<p>Garantizar la exactitud diaria de la tienda en línea, filtrar y gestionar incidencias de Nivel 1 y transformar datos en diagnósticos de causa raíz que respalden las decisiones de la Gerencia.</p>${prop('Se agrega, por decisión confirmada, que el Analista mide si cada acción funcionó: mejoró el indicador, empeoró, no cambió de forma relevante o tuvo un resultado distinto del esperado, con evidencia y conclusiones. El portal actual lo trata en la herramienta Acciones («resultado de la intervención»), pero no en el perfil.')}`, 'resultado'],
            ['Responsabilidades y grandes frentes', `<p class="ds-mut">${analystTasksData.length} actividades en ${areas.length} áreas y ${porCat.length} categorías de trabajo.</p><div class="ds-grid ds-grid-2"><div><h3 class="ds-t-h3">Áreas de acción</h3>${lista(areas.map(r => `<li>${esc(r)}: ${analystTasksData.filter(a => a.pillarLabel === r).length} actividades</li>`))}</div><div><h3 class="ds-t-h3">Categorías de trabajo</h3>${lista(porCat.map(([k, n]) => `<li>${esc(k)}: ${n}</li>`))}</div></div>`, 'responsabilidades'],
            ['Actividades específicas', `<p class="ds-mut">El catálogo completo, con entregable, decisión que habilita, herramienta e indicador de cada una.</p><div class="ds-row" id="perf-filtros-act" style="align-items:center"><button type="button" class="ds-chip-btn" data-area="" aria-pressed="true">Todas</button>${areas.map(r => `<button type="button" class="ds-chip-btn" data-area="${esc(r)}" aria-pressed="false">${esc(r)}</button>`).join('')}<input type="search" id="perf-buscar-act" class="ds-input" style="max-width:320px" placeholder="Buscar actividad, herramienta o indicador" aria-label="Buscar actividad"></div><p class="ds-mut" id="perf-cuenta-act"></p><div class="ds-stack" id="perf-lista-act">${analystTasksData.map(actividad).join('')}</div>`, 'actividades'],
            ['Qué sí hace y qué no hace', siNo(filasDe('h-an-si'), filasDe('h-an-no'), prop('Alcance de calidad de datos: detecta la inconsistencia, investiga dónde se origina, reúne evidencia, la documenta, identifica al área responsable y da seguimiento hasta verificar que se corrigió. No la resuelve técnicamente: no programa, no desarrolla integraciones, no corrige Data Layer, no configura GA4, no administra plataformas de otras áreas.')), 'sino'],
            ['Qué resuelve, recomienda, ejecuta o escala', `<p>Escala de inmediato al Gerente los bloqueos críticos (P0 y P1), las rupturas de medición y los riesgos comerciales, y filtra las incidencias menores. Las correcciones las hacen las áreas dueñas: el Analista las solicita y valida después lo publicado.</p><p class="ds-mut">Fuente: «Qué hace» → Escalamiento oportuno y Gestión y saneamiento Nivel 1.</p>`, 'decide'],
            ['Relación con otras áreas y con el Gerente', `<p>Entrega a la Gerencia información lista, sin doble elaboración. El Gerente decide qué desviaciones requieren decisión; el Analista no define prioridades comerciales.</p>${flujo()}`, 'relaciones'],
            ['Indicadores y criterios de evaluación', `<p>Cada actividad tiene su indicador (ver el catálogo).</p>${prop('Criterio adicional: porcentaje de acciones recomendadas cuyo resultado fue medido y documentado. Es una propuesta; el portal no define hoy un indicador de este tipo para el Analista.')}`, 'indicadores'],
            ['Cadencias, herramientas y documentación', `<h3 class="ds-t-h3">Cadencias</h3>${lista(reglasCadencia.map(c => `<li><b class="ds-t-strong">${esc(c.tema)}.</b> ${esc(c.lema)}</li>`))}<h3 class="ds-t-h3">Herramientas vivas</h3><div class="ds-grid ds-grid-2">${ecosystemToolsData.map(h => `<div><b class="ds-t-strong">${esc(h.title)}</b><div class="ds-mut">${esc(h.badge)}</div><div>${esc(h.desc)}</div></div>`).join('')}</div><p>${ir('analista/agenda', 'Agenda y cadencias')} · ${ir('analista/carga', 'Carga y capacidad')} · <a class="ds-link" href="#ir=perfiles/tableros">Tableros</a></p>`, 'recursos']
        ];
        return perfilBase('a', 'Analista de E-commerce', 'Control y análisis', 'is-ok', 'Vigilar, investigar y explicar', B);
    }

    const NATIVAS = { inicio, gerente: perfilGerente, analista: perfilAnalista, procesos, tableros, documentacion };
    // Catálogo de tableros: se pinta en el panel «Todos los tableros» de Tableros y herramientas (se arma con los paneles del propio portal)
    window.tablerosCatalogo = function () { leerTableros(); return tableros(); };
    window.perfilesNativo = function (sec) {
        const c = document.getElementById('perfiles-contenido'); if (!c || !NATIVAS[sec]) return false;
        if (!TABLEROS.length) leerTableros();
        c.innerHTML = NATIVAS[sec]();
        activarIndice(c);
        if (sec === 'analista') { c.querySelector('#perf-filtros-act').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; c.querySelectorAll('#perf-filtros-act button').forEach(x => x.setAttribute('aria-pressed', x === b)); filtrarActividades(); }); document.getElementById('perf-buscar-act').addEventListener('input', filtrarActividades); filtrarActividades(); }
        if (sec === 'documentacion') document.getElementById('perf-buscar').addEventListener('input', filtrarDoc);
        return true;
    };
})();
