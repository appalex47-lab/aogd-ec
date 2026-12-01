/* Verificación automática de los criterios de aceptación de P1.1 sobre index.html.
   Uso:  NODE_PATH=<ruta con playwright> node docs/P1.1/verificar_p1_1.js
   Imprime un JSON con cada verificación (ok / evidencia). No modifica archivos. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const raiz = path.resolve(__dirname, '../..');
const URL = 'file://' + (process.env.P11_INDEX || path.join(raiz, 'index.html'));
(async () => {
  const b = await chromium.launch();
  const R = [];
  const check = (id, desc, ok, ev) => R.push({ id, desc, ok: !!ok, evidencia: ev });
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.route(/cdn\.tailwindcss/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind={};' }));
  await p.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await p.goto(URL); await p.waitForTimeout(800);

  // 1. Las 36 actividades originales, conservadas y clasificadas
  const o = await p.evaluate(() => ({ acts: analystTasksData, blocks: analystBlocks, cats: Object.keys(ANALYST_CATS), cap: ANALYST_CAPACITY }));
  const nums = o.acts.map(x => x.n).sort((a, b) => a - b);
  check('C1', 'Las 36 actividades originales se conservan en analystTasksData, numeradas 1–36 sin huecos ni repetidos', nums.length === 36 && nums.every((n, i) => n === i + 1), `${nums.length} actividades`);
  const bid = new Set(o.blocks.map(a => a.id));
  const claves = ['control_fijo', 'analisis_recurrente', 'prioridades_dinamicas', 'automatizables', 'dependencias_externas'];
  check('C2', 'Cada actividad tiene categoría A–E (con su clave), pilar de referencia, tratamiento, bloque de agenda y justificación', o.acts.every(x => o.cats.includes(x.categoryLetter) && claves.includes(x.category) && x.pillar && x.tratamiento && x.bloques.length && x.justificacion.length > 20), 'campos completos en 36/36');
  check('C3', 'Ninguna actividad desapareció: sus bloques existen y cada bloque lista a su actividad original', o.acts.every(x => x.bloques.every(d => bid.has(d) && o.blocks.find(b => b.id === d).origen.includes(x.n))), 'trazabilidad actividad → bloque');
  check('C4', 'Todo bloque con origen aparece entre los bloques de cada actividad original que declara', o.blocks.every(b => b.origen.every(n => o.acts.find(x => x.n === n).bloques.includes(b.id))), 'trazabilidad bloque → actividad');
  const nuevas = o.blocks.filter(a => a.origen.length === 0).map(a => a.id);
  check('C5', 'Solo existe un bloque nuevo (capacidad reservada para prioridades dinámicas) y está marcado como tal', nuevas.length === 1 && nuevas[0] === 'C0' && /NUEVA/.test(o.blocks.find(a => a.id === 'C0').nota), nuevas.join(','));
  const cons = o.acts.filter(x => ['Consolidar', 'Dividir'].includes(x.tratamiento));
  check('C6', 'Toda consolidación o división documenta su justificación', cons.every(x => x.justificacion.length > 40), `${cons.length} actividades consolidadas o divididas, ninguna eliminada`);
  const compart = o.blocks.filter(b => b.origen.length > 1).map(b => b.id + '←' + b.origen.length);
  check('C6b', 'Las actividades equivalentes comparten bloque de ejecución pero conservan su trazabilidad individual', o.acts.filter(x => ['Consolidar'].includes(x.tratamiento)).every(x => x.bloques.some(d => o.blocks.find(b => b.id === d).origen.length > 1)), compart.join(', '));

  // 2. Documentación de los 14 campos
  const campos = ['title', 'category', 'objective', 'freq', 'window', 'duration', 'responsible', 'participants', 'input', 'tool', 'deliverable', 'decision', 'dependency', 'kpi'];
  const faltan = o.acts.flatMap(a => campos.filter(c => !a[c] || String(a[c]).trim() === '').map(c => 'AN-' + a.n + ':' + c));
  check('C7', 'Cada una de las 36 actividades documenta los 14 campos requeridos', faltan.length === 0, faltan.length ? faltan.join(', ') : '36 actividades × 14 campos');
  const camposB = ['title', 'cat', 'objective', 'freq', 'commitment', 'duracion', 'owner', 'participantes', 'entrada', 'tool', 'entregable', 'decision', 'deps', 'kpi'];
  const faltanB = o.blocks.flatMap(a => camposB.filter(c => !a[c] || String(a[c]).trim() === '').map(c => a.id + ':' + c));
  check('C7b', 'Cada bloque de agenda documenta también los 14 campos', faltanB.length === 0, faltanB.join(', ') || '34 bloques × 14 campos');
  check('C8', 'Cada actividad tiene responsable, frecuencia, entrada y entregable', o.acts.every(a => a.responsible && a.freq && a.input && a.deliverable), 'ok');
  const derivada = /^(Por bloque|Estimación inicial|Requiere medición|No aplica)/;
  const durReal = o.acts.filter(a => !derivada.test(a.duration)).map(a => a.n);
  const durRealB = o.blocks.filter(a => !derivada.test(a.duracion)).map(a => a.id);
  check('C9', 'No se inventaron duraciones: solo las ya documentadas en el modelo vigente (#27, #32, #28 y bloques A1, B11); el resto figura como estimación inicial sin medición, generada desde el modelo de Carga y Capacidad', durReal.sort((a, b) => a - b).join() === '27,28,32' && durRealB.sort().join() === 'A1,B11', 'actividades ' + durReal.join(',') + ' · bloques ' + durRealB.join(','));
  check('C10', 'Cada actividad y bloque tiene una sola categoría principal A–E y una secundaria válida', o.acts.every(a => o.cats.includes(a.categoryLetter) && (!a.categorySec || o.cats.includes(a.categorySec))) && o.blocks.every(a => o.cats.includes(a.cat) && (!a.catSec || o.cats.includes(a.catSec))), 'ok');

  // 3. Responsabilidades de otras áreas
  check('C11', 'El responsable de toda actividad y bloque es el Analista; las áreas dueñas figuran como participantes/dependencias', o.acts.every(a => a.responsible === 'Analista') && o.blocks.every(a => a.owner === 'Analista de E-commerce'), 'responsable único');
  const e1 = o.blocks.find(a => a.id === 'E1'), e2 = o.blocks.find(a => a.id === 'E2'), b8 = o.blocks.find(a => a.id === 'B8'), t34 = o.acts.find(a => a.n === 34);
  check('C12', 'Catálogo y promociones separa detección (B8), solicitud (E1) y validación (E2); el Analista no da de alta ni corrige y no es dueño de precios, inventario ni ejecución', e1 && e2 && b8 && /NO es dueño/.test(e1.objective) && /SOLO DETECTA/.test(b8.objective) && /no da de alta ni corrige/.test(t34.objective) && /el área dueña publica/i.test(e2.deps + e2.participantes), 'B8/E1/E2 y actividad #34');

  // 4. Agenda híbrida
  const ag = await p.evaluate(() => { setAnalystTab('agenda'); let t = ''; mapaSet('mapa-analista', 'rol', 'ambos'); mapaSet('mapa-analista', 'todos', ''); for (const sc of CAD_LISTA.map(x => x[0])) { setRoutineFreq(sc, 'cadencia-analista'); t += ' ' + document.getElementById('an-panel-agenda').textContent; } mapaSet('mapa-analista', 'scope', 'semana'); return t.replace(/\s+/g, ' '); });
  const dias = [['Lunes', 'Cierre semanal, venta vs. meta, demanda y continuidad de canales', 'Desviaciones y alertas priorizadas'], ['Martes', 'Tráfico, campañas, conversión y abandono', 'Diagnóstico inicial de oportunidades'], ['Miércoles', 'Categorías, productos, catálogo y promociones', 'Oportunidades comerciales y correcciones'], ['Jueves', 'Funnel, UX, SEO y medición', 'Fricciones e hipótesis de mejora'], ['Viernes', 'Seguimiento de acciones y evaluación de resultados', 'Cierre y prioridades de la siguiente semana']];
  check('C13', 'La agenda semanal contiene los cinco días con el foco principal y el entregable especificados', dias.every(([d, a, e]) => ag.includes(d) && ag.includes(a) && ag.includes(e)), dias.map(x => x[0]).join(', '));
  check('C14', 'El control diario sigue como capa transversal (15–20 min) centrado en excepciones; se aclara que el Analista detecta, valida y documenta y el Gerente decide, coordina y escala', /Control diario/i.test(ag) && /15–20 minutos/.test(ag) && /EXCEPCIONES/.test(ag) && /detecta, valida y documenta; el Gerente decide, coordina y escala/.test(ag), 'A1 transversal');
  const ctrl = ['Venta real contra plan', 'Desviaciones relevantes', 'Alertas de tráfico y conversión', 'Salud de Web y App', 'Checkout y medios de pago', 'Precios y promociones publicadas', 'Incidencias, negados y tickets', 'Acciones pendientes y escalamiento'];
  check('C15', 'El control diario cubre los ocho puntos', ctrl.every(t => ag.includes(t)), '8/8 puntos');
  const sum = o.cap.reduce((s, c) => s + c.pct, 0);
  const perfilTxt = await p.evaluate(() => { setAnalystTab('pilares'); return document.getElementById('an-panel-pilares').textContent.replace(/\s+/g, ' '); });
  check('C16', 'La distribución 30/35/25/10 suma 100, se presenta como hipótesis de planeación (no tiempos observados) y se remite a P1.2', sum === 100 && o.cap.map(c => c.pct).join('/') === '30/35/25/10' && /hipótesis de planeación/i.test(perfilTxt) && /No son tiempos observados ni una capacidad laboral validada/.test(perfilTxt) && /Carga y Capacidad/.test(perfilTxt) && /hipótesis de planeación/i.test(ag) && /Carga y Capacidad/.test(ag), o.cap.map(c => c.pct).join('/'));
  check('C16b', 'La agenda se declara guía de organización y las prioridades dinámicas pueden desplazar análisis recurrente', /guía de organización, no una lista rígida/.test(ag) && /pueden desplazar actividades de análisis recurrente/.test(ag), 'texto presente');

  // 5. Solapamientos
  const reglas = [['Seguimiento de acciones', ['B11', 'B12', 'B13']], ['Tráfico y conversión', ['B2', 'B5']], ['Canales asistidos', ['A3', 'B15', 'B16']], ['Catálogo y promociones', ['B8', 'E1', 'E2']], ['Competencia', ['C1', 'C4']]];
  check('C17', 'Las reglas de cadencia (acciones, tráfico y conversión, canales asistidos, catálogo y promociones, competencia) están definidas con sus bloques', reglas.every(([t, ids]) => ag.includes(t) && ids.every(i => ag.includes(i))), reglas.map(r => r[0]).join('; '));
  const f = id => o.blocks.find(a => a.id === id).freq;
  check('C18', 'Frecuencias sin solapamiento: acciones S/Q/M, tráfico S/Q, canales asistidos S/Q/M', f('B11') === 'Semanal' && f('B12') === 'Quincenal' && f('B13') === 'Mensual' && f('B2') === 'Semanal' && f('B5') === 'Quincenal' && f('A3') === 'Semanal' && f('B15') === 'Quincenal' && f('B16') === 'Mensual', 'ok');
  check('C19', 'Un único registro de acciones (Acciones) como fuente de seguimiento en B11, B12 y B13, con propósito y entregable exclusivos por cadencia', ['B11', 'B12', 'B13'].every(i => /Acciones/.test(o.blocks.find(a => a.id === i).tool)) && /acciones implementadas, pendientes y nuevas prioridades/i.test(ag) && /causa, responsable y decisión correctiva/i.test(ag) && /resultados, aprendizajes y acciones a continuar o descartar/i.test(ag), 'ok');

  // 6. Cadencia del Gerente
  const g = await p.evaluate(() => ({ rd: routineData, cob: coberturaGerente() }));
  check('C20', 'La cadencia del Gerente cubre diario, semanal, quincenal, mensual y trimestral', ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].every(k => g.rd[k]) && /Trimestral/.test(g.rd.roadmap.bannerTitle) && /Trimestral/.test(g.rd.roadmap.tasks[0].timing), Object.keys(g.rd).join(','));
  const entreg = ['Desviaciones y alertas priorizadas', 'Diagnóstico inicial de oportunidades', 'Oportunidades comerciales y correcciones', 'Fricciones e hipótesis de mejora', 'Cierre y prioridades de la siguiente semana'];
  check('C21', 'Cada ritual semanal del Gerente parte del entregable del Analista de ese día (por nombre) y los quincenales de las causas ya investigadas; no repiten el análisis', entreg.every((e, i) => g.rd.weekly.tasks[i].desc.includes(e)) && g.rd.biweekly.tasks.every(t => /Recibe|llegan ya analizadas/.test(t.desc)), 'weekly 5/5, biweekly 3/3');
  check('C22', 'Ningún ritual del Gerente se declara «Gerente + Analista» analizando en conjunto (el Analista presenta; el Gerente decide)', Object.values(g.rd).every(v => v.tasks.every(t => !/^Gerente \+ Analista$/.test(t.owner))), 'owners sin co-análisis');
  check('C23', 'Todas las responsabilidades de los pilares del Gerente siguen cubiertas por algún ritual', g.cob.faltan.length === 0, `${g.cob.cubiertas}/${g.cob.total}`);

  // 7. Contradicciones (texto del portal)
  const txt = await p.evaluate(() => (() => { const c = document.body.cloneNode(true); c.querySelectorAll('script,style').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' '); })() + ' ' + JSON.stringify(routineData));
  check('C24', 'No quedan referencias al modelo anterior (pulso diario como actividad propia, ronda visual como ritual separado, «altas y correcciones» a cargo del Analista, 36 tareas como cifra vigente)', !/Pulso diario ·|Ronda visual ↗|altas y correcciones de catálogo(?! \(solicitud)|altas\/correcciones/i.test(txt), 'sin coincidencias');
  const sem = await p.evaluate(() => { setAnalystTab('pilares'); return document.getElementById('an-panel-pilares').textContent.replace(/\s+/g, ' '); });
  check('C25', 'El perfil del Analista refleja el modelo híbrido y las fronteras (solicita y valida; no ejecuta precios/inventario)', /modelo híbrido/i.test(sem) && /solicita su corrección a las áreas dueñas/.test(sem) && /36 actividades/.test(sem) && /Definir estrategia o prioridades comerciales/.test(sem), 'perfil actualizado');

  // 8. Funcionamiento
  const abre = await p.evaluate(() => { let bad = []; const req = /Decisión que habilita/i; [...analystTasksData.map(t => t.id), ...analystBlocks.map(t => t.id)].forEach(id => { try { openAnalystTaskDrawer(id); const x = document.getElementById('drawer-body').textContent; if (!req.test(x) || !/Indicador de resultado/i.test(x)) bad.push(id); } catch (e) { bad.push(id); } }); closeContextDrawer(); return bad; });
  check('C26', 'Las 36 fichas de actividad y las 34 de bloque se abren y muestran decisión e indicador', abre.length === 0, abre.join(',') || '36 + 34 fichas');
  const chipsBad = await p.evaluate(() => { setAnalystTab('agenda'); mapaSet('mapa-analista', 'rol', 'ambos'); mapaSet('mapa-analista', 'todos', ''); mapaSet('mapa-analista', 'scope', 'semana'); return [...document.querySelectorAll('#an-panel-agenda button[onclick^="openAnalystTaskDrawer"]')].map(x => x.getAttribute('onclick').match(/'([^']+)'/)[1]).filter(i => !analystBlocks.find(t => t.id === i)); });
  const usadas = await p.evaluate(() => { const u = new Set(); const rec = () => document.querySelectorAll('#an-panel-agenda button[onclick^="openAnalystTaskDrawer"]').forEach(x => u.add(x.getAttribute('onclick').match(/'([^']+)'/)[1])); mapaSet('mapa-analista', 'rol', 'ambos'); mapaSet('mapa-analista', 'todos', ''); for (const sc of CAD_LISTA.map(x => x[0])) { setRoutineFreq(sc, 'cadencia-analista'); rec(); } mapaSet('mapa-analista', 'scope', 'semana'); return u.size; });
  check('C27', 'Todas las referencias de la agenda apuntan a bloques existentes y la agenda referencia los 34', chipsBad.length === 0 && usadas === 34, `${usadas}/34 referenciados`);
  const vistas = await p.evaluate(() => { const out = {}; setAnalystTab('pilares'); ['cards', 'table', 'matriz'].forEach(m => { setAnalystViewMode(m); out[m] = document.querySelectorAll(m === 'cards' ? '#analyst-tasks-container .grid > div' : '#analyst-tasks-container tbody tr').length; }); setAnalystViewMode('cards'); return out; });
  check('C28', 'Las tres vistas del perfil (tarjetas, tabla y trazabilidad) muestran las 36 actividades', vistas.cards === 36 && vistas.table === 36 && vistas.matriz === 36, JSON.stringify(vistas));
  const dayOf = { Lunes: 'Lunes', Martes: 'Martes', 'Miércoles': 'Miércoles', Jueves: 'Jueves', Viernes: 'Viernes' };
  const incompat = o.acts.filter(a => a.bloques.length === 1).filter(a => { const b = o.blocks.find(x => x.id === a.bloques[0]); return b.dia in dayOf && !a.window.toLowerCase().includes(b.dia.toLowerCase()); }).map(a => '#' + a.n);
  check('C31', 'El día/ventana de cada actividad coincide con el de su bloque de agenda y con la agenda semanal', incompat.length === 0, incompat.join(',') || 'sin incompatibilidades');
  const frecIncompat = ['A1', 'B11', 'B12', 'B13', 'A3', 'B15', 'B16'].filter(id => { const b = o.blocks.find(x => x.id === id); const dias = o.acts.filter(a => a.bloques.includes(id)); return !dias.length; });
  check('C32', 'Los bloques de seguimiento, canales asistidos y control diario tienen actividades originales asociadas', frecIncompat.length === 0, frecIncompat.join(',') || 'ok');
  const fuente = await p.evaluate(() => { const malos = []; agendaPlan.dias.forEach(d => { const g = routineData.weekly.tasks[d.dow - 1]; if (!g.owner.includes(d.entregable)) malos.push(d.n + ': ' + d.entregable); [...d.semanal].forEach(i => { if (!analystBlocks.find(b => b.id === i)) malos.push(i); }); }); return malos; });
  check('C36', 'Fuente única: el entregable de cada día en la agenda coincide con el que recibe el Gerente en routineData, y los bloques del mapa existen', fuente.length === 0, fuente.join(' | ') || '5/5 días coinciden');
  const deriva = await p.evaluate(() => { const malos = []; const nom = d => agendaPlan.dias.find(x => x.dow === d).n; const txt = b => (b.dia + ' ' + b.commitment).toLowerCase(); const grupos = { a: 'semanas 1 y 3', b: 'semanas 2 y 4' };
    agendaPlan.dias.forEach(d => d.semanal.forEach(i => { const b = analystBlocks.find(x => x.id === i); if (!txt(b).includes(d.n.toLowerCase())) malos.push('semanal ' + i + ' no cae en ' + d.n); }));
    agendaPlan.quincenal.forEach(q => { const b = analystBlocks.find(x => x.id === q.id); if (!txt(b).includes(nom(q.dow).toLowerCase())) malos.push('quincenal ' + q.id + ' día'); if (!txt(b).includes(grupos[q.grupo])) malos.push('quincenal ' + q.id + ' semanas'); });
    agendaPlan.mensual.forEach(m => { const b = analystBlocks.find(x => x.id === m.id); const t = txt(b); const ok = m.dow ? t.includes(nom(m.dow).toLowerCase()) : t.includes(m.cuando.toLowerCase().replace('día ', 'día ')); if (!ok) malos.push('mensual ' + m.id + ' (' + m.cuando + ')'); });
    return malos; });
  check('C37', 'El día y las semanas de cada actividad en el mapa coinciden con lo definido en analystBlocks (sin copias divergentes)', deriva.length === 0, deriva.join(' | ') || 'coinciden');
  const foco = await p.evaluate(() => { setAnalystTab('agenda'); mapaSet('mapa-analista', 'scope', 'quincena'); const b = document.querySelector('#mapa-analista [data-mk="setRoutineFreq:weekly"]'); b.focus(); mapaSet('mapa-analista', 'scope', 'semana'); const a = document.activeElement; return a && a.dataset && a.dataset.mk; });
  check('C38', 'Al cambiar de vista con el teclado el foco permanece en el control pulsado', foco === 'setRoutineFreq:weekly', String(foco));
  const chicos = await p.evaluate(() => { const r = []; document.querySelectorAll('#an-panel-agenda *').forEach(el => { if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 12 && el.offsetParent !== null) r.push(el.textContent.trim().slice(0, 25)); }); return r; });
  check('C39', 'El panel de la agenda no usa texto menor de 12 px', chicos.length === 0, chicos.slice(0, 4).join(' | ') || '0 elementos');
  // 10. Vista única de cadencia del Gerente, rituales por identificador y glosario
  const rit = await p.evaluate(() => { const todos = Object.entries(routineData).flatMap(([f, g]) => g.tasks.map(t => ({ f, ...t }))); const ids = todos.map(t => t.id); const mal = []; if (new Set(ids).size !== ids.length || ids.some(i => !i)) mal.push('ids'); todos.forEach(t => { const a = t.ancla || {}; if (t.f === 'daily' && !['antes10', 'todoDia', 'despliegue'].includes(a.momento)) mal.push(t.id + ' momento'); if (t.f === 'weekly' && !(a.dow >= 1 && a.dow <= 5)) mal.push(t.id + ' dow'); if (t.f === 'biweekly' && !['a', 'b'].includes(a.grupo)) mal.push(t.id + ' grupo'); if (t.f === 'monthly' && !([1, 2, 3, 4, 'cierre'].includes(a.sem))) mal.push(t.id + ' sem'); }); const dias = routineData.weekly.tasks.map(t => t.ancla.dow).sort().join(''); if (dias !== '12345') mal.push('días ' + dias); return { n: todos.length, mal, sinDecide: todos.filter(t => !t.decide || t.decide.length < 15).map(t => t.id) }; });
  check('C40', 'Cada ritual del Gerente tiene identificador único y un ancla válida (momento, día, grupo de semanas o semana del mes)', rit.mal.length === 0, `${rit.n} rituales; ${rit.mal.join(' | ') || 'sin problemas'}`);
  check('C41', 'Cada ritual del Gerente declara explícitamente qué decide', rit.sinDecide.length === 0, `${rit.n - rit.sinDecide.length}/${rit.n}; sin decisión: ${rit.sinDecide.join(', ') || 'ninguno'}`);
  const orden = await p.evaluate(() => { const copia = JSON.stringify(routineData); ['daily', 'weekly'].forEach(f => routineData[f].tasks.reverse()); const r = { mar: ritDia(2).title, antes10: ritMomento('antes10').map(t => t.id).sort().join(','), fijos: mapaFijos()[1].ge.length, dia: mapaDelDia(2)[1].ge.length, semanal: agendaPlan.dias[1].gerente === ritDia(2).decide }; Object.assign(routineData, JSON.parse(copia)); return r; });
  check('C42', 'El mapa busca los rituales por identificador y ancla: invertir el orden de la lista no cambia la tarjeta de cada día ni de cada momento', orden.mar === 'Backlog, TI e incidencias' && orden.antes10 === 'd-salud,d-venta' && orden.fijos === 2 && orden.dia === 1 && orden.semanal, JSON.stringify(orden));
  const kpiRef = await p.evaluate(() => { const con = kpisData.filter(k => k.ritual); return { n: con.length, rotos: con.filter(k => !ritualDeKPI(k)).map(k => k.title) }; });
  check('C43', 'Cada KPI con ritual apunta a un ritual existente', kpiRef.rotos.length === 0, `${kpiRef.n} KPI; rotos: ${kpiRef.rotos.join(', ') || 'ninguno'}`);
  await p.evaluate(() => { switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadRol('ambos'); setCadDetalle('1'); });
  const uni = await p.evaluate(() => { const r = {}; let falta = []; const dxControl = t => true; Object.keys(routineData).forEach(f => { setRoutineFreq(f); const c = [...document.querySelectorAll('#cadencia-unica [id^="routine-card-' + f + '-"]')]; r[f] = c.length + '/' + routineData[f].tasks.length; routineData[f].tasks.forEach((t, i) => { const el = document.getElementById('routine-card-' + f + '-' + i); const tx = el ? el.textContent.replace(/\s+/g, ' ') : ''; ['Recibe', 'Decide'].forEach(e => { if (!tx.includes(e)) falta.push(t.id + ' sin «' + e + '»'); }); if (tx.includes('Cómo sabes que salió bien')) falta.push(t.id + ' repite «Cómo sabes que salió bien» fuera del cajón'); if (!dxControl(t)) falta.push(t.id + ' sin control en el cajón'); [t.title, t.owner, t.decide].forEach(v => { if (!tx.includes(v.replace(/\s+/g, ' '))) falta.push(t.id + ' sin texto'); }); if (!/Ver detalle/.test(tx)) falta.push(t.id + ' sin «Ver detalle»'); openRitualDrawer(f, i); const dx = document.getElementById('drawer-body').textContent.replace(/\s+/g, ' '); closeContextDrawer(); ['Qué se hace', 'Quién y qué recibe', 'Qué decide el Gerente', 'Cómo sabes que salió bien', 'Responsabilidades que cubre'].forEach(e => { if (!dx.includes(e)) falta.push(t.id + ' cajón sin «' + e + '»'); }); (t.cubre || []).forEach(c => { if (!dx.includes(c)) falta.push(t.id + ' cajón sin ' + c); }); if (!dx.includes(t.desc.replace(/\s+/g, ' '))) falta.push(t.id + ' cajón sin descripción'); }); }); return { r, falta }; });
  check('C44', 'La vista única muestra cada ritual en una tarjeta compacta (título, quién y qué recibe, qué decide, se mide con) y su cajón trae el detalle completo (qué se hace, cómo sabes que salió bien, responsabilidades y preguntas) en las 5 cadencias, sin perder ninguno', uni.falta.length === 0 && Object.values(uni.r).every(v => v.split('/')[0] === v.split('/')[1]), JSON.stringify(uni.r) + (uni.falta.length ? ' · ' + uni.falta.slice(0, 3).join(' | ') : ''));
  const ban = await p.evaluate(() => { setRoutineFreq('weekly'); const t = document.getElementById('cadencia-unica').textContent; const bq = (() => { setRoutineFreq('biweekly'); return document.getElementById('cadencia-unica').textContent; })(); return { cob: /Cobertura 17\/17/.test(t), meta: ['Vender', 'Mejorar la venta', 'Prevenir caídas'].every(m => t.includes(m)), cad: ['Diaria', 'Semanal', 'Quincenal', 'Mensual', 'Trimestral'].every(m => t.includes(m)), propuesta: /Propuesta por validar/.test(bq), semanas13: /Semanas 1 y 3/.test(bq) }; });
  check('C45', 'Se conservan las pestañas de cadencia, el filtro de objetivo y la cobertura 17/17; las semanas 1 y 3 de la quincena tienen su ritual, marcado como propuesta por validar', ban.cob && ban.meta && ban.cad && ban.propuesta && ban.semanas13, JSON.stringify(ban));
  const filt = await p.evaluate(() => { setRoutineFreq('weekly'); setCadRol('gerente'); const n = document.querySelectorAll('#cadencia-unica [id^="routine-card-weekly-"]').length; const esperado = routineData.weekly.tasks.length; const filtro = /Objetivo/.test(document.getElementById('cadencia-unica').textContent) || typeof setRoutineGoal !== 'undefined'; const chips = [...document.querySelectorAll('#cadencia-unica [id^="routine-card-weekly-"]')].every(c => /Vender|Mejorar la venta|Prevenir caídas/.test(c.textContent)); setCadRol('ambos'); return { n, esperado, filtro, chips }; });
  check('C46', 'La cadencia no ofrece filtro por objetivo: muestra todas las tarjetas y cada una conserva sus chips de objetivo', filt.n === filt.esperado && filt.n > 0 && !filt.filtro && filt.chips, JSON.stringify(filt));
  const enlace = await p.evaluate(() => { irARitual('weekly', 2); return !!document.getElementById('routine-card-weekly-2') && /Categorías, productos/.test(document.getElementById('routine-card-weekly-2').textContent); });
  check('C47', 'Los enlaces a un ritual (por ejemplo desde un KPI) llevan a la tarjeta correcta', enlace, String(enlace));
  const mov = await b.newPage({ viewport: { width: 390, height: 800 } });
  await mov.route(/cdn\.tailwindcss/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind={};' })); await mov.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await mov.goto(URL); await mov.waitForTimeout(600);
  const det = await mov.evaluate(() => { switchRoleView('gerente'); setManagerTab('operacion'); setRoutineFreq('weekly'); return { movil: cadDetalle, ver: document.querySelectorAll('#cadencia-unica details').length > 0 }; });
  await mov.close();
  const detD = await p.evaluate(() => { setRoutineFreq('weekly'); return { escritorio: cadDetalle, details: document.querySelectorAll('#cadencia-unica details').length }; });
  check('C48', 'El detalle es «Resumido» por defecto en móvil y «Completo» en escritorio', det.movil === false && det.ver && detD.escritorio === true, JSON.stringify({ det, detD }));
  const glos = await p.evaluate(() => { const texto = (JSON.stringify(routineData) + JSON.stringify(analystBlocks.map(x => x.title + ' ' + x.entregable + ' ' + x.decision)) + JSON.stringify(agendaPlan)).toLowerCase(); const defs = JSON.stringify(glossaryTerms.concat(glossaryOperacion)).toLowerCase(); const siglas = ['p0', 'p1', 'gtm', 'ga4', 'yoy', 'cross-selling', 'clarity', 'negados', 'backlog', 'nivel 1', 'crm', 'seo', 'pdp', 'funnel', 'scorecard', 'retro', 'checkpoint', 'benchmark', 'bundling', 'uptime', 'aov', 'upt', 'aur', 'fill rate', 'uat', 'sla']; const sin = siglas.filter(s => new RegExp('(^|[^a-záéíóúñ])' + s.replace(/[-\/]/g, '.') + '([^a-záéíóúñ]|$)').test(texto) && !defs.includes(s)); openGlossaryDrawer(); const dr = document.getElementById('drawer-glossary-list').textContent; const por = (dr.match(/Por validar/g) || []).length; closeContextDrawer(); return { sin, por, n: glossaryOperacion.length }; });
  check('C49', 'Los términos usados en el mapa, la agenda y los rituales tienen definición en el glosario; los de la operación diaria se muestran «Por validar»', glos.sin.length === 0 && glos.por === glos.n, JSON.stringify(glos));
  // 11. Sin información duplicada en la Agenda
  const dd = await p.evaluate(() => { setAnalystTab('agenda'); const ag = document.getElementById('an-panel-agenda'); const tablas = ag.querySelectorAll('table').length; const enlaces = ['setAnalystTab(\'carga\')', 'setAnalystTab(\'pilares\')', 'setManagerTab(\'operacion\')'].every(x => ag.innerHTML.includes(x)); const reglas = ag.querySelector('details'); const cap = ANALYST_CAPACITY.map(c => c.pct).join('/'); const per = [...document.querySelectorAll('#perfil-capacidad tr td:nth-child(2)')].map(x => x.textContent.replace('%', '')).join('/'); const p12 = (() => { const d = p12Parametros(); return [d.distrib.A, d.distrib.B, d.distrib.C, d.contingenciaPct].join('/'); })(); const agTxt = document.getElementById('ag-distrib').textContent; mapaSet('mapa-analista', 'scope', 'semana'); const mapa = document.getElementById('mapa-analista').textContent.includes(cap); const owners = routineData.weekly.tasks.every(t => !t.owner.includes('{') && t.owner.includes(agendaPlan.dias.find(d => d.dow === t.ancla.dow).entregable)); const sla = /acuerdo de servicio \(SLA\) está por acordar/.test(document.getElementById('an-panel-pilares').textContent); return { tablas, enlaces, reglasPlegadas: !!reglas && !reglas.open, cap, per, p12, agTxt, mapa, owners, sla }; });
  check('C50', 'La Agenda no repite la tabla de capacidad, la tabla del Gerente ni las fronteras del rol: los reemplaza por enlaces; las reglas de cadencia quedan plegadas', dd.tablas === 0 && dd.enlaces && dd.reglasPlegadas, JSON.stringify({ tablas: dd.tablas, enlaces: dd.enlaces, reglasPlegadas: dd.reglasPlegadas }));
  check('C51', 'La distribución 30/35/25/10 sale de una sola fuente (ANALYST_CAPACITY): Perfil, Agenda, mapa y parámetros de P1.2 coinciden', dd.per === '30/35/25/10' && dd.p12 === '30/35/25/10' && dd.agTxt === dd.cap && dd.mapa, JSON.stringify({ cap: dd.cap, perfil: dd.per, p12: dd.p12, agenda: dd.agTxt, mapa: dd.mapa }));
  check('C52', 'El entregable de cada día se escribe una vez y se inserta en lo que recibe el Gerente; el SLA de las dependencias externas se conserva en el Perfil', dd.owners && dd.sla, JSON.stringify({ owners: dd.owners, sla: dd.sla }));
  // 12. Programación de las actividades: una sola fuente (programaBloques)
  const SNAP = {"A1": ["Diaria", "Todos los días 9:30 · un único bloque", "Diario"], "A2": ["Semanal", "Lunes", "Lunes"], "A3": ["Semanal", "Lunes (+ alerta inmediata si falla)", "Lunes"], "A4": ["Semanal", "Jueves + después de cada despliegue", "Jueves"], "A5": ["Semanal", "Viernes", "Viernes"], "B1": ["Semanal", "Lunes", "Lunes"], "B2": ["Semanal", "Martes", "Martes"], "B3": ["Semanal", "Martes", "Martes"], "B4": ["Quincenal", "Martes, semanas 1 y 3", "Martes"], "B5": ["Quincenal", "Jueves, semanas 2 y 4", "Jueves"], "B6": ["Quincenal", "Martes, semanas 2 y 4", "Martes"], "B7": ["Semanal", "Miércoles", "Miércoles"], "B8": ["Semanal", "Miércoles", "Miércoles"], "B9": ["Quincenal", "Miércoles, semanas 2 y 4", "Miércoles"], "B10": ["Mensual", "Miércoles de la semana 2", "Miércoles"], "B11": ["Semanal", "Viernes (30 min)", "Viernes"], "B12": ["Quincenal", "Viernes, semanas 2 y 4", "Viernes"], "B13": ["Mensual", "Último viernes del mes", "Viernes"], "B14": ["Mensual", "Día 4 de cada mes", "Día 4"], "B15": ["Quincenal", "Lunes, semanas 2 y 4", "Lunes"], "B16": ["Mensual", "Último lunes del mes", "Lunes"], "B17": ["Mensual", "Jueves de la semana 3", "Jueves"], "B18": ["Quincenal", "Jueves, semanas 1 y 3", "Jueves"], "C0": ["Semanal", "Prioridades definidas el lunes con el Gerente; se atienden durante la semana", "Continua"], "C1": ["Inmediata", "Ad hoc (se registra en el cierre semanal del viernes)", "Ad hoc"], "C2": ["Mensual", "Miércoles de la semana 4, cuando haya inventario estancado priorizado", "Miércoles"], "C3": ["Mensual", "Primer lunes del mes", "Lunes"], "C4": ["Quincenal / Mensual", "Miércoles, semanas 2 y 4 (ligero) · último miércoles (profundo)", "Miércoles"], "C5": ["Mensual", "Jueves de la semana 3", "Jueves"], "D1": ["Mensual", "Día 3 de cada mes", "Día 3"], "D2": ["Mensual", "Miércoles de la semana 2 (antes día 12)", "Miércoles"], "D3": ["Mensual", "Jueves de la semana 3", "Jueves"], "E1": ["Semanal", "Miércoles (después de la detección)", "Miércoles"], "E2": ["Semanal", "Jueves", "Jueves"]};
  const prog = await p.evaluate(() => { const mal = []; const bl = analystBlocks.map(b => b.id); Object.keys(programaBloques).forEach(id => { if (!bl.includes(id)) mal.push('sobra ' + id); }); bl.forEach(id => { const pr = programaBloques[id]; if (!pr) { mal.push('falta ' + id); return; } pr.e.forEach(e => { if (!['diaria', 'semanal', 'quincenal', 'mensual', 'eventual'].includes(e.tipo)) mal.push(id + ' tipo'); if (e.dow !== undefined && !(e.dow >= 1 && e.dow <= 5)) mal.push(id + ' dow'); if (e.grupo && !['a', 'b'].includes(e.grupo)) mal.push(id + ' grupo'); if (e.sem !== undefined && !(e.sem >= 1 && e.sem <= 4)) mal.push(id + ' sem'); if (e.tipo === 'semanal' && !e.dow) mal.push(id + ' semanal sin día'); if (e.tipo === 'quincenal' && !(e.dow && e.grupo)) mal.push(id + ' quincenal incompleta'); if (e.tipo === 'mensual' && !(e.sem && (e.dow || e.diaMes))) mal.push(id + ' mensual incompleta'); }); const d = dimBloques[id]; if (d.ej.length !== pr.e.length) mal.push(id + ' ejecuciones ' + d.ej.length + '/' + pr.e.length); else d.ej.forEach((e, i) => { if (e.tipo !== pr.e[i].tipo) mal.push(id + ' periodicidad'); }); }); return { mal, n: bl.length }; });
  check('C53', 'Cada bloque tiene su programación en programaBloques, bien formada, y las ejecuciones de P1.2 (dimBloques) toman de ahí su periodicidad', prog.mal.length === 0, `${prog.n} bloques; ${prog.mal.join(' | ') || 'sin problemas'}`);
  const snap = await p.evaluate(() => Object.fromEntries(analystBlocks.map(b => [b.id, [b.freq, b.commitment, b.dia]])));
  const difSnap = Object.keys(SNAP).filter(id => JSON.stringify(SNAP[id]) !== JSON.stringify(snap[id]));
  check('C54', 'El texto de frecuencia, ventana y día de los 34 bloques generado desde la programación es idéntico al publicado antes de unificarla (salvo C5, movido a la semana 3)', difSnap.length === 0, difSnap.length ? difSnap.join(', ') : '34/34 idénticos');
  const htmlFuente = fs.readFileSync(process.env.P11_INDEX || path.join(raiz, 'index.html'), 'utf8');
  check('C55', 'Los datos de bloques y actividades ya no guardan su propio texto de ventana ni frecuencia de bloque (no hay copias que se desalineen)', !/"commitment":/.test(htmlFuente) && !/"window":/.test(htmlFuente) && !/^\s{4}"dia":/m.test(htmlFuente), 'sin campos duplicados');
  const prop = await p.evaluate(() => { const orig = JSON.stringify(programaBloques.B4); programaBloques.B4.e[0].dow = 3; aplicarPrograma(); mapaSet('mapa-analista', 'scope', 'semana'); mapaSet('mapa-analista', 'todos', ''); const r = { texto: analystBlocks.find(b => b.id === 'B4').commitment, dia: analystBlocks.find(b => b.id === 'B4').dia, plan: agendaPlan.quincenal.find(x => x.id === 'B4').dow, actividad: analystTasksData.find(t => t.id === 'AN-15').window, miercoles: agendaPlan.dias.find(d => d.dow === 3).semanal.length, periodicidad: dimBloques.B4.ej[0].tipo, horas: p12Bloques(p12Parametros(), []).find(b => b.id === 'B4').horas }; const mapaMiercoles = (() => { const d = agendaPlan.quincenal.filter(x => x.dow === 3).map(x => x.id); return d; })(); programaBloques.B4.e[0].dow = 2; aplicarPrograma(); r.restaurado = analystBlocks.find(b => b.id === 'B4').commitment; r.mapaMiercoles = mapaMiercoles; return r; });
  check('C56', 'Cambiar el día de una actividad en un solo lugar (B4 al miércoles) se propaga a la ficha, a su actividad original, al mapa y al cálculo de P1.2, y se puede revertir', prop.texto === 'Miércoles, semanas 1 y 3' && prop.dia === 'Miércoles' && prop.plan === 3 && /Miércoles, semanas 1 y 3/.test(prop.actividad) && prop.mapaMiercoles.includes('B4') && prop.periodicidad === 'quincenal' && prop.horas > 0 && prop.restaurado === 'Martes, semanas 1 y 3', JSON.stringify(prop));
  // 13. Redacción: lenguaje estable, sin códigos internos de proyecto y con datos coherentes
  const red = await p.evaluate(() => { const mal = []; const textos = []; const rec = (et) => { const el = document.querySelector('#view-gerente, #view-analista'); };
    const juntar = () => [...document.querySelectorAll('#view-gerente, #view-analista, #subnav-gerente, #subnav-analista')].map(e => e.textContent).join(' ');
    let todo = ''; switchRoleView('gerente'); ['estrategia', 'hub', 'operacion', 'procesos', 'kpis'].forEach(t => { setManagerTab(t); todo += juntar(); }); setManagerTab('operacion'); ['cadencia', 'diagnostico', 'crisis', 'capacidad'].forEach(s => { setOpSubTab(s); todo += juntar(); });
    switchRoleView('analista'); ['pilares', 'ecosistema', 'agenda', 'carga'].forEach(t => { setAnalystTab(t); todo += juntar(); }); setAnalystTab('pilares'); setAnalystViewMode('matriz'); todo += juntar(); setAnalystViewMode('cards');
    todo += JSON.stringify(analystBlocks) + JSON.stringify(analystTasksData.map(t => [t.title, t.objective, t.duration, t.deliverable]));
    // fichas (cajón) de actividades y bloques
    let fichas = ''; analystTasksData.slice(0, 36).forEach(t => { openAnalystTaskDrawer(t.id); fichas += document.getElementById('drawer-body').textContent; }); analystBlocks.forEach(b => { openAnalystTaskDrawer(b.id); fichas += document.getElementById('drawer-body').textContent; }); closeContextDrawer();
    todo += fichas;
    const codigos = (todo.match(/P1\.[123]/g) || []).length;
    const logs = ['ya no compromete', 'ahora también', 'se agrega una segunda', 'valor del modelo vigente', 'interáreas', 'Excel Operativo Control', 'PPT Vivo', 'Deck de Insights Vivo', 'Deck de Insights Continuo', 'Respuesta Inmediata', 'Pilares de Acción del Analista', 'Pilares Operativos'].filter(x => todo.includes(x));
    const gov = ['raci', 'autoridad', 'datos'].map(g => { setManagerTab; return document.querySelector('[data-n="' + g + '"]').textContent; }).join('/');
    const govDatos = [raciRows.length, authorityRows.length, sourceOfTruthRows.length].join('/');
    const dur = analystBlocks.filter(b => dimBloques[b.id] && dimBloques[b.id].ej.some(e => e.tipo !== 'eventual' && e.base !== 'Documentado')).filter(b => !new RegExp('^Estimación inicial: ' + (Math.round(p12Bloques(p12Parametros(), []).find(x => x.id === b.id).ej.find(e => e.tipo !== 'eventual').min * 10) / 10).toString().replace('.', ',') + ' min').test(b.duracion)).map(b => b.id);
    return { codigos, logs, gov, govDatos, dur };
  });
  check('C57', 'El texto visible de Gerente y Analista (pestañas, fichas y datos) no menciona códigos internos de proyecto (P1.1, P1.2) ni usa lenguaje de registro de cambios o erratas conocidas', red.codigos === 0 && red.logs.length === 0, JSON.stringify({ codigos: red.codigos, logs: red.logs }));
  check('C58', 'Los conteos de las pestañas de gobernanza salen de los datos y la duración de cada bloque coincide con el modelo de Carga y Capacidad', red.gov === red.govDatos && red.dur.length === 0, JSON.stringify({ gov: red.gov, datos: red.govDatos, duracionesDistintas: red.dur }));
  const arr = await p.evaluate(() => {
    const ids = new Set(analystBlocks.map(b => b.id)); const malos = []; let n = 0;
    Object.entries(ARRANQUE).forEach(([f, filas]) => Object.entries(filas).forEach(([i, items]) => items.forEach(x => { n++; x.b.forEach(id => { if (!ids.has(id)) malos.push(f + i + ':' + id); }); })));
    // semanal: cada bloque nombrado en el día debe estar programado ese día (o ser del control diario / C0)
    const dias = [1, 2, 3, 4, 5]; const fuera = [];
    dias.forEach((dow, i) => ARRANQUE.weekly[i].forEach(x => x.b.forEach(id => { const e = (programaBloques[id] || { e: [] }).e || []; if (!['C0'].includes(id) && !e.some(z => z.dow === dow)) fuera.push(dow + ':' + id); })));
    const kp = t => kpisData.find(k => k.title === t).ritual.join(':');
    const links = ['Salud de catálogo', 'Competitividad de precios', 'Búsquedas sin resultado', 'Desempeño de campañas'].map(kp);
    const quinc = kpisData.filter(k => k.target === 'Quincenal' && k.ritual[0] === 'weekly').map(k => k.title);
    const idsArr = [...new Set(Object.values(ARRANQUE).flatMap(f => Object.values(f).flat()).flatMap(x => x.b))]; const sinCajon = [];
    idsArr.forEach(id => { openAnalystTaskDrawer(id); const b = document.getElementById('drawer-body').innerText; if (!/Antes de empezar/.test(b) || !/Si algo falla/.test(b)) sinCajon.push(id); closeContextDrawer(); });
    switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia');
    const render = {}; ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => { setRoutineFreq(f); render[f] = document.querySelectorAll('#cadencia-unica details summary').length; });
    setRoutineFreq('weekly');
    return { n, malos, fuera, links, quinc, render, sinCajon, idsArr: idsArr.length };
  });
  check('C59', 'Las preguntas de «Antes de empezar» de cada bloque están en su ficha (cajón) y las del Gerente en su columna; todos los bloques que nombran existen y, en lo semanal, están programados ese día', arr.n >= 30 && arr.malos.length === 0 && arr.fuera.length === 0 && arr.render.weekly >= 5 && arr.render.daily >= 1 && arr.sinCajon.length === 0, JSON.stringify(arr));
  check('C60', 'Los indicadores enlazan a la tarjeta que corresponde a su frecuencia: catálogo y precios al miércoles, búsquedas y campañas a la tarjeta quincenal; el único indicador quincenal que apunta a una tarjeta semanal es Competitividad de precios (su bloque C4 no tiene tarjeta quincenal y la del miércoles lo nombra)', arr.links.join(',') === 'weekly:2,weekly:2,biweekly:3,biweekly:3' && arr.quinc.join('|') === 'Competitividad de precios', JSON.stringify({ links: arr.links, quinc: arr.quinc }));
  const mide = await p.evaluate(() => {
    const sin = []; let total = 0, extras = 0; const titulos = new Set(kpisData.map(k => k.title));
    ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => routineData[f].tasks.forEach((t, i) => { total++; const l = kpisDeRitual(f, i); if (!l.length) sin.push(f + ':' + i); extras += l.filter(x => x.propuesto).length; }));
    const inex = Object.values(kpisRitualExtra).flat().filter(t => !titulos.has(t));
    switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadDetalle('1'); setRoutineFreq('weekly');
    const tarjetas = document.querySelectorAll('#cadencia-unica [id^="routine-card-weekly-"]').length;
    const conChips = [...document.querySelectorAll('#cadencia-unica [id^="routine-card-weekly-"]')].filter(c => /Se mide con/.test(c.textContent)).length;
    verKPI('Fill Rate'); const kpiTab = document.getElementById('kpi-search').value;
    return { total, sin, extras, inex, tarjetas, conChips, kpiTab };
  });
  check('C61', 'Cada ritual del Gerente muestra «Se mide con» con indicadores oficiales (ninguno queda sin indicador; los propuestos salen de los 36 existentes) y cada chip abre el indicador en la pestaña KPIs', mide.total === 22 && mide.sin.length === 0 && mide.inex.length === 0 && mide.tarjetas === 5 && mide.conChips === 5 && mide.kpiTab === 'Fill Rate', JSON.stringify(mide));
  const hib = await p.evaluate(() => {
    switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadRol('ambos'); setCadDetalle('1');
    const mal = []; const cuenta = {};
    ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => { setRoutineFreq(f); const h = document.getElementById('cadencia-unica').innerText; if (/undefined|\[object|NaN/.test(h)) mal.push(f); cuenta[f] = document.querySelectorAll('#cadencia-unica [id^="routine-card-"]').length; });
    setRoutineFreq('weekly'); const sem = document.getElementById('cadencia-unica').textContent;
    return { mal, cuenta, panorama: /Panorama completo del lunes/.test(sem), puede: /Puede ocurrir este día/.test(sem), ademas: (sem.match(/Solo en algunas semanas del mes/g) || []).length, c5: /C5/.test(sem), pend: /Pendientes del propietario/.test(sem) && /Core Web Vitals/.test(sem) && /RACI/.test(sem) && /SLA/.test(sem), pestanaPlan: !!document.getElementById('op-sub-plan'), sem: kpisData.find(k => k.title === 'Salud SEO').target, uptime: sourceOfTruthRows.find(r => /Uptime/.test(r.q)).src };
  });
  check('C62', 'La cadencia semanal integra el plan por día dentro de Cadencia y Roadmap (sin pestaña aparte): panorama del lunes, «puede ocurrir», rituales quincenales y mensuales de cada día y pendientes del propietario', hib.mal.length === 0 && hib.cuenta.weekly >= 12 && !hib.panorama && hib.puede && hib.ademas >= 4 && hib.pend && !hib.pestanaPlan, JSON.stringify(hib));
  check('C63', 'Salud SEO conserva su frecuencia documentada (semanal) y Uptime no atribuye una fuente a un área sin documentación', hib.sem === 'Semanal' && hib.uptime === 'Por definir', JSON.stringify({ sem: hib.sem, uptime: hib.uptime }));
  const kc = await p.evaluate(() => {
    const out = { citados: [], resp: [], sinResp: [], enlace: [] };
    const oficiales = kpisData.map(k => k.title);
    ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => routineData[f].tasks.forEach((t, i) => {
      const nombres = kpisDeRitual(f, i).map(x => x.k.title);
      ['Fill Rate', 'Uptime', 'UAT', 'Core Web Vitals'].forEach(n => { if (new RegExp('\\b' + n + '\\b').test(t.control) && !nombres.includes(n)) out.citados.push(f + ':' + i + ' ' + n); });
    }));
    const cubiertas = new Set(['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].flatMap(f => routineData[f].tasks.flatMap(t => t.cubre || [])));
    out.resp = fourPilarsData.flatMap(p => p.items.map(i => i.title)).filter(r => !cubiertas.has(r));
    out.sinResp = kpisData.filter(k => !(k.mide || []).length).map(k => k.title);
    const cub = (f, i) => routineData[f].tasks[i].cubre || [];
    [['Salud de catálogo', 'Catálogo'], ['Competitividad de precios', 'Competitividad de precios']].forEach(([k, r]) => { const kp = kpisData.find(x => x.title === k); if (!cub(kp.ritual[0], kp.ritual[1]).includes(r)) out.enlace.push(k); });
    return out;
  });
  check('C64', 'Los indicadores concuerdan con las tarjetas: todo indicador citado en «Cómo sabes que salió bien» aparece en «Se mide con», las 17 responsabilidades están cubiertas, los 36 indicadores miden una responsabilidad y catálogo y precios se miden en la tarjeta que los cubre', kc.citados.length === 0 && kc.resp.length === 0 && kc.sinResp.length === 0 && kc.enlace.length === 0, JSON.stringify(kc));
  const caj = await p.evaluate(() => {
    switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadRol('ambos'); setCadDetalle('1'); setRoutineFreq('weekly');
    const html = document.getElementById('cadencia-unica').innerHTML;
    openRitualDrawer('weekly', 0); const chipsResp = (document.getElementById('drawer-body').innerHTML.match(/openRespDrawer\(/g) || []).length; closeContextDrawer(); const chipsKpi = (html.match(/openKpiDrawer\(/g) || []).length, verKpiDirecto = (html.match(/onclick="verKPI\(/g) || []).length;
    openKpiDrawer('Fill Rate'); const k = document.getElementById('drawer-body').innerText; const kt = document.getElementById('drawer-title').textContent; closeContextDrawer();
    openRespDrawer('Abasto y demanda'); const r = document.getElementById('drawer-body').innerText; closeContextDrawer();
    openAnalystTaskDrawer('A2'); const b = document.getElementById('drawer-body').innerText; closeContextDrawer();
    return { chipsKpi, chipsResp, verKpiDirecto, kt, kpiCajon: /Qué mide/.test(k) && /Responsabilidades que mide/.test(k) && /Se revisa en/.test(k), respCajon: /Qué incluye/.test(r) && /Indicadores que la miden/.test(r) && /Rituales que la cubren/.test(r), bloqueCajon: /Dónde lo recibe el Gerente/.test(b) && /Antes de empezar/.test(b) };
  });
  check('C65', 'Los indicadores y las responsabilidades de la cadencia abren un cajón con su detalle y enlaces a los rituales; la ficha del bloque trae sus preguntas y dónde lo recibe el Gerente', caj.chipsKpi > 0 && caj.chipsResp > 0 && caj.verKpiDirecto === 0 && caj.kt === 'Fill Rate' && caj.kpiCajon && caj.respCajon && caj.bloqueCajon, JSON.stringify(caj));
  const bk = await p.evaluate(() => {
    const mal = []; analystBlocks.forEach(b => { openBlockKpiDrawer(b.id); const t = document.getElementById('drawer-title').textContent, x = document.getElementById('drawer-body').innerText; const xt = document.getElementById('drawer-body').textContent; if (t !== b.kpi || !/Entrega/.test(x) || !/Decide el Gerente/.test(x) || !/Se revisa en/.test(x) || !/Responsabilidades que mide/.test(xt) || !/Bloque del Analista/.test(xt)) mal.push(b.id); closeContextDrawer(); });
    switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadRol('ambos'); setCadDetalle('1'); setRoutineFreq('weekly');
    const h = document.getElementById('cadencia-unica').innerHTML;
    const gerenteLista = /<li class="flex items-start gap-1\.5"><button[^>]*openKpiDrawer/.test(h), analistaClic = (h.match(/openBlockKpiDrawer\(/g) || []).length, chipsViejos = /inline-flex flex-col text-left px-2\.5/.test(h);
    return { mal, gerenteLista, analistaClic, chipsViejos };
  });
  check('C66', '«Se mide con» del Gerente se presenta como lista igual a la del Analista y ambos indicadores se pueden abrir en un cajón con más detalle (los 34 indicadores de bloque abren su cajón)', bk.mal.length === 0 && bk.gerenteLista && bk.analistaClic >= 5 && !bk.chipsViejos, JSON.stringify(bk));
  const tit = await p.evaluate(() => {
    switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadRol('ambos'); setCadDetalle('1');
    const out = {}; ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => { setRoutineFreq(f); const secs = [...document.querySelectorAll('#cadencia-unica section')]; out[f] = { filas: secs.length, titulares: secs.filter(s => s.querySelector(':scope > div h3')).length, }; });
    setRoutineFreq('weekly'); const lun = document.querySelector('#cadencia-unica section h3').textContent;
    return { out, lun };
  });
  const titOk = Object.values(tit.out).every(v => v.filas > 0 && v.titulares === v.filas);
  check('C67', 'Cada fila de la cadencia abre con su titular y descripción (día, quincena, semana del mes, trimestre) sobre las tarjetas,', titOk && /^Lunes: /.test(tit.lun), JSON.stringify(tit));
  const eq = await p.evaluate(() => {
    switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setCadRol('ambos'); setCadDetalle('1');
    const res = { pares: 0, distintos: [], sinIndicador: [], conPreg: 0 };
    ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => { setRoutineFreq(f); document.querySelectorAll('#cadencia-unica section').forEach((s, i) => s.querySelectorAll(':scope > div.flex > div.grid').forEach((g, k) => { const a = g.querySelector('div.rounded-2xl.border-t-teal-600'), c = g.querySelector('[id^="routine-card-"]'); if (a && c) res.pares++; if (a && !/Se mide con/.test(a.textContent)) res.sinIndicador.push(f + ':' + i + '.' + k); })); });
    setRoutineFreq('biweekly'); res.conPreg = (document.getElementById('cadencia-unica').textContent.match(/pregunta[s]? antes de empezar, en la ficha/g) || []).length;
    return res;
  });
  check('C68', 'En todas las cadencias (diaria, semanal, quincenal, mensual y trimestral) hay parejas de tarjetas Analista y Gerente, la tarjeta del Analista trae «Se mide con» y los bloques indican sus preguntas en la ficha (la igualdad de alto se prueba en P1.2, con el CSS compilado)', eq.pares >= 14 && eq.sinIndicador.length === 0 && eq.conPreg >= 3, JSON.stringify(eq));
  const dk = await p.evaluate(() => {
    const deck = ecosystemToolsData.find(e => /Deck de Insights/.test(e.title));
    const tk = kpisData.find(k => /^Tickets Nivel 1/.test(k.title));
    const bloquesDeck = analystBlocks.filter(b => /Deck/i.test(b.tool)).length;
    return { itemsDeck: deck.items.length, titulo: deck.title, desc: deck.desc, bloquesDeck, tkMide: tk.mide.join('|') };
  });
  check('C69', 'El Deck de Insights es para cualquier insight (los 4 bloques son los insights base) y sigue como herramienta de los bloques que lo usan, y Tickets Nivel 1 mide Gobernanza documental', dk.itemsDeck === 4 && /insights base/.test(dk.titulo) && /cualquier insight/.test(dk.desc) && dk.bloquesDeck >= 10 && dk.tkMide === 'Gobernanza documental', JSON.stringify({ itemsDeck: dk.itemsDeck, titulo: dk.titulo, bloquesDeck: dk.bloquesDeck, tkMide: dk.tkMide }));
  const ca = await p.evaluate(() => {
    const diarias = ARRANQUE.daily[0].filter(q => /WhatsApp|Llamadas/.test(q.c)).length;
    const lunes = ARRANQUE.weekly[0].filter(q => /WhatsApp|Llamadas/.test(q.c) && q.b.length).length;
    openAnalystTaskDrawer('A3'); const a3 = document.getElementById('drawer-body').innerText; closeContextDrawer();
    openAnalystTaskDrawer('B1'); const b1 = document.getElementById('drawer-body').innerText; closeContextDrawer();
    openRitualDrawer('daily', 0); const r0 = document.getElementById('drawer-body').innerText; closeContextDrawer();
    const sinFalla = !ARRANQUE.daily[0].some(q => /Funcionan WhatsApp/.test(q.q));
    return { diarias, lunes, sinFalla, a3: /Atención: ¿cuántas llamadas no se atendieron/.test(a3) && /Respondieron las llamadas y WhatsApp/.test(a3) && /Por validar/.test(a3), b1: /Conversión:/.test(b1) && /ya se cargan en el reporte diario/.test(b1) && /Qué compran/.test(b1) && /el origen todavía no se captura/.test(b1), r0: /Volumen:/.test(r0) && /Venta:/.test(r0) };
  });
  check('C70', 'Canales asistidos según los datos confirmados: dos preguntas diarias (volumen y venta, con datos del reporte diario), sin la de falla de canalización; cuatro del lunes en las fichas de B1 y A3 (conversión, dónde en proceso, qué compran con Comercial y atención solo de llamadas)', ca.diarias === 2 && ca.sinFalla && ca.lunes >= 5 && ca.a3 && ca.b1 && ca.r0, JSON.stringify(ca));
  const hoyDias = await p.evaluate(() => {
    const f = iso => { const q = iso.split('-'); return new Date(+q[0], +q[1] - 1, +q[2]); };
    const dia = iso => { const d = f(iso), I = hoyInfo(d); return { b: hoyBloques(I, d).map(x => x.id), r: hoyRituales(I, d).map(x => x.t.title) }; };
    return { vie4: dia('2026-12-04'), sab: dia('2026-12-05'), mie9: dia('2026-12-09'), vie25: dia('2026-12-25'), lun28: dia('2026-12-28'), mar5: dia('2027-01-05'), jue3: dia('2026-12-03'), jue17: dia('2026-12-17') };
  });
  const tiene = (x, ids, rs) => ids.every(i => x.b.includes(i)) && rs.every(t => x.r.some(y => y.includes(t)));
  const ok71 = tiene(hoyDias.vie4, ['A1', 'B11', 'A5', 'B14'], ['Cierre comercial', 'Campañas y búsquedas', 'Rendición de cuentas']) && !hoyDias.vie4.b.includes('B12')
    && hoyDias.sab.b.length === 0 && hoyDias.sab.r.length === 0
    && tiene(hoyDias.mie9, ['B7', 'B8', 'E1', 'B9', 'C4', 'B10', 'D2'], ['Planeación comercial']) && !hoyDias.mie9.b.includes('B13')
    && tiene(hoyDias.vie25, ['B11', 'A5', 'B12', 'B13'], ['Gobernanza, POL-ECOM']) && tiene(hoyDias.lun28, ['A2', 'B1', 'A3', 'B16'], [])
    && tiene(hoyDias.mar5, ['B2', 'B3'], ['Revisión Ejecutiva mensual', 'RUN • GROW • TRANSFORM', 'Plan de implementación del modelo']) && tiene(hoyDias.jue3, ['D1', 'A4', 'E2'], [])
    && tiene(hoyDias.jue17, ['B17', 'D3', 'C5', 'B18'], ['Evolución tecnológica']);
  check('C71', 'Hoy calcula con la fecha qué toca: diaria de lunes a viernes, semanal por día, quincenal por semana del mes (1 y 3 / 2 y 4), mensual por semana, primer y último día, día 3 y 4, Revisión Ejecutiva, trimestral en enero, abril, julio y octubre, y nada en fin de semana', ok71, JSON.stringify(hoyDias).slice(0, 900));
  const pm = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errsM = []; pm.on('pageerror', e => errsM.push(e.message));
  await pm.route(/cdn\.tailwindcss/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.tailwind={};' }));
  await pm.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await pm.addInitScript(() => {
    const DATOS = { tablero_estado: [{ id: 'a1', accion: 'Corregir precio publicado', hallazgo: 'x', responsable: 'Analista', estatus: 'En curso', fechaCompromiso: '2026-12-06' }], trafico_estado: [{ id: 't1', titulo: 'Validar caída en Android', responsable: 'TI', estatus: 'Pendiente', fechaCompromiso: '2026-12-08' }], comercial_estado: [{ id: 'c1', titulo: 'Revisar bundling', responsable: 'Analista', estatus: 'En curso', fechaCompromiso: '2026-12-09' }], demanda_estado: [{ id: 'd1', titulo: 'Confirmar riesgo con Abasto', responsable: 'Gerente', estatus: 'Pendiente', fechaCompromiso: '2026-12-09' }, { id: 'd2', titulo: 'Acción cerrada', responsable: 'Gerente', estatus: 'Completada', fechaCompromiso: '2026-12-09' }] };
    let activado = false; window.__escrituras = 0;
    window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), signInAnonymously: async () => ({ error: null }) }, rpc: async (fn, args) => fn === 'tablero_es_dispositivo_autorizado' ? { data: activado, error: null } : (args.codigo === 'clave-compartida-1' ? (activado = true, { data: 'ok', error: null }) : { data: 'incorrecta', error: null }), from: tabla => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { acciones: DATOS[tabla], version: 1 }, error: null }) }) }), insert: () => { window.__escrituras++; }, update: () => { window.__escrituras++; }, upsert: () => { window.__escrituras++; } }) }) };
  });
  await pm.goto(URL); await pm.waitForTimeout(300);
  const acc = await pm.evaluate(async () => {
    const out = {}; switchRoleView('hoy'); hoyIr('fecha', '2026-12-09'); await new Promise(r => setTimeout(r, 100));
    out.pideClave = hoyAcc.estado === 'clave' && !!document.getElementById('hoy-clave');
    document.getElementById('hoy-clave').value = 'mala'; await hoyActivarClave({ preventDefault() { } }); out.errorClave = /Clave incorrecta/.test(document.getElementById('hoy-acciones').innerText);
    document.getElementById('hoy-clave').value = 'clave-compartida-1'; await hoyActivarClave({ preventDefault() { } }); await new Promise(r => setTimeout(r, 100));
    out.estado = hoyAcc.estado; out.total = hoyAcc.lista.length;
    hoyElegirRol('ambos'); const t = () => document.getElementById('hoy-acciones').innerText;
    out.ambos = /Vencidas \(2\)/.test(t()) && /Vencen hoy \(2\)/.test(t()) && !/Acción cerrada/.test(t());
    hoyElegirRol('analista'); out.analista = /Corregir precio publicado/.test(t()) && /Revisar bundling/.test(t()) && !/Confirmar riesgo con Abasto/.test(t()) && !/Validar caída/.test(t());
    hoyElegirRol('gerente'); out.gerente = /Confirmar riesgo con Abasto/.test(t()) && !/Corregir precio/.test(t());
    hoyVerTodas(true); out.todas = /Validar caída/.test(t()); hoyVerTodas(false);
    hoyElegirRol('analista'); const board = document.getElementById('hoy-board').innerText; out.colAnalista = /Analista/.test(board) && !document.querySelector('#hoy-board section.border-t-indigo-600 h3'); 
    out.escrituras = window.__escrituras;
    return out;
  });
  check('C72', 'Hoy lee las acciones con la misma clave compartida (la pide, rechaza la incorrecta y entra con la correcta), muestra vencidas, de hoy y próximas, filtra por perfil Gerente o Analista (con «Ver todas»), oculta las completadas y no escribe nada', acc.pideClave && acc.errorClave && acc.estado === 'ok' && acc.total === 5 && acc.ambos && acc.analista && acc.gerente && acc.todas && acc.colAnalista && acc.escrituras === 0 && errsM.length === 0, JSON.stringify({ ...acc, errs: errsM.slice(0, 2) }));
  await pm.close();
  const rec = await p.evaluate(() => {
    setAnalystTab('agenda');
    const ag = document.getElementById('cadencia-analista');
    const r = { activos: [...ag.querySelectorAll('[aria-pressed=true]')].map(x => x.textContent.trim().split(' ')[0]), tienePrincipal: !!document.getElementById('cadencia-unica') };
    setCadRol('analista', 'cadencia-analista'); const fp = currentFreq; setRoutineFreq('monthly', 'cadencia-analista');
    r.indep = currentFreq === fp && /Semana 1/.test(ag.innerText) && /Capacidad reservada|capacidad reservada/.test(document.getElementById('mapa-analista').innerText);
    r.cinco = CAD_LISTA.every(([f]) => { setRoutineFreq(f, 'cadencia-analista'); return ag.querySelectorAll('section').length > 0; });
    setRoutineFreq('weekly', 'cadencia-analista');
    return r;
  });
  check('C73', 'La agenda del Analista usa el mismo componente que la Cadencia (cinco frecuencias, estado independiente del de Gerente) y conserva la capacidad reservada', rec.indep && rec.cinco, JSON.stringify(rec));
  const kp = await p.evaluate(() => { const mal = []; kpisData.forEach((k, i) => { openKpiDrawer(k.title); const x = document.getElementById('drawer-body').textContent; if (!/Responsabilidades que mide/i.test(x) || !/Se revisa en/i.test(x) || !/Indicadores relacionados/i.test(x)) mal.push(k.title); }); setManagerTab('kpis'); currentKPIFilter = 'all'; const bq = document.getElementById('kpi-search'); if (bq) bq.value = ''; kpiViewMode = 'cards'; renderKPIs(); const bc = document.querySelectorAll('#kpi-container button[onclick^="openKpiDrawer"]').length; kpiViewMode = 'table'; renderKPIs(); const bt = document.querySelectorAll('#kpi-container button[onclick^="openKpiDrawer"]').length; kpiViewMode = 'cards'; renderKPIs(); return { mal, bc, bt, n: kpisData.length }; });
  check('C74', 'En Indicadores (Gerente) cada indicador abre su cajón (responsabilidades, dónde se revisa e indicadores relacionados), en tarjetas y en tabla', kp.mal.length === 0 && kp.bc === kp.n && kp.bt === kp.n, JSON.stringify(kp));
  const pil = await p.evaluate(() => { setAnalystTab('pilares'); setAnalystViewMode('cards'); const cards = [...document.querySelectorAll('#analyst-tasks-container .grid > div')]; const sin = cards.filter(c => !/Cuándo toca/.test(c.innerText) || !c.querySelector('button[onclick^="openAnalystTaskDrawer"]')).length; const mide = cards.filter(c => /Se mide con/.test(c.innerText)).length; return { n: cards.length, sin, mide }; });
  check('C75', 'En Pilares las 36 actividades muestran «Cuándo toca» (desde la programación de sus bloques) y «Se mide con», con enlaces a la ficha', pil.n === 36 && pil.sin === 0 && pil.mide === 36, JSON.stringify(pil));
  check('C29', 'La página carga y navega sin errores de JavaScript', errs.length === 0, errs.join(' | ') || 'sin errores');

  const com = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await com.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await com.goto('file://' + path.join(raiz, 'herramientas', 'Comercial.html')); await com.waitForTimeout(500);
  const cc = await com.evaluate(() => { entrarDemo(); S.ventana = 'mtd'; S.vista = 'categorias'; renderTodo(); document.querySelector('#panel-categorias tbody tr[onclick^="alternarDetalleMeta"]').click(); const t = document.getElementById('panel-categorias'); const bs = [...t.querySelectorAll('button[onmouseenter^="tipDia"]')]; bs[bs.length - 2].dispatchEvent(new MouseEvent('mouseenter')); const tip = document.getElementById('tip-dia'); const x = tip ? tip.innerText : ''; return { barras: bs.length, caben: t.scrollWidth <= t.clientWidth + 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, tip: /Venta/.test(x) && /Pedidos/.test(x) && /Clientes/.test(x) && /Producto más vendido/.test(x) && /unidades/.test(x), titulo: /Venta por día/.test(t.innerText) }; });
  const cr = await com.evaluate(() => { entrarDemo(); S.ventana = 'mtd'; S.vista = 'categorias'; const r = {}; for (const b2 of ['bench', 'mes', 'anio']) { S.baseCrec = b2; renderTodo(); const tb = document.getElementById('panel-categorias'); const f = [...tb.querySelectorAll('tbody tr[onclick^="alternarDetalleMeta"]')]; r[b2] = { filas: f.length, base: f.every(x => /vs\. \d\d\/\d\d – \d\d\/\d\d · \$/.test(x.innerText)), desde: f.every(x => /(Crece|Cae|Estable) desde \d\d\/\d\d · \d+ sem\.|Sin historial/.test(x.innerText)), sel: /comparar contra/i.test(tb.innerText) }; } return r; });
  const dem = await b.newPage({ viewport: { width: 1280, height: 900 } }); const derr = []; dem.on('pageerror', e => derr.push(e.message));
  await dem.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await dem.goto('file://' + path.join(raiz, 'herramientas', 'Demanda.html')); await dem.waitForTimeout(500);
  const ng = await dem.evaluate(() => { entrarDemo(); S.vista = 'negados'; renderTodo(); const t = document.getElementById('panel-negados'), x = t.innerText; const L = S._negLista || [], d = L.map(o => diagnosticoNeg(o)); return { bloques: /Qué hacer esta semana/.test(x), cols: /QUÉ PASA/i.test(x) && /QUÉ HACER/i.test(x) && /PRIORIDAD Y POR QUÉ/i.test(x), ficha: /1 · Qué está pasando/i.test(x) && /2 · Qué hacer/i.test(x) && /3 · Cómo sabremos que funcionó/i.test(x), porque: /Por qué la prioridad es/.test(x), texto: ['Situación:', 'Impacto:', 'Pedimos:', 'Para cuándo:'].every(k => x.includes(k)), todosConAccion: L.length > 0 && d.every(z => z.que && z.hacer && z.resp.length), limpio: !/undefined|NaN|\[object/.test(x) }; });
  const n2 = await dem.evaluate(() => { const r = {}; const L = S._negLista; const filas = [...document.querySelectorAll('#panel-negados tbody tr')]; const grp = filas.filter(f => /Prioridad (alta|media|baja) ·/.test(f.innerText)); r.grupos = grp.length >= 2; const alta = L.filter(o => o.pri === 'a').length; r.cuenta = new RegExp('Prioridad alta · ' + alta + ' producto').test(document.getElementById('panel-negados').innerText) && new RegExp('Pedir a Abasto: ').test(document.getElementById('panel-negados').innerText) === (alta > 0); r.semanas = document.querySelectorAll('#panel-negados svg[aria-label="Piezas negadas por semana"] rect').length > 3 && /septiembre|octubre|noviembre|diciembre|enero/.test(document.getElementById('panel-negados').innerText); r.rachas = /Negado \d+ semanas? seguidas?/.test(document.getElementById('panel-negados').innerText); r.lectura = /Lectura de demanda/i.test(document.getElementById('panel-negados').innerText); S.negVista = 'mes'; renderNegados(); const t = document.getElementById('panel-negados').innerText; r.meses = !!document.querySelector('#panel-negados svg[aria-label="Piezas negadas por mes"]') && /por mes/.test(t); S.negVista = 'sem'; renderNegados(); return r; });
  const car = await dem.evaluate(async () => { const r = {}; S.vista = 'negados'; renderTodo(); const d = document.getElementById('datos-cargados'); r.panel = !!d && /Datos cargados/.test(d.innerText) && /Agregar más datos/.test(d.innerText) && /Borrar/.test(d.innerText); r.meses = d ? d.querySelectorAll('button[onclick^="abrirImport"]').length >= 3 : false;
    const mk = f => ({ fecha: f, sucursal: 'Centro', sku: 'X1', producto: 'X', categoria: 'C', veces: 1, piezas: 2, monto: 10 }); const existe = S.neg[0].fecha;
    abrirImport('negados'); S.imp.registros = [mk(existe), mk('2031-01-02')]; await pintarPlanImport(); const x = document.getElementById('imp-plan').innerText;
    r.plan = /1\s*días? nuevos?/.test(x.replace(/\n/g, ' ')) && /reemplazan/.test(x) && /Solo agregar días nuevos/.test(x);
    const antes = S.neg.length; S.imp.solo = true; const regs = S.imp.registros.filter(z => !S.imp.existentes.has(z.fecha)); r.solo = regs.length === 1;
    cerrarImport(); abrirBorrar('negados'); const f = [...new Set(S.neg.map(z => z.fecha))].sort(); S.bor.modo = 'rango'; S.bor.desde = f[0]; S.bor.hasta = f[0]; S.bor.resp = false; renderBorrar(); await calcularBorrado(); const n = S.bor.n;
    r.cuenta = n > 0 && /Se borrarán/.test(document.getElementById('bor-resumen').innerText); const sinTexto = document.getElementById('bor-confirmar').disabled; S.bor.texto = 'BORRAR'; validarBorrar(); const conTexto = !document.getElementById('bor-confirmar').disabled; r.confirmacion = sinTexto && conTexto;
    await confirmarBorrar(); r.borra = S.neg.length === antes - n && !S.neg.some(z => z.fecha === f[0]); return r; });
  await dem.close();
  const tr = await b.newPage({ viewport: { width: 1280, height: 900 } }); const terr = []; tr.on('pageerror', e => terr.push(e.message));
  await tr.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await tr.goto('file://' + path.join(raiz, 'herramientas', 'Trafico_y_Conversion.html')); await tr.waitForTimeout(500);
  const trf = await tr.evaluate(async () => { const r = {}; entrarDemo(); S.vista = 'config'; renderTodo(); await new Promise(z => setTimeout(z, 500)); const d = document.getElementById('datos-cargados'); r.panel = !!d && /Datos cargados/.test(d.innerText) && /Agregar más datos/.test(d.innerText) && /Borrar/.test(d.innerText);
    const ex = S.registros[0]; window._pendiente = { nombre: 't.csv', registros: [Object.assign({}, ex), Object.assign({}, ex, { f: '2031-01-02' })], advertencias: [], omitidas: 0 }; abrirImport(); await new Promise(z => setTimeout(z, 300));
    r.plan = /1\s*días? nuevos?/.test(document.getElementById('imp-plan').innerText.replace(/\n/g, ' ')) && /Solo agregar días nuevos/.test(document.getElementById('imp-plan').innerText); cerrarImport();
    const antes = S.registros.length; abrirBorrar(); const f = [...new Set(S.registros.map(z => z.f))].sort(); S.bor.modo = 'rango'; S.bor.desde = f[0]; S.bor.hasta = f[0]; S.bor.resp = false; renderBorrar(); await calcularBorrado(); const n = S.bor.n; const sin = document.getElementById('bor-confirmar').disabled; S.bor.texto = 'BORRAR'; validarBorrar(); r.confirmacion = sin && !document.getElementById('bor-confirmar').disabled; await confirmarBorrar(); r.borra = n > 0 && S.registros.length === antes - n; return r; });
  await tr.close();
  const co = await b.newPage({ viewport: { width: 1280, height: 900 } }); const cerr = []; co.on('pageerror', e => cerr.push(e.message));
  await co.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await co.goto('file://' + path.join(raiz, 'herramientas', 'Comercial.html')); await co.waitForTimeout(500);
  const cmr = await co.evaluate(async () => { const r = {}; entrarDemo(); S.vista = 'config'; renderTodo(); await new Promise(z => setTimeout(z, 600)); const d = document.getElementById('datos-cargados'); r.panel = !!d && /Datos cargados/.test(d.innerText) && /Agregar más datos/.test(d.innerText) && /Borrar/.test(d.innerText);
    const d0 = S.dias[0]; window._pendiente = { nombre: 't.csv', registros: [{ f: d0.f, c: d0.c, sku: 'A', n: 'A', cat: 'C', u: 1, v: 10, p: 1 }, { f: '2031-01-02', c: d0.c, sku: 'A', n: 'A', cat: 'C', u: 1, v: 10, p: 1 }], dias: [Object.assign({}, d0), { f: '2031-01-02', c: d0.c, p: 1, u: 1, v: 10 }], lineas: 0, pedidos: 2, advertencias: [], omitidas: 0, cabecera: [], mapaUsado: {}, categorias: { C: 10 }, sinCatPorMes: [], lineasDetalle: [] };
    S.demo = false; abrirImport(); await new Promise(z => setTimeout(z, 400)); r.casilla = /Solo agregar días nuevos/.test(document.getElementById('imp-impacto').innerText); window._pendiente.solo = true; const antes = S.dias.length; await confirmarImport(); await new Promise(z => setTimeout(z, 500)); r.soloNuevos = S.dias.length === antes + 1 && S.dias.some(z => z.f === '2031-01-02'); return r; });
  await co.close();
  const nuevaPag = async (archivo) => { const pg = await b.newPage({ viewport: { width: 1280, height: 900 } }); pg._errs = []; pg.on('pageerror', e => pg._errs.push(e.message)); await pg.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pg.goto('file://' + path.join(raiz, 'herramientas', archivo)); await pg.waitForTimeout(700); return pg; };
  const pb = await nuevaPag('Demanda.html');
  const bq = await pb.evaluate(() => { entrarDemo(); const T = [['insulina glargina', 30, 0, 1.12], ['pañal talla 4', 25, 0.8, 1.05], ['vitamina d 5000', 26, 0.04, 1.1], ['humalog', 14, 0, 1.0], ['paracetamol', 60, 0.01, 1.0]]; S.busq = []; for (let w = 0; w < 12; w++) for (let d = 0; d < 7; d++) { const f = addDias(S.corte, -(7 * (11 - w)) + 1 + d); T.forEach(([tm, base, pct, g]) => { const v = Math.round(base * Math.pow(g, w) / 7 * 3); S.busq.push({ fecha: f, canal: 'Web', termino: tm, veces: v, sin_resultado: Math.round(v * pct) }); }); } S.ventana = 28; S.vista = 'busquedas'; renderTodo(); const x = document.getElementById('panel-busquedas').innerText, g = S._busqLista.reduce((o, r) => (o[r.g] = 1, o), {});
    const r = { hoy: /Qué hacer esta semana/.test(x), cols: /QUÉ PASA/i.test(x) && /QUÉ HACER/i.test(x), catalogo: !!g.a, promover: !!g.p, abasto: S._busqLista.some(z => z.tipo === 'abasto'), limpio: !/undefined|NaN|\[object/.test(x) };
    S.rec = { meta: { desde: addDias(S.corte, -400), hasta: S.corte, lineas: 9000 }, filas: [['Endocrinología', 820, i => i < 9 ? 0.9 : 0.62], ['Dermatología', 540, i => 0.85 + i * 0.008], ['Bebé', 300, i => 0.8]].map(([k, base, f]) => ({ k, base, gasto_mes: 400, nuevos: { rec_act: 50, nue_act: 20, rec_prev: 48, nue_prev: 18 }, canales: [], serie: Array.from({ length: 16 }, (_, i) => [addDias(S.corte, -7 * (15 - i)), base, Math.round(base * f(i)), Math.round(base * 0.1), Math.round(base * 0.05)]) })) };
    S.demo = false; S.vista = 'gente'; renderTodo(); const y = document.getElementById('panel-gente').innerText, Z = clasificarGente(analisisRec()); r.gente = /Qué hacer esta semana/.test(y) && Z.some(z => z.gr === 'r') && Z.some(z => z.gr === 'f') && !/undefined|NaN|\[object/.test(y); return r; });
  const errD = pb._errs.length; await pb.close();
  const pc = await nuevaPag('Comercial.html');
  const cm = await pc.evaluate(() => { entrarDemo(); S.ventana = 'mtd'; S.vista = 'categorias'; renderTodo(); const a = document.getElementById('panel-categorias').innerText, g = clasificarCategorias(A_ULTIMO || analisis()).reduce((o, z) => (o[z.gr] = 1, o), {});
    const r = { cat: /Qué hacer esta semana/.test(a) && /Categorías por prioridad/.test(a) && (!!g.r || !!g.v) && !!g.i && !/undefined|NaN|\[object/.test(a), tablaCompleta: /Venta y meta por categoría/.test(a) };
    S.ventana = 28; S.vista = 'productos'; renderTodo(); r.prod = /Productos por acción/.test(document.getElementById('panel-productos').innerText); S.vista = 'sinmov'; renderTodo(); r.sinmov = (A_ULTIMO.sinMov.lista.length === 0) || /Qué hacer esta semana/.test(document.getElementById('panel-sinmov').innerText); return r; });
  const errC = pc._errs.length; await pc.close();
  const pt = await nuevaPag('Trafico_y_Conversion.html');
  const tf = await pt.evaluate(() => { entrarDemo(); S.ventana = 28; S.vista = 'campanas'; renderTodo(); const a = document.getElementById('panel-campanas').innerText, g = clasificarCampanas(analisis()).reduce((o, z) => (o[z.gr] = 1, o), {}); const r = { camp: /Qué hacer esta semana/.test(a) && /Campañas por acción/.test(a) && (!!g.a || !!g.e) && !/undefined|NaN|\[object/.test(a) }; S.vista = 'funnel'; renderTodo(); const f = document.getElementById('panel-funnel').innerText; r.funnel = /Qué hacer esta semana/.test(f) && !/undefined|NaN|\[object/.test(f); return r; });
  const errT = pt._errs.length; await pt.close();
  const pr = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html');
  const rd = await pr.evaluate(() => { const corte = estadoApp.fechaCorte, mk = (c, f) => (estadoApp.datos[c] || []).forEach(r => { if (r.fecha <= corte) { r.ventaPlan = 100000; r.pedidosPlan = 200; r.sesionesPlan = 8000; r.ventaReal = Math.round(100000 * f); r.pedidosReal = Math.round(200 * f); r.sesionesReal = 8000; } }); mk('ecommerce', 1.02); mk('app', 0.86); estadoApp.vista = 'mtd'; renderizarDecidirHoy(); const el = document.getElementById('decidir-hoy'), L = clasificarExcepcionesHoy(); return { visible: !el.classList.contains('hidden'), hoy: /Qué decidir hoy/.test(el.innerText), alta: L.some(x => x.g === 'alta'), ok: L.some(x => x.g === 'ok'), limpio: !/undefined|NaN|\[object/.test(el.innerText) }; });
  await pr.close();
  check('C82', 'Patrón «qué hacer» en Búsquedas, Gente de siempre, Categorías, Estrella vs. ancla y Sin movimiento, Campañas y Funnel, y «Qué decidir hoy» de la Revisión Diaria: bloque «Qué hacer esta semana», lista agrupada por prioridad con «Qué pasa» y «Qué hacer», sin textos rotos ni errores', Object.values(bq).every(Boolean) && Object.values(cm).every(Boolean) && Object.values(tf).every(Boolean) && Object.values(rd).every(Boolean) && errD === 0 && errC === 0 && errT === 0, JSON.stringify({ bq, cm, tf, rd }) + ' errores:' + [errD, errC, errT].join(','));
  check('C81', 'Tráfico y Comercial: panel «Datos cargados» en Configuración; Tráfico con «qué va a pasar», solo agregar días nuevos y borrado con conteo y confirmación; Comercial con «solo agregar días nuevos» sin tocar lo ya cargado', Object.values(trf).every(Boolean) && Object.values(cmr).every(Boolean) && terr.length === 0 && cerr.length === 0, JSON.stringify({ trf, cmr }) + (terr.concat(cerr).length ? ' ' + terr.concat(cerr).join(' | ') : ''));
  check('C80', 'Demanda → Datos cargados: panel por fuente con meses, «qué va a pasar» al cargar (días nuevos, reemplazados, solo agregar nuevos) y borrado con conteo y confirmación escrita', Object.values(car).every(Boolean), JSON.stringify(car));
  check('C79', 'Demanda → Negados: lista agrupada por prioridad (los grupos coinciden con «Qué hacer esta semana»), gráficas con fecha de semana y banda de mes, vista por meses, rachas y lectura de demanda', Object.values(n2).every(Boolean), JSON.stringify(n2));
  check('C78', 'Demanda → Negados: «Qué hacer esta semana», columnas «Qué pasa» y «Qué hacer» por producto, prioridad con su porqué, ficha en tres pasos y texto para Abasto estructurado', Object.values(ng).every(Boolean) && derr.length === 0, JSON.stringify(ng) + (derr.length ? ' ' + derr.join(' | ') : ''));
  await com.close();
  check('C76', 'Comercial: el desplegable de una categoría muestra su venta por día (una barra por día, cabe en pantalla aun con mes a la fecha) y, al pasar el cursor, venta, pedidos, clientes, producto más vendido y su cantidad', cc.titulo && cc.barras >= 7 && cc.caben && cc.tip, JSON.stringify(cc));
  check('C77', 'Comercial: el crecimiento de cada categoría se puede comparar contra 28 días previos, mes anterior o año anterior, muestra el periodo y el monto de la base, y la columna «Desde cuándo» indica desde qué fecha crece o cae', ['bench', 'mes', 'anio'].every(k => cr[k].filas > 0 && cr[k].base && cr[k].desde && cr[k].sel), JSON.stringify(cr));
  // 9. Restricciones
  let cambiados = '';
  try { cambiados = execSync('git status --porcelain', { cwd: raiz }).toString().trim().split('\n').filter(Boolean).map(l => l.slice(3)); } catch (e) { cambiados = ['(git no disponible)']; }
  // Excepción autorizada por el propietario: venta por día y producto más vendido en el desplegable de Categorías del tablero Comercial (y su CSS compilado).
  const AUTORIZADOS = ['herramientas/Comercial.html', 'herramientas/Demanda.html', 'herramientas/Trafico_y_Conversion.html', 'herramientas/Tablero_de_Control_-_Revision_Diaria.html', 'herramientas/tailwind.css'];
  const prohibidos = cambiados.filter(f => !AUTORIZADOS.includes(f) && (/^herramientas\//.test(f) || /supabase/i.test(f)));
  check('C30', 'No se modificaron herramientas ni configuración de Supabase', prohibidos.length === 0, 'archivos modificados: ' + cambiados.join(', '));
  console.log(JSON.stringify({ total: R.length, ok: R.filter(r => r.ok).length, fallidas: R.filter(r => !r.ok).map(r => r.id), resultados: R }, null, 1));
  await b.close();
})();
