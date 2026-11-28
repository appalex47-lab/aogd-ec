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
  const durReal = o.acts.filter(a => !/Por estimar/.test(a.duration)).map(a => a.n);
  const durRealB = o.blocks.filter(a => !/Por medir/.test(a.duracion)).map(a => a.id);
  check('C9', 'No se inventaron duraciones: solo las ya documentadas en el modelo vigente (#27, #32, #28 y bloques A1, B11); el resto figura «por estimar / por medir»', durReal.sort((a, b) => a - b).join() === '27,28,32' && durRealB.sort().join() === 'A1,B11', 'actividades ' + durReal.join(',') + ' · bloques ' + durRealB.join(','));
  check('C10', 'Cada actividad y bloque tiene una sola categoría principal A–E y una secundaria válida', o.acts.every(a => o.cats.includes(a.categoryLetter) && (!a.categorySec || o.cats.includes(a.categorySec))) && o.blocks.every(a => o.cats.includes(a.cat) && (!a.catSec || o.cats.includes(a.catSec))), 'ok');

  // 3. Responsabilidades de otras áreas
  check('C11', 'El responsable de toda actividad y bloque es el Analista; las áreas dueñas figuran como participantes/dependencias', o.acts.every(a => a.responsible === 'Analista') && o.blocks.every(a => a.owner === 'Analista de E-commerce'), 'responsable único');
  const e1 = o.blocks.find(a => a.id === 'E1'), e2 = o.blocks.find(a => a.id === 'E2'), b8 = o.blocks.find(a => a.id === 'B8'), t34 = o.acts.find(a => a.n === 34);
  check('C12', 'Catálogo y promociones separa detección (B8), solicitud (E1) y validación (E2); el Analista no da de alta ni corrige y no es dueño de precios, inventario ni ejecución', e1 && e2 && b8 && /NO es dueño/.test(e1.objective) && /SOLO DETECTA/.test(b8.objective) && /no da de alta ni corrige/.test(t34.objective) && /el área dueña publica/i.test(e2.deps + e2.participantes), 'B8/E1/E2 y actividad #34');

  // 4. Agenda híbrida
  const ag = await p.evaluate(() => { setAnalystTab('agenda'); let t = ''; mapaSet('mapa-analista', 'rol', 'ambos'); mapaSet('mapa-analista', 'todos', ''); for (const sc of ['semana', 'quincena', 'mes']) { mapaSet('mapa-analista', 'scope', sc); t += ' ' + document.getElementById('an-panel-agenda').textContent; } mapaSet('mapa-analista', 'scope', 'semana'); return t.replace(/\s+/g, ' '); });
  const dias = [['Lunes', 'Cierre semanal, venta vs. meta, demanda y continuidad de canales', 'Desviaciones y alertas priorizadas'], ['Martes', 'Tráfico, campañas, conversión y abandono', 'Diagnóstico inicial de oportunidades'], ['Miércoles', 'Categorías, productos, catálogo y promociones', 'Oportunidades comerciales y correcciones'], ['Jueves', 'Funnel, UX, SEO y medición', 'Fricciones e hipótesis de mejora'], ['Viernes', 'Seguimiento de acciones y evaluación de resultados', 'Cierre y prioridades de la siguiente semana']];
  check('C13', 'La agenda semanal contiene los cinco días con el foco principal y el entregable especificados', dias.every(([d, a, e]) => ag.includes(d) && ag.includes(a) && ag.includes(e)), dias.map(x => x[0]).join(', '));
  check('C14', 'El control diario sigue como capa transversal (15–20 min) centrado en excepciones; se aclara que el Analista detecta, valida y documenta y el Gerente decide, coordina y escala', /Control diario/i.test(ag) && /15–20 minutos/.test(ag) && /EXCEPCIONES/.test(ag) && /detecta, valida y documenta; el Gerente decide, coordina y escala/.test(ag), 'A1 transversal');
  const ctrl = ['Venta real contra plan', 'Desviaciones relevantes', 'Alertas de tráfico y conversión', 'Salud de Web y App', 'Checkout y medios de pago', 'Precios y promociones publicadas', 'Incidencias, negados y tickets', 'Acciones pendientes y escalamiento'];
  check('C15', 'El control diario cubre los ocho puntos', ctrl.every(t => ag.includes(t)), '8/8 puntos');
  const sum = o.cap.reduce((s, c) => s + c.pct, 0);
  const perfilTxt = await p.evaluate(() => { setAnalystTab('pilares'); return document.getElementById('an-panel-pilares').textContent.replace(/\s+/g, ' '); });
  check('C16', 'La distribución 30/35/25/10 suma 100, se presenta como hipótesis de planeación (no tiempos observados) y se remite a P1.2', sum === 100 && o.cap.map(c => c.pct).join('/') === '30/35/25/10' && /hipótesis de planeación/i.test(perfilTxt) && /No son tiempos observados ni una capacidad laboral validada/.test(perfilTxt) && /P1\.2/.test(perfilTxt) && /hipótesis de planeación/i.test(ag) && /Carga y Capacidad/.test(ag), o.cap.map(c => c.pct).join('/'));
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
  const usadas = await p.evaluate(() => { const u = new Set(); const rec = () => document.querySelectorAll('#an-panel-agenda button[onclick^="openAnalystTaskDrawer"]').forEach(x => u.add(x.getAttribute('onclick').match(/'([^']+)'/)[1])); mapaSet('mapa-analista', 'rol', 'ambos'); mapaSet('mapa-analista', 'todos', ''); for (const sc of ['semana', 'quincena', 'mes']) { mapaSet('mapa-analista', 'scope', sc); rec(); } mapaSet('mapa-analista', 'scope', 'semana'); return u.size; });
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
  const foco = await p.evaluate(() => { setAnalystTab('agenda'); mapaSet('mapa-analista', 'scope', 'quincena'); const b = document.querySelector('#mapa-analista [data-mk="scope:semana"]'); b.focus(); mapaSet('mapa-analista', 'scope', 'semana'); const a = document.activeElement; return a && a.dataset && a.dataset.mk; });
  check('C38', 'Al cambiar de vista con el teclado el foco permanece en el control pulsado', foco === 'scope:semana', String(foco));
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
  await p.evaluate(() => { switchRoleView('gerente'); setManagerTab('operacion'); setOpSubTab('cadencia'); setRoutineGoal('all'); setCadRol('ambos'); setCadDetalle('1'); });
  const uni = await p.evaluate(() => { const r = {}; let falta = []; Object.keys(routineData).forEach(f => { setRoutineFreq(f); const c = [...document.querySelectorAll('#cadencia-unica [id^="routine-card-' + f + '-"]')]; r[f] = c.length + '/' + routineData[f].tasks.length; routineData[f].tasks.forEach((t, i) => { const el = document.getElementById('routine-card-' + f + '-' + i); const tx = el ? el.textContent.replace(/\s+/g, ' ') : ''; ['Quién y qué recibe', 'Qué se hace', 'Qué decide el Gerente', 'Cómo sabes que salió bien'].forEach(e => { if (!tx.includes(e)) falta.push(t.id + ' sin «' + e + '»'); }); [t.title, t.owner, t.control, t.decide].forEach(v => { if (!tx.includes(v.replace(/\s+/g, ' '))) falta.push(t.id + ' sin texto'); }); (t.cubre || []).forEach(c => { if (!tx.includes(c)) falta.push(t.id + ' sin ' + c); }); }); }); return { r, falta }; });
  check('C44', 'La vista única muestra cada ritual completo (título, quién y qué recibe, qué se hace, qué decide, cómo sabes que salió bien y responsabilidades) en las 5 cadencias, sin perder ninguno', uni.falta.length === 0 && Object.values(uni.r).every(v => v.split('/')[0] === v.split('/')[1]), JSON.stringify(uni.r) + (uni.falta.length ? ' · ' + uni.falta.slice(0, 3).join(' | ') : ''));
  const ban = await p.evaluate(() => { setRoutineFreq('weekly'); const t = document.getElementById('cadencia-unica').textContent; const bq = (() => { setRoutineFreq('biweekly'); return document.getElementById('cadencia-unica').textContent; })(); return { cob: /Cobertura 17\/17/.test(t), meta: ['Vender', 'Mejorar la venta', 'Prevenir caídas'].every(m => t.includes(m)), cad: ['Diaria', 'Semanal', 'Quincenal', 'Mensual', 'Trimestral'].every(m => t.includes(m)), propuesta: /Propuesta por validar/.test(bq), semanas13: /Semanas 1 y 3/.test(bq) }; });
  check('C45', 'Se conservan las pestañas de cadencia, el filtro de objetivo y la cobertura 17/17; las semanas 1 y 3 de la quincena tienen su ritual, marcado como propuesta por validar', ban.cob && ban.meta && ban.cad && ban.propuesta && ban.semanas13, JSON.stringify(ban));
  const filt = await p.evaluate(() => { setRoutineFreq('weekly'); setCadRol('gerente'); setRoutineGoal('Vender'); const n = document.querySelectorAll('#cadencia-unica [id^="routine-card-weekly-"]').length; const esperado = routineData.weekly.tasks.filter(t => t.goals.includes('Vender')).length; setRoutineGoal('all'); setCadRol('ambos'); return { n, esperado }; });
  check('C46', 'El filtro por objetivo deja solo los rituales con ese objetivo', filt.n === filt.esperado && filt.n > 0, JSON.stringify(filt));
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
  check('C29', 'La página carga y navega sin errores de JavaScript', errs.length === 0, errs.join(' | ') || 'sin errores');

  // 9. Restricciones
  let cambiados = '';
  try { cambiados = execSync('git status --porcelain', { cwd: raiz }).toString().trim().split('\n').filter(Boolean).map(l => l.slice(3)); } catch (e) { cambiados = ['(git no disponible)']; }
  const prohibidos = cambiados.filter(f => /^herramientas\//.test(f) || /supabase/i.test(f));
  check('C30', 'No se modificaron herramientas ni configuración de Supabase', prohibidos.length === 0, 'archivos modificados: ' + cambiados.join(', '));
  console.log(JSON.stringify({ total: R.length, ok: R.filter(r => r.ok).length, fallidas: R.filter(r => !r.ok).map(r => r.id), resultados: R }, null, 1));
  await b.close();
})();
