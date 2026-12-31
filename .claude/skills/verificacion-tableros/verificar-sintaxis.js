// Revisa que todo el código del repo cargue: .js de herramientas/, el Worker y los <script> en línea de cada .html.
// Atrapa errores como una declaración duplicada tras una fusión (el navegador o el despliegue fallarían). Uso: node verificar-sintaxis.js
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '../../..'); let mal = 0, n = 0;
const falla = (id, e) => { mal++; console.log('FALLA', id, String(e).split('\n').slice(0, 3).join(' | ')); };
const js = [...fs.readdirSync(path.join(RAIZ, 'herramientas')).filter(f => f.endsWith('.js')).map(f => 'herramientas/' + f), 'worker/src/index.js'];
// El Worker es un módulo (export default): se revisa como .mjs, porque `node --check` sobre un .js con «export» puede pasar por alto declaraciones repetidas
const comoModulo = f => { const t = path.join(require('os').tmpdir(), 'chk-' + process.pid + '-' + path.basename(f, '.js') + '.mjs'); fs.copyFileSync(path.join(RAIZ, f), t); return t; };
js.forEach(f => { n++; const ruta = f.startsWith('worker/') ? comoModulo(f) : path.join(RAIZ, f), r = spawnSync(process.execPath, ['--check', ruta], { encoding: 'utf8' }); if (ruta !== path.join(RAIZ, f)) fs.unlinkSync(ruta); if (r.status !== 0) falla(f, r.stderr); });
fs.readdirSync(path.join(RAIZ, 'herramientas')).filter(f => f.endsWith('.html')).forEach(f => {
  const h = fs.readFileSync(path.join(RAIZ, 'herramientas', f), 'utf8'); let i = 0;
  for (const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc=/.test(m[1]) || /type=["'](?!text\/javascript)/i.test(m[1]) || !m[2].trim()) continue; i++; n++;
    try { new vm.Script(m[2], { filename: `${f}#script${i}` }); } catch (e) { falla(`${f} (script en línea ${i})`, e); }
  }
});
const CSS_V = new Set();
// Todo <script src="x.js?v=..."> local debe existir
fs.readdirSync(path.join(RAIZ, 'herramientas')).filter(f => f.endsWith('.html')).forEach(f => {
  const h = fs.readFileSync(path.join(RAIZ, 'herramientas', f), 'utf8');
  for (const m of h.matchAll(/<script[^>]+src=["']([^"':]+?)(?:\?[^"']*)?["']/gi)) { n++; if (!fs.existsSync(path.join(RAIZ, 'herramientas', m[1]))) falla(f, `falta el archivo ${m[1]}`); }
  for (const m of h.matchAll(/<link[^>]+href=["']([^"':]+?\.css)(?:\?[^"']*)?["']/gi)) { n++; if (!fs.existsSync(path.join(RAIZ, 'herramientas', m[1]))) falla(f, `falta la hoja de estilo ${m[1]}`); }
  // La hoja de estilo compartida lleva ?v= en todas las páginas que la cargan, y es la misma en todas (si no, una página puede quedarse con el CSS viejo mientras otra ya usa el nuevo).
  for (const m of h.matchAll(/<link[^>]+href=["']tailwind\.css(\?v=([0-9A-Za-z]+))?["']/gi)) { n++; CSS_V.add(f + ' ' + (m[2] || '')); if (!m[2]) falla(f, 'tailwind.css se carga sin ?v= (usa «bash herramientas/version.sh» tras sembrar ?v=0)'); }
  // Recursos acoplados: la pantalla del Centro de conciliación usa clases de tailwind.css y el módulo de lógica; si uno viene de caché y otro no, se ve mal. Los tres deben llevar el mismo ?v=.
  if (/<script[^>]+src=["']conciliacion-sku-ui\.js/i.test(h)) {
    const v = nombre => { const x = h.match(new RegExp('(?:src|href)=["\']' + nombre.replace('.', '\\.') + '(?:\\?v=([0-9A-Za-z]+))?["\']', 'i')); return x ? (x[1] || '') : null; };
    const vs = ['tailwind.css', 'conciliacion-sku.js', 'conciliacion-sku-ui.js'].map(v); n++;
    if (vs.some(x => !x) || new Set(vs).size !== 1) falla(f, `tailwind.css, conciliacion-sku.js y conciliacion-sku-ui.js deben llevar el mismo ?v= (tienen: ${vs.join(' / ')}); usa «bash herramientas/version.sh»`);
  }
});
{ const tok = new Set([...CSS_V].map(x => x.split(' ').pop()).filter(Boolean)); n++; if (tok.size > 1) falla('herramientas/*.html', `tailwind.css lleva versiones distintas según la página: ${[...tok].join(' / ')}`); }
console.log(`${n - mal} OK, ${mal} fallas`); process.exit(mal ? 1 : 0);
