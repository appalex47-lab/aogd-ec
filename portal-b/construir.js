#!/usr/bin/env node
/* Portal B · generador. Produce, de forma reproducible, todo lo que Portal B tiene distinto de Portal A:
   - portal-b/index.html          a partir de ../index.html (el del árbol actual), con rutas hacia los recursos y herramientas compartidos.
   - portal-b/herramientas/*      copia del Calendario 2027 del PR #294 (commit de ORIGEN.json) con CAMBIOS enumerados; los .js son copias idénticas.
   - portal-b/ORIGEN.json         procedencia: commit de origen y sha256 de cada original y de cada archivo de B.
   Uso: node portal-b/construir.js [--origen <commit>] [--sellar]    (--sellar actualiza la fecha de compilación en VERSION.json)
   No modifica nada fuera de portal-b/. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const RAIZ = path.resolve(__dirname, '..'), B = __dirname;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const leer = p => fs.readFileSync(p);
const MODULOS_CALENDARIO = ['calendario-calculo.js', 'calendario-config.js', 'calendario-contexto.js', 'calendario-copiar.js', 'calendario-parrilla.js', 'calendario-sku.js'];

// Cambios al Calendario.html del PR (cada uno exacto y contado). Lo que no está aquí es idéntico al original.
const CAMBIOS = [
    { id: 'titulo', de: '<title>Calendario comercial - Temporadas, plan y exclusivas e-commerce</title>', a: '<title>Portal B · Calendario comercial - Temporadas, plan y exclusivas e-commerce</title>', n: 1 },
    { id: 'almacenamiento', de: '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>', a: '<script src="portal-b-storage.js"></script>\n    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>', n: 1 },
    { id: 'accesibilidad', de: '<script src="accesibilidad.js"></script>', a: '<script src="../../herramientas/accesibilidad.js"></script>', n: 1 },
    { id: 'ofertas-calculo', de: '<script src="ofertas-calculo.js?v=', a: '<script src="../../herramientas/ofertas-calculo.js?v=', n: 1 },
    { id: 'publicar-resumen', de: '<script src="publicar-resumen.js"></script>', a: '<script src="../../herramientas/publicar-resumen.js"></script>', n: 1 },
    { id: 'constante', de: "    const API = 'https://demanda-api.appalex47.workers.dev';\n", a: "    const API = 'https://demanda-api.appalex47.workers.dev';\n    // Portal B: el plan y el resumen NO se escriben en la nube (Turso y Supabase son compartidos con el Portal A). Solo se lee.\n    const PORTAL_B = { nombre: 'Portal B', soloLectura: true, mensajeLectura: (e, generico) => e && e.estado === 'portal-b' ? 'La función de lectura de Supabase no respondió y Portal B no usa el respaldo del Worker, porque ese respaldo guarda una caché en la nube. Pulsa «Reintentar» o mira los datos de ejemplo.' : generico };\n", n: 1 },
    { id: 'apiW', de: "    async function apiW(metodo, ruta, cuerpo) {\n", a: "    async function apiW(metodo, ruta, cuerpo) {\n        if (PORTAL_B.soloLectura && metodo !== 'GET') { const e = new Error('Portal B no escribe en la nube.'); e.estado = 'portal-b'; throw e; }\n", n: 1 },
    { id: 'persistir', de: "if (!NUBE.planOk) return; clearTimeout(NUBE.timer);", a: "if (!NUBE.planOk || PORTAL_B.soloLectura) return; clearTimeout(NUBE.timer);", n: 1 },
    { id: 'sincronizar', de: "NUBE.timer = null; if (!NUBE.planOk || S.demo) return;", a: "NUBE.timer = null; if (!NUBE.planOk || S.demo || PORTAL_B.soloLectura) return;", n: 1 },
    { id: 'estado', de: "try { await cargarPlanNube(); nubeEstado('Sincronizado', 'ok'); }", a: "try { await cargarPlanNube(); if (!PORTAL_B.soloLectura) nubeEstado('Sincronizado', 'ok'); }", n: 1 },
    { id: 'err-historico', de: "S.errDatos = 'No se pudo leer el histórico de ventas (' + (e.message || 'error') + ').';", a: "S.errDatos = PORTAL_B.mensajeLectura(e, 'No se pudo leer el histórico de ventas (' + (e.message || 'error') + ').');", n: 1 },
    { id: 'err-ventas', de: "S.errVentas = e.message || 'error'; }", a: "S.errVentas = PORTAL_B.mensajeLectura(e, e.message || 'error'); }", n: 1 },
    { id: 'aviso', de: '    <main id="main" role="tabpanel"', a: '    <p id="aviso-solo-lectura" role="note" class="mx-auto mt-3 w-[calc(100%-2rem)] max-w-7xl rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 sm:w-[calc(100%-3rem)]">Portal B · solo lectura en la nube: el plan que captures se guarda solo en este equipo y no se sincroniza con Portal A.</p>\n    <main id="main" role="tabpanel"', n: 1 },
    { id: 'estilos', de: '</head>', a: '    <style>/* Portal B: controles con área suficiente y controles de la parrilla fuera del texto */\n        input[type=checkbox]{width:24px;height:24px;accent-color:#1d4ed8;flex:none;cursor:pointer}summary{padding-block:6px;cursor:pointer}\n        .pg-fl{width:44px;height:44px}.pg-ctl{position:static;justify-content:center;gap:4px;padding:0 0 6px}.pg-dot{position:relative;background:none;width:30px;height:28px;min-height:28px;padding:0}.pg-dot::before{content:"";position:absolute;left:2px;right:2px;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:#c3d0db}.pg-dot[aria-current=true]{background:none}.pg-dot[aria-current=true]::before{background:var(--azul)}</style>\n</head>', n: 1 },
    { id: 'publicar', de: "if (PUB.fallo || !window.PublicarResumen ||", a: "if (PORTAL_B.soloLectura || PUB.fallo || !window.PublicarResumen ||", n: 1 },
    { id: 'insignia', de: '<body', a: null, n: 1, dinamico: true }   // se reemplaza por <body + insignia de versión (depende de VERSION.json)
];
const insignia = v => `data-portal="B" data-portal-version="${v.version}" data-portal-codigo="${v.codigoOrigen.slice(0, 7)}" data-portal-compilado="${v.compilado}"`;
const etiqueta = v => `Portal B · v${v.version} · código ${v.codigoOrigen.slice(0, 7)} · compilado ${v.compilado.slice(0, 10)}`;
// Una sola insignia, dentro del flujo de la página (no flota sobre controles) y oculta cuando la página va dentro del marco del índice
const chipHtml = v => `<div id="portal-version" style="display:block;width:max-content;max-width:calc(100% - 16px);margin:12px auto;background:#083f78;color:#fff;border-radius:8px;padding:2px 10px;font:600 11px/1.6 Inter,system-ui,sans-serif;text-align:center">${etiqueta(v)}</div>\n<script>if (window.top !== window.self) { var pv = document.getElementById('portal-version'); if (pv) pv.style.display = 'none'; }</script>`;
const conInsignia = (s, v) => { const i = s.lastIndexOf('</body>'); if (i < 0) throw new Error('Falta </body>'); return s.slice(0, i) + chipHtml(v) + '\n' + s.slice(i); };

function aplicarCalendario(original, v) {
    let s = original;
    for (const c of CAMBIOS) {
        if (c.dinamico) { const k = s.split(c.de).length - 1; if (k !== c.n) throw new Error('Cambio «' + c.id + '»: se esperaban ' + c.n + ' coincidencias y hay ' + k); s = s.replace(c.de, '<body ' + insignia(v)); continue; }
        const k = s.split(c.de).length - 1; if (k !== c.n) throw new Error('Cambio «' + c.id + '»: se esperaban ' + c.n + ' coincidencia(s) y hay ' + k);
        s = s.split(c.de).join(c.a);
    }
    return conInsignia(s, v);
}
function aplicarIndice(original, v) {
    let s = original;
    s = s.replace(/<title>[^<]*<\/title>/, m => m.replace('<title>', '<title>Portal B · '));
    // recursos y herramientas compartidos viven en la raíz del sitio: B está una carpeta más abajo. El Calendario y su almacenamiento son de B.
    s = s.replace(/(["'])herramientas\/(?!Calendario\.html)/g, '$1../herramientas/');
    s = s.replace(/(["'])(perfiles|sistema-diseno)\//g, '$1../$2/');
    s = s.replace('<script src="https://cdn.tailwindcss.com"></script>', '<script src="herramientas/portal-b-storage.js"></script>\n    <script src="https://cdn.tailwindcss.com"></script>');
    if (!/portal-b-storage\.js/.test(s)) throw new Error('El índice no tiene el punto de inserción del almacenamiento de B.');
    s = s.replace(/(<body)([^>]*>)/, (m, a, b) => a + ' ' + insignia(v) + b);
    return conInsignia(s, v);
}
function cargarVersion() { return JSON.parse(leer(path.join(B, 'VERSION.json'), 'utf8')); }
function construir(opts) {
    opts = opts || {};
    const origen = JSON.parse(leer(path.join(B, 'ORIGEN.json'), 'utf8'));
    const commit = opts.origen || origen.codigoOrigen;
    const v = cargarVersion(); if (opts.origen) v.codigoOrigen = commit; if (opts.sellar) v.compilado = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const git = f => cp.execFileSync('git', ['show', commit + ':herramientas/' + f], { cwd: RAIZ, maxBuffer: 1 << 26 });
    const salida = { codigoOrigen: commit, archivos: {}, indice: {} };
    const cal = git('Calendario.html'), calB = aplicarCalendario(cal.toString('utf8'), v);
    fs.writeFileSync(path.join(B, 'herramientas', 'Calendario.html'), calB);
    salida.archivos['Calendario.html'] = { original: sha(cal), portalB: sha(Buffer.from(calB)) };
    for (const f of MODULOS_CALENDARIO) { const o = git(f); fs.writeFileSync(path.join(B, 'herramientas', f), o); salida.archivos[f] = { original: sha(o), portalB: sha(o) }; }
    const idx = leer(path.join(RAIZ, 'index.html')), idxB = aplicarIndice(idx.toString('utf8'), v);
    fs.writeFileSync(path.join(B, 'index.html'), idxB);
    salida.indice = { original: sha(idx), portalB: sha(Buffer.from(idxB)) };
    fs.writeFileSync(path.join(B, 'ORIGEN.json'), JSON.stringify(salida, null, 2) + '\n');
    v.codigoOrigen = commit; fs.writeFileSync(path.join(B, 'VERSION.json'), JSON.stringify(v, null, 2) + '\n');
    return salida;
}
module.exports = { CAMBIOS, MODULOS_CALENDARIO, aplicarCalendario, aplicarIndice, construir, sha, etiqueta };
if (require.main === module) {
    const a = process.argv.slice(2), o = { sellar: a.includes('--sellar') }; const i = a.indexOf('--origen'); if (i >= 0) o.origen = a[i + 1];
    const r = construir(o); console.log('Portal B generado desde ' + r.codigoOrigen.slice(0, 7) + ': ' + Object.keys(r.archivos).length + ' archivos del Calendario + índice');
}
