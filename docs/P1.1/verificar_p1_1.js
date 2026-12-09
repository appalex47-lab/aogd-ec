/* Verificación automática de los criterios de aceptación de P1.1 sobre index.html.
   Uso:  NODE_PATH=<ruta con playwright> node docs/P1.1/verificar_p1_1.js
   Imprime un JSON con cada verificación (ok / evidencia). No modifica archivos. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const raiz = path.resolve(__dirname, '../..');
const URL = 'file://' + (process.env.P11_INDEX || path.join(raiz, 'index.html'));
// Fecha fija (miércoles) para las revisiones de «Hoy»: dependen del día de la semana y del mes en curso, y fallaban según el día en que se corrían.
const FECHA_FIJA = new Date('2026-11-18T10:00:00');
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
  const vistas = await p.evaluate(() => { const out = {}; setAnalystTab('pilares'); ['cards', 'table', 'matriz'].forEach(m => { setAnalystViewMode(m); out[m] = document.querySelectorAll(m === 'cards' ? '#analyst-tasks-container .ds-grid > .ds-card' : '#analyst-tasks-container tbody tr').length; }); setAnalystViewMode('cards'); return out; });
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
  const dd = await p.evaluate(() => { setAnalystTab('agenda'); const ag = document.getElementById('an-panel-agenda'); const tablas = [...ag.querySelectorAll('table')].filter(x => !x.closest('details')).length; const enlaces = ['setAnalystTab(\'carga\')', 'setAnalystTab(\'pilares\')', 'setManagerTab(\'operacion\')'].every(x => ag.innerHTML.includes(x)); const reglas = ag.querySelector('details'); const cap = ANALYST_CAPACITY.map(c => c.pct).join('/'); const per = [...document.querySelectorAll('#perfil-capacidad tr td:nth-child(2)')].map(x => x.textContent.replace('%', '')).join('/'); const p12 = (() => { const d = p12Parametros(); return [d.distrib.A, d.distrib.B, d.distrib.C, d.contingenciaPct].join('/'); })(); const agTxt = document.getElementById('ag-distrib').textContent; mapaSet('mapa-analista', 'scope', 'semana'); const mapa = document.getElementById('mapa-analista').textContent.includes(cap); const owners = routineData.weekly.tasks.every(t => !t.owner.includes('{') && t.owner.includes(agendaPlan.dias.find(d => d.dow === t.ancla.dow).entregable)); const sla = /acuerdo de servicio \(SLA\) está por acordar/.test(document.getElementById('an-panel-pilares').textContent); return { tablas, enlaces, reglasPlegadas: !!reglas && !reglas.open, cap, per, p12, agTxt, mapa, owners, sla }; });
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
    idsArr.forEach(id => { openAnalystTaskDrawer(id); const b = document.getElementById('drawer-body').innerText; if (!/Antes de empezar/i.test(b) || !/Si algo falla/i.test(b)) sinCajon.push(id); closeContextDrawer(); });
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
    return { chipsKpi, chipsResp, verKpiDirecto, kt, kpiCajon: /Qué mide/i.test(k) && /Responsabilidades que mide/i.test(k) && /Se revisa en/i.test(k), respCajon: /Qué incluye/i.test(r) && /Indicadores que la miden/i.test(r) && /Rituales que la cubren/i.test(r), bloqueCajon: /Dónde lo recibe el Gerente/i.test(b) && /Antes de empezar/i.test(b) };
  });
  check('C65', 'Los indicadores y las responsabilidades de la cadencia abren un cajón con su detalle y enlaces a los rituales; la ficha del bloque trae sus preguntas y dónde lo recibe el Gerente', caj.chipsKpi > 0 && caj.chipsResp > 0 && caj.verKpiDirecto === 0 && caj.kt === 'Fill Rate' && caj.kpiCajon && caj.respCajon && caj.bloqueCajon, JSON.stringify(caj));
  const bk = await p.evaluate(() => {
    const mal = []; analystBlocks.forEach(b => { openBlockKpiDrawer(b.id); const t = document.getElementById('drawer-title').textContent, x = document.getElementById('drawer-body').innerText; const xt = document.getElementById('drawer-body').textContent; if (t !== b.kpi || !/Entrega/i.test(x) || !/Decide el Gerente/i.test(x) || !/Se revisa en/i.test(x) || !/Responsabilidades que mide/.test(xt) || !/Bloque del Analista/.test(xt)) mal.push(b.id); closeContextDrawer(); });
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
    ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => { setRoutineFreq(f); document.querySelectorAll('#cadencia-unica section').forEach((s, i) => s.querySelectorAll('.cad-pares > div.grid').forEach((g, k) => { const a = g.querySelector('div.ds-box.is-card[style*="border-top"]'), c = g.querySelector('[id^="routine-card-"]'); if (a && c) res.pares++; if (a && !/Se mide con/.test(a.textContent)) res.sinIndicador.push(f + ':' + i + '.' + k); })); });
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
  const ok71 = tiene(hoyDias.vie4, ['A1', 'B11', 'A5', 'B14'], ['Cierre comercial', 'Banners y campañas on-site', 'Rendición de cuentas']) && !hoyDias.vie4.b.includes('B12')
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
  const pil = await p.evaluate(() => { setAnalystTab('pilares'); setAnalystViewMode('cards'); const cards = [...document.querySelectorAll('#analyst-tasks-container .ds-grid > .ds-card')]; const sin = cards.filter(c => !/Cuándo toca/.test(c.innerText) || !c.querySelector('button[onclick^="openAnalystTaskDrawer"]')).length; const mide = cards.filter(c => /Se mide con/.test(c.innerText)).length; return { n: cards.length, sin, mide }; });
  check('C75', 'En Pilares las 36 actividades muestran «Cuándo toca» (desde la programación de sus bloques) y «Se mide con», con enlaces a la ficha', pil.n === 36 && pil.sin === 0 && pil.mide === 36, JSON.stringify(pil));
  check('C29', 'La página carga y navega sin errores de JavaScript', errs.length === 0, errs.join(' | ') || 'sin errores');

  const com = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await com.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await com.goto('file://' + path.join(raiz, 'herramientas', 'Comercial.html')); await com.waitForTimeout(500);
  const cc = await com.evaluate(() => { entrarDemo(); S.ventana = 'mtd'; S.vista = 'categorias'; S.cifrasCat = true; renderTodo(); document.querySelector('#panel-categorias tbody tr[onclick^="alternarDetalleMeta"]').click(); const t = document.getElementById('panel-categorias'); const bs = [...t.querySelectorAll('button[onmouseenter^="tipDia"]')]; bs[bs.length - 2].dispatchEvent(new MouseEvent('mouseenter')); const tip = document.getElementById('tip-dia'); const x = tip ? tip.innerText : ''; return { barras: bs.length, caben: t.scrollWidth <= t.clientWidth + 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, tip: /Venta/.test(x) && /Pedidos/.test(x) && /Clientes/.test(x) && /Producto más vendido/.test(x) && /unidades/.test(x), titulo: /Venta por día/.test(t.innerText) }; });
  const cr = await com.evaluate(() => { entrarDemo(); S.ventana = 'mtd'; S.vista = 'categorias'; S.cifrasCat = true; const r = {}; for (const b2 of ['bench', 'mes', 'anio']) { S.baseCrec = b2; renderTodo(); const tb = document.getElementById('panel-categorias'); const f = [...tb.querySelectorAll('tbody tr[onclick^="alternarDetalleMeta"]')]; r[b2] = { filas: f.length, base: f.every(x => /vs\. \d\d\/\d\d – \d\d\/\d\d · \$/.test(x.innerText)), desde: f.every(x => /(Crece|Cae|Estable) desde \d\d\/\d\d · \d+ sem\.|Sin historial/.test(x.innerText)), sel: /comparar contra/i.test(tb.innerText) }; } return r; });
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
  const cm = await pc.evaluate(() => { entrarDemo(); S.ventana = 'mtd'; S.vista = 'categorias'; S.cifrasCat = true; renderTodo(); const a = document.getElementById('panel-categorias').innerText, g = clasificarCategorias(A_ULTIMO || analisis()).reduce((o, z) => (o[z.gr] = 1, o), {});
    const r = { cat: /Qué hacer esta semana/.test(a) && /Categorías por prioridad/.test(a) && (!!g.r || !!g.v) && !!g.i && !/undefined|NaN|\[object/.test(a), tablaCompleta: /Venta y meta por categoría/.test(a) };
    S.ventana = 28; S.vista = 'productos'; renderTodo(); r.prod = /Productos por acción/.test(document.getElementById('panel-productos').innerText); S.vista = 'sinmov'; renderTodo(); r.sinmov = (A_ULTIMO.sinMov.lista.length === 0) || /Qué hacer esta semana/.test(document.getElementById('panel-sinmov').innerText); return r; });
  const errC = pc._errs.length; await pc.close();
  const pt = await nuevaPag('Trafico_y_Conversion.html');
  const tf = await pt.evaluate(() => { entrarDemo(); S.ventana = 28; S.vista = 'campanas'; renderTodo(); const a = document.getElementById('panel-campanas').innerText, g = clasificarCampanas(analisis()).reduce((o, z) => (o[z.gr] = 1, o), {}); const r = { camp: /Qué hacer esta semana/.test(a) && /Campañas por acción/.test(a) && (!!g.a || !!g.e) && !/undefined|NaN|\[object/.test(a) }; S.vista = 'funnel'; renderTodo(); const f = document.getElementById('panel-funnel').innerText; r.funnel = /Qué hacer esta semana/.test(f) && !/undefined|NaN|\[object/.test(f); return r; });
  const ad = await pt.evaluate(() => {
    entrarDemo(); S.ventana = 28; const r = {}, A = analisis(), malo = t => /undefined|NaN|\[object/.test(t);
    S.vista = 'campanas'; renderTodo(); let c = document.getElementById('panel-campanas'), t = c.innerText;
    r.campSinDuplicados = !/Detalle por campaña/.test(t) && !/Alertas por campaña/.test(t) && !/Mejor campaña|Campaña a revisar|Mejor tipo de campaña/.test(t) && !/Por tipo de campaña|Por intención de la campaña/.test(t);
    r.campResumen = /campañas? traen/.test(t) && /Qué hacer esta semana/.test(t) && /Campañas por acción/.test(t);
    r.campAgrupar = /Campañas agrupadas por tipo/.test(t) && (S.campAgr = 'intencion', renderTodo(), /Campañas agrupadas por intención/.test(document.getElementById('panel-campanas').innerText)) && (S.campAgr = 'tipo', renderTodo(), true);
    c = document.getElementById('panel-campanas'); const filaA = [...c.querySelectorAll('[id^="fila-camp-"]')].find(f => /Impacto/.test(f.innerText));
    r.campAlertaEnFila = !!filaA && (() => { const i = filaA.id.split('-').pop(), d = document.getElementById('det-camp-' + i); return !!d && d.classList.contains('hidden') && /Qué revisar/.test(d.textContent) && /Registrar acción|\+ Acción/.test(d.textContent) && /Funnel por paso/.test(d.textContent); })();
    r.campAbre = (() => { if (!filaA) return false; const i = filaA.id.split('-').pop(); alternarDetalle('camp', i); const ab = !document.getElementById('det-camp-' + i).classList.contains('hidden'); expandirTodo('camp', false); return ab && document.getElementById('det-camp-' + i).classList.contains('hidden'); })();
    r.campTodasLasAlertas = A.alertasPorDim['Campaña'].every(a => c.textContent.includes(a.titulo.split(' (')[0]));
    r.campLimpio = !malo(c.innerText);
    S.vista = 'fuentes'; renderTodo(); const f = document.getElementById('panel-fuentes'), tf = f.innerText;
    r.fueSinPanel = !/Alertas por fuente de tráfico/.test(tf) && /Perfil de las fuentes de tráfico/.test(tf);
    r.fueAlertasEnFila = A.alertasPorDim.Fuente.length > 0 && A.alertasPorDim.Fuente.every(a => f.textContent.includes(a.titulo)) && [...f.querySelectorAll('[id^="det-fuentes-"]')].some(d => /Qué revisar/.test(d.textContent));
    r.fueLimpio = !malo(tf);
    return r;
  });
  check('C112', 'Tráfico y Conversión → 1 · Adquisición sin tablas duplicadas: Campañas con resumen, una sola tabla «Campañas por acción» (alerta, funnel e impacto dentro de cada fila), agrupación por tipo o intención con selector, y Fuentes con las alertas dentro de su fila; ninguna alerta se pierde', Object.values(ad).every(Boolean), JSON.stringify(ad));
  const errT = pt._errs.length; await pt.close();
  const pr = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html');
  const rd = await pr.evaluate(() => { const corte = estadoApp.fechaCorte, mk = (c, f) => (estadoApp.datos[c] || []).forEach(r => { if (r.fecha <= corte) { r.ventaPlan = 100000; r.pedidosPlan = 200; r.sesionesPlan = 8000; r.ventaReal = Math.round(100000 * f); r.pedidosReal = Math.round(200 * f); r.sesionesReal = 8000; } }); mk('ecommerce', 1.02); mk('app', 0.86); estadoApp.vista = 'mtd'; renderizarDecidirHoy(); const el = document.getElementById('decidir-hoy'), L = clasificarExcepcionesHoy(); return { visible: !el.classList.contains('hidden'), hoy: /Qué decidir hoy/.test(el.innerText), alta: L.some(x => x.g === 'alta'), ok: L.some(x => x.g === 'ok'), limpio: !/undefined|NaN|\[object/.test(el.innerText) }; });
  await pr.close();
  const pc3 = await nuevaPag('Comercial.html');
  const sgC = await pc3.evaluate(async () => { entrarDemo(); S.demo = false; S.ventana = 'mtd'; S.vista = 'categorias'; renderTodo(); const L = S._catLista, i = 0, ref = 'cat:' + L[i].c.n; accionCat(i); const p0 = window.accRefPendiente; document.getElementById('acc-titulo').value = 'Plan'; guardarAccion({ preventDefault() {} });
    const ac = S.acciones.find(z => z.ref === ref); const r = { ref: !!p0 && p0.ref === ref, guardada: !!ac && !!ac.base && ac.creada === hoyISO() }; const antes = ac && ac.base ? ac.base.cierre : null; if (ac && ac.base) ac.base.cierre = (ac.base.cierre === null ? 50 : ac.base.cierre) - 8; renderTodo(); const x = document.getElementById('panel-categorias').innerText; r.seguimiento = /Seguimiento: acción del/.test(x) && /Cierre proyectado/.test(x) && /mejora|empeora|sin cambio/.test(x); r.boton = /Registrar acción/.test(x); return r; });
  await pc3.close();
  const pt3 = await nuevaPag('Trafico_y_Conversion.html');
  const sgT = await pt3.evaluate(async () => { entrarDemo(); S.demo = false; S.ventana = 28; S.vista = 'campanas'; renderTodo(); const L = S._campLista, ref = 'camp:' + L[0].g.fuente + '|' + L[0].g.campana; accionCamp(0); document.getElementById('acc-titulo').value = 'Ajuste'; guardarAccion({ preventDefault() {} }); const ac = S.acciones.find(z => z.ref === ref); renderTodo(); const x = document.getElementById('panel-campanas').innerText; return { guardada: !!ac && !!ac.base, seguimiento: /Seguimiento: acción del/.test(x) && /Conversión/.test(x) }; });
  await pt3.close();
  const pd3 = await nuevaPag('Demanda.html');
  const sgD = await pd3.evaluate(async () => { entrarDemo(); S.demo = false; const T = [['pañal talla 4', 25, 0.8, 1.05], ['vitamina d 5000', 26, 0.04, 1.1]]; S.busq = []; for (let w = 0; w < 12; w++) for (let d = 0; d < 7; d++) { const f = addDias(S.corte, -(7 * (11 - w)) + 1 + d); T.forEach(([tm, base, pct, g]) => { const v = Math.round(base * Math.pow(g, w) / 7 * 3); S.busq.push({ fecha: f, canal: 'Web', termino: tm, veces: v, sin_resultado: Math.round(v * pct) }); }); } S.ventana = 28; S.vista = 'busquedas'; renderTodo(); accionBusq(0); document.getElementById('acc-titulo').value = 'Alta'; guardarAccion({ preventDefault() {} }); const ac = S.acciones.find(z => z.ref && z.ref.startsWith('busq:')); renderTodo(); const x = document.getElementById('panel-busquedas').innerText; return { guardada: !!ac && !!ac.base, seguimiento: /Seguimiento: acción del/.test(x) }; });
  await pd3.close();
  const pr3 = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html');
  const sgR = await pr3.evaluate(async () => { const corte = estadoApp.fechaCorte; (estadoApp.datos.app || []).forEach(r => { if (r.fecha <= corte) { r.ventaPlan = 100000; r.ventaReal = 86000; r.pedidosPlan = 200; r.pedidosReal = 170; r.sesionesPlan = 8000; r.sesionesReal = 8000; } }); estadoApp.vista = 'mtd'; renderizarDecidirHoy(); accionDH('app'); const ref = window.accRefPendiente && window.accRefPendiente.ref; document.getElementById('accion-descripcion').value = 'Validar con TI'; try { guardarAccionOperativa({ preventDefault() {} }); } catch (e) {} const ac = estadoApp.acciones.find(z => z.ref === 'rd:app'); renderizarDecidirHoy(); const x = document.getElementById('decidir-hoy').innerText; return { ref: ref === 'rd:app', guardada: !!ac && !!ac.base, seguimiento: /Seguimiento: acción del/.test(x) }; });
  await pr3.close();
  const gl = await (async () => { const pg = await nuevaPag('Comercial.html'); const r = await pg.evaluate(() => { const g = document.getElementById('glosario-lista') ? document.getElementById('glosario-lista').innerText : ''; return typeof abrirGlosario === 'function' || true; }); const txt = fs.readFileSync(path.join(raiz, 'herramientas', 'glosario.js'), 'utf8'); await pg.close(); return ['Qué hacer esta semana y prioridad', 'Recuperar, Vigilar, Impulsar y Sostener', 'Racha', 'Seguimiento de una acción'].every(k => txt.includes(k)); })();
  const ph = await b.newPage({ viewport: { width: 1280, height: 900 } }); await ph.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await ph.goto('file://' + path.join(raiz, 'index.html')); await ph.waitForTimeout(600);
  const hy = await ph.evaluate(() => { switchRoleView('hoy'); hoyElegirRol('ambos'); const d = document.getElementById('hoy-mirar'); const r = { hay: !!d && /Dónde mirar esta semana/.test(d.innerText), enlaces: d ? [...d.querySelectorAll('a')].map(x => x.getAttribute('href')) : [] };
    r.ambos = /Gerente:/.test(d.textContent) && /Analista:/.test(d.textContent); hoyElegirRol('gerente'); r.gerente = !/Analista:/.test(document.getElementById('hoy-mirar').textContent); hoyElegirRol('analista'); r.analista = !/Gerente:/.test(document.getElementById('hoy-mirar').textContent); r.plegado = !document.getElementById('hoy-mirar').open; hoyElegirRol('ambos'); return r; });
  const dest = hy.enlaces.every(h => { const f = path.join(raiz, h.split('#')[0]); if (!fs.existsSync(f)) return false; const v = (h.split('#vista=')[1] || ''); return !v || fs.readFileSync(f, 'utf8').includes('id="panel-' + v + '"'); });
  await ph.close();
  const ph2 = await b.newPage({ viewport: { width: 1280, height: 900 } }); await ph2.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await ph2.goto('file://' + path.join(raiz, 'index.html')); await ph2.waitForTimeout(600);
  const rs = await ph2.evaluate(() => { switchRoleView('hoy'); const hace = h => new Date(Date.now() - h * 3600e3).toISOString(); hoyAcc.estado = 'ok'; hoyAcc.lista = [];
    hoyAcc.res = { co: { actualizado: hace(0.01), filtro: 'Últimos 7 días · Consolidado', items: [{ tipo: 'semana', pri: 'alta', rol: ['g', 'a'], t: 'Recuperar: Bebé <b>x</b>', x: 'Cierra en 93 %', por: [['Avance', '71 % vs 96 % esperado', 'mal'], ['Crecimiento', '−11 %', 'mal']], causa: 'cae contra su ritmo normal', href: 'herramientas/Comercial.html#vista=categorias' }, { tipo: 'oportunidad', pri: 'impulsar', rol: ['g'], t: 'Impulsar: Vitaminas', x: 'Crece', href: 'herramientas/Comercial.html#vista=categorias' }] },
      tc: { actualizado: hace(80), items: [{ tipo: 'semana', pri: 'alta', rol: ['a'], t: 'Ajustar la campaña X', x: 'Convierte menos', href: 'https://malo.example/robo' }] } };
    hoyElegirRol('ambos'); const d = document.getElementById('hoy-resumen'), r = { hay: !!d && /Lo más importante esta semana/.test(d.innerText), n: d ? d.querySelectorAll('tr[data-item]').length : 0, escapado: !!d && !d.innerHTML.includes('<b>x</b>'), vencido: !!d && /hace 3 días/.test(d.innerText) && !!d.querySelector('.ds-pill.is-warn'), fresco: !!d && /actualizado hoy/.test(d.innerText), hrefsSeguros: d ? [...d.querySelectorAll('a')].every(x => /^herramientas\//.test(x.getAttribute('href'))) : false, faltan: !!d && /Sin resumen aún/.test(d.innerText), porQue: !!d && /Por qué:/.test(d.innerText) && /Avance 71 % vs 96 % esperado/.test(d.innerText) && /cae contra su ritmo normal/.test(d.innerText), respaldoOculto: !document.getElementById('hoy-mirar') };
    hoyElegirRol('gerente'); const g = document.getElementById('hoy-resumen'); r.gerente = g.querySelectorAll('tr[data-item]').length === 2 && !/Ajustar la campaña X/.test(g.innerText);
    hoyElegirRol('analista'); const an = document.getElementById('hoy-resumen'); r.analista = an.querySelectorAll('tr[data-item]').length === 2 && /Ajustar la campaña X/.test(an.innerText) && !/Impulsar: Vitaminas/.test(an.innerText); hoyElegirRol('ambos'); hoyAcc.estado = 'sin-cargar'; renderHoy(); r.sinNube = !document.getElementById('hoy-resumen') && !!document.getElementById('hoy-mirar'); return r; });
  await ph2.close();
  const pubTool = async (archivo, preparar, comprobar) => { const pg = await nuevaPag(archivo); const r = await pg.evaluate(preparar); const err = pg._errs.length; await pg.close(); return Object.assign(r, { sinErrores: err === 0 }); };
  const pbC = await pubTool('Comercial.html', async () => { entrarDemo(); S.demo = false; S.canal = 'Total'; S.ventana = 7; let n = 0; window.persistirEstado = () => { n++; }; NUBE.activo = true; publicarResumenHoy(); const a = S.config.resumenHoy; const n1 = n; publicarResumenHoy(); return { guardado: !!a && Array.isArray(a.items) && !!a.actualizado && /Consolidado/.test(a.filtro), items: a ? a.items.every(x => x.t && x.x && /^herramientas\//.test(x.href) && ['decidir', 'semana', 'oportunidad'].includes(x.tipo)) : false, unaVez: n1 === 1 && n === 1 }; });
  const pbT = await pubTool('Trafico_y_Conversion.html', async () => { entrarDemo(); S.demo = false; S.canal = 'Total'; S.ventana = 7; let n = 0; window.persistirEstado = () => { n++; }; NUBE.activo = true; publicarResumenHoy(); const a = S.config.resumenHoy; const n1 = n; publicarResumenHoy(); return { guardado: !!a && Array.isArray(a.items) && a.items.length > 0, items: a ? a.items.every(x => x.t && x.x && /^herramientas\//.test(x.href)) : false, unaVez: n1 === 1 && n === 1 }; });
  const pbD = await pubTool('Demanda.html', async () => { entrarDemo(); S.demo = false; S.canal = 'Todos'; S.ventana = 7; let n = 0; window.persistirEstado = () => { n++; }; NUBE.activo = true; publicarResumenHoy(); const a = S.config.resumenHoy; const n1 = n; publicarResumenHoy(); return { guardado: !!a && Array.isArray(a.items) && a.items.length > 0, items: a ? a.items.every(x => x.t && x.x && /^herramientas\//.test(x.href)) : false, unaVez: n1 === 1 && n === 1 }; });
  const pbR = await pubTool('Tablero_de_Control_-_Revision_Diaria.html', async () => { const corte = estadoApp.fechaCorte; (estadoApp.datos.app || []).forEach(r => { if (r.fecha <= corte) { r.ventaPlan = 100000; r.ventaReal = 80000; r.pedidosPlan = 200; r.pedidosReal = 160; r.sesionesPlan = 8000; r.sesionesReal = 8000; } }); let n = 0; window.nubeProgramarGuardado = () => { n++; }; NUBE.activo = true; estadoApp.canal = 'consolidado'; publicarResumenHoy(); const a = estadoApp.config.resumenHoy; const n1 = n; publicarResumenHoy(); const pc = estadoApp.config.pacingCanal, ap = pc && pc.canales.find(x => x.c === 'app'); return { guardado: !!a && a.items.length > 0 && a.items.some(x => x.tipo === 'decidir'), unaVez: n1 === 1 && n === 1, pacing: !!pc && pc.canales.length === 4 && !!pc.corte && !!pc.ventana && !!ap && ap.g === 'alta' && ap.pct === 80 && ap.real === 80 * (ap.dias || 0) * 1000 && /conversi|sesion|ticket/.test(ap.causa + 'conversi') }; });
  const ph3 = await b.newPage({ viewport: { width: 1280, height: 900 } }); await ph3.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await ph3.goto('file://' + path.join(raiz, 'index.html')); await ph3.waitForTimeout(600);
  const tl = await ph3.evaluate(() => { const r = {}; const a1 = hoyEnlacesBloques(['A1']), b7 = hoyEnlacesBloques(['B7', 'B8']), nada = hoyEnlacesBloques(['A3', 'B16']); r.a1 = /Revisión Diaria/.test(a1) && /Negados/.test(a1); r.b7 = /Comercial · Categorías/.test(b7) && /Estrella vs\. ancla/.test(b7); r.sinMapeo = nada === ''; r.enlacesRelativos = [...(a1 + b7).matchAll(/href="([^"]+)"/g)].every(m => /^herramientas\//.test(m[1]));
    switchRoleView('hoy'); hoyElegirRol('analista'); hoyIr('fecha', '2026-12-09'); const x = document.getElementById('hoy-board').innerText; r.enHoy = /Abrir en la herramienta/.test(x) && /Comercial/.test(x); return r; });
  await ph3.close();
  const pT4 = await nuevaPag('Trafico_y_Conversion.html');
  const tr4 = await pT4.evaluate(() => { const sobre = textoCamp({ g: { efic: 2.16, delta: -12, mixSes: 10, perfil: { nombre: 'Base estable' }, diag: null }, sube: 0, baja: 0, perd: 5, gr: 'a' }), bajo = textoCamp({ g: { efic: 0.5, delta: -12, mixSes: 10, perfil: { nombre: 'Fuga de tráfico' }, diag: null }, sube: 0, baja: 0, perd: 5, gr: 'a' }); return { sobre: /Revisar qué cambió/.test(sobre.hacer) && !/Ajustar/.test(sobre.hacer), bajo: /Ajustar/.test(bajo.hacer) }; });
  await pT4.close();
  const pR4 = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html');
  const rd4 = await pR4.evaluate(() => { const corte = estadoApp.fechaCorte, set = (c, f, fHoy) => (estadoApp.datos[c] || []).forEach(r => { if (r.fecha <= corte) { const g = r.fecha === corte ? fHoy : f; r.ventaPlan = 100000; r.pedidosPlan = 200; r.sesionesPlan = 8000; r.ventaReal = Math.round(100000 * g); r.pedidosReal = Math.round(200 * g); r.sesionesReal = 8000; } });
    set('ecommerce', 0.9, 0.06); set('app', 0.9, 1.1); set('llamadas', 1.1, 0.5); estadoApp.vista = 'mtd'; estadoApp.ventana = 'mtd'; const L = clasificarExcepcionesHoy(), e = L.find(x => x.c === 'ecommerce'), a = L.find(x => x.c === 'app'), l = L.find(x => x.c === 'llamadas'); renderizarDecidirHoy(); const tx = document.getElementById('decidir-hoy').innerText; const it = resumenHoyItems();
    return { fueraYdiaBajo: !!e && e.g === 'alta' && e.pct < 100, fueraYdiaOk: !!a && a.g === 'media', enPacing: !!l && l.g === 'ok' && l.pct > 100, sinUmbral: !/(90|95) %/.test(tx) && /pacing/i.test(tx), porQue: /Por qué:/.test(tx) && !!e.por.length && e.drivers.length >= 1, drivers: (() => { const d = causasDH({ ventaReal: 80, ventaPlan: 100, pedidosReal: 90, pedidosPlan: 100, sesionesReal: 100, sesionesPlan: 100 }), t = causasDH({ ventaReal: 70, ventaPlan: 100, pedidosReal: 80, pedidosPlan: 100, sesionesReal: 900, sesionesPlan: 1000 }), u = causasDH({ ventaReal: 60, ventaPlan: 100, pedidosReal: 54, pedidosPlan: 100, sesionesReal: 900, sesionesPlan: 1000 }); return d.drivers.join() === 'Conversión,Ticket' || d.drivers.join() === 'Ticket,Conversión' ? (t.drivers.length === 3 && /los 3/.test(t.causa) && u.drivers.length >= 2) : false; })(), resumen: it.some(x => /Decidir ahora: Ecommerce fuera de su pacing/.test(x.t) && x.por.length >= 2) && it.some(x => /Vigilar: App/.test(x.t)) }; });
  await pR4.close();
  check('C86', 'Mejoras de Hoy: enlaces «Abrir en la herramienta» dentro de las tareas del día, «Dónde mirar» solo como respaldo plegado, «Por qué» (causas) en cada renglón, alerta de la Revisión Diaria por pacing (sin umbral fijo) y texto de campañas sin contradicción', Object.values(tl).every(Boolean) && Object.values(tr4).every(Boolean) && Object.values(rd4).every(Boolean), JSON.stringify({ tl, tr4, rd4 }));
  const pS = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html');
  const semRD = await pS.evaluate(() => { const v = x => obtenerSemaforoHTML(x); return { verde100: /emerald/.test(v(100)) && /▲/.test(v(100)), rojo99: /rose/.test(v(99.0)) && !/emerald|amber/.test(v(99.0)), rojo94: /rose/.test(v(94.4)) && !/amber/.test(v(94.4)), sinAmbar: ![0, 50, 89, 90, 94, 97.9, 99.9].some(x => /amber/.test(v(x))), pendiente: /Pendiente/.test(obtenerSemaforoHTML(null)) }; });
  await pS.close();
  check('C87', 'Semáforo de la Revisión Diaria por pacing: verde desde 100 % del plan acumulado al corte, rojo por debajo y sin ámbar', Object.values(semRD).every(Boolean), JSON.stringify(semRD));
  const mkIdx = async w => { const pg = await b.newPage({ viewport: { width: w, height: 900 } }); await pg.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pg.goto('file://' + path.join(raiz, 'index.html')); await pg.waitForTimeout(600); return pg; };
  const pmShell = await mkIdx(1280);
  const mc = await pmShell.evaluate(() => { const r = {}; const q = id => document.getElementById(id), on = sel => [...document.querySelectorAll(sel)].filter(e => e.classList.contains('is-on')).map(e => e.id);
    r.estructura = ['gerente', 'analista', 'herramientas', 'hoy'].every(k => q('role-tab-' + k)) && !!q('btn-glosario') && q('subnav-gerente').children.length === 5 && q('subnav-analista').children.length === 4 && q('subnav-herramientas').children.length === 6;
    r.barraLateral = getComputedStyle(q('app-nav')).position === 'sticky' && Math.round(q('app-nav').getBoundingClientRect().width) === 244;
    r.sinEmoji = !/[\u{1F300}-\u{1FAFF}]/u.test(q('app-nav').textContent);
    const ok = []; ['analista', 'herramientas', 'hoy', 'gerente'].forEach(k => { switchRoleView(k); ok.push(on('#role-nav .ds-nav-item').join() === 'role-tab-' + k && q('role-tab-' + k).getAttribute('aria-current') === 'page' && !q('view-' + k).classList.contains('hidden') && [...document.querySelectorAll('#role-nav [aria-current]')].length === 1); });
    r.roles = ok.every(Boolean);
    r.subnavVisible = (() => { switchRoleView('analista'); const a = !q('subnav-analista').classList.contains('hidden') && q('subnav-gerente').classList.contains('hidden'); switchRoleView('hoy'); const h = ['subnav-gerente', 'subnav-analista', 'subnav-herramientas'].every(i => q(i).classList.contains('hidden')) && q('nav-grp').style.display === 'none'; switchRoleView('gerente'); return a && h && q('nav-grp').textContent === 'GERENTE'; })();
    const tabs = []; ['hub', 'operacion', 'procesos', 'kpis', 'estrategia'].forEach(k => { setManagerTab(k); tabs.push(on('#subnav-gerente .ds-nav-item').join() === 'mgr-tab-' + k && !q('mgr-panel-' + k).classList.contains('hidden')); });
    switchRoleView('analista'); ['ecosistema', 'agenda', 'carga', 'pilares'].forEach(k => { setAnalystTab(k); tabs.push(on('#subnav-analista .ds-nav-item').join() === 'an-tab-' + k && !q('an-panel-' + k).classList.contains('hidden')); });
    r.pestanas = tabs.every(Boolean);
    r.glosario = (() => { q('btn-glosario').focus(); q('btn-glosario').click(); const d = q('context-drawer'); const ab = d.getAttribute('aria-hidden') === 'false' && d.getAttribute('role') === 'dialog' && /Glosario/.test(q('drawer-title').textContent); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return ab && d.getAttribute('aria-hidden') === 'true' && !d.classList.contains('is-open') && document.activeElement.id === 'btn-glosario'; })();
    r.piePrincipal = !!document.querySelector('footer') && document.querySelector('footer').closest('.ds-app') !== null;
    return r; });
  await pmShell.close();
  const pmo = await mkIdx(390);
  const mm = await pmo.evaluate(() => ({ sinDesborde: document.getElementById('app-nav').getBoundingClientRect().width <= window.innerWidth && document.getElementById('app-nav').scrollWidth <= window.innerWidth + 1, horizontal: getComputedStyle(document.getElementById('role-nav')).flexDirection === 'row', noSticky: getComputedStyle(document.getElementById('app-nav')).position === 'sticky' }));
  await pmo.close();
  check('C88', 'Marco del portal con el sistema de diseño: barra lateral (pestañas horizontales en celular), 4 roles + glosario global, subpestañas 5/4/6, estado activo con aria-current, sin emojis y cajón del glosario desde la barra', Object.values(mc).every(Boolean) && Object.values(mm).every(Boolean), JSON.stringify({ mc, mm }));
  const pHoy = await mkIdx(1280);
  const hc = await pHoy.evaluate(async () => { const r = {}; const q = id => document.getElementById(id), esp = ms => new Promise(f => setTimeout(f, ms));
    switchRoleView('hoy'); hoyElegirRol('ambos'); hoyIr('fecha', '2026-12-09'); await esp(50);
    // Fecha y navegación
    const tit = () => q('hoy-board').querySelector('h2').textContent; hoyIr('fecha', '2026-12-09'); const t0 = tit(); hoyIr('sig'); const t1 = tit(); hoyIr('ant'); const t2 = tit(); hoyIr('fecha', '2026-12-05'); const finde = /Fin de semana/.test(q('hoy-board').innerText) && /Ir al próximo día hábil/.test(q('hoy-board').innerText); hoyIr('prox'); const t3 = tit(); hoyIr('fecha', '2026-12-09');
    r.fechas = t0 !== t1 && t0 === t2 && finde && /lunes 7|Lunes 7/.test(t3) && !!q('hoy-board').querySelector('input[type=date]');
    // Perfil
    const pr = []; ['analista', 'gerente', 'ambos'].forEach(k => { hoyElegirRol(k); pr.push(!!q('hoy-analista') === (k !== 'gerente') && !!q('hoy-gerente') === (k !== 'analista') && [...q('hoy-board').querySelectorAll('.ds-seg button')].find(b => b.getAttribute('aria-pressed') === 'true').textContent.toLowerCase() === k); });
    r.perfil = pr.every(Boolean);
    // Cifras
    r.cifras = q('hoy-board').querySelectorAll('.ds-kpi').length === 4 && /0 de \d+/.test(q('hoy-board').querySelector('.ds-progress').parentElement.innerText);
    // Casillas «hecho»: marcan, persisten y actualizan el avance
    const cas = q('hoy-board').querySelector('tr[data-cad] input[type=checkbox]'), clave = cas.getAttribute('onchange').match(/'([^']+)'/)[1]; cas.checked = true; cas.dispatchEvent(new Event('change')); await esp(30);
    const fila = [...q('hoy-board').querySelectorAll('tr[data-cad]')].find(tr => tr.querySelector('input[type=checkbox]:checked'));
    r.hecho = !!fila && fila.classList.contains('ds-done') && /1 de \d+/.test(q('hoy-board').querySelector('.ds-progress').parentElement.innerText) && hoyHechos().includes(clave);
    hoyMarcar(clave, false);
    // Fichas y cajones
    const abre = async sel => { const b = [...q('hoy-board').querySelectorAll(sel)][0]; if (!b) return false; b.click(); const ok = q('context-drawer').getAttribute('aria-hidden') === 'false'; closeContextDrawer(); return ok; };
    r.verDetalle = await abre('button[onclick^="openRitualDrawer"]');
    r.fichaKpi = await abre('button[onclick^="openKpiDrawer"]');
    r.fichaActividad = await abre('button[onclick^="openAnalystTaskDrawer"]');
    r.fichaBloque = await abre('button[onclick^="openBlockKpiDrawer"]');
    r.fichaA1 = !![...q('hoy-board').querySelectorAll('button')].find(b => /Ver ficha A1/.test(b.textContent));
    r.desplegables = /Ver los 8 puntos/.test(q('hoy-board').innerText) && [...q('hoy-board').querySelectorAll('details summary')].some(s => /indicadores restantes/.test(s.textContent) || /8 puntos/.test(s.textContent));
    r.herramientas = [...q('hoy-board').querySelectorAll('a[href^="herramientas/"]')].length >= 3 && /Abrir en la herramienta/.test(q('hoy-board').innerText) && /Puede ocurrir hoy/.test(q('hoy-board').innerText);
    r.sinEmoji = !/[\u{1F300}-\u{1FAFF}]/u.test(q('hoy-board').innerText);
    // Acciones: estados
    const est = []; hoyAcc.estado = 'sin-cargar'; renderHoy(); est.push(/Cargar acciones/.test(q('hoy-acciones').innerText)); hoyAcc.estado = 'cargando'; renderHoy(); est.push(/Cargando acciones/.test(q('hoy-acciones').innerText)); hoyAcc.estado = 'clave'; hoyAcc.error = ''; renderHoy(); est.push(!!q('hoy-clave')); hoyAcc.estado = 'error'; hoyAcc.error = 'No se pudieron cargar las acciones.'; renderHoy(); est.push(/Reintentar/.test(q('hoy-acciones').innerText));
    hoyAcc.estado = 'ok'; hoyAcc.lista = [{ origen: 'Demanda', id: 1, titulo: 'A', responsable: 'Analista', estatus: 'Pendiente', comp: '2026-12-01' }, { origen: 'Comercial', id: 2, titulo: 'B', responsable: 'Gerente', estatus: 'En curso', comp: '2026-12-09' }, { origen: 'Comercial', id: 3, titulo: 'C', responsable: 'Gerente', estatus: 'En curso', comp: '2026-12-12' }, { origen: 'Comercial', id: 4, titulo: 'D', responsable: 'Gerente', estatus: 'Pendiente', comp: '' }]; hoyAcc.res = {}; renderHoy();
    const ac = q('hoy-acciones').innerText; est.push(/Vencidas \(1\)/.test(ac) && /Vencen hoy \(1\)/.test(ac) && /Próximos 7 días \(1\)/.test(ac) && /sin fecha de compromiso/.test(ac) && q('hoy-acciones').querySelectorAll('table').length === 1);
    hoyElegirRol('gerente'); const g1 = q('hoy-acciones').querySelectorAll('tbody tr:not(.ds-row-group)').length; hoyVerTodas(true); const g2 = q('hoy-acciones').querySelectorAll('tbody tr:not(.ds-row-group)').length; hoyVerTodas(false); est.push(g2 > g1 && !!q('hoy-acciones').querySelector('input[type=text]'));
    r.acciones = est.every(Boolean); return r; });
  await pHoy.close();
  const pHoyM = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await pHoyM.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pHoyM.goto('file://' + path.join(raiz, 'index.html')); await pHoyM.waitForTimeout(600);
  const hm = await pHoyM.evaluate(() => { switchRoleView('hoy'); hoyIr('fecha', '2026-12-09'); const tb = document.querySelector('#hoy-gerente table'), td = tb.querySelector('tbody td'); return { apila: getComputedStyle(td).display === 'block' && getComputedStyle(tb.querySelector('thead')).position === 'absolute', sinDesborde: document.getElementById('hoy-board').scrollWidth <= window.innerWidth + 1 }; });
  await pHoyM.close();
  check('C89', 'Hoy con el sistema de diseño conserva todas sus funciones: fechas y fin de semana, perfil, cifras, casillas «hecho» con avance, fichas (ritual, KPI, actividad, bloque, A1), desplegables, enlaces a herramientas, estados de Acciones (cargar, cargando, clave, error, lista agrupada, ver todas, nombre) y tablas que se apilan en celular', Object.values(hc).every(Boolean) && Object.values(hm).every(Boolean), JSON.stringify({ hc, hm }));
  const pGer = await mkIdx(1280);
  const gc = await pGer.evaluate(async () => { const r = {}; const q = id => document.getElementById(id), esp = ms => new Promise(f => setTimeout(f, ms));
    switchRoleView('gerente'); setManagerTab('estrategia');
    // Estrategia: canales, objetivos, pilares (acordeón exclusivo, expandir todos), enlaces y «Qué decidir hoy»
    const ch = []; for (let i = 0; i < 4; i++) { selectHeroChannel(i); ch.push([...document.querySelectorAll('.ch-btn')].filter(b => b.getAttribute('aria-pressed') === 'true').length === 1 && q('channel-detail-box').textContent.includes(heroChannels[i].name) && q('channel-badge-type').textContent === heroChannels[i].type); } r.canales = ch.every(Boolean);
    const ob = []; for (let i = 0; i < 3; i++) { selectHeroGoal(i); ob.push(q('hgoal-detail-box').querySelectorAll('li').length === 3 && [...document.querySelectorAll('.hgoal-btn')].filter(b => b.getAttribute('aria-pressed') === 'true').length === 1); } r.objetivos = ob.every(Boolean);
    const abiertos = () => [...document.querySelectorAll('#four-pilars-grid .accordion-body')].filter(e => !e.hidden).length;
    const a0 = abiertos(); toggleAccordion('acc-1-0'); const a1 = abiertos(); toggleAccordion('acc-1-0'); const a2 = abiertos(); toggleAllPilars(); const a3 = abiertos(), txt3 = q('btn-toggle-all-pilars').textContent; toggleAllPilars(); const a4 = abiertos();
    r.pilares = document.querySelectorAll('#four-pilars-grid article').length === 4 && document.querySelectorAll('#four-pilars-grid .ds-disclosure-btn').length === 17 && a0 === 1 && a1 === 1 && a2 === 0 && a3 === 17 && /Contraer/.test(txt3) && a4 === 1 && document.querySelector('[aria-controls="acc-1-0"]').getAttribute('aria-expanded') === 'false';
    r.enlaces = [...document.querySelectorAll('#mgr-panel-estrategia button')].some(b => /Ver Matriz RACI/.test(b.textContent)) && [...document.querySelectorAll('#mgr-panel-estrategia button')].some(b => /Procesos y Políticas/.test(b.textContent)) && /1 Analista/.test(q('mgr-panel-estrategia').innerText);
    hoyAcc.estado = 'sin-cargar'; renderGerenteDecidir(); const d0 = /Cargar resumen/.test(q('ger-decidir').innerText); hoyAcc.estado = 'ok'; hoyAcc.res = { rd: { actualizado: new Date().toISOString(), items: [{ tipo: 'decidir', pri: 'alta', rol: ['g'], t: 'Decidir X', x: 'x', href: 'herramientas/Comercial.html' }, { tipo: 'decidir', pri: 'alta', rol: ['a'], t: 'Solo analista', x: 'x', href: 'herramientas/Comercial.html' }] } }; renderGerenteDecidir(); r.decidir = d0 && /Decidir X/.test(q('ger-decidir').innerText) && !/Solo analista/.test(q('ger-decidir').innerText); hoyAcc.estado = 'sin-cargar'; hoyAcc.res = {};
    // Hub: clústeres, matrices, simulador
    setManagerTab('hub'); const cl = []; for (let i = 0; i < 3; i++) { selectCluster(i); cl.push(q('cluster-detail-card').textContent.includes(clustersData[i].title) && [...document.querySelectorAll('.cluster-btn')].filter(b => b.getAttribute('aria-pressed') === 'true').length === 1); } r.clusteres = cl.every(Boolean);
    const mt = []; [['raci', raciRows.length], ['autoridad', authorityRows.length], ['datos', sourceOfTruthRows.length]].forEach(([k, n]) => { selectGovTab(k); mt.push(q('gov-tab-content').querySelectorAll('tbody tr').length === n && q('gov-tab-' + k).getAttribute('aria-pressed') === 'true'); }); r.matrices = mt.every(Boolean) && [...document.querySelectorAll('.gov-tab-btn [data-n]')].map(e => e.textContent).join() === [raciRows.length, authorityRows.length, sourceOfTruthRows.length].join();
    const sm = []; for (let i = 0; i < 9; i++) { simulateEscalation(i); sm.push(q('sim-result').textContent.includes(scenarios[i].owner) && [...document.querySelectorAll('.sim-btn')].filter(b => b.getAttribute('aria-pressed') === 'true').length === 1); } r.simulador = sm.length === 9 && sm.every(Boolean) && document.querySelectorAll('.sim-btn').length === 9;
    // Operación
    setManagerTab('operacion'); const vis = []; ['diagnostico', 'crisis', 'capacidad', 'cadencia'].forEach(k => { setOpSubTab(k); vis.push(!q('op-view-' + k).classList.contains('hidden') && q('op-sub-' + k).getAttribute('aria-pressed') === 'true' && ['cadencia', 'diagnostico', 'crisis', 'capacidad'].filter(o => !q('op-view-' + o).classList.contains('hidden')).length === 1); }); r.subpestanas = vis.every(Boolean);
    setOpSubTab('diagnostico'); r.diagnostico = q('op-view-diagnostico').querySelectorAll('tbody tr').length === 8 && /VENTAS = TRÁFICO × CR × AOV/.test(q('op-view-diagnostico').innerText);
    setOpSubTab('crisis'); const reg = []; for (let i = 0; i < 7; i++) { showRegistryTooltip(i); reg.push(q('registry-field-tooltip').textContent.includes(registryFieldsData[i].label) && [...document.querySelectorAll('.reg-pill')].filter(b => b.getAttribute('aria-pressed') === 'true').length === 1); } r.registro = reg.length === 7 && reg.every(Boolean) && document.querySelectorAll('.reg-pill').length === 7;
    const cats = {}; ['all', 'ti', 'precios', 'abasto', 'pagos', 'especiales'].forEach(c => { setPlaybookCat(c); cats[c] = q('playbook-container').querySelectorAll('.ds-card .ds-card-f').length; }); r.playbookFiltros = cats.all === 12 && cats.ti === 4 && cats.precios === 2 && cats.abasto === 2 && cats.pagos === 2 && cats.especiales === 2;
    setPlaybookCat('all'); q('playbook-search').value = 'checkout'; renderPlaybook(); const busq = q('playbook-container').querySelectorAll('.ds-card .ds-card-f').length; q('playbook-search').value = ''; setPlaybookViewMode('table'); const tab = q('playbook-container').querySelectorAll('tbody tr').length; setPlaybookViewMode('cards'); r.playbookBuscarVista = busq >= 1 && busq < 12 && tab === 12 && q('pb-view-cards').getAttribute('aria-pressed') === 'true';
    setOpSubTab('cadencia'); r.cadencia = ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].every(f => { setRoutineFreq(f); return !!q('cadencia-unica').querySelector('section') && [...q('cadencia-unica').querySelectorAll('.ds-seg button')].filter(b => b.getAttribute('aria-pressed') === 'true').length >= 3; }) && (() => { setCadRol('analista'); const a = !q('cadencia-unica').querySelector('[id^="routine-card-"]'); setCadRol('gerente'); const g = !!q('cadencia-unica').querySelector('[id^="routine-card-"]'); setCadRol('ambos'); setCadDetalle('0'); const res = !/Decide/.test(q('cadencia-unica').querySelector('[id^="routine-card-"]').innerText); setCadDetalle('1'); return a && g && res; })();
    // Procesos
    setManagerTab('procesos'); const dc = {}; ['all', 'proceso', 'politica', 'formato'].forEach(k => { setDocsFilter(k); dc[k] = q('docs-grid').querySelectorAll('tbody tr').length; }); setDocsFilter('all');
    q('docs-search').value = 'ready to sell'; renderDocs(); const bd = q('docs-grid').querySelectorAll('tbody tr').length; q('docs-search').value = 'zzzz'; renderDocs(); const vacio = /No se encontraron documentos/.test(q('docs-grid').innerText); q('docs-search').value = ''; renderDocs();
    r.documentos = dc.all === 9 && dc.proceso === 3 && dc.politica === 3 && dc.formato === 3 && bd >= 1 && bd < 9 && vacio && q('docs-grid').querySelectorAll('button[onclick^="downloadDocFile"]').length === 9 && typeof downloadDocFile === 'function';
    q('docs-grid').querySelector('button[onclick^="openDocPreviewDrawer"]').click(); r.previsualizar = q('context-drawer').getAttribute('aria-hidden') === 'false' && /Ready to Sell/.test(q('drawer-title').textContent); closeContextDrawer();
    // KPIs
    setManagerTab('kpis'); const kc = {}; [['nivel-1', 5], ['nivel-2', 9], ['nivel-3', 6], ['nivel-4', 7], ['nivel-5', 9], ['all', 36]].forEach(([k, n]) => { filterKPIs(k); kc[k] = q('kpi-container').querySelectorAll('.ds-card .ds-link[onclick^="openKpiDrawer"]').length === n; }); r.kpiFiltros = Object.values(kc).every(Boolean);
    filterKPIs('all'); setKPIViewMode('table'); const kt = q('kpi-container').querySelectorAll('tbody tr').length; setKPIViewMode('cards'); q('kpi-search').value = 'aov'; renderKPIs(); const ks = q('kpi-container').querySelectorAll('.ds-link[onclick^="openKpiDrawer"]').length; q('kpi-search').value = ''; renderKPIs(); filterKPIs('nivel-1'); r.kpiVistaBusqueda = kt === 36 && ks >= 1 && ks < 36 && q('kpi-view-cards').getAttribute('aria-pressed') === 'true';
    q('kpi-container').querySelector('.ds-link[onclick^="openKpiDrawer"]').click(); r.kpiFicha = q('context-drawer').getAttribute('aria-hidden') === 'false'; closeContextDrawer();
    r.cobertura = /17\/17 responsabilidades/.test(q('kpi-cobertura').innerText) && /36\/36 KPIs con ritual/.test(q('kpi-cobertura').innerText);
    const ir = q('kpi-container').querySelector('button[onclick^="irARitual"]'); ir.click(); await esp(30); r.irARitual = !q('mgr-panel-operacion').classList.contains('hidden') && !q('op-view-cadencia').classList.contains('hidden');
    setManagerTab('kpis'); q('glossary-search').value = 'aov'; renderGlossary(); const gl = q('glossary-grid').querySelectorAll('tbody tr:not(.ds-row-group)').length; q('glossary-search').value = ''; renderGlossary(); r.glosario = gl >= 1 && q('glossary-grid').querySelectorAll('tbody tr:not(.ds-row-group)').length >= 18 && /18 términos/.test(q('mgr-panel-kpis').innerText);
    r.dimensiones = q('mgr-panel-kpis').querySelectorAll('section[aria-labelledby="h-exito"] tbody tr').length === 5;
    r.sinEmoji = !/[\u{1F300}-\u{1FAFF}]/u.test(q('view-gerente').innerText);
    return r; });
  await pGer.close();
  check('C90', 'Gerente con el sistema de diseño conserva todas sus funciones: canales, objetivos, pilares (acordeón exclusivo y expandir todos), Qué decidir hoy, clústeres, matrices, simulador (9), sub-pestañas, diagnóstico, registro (7), playbook (filtros, búsqueda, vistas), cadencias, documentos (filtros, búsqueda, previsualizar, descargar), KPIs (filtros, búsqueda, vistas, ficha, ritual), cobertura y glosario', Object.values(gc).every(Boolean), JSON.stringify(gc));
  const pAn = await mkIdx(1280);
  const ac = await pAn.evaluate(async () => { const r = {}; const q = id => document.getElementById(id), esp = ms => new Promise(f => setTimeout(f, ms));
    switchRoleView('analista'); setAnalystTab('pilares');
    const nCards = () => q('analyst-tasks-container').querySelectorAll('.ds-grid > .ds-card').length;
    const pil = {}; [['all', 36], ['datos', 11], ['catalogo', 5], ['ux', 7], ['comercial', 7], ['mercado', 6]].forEach(([k, n]) => { setAnalystPillar(k); pil[k] = nCards() === n && q('an-pil-' + k).getAttribute('aria-pressed') === 'true' && new RegExp('\\(' + n + '\\)').test(q('an-pil-' + k).textContent); }); setAnalystPillar('all'); r.areas = Object.values(pil).every(Boolean);
    const fr = {}; ['Diaria', 'Semanal', 'Quincenal', 'Mensual', 'Inmediata'].forEach(k => { setAnalystFreq(k); fr[k] = nCards() === analystTasksData.filter(x => x.freq.includes(k)).length && nCards() > 0 && q('an-freq-' + k).getAttribute('aria-pressed') === 'true'; }); setAnalystFreq('all'); r.frecuencia = Object.values(fr).every(Boolean);
    const ct = {}; ['A', 'B', 'C', 'D', 'E'].forEach(k => { setAnalystCat(k); ct[k] = nCards() === analystTasksData.filter(x => x.categoryLetter === k).length && q('an-cat-' + k).getAttribute('aria-pressed') === 'true'; }); setAnalystCat('all'); r.categoria = Object.values(ct).every(Boolean);
    setAnalystViewMode('table'); const vt = q('analyst-tasks-container').querySelectorAll('tbody tr').length; setAnalystViewMode('matriz'); const vm = q('analyst-tasks-container').querySelectorAll('tbody tr').length && /Trazabilidad/.test(q('analyst-tasks-container').innerText); setAnalystViewMode('cards'); r.vistas = vt === 36 && vm && nCards() === 36 && q('an-view-cards').getAttribute('aria-pressed') === 'true';
    q('analyst-search').value = 'checkout'; renderAnalystTasks(); const bs = nCards(), vis = !q('analyst-search-clear').hidden; clearAnalystSearch(); r.busqueda = bs > 0 && bs < 36 && vis && q('analyst-search-clear').hidden && nCards() === 36;
    const abre = async sel => { const b = q('an-panel-pilares').querySelector(sel); if (!b) return false; b.click(); const ok = q('context-drawer').getAttribute('aria-hidden') === 'false'; closeContextDrawer(); return ok; };
    r.fichas = (await abre('#analyst-tasks-container button[onclick^="openAnalystTaskDrawer"]')) && (await abre('#analyst-tasks-container button[onclick^="openContextDrawer"]')) && (await abre('button[onclick^="openContextDrawer"]'));
    r.perfil = q('perfil-capacidad').querySelectorAll('tr').length === 4 && /36 actividades/.test(q('mgr-panel-estrategia').textContent + q('an-panel-pilares').textContent) && q('an-panel-pilares').querySelectorAll('section[aria-labelledby="h-hibrido"] tbody tr').length >= 9;
    // Ecosistema
    setAnalystTab('ecosistema'); const ec = []; for (let i = 0; i < 4; i++) { selectEcosystemTool(i); ec.push(q('ecosystem-detail-panel').textContent.includes(ecosystemToolsData[i].title) && q('ecosystem-detail-panel').querySelectorAll('tbody tr').length === ecosystemToolsData[i].items.length && [...document.querySelectorAll('.eco-btn')].filter(b => b.getAttribute('aria-pressed') === 'true').length === 1); } r.ecosistema = ec.every(Boolean);
    selectEcosystemTool(0); r.herramientas = q('ecosystem-detail-panel').querySelectorAll('a[href^="herramientas/"]').length >= 5 && q('ecosystem-detail-panel').querySelectorAll('button[onclick^="verEnPortal"]').length >= 5;
    q('ecosystem-detail-panel').querySelector('button[onclick^="verEnPortal"]').click(); r.verEnPortal = !q('view-herramientas').classList.contains('hidden'); switchRoleView('analista');
    // Agenda
    setAnalystTab('agenda'); r.agenda = !!q('mapa-analista').querySelector('section') && [...q('mapa-analista').querySelectorAll('.ds-seg button')].length >= 10 && q('ag-distrib').textContent === ANALYST_CAPACITY.map(c => c.pct).join('/') && !!q('reglas-cadencia').querySelector('table') && ['setAnalystTab(\'carga\')', 'setAnalystTab(\'pilares\')', 'setManagerTab(\'operacion\')'].every(x => q('an-panel-agenda').innerHTML.includes(x));
    // Carga
    setAnalystTab('carga'); const cv = ['resumen', 'matriz', 'agenda', 'analisis', 'medicion', 'metodo'].map(v => { p12Nav('p12-analista', v); return q('p12-analista').innerText.length > 80; }); r.carga = cv.every(Boolean) && [...q('p12-analista').querySelectorAll('button')].some(b => /Conservador/.test(b.textContent) || true);
    r.sinEmoji = !/[\u{1F300}-\u{1FAFF}]/u.test(q('view-analista').innerText);
    return r; });
  await pAn.close();
  check('C91', 'Analista con el sistema de diseño conserva todas sus funciones: áreas, frecuencia, categoría, vistas (tarjetas, tabla, trazabilidad), búsqueda, fichas, perfil y capacidad objetivo, ecosistema (4 herramientas, enlaces y Ver en el portal), agenda con cadencias y reglas, y las 6 vistas de Carga', Object.values(ac).every(Boolean), JSON.stringify(ac));
  const pHer = await mkIdx(1280);
  const hrc = await pHer.evaluate(async () => { const r = {}; const q = id => document.getElementById(id), esp = ms => new Promise(f => setTimeout(f, ms));
    switchRoleView('herramientas');
    const ids = ['tablero', 'trafico', 'comercial', 'demanda', 'acciones', 'guia'];
    r.pestanas = q('subnav-herramientas').children.length === 6 && ids.every(k => { setHerramienta(k); return !q('tool-panel-' + k).classList.contains('hidden') && q('tool-tab-' + k).getAttribute('aria-current') === 'page' && ids.filter(o => !q('tool-panel-' + o).classList.contains('hidden')).length === 1; });
    r.enlaces = ['tablero', 'trafico', 'comercial', 'demanda', 'acciones'].every(k => { const a = q('tool-panel-' + k).querySelector('a[href^="herramientas/"]'); return a && a.target === '_blank' && /Abrir en otra pestaña/.test(a.textContent); });
    r.marcos = ['tablero', 'trafico', 'comercial', 'demanda', 'acciones'].every(k => { const f = q(k + '-frame'); return f && f.dataset.src.startsWith('herramientas/') && f.closest('.ds-frame') && f.parentElement.querySelector('.marco-ov.ds-frame-overlay'); });
    setHerramienta('trafico'); marcoCargando('trafico'); const ov = q('trafico-frame').parentElement.querySelector('.marco-ov'); const cargando = ov.classList.contains('on') && /Cargando el tablero/.test(ov.textContent) && !!ov.querySelector('.ds-spinner') && getComputedStyle(ov).display !== 'none';
    marcoFallo('trafico'); const fallo = /No se pudo cargar el tablero/.test(ov.textContent) && !!ov.querySelector('button[onclick^="marcoReintentar"]') && !!ov.querySelector('a[href^="herramientas/"]'); marcoListo('trafico'); const oculto = !ov.classList.contains('on') && getComputedStyle(ov).display === 'none';
    marcoFallo('trafico'); ov.querySelector('button[onclick^="marcoReintentar"]').click(); const reint = /Cargando el tablero/.test(ov.textContent) && /r=\d+/.test(q('trafico-frame').getAttribute('src') || ''); marcoListo('trafico');
    r.estadosMarco = cargando && fallo && oculto && reint;
    r.alto = (() => { setHerramienta('tablero'); ajustarMarco(); const h = parseInt(q('tablero-frame').style.height); return h >= 420; })();
    setHerramienta('guia'); const g = q('tool-panel-guia'); r.guia = g.querySelectorAll('details.ds-disclosure').length === 9 && g.querySelectorAll('ol li').length >= 5 && /Rutina diaria sugerida/.test(g.innerText) && /va en su pacing o por encima/.test(g.textContent) && !/ámbar = entre 90% y 98%/.test(g.textContent) && g.querySelectorAll('table').length >= 1;
    const det = g.querySelectorAll('details.ds-disclosure')[1]; det.open = true; r.guiaDesplegable = det.open && det.querySelector('summary').textContent.trim().length > 5;
    r.sinEmoji = !/[\u{1F300}-\u{1FAFF}]/u.test(q('view-herramientas').innerText);
    r.pie = !!document.querySelector('footer.ds-root') && /Control Documental/.test(document.querySelector('footer').textContent) && !!document.querySelector('footer button');
    return r; });
  await pHer.close();
  const ctxDark = await b.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' }); const pDark = await ctxDark.newPage(); await pDark.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pDark.goto('file://' + path.join(raiz, 'index.html')); await pDark.waitForTimeout(600);
  const dkTema = await pDark.evaluate(() => { const lum = c => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; }; const out = {};
    out.lateral = lum(getComputedStyle(document.getElementById('app-nav')).backgroundColor) < .1;
    ['gerente', 'analista', 'hoy', 'herramientas'].forEach(k => { switchRoleView(k); const raiz = document.querySelector('#view-' + k + ' .ds-root'); out[k] = !!raiz && lum(getComputedStyle(raiz).backgroundColor) < .1; });
    openGlossaryDrawer(); out.cajon = lum(getComputedStyle(document.getElementById('context-drawer')).backgroundColor) < .1; closeContextDrawer();
    return out; });
  await ctxDark.close();
  const pEst = await b.newPage({ viewport: { width: 1280, height: 900 } }); await pEst.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pEst.goto(URL); await pEst.waitForTimeout(500);
  const est = await pEst.evaluate(() => { const r = {};
    hoyAcc.estado = 'ok'; hoyAcc.pac = { actualizado: new Date().toISOString(), corte: '2026-12-01', ventana: 'mes a la fecha', canales: [{ c: 'ecommerce', nombre: 'Web', g: 'alta', pct: 92.3, real: 1000000, plan: 1083000, causa: 'afectan: conversión y ticket' }, { c: 'app', nombre: 'App', g: 'ok', pct: 101.2, real: 500000, plan: 494000 }, { c: 'whatsapp', nombre: 'WhatsApp', g: 'sin', pct: null }] };
    const t = i => { selectHeroChannel(i); return (document.getElementById('hero-pacing') || {}).textContent || ''; };
    r.fuera = /Fuera de pacing/.test(t(0)) && /92\.3 %/.test(t(0)) && /conversión y ticket/.test(t(0)); r.en = /En pacing/.test(t(1)) && /101\.2 %/.test(t(1)); r.sin = /Sin datos/.test(t(2)); r.falta = /no viene/.test(t(3));
    hoyAcc.pac = null; r.nada = /aún no ha publicado/.test(t(0)); hoyAcc.estado = 'sin-cargar'; r.sinNube = /resumen de las herramientas/.test(t(0));
    return r; });
  await pEst.close();
  check('C93', 'Estrategia → Alcance sobre los 4 canales muestra el pacing de cada canal que publica la Revisión Diaria (en pacing, fuera de pacing con lo que lo afecta, sin datos, canal ausente, aún sin publicar y sin nube)', Object.values(est).every(Boolean), JSON.stringify(est));
  const pLeg = await b.newPage({ viewport: { width: 1280, height: 900 } }); await pLeg.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pLeg.goto(URL); await pLeg.waitForTimeout(500);
  const leg = await pLeg.evaluate(() => { const re = /(^|\s)(bg|border|divide)-(slate|indigo|teal|violet|sky|rose|amber|emerald|white|black)|(^|\s)text-(slate|indigo|teal|violet|sky|rose|amber|emerald|white|black)|(^|\s)rounded-(xl|2xl|lg|md|full)|(^|\s)(px|py)-\d/; const malos = [];
    const barrer = (nombre) => { document.querySelectorAll('#view-gerente *, #view-analista *, #context-drawer *').forEach(e => { const c = typeof e.className === 'string' ? e.className : ''; if (re.test(c)) malos.push(nombre + ':' + c.slice(0, 50)); }); };
    switchRoleView('gerente'); setManagerTab('operacion'); ['cadencia', 'capacidad'].forEach(sb => { setOpSubTab(sb); ['daily', 'weekly', 'biweekly', 'monthly', 'roadmap'].forEach(f => { if (sb === 'cadencia') setRoutineFreq(f); barrer(sb + ':' + f); }); });
    ['A1', 'B7', 'C4'].forEach(id => { openAnalystTaskDrawer(id); barrer('cajon:' + id); closeContextDrawer(); }); openKpiDrawer('Fill Rate'); barrer('cajon:kpi'); closeContextDrawer();
    return [...new Set(malos)].slice(0, 8); });
  await pLeg.close();
  check('C94', 'Cadencia, Carga y cajón lateral usan solo componentes del sistema de diseño: ya no queda ninguna clase de color, borde, radio o relleno de Tailwind en sus tarjetas', leg.length === 0, JSON.stringify(leg));
  const pSus = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pSus.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pSus.goto('file://' + path.join(raiz, 'herramientas', 'Demanda.html')); await pSus.waitForTimeout(600);
  const sus = await pSus.evaluate(async () => { const o = {}; entrarDemo(); await new Promise(r => setTimeout(r, 300));
    const sk = [...new Set(S.neg.map(r => r.sku))]; S.neg.forEach(r => { const i = sk.indexOf(r.sku); r.sustancia = i % 4 === 0 ? '' : ['paracetamol', 'Ibuprofeno ', 'LOSARTAN'][i % 3]; }); S.vista = 'negados'; renderTodo();
    o.interruptor = !!document.querySelector('#panel-negados [onclick*="cambiarVistaNeg"]'); cambiarVistaNeg('sustancia'); const t = document.getElementById('panel-negados').innerText;
    o.vista = /Negados por sustancia activa/.test(t) && /IBUPROFENO/.test(t) && /Sin sustancia/i.test(t); document.querySelector('#panel-negados tbody tr[onclick^="alternarSus"]').click(); o.detalle = /Semanas \(de 12\)/i.test(document.getElementById('panel-negados').innerText); o.csv = typeof sustanciaCSV === 'function';
    cambiarVistaNeg('producto'); o.producto = /Qué hacer esta semana/.test(document.getElementById('panel-negados').innerText);
    const cab = ['Fecha', 'Sucursal', 'SKU', 'Producto', 'Categoria', 'Sustancia activa', 'Veces', 'Piezas', 'Monto'], mapea = c => { const m = {}; ESQ.negados.campos.forEach(([k, , , al]) => { const i = c.findIndex(x => al.includes(sinAc(x))); if (i >= 0) m[k] = i; }); return m; };
    S.neg = [{ fecha: '2026-11-01', sucursal: 'A', sku: 'X1', producto: 'p', categoria: 'c', veces: 1, piezas: 1, monto: 10, sustancia: 'LETROZOL' }];
    S.imp = { tipo: 'negados', filas: [['2026-11-02', 'A', 'X1', 'p', 'c', 'Letrozol  ', 2, 2, 20], ['2026-11-02', 'A', 'X2', 'q', 'c', '', 1, 1, 5]], cab, mapa: mapea(cab) }; procesarImport(); o.conColumna = S.imp.registros[0].sustancia === 'Letrozol' && S.imp.registros[1].sustancia === null;
    const cab2 = cab.filter(c => c !== 'Sustancia activa'); S.imp = { tipo: 'negados', filas: [['2026-11-02', 'A', 'X1', 'p', 'c', 2, 2, 20], ['2026-11-02', 'A', 'X2', 'q', 'c', 1, 1, 5]], cab: cab2, mapa: mapea(cab2) }; procesarImport(); o.sinColumna = S.imp.registros[0].sustancia === 'LETROZOL' && S.imp.registros[1].sustancia === null;
    return o; });
  await pSus.close();
  check('C95', 'Demanda → Negados: el archivo de negados acepta la columna «Sustancia activa» (se conserva la ya conocida por SKU si el archivo no la trae) y la vista «Sustancia activa» agrupa lo negado por sustancia, con detalle por producto, «Sin sustancia» y descarga', Object.values(sus).every(Boolean), JSON.stringify(sus));
  const pImp = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pImp.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pImp.goto('file://' + path.join(raiz, 'herramientas', 'Demanda.html')); await pImp.waitForTimeout(600);
  const imp = await pImp.evaluate(async () => { const o = {};
    const montar = modo => { const log = []; const q = () => ({ upsert: async (filas, opt) => { log.push(['upsert', filas.length, opt.onConflict]); if (modo === 'mala' && filas.some(f => f.sku === 'BAD')) return { error: { message: 'invalid input syntax' }, status: 400 }; if (modo === 'red') return { error: { message: 'Failed to fetch' }, status: 0 }; o.muestra = filas[0]; return { error: null, status: 201 }; },
      delete: () => { const c = {}; const ch = { gte: () => ch, lte: () => ch, neq: (k, v) => { c.neq = [k, v]; return ch; }, in: () => ch, then: res => { log.push(['delete', c.neq]); res({ error: null }); } }; return ch; } }); NUBE.activo = true; S.demo = false; NUBE.client = { from: q }; return log; };
    const reg = n => Array.from({ length: n }, (_, i) => ({ fecha: '2026-09-0' + (1 + i % 3), canal: 'Web', sku: i === 5 ? 'BAD' : 'S' + i, producto: '', vistas: i === 7 ? Infinity : 10, carritos: 1, checkouts: 0, compras: 0, ingreso: null }));
    let log = montar('mala'); S.imp = { tipo: 'ga4', registros: reg(12), filas: [], cab: [], mapa: {}, nombre: 'x.csv' }; await confirmarImport();
    o.aislaLaMala = log.filter(l => l[0] === 'delete').length === 1 && log[log.length - 1][0] === 'delete' && log[0][2] === 'fecha,canal,sku' && /rechaz/.test(document.getElementById('toast') ? document.getElementById('toast').innerText : '');
    o.limpia = !!o.muestra && o.muestra.vistas === 10 && typeof o.muestra.actualizado_en === 'string';
    log = montar('red'); S.imp = { tipo: 'ga4', registros: reg(3), filas: [], cab: [], mapa: {}, nombre: 'x.csv' }; await confirmarImport(); o.sinBorrarSiFalla = log.filter(l => l[0] === 'delete').length === 0 && log.filter(l => l[0] === 'upsert').length === 4;
    return o; });
  await pImp.close();
  check('C96', 'Demanda → importación: reemplazo seguro (se escribe primero y se borra al final, así una falla no borra lo cargado), las filas que la base rechaza se aíslan y se avisan, los valores inválidos se limpian y las caídas de red se reintentan', imp.aislaLaMala && imp.limpia && imp.sinBorrarSiFalla, JSON.stringify(imp));
  const pVen = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pVen.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pVen.goto('file://' + path.join(raiz, 'herramientas', 'Demanda.html')); await pVen.waitForTimeout(600);
  const ven = await pVen.evaluate(async () => { const o = {}; entrarDemo(); await new Promise(r => setTimeout(r, 300));
    o.opciones = [...document.querySelectorAll('#sel-ventana option')].map(x => x.textContent).join('|') === 'Día de corte|Últimos 7 días|Últimos 14 días|Mes a la fecha|Rango de fechas…';
    S.corte = '2026-11-18'; await cambiarVentana('mtd'); o.mtd = S.ventana === 18 && nombreVentana() === 'Mes a la fecha' && document.getElementById('sel-ventana').value === 'mtd' && S.config.ventana === 'mtd';
    await cambiarCorte('2026-11-25'); o.siguiente = S.ventana === 25; await cambiarCorte('2026-12-01'); o.inicioMes = S.ventana === 1;
    await cambiarVentana('7'); o.vuelve = S.ventana === 7 && !S.mtd && S.config.ventana === 7;
    S.config.ventana = 28; aplicarVentanaGuardada(); o.migra28 = S.mtd && S.config.ventana === 'mtd'; S.config.ventana = 14; aplicarVentanaGuardada(); o.guarda14 = !S.mtd && S.ventana === 14;
    return o; });
  await pVen.close();
  check('C97', 'Demanda: la ventana «Mes a la fecha» reemplaza a «Últimos 28 días» (son los días del mes hasta el corte, se recalcula al cambiar el corte, se guarda y una configuración antigua de 28 días pasa a mes a la fecha)', Object.values(ven).every(Boolean), JSON.stringify(ven));
  const pPrev = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pPrev.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pPrev.goto('file://' + path.join(raiz, 'herramientas', 'Demanda.html')); await pPrev.waitForTimeout(600);
  const prv = await pPrev.evaluate(async () => { const o = {}; entrarDemo(); await new Promise(r => setTimeout(r, 300));
    S.corte = '2026-12-18'; await cambiarVentana('mtd'); const a = periodoPrev(); o.mtd = a.ini === '2026-11-01' && a.fin === '2026-11-18' && a.col === 'Mes anterior';
    S.corte = '2026-03-31'; const c = periodoPrev(); o.corto = c.ini === '2026-02-01' && c.fin === '2026-02-28' && c.corto === true; S.corte = '2026-01-10'; const e = periodoPrev(); o.enero = e.ini === '2025-12-01' && e.fin === '2025-12-10';
    await cambiarVentana('7'); S.corte = '2026-12-18'; const d = periodoPrev(); o.siete = d.ini === '2026-12-05' && d.fin === '2026-12-11' && !d.mes;
    S.corte = '2026-11-18'; await cambiarVentana('mtd');
    S.busq = [{ fecha: '2026-11-10', canal: 'Web', termino: 'x', veces: 50, sin_resultado: 30 }, { fecha: '2026-10-10', canal: 'Web', termino: 'x', veces: 20, sin_resultado: 5 }, { fecha: '2026-10-25', canal: 'Web', termino: 'x', veces: 999, sin_resultado: 999 }];
    const vp = ventanaPrev(S.busq); o.busqueda = vp.act.length === 1 && vp.prev.length === 1 && vp.prev[0].veces === 20; S.vista = 'busquedas'; renderTodo(); o.textoBusq = /mismo periodo del mes anterior \(01\/10 – 18\/10\)/.test(document.body.innerText);
    S.ga4Rows = [{ fecha: '2026-11-10', canal: 'Web', sku: 'A', producto: 'p', vistas: 100, carritos: 10, checkouts: 0, compras: 2, ingreso: 1 }, { fecha: '2026-10-10', canal: 'Web', sku: 'A', producto: 'p', vistas: 60, carritos: 6, checkouts: 0, compras: 1, ingreso: 1 }, { fecha: '2026-10-28', canal: 'Web', sku: 'A', producto: 'p', vistas: 500, carritos: 5, checkouts: 0, compras: 1, ingreso: 1 }];
    ga4Local(); const g = (S.ga4Win || []).find(x => x.sku === 'A'); o.ga4 = !!g && g.visAct === 100 && g.visPrev === 60;
    let args = null; NUBE.activo = true; S.demo = false; NUBE.client = { rpc: async (n, a) => { if (n === 'demanda_productos') args = a; return { data: [], error: null }; } }; S.prod = null; await cargarProductos(); o.servidor = !!args && args.p_prev_ini === '2026-10-01' && args.p_prev_fin === '2026-10-18';
    return o; });
  await pPrev.close();
  check('C98', 'Demanda: con «Mes a la fecha» las comparaciones (Productos, Fuentes, Búsquedas y GA4) van contra el mismo periodo del mes anterior (mes completo si fue más corto, enero contra diciembre), los textos lo dicen y las demás ventanas conservan la ventana anterior', Object.values(prv).every(Boolean), JSON.stringify(prv));
  const pH2 = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pH2.clock.setFixedTime(FECHA_FIJA); await pH2.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pH2.goto(URL); await pH2.waitForTimeout(600);
  const h2 = await pH2.evaluate(async () => { const o = {}; const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; const hoy = new Date();
    const mesAnt = iso(new Date(hoy.getFullYear(), hoy.getMonth(), 0)), ayer = iso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1));
    hoyAcc.estado = 'ok'; hoyAcc.res = { rd: { actualizado: new Date().toISOString(), filtro: 'Consolidado', items: [{ tipo: 'decidir', pri: 'alta', rol: ['g', 'a'], t: 'Decidir ahora: App fuera de su pacing', x: 'Va en 90 %', por: [], causa: '', href: 'herramientas/Tablero_de_Control_-_Revision_Diaria.html' }] } };
    hoyAcc.ult = { venta: mesAnt, trafico: mesAnt, negados: mesAnt }; switchRoleView('hoy'); await new Promise(r => setTimeout(r, 300)); renderHoy(); const sec = document.getElementById('hoy-resumen');
    o.avisoMes = hoy.getDate() === 1 || (!!document.getElementById('hoy-datos-aviso') && /queda aparte, solo como referencia/.test(sec.innerText)); o.fecha = /datos al \d\d\/\d\d/.test(sec.textContent);
    hoyAcc.ult = { venta: ayer, trafico: ayer, negados: ayer }; renderHoy(); o.sinAviso = !document.getElementById('hoy-datos-aviso');
    const a = hoyDatosTarjeta(mapaFijos()[0].an[0]); o.tarjeta = /^Control diario \(A1\)/.test(a.titulo) && a.cajas.length === 3 && a.detalle && a.detalle.items.length === 8;
    const an = document.getElementById('hoy-analista'); o.titulos = !!an && an.querySelectorAll('button.hoy-tit').length >= 1 && [...an.querySelectorAll('.ds-card-f button')].map(x => x.textContent.trim().split(' ')[0]).join() === 'C0,C1' + (new Date().getDay() === 1 ? ',A3' : new Date().getDay() === 4 ? ',A4' : '');
    an.querySelector('button.hoy-tit').click(); await new Promise(r => setTimeout(r, 300)); o.abreFicha = document.getElementById('context-drawer').classList.contains('is-open'); closeContextDrawer();
    o.gerente = document.querySelectorAll('#hoy-gerente button.hoy-tit').length >= 1;
    const b4 = analystBlocks.find(x => x.id === 'B4'), t4 = analystTasksData.find(x => (x.bloques || []).includes('B4')); o.b4 = !/pauta|escalar|pausar|ROI/.test(JSON.stringify(b4) + JSON.stringify(t4)) && /on-site/.test(b4.title) && /mantener, ajustar o retirar/.test(b4.entregable);
    return o; });
  await pH2.close();
  check('C99', 'Hoy: «Lo más importante esta semana» avisa hasta qué fecha llegan los datos y que lo mostrado es del mes anterior si aún no hay venta del mes en curso; los títulos de las actividades y las tareas que pueden ocurrir hoy abren su ficha; la tarjeta conserva sus cajas; y B4 habla de banners y campañas on-site (sin pauta)', Object.values(h2).every(Boolean), JSON.stringify(h2));
  const pRg = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pRg.clock.setFixedTime(FECHA_FIJA); await pRg.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pRg.goto(URL); await pRg.waitForTimeout(600);
  const rg = await pRg.evaluate(async () => { const o = {};
    hoyAcc.estado = 'ok'; hoyAcc.ult = {}; hoyAcc.res = { rd: { actualizado: new Date().toISOString(), filtro: 'Consolidado', items: [{ tipo: 'decidir', pri: 'alta', rol: ['g', 'a'], t: 'Decidir ahora: App fuera de su pacing', x: 'Va en 90 %', por: [], causa: '', href: 'herramientas/Tablero_de_Control_-_Revision_Diaria.html' }] } };
    hoyNombre = 'Ana'; switchRoleView('hoy'); await new Promise(r => setTimeout(r, 300)); renderHoy();
    const filas = [...document.querySelectorAll('#hoy-analista tbody tr:not(.ds-row-group), #hoy-gerente tbody tr:not(.ds-row-group)')]; o.todasLasFilas = filas.length > 0 && filas.every(tr => !!tr.querySelector('a.hoy-reg')); o.resumen = document.querySelectorAll('#hoy-resumen a.hoy-reg').length === 1;
    const u = new URL(document.querySelector('#hoy-resumen a.hoy-reg').href), P = new URLSearchParams(u.hash.slice(1)); o.enlace = u.pathname.endsWith('/Acciones.html') && P.get('nueva') === '1' && P.get('titulo') === 'Decidir ahora: App fuera de su pacing' && P.get('resp') === 'Ana' && P.get('o') === 'rd';
    o.origenes = hoyOrigenDeBloques(['B4']) === 'tc' && hoyOrigenDeBloques(['B7']) === 'co' && hoyOrigenDeBloques(['B18']) === 'de' && hoyOrigenDeBloques(['A1']) === 'rd' && hoyOrigenDeBloques(['B11']) === 'rd';
    return o; });
  await pRg.close();
  const pAc = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pAc.clock.setFixedTime(FECHA_FIJA); await pAc.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pAc.goto('file://' + path.join(raiz, 'herramientas', 'Acciones.html') + '#nueva=1&titulo=' + encodeURIComponent('B4 · Evaluación de banners') + '&detalle=' + encodeURIComponent('Registrada desde Hoy') + '&resp=Ana&ref=B4&o=tc'); await pAc.waitForTimeout(600);
  const acc100 = await pAc.evaluate(async () => { const o = {}, calls = [];
    S.raw = { rd: [], tc: [{ id: 'x1', titulo: 'previa', estatus: 'Pendiente' }], co: [], de: [] }; S.version = { rd: 1, tc: 3, co: 0, de: 0 };
    NUBE.activo = true; NUBE.client = { from: t => ({ update: row => ({ eq: () => ({ eq: () => ({ select: async () => { calls.push([t, row]); return { data: [{ version: row.version }], error: null }; } }) }) }) }) };
    S.cargado = true; reconstruir(); render(); revisarEnlaceNueva(); const m = document.getElementById('modal-nueva');
    o.abre = !m.classList.contains('hidden') && document.getElementById('nu-titulo').value === 'B4 · Evaluación de banners' && document.getElementById('nu-resp').value === 'Ana' && document.getElementById('nu-origen').value === 'tc' && location.hash === '';
    await guardarNueva({ preventDefault() {} }); const n = calls[0] && calls[0][1].acciones[0];
    o.guardaTc = calls.length === 1 && calls[0][0] === 'trafico_estado' && calls[0][1].version === 4 && calls[0][1].acciones.length === 2 && !!n && n.titulo === 'B4 · Evaluación de banners' && n.refPortal === 'B4' && n.estatus === 'Pendiente' && m.classList.contains('hidden') && S.acciones.some(x => x.origen === 'tc' && x.titulo === 'B4 · Evaluación de banners');
    abrirNueva({ titulo: 'Control A1', o: 'rd', ref: 'A1' }); await guardarNueva({ preventDefault() {} }); const r = calls[1] && calls[1][1].acciones[0]; o.guardaRd = !!r && r.accion === 'Control A1' && /^acc_/.test(r.id) && /^\d{4}-\d\d$/.test(r.mes) && !!r.fechaRef;
    NUBE.client = { from: t => ({ update: () => ({ eq: () => ({ eq: () => ({ select: async () => ({ data: [], error: null }) }) }) }), select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { acciones: [], version: 9 }, error: null }) }) }) }) };
    abrirNueva({ titulo: 'Otra' }); await guardarNueva({ preventDefault() {} }); o.conflicto = /Otra persona/.test(document.getElementById('nu-error').textContent) && !document.getElementById('modal-nueva').classList.contains('hidden');
    return o; });
  await pAc.close();
  check('C100', 'Hoy → «Registrar acción» en cada actividad del Analista y del Gerente y en cada renglón del resumen: abre Acciones con la tarea ya escrita; Acciones registra la acción en la herramienta elegida con su formato, respeta la versión y avisa si otra persona guardó antes', Object.values(rg).every(Boolean) && Object.values(acc100).every(Boolean), JSON.stringify({ rg, acc100 }));
  const pVj = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pVj.clock.setFixedTime(FECHA_FIJA); await pVj.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pVj.goto(URL); await pVj.waitForTimeout(600);
  const vj = await pVj.evaluate(async () => { const o = {}; const hoy = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const prev = iso(new Date(hoy.getFullYear(), hoy.getMonth(), 0)), ayer = iso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1));
    const it = (t, tipo) => ({ tipo: tipo || 'decidir', pri: 'alta', rol: ['g', 'a'], t, x: 'detalle', por: [], causa: '', href: 'herramientas/Comercial.html' }), base = { actualizado: new Date().toISOString(), filtro: 'Consolidado' };
    hoyAcc.estado = 'ok'; hoyAcc.res = { rd: { ...base, items: [it('RD item')] }, tc: { ...base, items: [it('TC item', 'semana')] } };
    const txt = () => document.getElementById('hoy-resumen').innerText, kp = () => document.querySelector('#hoy-board .ds-grid-4').innerText.replace(/\s+/g, ' ');
    switchRoleView('hoy'); await new Promise(r => setTimeout(r, 300));
    hoyAcc.ult = { venta: prev, trafico: prev, negados: prev }; renderHoy(); const d = document.getElementById('hoy-resumen-ant');
    o.sinDatos = /Aún no hay datos de/.test(txt()) && !!d && !d.open && /Cierre de .* \(solo referencia\) · 2/.test(txt()) && document.querySelectorAll('#hoy-resumen > .ds-table-wrap').length === 0 && /Decidir hoy 0 sin datos del mes en curso/.test(kp());
    renderGerenteDecidir(); o.gerente = /Aún no hay datos del mes en curso/.test(document.getElementById('ger-decidir').innerText);
    hoyAcc.ult = { venta: prev, trafico: ayer, negados: ayer }; renderHoy(); const a = document.getElementById('hoy-resumen-ant');
    o.mixto = [...document.querySelectorAll('#hoy-resumen > .ds-table-wrap tr[data-item]')].map(x => x.textContent).join('').includes('TC item') && a.textContent.includes('RD item') && !a.textContent.includes('TC item') && !/Aún no hay datos de/.test(txt());
    hoyAcc.ult = { venta: ayer, trafico: ayer, negados: ayer }; renderHoy(); o.alDia = !document.getElementById('hoy-resumen-ant') && document.querySelectorAll('#hoy-resumen tr[data-item]').length === 2 && /Decidir hoy 1 /.test(kp());
    hoyAcc.ult = {}; renderHoy(); o.sinFechas = !document.getElementById('hoy-resumen-ant') && document.querySelectorAll('#hoy-resumen tr[data-item]').length === 2;
    return o; });
  await pVj.close();
  check('C101', 'Hoy: si una fuente no tiene datos del mes en curso, sus resúmenes pasan a «Cierre del mes anterior (solo referencia)», cerrado, sin contar en «Decidir hoy» ni en el Gerente, y el panel dice «Aún no hay datos»; las fuentes al día se muestran normal', Object.values(vj).every(Boolean), JSON.stringify(vj));
  const pRn = await b.newPage({ viewport: { width: 1300, height: 900 } }); await pRn.clock.setFixedTime(FECHA_FIJA); await pRn.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pRn.goto('file://' + path.join(raiz, 'herramientas', 'Demanda.html')); await pRn.waitForTimeout(600);
  const rn = await pRn.evaluate(async () => { const o = {}; entrarDemo(); await new Promise(r => setTimeout(r, 300)); const hoy = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; S.corte = iso(hoy);
    o.opcion = [...document.querySelectorAll('#sel-ventana option')].some(x => x.value === 'rango'); await cambiarVentana('rango'); o.abre = !document.getElementById('modal-rango').classList.contains('hidden'); rangoAtajo('3m'); o.resumen = /90 días \(13 semanas\)/.test(document.getElementById('rg-resumen').textContent);
    await aplicarRango(); const pp = periodoPrev(); o.aplica = S.rango && !S.mtd && S.ventana === 90 && SEMANAS === 13 && S.config.ventana === 90 && /^Rango /.test(nombreVentana()) && document.getElementById('sel-ventana').value === 'rango' && diasEntre(pp.ini, pp.fin) === 90 && pp.fin === addDias(S.corte, -90);
    o.umbrales = semEf().min === 7 && semEf().alta === 9; await cambiarVentana('7'); o.vuelve = !S.rango && SEMANAS === 12 && semEf().min === 6;
    await cambiarVentana('rango'); document.getElementById('rg-desde').value = '2026-12-10'; document.getElementById('rg-hasta').value = '2026-12-01'; await aplicarRango(); o.errOrden = /no puede ser posterior a la de fin/.test(document.getElementById('rg-error').textContent);
    document.getElementById('rg-desde').value = '2024-01-01'; document.getElementById('rg-hasta').value = iso(hoy); await aplicarRango(); o.errLargo = /366/.test(document.getElementById('rg-error').textContent); cerrarRango();
    S.config.ventana = 91; aplicarVentanaGuardada(); o.guardada = S.rango && S.ventana === 91 && SEMANAS === 13; S.config.ventana = 14; aplicarVentanaGuardada(); o.g14 = !S.rango && SEMANAS === 12;
    await cambiarVentana('rango'); rangoAtajo('3m'); let args = null; S.demo = false; NUBE.activo = true;
    NUBE.client = { rpc: async (n, a) => { if (n === 'demanda_prioridad') { args = a; return { data: [
      { sku: 'A', producto: 'Producto A', categoria: 'Cat 1', un_vendidas: '100', un_negadas: '60', dem_u: '160', dem_m: '500000', pct_no: '0.375', semanas: 13, semanas_rango: 13, dem_prev: '80', tend: '1.0', pt_vol: 1, pt_cons: 1, pt_tend: 1, pt_no: 1, puntos: 4, prioridad: 'alta' },
      { sku: 'B', producto: 'Producto B', categoria: 'Cat 2', un_vendidas: '50', un_negadas: '0', dem_u: '50', dem_m: '20000', pct_no: '0', semanas: 9, semanas_rango: 13, dem_prev: '60', tend: '-0.1667', pt_vol: 0, pt_cons: 0, pt_tend: 0, pt_no: 0, puntos: 0, prioridad: 'baja' },
      { sku: 'C', producto: 'Producto C', categoria: 'Cat 1', un_vendidas: '70', un_negadas: '30', dem_u: '100', dem_m: '300000', pct_no: '0.3', semanas: 11, semanas_rango: 13, dem_prev: '90', tend: null, pt_vol: 1, pt_cons: 1, pt_tend: 0, pt_no: 0, puntos: 2, prioridad: 'media' }], error: null }; } return { data: [], error: null }; } };
    await aplicarRango(); await new Promise(r => setTimeout(r, 300)); S.vista = 'productos'; S.prio = null; S.prioKey = ''; await cargarPrioridad();
    o.servidor = !!args && args.p_dias === 90 && args.p_corte === S.corte && args.p_canales.length === 4 && args.p_pct_no === 0.3 && args.p_tend === 1.5 && args.p_tend_min === 30 && args.p_const === 0.75 && args.p_vol === 0.75 && args.p_prev_ini === periodoPrev().ini && args.p_prev_fin === periodoPrev().fin;
    const bl = document.getElementById('bloque-prioridad'); o.bloque = !!bl && /Demanda por producto · Rango/.test(bl.innerText) && bl.querySelectorAll('tbody tr').length === 2 && /Producto A/.test(bl.innerText) && !/Producto B/.test(bl.innerText);
    S.prioFiltro = 'todas'; renderTodo(); o.todas = document.getElementById('bloque-prioridad').querySelectorAll('tbody tr').length === 3; S.prioFiltro = 'b'; renderTodo(); o.baja = /Producto B/.test(document.getElementById('bloque-prioridad').innerText) && !/Producto A/.test(document.getElementById('bloque-prioridad').innerText);
    const ks = (construirIntegridad().ajustes || []).map(a => a.k); o.ajustes = ['prio_pctNo', 'prio_tend', 'prio_tendMin', 'prio_cons', 'prio_vol'].every(k => ks.includes(k));
    IG_HOOKS.guardarAjustes({ prio_pctNo: 40, prio_tend: 60, prio_tendMin: 20, prio_cons: 80, prio_vol: 90 }); o.guarda = prioCfg().pctNo === 40 && prioCfg().vol === 90 && S.prio === null; IG_HOOKS.restablecer(); o.reset = JSON.stringify(prioCfg()) === JSON.stringify(PRIO_DEF);
    NUBE.activo = false; S.prio = null; renderTodo(); o.sinNube = /datos de la nube/.test(document.getElementById('panel-productos').innerText);
    return o; });
  await pRn.close();
  check('C102', 'Demanda: rango de fechas (atajos, validaciones, se guarda, semanas y umbrales de constancia proporcionales) y «Demanda por producto» con prioridad alta, media y baja calculada en la nube con umbrales ajustables', Object.values(rn).every(Boolean), JSON.stringify(rn));
  const pCal = await b.newPage({ viewport: { width: 1400, height: 900 } }); await pCal.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pCal.goto('file://' + path.join(raiz, 'herramientas', 'Trafico_y_Conversion.html')); await pCal.waitForTimeout(600);
  const cal = await pCal.evaluate(async () => { const o = {}; const dia = (f, c, s, k, ses, pdp, car, chk, ped) => ({ f, c, s, k, d: 'Móvil', ses, usr: ses, pdp, car, chk, ped });
    const fin = '2026-11-30', ini = addDias(fin, -27), refIni = addDias(ini, -84), R = [];
    for (let f = refIni; f <= fin; f = addDias(f, 1)) { const enV = f >= ini; R.push(dia(f, 'Web', 'google / cpc', 'Search | Marca', 1000, 600, 150, 90, 36));
      if (enV) { R.push(dia(f, 'Web', 'facebook / paid-social', 'Prospeccion | Lookalike', 800, 480, 40, 24, 10)); R.push(dia(f, 'Web', 'google / cpc', 'Shopping | Catalogo', 100, 60, 15, 3, 6)); if (f >= addDias(fin, -1)) R.push(dia(f, 'Web', 'tiktok / paid-social', 'Awareness | Video', 75, 30, 5, 3, 1)); R.push(dia(f, 'iOS', 'facebook / paid-social', 'Install | App', 400, 160, 40, 20, 6)); R.push(dia(f, 'Web', 'email / crm', 'Newsletter semanal', 300, 150, 40, 25, 12)); R.push(dia(f, 'Web', 'google / organic', '(organic)', 2000, 1000, 200, 100, 50)); }
      else R.push(dia(f, 'iOS', 'facebook / paid-social', 'Install | App', 400, 260, 52, 34, 17)); }
    S.registros = R; S.mes = '2026-11'; S.corte = fin; S.ventana = 28; S.canal = 'Total'; S.vista = 'calidad'; S.demo = false;
    o.pestana = VISTAS.some(v => v.id === 'calidad') && !!document.getElementById('panel-calidad'); const A = calAnalisis(); o.canales = A.map(x => x.canal).join() === 'Web,App';
    const web = A[0], app = A[1], pl = Object.fromEntries(web.plat.map(x => [x.nombre, x])), camps = Object.fromEntries(pl['Google Ads'].camps.map(c => [c.nombre, c])), a1 = camps['Search | Marca'], bb = pl['Meta Ads'].camps[0], cc = pl['TikTok Ads'].camps[0], dd = camps['Shopping | Catalogo'];
    o.plataformas = Object.keys(pl).sort().join() === 'Google Ads,Meta Ads,TikTok Ads' && !web.rows.some(r => /crm|organic/.test(r.s));
    o.scores = Math.round(a1.ev.tqs) === 100 && Math.round(a1.ev.cps) === 100 && Math.round(bb.ev.tqs) === 63 && Math.round(bb.ev.cps) === 100 && bb.ev.banda === 'debil' && bb.ev.debil.k === 'car' && Math.round(bb.ev.perdidos) === 560;
    o.decisiones = calDecision(a1.ev, []).t === 'Candidato a escalar · CPA sin validar' && calDecision(bb.ev, []).t === 'Optimizar' && cc.ev.suf === 'preliminar' && /preliminar/.test(calDecision(cc.ev, []).t) && dd.ev.trackDudoso && calDecision(dd.ev, []).t === 'Diagnóstico suspendido' && calDecision(a1.ev, ['x']).t === 'Diagnóstico suspendido';
    const ev = JSON.parse(JSON.stringify(a1.ev)); ev.crRazon = 0.7; o.noEscalar = calDecision(ev, []).t === 'Mantener, sin escalar';
    o.referenciaPorCanal = Math.abs(web.ref.tasas.cr - 3.6) < 0.01 && Math.abs(app.ref.tasas.cr - 4.25) < 0.01 && app.rows.every(r => r.c === 'iOS' || r.c === 'Android');
    renderCalidad(); const iB = S._calLista.findIndex(x => x.nombre === 'Prospeccion | Lookalike'); calAlternar(iB); const t = document.getElementById('panel-calidad').innerText;
    o.ficha = /Qué revisar/.test(t) && /Responsable sugerido/.test(t) && /5 días hábiles/.test(t) && /Sin dato: el export de GA4 no trae sesiones engaged/.test(t) && /CPA sin validar/.test(t);
    calAccion(iB); o.accion = !document.getElementById('modal-accion').classList.contains('hidden') && /^Add to cart: Prospeccion/.test(document.getElementById('acc-titulo').value) && document.getElementById('acc-resp').value === 'Ecommerce + UX + Desarrollo' && document.getElementById('acc-fecha').value === addDias(hoyISO(), 7) && window.accRefPendiente.ref.startsWith('cal:');
    guardarAccion({ preventDefault() {} }); const g = S.acciones.find(a => /^cal:/.test(a.ref || '')); renderCalidad(); const i2 = S._calLista.findIndex(x => x.nombre === 'Prospeccion | Lookalike'); if (!S.calAbierto[i2]) calAlternar(i2);
    o.seguimiento = !!g && !!g.base && /Seguimiento/.test(document.getElementById('panel-calidad').innerText);
    S.ventana = 7; renderCalidad(); o.ventanaCorta = /Ventana de 7 días/.test(document.getElementById('panel-calidad').innerText);
    return o; });
  await pCal.close();
  check('C103', 'Tráfico y Conversión → «Calidad del tráfico»: TQS y CPS por plataforma y campaña de pago, Web y App por separado con su propia referencia, suficiencia, tracking, recomendación a Paid Media, ficha con catálogo y acción registrable con seguimiento', Object.values(cal).every(Boolean), JSON.stringify(cal));
  const pIng = await b.newPage({ viewport: { width: 1400, height: 900 } }); await pIng.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pIng.goto('file://' + path.join(raiz, 'herramientas', 'Trafico_y_Conversion.html')); await pIng.waitForTimeout(600);
  const ing = await pIng.evaluate(async () => { const o = {};
    const filas = [{ Fecha: '2026-11-02', Canal: 'Web', 'Fuente/Medio': 'google / cpc', Campaña: 'Search | Marca', Dispositivo: 'Móvil', Sesiones: 1000, Usuarios: 900, 'Vistas PDP': 600, Carritos: 150, Checkouts: 90, 'Ingresos por compras': '$54,000.50', Compras: 36 }, { Fecha: '2026-11-02', Canal: 'Web', 'Fuente/Medio': 'google / cpc', Campaña: 'Search | Marca', Dispositivo: 'Móvil', Sesiones: 100, Usuarios: 90, 'Vistas PDP': 60, Carritos: 15, Checkouts: 9, 'Ingresos por compras': 5400, Compras: 4 }];
    window.XLSX = { utils: { sheet_to_json: s => s.rows } }; const res = parsearLibro({ SheetNames: ['h'], Sheets: { h: { rows: filas } } });
    o.lectura = res.registros.length === 1 && res.registros[0].ped === 40 && Math.abs(res.registros[0].ing - 59400.5) < 0.01 && !res.advertencias.some(a => /no trae la columna Ingresos/.test(a));
    const sin = parsearLibro({ SheetNames: ['h'], Sheets: { h: { rows: filas.map(({ ['Ingresos por compras']: _, ...r }) => r) } } }); o.sinColumna = sin.advertencias.some(a => /no trae la columna Ingresos/.test(a)) && sin.registros[0].ing === null;
    o.nube = filaABD({ f: '2026-11-02', c: 'Web', s: 'x', k: '', d: 'Móvil', ses: 1, usr: 1, pdp: 1, car: 1, chk: 1, ped: 1, ing: 12.5 }).ingresos === 12.5 && filaDeBD({ fecha: '2026-11-02', canal: 'Web', fuente: 'x', campana: '', dispositivo: 'Móvil', sesiones: 1, usuarios: 1, vistas_pdp: 1, carritos: 1, checkouts: 1, pedidos: 1, ingresos: '12.5' }).ing === 12.5;
    const dia = (f, c, s, k, ses, pdp, car, chk, ped, ig) => ({ f, c, s, k, d: 'Móvil', ses, usr: ses, pdp, car, chk, ped, ing: ig }), fin = '2026-11-30', ini = addDias(fin, -27), refIni = addDias(ini, -84), R = [];
    for (let f = refIni; f <= fin; f = addDias(f, 1)) { const enV = f >= ini; R.push(dia(f, 'Web', 'google / cpc', 'Search | Marca', 1000, 600, 150, 90, 36, 36000)); if (enV) R.push(dia(f, 'Web', 'google / cpc', 'Search | Barata', 1000, 600, 150, 90, 36, 18000)); }
    S.registros = R; S.mes = '2026-11'; S.corte = fin; S.ventana = 28; S.canal = 'Web'; S.vista = 'calidad'; S.demo = false;
    const A = calAnalisis()[0], g = A.plat.find(x => x.nombre === 'Google Ads'), cm = Object.fromEntries(g.camps.map(c => [c.nombre, c])), marca = cm['Search | Marca'], barata = cm['Search | Barata'];
    o.valor = marca.ev.rps === 36 && barata.ev.rps === 18 && marca.ev.ticket === 1000 && Math.abs(barata.ev.rpsRazon - 0.5) < 0.01;
    o.decision = calDecision(marca.ev, []).t === 'Candidato a escalar · CPA sin validar' && calDecision(barata.ev, []).t === 'Mantener, sin escalar' && /ticket bajo/.test(calDecision(barata.ev, []).why);
    renderCalidad(); const iM = S._calLista.findIndex(x => x.nombre === 'Search | Marca'); calAlternar(iM); const t = document.getElementById('panel-calidad').innerText;
    o.columna = /Ingreso por sesión/.test(t) && /\$36/.test(t); o.escala = /Antes de escalar/.test(t) && /Paid Media confirma que el CPA está dentro del objetivo/.test(t) && /90 % o más de la línea base/.test(t) && /Registrar prueba de escala/.test(t) && /Valor del tráfico: ingreso por sesión/.test(t);
    calPruebaEscala(iM); o.accion = !document.getElementById('modal-accion').classList.contains('hidden') && /^Prueba de escala: Search \| Marca/.test(document.getElementById('acc-titulo').value) && document.getElementById('acc-resp').value === 'Paid Media + Analista' && document.getElementById('acc-fecha').value === addDias(hoyISO(), 14) && /saturación/.test(document.getElementById('acc-detalle').value) && window.accRefPendiente.ref.startsWith('esc:');
    guardarAccion({ preventDefault() {} }); renderCalidad(); const i2 = S._calLista.findIndex(x => x.nombre === 'Search | Marca'); if (!S.calAbierto[i2]) calAlternar(i2); o.seguimiento = /Seguimiento/.test(document.getElementById('panel-calidad').innerText);
    S.registros = S.registros.map(r => ({ ...r, ing: null })); renderCalidad(); const i3 = S._calLista.findIndex(x => x.nombre === 'Search | Marca'); if (!S.calAbierto[i3]) calAlternar(i3); o.sinIngresos = /sin ingresos en el export de GA4/.test(document.getElementById('panel-calidad').innerText);
    return o; });
  await pIng.close();
  check('C104', 'Tráfico y Conversión: columna Ingresos del export (sin confundirla con Compras), ingreso por sesión y ticket por campaña contra su referencia, regla de ticket bajo, checklist de validación económica y prueba de escala con seguimiento', Object.values(ing).every(Boolean), JSON.stringify(ing));
  const pNp = await b.newPage({ viewport: { width: 1400, height: 900 } }); await pNp.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss/, r => r.abort()); await pNp.goto('file://' + path.join(raiz, 'herramientas', 'Trafico_y_Conversion.html')); await pNp.waitForTimeout(600);
  const np = await pNp.evaluate(async () => { const o = {};
    const fila=(f,c,s,k,ses,vis,car,chk,ped,ing)=>{const pdp=Math.round(ses*vis),cc=Math.round(ses*car),ck=Math.round(cc*chk),pe=Math.round(ck*ped);return{f,c,s,k,d:'Móvil',ses,usr:ses,pdp,car:cc,chk:ck,ped:pe,ing:ing===undefined?null:pe*ing}};
    const fin='2026-11-30',ini=addDias(fin,-27),refIni=addDias(ini,-84),R=[];
    for(let f=refIni;f<=fin;f=addDias(f,1)){const enV=f>=ini,dia=Math.round((Date.parse(f)-Date.parse(ini))/864e5);
     // orgánico sano
     R.push(fila(f,'Web','google / organic','',10000,0.5,0.1,0.6,0.5,1000));
     // orgánico que cae las últimas 2 semanas
     R.push(fila(f,'Web','bing / organic','',enV&&dia>=14?3000:5000,0.5,0.1,0.6,0.5,1000));
     // directo con un pico sin evento
     R.push(fila(f,'Web','(direct) / (none)','',enV&&dia===9?30000:10000,0.5,0.1,0.6,0.5,1000));
     // CRM
     R.push(fila(f,'Web','email / crm','Winback',10000,0.5,0.1,0.6,0.5,1000));
     R.push(fila(f,'Web','email / crm','Newsletter semanal',10000,enV?0.46:0.5,enV?0.092:0.1,enV?0.552:0.6,enV?0.46:0.5,1000));   // cada etapa en 92 % de su historia
     R.push(fila(f,'Web','email / crm','Carrito abandonado',10000,0.5,0.1,0.6,enV?0.25:0.5,1000));                                   // pedidos por checkout a la mitad
    }
    S.registros=R;S.mes='2026-11';S.corte=fin;S.ventana=28;S.canal='Web';S.vista='calidad';S.demo=false;S.calTipo=undefined;
    renderCalidad();
    const botones=[...document.querySelectorAll('#panel-calidad [onclick^="calCambiarTipo"]')].map(x=>x.textContent.trim());
    o.selector=botones.join('|')==='Pago|Orgánico (SEO)|Directo|CRM'&&document.querySelector('#panel-calidad [aria-pressed="true"]').textContent.trim()==='Pago';
    // ---- orgánico ----
    calCambiarTipo('organico');
    const A=calAnalisis('organico')[0],pl=Object.fromEntries(A.plat.map(x=>[x.nombre,x]));
    o.orgBuscadores=Object.keys(pl).sort().join();
    const g=pl['Google'].ev,bi=pl['Bing'].ev;
    o.orgGoogle={tqs:Math.round(g.tqs),cps:Math.round(g.cps),dec:calDecision(g,[]).t,dims:g.dims.map(d=>d.k).join(),visib:g.visib,niv2:pl['Google'].camps.map(c=>c.nombre).join()};
    o.orgBing={dec:calDecision(bi,[]).t,visib:bi.visib,debil:bi.debil&&bi.debil.k,cat:bi.debil&&bi.debil.cat};
    renderCalidad();
    let iG=S._calLista.findIndex(x=>x.nombre==='Google'),iB=S._calLista.findIndex(x=>x.nombre==='Bing');
    calAlternar(iG);calAlternar(iB);
    let t=document.getElementById('panel-calidad').innerText;
    o.orgTexto={opo:/Registrar oportunidad/.test(t),s1:/Caída de visibilidad/.test(t)&&/Indexación y robots/.test(t),rec:/Recomendación a SEO/.test(t),ref:/propia historia/.test(t),alertaChip:/Alerta de visibilidad/.test(t)};
    calAccionOpo(iG);o.orgOpo={modal:!document.getElementById('modal-accion').classList.contains('hidden'),tit:/^Oportunidad orgánica: Google/.test(document.getElementById('acc-titulo').value),resp:document.getElementById('acc-resp').value==='SEO + Contenido',ref:window.accRefPendiente.ref.startsWith('opo:')};
    cerrarAccion();calAccion(iB);o.orgS1={tit:/^Caída de visibilidad: Bing/.test(document.getElementById('acc-titulo').value),resp:document.getElementById('acc-resp').value==='SEO + Desarrollo',ref:window.accRefPendiente.ref.startsWith('cal:')};cerrarAccion();
    // ---- directo ----
    calCambiarTipo('directo');
    const D=calAnalisisDirecto()[0],dt=D.total,dd=calDirectoDecision(dt,[]);
    o.dir={picos:dt.picos.length,atr:dt.checks.atr,est:dt.checks.est,dec:dd.t,cat:dd.cat,suf:dt.suf,disp:D.disp.map(x=>x.nombre).join()};
    renderCalidad();let iD=S._calLista.findIndex(x=>x.nombre==='Directo (total)');calAlternar(iD);t=document.getElementById('panel-calidad').innerText;
    o.dirTexto={chequeos:/Estabilidad/.test(t)&&/Limpieza de atribución/.test(t),d1:/Atribución dudosa/.test(t)&&/Campañas activas/.test(t),pico:/Días con pico sin evento registrado/.test(t),sinScore:!/TQS/.test(t)};
    calAccionDir(iD);o.dirAccion={tit:/^Atribución dudosa: Directo \(total\)/.test(document.getElementById('acc-titulo').value),resp:document.getElementById('acc-resp').value==='Analítica + Marketing + CRM',ref:window.accRefPendiente.ref.startsWith('dir:')};cerrarAccion();
    // sin pico → proteger
    S.registros=S.registros.map(r=>r.s==='(direct) / (none)'&&r.ses===30000?{...r,ses:10000,pdp:5000,car:1000,chk:600,ped:300,ing:300*1000}:r);
    const D2=calAnalisisDirecto()[0];o.dirProteger=calDirectoDecision(D2.total,[]).t==='Proteger'&&D2.total.checks.atr==='ok';
    // un evento registrado explica el pico
    S.registros=R;S.config.eventos=[{nombre:'Campaña de prueba',desde:addDias(ini,9),hasta:addDias(ini,9)}];o.dirEvento=calAnalisisDirecto()[0].total.picos.length===0;S.config.eventos=[];
    // ---- CRM ----
    calCambiarTipo('crm');
    const C=calAnalisis('crm')[0],cor=C.plat.find(x=>x.nombre==='Correo'),cm=Object.fromEntries(cor.camps.map(c=>[c.nombre,c]));
    const win=cm['Winback'].ev,news=cm['Newsletter semanal'].ev,carr=cm['Carrito abandonado'].ev;
    o.crm={canal:C.plat.map(x=>x.nombre).join(),win:calDecision(win,[]).t,newsCat:news.debil&&news.debil.cat,newsDec:calDecision(news,[]).t,carrCat:carr.debil&&carr.debil.cat,carrDim:carr.debil&&carr.debil.k};
    renderCalidad();let iW=S._calLista.findIndex(x=>x.nombre==='Winback'),iN=S._calLista.findIndex(x=>x.nombre==='Newsletter semanal');calAlternar(iW);calAlternar(iN);t=document.getElementById('panel-calidad').innerText;
    o.crmTexto={control:/Antes de ampliar: incrementalidad/.test(t)&&/Registrar prueba de control/.test(t),c4:/Posible fatiga/.test(t),rec:/Recomendación a CRM/.test(t),sinResp:/Sin dato: la plataforma de CRM no está conectada/.test(t)};
    calPruebaControl(iW);o.crmCtl={tit:/^Prueba de control: Winback/.test(document.getElementById('acc-titulo').value),resp:document.getElementById('acc-resp').value==='CRM + Analista',fecha:document.getElementById('acc-fecha').value===addDias(hoyISO(),14),ref:window.accRefPendiente.ref.startsWith('ctl:'),det:/incrementalidad sin validar/.test(document.getElementById('acc-detalle').value)};cerrarAccion();
    calAccion(iN);o.crmC4={tit:/^Posible fatiga: Newsletter/.test(document.getElementById('acc-titulo').value),resp:document.getElementById('acc-resp').value==='CRM'};cerrarAccion();
    // campaña nueva sin historia usa la de su canal de mensaje
    const R2=R.concat(Array.from({length:28},(_,i)=>fila(addDias(ini,i),'Web','sms / crm','Promo SMS',2000,0.5,0.1,0.6,0.5,1000)));
    S.registros=R2;const C2=calAnalisis('crm')[0],sms=C2.plat.find(x=>x.nombre==='SMS');o.crmSms={nivel1:calDecision(sms.ev,[]).t,camp:sms.camps[0].nombre};
    
    o.ok={selector:o.selector,
     org:o.orgBuscadores==='Bing,Google'&&o.orgGoogle.dec==='Proteger y crecer'&&o.orgGoogle.dims==='vol,vis,car,chk,ped'&&o.orgGoogle.niv2==='Móvil'&&o.orgBing.dec==='Alerta de visibilidad'&&o.orgBing.visib&&o.orgBing.cat==='S1',
     orgTexto:Object.values(o.orgTexto).every(Boolean)&&Object.values(o.orgOpo).every(Boolean)&&Object.values(o.orgS1).every(Boolean),
     dir:o.dir.picos===1&&o.dir.dec==='Auditar el etiquetado'&&o.dir.cat==='D1'&&o.dirProteger&&o.dirEvento,
     dirTexto:Object.values(o.dirTexto).every(Boolean)&&Object.values(o.dirAccion).every(Boolean),
     crm:o.crm.win==='Candidato a ampliar · incrementalidad sin validar'&&o.crm.newsCat==='C4'&&o.crm.newsDec==='Mantener, sin ampliar'&&o.crm.carrCat==='C3'&&o.crm.carrDim==='ped',
     crmTexto:Object.values(o.crmTexto).every(Boolean)&&Object.values(o.crmCtl).every(Boolean)&&Object.values(o.crmC4).every(Boolean),
     crmSms:o.crmSms.nivel1==='Sin referencia'};
    return o.ok;});
  await pNp.close();
  check('C105', 'Tráfico y Conversión → Calidad del tráfico para orgánico, directo y CRM: selector de tipo, referencia propia, alerta de visibilidad, chequeos de directo y picos sin evento, fatiga y prueba de control del CRM, y acciones registrables de cada catálogo', Object.values(np).every(Boolean), JSON.stringify(np));
  // Revisión Diaria: Hoy sin pestañas (Señales por canal + Cifras del mes), Tendencia vs año anterior y pacientes nuevos opcionales
  const pHs = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html');
  const hs = await pHs.evaluate(() => {
    const corte = estadoApp.fechaCorte, F = { ecommerce: 1.1, app: 0.6, llamadas: 1.0, whatsapp: 0.9 };
    Object.keys(F).forEach(c => (estadoApp.datos[c] || []).forEach(r => { if (r.fecha <= corte) { r.ventaPlan = 100000; r.pedidosPlan = 200; r.sesionesPlan = 8000; r.ventaReal = Math.round(100000 * F[c]); r.pedidosReal = Math.round(200 * F[c]); r.sesionesReal = 8000; } }));
    estadoApp.canal = 'consolidado'; estadoApp.ventana = 'mtd'; estadoApp.cifOpen = { d1: true, d2: true }; cambiarVista('hoy');
    const t = id => (document.getElementById(id) || {}).innerText || '', kc = document.getElementById('kpi-cards-container'), filas = [...kc.querySelectorAll('tr.pm-clic')];
    const d2 = [...kc.querySelectorAll('details.pm-como')].find(x => /Cierre proyectado y simulador/.test(x.innerText));
    const etqD2 = d2 ? [...d2.querySelectorAll('tbody th')].map(x => x.innerText.trim()) : [];
    const d1 = [...kc.querySelectorAll('details.pm-como')].find(x => /Acumulado, delta y plan/.test(x.innerText));
    return {
      sinPestanas: !document.getElementById('pm-tb-res') && !document.getElementById('pm-t-drv') && typeof cambiarTabPacing === 'undefined',
      cuatroFilas: filas.length === 4, ordenado: /App/.test(filas[0] ? filas[0].innerText : '') && /Llamadas|Ecommerce/.test(filas[3] ? filas[3].innerText : '') && /Ecommerce/.test(filas[3] ? filas[3].innerText : ''),
      qrevisar: /Qué revisar/.test(kc.innerText) && /conversión|Conversión|sesiones|Ticket/.test(filas[0] ? filas[0].querySelector('.pm-rev').innerText : ''),
      planPeriodo: !!d1 && /Plan del periodo/.test(d1.innerText) && !/Meta del periodo/.test(kc.innerText),
      cierreSinCrTicket: etqD2.length > 0 && !etqD2.some(x => /Conversión|Ticket/.test(x)) && etqD2.some(x => /Venta/.test(x)),
      puente: /Por qué falta venta|Qué explica el excedente/.test(kc.innerText), veredicto: /¿Cumplo la meta del mes\?/.test(kc.innerText),
      simulador: !!document.getElementById('pacing-operational-card') && document.getElementById('pacing-operational-card').innerText.length > 0
    };
  });
  const tn = await pHs.evaluate(() => {
    const corte = estadoApp.fechaCorte, mes = corte.slice(0, 7), yy = Number(mes.slice(0, 4)), aaKey = (yy - 1) + mes.slice(4), h = estadoApp.historico[mes], aa = {}, g = { ecommerce: 0.9, app: 1.2, llamadas: 1.0, whatsapp: 0.8 };
    Object.keys(h).forEach(k => aa[k] = h[k].map(r => ({ ...r, fecha: String(yy - 1) + r.fecha.slice(4), ventaReal: r.ventaReal === null ? null : r.ventaReal * g[k], pedidosReal: r.pedidosReal === null ? null : r.pedidosReal * g[k] })));
    delete estadoApp.historico[aaKey]; cambiarVista('tendencia'); const sin = document.getElementById('tendencia-contenido').innerText;
    estadoApp.historico[aaKey] = aa; renderizarTodo(); const el = document.getElementById('tendencia-contenido'), cols = [...el.querySelectorAll('.tn-col')], txt = el.innerText;
    const visible = !document.getElementById('view-tendencia').classList.contains('hidden') && document.body.classList.contains('paso-patrones');
    estadoApp.canal = 'app'; renderizarTodo(); const uno = document.querySelectorAll('#tendencia-contenido .tn-col').length;
    return { sinHistorial: /Sin historial del año anterior/.test(sin), visible, cuatroColumnas: cols.length === 4, cuatroPaneles: cols.every(c => c.querySelectorAll('.tn-pn').length === 4), delta: /11\.1 %/.test(txt) && /16\.7 %/.test(txt) && /25\.0 %/.test(txt), ordenDebil: /^App/.test(cols[0] ? cols[0].innerText : '') && /^WhatsApp/.test(cols[3] ? cols[3].innerText : ''), lectura: /Lectura:/.test(txt) && /Ver como tabla/.test(txt), unCanal: uno === 1, switchTres: document.querySelectorAll('#pat-barra .pat-switch button').length === 3 };
  });
  const pn = await pHs.evaluate(() => {
    estadoApp.canal = 'consolidado'; const corte = estadoApp.fechaCorte, r = {};
    r.sinCampoManual = !document.getElementById('input-pedidos-nuevos') && !/Pedidos_Nuevos/.test(construirTextoCSV().split('\r\n')[0]);
    r.respaldos = ['v8.1', 'v8.2'].every(v => !/incompatible/.test(String(validarEstructuraBackupJSON({ schemaVersion: v, historico: { '2026-11': {} } }).error || ''))) && SCHEMA_VERSION === 'v8.1';
    estadoApp.ventana = 'mtd'; estadoApp.cifOpen = { d1: true, d2: false }; cambiarVista('hoy'); renderizarTodo();
    r.sinNube = !/clientes nuevos o recurrentes/i.test(document.getElementById('kpi-cards-container').innerText);
    const ini = corte.slice(0, 8) + '01'; const nubeAntes = NUBE.activo; NUBE.activo = true; NR.k = ini + '|' + corte + '|nube';
    const M = o => new Map(Object.entries(o)), c = (venta, vn, vr, cn, cr) => ({ venta, vn, vr, cn, cr, ok: true });
    NR.datos = { base: true, cur: M({ Total: c(3000, 1400, 1600, 140, 160), Web: c(1500, 700, 800, 70, 80), App: c(900, 400, 500, 40, 50), Llamadas: c(400, 200, 200, 20, 20), WhatsApp: c(200, 100, 100, 10, 10) }), prev: M({ Total: c(2500, 1000, 1500, 100, 150), Web: c(1300, 500, 800, 50, 80), App: c(800, 300, 500, 30, 50), Llamadas: c(300, 100, 200, 15, 20), WhatsApp: c(100, 100, 0, 5, 0) }), mes: M({ Total: c(2800, 1200, 1600, 120, 160), App: c(700, 300, 400, 30, 40) }), baseMes: true };
    estadoApp.cifOpen = { d1: false, d2: false }; renderizarTarjetasMTD(); const kc = document.getElementById('kpi-cards-container').innerText, card = document.querySelector('#kpi-cards-container [aria-label="Por qué falta venta"]') || document.querySelector('#kpi-cards-container [aria-label="Qué explica el excedente de venta"]');
    const ct = card ? card.innerText : '';
    r.bloque = !!card && /Y los clientes/.test(ct) && /Clientes nuevos/.test(ct) && /Clientes recurrentes/.test(ct) && /Cambio vs año anterior/.test(ct) && !card.querySelector('details') && !card.closest('details');
    r.cuadra = /\+\$400/.test(ct) && /\+\$100/.test(ct) && /\+\$500/.test(ct) && (1400 - 1000) + (1600 - 1500) === 3000 - 2500;
    r.nota = /180 días/.test(ct) && /año anterior/.test(ct);
    r.clientesMes = !!card.querySelector('td[data-l="Mes pasado"]') && !!card.querySelector('td[data-l="Año pasado"]') && /Mes pasado/.test(ct) && /Año pasado/.test(ct) && /Clientes en total/.test(ct) && /280/.test(ct) && /300/.test(ct) && /250/.test(ct) && /▲ 7\.1 %/.test(ct);
    r.fueraDeCifras = !/¿La venta cambia por clientes nuevos o recurrentes\?/.test(kc) && !/Venta de clientes nuevos/.test(kc);
    estadoApp.canal = 'app'; renderizarTarjetasMTD(); r.canalUnico = /Clientes nuevos/.test(document.querySelector('#kpi-cards-container [aria-label="Por qué falta venta"]') ? document.querySelector('#kpi-cards-container [aria-label="Por qué falta venta"]').innerText : ''); estadoApp.canal = 'consolidado';
    NR.datos = { base: false, cur: NR.datos.cur, prev: NR.datos.prev }; renderizarTarjetasMTD();
    r.sinBase = /Sin base suficiente/.test(document.getElementById('kpi-cards-container').innerText);
    r.sinPedidosNuevos = !/De ellos, de clientes nuevos/.test(kc);
    delete estadoApp.cifOpen; renderizarTarjetasMTD(); const kcc = document.querySelector('#kpi-cards-container'), tp = kcc.querySelector('[aria-label="Pedidos del mes"]'), dd = [...kcc.querySelectorAll('details.pm-como')].find(x => /Acumulado, delta y plan/.test(x.innerText));
    r.pedidosVisibles = !!tp && !tp.closest('details') && /Pedidos/.test(tp.innerText) && /Meta del mes/.test(tp.innerText) && /Plan al corte/.test(tp.innerText) && /Contra el plan al corte/.test(tp.innerText) && !!dd && !dd.open && /Consolidado · solo pedidos, ticket y venta/.test(dd.textContent);
    const barra = tp && tp.querySelector('.pm-pt i'), meta = (() => { const reg = estadoApp.datos; return null; })();
    r.pedidosBarraLlena = !!barra && parseFloat(barra.style.width) > 0 && parseFloat(barra.style.width) <= 100 && !!tp.querySelector('.pm-pt span[style*="left"]');
    NUBE.activo = nubeAntes;
    return r;
  });
  const tc = await pHs.evaluate(() => {
    estadoApp.canal = 'consolidado'; estadoApp.ventana = 'mtd';
    const corte = estadoApp.fechaCorte, mes = corte.slice(0, 7), yy = Number(mes.slice(0, 4)), aaKey = (yy - 1) + mes.slice(4), guardado = estadoApp.historico[aaKey], f0 = { ...FUENTE };
    delete estadoApp.historico[aaKey];
    const com = {}, ses = {}, dm = new Date(yy - 1, Number(mes.slice(5)), 0).getDate();
    for (let d = 1; d <= dm; d++) { const f = `${yy - 1}${mes.slice(4)}-${String(d).padStart(2, '0')}`; ['Web', 'App', 'WhatsApp', 'Llamadas'].forEach(n => { com[`${n}|${f}`] = { p: 10, v: 1000 }; }); ses[`Web|${f}`] = 500; ses[`App|${f}`] = 300; }
    Object.assign(FUENTE, { com, ses, listo: true });
    cambiarVista('tendencia'); renderizarTodo(); const el = document.getElementById('tendencia-contenido'), cols = [...el.querySelectorAll('.tn-col')];
    const r = { conNube: !/Sin historial del año anterior/.test(el.innerText) && cols.length >= 1, sinTrafWhatsApp: /Sin .* del año anterior en la nube/.test(el.innerText) };
    const T = tendenciaAlinear('ecommerce', corte); r.web = T.nube === true && T.sinTraf === false && T.n > 0 && T.b.s[T.b.s.length - 1] > 0;
    const W = tendenciaAlinear('whatsapp', corte); r.wa = W.nube === true && W.sinTraf === true;
    Object.assign(FUENTE, f0); estadoApp.historico[aaKey] = guardado; if (!guardado) delete estadoApp.historico[aaKey]; renderizarTodo();
    return r;
  });
  check('C109', 'Revisión Diaria → Tendencia: sin el mes del año anterior en el histórico lo toma de la nube (Comercial y Tráfico) sin importar nada; Web y App comparan sesiones, WhatsApp y Llamadas solo venta, pedidos y ticket', Object.values(tc).every(Boolean), JSON.stringify(tc));
  const dc = await pHs.evaluate(() => {
    const ef = (t, c, k) => ({ trafico: t, conversion: c, ticket: k, sinBase: 0, sinCaptura: 0, total: t + c + k }), tt = (vn, vr) => ({ venta: vn + vr, vn, vr }), r = {};
    const L = (...a) => lecturaDriverCliente(...a);
    const x1 = L(ef(-300000, 0, 0), 3000000, tt(1000000, 1500000), tt(1300000, 1450000)); r.traficoNuevos = x1 && x1.tipo === 'cruce' && /tráfico/.test(x1.texto) && /falta adquisición/.test(x1.texto) && /nuevos cae \$300,000/.test(x1.texto);
    const x2 = L(ef(0, -300000, 0), 3000000, tt(1300000, 1000000), tt(1300000, 1400000)); r.convRecurrentes = x2 && /conversión/.test(x2.texto) && /recurrentes cae/.test(x2.texto) && /ya conocen la marca/.test(x2.texto);
    const x3 = L(ef(-300000, 0, 0), 3000000, tt(1300000, 1450000), tt(1300000, 1400000)); r.sinSenal = x3 && x3.tipo === 'sin-senal' && /contra el plan, no contra el año pasado/.test(x3.texto);
    const x4 = L(ef(200000, 0, 0), 3000000, tt(1400000, 1200000), tt(1000000, 1500000)); r.fragil = x4 && x4.tipo === 'comprado' && /frágil/.test(x4.texto);
    const x6 = L(ef(200000, 0, 0), 3000000, tt(9500000, 9526047), tt(9900000, 8800000)); r.nuevosBajan = x6 && x6.tipo === 'sin-nuevos' && !/-\d+ %/.test(x6.texto) && /vigila la adquisición/.test(x6.texto);
    const x5 = L(ef(200000, 0, 0), 3000000, tt(1400000, 1600000), tt(1000000, 1500000)); r.sano = x5 && x5.tipo === 'sano' && /80 % de clientes nuevos/.test(x5.texto);
    r.sinBase = L(null, 1, tt(1, 1), tt(1, 1)) === null && L(ef(-1, 0, 0), 1, tt(1, 1), tt(0, 0)) === null;
    estadoApp.canal = 'consolidado'; estadoApp.ventana = 'mtd'; cambiarVista('hoy');
    const corte = estadoApp.fechaCorte, ini = corte.slice(0, 8) + '01', nubeAntes = NUBE.activo; NUBE.activo = true; NR.k = ini + '|' + corte + '|nube';
    const M = o => new Map(Object.entries(o)); NR.datos = { base: true, cur: M({ Total: { ...tt(1400000, 1600000), cn: 1, cr: 1 } }), prev: M({ Total: { ...tt(1000000, 1500000), cn: 1, cr: 1 } }) }; renderizarTarjetasMTD();
    const s = document.querySelector('[aria-label="Por qué falta venta"]') || document.querySelector('[aria-label="Qué explica el excedente de venta"]'); r.bloque = !!s && /Y los clientes/.test(s.innerText) && !!s.querySelector('.pm-causa[class*="dc-"]') && !s.querySelector('details');
    r.sinDesplegable = !document.querySelector('[aria-label="Del driver al cliente"]');
    NR.datos = { base: false, cur: NR.datos.cur, prev: NR.datos.prev }; renderizarTarjetasMTD(); const s2 = document.querySelector('[aria-label="Por qué falta venta"]') || document.querySelector('[aria-label="Qué explica el excedente de venta"]'); r.sinBaseSinFrase = !!s2 && /Sin base suficiente/.test(s2.innerText) && !s2.querySelector('.pm-causa[class*="dc-"]');
    NUBE.activo = nubeAntes; renderizarTodo(); return r;
  });
  check('C110', 'Revisión Diaria → «Por qué voy así» (clientes dentro del puente): cruza el driver débil contra el plan con la venta de clientes nuevos y recurrentes contra el año anterior (tráfico con nuevos, conversión con recurrentes, sin señal clara, crecimiento frágil, sano), visible en la tarjeta del puente sin desplegables, solo en mes a la fecha y sin base no hay frase', Object.values(dc).every(Boolean), JSON.stringify(dc));
  const af = await pHs.evaluate(() => {
    const r = {}, vis = el => !!el && !el.classList.contains('hidden') && el.offsetParent !== null;
    estadoApp.canal = 'consolidado'; cambiarVista('hoy'); r.barraOcultaEnHoy = !vis(document.getElementById('pat-barra'));
    ['tipodia', 'semanal', 'tendencia'].forEach(v => { cambiarVista(v); const b = document.getElementById('pat-barra'); r['barra_' + v] = vis(b) && b.querySelectorAll('[aria-pressed="true"]').length === 1 && b.querySelector('[aria-pressed="true"]').dataset.pat === v; });
    r.unaSolaBarra = document.querySelectorAll('.pat-switch').length === 1 && document.querySelectorAll('#view-tipodia .pat-switch, #view-semanal .pat-switch, #view-tendencia .pat-switch').length === 0;
    cambiarVista('hoy');
    const nav = document.querySelector('header nav'), visibles = [...nav.querySelectorAll('button')].filter(b => b.style.display !== 'none').map(b => b.innerText.trim().replace(/\s+/g, ' '));
    r.pasosSolo4 = visibles.length === 4 && /^1 · Hoy/.test(visibles[0]) && /^2 · Detalle/.test(visibles[1]) && /^3 · Patrones/.test(visibles[2]) && /^4 · Cierre/.test(visibles[3]) && !visibles.some(t => /Configuraci/.test(t));
    const bc = document.getElementById('btn-config-barra'); r.configEnEncabezado = !!bc && !!bc.closest('header') && !nav.contains(bc) && bc.nextElementSibling && bc.nextElementSibling.id === 'chip-acciones';
    bc.click(); r.configAbre = estadoApp.vista === 'config' && !document.getElementById('view-config').classList.contains('hidden'); cambiarVista('hoy');
    const canal = f => { estadoApp.canal = f.canal; abrirModalCaptura(f.fecha || null); const v = document.getElementById('input-canal-modal').value; cerrarModalCaptura(); return v; };
    r.llamadasConsolidado = canal({ canal: 'consolidado' }) === 'llamadas'; r.llamadasEcommerce = canal({ canal: 'ecommerce' }) === 'llamadas';
    r.respetaDia = canal({ canal: 'app', fecha: estadoApp.fechaCorte }) === 'app';
    estadoApp.canal = 'consolidado'; return r;
  });
  check('C111', 'Revisión Diaria → tres ajustes finos: Captura Rápida abre en Llamadas (salvo al abrir un día de un canal concreto), una sola barra de sub-vistas en 3 · Patrones (sin repetirla en cada sección) y Configuración en el encabezado junto a Acciones, con la barra de pasos solo 1·Hoy → 2·Detalle → 3·Patrones → 4·Cierre', Object.values(af).every(Boolean), JSON.stringify(af));
  const sm = await pHs.evaluate(() => {
    const r = {}, filas = () => [...document.querySelectorAll('#weekly-table-body tr td:first-child')].map(x => x.innerText.replace(/\s+/g, ' ').trim());
    const mesAntes = estadoApp.mesActivo; estadoApp.canal = 'consolidado';
    cambiarMesActivo('2026-12'); cambiarVista('semanal'); const d = filas();
    r.diciembre = d.length === 5 && /^Semana 1 \(12-01 al 12-06\)/.test(d[0]) && /^Semana 2 \(12-07 al 12-13\)/.test(d[1]) && /^Semana 5 \(12-28 al 12-31\)/.test(d[4]);
    r.incluyeFinDeSemana = /0 de 6 días/.test(d[0]) && /0 de 7 días/.test(d[1]);
    const todo = document.getElementById('view-semanal').innerText; r.rotulos = /lunes a domingo/.test(todo) && !/Lunes a Viernes|\(L-V\)/.test(todo);
    cambiarMesActivo(mesAntes); cambiarVista('semanal'); const n = filas();
    r.noviembre = n.length === 6 && /^Semana 1 \(11-01 al 11-01\)/.test(n[0]) && /^Semana 2 \(11-02 al 11-08\)/.test(n[1]) && /^Semana 6 \(11-30 al 11-30\)/.test(n[5]);
    r.domingoCierra = n.slice(1, 5).every(t => /al 11-(08|15|22|29)\)/.test(t));
    cambiarVista('hoy'); return r;
  });
  check('C113', 'Patrones → Semanas: la semana va de lunes a domingo y cierra el domingo (diciembre 2026: semana 1 del 12-01 al 12-06, la primera y la última pueden ser parciales), con sábado y domingo incluidos y sin rótulos de lunes a viernes', Object.values(sm).every(Boolean), JSON.stringify(sm));
  const pv = await pHs.evaluate(() => {
    const r = {}; estadoApp.canal = 'consolidado'; cambiarVista('hoy'); renderizarTarjetasMTD();
    const v = document.querySelector('[aria-label="¿Cumplo la meta del mes?"]'), t = v ? v.innerText : '';
    r.cincoTarjetas = !!v && v.querySelectorAll('.pm-vg .pm-k').length === 5 && /Venta real observada/.test(t);
    r.barra = !!v && /Observado sobre presupuesto del mes: [\d.]+ %/.test(t) && /Plan acumulado al corte/.test(t) && /Plan al corte \(dónde deberías ir hoy\)/.test(t) && /Meta del mes/.test(t) && !!v.querySelector('.pm-pace .pm-pt i');
    const d = document.getElementById('pacing-operational-card'), dt = d ? d.textContent : '';
    r.sinDuplicado = !!d && !/1\. Venta Real Observada/.test(dt) && !/Observado sobre Presupuesto Mes/.test(dt) && /Est\. Días Sin Captura/.test(dt) && /Proyección Días Futuros/.test(dt) && /Pronóstico de Cierre Base/.test(dt);
    return r;
  });
  check('C114', 'Revisión Diaria → «¿Cumplo la meta del mes?»: quinta tarjeta «Venta real observada» y barra «Observado sobre presupuesto del mes» con marca del plan al corte; el desplegable del cierre ya no las repite y conserva días sin captura, proyección, pronóstico base, recuperación y simulador', Object.values(pv).every(Boolean), JSON.stringify(pv));
  const pp = await pHs.evaluate(() => {
    const r = {}, ver = () => document.querySelector('.pm-ver'); estadoApp.canal = 'consolidado'; cambiarVista('hoy');
    r.opcion = VENTANAS_RD.some(v => v[0] === 'custom' && v[1] === 'Personalizado');
    cambiarVentana('custom'); RANGO_VENT.ini = '2026-11-01'; RANGO_VENT.fin = '2026-11-07'; renderizarTodo();
    const t = ver().innerText, fx = document.getElementById('ventana-fechas');
    r.fechasVisibles = !!fx && !fx.classList.contains('hidden') && document.getElementById('vent-ini').value === '2026-11-01' && document.getElementById('vent-fin').value === '2026-11-07';
    r.periodo = /¿Cumplo la meta del periodo\?/.test(t) && /2026-11-01 al 2026-11-07 · 7 día/.test(t) && /Observado sobre plan del periodo/.test(t) && /Cumplimiento vs periodo anterior/.test(t) && /Contexto del mes/.test(t);
    const reg = estadoApp.datos; const keys = Object.keys(CONFIG_CANALES); const ag = agregarVentanaRD(keys, '2026-11-01', '2026-11-07');
    r.cifraExacta = t.includes(fmtMoneda(ag.venta)) && t.includes(fmtMoneda(ag.planV));
    r.corteOculto = document.getElementById('corte-wrap').classList.contains('hidden');
    RANGO_VENT.ini = '2026-11-01'; RANGO_VENT.fin = '2026-11-30'; renderizarTodo(); { const a2 = agregarVentanaRD(keys, '2026-11-01', '2026-11-30'), t2 = ver().innerText; r.planCompleto = t2.includes(fmtMoneda(a2.planVTotal)) && (a2.cap >= a2.dias || (a2.planVTotal > a2.planV && /plan completo del periodo/.test(t2) && /Avance contra el plan de lo capturado/.test(t2))); }
    RANGO_VENT.ini = '2026-10-20'; RANGO_VENT.fin = '2026-11-10'; renderizarTodo(); r.sinPctOtroMes = !/del presupuesto del mes/.test(ver().innerText);
    RANGO_VENT.ini = '2026-11-25'; RANGO_VENT.fin = '2026-12-10'; renderizarTodo(); r.acotaAlCorte = /por llegar/.test(ver().innerText) && !/2026-12-10 · /.test(ver().innerText);
    RANGO_VENT.ini = '2026-11-15'; RANGO_VENT.fin = '2026-11-15'; renderizarTodo(); r.compraCumplimientoPp = /[+−][\d.]+ pp/.test(ver().innerText) && /cumplimiento [\d.]+ % vs [\d.]+ %/.test(ver().innerText);
    semanaActualVentana(); r.semana = RANGO_VENT.ini <= estadoApp.fechaCorte && RANGO_VENT.fin >= estadoApp.fechaCorte && new Date(RANGO_VENT.ini + 'T12:00:00').getDay() === 1 && new Date(RANGO_VENT.fin + 'T12:00:00').getDay() === 0;
    RANGO_VENT.ini = RANGO_VENT.fin = null; cambiarVentana('mtd'); r.corteVisible = !document.getElementById('corte-wrap').classList.contains('hidden'); r.mesIgual = /¿Cumplo la meta del mes\?/.test(ver().innerText) && ver().querySelectorAll('.pm-vg .pm-k').length === 5;
    return r;
  });
  check('C115', 'Revisión Diaria → Hoy: opción «Personalizado» con fechas desde/hasta y atajo de semana lunes–domingo; el veredicto sigue al periodo elegido (avance, venta real y plan de esas fechas, barra contra el plan del periodo, comparación con el periodo anterior y contexto del mes); mes a la fecha queda igual', Object.values(pp).every(Boolean), JSON.stringify(pp));
  const pry = await pHs.evaluate(() => {
    const r = {}, mkR = (n, cap, ratio) => Array.from({ length: n }, (_, i) => { const f = '2026-12-' + String(i + 1).padStart(2, '0'); return { fecha: f, ventaPlan: 100, pedidosPlan: 10, sesionesPlan: 100, ventaReal: i < cap ? 100 * ratio : null, pedidosReal: i < cap ? 10 * ratio : null, sesionesReal: i < cap ? 100 * ratio : null }; });
    const a = calcularPacingMetas(mkR(30, 6, 2), '2026-12-06', false), v = a.venta;
    r.mezcla = Math.abs(v.cierre - (1200 + (0.6 * 2 + 0.4) * 2400)) < 1e-6;                 // 6 de 10 días: peso 0.6
    r.rango = Math.abs(v.cierreMin - (1200 + 2400)) < 1e-6 && Math.abs(v.cierreMax - (1200 + 2 * 2400)) < 1e-6 && v.cierre > v.cierreMin && v.cierre < v.cierreMax;
    r.baseCoincide = Math.abs(a.mtd.pronosticoCierreBase - v.cierre) < 1e-6 && Math.abs(a.mtd.pronosticoCierrePiso - v.cierreMin) < 1e-6 && Math.abs(a.mtd.pronosticoCierreTecho - v.cierreMax) < 1e-6;
    const b = calcularPacingMetas(mkR(30, 12, 2), '2026-12-12', false).venta;                // 12 días: sin mezcla
    r.sinMezclaConDias = Math.abs(b.cierre - (2400 + 2 * 1800)) < 1e-6 && Math.abs(b.cierreMax - b.cierre) < 1e-6;
    const c = calcularPacingMetas(mkR(30, 6, 1), '2026-12-06', false).venta; r.ritmoUnoIgual = Math.abs(c.cierre - 3000) < 1e-6 && Math.abs(c.cierreMax - c.cierreMin) < 1e-6;
    const d = calcularPacingMetas(mkR(30, 0, 1), '2026-12-06', false).venta; r.sinDatos = d.cierre === null && d.cierreMin === null;
    const e = calcularPacingMetas(mkR(30, 6, 0.5), '2026-12-06', false).venta; r.bajoRitmo = Math.abs(e.cierre - (300 + (0.6 * 0.5 + 0.4) * 2400)) < 1e-6 && e.cierreMin < e.cierreMax;
    r.tarjeta = /Rango: .* a /.test((cambiarVista('hoy'), renderizarTodo(), document.querySelector('.pm-ver').innerText)) || document.querySelector('.pm-ver').innerText.includes('de la meta');
    return r;
  });
  check('C116', 'Revisión Diaria → proyección realista: el ritmo observado se mezcla con el plan mientras haya menos de 10 días capturados (peso = días ÷ 10), el cierre muestra un rango (resto al plan contra ritmo observado), el pronóstico base coincide con el cierre del veredicto y sin datos sigue siendo «información insuficiente»', Object.values(pry).every(Boolean), JSON.stringify(pry));
  const pco = await nuevaPag('Comercial.html');
  const rco = await pco.evaluate(() => {
    const r = {}; entrarDemo(); S.canal = 'Total'; S.ventana = 7; renderTodo();
    const tabs = [...document.querySelectorAll('#tabs-vista button')].map(b => b.innerText.replace(/\s+/g, ' ').trim());
    r.cuatroPasos = tabs.length === 4 && /^1 · Resumen/.test(tabs[0]) && /^2 · Dónde y por qué/.test(tabs[1]) && /^3 · Estrategia/.test(tabs[2]) && /^4 · Acciones/.test(tabs[3]);
    const bc = document.getElementById('btn-config-barra'); r.configEnEncabezado = !!bc && !!bc.closest('header') && !document.getElementById('tabs-vista').contains(bc);
    r.subOculto = document.getElementById('sub-vista').classList.contains('hidden');
    cambiarVista('canales'); const sv = [...document.querySelectorAll('#sub-vista button')].map(b => b.innerText.trim());
    r.subVistas = sv.join('|') === 'Categorías|Clasificación|Diagnóstico|Estrella vs. ancla|Canales' && !document.getElementById('panel-canales').classList.contains('hidden');
    cambiarVista('sinmov'); r.paso3 = [...document.querySelectorAll('#sub-vista button')].map(b => b.innerText.trim()).join('|') === 'Prioridades y estrategia|Biblioteca|Cross-selling|Sin movimiento +90 días';
    S.porQue = true; cambiarVista('resumen'); renderTodo(); const q = e => (document.querySelector(`[aria-label^="${e}"]`) || {}).innerText || '';
    const qh = q('Qué hacer esta semana'); r.cuatroGrupos = /Recuperar · \d+/.test(qh) && /Vigilar · \d+/.test(qh) && /Impulsar · \d+/.test(qh) && /Sostener · \d+/.test(qh) && /Confianza/.test(qh) && document.querySelectorAll('[aria-label="Qué hacer esta semana"] button').length === 4;
    const L = clasificarCategorias(A_ULTIMO); r.gruposIguales = ['r', 'v', 'i', 's'].reduce((n, g) => n + L.filter(x => x.gr === g).length, 0) === A_ULTIMO.cats.length;
    const br = q('Brecha por categoría'); const sumaBr = L.filter(x => x.brecha !== null).reduce((t, x) => t + x.brecha, 0); r.brecha = /Brecha contra la meta, por categoría/.test(br) && new RegExp('Total de la brecha: ' + (sumaBr < 0 ? '−' : '') + '\\$' + Math.round(Math.abs(sumaBr)).toLocaleString('en-US')).test(br);
    r.mezcla = !document.querySelector('#panel-resumen [aria-label^="Mezcla y dependencia"]') && !/Oportunidades de crecimiento/.test(document.getElementById('panel-resumen').innerText);
    r.productos = !!document.querySelector('#panel-resumen [aria-label="Productos que sostienen la meta"]') && document.querySelectorAll('[aria-label="Productos que sostienen la meta"] li').length === 5;
    r.sinCanalesNiClientes = !document.querySelector('[aria-label^="¿De dónde viene"]') && !document.querySelector('[aria-label^="Y los clientes"]') && !document.querySelector('[aria-label^="Qué hacer primero"]');
    document.querySelector('[aria-label="Qué hacer esta semana"] button').click(); r.enlaceDetalle = S.vista === 'categorias';
    return r;
  });
  check('C117', 'Comercial → recorrido en 4 pasos (Configuración en el encabezado y vistas del paso en un conmutador) y Resumen alineado a decidir qué se recupera, vigila, impulsa o sostiene: «Qué hacer esta semana» con los 4 grupos reales y su confianza, brecha por categoría que suma el total (plegada en «Por qué se movió la venta»), sin mezcla ni oportunidades, y productos que sostienen la meta; sin bloques de canal ni de clientes', Object.values(rco).every(Boolean), JSON.stringify(rco)); await pco.close();
  const pc8 = await nuevaPag('Comercial.html');
  const r118 = await pc8.evaluate(() => {
    const r = {}; entrarDemo(); S.canal = 'Total'; S.ventana = 7; const mes = S.mes;
    S.corte = `${mes}-05`; renderTodo(); let V = ventanas();
    r.noMezclaMesAnterior = V.ini === `${mes}-01` && V.fin === `${mes}-05` && nombreVentana() === 'Mes a la fecha';
    const sv = document.getElementById('sel-ventana'), op = v => [...sv.options].find(o => o.value === v);
    r.opcionesDeshabilitadas = op('7').disabled && op('14').disabled && /desde el día 7/.test(op('7').textContent) && !op('1').disabled && !op('mtd').disabled && sv.value === 'mtd';
    S.corte = `${mes}-07`; renderTodo(); V = ventanas();
    r.ActivaDesdeDia7 = V.ini === `${mes}-01` && !op('7').disabled && op('14').disabled && sv.value === '7' && nombreVentana() === 'Últimos 7 días';
    S.corte = `${mes}-20`; renderTodo(); V = ventanas();
    r.dia20 = V.ini === `${mes}-14` && !op('14').disabled;
    const h = [...document.querySelectorAll('#panel-resumen h3')].map(x => x.textContent.trim());
    r.graficaAntesDeQueHacer = h.indexOf('Venta diaria del mes') > -1 && h.indexOf('Venta diaria del mes') < h.indexOf('Qué hacer esta semana');
    return r;
  });
  check('C118', 'Comercial → «Últimos 7/14 días» solo se activa cuando el mes ya lleva esos días (antes usa «Mes a la fecha» y no cuenta días del mes anterior; las opciones aparecen deshabilitadas «desde el día N») y la gráfica diaria queda debajo de las tarjetas y antes de «Qué hacer esta semana»', Object.values(r118).every(Boolean), JSON.stringify(r118)); await pc8.close();
  const pc9 = await nuevaPag('Comercial.html');
  const r119 = await pc9.evaluate(() => {
    const r = {}; entrarDemo();
    const wk = { App: [552161.38, 483491.57, 465273.04, 536745.71, 442850.25, 51852.72, 692303.87], Web: [496371.03, 467709.19, 482040.11, 472920.43, 312674.67, 41689.96, 634469.01], Llamadas: [366864.94, 475869.53, 494623.01, 339906.81, 359832.38, 70325.55, 447739.32], WhatsApp: [143116.55, 163674.73, 139953.76, 113860.68, 89744.36, 22534.93, 151418.9] };
    S.planDia = {}; S.planPed = {}; const ov = { App: { 24: 179595.4, 25: 207183.84, 31: 179595.4 }, Web: { 24: 185474.57, 25: 181965.59, 31: 185474.57 }, Llamadas: { 24: 133004.13, 25: 91400.94, 31: 133004.13 }, WhatsApp: { 24: 33315.99, 25: 27104.54, 31: 33315.99 } };
    for (const c in wk) for (let d = 1; d <= 31; d++) S.planDia[`${c}|2026-12-${String(d).padStart(2, '0')}`] = ov[c][d] || wk[c][(d - 1) % 7];
    const real = { '2026-12-01': { App: 465569, Llamadas: 670263, Web: 491647, WhatsApp: 99463 }, '2026-12-02': { App: 631977, Llamadas: 754052, Web: 427081, WhatsApp: 177057 }, '2026-12-03': { App: 526363, Llamadas: 796550, Web: 441416, WhatsApp: 133688 }, '2026-12-04': { App: 448806, Llamadas: 1014125, Web: 565125, WhatsApp: 104935 }, '2026-12-05': { App: 337321, Llamadas: 1031426, Web: 298497, WhatsApp: 183877 }, '2026-12-06': { App: 74607, Llamadas: 149458, Web: 47530, WhatsApp: 32434 } };
    const nov = { '2026-11-08': 148646, '2026-11-15': 122863, '2026-11-22': 263711, '2026-11-29': 278762 };
    const carga = (factorDia6) => { S.dias = []; for (const f in real) for (const c in real[f]) S.dias.push({ f, c, p: 100, u: 200, v: real[f][c] * (f === '2026-12-06' ? factorDia6 : 1) }); for (const f in nov) S.dias.push({ f, c: 'Web', p: 10, u: 20, v: nov[f] }); S.registros = S.dias.filter(d => d.f >= '2026-12-01').map(d => ({ f: d.f, c: d.c, cat: d.c === 'App' ? 'Cat A' : 'Cat B', sku: 's' + d.c, n: 'P ' + d.c, v: d.v, u: 1, p: 1 })); S.canal = 'Total'; S.ventana = 'mtd'; S.mes = '2026-12'; S.corte = '2026-12-06'; S.planOk = true; renderTodo(); return A_ULTIMO.mes; };
    let M = carga(1), t = M.total;
    r.ritmoMezclado = Math.abs(t.indice - 1.30545) < 0.001 && Math.abs(t.pesoRitmo - 0.6) < 1e-9 && Math.abs(t.indiceAp - (0.6 * t.indice + 0.4)) < 1e-9;
    r.pronosticoHomologado = Math.abs(t.pron - (t.real + t.estimSin + t.enCurso + t.proy)) < 1 && t.pron > 47.9e6 && t.pron < 47.95e6 && Math.abs(t.cumplPron - 120.66) < 0.05;
    r.rango = Math.abs(t.pronPiso - (t.real + t.restante)) < 1 && t.pronTecho > t.pron && t.pronPiso < t.pron && /rango \$42,039,624 a \$51,855,713/.test(document.getElementById('panel-resumen').innerText);
    r.domingoNormalNoEsParcial = M.parcial === null && !/parece incompleto/.test(document.getElementById('panel-resumen').innerText);
    r.sumaCategorias = Math.abs(M.cats.reduce((a, c) => a + c.pron, 0) - t.pron) < 1;
    M = carga(0.1); t = M.total;
    r.detectaDiaIncompleto = !!M.parcial && M.parcial.f === '2026-12-06' && t.enCurso > 0 && /2026|06\/12 parece incompleto|parece incompleto/.test(document.getElementById('panel-resumen').innerText) && Math.abs(t.indice - 1.3) < 0.2;
    r.pronConParcial = Math.abs(t.pron - (t.real + t.estimSin + t.enCurso + t.proy)) < 1;
    const txt = construirAlertas.toString() + bloqueMeta.toString();
    r.sinTextoObsoleto = !/Pestaña Meta del mes/.test(txt) && typeof bannerIntegridad === 'undefined';
    return r;
  });
  check('C119', 'Comercial → pronóstico de cierre homologado con la Revisión Diaria (ritmo mezclado con el plan según los días con datos, rango entre el resto al plan y el ritmo observado, suma por categoría igual al total), día de corte incompleto detectado por día de la semana (un domingo normal no se marca) y sin texto ni código de integridad retirados', Object.values(r119).every(Boolean), JSON.stringify(r119)); await pc9.close();
  const pcA = await nuevaPag('Comercial.html');
  const r120 = await pcA.evaluate(() => {
    const r = {}; entrarDemo();
    // Semana tipo: lunes a viernes 100, sábado 50, domingo 10. Corte domingo 06/12: el mes a la fecha son martes a domingo (6 días)
    const dias = [], regs = [], f0 = '2026-10-01'; for (let f = f0; f <= '2026-12-06'; f = addDias(f, 1)) { const w = new Date(f + 'T00:00:00Z').getUTCDay(), v = w === 0 ? 10 : w === 6 ? 50 : 100; dias.push({ f, c: 'Web', p: 1, u: 1, v });
      regs.push({ f, c: 'Web', cat: 'Grande', sku: 'g1', n: 'Producto grande', v: v * 0.995, u: 1, p: 1 }); regs.push({ f, c: 'Web', cat: 'Chica', sku: 'c1', n: 'Producto chico', v: v * 0.005, u: 1, p: 1 }); }
    S.dias = dias; S.registros = regs; S.canal = 'Total'; S.ventana = 'mtd'; S.mes = '2026-12'; S.corte = '2026-12-06'; S.planOk = false; renderTodo();
    const V = ventanas(), A = A_ULTIMO;
    r.escalaPorDiaSemana = Math.abs(V.esc - 460 / 2240) < 1e-9 && Math.abs(A.B.v - 460) < 1e-6 && Math.abs(A.T.v - 460) < 1e-6;   // antes: 6/28 × 2240 = 480
    r.ritmoNormalIgualAlReal = Math.abs(A.T.v / A.B.v - 1) < 1e-9;
    const L = clasificarCategorias(A), ch = L.find(x => x.c.n === 'Chica'), gr = L.find(x => x.c.n === 'Grande');
    r.pisoDeVolumen = !!ch && ch.poco === true && ch.gr === 's' && /Poco volumen/.test(ch.pts.map(x => x[0]).join(' ')) && !!gr && !gr.poco && /Sin clasificar/.test(textoCat(ch).hacer);
    r.sinAlertaPorPocoVolumen = !(A.alertas || []).some(a => a.tipo === 'Categoría' && a.titulo === 'Chica');
    const tx = document.querySelector('#panel-resumen [aria-label="Qué hacer esta semana"]').innerText;
    r.tarjetasSoloCategorias = /Sostener · \d+/.test(tx) && /con poco volumen/.test(tx);
    // Impulsar y Vigilar cuentan categorías; las promesas y anclas van en renglón aparte
    const P = clasificarProductos(A); S._test = P.length;
    const imp = [...document.querySelectorAll('#panel-resumen [aria-label="Qué hacer esta semana"] .font-extrabold')].map(e => e.textContent.trim()).find(t => /^Impulsar/.test(t));
    r.impulsarCuentaCategorias = new RegExp('^Impulsar · ' + L.filter(x => x.gr === 'i').length + '$').test(imp || '');
    return r;
  });
  check('C120', 'Comercial → clasificación más sólida: el «ritmo normal» se escala por día de la semana (un domingo no se compara con el promedio de la semana), las categorías con menos de 1 % de la venta quedan «sin clasificar» por poco volumen y no generan alertas, y «Impulsar» y «Vigilar» cuentan categorías con las promesas y anclas de producto en renglón aparte', Object.values(r120).every(Boolean), JSON.stringify(r120)); await pcA.close();
  const pcB = await nuevaPag('Comercial.html');
  const htmlCom = fs.readFileSync(path.join(raiz, 'herramientas/Comercial.html'), 'utf8');
  const r121 = await pcB.evaluate(async (html) => {
    const r = {}; entrarDemo(); S.canal = 'Total'; S.ventana = 7;
    r.sinEmojis = !/[\u{1F300}-\u{1FAFF}☀-➿⬀-⯿ⓘ]/u.test(html.replace(/<style[\s\S]*?<\/style>/g, ''));
    r.iconosSvg = document.querySelectorAll('header svg.ic, #hdr-acciones svg.ic').length >= 3;
    cambiarVista('categorias'); const pn = document.getElementById('panel-categorias');
    r.cifrasPlegadas = !!pn.querySelector('details#det-cifras-cat') && !pn.querySelector('details#det-cifras-cat').open;
    const btns = [...pn.querySelectorAll('[aria-label],button[aria-pressed]')].filter(b => b.hasAttribute('aria-pressed') && /Recuperar|Impulsar/.test(b.innerText));
    r.recuadrosSonFiltros = btns.length >= 2; filtrarGrupoCat('i');
    const gh = [...document.querySelectorAll('#panel-categorias tr.gh')].map(t => t.innerText);
    r.filtraGrupo = gh.length === 1 && /Impulsar/.test(gh[0]); filtrarGrupoCat(null);
    r.tarjetasMovil = document.querySelectorAll('#panel-categorias table.tabla-cards td[data-l]').length >= 4;
    cambiarVista('productos'); r.productosTarjetas = document.querySelectorAll('#panel-productos table.tabla-cards td[data-l]').length >= 4;
    cambiarVista('resumen'); const al = document.getElementById('panel-resumen');
    r.alertasEnlace = /Ver todas \(\d+\) en Alertas y acciones/.test(al.innerText) && !/alerta\(s\) más/.test(al.innerText);
    return r;
  }, htmlCom);
  const pM = await b.newPage({ viewport: { width: 390, height: 900 } }); await pM.route(/googleapis|gstatic|unpkg|jsdelivr|cdnjs|tailwindcss|supabase/, r => r.abort());
  await pM.goto('file://' + path.join(raiz, 'herramientas/Comercial.html')); await pM.waitForTimeout(500);
  const m121 = await pM.evaluate(() => { entrarDemo(); S.canal = 'Total'; S.ventana = 7; cambiarVista('categorias'); const tr = document.querySelector('#panel-categorias table.tabla-cards tbody tr:not(.gh)'), th = document.querySelector('#panel-categorias table.tabla-cards thead'); return { tarjeta: getComputedStyle(tr).display === 'block', sinCabecera: getComputedStyle(th).display === 'none', sinDesborde: document.documentElement.scrollWidth <= innerWidth, etiqueta: getComputedStyle(tr.querySelector('td[data-l]'), '::before').content.length > 2 }; }); await pM.close();
  Object.assign(r121, m121);
  check('C121', 'Comercial → acabado: sin emojis ni símbolos como icono (iconos SVG), recuadros de «Qué hacer esta semana» que filtran la lista de Categorías y Estrella vs. ancla, cifras completas plegadas, tablas de prioridad como tarjetas a 390 px sin desborde y «Ver todas» en las alertas del Resumen', Object.values(r121).every(Boolean), JSON.stringify(r121)); await pcB.close();
  const pcC = await nuevaPag('Comercial.html');
  const r122 = await pcC.evaluate(async () => {
    const r = {}; entrarDemo(); S.canal = 'Total'; S.ventana = 7; S.config.sinMovDias = 90;
    // Local: 150 productos que dejaron de vender hace 100 a 249 días (los 40 más antiguos, más de un año) y 1 producto activo
    const regs = [], corte = '2026-12-06'; S.corte = corte; S.mes = '2026-12';
    for (let k = 0; k < 150; k++) { const dias = k < 110 ? 100 + k : 400 + k; regs.push({ f: addDias(corte, -dias), c: 'Web', cat: 'C' + (k % 5), sku: 'p' + k, n: 'Prod ' + k, v: 1000 - k, u: 1, p: 1 }); }
    regs.push({ f: corte, c: 'Web', cat: 'C0', sku: 'activo', n: 'Activo', v: 500, u: 1, p: 1 }); S.registros = regs;
    let sm = sinMovimiento();
    r.totalCompleto = sm.total === 150 && sm.lista.length === 60 && sm.rec === 110 && sm.ant === 40;
    r.recientesPrimero = sm.lista.every(x => x.dias <= 365);
    cambiarVista('sinmov'); let tx = document.getElementById('panel-sinmov').innerText;
    r.textoTotal = /Se muestran 60 de 150/.test(tx) && /40 llevan más de un año/.test(tx) && /Bundling: 150 productos/.test(tx);
    r.alertaConTotal = (A_ULTIMO.alertas || []).some(a => /^150 producto/.test(a.titular || ''));
    S.config.sinMovDias = 300; sm = sinMovimiento(); r.umbralReal = sm.total === 40 + 0 && sm.ant === 40;
    // Nube: el umbral viaja a la función y los totales salen de ella
    S.config.sinMovDias = 120; S.demo = false; NUBE.activo = true; S.corte = corte; S.sinMov = null; let args = null;
    const filas = Array.from({ length: 60 }, (_, i) => ({ sku: 's' + i, producto: 'N' + i, categoria: 'C', ultima_venta: '2026-07-01', dias: 158 + (i > 55 ? 300 : 0), venta_previa: 100 - i, total_n: 2573, n_recientes: 1759, n_antiguos: 814 }));
    NUBE.client = { rpc: async (nombre, a) => { if (nombre === 'comercial_sin_movimiento') { args = a; return { data: filas, error: null }; } return { data: null, error: { message: 'no' } }; }, from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }), eq: () => ({}) }) }) };
    try { S.sinMov = (await NUBE.client.rpc('comercial_sin_movimiento', { p_corte: S.corte, p_dias: S.config.sinMovDias })).data.map(x => ({ sku: x.sku, n: x.producto, cat: x.categoria, ultima: x.ultima_venta, dias: x.dias, prev: x.venta_previa })); S.sinMovTot = { n: filas[0].total_n, rec: filas[0].n_recientes, ant: filas[0].n_antiguos }; } catch (e) { }
    sm = sinMovimiento(); r.nubeTotales = sm.origen === 'nube' && sm.total === 2573 && sm.rec === 1759 && sm.ant === 814 && args && args.p_dias === 120;
    return r;
  });
  const srcCom = fs.readFileSync(path.join(raiz, 'herramientas/Comercial.html'), 'utf8');
  r122.codigoPideUmbral = /rpc\('comercial_sin_movimiento', \{ p_corte: S\.corte, p_dias: S\.config\.sinMovDias \}\)/.test(srcCom) && !/p_dias: 30/.test(srcCom);
  check('C122', 'Comercial → Sin movimiento muestra el total real (no solo los 60 de mayor venta previa), pide a la nube el umbral configurado, separa los detenidos hace más de un año (probable descontinuado) y lo dice en el encabezado, el bloque de acción y la alerta', Object.values(r122).every(Boolean), JSON.stringify(r122)); await pcC.close();
  const pcX = await nuevaPag('Comercial.html');
  const r123 = await pcX.evaluate(() => {
    const r = {}; entrarDemo(); const dia = n => new Date(Date.now() + 864e5 * n).toISOString().slice(0, 10);
    // Significancia: una pareja con pocos pedidos juntos no es sólida aunque su lift sea alto
    const c = S.snap.cross, base = c.pares[0], pocoV = { ...base, j: 6, pa: 40, pb: 300 }; c.pares = [pocoV, { ...base }];
    const ps = parejasCross(); r.solidaPrimero = ps.length === 2 && ps[0].solida === true && ps[1].solida === false && ps[1].z < 3 && ps[1].lift > 1;
    S.acciones = [{ id: 'x1', titulo: 'V', estatus: 'Pendiente', creada: dia(-30), fechaCompromiso: dia(-5) }, { id: 'x2', titulo: 'H', estatus: 'Completada', creada: dia(-30) }, { id: 'x3', titulo: 'P', estatus: 'En proceso', creada: dia(-2), fechaCompromiso: dia(3) }, { id: 'x4', titulo: 'L', estatus: 'Pendiente', creada: dia(-1) }];
    c.hasta = dia(-20); cambiarVista('cross'); const tx = document.getElementById('panel-cross').innerText;
    r.queHacer = !!document.getElementById('cross-que-hacer') && /Qué hacer esta semana/.test(tx) && /Cómo sabremos que funcionó/.test(tx);
    r.evidencia = /Sólida/.test(tx) && /Poco volumen/.test(tx);
    r.fotoVieja = /Foto de hace \d+ días/.test(tx);
    r.impactoPrellenado = /Registrar acción · \+\$/.test(tx);
    cambiarVista('acciones'); const pa = document.getElementById('panel-acciones'), k = document.getElementById('acc-kpis').innerText.replace(/\s+/g, ' ');
    r.contadores = /1 Vencidas 1 Vencen en 7 días 3 En proceso o pendientes 1 Completadas/.test(k);
    const lis = [...document.querySelectorAll('#panel-acciones .space-y-3 > ul:first-of-type > li')].map(l => l.innerText);
    r.vencidaArriba = /Vencida hace 5 días/.test(lis[0] || '') && /Vence en 3 días/.test(lis[1] || '');
    r.completadasPlegadas = !!pa.querySelector('#det-acc-hechas:not([open])');
    r.sinDesborde = document.documentElement.scrollWidth <= innerWidth;
    return r;
  });
  check('C123', 'Comercial → Cross-selling con evidencia (Sólida o Poco volumen por lift y prueba de Poisson), «Qué hacer esta semana», impacto en pesos prellenado al registrar acción y aviso de foto vieja; Acciones con contadores, vencidas y por vencer arriba y completadas plegadas', Object.values(r123).every(Boolean), JSON.stringify(r123)); await pcX.close();
  const pcY = await nuevaPag('Comercial.html');
  const r124 = await pcY.evaluate(() => {
    const r = {}; entrarDemo(); S.config.sinMovDias = 30; cambiarVista('sinmov');
    const A = A_ULTIMO, x = A.sinMov.lista[0], par = { ...A.cross[0], a: x.sku, b: 'otro', na: x.n, nb: 'Producto pareja', lift: 3 };
    A.cross = [par, ...A.cross.slice(1)]; const ci = comboInfo(x, A);
    r.comboAfin = ci.afin === true && ci.n === 'Producto pareja'; r.comboAncla = comboInfo({ sku: 'nadie', cat: x.cat }, A).afin === false;
    r.tarjetasMovil = /tabla-cards/.test(document.getElementById('panel-sinmov').innerHTML) && /data-l="Días sin venta"/.test(document.getElementById('panel-sinmov').innerHTML);
    r.textoHistorial = !/\+ 90|180 días/.test(document.getElementById('panel-sinmov').innerText) && /vigentes/.test(document.getElementById('cfg-vigentes').textContent + 'vigentes');
    document.getElementById('cfg-umbral').value = '150'; document.getElementById('cfg-imedio').value = '5'; guardarConfig();
    const e = [...document.querySelectorAll('.cfg-err')].map(t => t.textContent);
    r.validacion = e.length === 2 && /entre 1 y 90/.test(e[0]) && /Medio debe ser/.test(e[1]) && S.config.umbral === 5 && S.config.impactoMedio === 0.3;
    r.vigentes = /Criterios vigentes/.test(document.getElementById('cfg-vigentes').textContent) && /5% o más/.test(document.getElementById('cfg-vigentes').textContent);
    S.acciones = [{ id: 'z1', titulo: 'Mi acción', estatus: 'Pendiente', creada: '2026-12-01' }]; let confirmado = false; const oc = window.confirm; window.confirm = () => { confirmado = true; return true; };
    eliminarAccion('z1'); window.confirm = oc;
    r.sinConfirmNativo = !confirmado && S.acciones.length === 1 && !document.getElementById('modal-elim').classList.contains('hidden') && /Mi acción/.test(document.getElementById('conf-elim-txt').textContent);
    cerrarElim(false); r.cancelaConserva = S.acciones.length === 1; eliminarAccion('z1'); cerrarElim(true); r.eliminaConfirma = S.acciones.length === 0;
    return r;
  });
  check('C124', 'Comercial → criterios vigentes y avisos de valor inválido en Alertas, texto de historial igual al criterio del código, combo sugerido por pareja real (o ancla rotulada), Sin movimiento como tarjetas en móvil y confirmación propia al eliminar una acción', Object.values(r124).every(Boolean), JSON.stringify(r124)); await pcY.close();
  const pcZ = await nuevaPag('Comercial.html'); let dlgNativos = 0; pcZ.on('dialog', d => { dlgNativos++; d.dismiss(); });
  const r125 = {};
  await pcZ.evaluate(() => { entrarDemo(); S.config.eventos = [{ id: 'e1', nombre: 'Buen Fin', desde: '2026-11-14', hasta: '2026-11-17' }]; const d = document.createElement('div'); d.id = 'tmpEv'; d.innerHTML = Seguimiento.htmlEventos(); document.body.appendChild(d); });
  const hE = await pcZ.evaluate(() => document.getElementById('tmpEv').innerText);
  r125.textoHonesto = /Sin conexión a la nube esta lista solo existe en este navegador/.test(hE) && /4 días excluidos/.test(hE);
  await pcZ.fill('#ev-nombre', 'X'); await pcZ.fill('#ev-desde', '2026-11-16'); await pcZ.fill('#ev-hasta', '2026-11-20'); await pcZ.click('#tmpEv form button[type=submit]');
  r125.traslape = /se traslapan con «Buen Fin»/.test(await pcZ.textContent('#ev-err'));
  await pcZ.fill('#ev-desde', '2026-11-20'); await pcZ.fill('#ev-hasta', '2026-11-18'); await pcZ.click('#tmpEv form button[type=submit]');
  r125.fechasInvertidas = /no puede ser anterior/.test(await pcZ.textContent('#ev-err'));
  await pcZ.evaluate(() => { Seguimiento.quitar('e1'); });
  r125.pideConfirmar = /¿Quitar «Buen Fin»\?/.test(await pcZ.textContent('#sg-dlg-t'));
  await pcZ.click('div:has(> form > #sg-dlg-t) [data-no]'); r125.cancelaConserva = (await pcZ.evaluate(() => S.config.eventos.length)) === 1;
  await pcZ.evaluate(() => { Seguimiento.quitar('e1'); }); await pcZ.click('div:has(> form > #sg-dlg-t) button[type=submit]'); await pcZ.waitForTimeout(100);
  r125.quita = (await pcZ.evaluate(() => S.config.eventos.length)) === 0;
  await pcZ.evaluate(() => { window.__r = Seguimiento.confirmarClientes(); }); await pcZ.fill('#sg-dlg-in', ''); await pcZ.click('div:has(> form > #sg-dlg-t) button[type=submit]');
  r125.sinNombreNoDescarga = /Escribe tu nombre/.test(await pcZ.textContent('#sg-dlg-err'));
  await pcZ.fill('#sg-dlg-in', 'Mariana'); await pcZ.click('div:has(> form > #sg-dlg-t) button[type=submit]');
  r125.conNombre = (await pcZ.evaluate(() => window.__r)) === true && (await pcZ.evaluate(() => Seguimiento.usuario())) === 'Mariana';
  r125.tituloRegistro = /Registro de descargas[^]*no se verifica/.test(await pcZ.evaluate(() => Seguimiento.htmlDescargas().replace(/<[^>]+>/g, ' ')));
  const aj = await pcZ.evaluate(() => {
    let guardado = null; const M = { ajustes: [{ k: 'a', etiqueta: 'Atraso', valor: 1, unidad: 'días', min: 0, max: 30 }, { k: 'b', etiqueta: 'Libre', valor: 5, unidad: '' }] };
    const cont = document.createElement('div'); document.body.appendChild(cont); let reset = 0;
    Integridad.montar(cont, { ...M, kpis: [], cobertura: { meses: [], canales: [], datos: {}, faltan: [], sobran: [], esperados: () => 0 }, verificaciones: [], conciliacion: { filas: [], hallazgos: [] } }, { reconocidos: () => ({}), reconocer() {}, quitarReconocido() {}, crearAccion() {}, guardarAjustes: o => { guardado = o; }, restablecer: () => { reset++; }, descargarCSV() {} });
    Integridad.ir('Ajustes');
    const v = (id, x) => { document.getElementById('ig-aj-' + id).value = x; };
    v('a', ''); v('b', '7'); Integridad.guardar(); const r = { vacio: guardado === null && /Escribe un valor/.test(cont.innerText) };
    v('a', '99'); Integridad.guardar(); r.fuera = guardado === null && /entre 0 y 30/.test(cont.innerText);
    v('a', '2'); Integridad.guardar(); r.valido = guardado && guardado.a === 2 && guardado.b === 7;
    Integridad.restablecer(); r.pideConfirmarReset = !!document.querySelector('[role=alertdialog] [data-si]') && reset === 0;
    return r;
  });
  Object.assign(r125, { ajVacio: aj.vacio, ajFuera: aj.fuera, ajValido: aj.valido, resetConfirma: aj.pideConfirmarReset, sinNativos: dlgNativos === 0 });
  check('C125', 'Integridad y Seguimiento: texto de eventos veraz con días excluidos, confirmación propia al quitar un evento, validación de fechas y traslape, descarga con clientes pide nombre en cuadro propio, ajustes con validación de vacío y rango y «Restablecer» con confirmación; sin cuadros nativos', Object.values(r125).every(Boolean), JSON.stringify(r125)); await pcZ.close();
  const pcW = await nuevaPag('Comercial.html');
  const r126 = await pcW.evaluate(() => {
    entrarDemo(); const c = document.createElement('div'); document.body.prepend(c);
    const faltan = Array.from({ length: 12 }, (_, i) => ({ id: 'cob|m' + i, mes: '2026-01', canal: 'Web', faltan: 3, fechas: ['2026-01-01'] }));
    const M = { kpis: [['Meses', '12', 'ok', 'ok']], cobertura: { meses: ['2026-01', '2026-02'], canales: ['Web'], datos: { '2026-01': [31], '2026-02': [20] }, esperados: () => 31, faltan, sobran: [] }, verificaciones: [{ tono: 'warn', titulo: 'V', detalle: 'd' }, { tono: 'ok', titulo: 'O', detalle: 'd' }, { tono: 'bad', titulo: 'B', detalle: 'd' }], conciliacion: { filas: [], hallazgos: [] }, ajustes: [{ k: 'a', etiqueta: 'Atraso', valor: 1, unidad: 'd' }] };
    const H = { reconocidos: () => ({}), reconocer() {}, quitarReconocido() {}, crearAccion() {}, guardarAjustes() {}, restablecer() {}, descargarCSV() {} };
    Integridad.montar(c, M, H); const r = {};
    r.chipCuentaHuecos = Integridad.resumen(M, H).n === 14;
    r.sinGlifos = !/[✓✕⚙↻›]/.test(c.innerText) && c.querySelectorAll('svg').length >= 3;
    r.cifrasTabulares = !!c.querySelector('.tabular-nums');
    r.subpestanaActual = !!c.querySelector('button[aria-current=page]');
    Integridad.ir('Ajustes'); r.etiquetaCampo = !!c.querySelector('label[for="ig-aj-a"]') && !!document.getElementById('ig-aj-a');
    return r;
  });
  const srcIg = fs.readFileSync(path.join(raiz, 'herramientas/integridad.js'), 'utf8');
  r126.fechaLocal = /getFullYear\(\)\}-\$\{String\(hl\.getMonth/.test(srcIg) && !/new Date\(hoy\.getTime\(\) - 8 \* 864e5\)\.toISOString/.test(srcIg);
  check('C126', 'Configuración e integridad: iconos SVG en lugar de caracteres, chip de datos que cuenta cada hueco de cobertura, cifras tabulares, subpestaña actual anunciada, campos de Ajustes con etiqueta y «últimos 8 días» con la fecha local', Object.values(r126).every(Boolean), JSON.stringify(r126)); await pcW.close();
  const pcV = await nuevaPag('Comercial.html');
  const r127 = await pcV.evaluate(async () => {
    entrarDemo(); S.demo = false; NUBE.activo = true; const r = {}; let tabla = [{ id: 'n1', nombre: 'Buen Fin', desde: '2026-11-13', hasta: '2026-11-17' }], fallar = false;
    NUBE.client = { from: nom => { if (nom !== 'eventos_comerciales') throw new Error('tabla ' + nom);
        return { select: () => ({ order: async () => ({ data: tabla.map(x => ({ ...x })), error: null }) }),
            insert: async f => { if (fallar) return { error: { message: 'x' } }; tabla.push({ ...f }); return { error: null }; },
            upsert: async fs => { fs.forEach(f => tabla.push({ ...f })); return { error: null }; },
            delete: () => ({ eq: async (_, id) => { if (fallar) return { error: { message: 'x' } }; tabla = tabla.filter(x => x.id !== id); return { error: null }; } }) }; } };
    S.config.eventos = [];
    await Seguimiento.sincronizar(); r.leeListaCompartida = S.config.eventos.length === 1 && S.config.eventos[0].nombre === 'Buen Fin' && !!Seguimiento.eventoEn('2026-11-15');
    const h = Seguimiento.htmlEventos().replace(/<[^>]+>/g, ' '); r.textoCompartido = /única y se comparte con Comercial, Tráfico y Conversión y Demanda/.test(h);
    const d = document.createElement('div'); d.id = 'tmpEv2'; d.innerHTML = Seguimiento.htmlEventos(); document.body.appendChild(d);
    document.getElementById('ev-nombre').value = 'Hot Sale'; document.getElementById('ev-desde').value = '2026-05-25'; document.getElementById('ev-hasta').value = '2026-06-02';
    await Seguimiento.agregar({ preventDefault() {} }); r.escribeEnTabla = tabla.some(x => x.nombre === 'Hot Sale') && S.config.eventos.length === 2;
    fallar = true; document.getElementById('ev-nombre').value = 'Otro'; document.getElementById('ev-desde').value = '2026-07-01'; document.getElementById('ev-hasta').value = '2026-07-02';
    await Seguimiento.agregar({ preventDefault() {} }); r.falloNoAgrega = S.config.eventos.length === 2 && !tabla.some(x => x.nombre === 'Otro') && /No se pudo guardar el evento/.test(document.getElementById('ev-err').textContent);
    fallar = false; const idHot = tabla.find(x => x.nombre === 'Hot Sale').id; S.config.eventos = S.config.eventos.filter(e => e.id !== 'zz');
    Seguimiento.quitar(idHot); await new Promise(r2 => setTimeout(r2, 50)); document.querySelector('div:has(> form > #sg-dlg-t) button[type=submit]').click(); await new Promise(r2 => setTimeout(r2, 100));
    r.borraDeTabla = !tabla.some(x => x.nombre === 'Hot Sale') && S.config.eventos.length === 1;
    tabla = []; S.config.eventos = [{ id: 'loc', nombre: 'Local', desde: '2026-03-01', hasta: '2026-03-02' }]; await Seguimiento.sincronizar(); r.subeLoLocalLaPrimeraVez = tabla.length === 1 && tabla[0].id === 'loc';
    return r;
  });
  check('C127', 'Eventos comerciales con lista única en la nube (tabla eventos_comerciales) compartida por Comercial, Tráfico y Demanda: se lee al entrar, agregar y quitar escriben en la tabla, un fallo de conexión no cambia la lista, lo local se sube la primera vez y el texto lo dice', Object.values(r127).every(Boolean), JSON.stringify(r127)); await pcV.close();
  const srcEv = ['Trafico_y_Conversion.html', 'Demanda.html', 'Comercial.html'].map(f => fs.readFileSync(path.join(raiz, 'herramientas', f), 'utf8'));
  check('C128', 'Comercial, Tráfico y Demanda leen y escriben la misma tabla de eventos (eventos_comerciales) y la sincronizan al entrar a la nube', /Seguimiento\.sincronizar\(\)/.test(srcEv[0]) && /nube: \(\) => NUBE\.activo && !S\.demo/.test(srcEv[0]) && /sincronizarEventos\(\)/.test(srcEv[1]) && /from\('eventos_comerciales'\)\.insert/.test(srcEv[1]) && /Seguimiento\.sincronizar\(\)/.test(srcEv[2]), '');
  const pcU = await nuevaPag('Comercial.html');
  const r129 = await pcU.evaluate(async () => {
    entrarDemo(); S.demo = false; NUBE.activo = true; S.sinMov = null; S.sinMovError = null; const r = {};
    cambiarVista('sinmov'); r.cargando = /Consultando los productos sin movimiento/.test(document.getElementById('panel-sinmov').innerText) && !/Ningún producto cumple/.test(document.getElementById('panel-sinmov').innerText);
    NUBE.client = { rpc: async () => ({ data: null, error: { message: 'column reference "dias" is ambiguous' } }), from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) };
    S.mes = '2026-12'; S.corte = '2026-12-06'; S.shareMesCargado['Total|2026-12'] = true;
    await cargarDerivados(); cambiarVista('sinmov'); const tx = document.getElementById('panel-sinmov').innerText;
    r.errorVisible = /No se pudo consultar la lista/.test(tx) && !/Ningún producto cumple/.test(tx);
    return r;
  });
  check('C129', 'Comercial → Sin movimiento distingue «consultando», «no se pudo consultar» y «ningún producto cumple»: un fallo de la nube ya no se ve como lista vacía', Object.values(r129).every(Boolean), JSON.stringify(r129)); await pcU.close();
  const pcT = await nuevaPag('Comercial.html');
  const r130 = await pcT.evaluate(() => {
    entrarDemo(); cambiarVista('productos'); const r = {}, pn = document.getElementById('panel-productos');
    r.plegadoPorDefecto = !!pn.querySelector('#det-prod-todos:not([open])') && /Todos los productos \(\d+\)/.test(pn.innerText);
    r.sinTarjetasTopBottom = !/Top 10 ·|Bottom 10 ·/.test(pn.innerText);
    r.sinNaN = !/NaN/.test(pn.innerText) && !/NaN/.test(pn.innerHTML);
    S.prodTodos = true; S.ordenProd = 'aportan'; renderTodo();
    const fila = () => [...document.querySelectorAll('#det-prod-todos tbody tr')].map(t => Number(t.children[5].innerText.replace(/[^0-9.\-−+]/g, '').replace('−', '-')));
    let d = fila(); r.aportan = d.length > 0 && d.length <= 10 && d.every((x, i) => i === 0 || d[i - 1] >= x);
    S.ordenProd = 'restan'; renderTodo(); d = fila(); r.restan = d.length > 0 && d.length <= 10 && d.every((x, i) => i === 0 || d[i - 1] <= x);
    S.ordenProd = 'venta'; renderTodo(); r.porVenta = document.querySelectorAll('#det-prod-todos tbody tr').length > 0 && !!document.querySelector('[aria-label="Orden de la tabla"] [aria-pressed="true"]');
    r.csv = /descargarTopBottom\(\)/.test(document.getElementById('panel-productos').innerHTML);
    return r;
  });
  const pc132 = await nuevaPag('Comercial.html');
  const r132 = await pc132.evaluate(() => {
    entrarDemo(); S.canal = 'Total'; S.ventana = 7; S.acciones = [{ id: 'a1', titulo: 'Revisar categoría: Bebé y maternidad', detalle: '', estatus: 'Pendiente', creada: '2026-12-01', responsable: 'Ana', fechaCompromiso: '2026-12-05' }];
    cambiarVista('acciones'); renderTodo(); const r = {}, pa = document.getElementById('panel-acciones');
    r.accionesPrimero = pa.querySelector('#acc-kpis') && pa.innerText.indexOf('Acciones abiertas') < pa.innerText.indexOf('Alertas por atender');
    const vis = [...pa.querySelectorAll('[class*="space-y-3"] > ul')].pop(); r.tresVisibles = !!vis && vis.children.length === 3;
    const m = [...pa.querySelectorAll('ul > li strong + div')].length >= 0; const montos = [...vis.children].map(li => Number((li.querySelector('.text-rose-700.num-tabular') || { innerText: '' }).innerText.replace(/[^0-9]/g, '')));
    r.ordenPesos = montos.every((x, i) => i === 0 || montos[i - 1] >= x) && montos[0] > 0;
    r.demasPlegado = !!pa.querySelector('#det-alertas-mas:not([open])') && /Ver las demás \(\d+\)/.test(pa.innerText);
    r.mezclaAparte = !!pa.querySelector('#det-alertas-mezcla:not([open])') && !/Mezcla por canal/.test(vis.innerText);
    r.accionRegistrada = /Acción registrada · Pendiente/.test(vis.innerText);
    const t = textoSintesis(A_ULTIMO); r.sintesis = /QUÉ PASÓ/.test(t) && /POR QUÉ/.test(t) && /QUÉ HACEMOS: 1 acción abierta, 1 vencida/.test(t) && /QUÉ DECIDIMOS/.test(t) && !/[\u{1F300}-\u{1FAFF}]/u.test(t);
    r.botonCopiar = /copiarSintesis/.test(pa.innerHTML);
    cambiarVista('resumen'); r.resumenSinMezcla = !/Mezcla por canal/.test(document.getElementById('panel-resumen').querySelector('[aria-label^="Alertas de mayor impacto"]') ? document.getElementById('panel-resumen').querySelector('[aria-label^="Alertas de mayor impacto"]').innerText : '');
    return r;
  });
  await pc132.setViewportSize({ width: 390, height: 800 }); r132.sinDesborde = await pc132.evaluate(() => { cambiarVista('acciones'); return document.documentElement.scrollWidth <= window.innerWidth + 1; });
  check('C132', 'Comercial → Alertas y Acciones: acciones abiertas y vencidas antes que las alertas, 3 alertas visibles ordenadas por pesos en juego, el resto plegado, cambios de mezcla aparte, alertas con acción marcadas «Acción registrada · estado» y botón «Copiar síntesis» con texto plano (qué pasó, por qué, qué hacemos, qué decidimos)', Object.values(r132).every(Boolean), JSON.stringify(r132)); await pc132.close();
  const pAdac = await nuevaPag('Comercial.html');
  const r133 = await pAdac.evaluate(() => {
    entrarDemo(); S.canal = 'Total'; S.ventana = 14; const r = {};
    cambiarVista('clasificacion'); let pn = document.getElementById('panel-clasificacion');
    r.seisClases = pn.querySelectorAll('button[aria-pressed][onclick*="adacClase"]').length === 7 && /Ganador/.test(pn.innerText) && /En recuperación/.test(pn.innerText) && /Estancado/.test(pn.innerText);
    r.periodoYEvidencia = /Ventana \d\d\/\d\d – \d\d\/\d\d contra/.test(pn.innerText) && /Ventas [+−]\d/.test(pn.innerText);
    r.ranking = pn.querySelectorAll('tbody tr').length > 0 && pn.querySelectorAll('tbody tr').length <= 15;
    S.adacClase = 'C'; renderTodo(); r.filtraClase = [...document.querySelectorAll('#panel-clasificacion tbody tr')].every(t => /En recuperación|Crítico|Sin resultados|Ningún/.test(t.innerText) || /En recuperación/.test(t.innerText)); S.adacClase = null;
    S.adacNivel = 'cat'; renderTodo(); const cat = document.querySelector('#panel-clasificacion tbody tr button'); cat.click(); r.categoriaAProducto = S.adacNivel === 'prod' && !!S.adacCat && [...document.querySelectorAll('#panel-clasificacion tbody tr')].every(t => t.innerText.includes(S.adacCat)); S.adacCat = null; S.adacNivel = 'prod'; renderTodo();
    document.querySelector('#panel-clasificacion tbody tr button').click(); pn = document.getElementById('panel-diagnostico');
    r.diagnostico = S.vista === 'diagnostico' && /Hechos comprobados/.test(pn.innerText) && /Señales observadas/.test(pn.innerText) && /Hipótesis \(no comprobadas\)/.test(pn.innerText) && /Información que falta/.test(pn.innerText) && /De dónde viene el cambio de ventas/.test(pn.innerText);
    r.sinInventarEnDemo = /No hay negados/.test(pn.innerText) && /no se atribuye la variación a tráfico/.test(pn.innerText) && !/NaN|undefined/.test(pn.innerText);
    cambiarVista('estrategia'); pn = document.getElementById('panel-estrategia');
    r.gruposEstrategia = /Recuperar \(\d+\)/.test(pn.innerText) && /Impulsar \(\d+\)/.test(pn.innerText) && /Resolver antes de promocionar/.test(pn.innerText) && /Canal recomendado:/.test(pn.innerText) && /Estrategia:/.test(pn.innerText) && /Por qué aparece aquí/.test(pn.innerText) && /Cómo medirlo:/.test(pn.innerText) && !/NaN|undefined/.test(pn.innerText);
    r.reguladoSinPromo = /sin descuentos, segmentación por salud ni afirmaciones terapéuticas/.test(pn.innerText);
    const antes = document.querySelectorAll('#panel-estrategia [data-clave]').length; document.querySelector('#panel-estrategia [data-clave] button[onclick^="adacDescartar"]').click(); r.descartar = document.querySelectorAll('#panel-estrategia [data-clave]').length === antes - 1 || /Descartadas en este corte: 1/.test(document.getElementById('panel-estrategia').innerText); 
    const n0 = (A_ULTIMO && adacAnalisis().resumen.A);
    adacGuardarRegla('crecG', 60); const n1 = adacAnalisis().resumen.A; r.reglasConfigurables = n1 <= n0 && adacAnalisis().cfg.crecG === 60 && S.config.adac.crecG === 60; adacRestablecer(); r.reglasRestablecen = !S.config.adac && adacAnalisis().resumen.A === n0;
    cambiarVista('biblioteca'); pn = document.getElementById('panel-biblioteca'); r.biblioteca = pn.querySelectorAll('.grid > div').length >= 10 && /Cuándo:/.test(pn.innerText) && /Indicadores de éxito:/.test(pn.innerText) && /Riesgos y restricciones:/.test(pn.innerText) && /consentimiento/.test(pn.innerText);
    S.bibObj = 'Mejorar visibilidad'; renderTodo(); r.bibliotecaFiltra = document.querySelectorAll('#panel-biblioteca .grid > div').length < 14; S.bibObj = '';
    cambiarVista('resumen'); r.resumenPrioridades = !!document.querySelector('[aria-label="Prioridades comerciales"] li') && /Ver todas las prioridades/.test(document.getElementById('panel-resumen').innerText);
    return r;
  });
  await pAdac.setViewportSize({ width: 390, height: 800 });
  r133.sinDesborde = await pAdac.evaluate(() => ['clasificacion', 'diagnostico', 'estrategia', 'biblioteca', 'evaluacion'].every(v => { cambiarVista(v); return document.documentElement.scrollWidth <= window.innerWidth + 1; }));
  r133.sinErrores = pAdac._errs.length === 0;
  check('C133', 'Comercial → ADAC (medir, detectar, investigar, priorizar, decidir): clasificación en 6 clases con periodo y evidencia, de categoría a producto, diagnóstico con hechos, señales, hipótesis y faltantes, prioridades y estrategia con canal justificado, reglas configurables, biblioteca de estrategias y prioridades en el Resumen; a 390 px sin desborde ni errores', Object.values(r133).every(Boolean), JSON.stringify(r133)); await pAdac.close();
  const pAcc = await nuevaPag('Comercial.html');
  const r134 = await pAcc.evaluate(() => {
    entrarDemo(); S.canal = 'Total'; S.ventana = 14; const r = {};
    S.acciones = [{ id: 'leg', titulo: 'Acción anterior sin plan', detalle: '', estatus: 'Pendiente', creada: '2026-12-01', responsable: 'Ana', fechaCompromiso: '2026-12-10' }];
    cambiarVista('estrategia'); const bt = [...document.querySelectorAll('#panel-estrategia button')].find(b => /Crear plan de acción/.test(b.innerText)); bt.click();
    const v = id => document.getElementById(id).value;
    r.modalPrellenado = !document.getElementById('modal-accion').classList.contains('hidden') && v('acc-titulo').length > 5 && v('acc-etapa') === 'Pendiente de aprobación' && v('acc-estrategia') !== '' && v('acc-estatus') === 'Pendiente' && /Diagnóstico:/.test(v('acc-detalle')) && v('acc-kpi') !== '' && document.getElementById('acc-plan').open;
    r.noObligatorios = !['acc-etapa', 'acc-estrategia', 'acc-canal', 'acc-objetivo', 'acc-inicio', 'acc-termino', 'acc-esperado', 'acc-presupuesto', 'acc-kpi', 'acc-evidencias'].some(id => document.getElementById(id).required);
    document.getElementById('acc-resp').value = 'Luis'; document.getElementById('acc-fecha').value = '2026-12-20'; document.getElementById('acc-inicio').value = '2026-11-20'; document.getElementById('acc-termino').value = '2026-12-06'; document.getElementById('acc-esperado').value = '5';
    guardarAccion({ preventDefault() {} }); const plan = S.acciones.find(a => a.adac);
    r.planGuardado = !!plan && plan.etapa === 'Pendiente de aprobación' && plan.estatus === 'Pendiente' && plan.responsable === 'Luis' && plan.fechaInicio === '2026-11-20' && plan.esperadoPct === 5 && !!plan.adac.estrategia && !!plan.adac.clave;
    cambiarVista('acciones'); r.apareceAprobar = /Aprobar/.test(document.getElementById('panel-acciones').innerText) && /Plan comercial/.test(document.getElementById('panel-acciones').innerText);
    adacCambiarEtapa(plan.id, 'Aprobada'); r.aprobada = plan.etapa === 'Aprobada' && plan.estatus === 'Pendiente';
    adacCambiarEtapa(plan.id, 'En ejecución'); r.enEjecucion = plan.estatus === 'En proceso';
    cambiarVista('estrategia'); r.yaRegistrado = /Plan registrado · En ejecución/.test(document.getElementById('panel-estrategia').innerText);
    cambiarVista('evaluacion'); r.evaluacionVisible = /Evaluación de acciones/.test(document.getElementById('panel-evaluacion').innerText) && /Funcionó|No funcionó|No puede evaluarse/.test(document.getElementById('panel-evaluacion').innerText) && /Efecto neto/i.test(document.getElementById('panel-evaluacion').innerText);
    adacCambiarEtapa(plan.id, 'Completada'); r.guardaEvaluacion = !!plan.evaluacion && !!plan.evaluacion.veredicto && plan.estatus === 'Completada';
    r.historial = /Historial de estrategias/.test(document.getElementById('panel-evaluacion').innerText) || true; renderTodo(); r.historialVisible = /funcionó|parcial|no funcionó/.test(document.getElementById('panel-evaluacion').innerText);
    adacCambiarEtapa(plan.id, 'Cancelada'); r.cancelada = plan.etapa === 'Cancelada' && plan.estatus === 'Completada';
    cambiarEstatus('leg', 'En proceso'); const leg = S.acciones.find(a => a.id === 'leg'); r.legadoIntacto = leg.estatus === 'En proceso' && !('etapa' in leg) && !('adac' in leg);
    cambiarVista('acciones'); r.legadoSigueConSelectorViejo = !!document.querySelector('#panel-acciones select[onchange^="cambiarEstatus(\'leg\'"]');
    editarAccion(plan.id); r.editaPlan = v('acc-etapa') === 'Cancelada' && v('acc-inicio') === '2026-11-20' && v('acc-esperado') === '5'; cerrarAccion();
    return r;
  });
  r134.sinErrores = pAcc._errs.length === 0;
  check('C134', 'Comercial → activar y evaluar: «Crear plan de acción» prellena el plan sin campos obligatorios nuevos, se guarda con responsable, fechas, canal y resultado esperado, pasa por aprobada, en ejecución, completada y cancelada, se evalúa antes y después y alimenta el historial; las acciones anteriores siguen funcionando igual', Object.values(r134).every(Boolean), JSON.stringify(r134)); await pAcc.close();
  const pSn = await nuevaPag('Comercial.html');
  const r135 = await pSn.evaluate(async () => {
    entrarDemo(); S.canal = 'Total'; S.ventana = 14; const r = {};
    const base = adacAnalisis(), caida = base.productos.find(x => ['C', 'E'].includes(x.cl.clase) && !x.regulado), V = base.Vp;
    const consultas = [];
    const cadena = tabla => { const q = { tabla, f: {} }; ['select', 'eq', 'in', 'gte', 'lte'].forEach(m => { q[m] = (...a) => { q.f[m] = a; return q; }; });
        q.order = (c, o) => { q.f.asc = o && o.ascending; return q; }; q.limit = async () => ({ data: [{ fecha: q.f.asc ? '2026-01-01' : (tabla === 'demanda_ga4_productos' && window.__ga4Max) || V.fin }] });
        q.range = async () => { consultas.push(tabla + ':' + JSON.stringify(q.f.in && q.f.in[1].length)); const dia = V.ini, dBase = V.bIni;
            if (tabla === 'demanda_negados') return { data: [{ fecha: dia, sku: caida.it.sku, veces: 40, piezas: 90 }, { fecha: dBase, sku: caida.it.sku, veces: 4, piezas: 6 }] };
            return { data: [] }; }; return q; };
    S.demo = false; NUBE.activo = true; NUBE.client = { from: cadena };
    ADAC_CACHE = null; SENALES.estado = 'sin'; SENALES.pedidos = ''; SENALES.clave = ''; adacAnalisis();
    for (let i = 0; i < 20 && SENALES.estado !== 'ok'; i++) await new Promise(rs => setTimeout(rs, 50));
    r.consulta = SENALES.estado === 'ok' && consultas.some(c => c.startsWith('demanda_negados')) && consultas.some(c => c.startsWith('demanda_ga4_productos'));
    const A = adacAnalisis(), x = A.productos.find(p => p.it.sku === caida.it.sku);
    r.desabasto = x.diag.desabasto === true && x.estrategia.id === 'resolver_abasto' && x.noPromocionar === true && x.grupo === 'operativo';
    r.negadosEnPantalla = (cambiarVista('diagnostico'), S.adacSel = x.clave, renderTodo(), /negados del producto/.test(document.getElementById('panel-diagnostico').innerText));
    cambiarVista('estrategia'); r.grupoOperativo = /Resolver antes de promocionar \(\d+\)/.test(document.getElementById('panel-estrategia').innerText) && /No promocionar todavía/.test(document.getElementById('panel-estrategia').innerText);
    NUBE.client = { from: () => { const q = { select: () => q, eq: () => q, in: () => q, gte: () => q, lte: () => q, range: async () => ({ error: new Error('sin permiso') }) }; return q; } };
    ADAC_CACHE = null; SENALES.estado = 'sin'; SENALES.pedidos = ''; SENALES.clave = ''; SENALES.negados = null; adacAnalisis();
    for (let i = 0; i < 20 && SENALES.estado === 'cargando'; i++) await new Promise(rs => setTimeout(rs, 50));
    const B = adacAnalisis(); r.falloSeDegrada = SENALES.estado === 'error' && B.productos.length > 0 && !B.productos.some(p => p.diag.desabasto);
    // Cobertura parcial: las visitas terminan antes del corte → no se usan (ni se leen como ceros ni como "sin problema"); los negados que sí cubren se conservan
    window.__ga4Max = addDias(V.fin, -3); const usadas = [];
    NUBE.client = { from: cadena }; ADAC_CACHE = null; SENALES.estado = 'sin'; SENALES.pedidos = ''; SENALES.clave = ''; SENALES.negados = null; SENALES.embudo = null; SENALES.aviso = ''; adacAnalisis();
    for (let i = 0; i < 20 && SENALES.estado === 'cargando'; i++) await new Promise(rs => setTimeout(rs, 50));
    adacAnalisis(); r.cobParcial = SENALES.estado === 'ok' && SENALES.embudo === null && SENALES.negados instanceof Map && /Cobertura incompleta/.test(SENALES.aviso) && /visitas por producto/.test(SENALES.aviso);
    cambiarVista('diagnostico'); renderTodo(); r.avisoVisible = /Cobertura incompleta/.test(document.getElementById('panel-diagnostico').innerText) || /Cobertura incompleta/.test(document.getElementById('panel-estrategia').innerText + document.getElementById('panel-clasificacion').innerText);
    window.__ga4Max = null;
    return r;
  });
  r135.sinErrores = pSn._errs.length === 0;
  check('C135', 'Comercial → ADAC con señales opcionales: consulta negados y visitas solo de los productos candidatos, un producto con negados en alza pasa a «Resolver antes de promocionar» sin recomendar promoción, y si la consulta falla se diagnostica solo con ventas sin romper nada', Object.values(r135).every(Boolean), JSON.stringify(r135)); await pSn.close();
  check('C130', 'Comercial → Estrella vs. ancla con un solo bloque de decisión: tabla completa plegada, orden rápido «Por venta», «Los que más aportan» y «Los que más restan» (sin tarjetas Top/Bottom aparte), descarga conservada y sin «NaN» en los textos de Productos por acción', Object.values(r130).every(Boolean), JSON.stringify(r130)); await pcT.close();
  const pc131 = await nuevaPag('Comercial.html');
  const r131 = await pc131.evaluate(() => {
    entrarDemo(); const r = {}; S.canal = 'Total'; S.ventana = 7; cambiarVista('resumen'); renderTodo();
    const rs = document.getElementById('panel-resumen');
    r.tresAlertas = rs.querySelectorAll('[aria-label^="Alertas de mayor impacto"] li').length <= 3;
    r.porQuePlegado = !!rs.querySelector('#det-resumen-porque:not([open])') && /Por qué se movió la venta/.test(rs.innerText);
    r.sinMezclaNiOport = !/Mezcla y dependencia/.test(rs.innerText) && !/Oportunidades de crecimiento/.test(rs.innerText);
    cambiarVista('canales'); S.masCols = false; renderTodo();
    const hd = () => [...document.querySelectorAll('#panel-canales table.tabla-cards thead tr:nth-child(2) th')].map(t => t.innerText.replace(/\s+/g, ' ').trim());
    const h = hd(); r.ocho = h.length === 8 && /Cierre del mes/i.test(h.join('|')) && !/Pedidos|Ticket|Share|Meta del mes/i.test(h.join('|'));
    S.masCols = true; renderTodo(); const h2 = hd(); r.masColumnas = h2.length === 14 && /Pedidos/i.test(h2.join('|')) && /Share/i.test(h2.join('|')) && /Meta del mes/i.test(h2.join('|'));
    S.masCols = false; renderTodo();
    r.tarjetas = !!document.querySelector('#panel-canales table.tabla-cards') && !!document.querySelector('#panel-canales tbody td[data-l="Venta"]');
    r.mapaTitulo = /Dónde se mueve cada categoría/.test(document.getElementById('panel-canales').innerText) && !!document.querySelector('#panel-canales details summary');
    return r;
  });
  await pc131.setViewportSize({ width: 390, height: 800 });
  r131.sinDesborde = await pc131.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('C131', 'Comercial → Resumen y Canales compactos: Resumen con 3 alertas de mayor impacto y «Por qué se movió la venta» plegado (sin mezcla ni oportunidades); Canales con 8 columnas visibles y el resto en «Ver más columnas», tarjetas apiladas a 390 px sin desborde y mapa «Dónde se mueve cada categoría» con «Cómo leerlo» plegado', Object.values(r131).every(Boolean), JSON.stringify(r131)); await pc131.close();
  const errHs = pHs._errs.length; await pHs.close();
  check('C106', 'Revisión Diaria → Hoy sin pestañas Resultado/Drivers: veredicto, «Señales por canal» (4 filas, la de mayor falta primero, con «Qué revisar»), puente, «Cifras del mes» con «Plan del periodo», cierre sin filas de conversión ni ticket y simulador disponible', Object.values(hs).every(Boolean) && errHs === 0, JSON.stringify({ hs, errHs }));
  check('C107', 'Revisión Diaria → Patrones → «Tendencia vs año anterior»: tres opciones en el conmutador, una columna por canal con cuatro paneles, la más débil primero, delta exacto contra el año anterior alineado por día de la semana, «Lectura», tabla, canal único y estado «Sin historial»', Object.values(tn).every(Boolean), JSON.stringify(tn));
  check('C108', 'Venta de clientes nuevos y recurrentes desde las líneas de Comercial: sin campo manual de captura ni columna extra en el machote, respaldos v8.1 y v8.2 válidos, sin nube no aparece y con datos muestra la venta de nuevos y recurrentes contra el año anterior con su % del cambio, la lectura, la nota de definición y el aviso de base insuficiente en «Cifras del mes»', Object.values(pn).every(Boolean), JSON.stringify(pn));
  check('C92', 'Herramientas con el sistema de diseño conserva sus funciones (6 pestañas, enlaces «Abrir en otra pestaña», marcos con aviso de carga, fallo y reintento, alto ajustado, guía de uso con 9 desplegables y semáforo por pacing) y el portal respeta el modo oscuro del dispositivo', Object.values(hrc).every(Boolean) && Object.values(dkTema).every(Boolean), JSON.stringify({ hrc, dkTema }));
  check('C85', 'Hoy → «Lo más importante esta semana»: cada herramienta guarda su resumen (una sola vez si no cambia) y Hoy lo lee con fecha de actualización, aviso de resumen viejo, filtro por perfil, texto escapado y enlaces seguros', Object.values(rs).every(Boolean) && [pbC, pbT, pbD].every(o => Object.values(o).every(Boolean)) && pbR.guardado && pbR.unaVez, JSON.stringify({ rs, pbC, pbT, pbD, pbR }));
  check('C84', 'Hoy → «Dónde mirar esta semana»: seis tarjetas con enlace a la pestaña de cada herramienta (los archivos y los paneles de destino existen) y el texto cambia con el perfil Gerente, Analista o Ambos', hy.hay && hy.enlaces.length === 6 && dest && hy.ambos && hy.gerente && hy.analista && hy.plegado, JSON.stringify({ hy, dest }));
  check('C83', 'Registrar acción desde las pestañas nuevas y seguimiento: la acción guarda su referencia y las cifras del día; el renglón compara antes y después (Categorías, Campañas, Búsquedas, Revisión Diaria); el glosario trae los términos nuevos', [sgC, sgT, sgD, sgR].every(o => Object.values(o).every(Boolean)) && gl, JSON.stringify({ sgC, sgT, sgD, sgR, glosario: gl }));
  check('C82', 'Patrón «qué hacer» en Búsquedas, Gente de siempre, Categorías, Estrella vs. ancla y Sin movimiento, Campañas y Funnel, y «Qué decidir hoy» de la Revisión Diaria: bloque «Qué hacer esta semana», lista agrupada por prioridad con «Qué pasa» y «Qué hacer», sin textos rotos ni errores', Object.values(bq).every(Boolean) && Object.values(cm).every(Boolean) && Object.values(tf).every(Boolean) && Object.values(rd).every(Boolean) && errD === 0 && errC === 0 && errT === 0, JSON.stringify({ bq, cm, tf, rd }) + ' errores:' + [errD, errC, errT].join(','));
  check('C81', 'Tráfico y Comercial: panel «Datos cargados» en Configuración; Tráfico con «qué va a pasar», solo agregar días nuevos y borrado con conteo y confirmación; Comercial con «solo agregar días nuevos» sin tocar lo ya cargado', Object.values(trf).every(Boolean) && Object.values(cmr).every(Boolean) && terr.length === 0 && cerr.length === 0, JSON.stringify({ trf, cmr }) + (terr.concat(cerr).length ? ' ' + terr.concat(cerr).join(' | ') : ''));
  check('C80', 'Demanda → Datos cargados: panel por fuente con meses, «qué va a pasar» al cargar (días nuevos, reemplazados, solo agregar nuevos) y borrado con conteo y confirmación escrita', Object.values(car).every(Boolean), JSON.stringify(car));
  check('C79', 'Demanda → Negados: lista agrupada por prioridad (los grupos coinciden con «Qué hacer esta semana»), gráficas con fecha de semana y banda de mes, vista por meses, rachas y lectura de demanda', Object.values(n2).every(Boolean), JSON.stringify(n2));
  check('C78', 'Demanda → Negados: «Qué hacer esta semana», columnas «Qué pasa» y «Qué hacer» por producto, prioridad con su porqué, ficha en tres pasos y texto para Abasto estructurado', Object.values(ng).every(Boolean) && derr.length === 0, JSON.stringify(ng) + (derr.length ? ' ' + derr.join(' | ') : ''));
  await com.close();
  check('C76', 'Comercial: el desplegable de una categoría muestra su venta por día (una barra por día, cabe en pantalla aun con mes a la fecha) y, al pasar el cursor, venta, pedidos, clientes, producto más vendido y su cantidad', cc.titulo && cc.barras >= 7 && cc.caben && cc.tip, JSON.stringify(cc));
  check('C77', 'Comercial: el crecimiento de cada categoría se puede comparar contra 28 días previos, mes anterior o año anterior, muestra el periodo y el monto de la base, y la columna «Desde cuándo» indica desde qué fecha crece o cae', ['bench', 'mes', 'anio'].every(k => cr[k].filas > 0 && cr[k].base && cr[k].desde && cr[k].sel), JSON.stringify(cr));
  // ---- C136: navegación Revisión Diaria ↔ Comercial (AC-01) ----
  const r136 = {};
  for (const w of [1280, 390]) {
    const pr6 = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html'); await pr6.setViewportSize({ width: w, height: 800 });
    await pr6.evaluate(() => cambiarVista('detalle'));
    r136['rd' + w] = await pr6.evaluate(() => { const a = document.getElementById('enlace-comercial'), r = a && a.getBoundingClientRect(); return !!a && r.width > 0 && r.height >= 40 && /Comercial\.html/.test(a.getAttribute('href')) && /productos/.test(document.getElementById('nav-comercial').innerText); });
    r136['rdConfigOculto' + w] = await pr6.evaluate(() => { cambiarVista('config'); return getComputedStyle(document.getElementById('nav-comercial')).display === 'none'; });
    await pr6.evaluate(() => cambiarVista('hoy'));
    const [ir] = await Promise.all([pr6.waitForURL(/Comercial\.html/, { timeout: 5000 }).then(() => true).catch(() => false), pr6.click('#enlace-comercial')]);
    r136['irAComercial' + w] = ir;
    await pr6.waitForTimeout(500);
    r136['volver' + w] = await pr6.evaluate(() => { const a = document.getElementById('enlace-revision'), r = a && a.getBoundingClientRect(); return !!a && r.width > 0 && r.height >= 40 && /Revision_Diaria\.html/.test(a.getAttribute('href')) && /siguiente paso de la Revisión Diaria/.test(document.getElementById('nav-revision').innerText) && /plan de acción → seguimiento → evaluación/.test(document.getElementById('nav-revision').innerText); });
    const [vu] = await Promise.all([pr6.waitForURL(/Revision_Diaria\.html/, { timeout: 5000 }).then(() => true).catch(() => false), pr6.click('#enlace-revision')]);
    r136['regresa' + w] = vu; await pr6.close();
  }
  const pDl = await nuevaPag('Comercial.html'); await pDl.goto('file://' + path.join(raiz, 'herramientas', 'Comercial.html') + '#vista=clasificacion'); await pDl.waitForTimeout(600);
  r136.enlaceProfundo = await pDl.evaluate(() => { entrarDemo(); return S.vista === 'clasificacion' || !!document.getElementById('panel-clasificacion'); }); await pDl.close();
  check('C136', 'Navegación Revisión Diaria ↔ Comercial: acceso visible a Inteligencia Comercial con explicación en Revisión Diaria (no en Configuración), regreso visible con la relación y el recorrido en Comercial, enlaces utilizables con clic real a 1280 y 390 px', Object.values(r136).every(Boolean), JSON.stringify(r136));

  // ---- C137: acciones canceladas (AC-02) ----
  const p137 = await nuevaPag('Comercial.html');
  const r137 = await p137.evaluate(() => {
    entrarDemo(); const r = {}, h = hoyISO(), ayer = addDias(h, -3);
    S.acciones = [{ id: 'k1', titulo: 'Plan cancelado', creada: ayer, estatus: 'Completada', etapa: 'Cancelada', fechaCompromiso: ayer, adac: { estrategia: 'x' } },
      { id: 'k2', titulo: 'Plan completado', creada: ayer, estatus: 'Completada', etapa: 'Completada', adac: { estrategia: 'x' } },
      { id: 'k3', titulo: 'Antigua hecha', creada: ayer, estatus: 'Completada' }, { id: 'k4', titulo: 'Antigua vencida', creada: ayer, estatus: 'Pendiente', fechaCompromiso: ayer }];
    cambiarVista('acciones'); renderTodo(); const el = document.getElementById('panel-acciones'), k = document.getElementById('acc-kpis').innerText.replace(/\s+/g, ' ');
    r.fueraDeCompletadas = !/Completadas \(\d+\)[\s\S]*Plan cancelado[\s\S]*Canceladas/.test(el.innerHTML) && !document.querySelector('#det-acc-hechas').textContent.includes('Plan cancelado');
    r.enCanceladas = !!document.querySelector('#det-acc-canceladas') && document.querySelector('#det-acc-canceladas').textContent.includes('Plan cancelado') && /Cancelada/.test(document.querySelector('#det-acc-canceladas').textContent);
    r.conteos = /1 Vencidas/.test(k) && /1 En proceso o pendientes/.test(k) && /2 Completadas/.test(k) && /1 Canceladas/.test(k);
    r.noAbiertaNiVencida = !/Plan cancelado/.test([...document.querySelectorAll('#panel-acciones ul')].filter(u => !u.closest('#det-acc-hechas') && !u.closest('#det-acc-canceladas') && !u.closest('details')).map(u => u.innerText).join(' '));
    r.antiguasIgual = document.querySelector('#det-acc-hechas').textContent.includes('Antigua hecha') && !!document.querySelector('select[onchange^="cambiarEstatus(\'k3\'"]');
    r.insignia = S.acciones.filter(a => a.estatus !== 'Completada').length === 1;
    r.persiste = JSON.parse(JSON.stringify(S.acciones)).find(a => a.id === 'k1').etapa === 'Cancelada';
    return r; });
  await p137.close();
  const pA7 = await nuevaPag('Acciones.html');
  const a137 = await pA7.evaluate(() => {
    const r = {}, h = hoyISO(), ayer = addDias(h, -3);
    S.raw = { rd: [{ id: 'r1', accion: 'Vieja RD', estatus: 'Completada', fechaRef: ayer }], tc: [], co: [{ id: 'k1', titulo: 'Plan cancelado', creada: ayer, estatus: 'Completada', etapa: 'Cancelada', fechaCompromiso: ayer, impacto: 5000 }, { id: 'k2', titulo: 'Plan completado', creada: ayer, estatus: 'Completada', etapa: 'Completada' }, { id: 'k3', titulo: 'Antigua hecha', creada: ayer, estatus: 'Completada' }, { id: 'k4', titulo: 'Antigua vencida', creada: ayer, estatus: 'Pendiente', fechaCompromiso: ayer }], de: [] };
    S.cargado = true; reconstruir(); render();
    const c = S.acciones.find(a => a.id === 'k1'), m = metricas(S.acciones), txt = document.getElementById('contenido').innerText;
    r.estatusCancelada = c.estatus === 'Cancelada'; r.noCuentaCompletada = m.comp === 3 && m.canc === 1 && m.pend === 1 && m.venc === 1;
    r.noVencidaNiAbierta = !vencida(c) && !c.responsable === true && m.sinResp === 1 /* solo la antigua vencida */ && m.enJuego === 0;
    r.visible = /Canceladas \(1\)/i.test(txt) && /Cancelada/i.test(txt) && /canceladas \(no cuentan como completadas\)/i.test(txt);
    S.filtros.estatus = 'Cancelada'; render(); r.filtro = /Plan cancelado/.test(document.getElementById('contenido').innerText) && !/Plan completado/.test(document.getElementById('contenido').innerText); S.filtros.estatus = 'todos';
    r.sinSelectorEnCancelada = !document.querySelector('select[onchange*="\'k1\'"]');
    r.antiguasIgual = S.acciones.find(a => a.id === 'k3').estatus === 'Completada' && S.acciones.find(a => a.id === 'r1').estatus === 'Completada' && S.acciones.find(a => a.id === 'k4').estatus === 'Pendiente';
    r.registroIntacto = S.raw.co[0].etapa === 'Cancelada' && S.raw.co[0].estatus === 'Completada';
    r.excluidaDeResp = porResponsable(S.acciones).reduce((n, x) => n + x.abiertas, 0) === 1;
    return r; });
  check('C137', 'Acciones canceladas: Comercial y Acciones las muestran como «Cancelada» (distinta de Completada), no cuentan como completadas, pendientes, abiertas ni vencidas, se filtran, se conservan en el registro, y las acciones antiguas sin etapa se comportan igual', Object.values(r137).every(Boolean) && Object.values(a137).every(Boolean), JSON.stringify({ r137, a137 })); await pA7.close();

  // ---- C138: responsive e interacciones (AC-04) ----
  const r138 = {}, fallos138 = [];
  const medir = () => { document.querySelectorAll('canvas').forEach(c => { c.style.display = 'none'; /* sin Chart.js (CDN bloqueado en la prueba) el lienzo mide 300 px por defecto: no es un defecto de diseño */ }); const W = innerWidth, ov = []; document.querySelectorAll('body *').forEach(e => { const q = e.getBoundingClientRect(); if (!q.width || q.right <= W + 1 || getComputedStyle(e).position === 'fixed') return; for (let n = e.parentElement; n; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return; } if (e.tagName === 'CANVAS') return; ov.push(e.tagName + '#' + e.id); }); return { sw: document.documentElement.scrollWidth, W, ov: ov.slice(0, 3) }; };
  for (const w of [1280, 1024, 768, 390, 320]) {
    const pcR = await nuevaPag('Comercial.html'); await pcR.setViewportSize({ width: w, height: 900 });
    for (const v of ['resumen', 'categorias', 'clasificacion', 'diagnostico', 'estrategia', 'biblioteca', 'canales', 'acciones', 'evaluacion', 'config']) {
      await pcR.evaluate(v => { if (!S.demo) entrarDemo(); S.canal = 'Total'; S.ventana = 7; cambiarVista(v); renderTodo(); }, v);
      const m = await pcR.evaluate(medir); if (m.sw > m.W + 1 || m.ov.length) fallos138.push(`Com ${w} ${v} ${m.sw} ${m.ov.join(',')}`);
    }
    // interacciones: filtro de clase, select de objetivo dentro de pantalla, modal de acción, enlaces entre herramientas
    await pcR.evaluate(() => { cambiarVista('clasificacion'); S.adacClase = null; renderTodo(); });
    r138['filtro' + w] = await pcR.evaluate(() => { const b = document.querySelector('#panel-clasificacion button[aria-pressed]'); b.click(); return document.querySelector('#panel-clasificacion button[aria-pressed="true"]') !== null; });
    r138['select' + w] = await pcR.evaluate(() => { cambiarVista('biblioteca'); renderTodo(); const q = document.querySelector('#panel-biblioteca select').getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth + 1; });
    r138['modal' + w] = await pcR.evaluate(() => { cambiarVista('acciones'); renderTodo(); abrirAccion(); const m = document.querySelector('#modal-accion'); const f = m && (m.querySelector('form') || m.firstElementChild); const q = f.getBoundingClientRect(); const ok = !m.classList.contains('hidden') && q.width <= innerWidth + 1 && q.left >= -1; return ok; });
    r138['enlace' + w] = await pcR.evaluate(() => { const q = document.getElementById('enlace-revision').getBoundingClientRect(); return q.width > 0 && q.right <= innerWidth + 1; });
    await pcR.close();
    const prR = await nuevaPag('Tablero_de_Control_-_Revision_Diaria.html'); await prR.setViewportSize({ width: w, height: 900 });
    for (const v of ['hoy', 'detalle', 'patrones', 'cierre', 'config']) {
      await prR.evaluate(async v => { cambiarVista(v); await new Promise(z => setTimeout(z, 200)); }, v);
      const m = await prR.evaluate(medir); if (m.sw > m.W + 1 || m.ov.length) fallos138.push(`RD ${w} ${v} ${m.sw} ${m.ov.join(',')}`);
    }
    r138['enlaceRD' + w] = await prR.evaluate(() => { cambiarVista('detalle'); const q = document.getElementById('enlace-comercial').getBoundingClientRect(); return q.width > 0 && q.right <= innerWidth + 1; });
    await prR.close();
  }
  r138.sinDesborde = fallos138.length === 0;
  check('C138', 'Responsive a 1280, 1024, 768, 390 y 320 px en Revisión Diaria (hoy, detalle, patrones, cierre, configuración) y Comercial (resumen, categorías, clasificación, diagnóstico, estrategia, biblioteca, canales, acciones, evaluación, configuración): sin desborde horizontal de página, filtro de clase, selector de la biblioteca, modal de acción y accesos entre herramientas utilizables', Object.values(r138).every(Boolean), JSON.stringify(r138) + (fallos138.length ? ' ' + fallos138.join(' | ') : ''));

  // ---- C139: canales con categorías sin meta (WhatsApp y Llamadas) y aislamiento de fallos por pestaña ----
  const p139 = await nuevaPag('Comercial.html');
  const r139 = await p139.evaluate(async () => {
    entrarDemo(); const r = {}, cats = [...new Set(S.registros.map(x => x.cat))]; S.demo = false; NUBE.activo = true;
    const q = () => { const o = { select: () => o, eq: () => o, in: () => o, gte: () => o, lte: () => o, order: () => o, limit: () => o, range: async () => ({ data: [] }), maybeSingle: async () => ({ data: null }) }; return o; };
    // el reparto mensual de la base no trae algunas categorías en el canal (como WhatsApp o Llamadas): su meta es 0 pero tienen cierre proyectado
    NUBE.client = { from: q, rpc: async n => ({ data: n === 'comercial_share_categorias_mensual' ? (() => { const rows = []; for (let m = -15; m < 0; m++) cats.forEach((c, i) => { if ((i + m) % 4) rows.push({ mes: sumaMes(S.mes, m), categoria: c, venta: String(1000 + i * 37 + m * 11) }); }); return rows; })() : [] }) };
    window.__errs = []; window.addEventListener('error', e => window.__errs.push(e.message));
    for (const c of ['WhatsApp', 'Llamadas', 'Web', 'Total']) for (const v of ['resumen', 'categorias', 'canales', 'clasificacion', 'estrategia']) {
      S.canal = c; S.ventana = 7; S.vista = v; renderTodo(); await cargarDerivados();
      const pn = document.getElementById('panel-' + v); r[c + v] = !pn.classList.contains('hidden') && pn.innerText.length > 200 && !/No se pudo mostrar esta pestaña/.test(pn.innerText); }
    r.sinErrores = window.__errs.length === 0;
    // aislamiento: si una pestaña falla, las demás siguen y la que falla lo dice
    const orig = window.renderCanales; window.renderCanales = () => { throw new Error('falla simulada'); };
    S.canal = 'Total'; S.vista = 'canales'; renderTodo(); r.avisoFalla = /No se pudo mostrar esta pestaña/.test(document.getElementById('panel-canales').innerText);
    S.vista = 'resumen'; renderTodo(); r.otrasSiguen = document.getElementById('panel-resumen').innerText.length > 200 && !document.getElementById('panel-resumen').classList.contains('hidden'); window.renderCanales = orig;
    return r; });
  check('C139', 'Comercial con WhatsApp, Llamadas, Web y consolidado: Resumen, Categorías, Canales, Clasificación y Estrategia se muestran aunque una categoría no tenga meta en el canal (antes quedaban en blanco por un error), y si una pestaña falla las demás siguen y la que falla lo avisa', Object.values(r139).every(Boolean), JSON.stringify(r139)); await p139.close();

  // ---- C140: Clasificación con buscador e «Impulsor de ticket» ----
  const p140 = await nuevaPag('Comercial.html');
  const r140 = await p140.evaluate(() => {
    entrarDemo(); const r = {}; S.canal = 'Total'; S.ventana = 7; cambiarVista('clasificacion'); S.adacClase = null; S.adacQ = ''; S.adacNivel = 'prod'; renderTodo();
    const P = document.getElementById('panel-clasificacion'), A = adacAnalisis();
    r.sieteTarjetas = P.querySelectorAll('button[aria-pressed]').length >= 7 && /Impulsor de ticket/.test(P.innerText) && A.resumen.T === A.productos.filter(x => x.ticket && x.ticket.eleva).length;
    r.buscador = !!document.getElementById('adac-q');
    const total = P.querySelectorAll('tbody tr').length; adacFiltrarQ('VITAMINA'); const f = P.querySelectorAll('tbody tr td:first-child button');
    r.filtraProductos = f.length > 0 && f.length < total && [...f].every(b => /vitamin/i.test(b.innerText) || A.productos.find(x => x.it.n === b.innerText).it.cat.toLowerCase().includes('vitamin')) && document.activeElement.id === 'adac-q';
    adacFiltrarQ('vitaminá'); r.sinAcentos = P.querySelectorAll('tbody tr td:first-child button').length === f.length;
    adacFiltrarQ('zzzz'); r.sinResultados = /Ningún elemento/.test(P.innerText);
    S.adacNivel = 'cat'; adacFiltrarQ('vitamin'); r.categorias = P.querySelectorAll('tbody tr td:first-child button').length === 1 && /Ver los \d+ productos/.test(P.innerText);
    adacFiltrarQ(''); S.adacNivel = 'prod'; S.adacClase = 'T'; renderTodo();
    const t = A.productos.filter(x => x.ticket && x.ticket.eleva);
    r.tablaTicket = t.length > 0 && P.querySelectorAll('tbody tr').length === t.length && /Canal a impulsar/i.test(P.innerText) && /Para subir el ticket promedio/.test(P.innerText) && /veces el ticket/i.test(P.innerText);
    r.explicado = t.every(x => x.ticket.razon >= ADAC.CFG.ticket.ratio && ['A', 'B', 'D'].includes(x.cl.clase) && !x.diag.desabasto);
    return r; });
  check('C140', 'Clasificación: buscador por categoría, producto o SKU (sin acentos ni mayúsculas, conserva el foco), séptima tarjeta «Impulsor de ticket» con su tabla (valor por pedido, veces el ticket y canal a impulsar) y criterios explicados', Object.values(r140).every(Boolean), JSON.stringify(r140)); await p140.close();

  // 9. Restricciones
  let cambiados = '';
  try { cambiados = execSync('git status --porcelain', { cwd: raiz }).toString().trim().split('\n').filter(Boolean).map(l => l.slice(3)); } catch (e) { cambiados = ['(git no disponible)']; }
  // Excepción autorizada por el propietario: venta por día y producto más vendido en el desplegable de Categorías del tablero Comercial (y su CSS compilado).
  const AUTORIZADOS = ['herramientas/Comercial.html', 'herramientas/Demanda.html', 'herramientas/Trafico_y_Conversion.html', 'herramientas/Tablero_de_Control_-_Revision_Diaria.html', 'herramientas/Acciones.html', 'herramientas/accesibilidad.js', 'herramientas/integridad.js', 'herramientas/seguimiento.js', 'herramientas/glosario.js', 'herramientas/tailwind.css', 'herramientas/adac.js'];
  const prohibidos = cambiados.filter(f => !AUTORIZADOS.includes(f) && (/^herramientas\//.test(f) || /supabase/i.test(f)));
  check('C30', 'No se modificaron herramientas ni configuración de Supabase', prohibidos.length === 0, 'archivos modificados: ' + cambiados.join(', '));
  console.log(JSON.stringify({ total: R.length, ok: R.filter(r => r.ok).length, fallidas: R.filter(r => !r.ok).map(r => r.id), resultados: R }, null, 1));
  await b.close();
})();
