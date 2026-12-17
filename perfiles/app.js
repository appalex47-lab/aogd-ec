// Perfiles del equipo de E-commerce: portada, perfil de cada puesto y detalle operativo.
// El contenido sale de PERFILES_DATOS (generado desde index.html por perfiles/extraer.js). Los textos «Por validar» son propuestas y se marcan.
(function () {
  const D = window.PERFILES_DATOS, G = D.gerente, A = D.analista, C = D.compartido;
  const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const NAV = [['inicio', 'Perfiles del equipo'], ['gerente', 'Gerente'], ['analista', 'Analista'], ['procesos', 'Procesos y flujos'], ['tableros', 'Tableros y herramientas'], ['documentacion', 'Documentación']];
  const portal = (ruta, txt) => `<a href="index.html#ir=${ruta}">${txt}</a>`;
  const pv = '<span class="pill pv">Por validar</span>';
  const prop = t => `<div class="prop">${pv} <span class="s">${t}</span></div>`;
  const tabla = (cab, filas) => `<div class="tw"><table><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  const FLUJO = `<div class="flow">
    <div class="st g"><b>Analista</b>Observa, valida, investiga, diagnostica y recomienda.</div>
    <div class="st"><b>Entregable</b>Información confiable, evidencia, hallazgos y recomendaciones.</div>
    <div class="st b"><b>Gerencia</b>Evalúa, decide, prioriza, coordina y da dirección.</div>
    <div class="st"><b>Resultado</b>Acciones comerciales implementadas y objetivos que se persiguen.</div>
    <div class="st g"><b>Retroalimentación</b>El Analista mide el resultado, documenta el impacto y lo comunica para futuras decisiones.</div></div>
    <p class="s mut" style="margin-top:8px">El Analista no es un segundo Gerente, y el Gerente no rehace el análisis operativo.</p>`;

  // ---------- Inicio ----------
  function inicio() {
    return `<div class="hero"><h1>Perfiles del equipo de E-commerce</h1><p>Dos puestos que se complementan: uno dirige y hace crecer el negocio digital; el otro vigila, investiga y explica para que las decisiones se tomen con información confiable.</p></div>
    <div class="cols">
      <article class="card pc"><div class="id">DIRECCIÓN</div><h2>Gerente de E-commerce y Canales Digitales</h2><div class="big">Dirigir y hacer crecer</div>
        <p class="s"><b>Enfoque.</b> Alcanzar las metas comerciales, establecer prioridades, tomar decisiones y coordinar la operación de los canales digitales.</p>
        <p class="s"><b>Resultado que busca.</b> ${G.objetivos.map(o => esc(o.title.toLowerCase())).join(', ')}: cumplir y hacer crecer las ventas por canal.</p>
        <p class="s"><b>Existe para</b> que alguien responda por las metas comerciales digitales y coordine a las áreas que intervienen. ${pv}</p>
        <p class="s mut">No administra CRM ni campañas, no programa, no maneja inventarios ni autoriza precios.</p>
        <a class="btn" href="#gerente">Ver perfil completo</a></article>
      <article class="card pc a"><div class="id">CONTROL Y ANÁLISIS</div><h2>Analista de E-commerce</h2><div class="big">Vigilar, investigar y explicar</div>
        <p class="s"><b>Enfoque.</b> Controlar el desempeño, validar información, investigar desviaciones, diagnosticar, recomendar acciones y medir resultados.</p>
        <p class="s"><b>Resultado que busca.</b> Información confiable, hallazgos con evidencia, recomendaciones y la medición de si cada acción funcionó.</p>
        <p class="s"><b>Existe para</b> que la Gerencia decida con evidencia y para detectar y explicar a tiempo lo que se sale de lo esperado. ${pv}</p>
        <p class="s mut">No define prioridades, no aprueba precios ni programa; investiga y escala, no corrige sistemas.</p>
        <a class="btn a" href="#analista">Ver perfil completo</a></article>
    </div>
    <section class="card"><h2>Cómo se complementan</h2><p class="mut s">Un ciclo: el Analista informa, la Gerencia decide y el Analista mide qué pasó.</p>${FLUJO}</section>
    <section class="card"><h2>Dónde profundizar</h2><div class="mini">
      <a class="t" href="index.html#ir=hoy"><b>Hoy ↗</b><br><span class="s mut">El tablero del día: acciones para hoy, actividades del Analista y del Gerente, y si los datos están al día.</span></a>
      <a class="t" href="#gerente"><b>Gerente</b><br><span class="s mut">${G.pilares.length} pilares, ${G.pilares.reduce((s, p) => s + p.items.length, 0)} responsabilidades, límites de decisión.</span></a>
      <a class="t" href="#analista"><b>Analista</b><br><span class="s mut">${A.actividades.length} actividades en 5 áreas, con su entregable y su indicador.</span></a>
      <a class="t" href="#procesos"><b>Procesos y flujos</b><br><span class="s mut">${C.procesos.length} procesos y políticas, cadencias y escalamiento.</span></a>
      <a class="t" href="#tableros"><b>Tableros y herramientas</b><br><span class="s mut">${C.tableros.length} tableros con su uso en cada perfil.</span></a>
      <a class="t" href="#documentacion"><b>Documentación</b><br><span class="s mut">${C.kpis.length} indicadores, ${C.raci.length} matrices RACI, ${C.glosario.length} términos.</span></a></div></section>`;
  }

  // ---------- Perfil ----------
  const bloque = (n, titulo, cuerpo, id) => `<section class="bloque" id="${id}"><div class="card"><h2><span class="num">${n}</span>${esc(titulo)}</h2>${cuerpo}</div></section>`;
  const siNo = (si, no, extra) => `<div class="cols"><div><h3>Qué sí hace</h3>${tabla(['Frente', 'Qué hace'], si)}</div><div><h3>Qué no hace</h3>${tabla(['Frente', 'Área dueña'], no)}</div></div>${extra || ''}`;

  function perfilGerente() {
    const B = [
      ['Identidad y propósito', `<p class="s">${esc(G.lema)}</p><p class="s">${esc(G.proposito)}</p><p class="s mut">Puesto: Gerente de E-commerce y Canales Digitales. Área: Gerencia de E-commerce y Canales Digitales (el nombre del área y el del puesto no son variantes: «Gerencia» es la función y «Gerente» es quien la dirige).</p><div class="cols"><div class="s"><b>Reporta a</b><br>${esc(G.reporta)}</div><div class="s"><b>Equipo directo</b><br>${esc(G.equipo)}</div><div class="s"><b>Modelo y relación transversal</b><br>${esc(G.modelo)}</div></div>
        <h3>Alcance sobre los 4 canales</h3><div class="cols">${G.canales.map(c => `<div class="s"><b>${esc(c.name)}</b> <span class="pill n">${esc(c.type)}</span><br>${esc(c.desc)}</div>`).join('')}</div>`, 'identidad'],
      ['¿Por qué existe y qué necesidad resuelve?', prop('Que haya una sola persona que responda por vender, crecer y cumplir las metas de los canales digitales, y que coordine a las áreas que intervienen. Hoy el portal describe el propósito y el mandato, pero no este porqué en una frase.'), 'existe'],
      ['Resultado principal esperado', `<div class="cols">${G.objetivos.map(o => `<div><h3>${esc(o.title)}</h3><ul class="s">${o.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>`).join('')}</div>`, 'resultado'],
      ['Responsabilidades y grandes frentes', `<p class="s mut">${G.pilares.length} pilares y ${G.pilares.reduce((s, p) => s + p.items.length, 0)} responsabilidades.</p>${G.pilares.map(p => `<div><h3>${esc(p.code)} · ${esc(p.title)}</h3><p class="s mut">${esc(p.objective)}</p><ul class="s">${p.items.map(i => `<li><b>${esc(i.title)}.</b> ${esc(i.text)}</li>`).join('')}</ul></div>`).join('')}`, 'responsabilidades'],
      ['Actividades y entregables', `<p class="s mut">Qué hace el Gerente en cada cadencia, qué controla y qué decide. ${Object.values(G.rutina).reduce((n, x) => n + x.tasks.length, 0)} actividades.</p>${Object.entries(G.rutina).map(([k, x]) => `<div><h3>${esc(x.bannerTitle)}</h3><div style="display:grid;gap:8px">${x.tasks.map(t => `<details class="act"><summary><span class="pill">${esc(t.timing)}</span><b>${esc(t.title)}</b></summary><dl>${[['Responsable', t.owner], ['Qué hace', t.desc], ['Qué controla', t.control], ['Qué decide', t.decide]].filter(f => f[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></details>`).join('')}</div></div>`).join('')}`, 'actividades'],
      ['Qué sí hace y qué no hace', siNo(G.si, G.no, prop('Línea nueva para «Qué no hace»: margen, porcentaje de ganancia, rentabilidad, contribución financiera y costos de adquisición no son responsabilidad del Gerente. El portal actual no se los asigna, pero tampoco lo dice.')), 'sino'],
      ['Facultades y límites de decisión', `<p class="s mut">Qué decide el Gerente y con qué autoridad.</p>${tabla(['Decisión', 'Autoridad'], G.autoridad.map(r => [r.dec, r.auth]))}`, 'facultades'],
      ['Relación con otras áreas y con el Analista', `<p class="s mut">El Hub Digital agrupa a las áreas con las que coordina.</p><div class="cols">${G.clusteres.map(c => `<div class="s"><b>${esc(c.title)}</b><br><span class="mut">${esc(c.badge)}</span><br>${esc(c.roleTitle)}</div>`).join('')}</div><p class="s">Recibe del Analista información, hallazgos y recomendaciones. Matriz completa: <a href="#documentacion">Documentación › Responsabilidades (RACI)</a>.</p>`, 'relaciones'],
      ['Indicadores y criterios de evaluación', `<p class="s mut">La evaluación distingue resultados directamente controlables, compartidos y dependientes de otras áreas.</p>${tabla(['Dimensión', 'Qué evalúa'], G.dimensiones)}<p class="s">Los ${C.kpis.length} indicadores en 5 niveles están en <a href="#documentacion">Documentación</a>.</p>`, 'indicadores'],
      ['Cadencias, herramientas y documentación', `<div class="mini"><a class="t" href="#procesos"><b>Procesos y flujos</b><br><span class="s mut">Cadencia, escalamiento, crisis, ${C.procesos.length} procesos.</span></a><a class="t" href="#tableros"><b>Tableros</b><br><span class="s mut">Centro de Dirección, Revisión Diaria, Comercial, Demanda, Acciones.</span></a><a class="t" href="#documentacion"><b>Documentación</b><br><span class="s mut">Indicadores, matrices, glosario.</span></a></div><p class="s">${portal('gerente/operacion', 'Ver Operación, cadencia y crisis en el portal')} · ${portal('gerente/centro', 'Abrir el Centro de Dirección')}</p>`, 'recursos']
    ];
    return perfilBase('g', 'Gerente de E-commerce y Canales Digitales', 'Dirigir y hacer crecer', 'DIRECCIÓN', B);
  }

  const AREAS = () => [...new Set(A.actividades.map(a => a.pillarLabel))];
  const CATS = { control_fijo: 'Control fijo', analisis_recurrente: 'Análisis recurrente', automatizables: 'Automatizable', prioridades_dinamicas: 'Prioridad dinámica', dependencias_externas: 'Dependencia externa' };
  function actividad(a) {
    const f = [['Entregable', a.deliverable], ['Decisión que habilita', a.decision], ['Herramienta', a.tool], ['Insumo', a.input], ['Indicador', a.kpi], ['Participan', a.participants], ['Depende de', a.dependency]].filter(x => x[1]);
    return `<details class="act" data-area="${esc(a.pillarLabel)}" data-q="${esc(norm([a.id, a.title, a.pillarLabel, a.freq, a.kpi, a.tool, a.deliverable].join(' ')))}"><summary><span class="pill g">${esc(a.id)}</span><b>${esc(a.title)}</b><span class="s mut">${esc(a.freq)} · ${esc(a.pillarLabel)} · ${esc(CATS[a.category] || a.category)}</span></summary><dl>${f.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>`;
  }
  function perfilAnalista() {
    const areas = AREAS(), porCat = Object.keys(CATS).map(k => [CATS[k], A.actividades.filter(a => a.category === k).length]);
    const B = [
      ['Identidad y propósito', `<p class="s">${esc(A.marco)}</p><p class="s">${esc(A.proposito)}</p><p class="s"><b>Reporta al Gerente</b> (es su equipo directo: ${esc(G.equipo)}).</p>`, 'identidad'],
      ['¿Por qué existe y qué necesidad resuelve?', prop('Que alguien vigile a diario la operación, valide que la información sea confiable y explique las desviaciones, para que la Gerencia decida con evidencia en lugar de con intuición.'), 'existe'],
      ['Resultado principal esperado', `<p class="s">Garantizar la exactitud diaria de la tienda en línea, filtrar y gestionar incidencias de Nivel 1 y transformar datos en diagnósticos de causa raíz que respalden las decisiones de la Gerencia.</p>${prop('Se agrega, por decisión confirmada, que el Analista mide si cada acción funcionó: mejoró el indicador, empeoró, no cambió de forma relevante o tuvo un resultado distinto del esperado, con evidencia y conclusiones. El portal actual lo trata en la herramienta Acciones («resultado de la intervención»), pero no en el perfil.')}`, 'resultado'],
      ['Responsabilidades y grandes frentes', `<p class="s mut">${A.actividades.length} actividades en ${areas.length} áreas y ${porCat.length} categorías de trabajo.</p><div class="cols"><div><h3>Áreas de acción</h3><ul class="s">${areas.map(r => `<li>${esc(r)}: ${A.actividades.filter(a => a.pillarLabel === r).length} actividades</li>`).join('')}</ul></div><div><h3>Categorías de trabajo</h3><ul class="s">${porCat.map(([k, n]) => `<li>${esc(k)}: ${n}</li>`).join('')}</ul></div></div>`, 'responsabilidades'],
      ['Actividades específicas', `<p class="s mut">El catálogo completo, con entregable, decisión que habilita, herramienta e indicador de cada una.</p><div class="filtros" id="filtros-act"><button type="button" class="chip" data-area="" aria-pressed="true">Todas</button>${areas.map(r => `<button type="button" class="chip" data-area="${esc(r)}" aria-pressed="false">${esc(r)}</button>`).join('')}<input type="search" id="buscar-act" placeholder="Buscar actividad, herramienta o indicador" aria-label="Buscar actividad"></div><p class="s mut" id="cuenta-act"></p><div style="display:grid;gap:8px" id="lista-act">${A.actividades.map(actividad).join('')}</div>`, 'actividades'],
      ['Qué sí hace y qué no hace', siNo(A.si, A.no, prop('Alcance de calidad de datos: detecta la inconsistencia, investiga dónde se origina, reúne evidencia, la documenta, identifica al área responsable y da seguimiento hasta verificar que se corrigió. No la resuelve técnicamente: no programa, no desarrolla integraciones, no corrige Data Layer, no configura GA4, no administra plataformas de otras áreas.')), 'sino'],
      ['Qué resuelve, recomienda, ejecuta o escala', `<p class="s">Escala de inmediato al Gerente los bloqueos críticos (P0 y P1), las rupturas de medición y los riesgos comerciales, y filtra las incidencias menores. Las correcciones las hacen las áreas dueñas: el Analista las solicita y valida después lo publicado.</p><p class="s mut">Fuente: «Qué hace» → Escalamiento oportuno y Gestión y saneamiento Nivel 1.</p>`, 'decide'],
      ['Relación con otras áreas y con el Gerente', `<p class="s">Entrega a la Gerencia información lista, sin doble elaboración. El Gerente decide qué desviaciones requieren decisión; el Analista no define prioridades comerciales.</p>${FLUJO}`, 'relaciones'],
      ['Indicadores y criterios de evaluación', `<p class="s">Cada actividad tiene su indicador (ver el catálogo).</p>${prop('Criterio adicional: porcentaje de acciones recomendadas cuyo resultado fue medido y documentado. Es una propuesta; el portal no define hoy un indicador de este tipo para el Analista.')}`, 'indicadores'],
      ['Cadencias, herramientas y documentación', `<h3>Cadencias</h3><ul class="s">${A.cadencias.map(c => `<li><b>${esc(c.tema)}.</b> ${esc(c.lema)}</li>`).join('')}</ul><h3>Herramientas vivas</h3><div class="cols">${A.herramientas.map(h => `<div class="s"><b>${esc(h.title)}</b><br><span class="mut">${esc(h.badge)}</span><br>${esc(h.desc)}</div>`).join('')}</div><p class="s">${portal('analista/agenda', 'Agenda y cadencias en el portal')} · ${portal('analista/carga', 'Carga y capacidad')} · <a href="#tableros">Tableros</a></p>`, 'recursos']
    ];
    return perfilBase('a', 'Analista de E-commerce', 'Vigilar, investigar y explicar', 'CONTROL Y ANÁLISIS', B);
  }
  function perfilBase(k, nombre, lema, idn, B) {
    const otro = k === 'g' ? ['analista', 'Analista', ''] : ['gerente', 'Gerente', ''];
    return `<div class="crumb"><a href="#inicio">Perfiles del equipo</a> › ${esc(nombre)}</div>
    <div class="card pc ${k === 'a' ? 'a' : ''}"><div class="id">${idn}</div><h1>${esc(nombre)}</h1><div class="big">${esc(lema)}</div><p class="s"><a class="btn ${k === 'a' ? '' : 'a'}" href="#${otro[0]}">Ver al ${otro[1]}</a> <a class="btn n" style="border-color:var(--line);color:var(--mut)" href="#inicio">Volver a la vista general</a></p></div>
    <div class="perfil ${k === 'a' ? 'a-p' : ''}"><nav class="indice" aria-label="Bloques del perfil">${B.map((b, i) => `<a href="#${k === 'g' ? 'gerente' : 'analista'}" data-b="${b[2]}">${i + 1}. ${esc(b[0])}</a>`).join('')}</nav><div style="display:grid;gap:14px;min-width:0">${B.map((b, i) => bloque(i + 1, b[0], b[1], b[2])).join('')}</div></div>`;
  }

  // ---------- Procesos y flujos ----------
  function procesos() {
    return `<div class="hero"><h1>Procesos y flujos</h1><p>Cómo se mueve el trabajo entre los dos puestos: ciclos de decisión, cadencias, escalamiento y los procesos y políticas documentados.</p></div>
    <section class="card"><h2>El ciclo entre Analista y Gerente</h2>${FLUJO}</section>
    <section class="card"><h2>Cadencias de seguimiento</h2><div class="cols">${A.cadencias.map(c => `<div class="s"><h3>${esc(c.tema)}</h3><p class="mut">${esc(c.lema)}</p><ul>${c.pasos.map(p => `<li><b>${esc(p.cuando)}.</b> ${esc(p.pregunta)} ${esc(p.entrega ? '→ ' + p.entrega : '')}</li>`).join('')}</ul></div>`).join('')}</div>
      <p class="s">${portal('gerente/operacion', 'Operación, cadencia y crisis (Gerente)')} · ${portal('analista/agenda', 'Agenda y cadencias (Analista)')} · ${portal('gerente/hub', 'Simulador de escalamiento')}</p></section>
    <section class="card"><h2>${C.procesos.length} procesos, políticas y formatos</h2><div class="tw"><table><thead><tr><th>Código</th><th>Tipo</th><th>Nombre</th><th>Responsable</th><th>Estado</th></tr></thead><tbody>${C.procesos.map(p => `<tr><td>${esc(p.code)}</td><td>${esc(p.typeLabel)}</td><td><b>${esc(p.title)}</b><br><span class="s mut">${esc(p.summary)}</span></td><td>${esc(p.owner)}</td><td>${esc(p.status)}</td></tr>`).join('')}</tbody></table></div><p class="s">${portal('gerente/procesos', 'Abrir el texto completo de cada documento en el portal')}</p></section>`;
  }

  // ---------- Tableros ----------
  const CLAVES = { tablero: 'revision diaria', trafico: 'trafico', comercial: 'comercial', demanda: 'demanda', promociones: 'promociones', calendario: 'calendario', acciones: 'acciones' };
  function tableros() {
    return `<div class="hero"><h1>Tableros y herramientas</h1><p>Los ${C.tableros.length} tableros del portal, para qué sirven y cuánto los usa el Analista en su catálogo de actividades.</p></div>
    <div class="cols">${C.tableros.map(t => { const k = CLAVES[t.id], n = k ? A.actividades.filter(a => norm([a.tool, a.input, a.deliverable].join(' ')).includes(k)).length : null;
      return `<article class="card"><h3>${esc(t.titulo)}</h3><p class="s">${esc(t.descripcion)}</p>${n === null ? '' : `<p class="s"><span class="pill g">Analista</span> Mencionado en ${n} de ${A.actividades.length} actividades.</p>`}<p class="s">${portal('herramientas/' + t.id, 'Verlo en el portal')}${t.archivo ? ` · <a href="${esc(t.archivo)}">Abrir tablero</a>` : ''}</p></article>`; }).join('')}</div>
    <section class="card"><h2>Herramientas del Analista</h2><div class="cols">${A.herramientas.map(h => `<div class="s"><b>${esc(h.title)}</b><br><span class="mut">${esc(h.badge)}</span><br>${esc(h.desc)}</div>`).join('')}</div></section>`;
  }

  // ---------- Documentación ----------
  function documentacion() {
    const niveles = [...new Set(C.kpis.map(k => k.label))];
    return `<div class="hero"><h1>Documentación</h1><p>Indicadores, matrices, fuentes de verdad y glosario. Lo que respalda a los dos perfiles.</p></div>
    <div class="filtros"><input type="search" id="buscar-doc" placeholder="Buscar en toda la documentación" aria-label="Buscar en la documentación"><span class="s mut" id="cuenta-doc"></span></div>
    <section class="card" id="kpis"><h2>${C.kpis.length} indicadores en ${niveles.length} niveles</h2>${niveles.map(n => `<h3>${esc(n)}</h3>${tabla(['Indicador', 'Frecuencia', 'Qué mide'], C.kpis.filter(k => k.label === n).map(k => [k.title, k.target, k.desc]))}`).join('')}</section>
    <section class="card" id="raci"><h2>Responsabilidades (RACI): ${C.raci.length} procesos</h2>${tabla(['Proceso', 'Papel de E-commerce', 'Área'], C.raci.map(r => [r.proc, r.ecom, r.area]))}<p class="s">Más matrices (autoridad, gobierno de datos, calidad de datos) en ${portal('gerente/hub', 'Hub, gobernanza y equipo')}.</p></section>
    <section class="card" id="bloques"><h2>Bloques de trabajo del Analista: ${A.bloques.length}</h2><p class="s mut">Las ${A.actividades.length} actividades del catálogo se agrupan en ${A.bloques.length} bloques de trabajo: varias actividades comparten bloque. El bloque es la unidad con la que se calcula la carga y la capacidad semanal; la actividad es la unidad de entregable e indicador. No es una diferencia por corregir.</p>${tabla(['Bloque', 'Nombre', 'Frecuencia y compromiso', 'Entregable', 'Indicador'], A.bloques.map(b => [b.id, b.title, (b.freq || '') + ' · ' + (b.commitment || ''), b.entregable || '', b.kpi || '']))}</section>
    <section class="card" id="fuentes"><h2>Fuentes de verdad</h2>${tabla(['Pregunta', 'Fuente oficial'], C.fuentes.map(r => [r.q, r.src]))}</section>
    <section class="card" id="glosario"><h2>Glosario (${C.glosario.length} términos)</h2>${tabla(['Término', 'Definición'], C.glosario.map(g => [g.term, g.def]))}</section>`;
  }

  // ---------- Enrutador ----------
  const VISTAS = { inicio, gerente: perfilGerente, analista: perfilAnalista, procesos, tableros, documentacion };
  const nav = document.getElementById('nav'), main = document.getElementById('contenido');
  nav.innerHTML = NAV.map(([k, t]) => `<a href="#${k}" data-k="${k}">${t}</a>`).join('');
  function filtrarActividades() {
    const area = (document.querySelector('#filtros-act .chip[aria-pressed="true"]') || {}).dataset?.area || '', q = norm((document.getElementById('buscar-act') || {}).value || '');
    let n = 0; document.querySelectorAll('#lista-act .act').forEach(d => { const ok = (!area || d.dataset.area === area) && (!q || d.dataset.q.includes(q)); d.hidden = !ok; if (ok) n++; });
    document.getElementById('cuenta-act').textContent = `Mostrando ${n} de ${A.actividades.length} actividades.`;
  }
  function filtrarDoc() {
    const q = norm(document.getElementById('buscar-doc').value); let n = 0, total = 0;
    document.querySelectorAll('main section.card tbody tr').forEach(tr => { total++; const ok = !q || norm(tr.textContent).includes(q); tr.hidden = !ok; if (ok) n++; });
    document.getElementById('cuenta-doc').textContent = q ? `${n} de ${total} filas coinciden.` : '';
  }
  function pintar() {
    const k = (location.hash || '#inicio').slice(1).split('/')[0], v = VISTAS[k] ? k : 'inicio';
    main.innerHTML = VISTAS[v](); document.title = (NAV.find(n => n[0] === v)[1]) + ' | Perfiles de E-commerce | FESA';
    nav.querySelectorAll('a').forEach(a => { if (a.dataset.k === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (v === 'analista') { document.getElementById('filtros-act').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; document.querySelectorAll('#filtros-act .chip').forEach(c => c.setAttribute('aria-pressed', c === b)); filtrarActividades(); }); document.getElementById('buscar-act').addEventListener('input', filtrarActividades); filtrarActividades(); }
    if (v === 'documentacion') document.getElementById('buscar-doc').addEventListener('input', filtrarDoc);
    main.querySelectorAll('.indice a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = document.getElementById(a.dataset.b); if (t) t.scrollIntoView({ block: 'start' }); }));
    window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', pintar); pintar();
})();
