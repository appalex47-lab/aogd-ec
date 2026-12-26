/* Centro de Dirección Comercial: junta, sin capturar nada nuevo, lo que ya publican las herramientas
   (pacing por canal de la Revisión Diaria, resumen de «qué decidir» de las cuatro herramientas y el registro de acciones).
   Sin dependencias del navegador; lo usan index.html y su verificador.
   Reglas:
   · Venta real contra plan: Σ real ÷ Σ plan solo con los canales que traen ambos datos; si falta alguno se dice (cobertura), no se rellena con cero.
   · Lo observado (real acumulado) no se mezcla con proyecciones: aquí no se proyecta nada que las herramientas no hayan publicado.
   · La prioridad de un hallazgo sale de lo que la herramienta ya clasificó (tipo y prioridad); no se inventa un monto en pesos
     cuando la herramienta no lo publicó. «nivel» es cualitativo: Crítica, Alta, Media, Informativa.
   · Una acción cancelada no cuenta como abierta; una acción concluida no equivale a un impacto confirmado. */
(function (root) {
    const NIVELES = ['Crítica', 'Alta', 'Media', 'Informativa'];
    const num = v => (typeof v === 'number' && isFinite(v)) ? v : null;
    // Regla del Centro (no de las herramientas): un hallazgo de prioridad media que lleva este número de días o más publicado
    // seguido sube a Alta, porque un problema que persiste pesa más que uno de un día. Nunca llega a Crítica por persistencia.
    const PERSISTENCIA_DIAS = 3;
    const diasEntre = (a, b) => { if (!a || !b) return null; const x = Date.parse(a + 'T12:00:00Z'), y = Date.parse(b + 'T12:00:00Z'); return (isFinite(x) && isFinite(y)) ? Math.max(0, Math.round((y - x) / 864e5)) : null; };

    // Nivel cualitativo de un hallazgo publicado: decidir + alta = Crítica; alta = Alta; media = Media; el resto, Informativa.
    function nivelDe(it) {
        if (!it) return 'Informativa';
        if (it.tipo === 'decidir' && it.pri === 'alta') return 'Crítica';
        if (it.pri === 'alta') return 'Alta';
        if (it.pri === 'media') return 'Media';
        return 'Informativa';
    }
    // Un hallazgo es oportunidad si la herramienta lo marcó así; todo lo demás es riesgo o desviación por atender.
    const claseDe = it => (it && (it.tipo === 'oportunidad' || it.pri === 'impulsar')) ? 'oportunidad' : 'riesgo';

    // El mes que publica la Revisión Diaria (mesHoy): son las MISMAS cifras de sus tarjetas, calculadas allá con sus funciones.
    // Aquí no se recalcula ni se suma nada de otro origen: lo que el tablero dice del mes, el Centro lo dice igual.
    function mesDe(m) {
        if (!m || num(m.real) === null || !(num(m.plan) > 0)) return null;
        const cierreOk = num(m.cierre) !== null && num(m.meta) > 0;
        const pu = m.puente && ['trafico', 'conversion', 'ticket', 'sinCaptura', 'sinBase', 'total'].every(k => num(m.puente[k]) !== null) ? m.puente : null;
        return { real: m.real, plan: m.plan, pct: num(m.cumpl) !== null ? m.cumpl : 100 * m.real / m.plan, brecha: num(m.brecha) !== null ? m.brecha : m.real - m.plan, parcial: !!m.parcial, dias: num(m.diasCapturados),
            proy: cierreOk ? { cierre: m.cierre, piso: num(m.piso), techo: num(m.techo), meta: m.meta, pct: 100 * m.cierre / m.meta, brecha: m.cierre - m.meta, diasRestantes: num(m.diasRestantes) } : null, puente: pu };
    }
    // Resultado comercial: el mes consolidado y cada canal tal como los publica la Revisión Diaria (observado y, aparte, proyectado),
    // más el ritmo reciente de cada canal (su ventana de pacing), que es otra lectura y se rotula como tal.
    function resultado(pac) {
        const vacio = { hay: false, canales: [], total: null, proyTotal: null, puente: null, cobertura: { con: 0, de: 0 }, corte: '', ventana: '', actualizado: '' };
        if (!pac || !Array.isArray(pac.canales)) return vacio;
        const canales = pac.canales.map(x => {
            const m = mesDe(x.mes), pctV = num(x.pct);
            return { c: x.c, nombre: x.nombre || x.c, real: m ? m.real : null, plan: m ? m.plan : null, pct: m ? m.pct : null, brecha: m ? m.brecha : null, parcial: m ? m.parcial : false, proy: m ? m.proy : null,
                estado: x.g === 'sin' || pctV === null ? 'sin datos' : (x.g === 'ok' ? 'en pacing' : 'fuera de pacing'), ritmoPct: pctV, causa: x.causa || '', dias: num(x.dias) };
        });
        const M = mesDe(pac.mes);
        return { hay: true, canales, total: M ? { real: M.real, plan: M.plan, pct: M.pct, brecha: M.brecha, parcial: M.parcial } : null, proyTotal: M ? M.proy : null, puente: M ? M.puente : null,
            cobertura: { con: canales.filter(c => c.real !== null).length, de: canales.length }, corte: pac.corte || '', ventana: pac.ventana || '', actualizado: pac.actualizado || '', enFormatoViejo: !pac.mes };
    }

    // Un hallazgo con su nivel, el porqué de ese nivel (motivos) y los días que lleva publicado.
    function armar(k, it, hoy) {
        const imp = num(it.imp) !== null && it.imp > 0 ? it.imp : null, est = it.est && num(it.est.n) !== null && it.est.n > 0 ? { n: it.est.n, u: String(it.est.u || '') } : null;
        const dias = diasEntre(it.desde, hoy), base = nivelDe(it), motivos = [];
        if (it.tipo === 'decidir') motivos.push('La herramienta pide una decisión hoy');
        if (it.pri === 'alta') motivos.push('Prioridad alta en su herramienta'); else if (it.pri === 'media') motivos.push('Prioridad media en su herramienta');
        if (imp !== null) motivos.push(`Impacto ${it.impTipo === 'proyectado' ? 'proyectado' : 'observado'}: $${Math.round(imp).toLocaleString('es-MX')}`);
        if (est) motivos.push(`Estimado: ≈ ${est.n.toLocaleString('es-MX')} ${est.u}`);
        let nivel = base;
        if (dias !== null && dias >= PERSISTENCIA_DIAS && base === 'Media') { nivel = 'Alta'; motivos.push(`Persiste ${dias} días (regla del Centro: media con ${PERSISTENCIA_DIAS} días o más sube a Alta)`); }
        else if (dias !== null && dias >= 1) motivos.push(`Lleva ${dias} día${dias === 1 ? '' : 's'} publicado`);
        return { o: k, nombre: k, t: it.t || '', x: it.x || '', causa: it.causa || '', por: Array.isArray(it.por) ? it.por : [], href: it.href || '', tipo: it.tipo || '', pri: it.pri || '', rol: it.rol || ['g', 'a'], nivel, nivelBase: base, clase: claseDe(it), imp, impTipo: imp !== null ? (it.impTipo === 'proyectado' ? 'proyectado' : 'observado') : '', est, dias, motivos };
    }

    // Hallazgos de las herramientas: ordenados por nivel; dentro de cada nivel, primero los que varias herramientas señalan en el mismo tema.
    function hallazgos(res, opts) {
        const o = opts || {}, viejo = o.viejo || (() => false), nombres = o.nombres || {}, hoy = o.hoy || '', rol = o.rol || null, out = [], frescura = [];
        Object.entries(res || {}).forEach(([k, r]) => {
            const stale = !!viejo(k);
            frescura.push({ o: k, nombre: nombres[k] || k, viejo: stale, actualizado: (r && r.actualizado) || '' });
            if (stale) return;   // un resumen de un mes anterior no se mezcla con lo vigente
            ((r && r.items) || []).filter(it => it.tipo !== 'vigilar').filter(it => !rol || (it.rol || ['g', 'a']).includes(rol)).forEach(it => out.push(Object.assign(armar(k, it, hoy), { nombre: nombres[k] || k })));
        });
        // Dentro de cada nivel: primero el de mayor impacto en pesos calculado por la herramienta; los que solo traen una cifra estimada
        // en otra unidad (pedidos, piezas) van después y los que no traen cifra al final. No se comparan unidades distintas entre sí.
        const peso = h => h.imp !== null ? 2 : (h.est ? 1 : 0);
        out.sort((a, b) => (NIVELES.indexOf(a.nivel) - NIVELES.indexOf(b.nivel)) || (peso(b) - peso(a)) || ((b.imp || 0) - (a.imp || 0)));
        const porNivel = {}; NIVELES.forEach(n => { porNivel[n] = out.filter(h => h.nivel === n).length; });
        const porOrigen = {}; out.forEach(h => { porOrigen[h.o] = (porOrigen[h.o] || 0) + 1; });
        return { items: out, riesgos: out.filter(h => h.clase === 'riesgo'), oportunidades: out.filter(h => h.clase === 'oportunidad'), porNivel, porOrigen, frescura };
    }

    // Acciones: estado único (Pendiente, En curso, Completada, Cancelada); vencida = abierta con compromiso anterior a hoy.
    function acciones(lista, hoy) {
        const L = Array.isArray(lista) ? lista : [], abierta = a => a.estatus !== 'Completada' && !a.cancelada;
        const ab = L.filter(abierta);
        const vencidas = ab.filter(a => a.comp && a.comp < hoy).sort((a, b) => a.comp.localeCompare(b.comp));
        const prox = ab.filter(a => a.comp && a.comp >= hoy).sort((a, b) => a.comp.localeCompare(b.comp));
        const sinFecha = ab.filter(a => !a.comp), sinResp = ab.filter(a => !a.responsable);
        const cerradas = L.filter(a => a.estatus === 'Completada' && !a.cancelada);
        const porEstado = { Pendiente: ab.filter(a => a.estatus === 'Pendiente').length, 'En curso': ab.filter(a => a.estatus === 'En curso').length, Completada: cerradas.length, Cancelada: L.filter(a => a.cancelada).length };
        const porOrigen = {}; L.forEach(a => { const p = porOrigen[a.origen] = porOrigen[a.origen] || { abiertas: 0, vencidas: 0, concluidas: 0 }; if (abierta(a)) { p.abiertas++; if (a.comp && a.comp < hoy) p.vencidas++; } else if (a.estatus === 'Completada' && !a.cancelada) p.concluidas++; });
        const porResp = {}; ab.forEach(a => { const r = a.responsable || 'sin responsable'; porResp[r] = (porResp[r] || 0) + 1; });
        // Con resultado registrado ≠ impacto confirmado: solo se cuenta lo que la persona escribió.
        const conResultado = cerradas.filter(a => (a.resultado || '').trim());
        return { total: L.length, abiertas: ab.length, vencidas, proximas: prox, sinFecha, sinResp: sinResp.length, cerradas: cerradas.length, conResultado, porEstado, porOrigen, porResp, prioritarias: vencidas.concat(prox).slice(0, 5) };
    }

    // Alertas Alta o Crítica de cada herramienta contra sus acciones abiertas. Cruce por herramienta (no por alerta): una acción abierta de esa herramienta
    // cuenta como atención. Estados: sin acción (hay alertas altas y ninguna acción abierta), acción vencida (abiertas, todas con compromiso pasado),
    // con acción (al menos una vigente) y sin alertas altas (solo tiene acciones). Completadas y canceladas no cuentan como abiertas.
    function cobertura(riesgos, lista, hoy, nombres) {
        if (!Array.isArray(lista)) return null;
        const N = nombres || {}, abierta = a => a.estatus !== 'Completada' && !a.cancelada, altas = h => h.nivel === 'Crítica' || h.nivel === 'Alta';
        return Object.keys(N).map(k => {
            const al = (riesgos || []).filter(h => h.o === k && altas(h)), ab = lista.filter(a => a.origen === N[k] && abierta(a)), vig = ab.filter(a => !(a.comp && a.comp < hoy));
            const estado = al.length ? (!ab.length ? 'sin' : (!vig.length ? 'vencida' : 'con')) : (ab.length ? 'sinAltas' : 'nada');
            return { o: k, nombre: N[k], altas: al, abiertas: ab.length, vigentes: vig.length, vencidas: ab.length - vig.length, estado, vence: ab.filter(a => a.comp && a.comp < hoy).map(a => a.comp).sort()[0] || '' };
        }).filter(x => x.estado !== 'nada');
    }

    // Estado de actualización: hasta qué día llega cada dato y cuándo publicó cada herramienta su resumen. Solo lee fechas que el portal ya consulta.
    // Días = desde la última fecha del dato hasta hoy (0 = hoy, 1 = ayer). Al día: 0 o 1; Con retraso: 2 a 4; Atrasado: 5 o más. Sin fecha: «sin lectura» (no cuenta como alerta).
    const DIAS_RETRASO = 2, DIAS_ATRASADO = 5;
    const estadoDias = d => d === null ? 'sin' : d >= DIAS_ATRASADO ? 'atrasado' : d >= DIAS_RETRASO ? 'retraso' : 'ok';
    const DATOS = [['rd', 'Venta capturada por canal', 'pac'], ['co', 'Venta diaria', 'venta'], ['tc', 'Sesiones y pedidos', 'trafico'], ['de', 'Negados', 'negados'], ['de', 'Búsquedas del sitio', 'busquedas']];
    function actualizacion(f) {
        const x = f || {}, hoy = x.hoy || '', N = x.nombres || {}, ult = x.ult || {}, res = x.res || {};
        const fecha = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) ? v.slice(0, 10) : null;
        const filas = DATOS.map(([o, dato, k]) => { const hasta = k === 'pac' ? fecha(x.pac && x.pac.corte) : fecha(ult[k]), dias = hasta ? diasEntre(hasta, hoy) : null;
            return { o, nombre: N[o] || o, dato, hasta, dias, dow: hasta ? new Date(hasta + 'T12:00:00Z').getUTCDay() : null, estado: estadoDias(dias) }; });
        const resumenes = Object.keys(N).map(o => { const r = res[o], t = r && r.actualizado ? Date.parse(r.actualizado) : NaN, ref = Date.parse(hoy + 'T12:00:00Z');
            const dias = isFinite(t) && isFinite(ref) ? Math.max(0, Math.round((ref - Date.parse(new Date(t).toISOString().slice(0, 10) + 'T12:00:00Z')) / 864e5)) : null;
            const viejo = !!(x.viejo && x.viejo(o)); return { o, nombre: N[o], actualizado: isFinite(t) ? r.actualizado : '', dias, viejo, estado: !r ? 'sin' : viejo ? 'atrasado' : estadoDias(dias) }; });
        const todos = filas.concat(resumenes), atrasados = todos.filter(z => z.estado === 'atrasado'), retrasos = todos.filter(z => z.estado === 'retraso');
        return { filas, resumenes, atrasados: atrasados.length, retrasos: retrasos.length, nivel: atrasados.length ? 'rojo' : retrasos.length ? 'ambar' : 'ok' };
    }

    // Modelo completo que pinta el Centro. «estado» describe si la fuente cargó: nada se muestra como cero si no hay lectura.
    function modelo(f) {
        const x = f || {};
        const H = hallazgos(x.res, { viejo: x.viejo, nombres: x.nombres, hoy: x.hoy, rol: x.rol });
        return { resultado: resultado(x.pac), hallazgos: H, cobertura: cobertura(H.riesgos, x.lista, x.hoy || '', x.nombres), acciones: acciones(x.lista, x.hoy || ''), faltan: Object.keys(x.nombres || {}).filter(k => !(x.res || {})[k]).map(k => x.nombres[k]) };
    }

    const API = { NIVELES, PERSISTENCIA_DIAS, nivelDe, claseDe, resultado, hallazgos, acciones, cobertura, actualizacion, DIAS_RETRASO, DIAS_ATRASADO, modelo };
    if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CentroCalculo = API;
})(typeof window !== 'undefined' ? window : globalThis);
