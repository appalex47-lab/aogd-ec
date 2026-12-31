// Portal B: procedencia, independencia de Portal A, almacenamiento propio y solo lectura. Sin navegador.
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const RAIZ = path.resolve(__dirname, '../../..'), B = path.join(RAIZ, 'portal-b');
const G = require(path.join(B, 'construir.js'));
let ok = 0, mal = 0, omitidas = 0; const t = (n, c, x) => { c ? ok++ : (mal++, console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300))); };
const leer = f => fs.readFileSync(f), txt = f => fs.readFileSync(f, 'utf8');
const origen = JSON.parse(txt(path.join(B, 'ORIGEN.json'))), ver = JSON.parse(txt(path.join(B, 'VERSION.json')));

// 1) Procedencia
t('ORIGEN.json y VERSION.json apuntan al mismo commit de origen del Calendario', origen.codigoOrigen === ver.codigoOrigen && /^[0-9a-f]{40}$/.test(origen.codigoOrigen));
t('versión visible: portal B, versión, commit de origen y fecha de compilación', ver.portal === 'B' && /^\d+\.\d+\.\d+$/.test(ver.version) && /^\d{4}-\d\d-\d\dT/.test(ver.compilado));
for (const f of G.MODULOS_CALENDARIO) t(`${f}: copia idéntica al original del PR (sha256)`, G.sha(leer(path.join(B, 'herramientas', f))) === origen.archivos[f].original, f);
t('Calendario.html de B: los CAMBIOS enumerados, deshechos, reproducen exactamente el original del PR', (() => {
    let s = txt(path.join(B, 'herramientas/Calendario.html')).replace(/<div id="portal-version"[^\n]*<\/div>\n<script>if \(window\.top[^\n]*<\/script>\n/, '').replace(/<body data-portal="B"[^>]*?(?= class| >|>)/, '<body');
    for (const c of G.CAMBIOS.slice().reverse()) { if (c.dinamico) continue; s = s.split(c.a).join(c.de); }
    return G.sha(Buffer.from(s)) === origen.archivos['Calendario.html'].original;
})());
t('cada CAMBIO es único y está presente exactamente una vez en B', G.CAMBIOS.filter(c => !c.dinamico).every(c => txt(path.join(B, 'herramientas/Calendario.html')).split(c.a).length - 1 === c.n));
t('índice de B: se regenera idéntico a partir de ../index.html (sin deriva)', G.sha(Buffer.from(G.aplicarIndice(txt(path.join(RAIZ, 'index.html')), ver))) === G.sha(leer(path.join(B, 'index.html'))) && origen.indice.original === G.sha(leer(path.join(RAIZ, 'index.html'))));
t('Calendario.html de B y su ORIGEN coinciden con el archivo en disco', G.sha(leer(path.join(B, 'herramientas/Calendario.html'))) === origen.archivos['Calendario.html'].portalB);

// 2) Independencia de Portal A: ninguna referencia de B apunta al Calendario de A, y toda referencia relativa existe
const refs = (archivo, s) => { const out = new Set(), base = path.dirname(archivo); let m; const re = /(?:src|href|data-src)="([^"#?]+)(?:[?#][^"]*)?"|['"(]((?:\.\.\/)+(?:herramientas|perfiles|sistema-diseno)\/[^'")?#]+|herramientas\/[A-Za-z0-9_.\-]+\.(?:html|js))/g;
    while ((m = re.exec(s))) { const r = m[1] || m[2]; if (!r || /^(https?:|data:|mailto:|javascript:|\$\{|#)/.test(r) || /[`${}]/.test(r)) continue; out.add(path.resolve(base, r)); } return [...out]; };
const paginasB = [path.join(B, 'index.html'), path.join(B, 'herramientas/Calendario.html')];
for (const p of paginasB) {
    const lista = refs(p, txt(p)), rel = x => path.relative(RAIZ, x);
    t(`${rel(p)}: toda referencia local existe`, lista.every(x => fs.existsSync(x)), lista.filter(x => !fs.existsSync(x)).map(rel));
    t(`${rel(p)}: no carga ningún archivo del Calendario de Portal A`, !lista.some(x => /\/herramientas\/(Calendario\.html|calendario-[a-z\-]+\.js)$/.test(x) && !x.startsWith(B + path.sep)), lista.map(rel).filter(x => /calendario/i.test(x)));
}
t('Calendario de B y sus módulos solo se cargan desde portal-b/', (() => { const l = refs(paginasB[1], txt(paginasB[1])).filter(x => /calendario-/.test(x)); return l.length === 6 && l.every(x => x.startsWith(path.join(B, 'herramientas') + path.sep)); })());
t('las herramientas ajenas al Calendario se comparten desde ../herramientas (no se duplican)', (() => { const i = txt(paginasB[0]); return /\.\.\/herramientas\/Comercial\.html/.test(i) && /\.\.\/herramientas\/Demanda\.html/.test(i) && !fs.existsSync(path.join(B, 'herramientas/Comercial.html')) && /data-src="herramientas\/Calendario\.html"/.test(i); })());
t('B no duplica ningún archivo compartido (solo Calendario, su almacenamiento y su CSS)', (() => { const x = fs.readdirSync(path.join(B, 'herramientas')).sort(); return JSON.stringify(x) === JSON.stringify(['Calendario.html', ...G.MODULOS_CALENDARIO, 'portal-b-storage.js', 'tailwind.css'].sort()); })());
t('el índice de B no contiene rutas del sitio sin ajustar (herramientas/, perfiles/, sistema-diseno/ entre comillas)', (() => { const i = txt(paginasB[0]); const sin = [...i.matchAll(/(["'])(herramientas|perfiles|sistema-diseno)\/([A-Za-z0-9_.\-]+)/g)].filter(m => !(m[2] === 'herramientas' && (m[3] === 'Calendario.html' || m[3] === 'portal-b-storage.js'))); return sin.length === 0; })(), null);

// 3) Almacenamiento propio (sandbox con un Storage simulado)
{ const datos = {}, mem = () => { const o = { _d: {}, get length() { return Object.keys(this._d).length; } }; return o; };
  class Storage { constructor() { this._d = {}; } get length() { return Object.keys(this._d).length; } key(i) { return Object.keys(this._d)[i] ?? null; } getItem(k) { return k in this._d ? this._d[k] : null; } setItem(k, v) { this._d[k] = String(v); } removeItem(k) { delete this._d[k]; } clear() { this._d = {}; } }
  const w = { Storage }; vm.createContext(w); vm.runInContext(txt(path.join(B, 'herramientas/portal-b-storage.js')), w);
  const L = new w.Storage(); L.setItem('plan_comercial_pendiente', '1'); L.setItem('sb-abc-auth-token', 'jwt'); L._d['clave_de_A'] = 'A';
  const crudo = Object.keys(L._d);
  t('las claves de B se guardan con el prefijo «portal_b:» y las de la sesión de Supabase (sb-) se comparten', crudo.includes('portal_b:plan_comercial_pendiente') && crudo.includes('sb-abc-auth-token') && !crudo.includes('plan_comercial_pendiente'), crudo);
  t('B no lee las claves sin prefijo de A', L.getItem('clave_de_A') === null && L.getItem('plan_comercial_pendiente') === '1' && L.getItem('sb-abc-auth-token') === 'jwt');
  L.removeItem('plan_comercial_pendiente'); t('removeItem solo toca la clave de B', !('portal_b:plan_comercial_pendiente' in L._d) && L._d['clave_de_A'] === 'A');
  L.setItem('x', 1); L.clear(); t('clear() solo borra las claves de B: conserva las de A y la sesión', !Object.keys(L._d).some(k => k.startsWith('portal_b:')) && L._d['clave_de_A'] === 'A' && L._d['sb-abc-auth-token'] === 'jwt', L._d);
  const w2 = { Storage }; vm.createContext(w2); vm.runInContext(txt(path.join(B, 'herramientas/portal-b-storage.js')), w2); vm.runInContext(txt(path.join(B, 'herramientas/portal-b-storage.js')), w2);
  const L2 = new w2.Storage(); L2.setItem('a', 1); t('cargarlo dos veces no duplica el prefijo', Object.keys(L2._d).join() === 'portal_b:a'); }
t('el almacenamiento se carga antes que cualquier otro script en el índice y en el Calendario de B', (() => { const f = s => s.indexOf('portal-b-storage.js') >= 0 && s.indexOf('portal-b-storage.js') < s.search(/<script[^>]+src="[^"]*(?:supabase|tailwindcss|centro-calculo|accesibilidad)/); return f(txt(paginasB[0])) && f(txt(paginasB[1])); })());

// 4) Solo lectura: el Calendario de B no puede escribir plan ni resumen en la nube (Turso y Supabase compartidos con A)
{ const c = txt(paginasB[1]);
  t('PORTAL_B.soloLectura bloquea PUT/DELETE/POST de apiW, la sincronización del plan y la publicación del resumen', /const PORTAL_B = \{ nombre: 'Portal B', soloLectura: true,/.test(c) && /if \(PORTAL_B\.soloLectura && metodo !== 'GET'\)/.test(c) && /if \(!NUBE\.planOk \|\| PORTAL_B\.soloLectura\) return; clearTimeout/.test(c) && /S\.demo \|\| PORTAL_B\.soloLectura\) return;/.test(c) && /if \(PORTAL_B\.soloLectura \|\| PUB\.fallo/.test(c));
  const escrituras = [...c.matchAll(/apiW\('(PUT|DELETE|POST|PATCH)'/g)].length, rpcs = [...new Set([...c.matchAll(/\.rpc\('([a-z_]+)'/g)].map(m => m[1]).concat([...c.matchAll(/leerNube\('([a-z_]+)'/g)].map(m => m[1])))].sort(), desdeTabla = [...c.matchAll(/client\.from\(/g)].length;
  t('toda escritura del Calendario pasa por apiW (guardada) o PublicarResumen (guardada); solo usa RPC de lectura y de activación de dispositivo; no hay .from()', escrituras >= 1 && desdeTabla === 0 && rpcs.every(r => /^(calendario_(temporada|ideas_sku|ventas_sku)|tablero_es_dispositivo_autorizado|tablero_activar)$/.test(r)), { escrituras, rpcs, desdeTabla }); }

// 4b) apiW: la excepción pendiente de autorización NO está implementada
{ const c = txt(paginasB[1]); t('apiW sigue bloqueando todo método distinto de GET, sin lista de excepciones (el permiso para POST de lectura está pendiente de autorización)', /if \(PORTAL_B\.soloLectura && metodo !== 'GET'\) \{ const e = new Error\('Portal B no escribe en la nube\.'\)/.test(c) && !/\/calc\/(temporada|ventas-sku)'\]\.includes/.test(c));
  t('mensajes de lectura: explican la causa y no repiten «Portal B no escribe en la nube»', /mensajeLectura: \(e, generico\)/.test(c) && /PORTAL_B\.mensajeLectura\(e, 'No se pudo leer el histórico/.test(c) && /S\.errVentas = PORTAL_B\.mensajeLectura\(e,/.test(c));
  t('aviso de solo lectura permanente en la página (no depende del ancho)', /id="aviso-solo-lectura" role="note"/.test(c) && !/aviso-solo-lectura[^>]*max-sm:hidden/.test(c));
  const i = txt(paginasB[0]); t('una sola insignia por página, en el flujo, y oculta dentro de un marco', (c.match(/id="portal-version"/g) || []).length === 1 && (i.match(/id="portal-version"/g) || []).length === 1 && !/id="portal-version" style="position:fixed/.test(c + i) && /window\.top !== window\.self/.test(c)); }

// 5) Portal A no se tocó: el diff contra main solo contiene portal-b/, pruebas, documentación y registro de pruebas
{ let base = null; try { base = cp.execFileSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: RAIZ, encoding: 'utf8' }).trim(); } catch (e) {}
  if (!base) { omitidas++; console.log('OMITIDA  Portal A intacto: no hay origin/main en este clon (clon superficial); la verifica el diff del PR'); }
  else { const cambios = cp.execFileSync('git', ['diff', '--name-only', base + '...HEAD'], { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter(Boolean);
    const permitido = f => /^portal-b\//.test(f) || /^\.claude\/skills\/verificacion-tableros\/(calculo-portal-b\.js|navegador\/portal-b\.js|ejecutar\.sh|SKILL\.md)$/.test(f) || /^docs\/AOGD\/portal_b\.md$/.test(f);
    const ajenos = cambios.filter(f => !permitido(f));
    t('Portal A intacto: el diff contra origin/main solo toca portal-b/, sus pruebas y su documentación', ajenos.length === 0, ajenos); } }

console.log(`portal-b: ${ok} OK` + (mal ? `, ${mal} FALLAN` : '') + (omitidas ? `, ${omitidas} omitida(s)` : '')); process.exit(mal ? 1 : 0);
