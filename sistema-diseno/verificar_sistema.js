// Pruebas del sistema de diseño. Uso: NODE_PATH=/opt/node-tools/node_modules node sistema-diseno/verificar_sistema.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const dir = __dirname; const url = 'file://' + path.join(dir, 'guia.html'); const res = [];
const check = (id, desc, ok, ev) => { res.push({ id, desc, ok: !!ok, ev: ev === undefined ? '' : String(ev).slice(0, 300) }); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const nueva = async (opts, tema) => { const c = await b.newContext(opts); const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.route(/googleapis|gstatic/, r => r.abort()); await p.goto(url); if (tema) await p.evaluate(t => document.documentElement.setAttribute('data-theme', t), tema); await p.waitForTimeout(150); return p; };
  // 1. Archivos: sin colores literales fuera de tokens.css
  const comp = fs.readFileSync(path.join(dir, 'componentes.css'), 'utf8'), tok = fs.readFileSync(path.join(dir, 'tokens.css'), 'utf8');
  const lit = comp.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) || [];
  check('S1', 'componentes.css no usa colores literales: todo sale de los tokens', lit.length === 0, lit.join(','));
  const usados = [...new Set((comp.match(/var\(--ds-[a-z0-9-]+\)/g) || []).map(x => x.slice(4, -1)))], definidos = new Set((tok.match(/--ds-[a-z0-9-]+(?=\s*:)/g) || []));
  const sinDef = usados.filter(u => !definidos.has(u));
  check('S2', 'Todo token usado en los componentes está definido', sinDef.length === 0, sinDef.join(','));
  const dark = (tok.match(/--ds-bg:/g) || []).length;
  check('S3', 'El modo oscuro redefine los mismos tokens de color en sus dos bloques (sistema y manual)', dark === 3, dark);
  // 2. Sin errores, sin desbordes, en 4 combinaciones
  for (const [nombre, opts, tema] of [['escritorio claro', { viewport: { width: 1440, height: 900 } }, 'light'], ['escritorio oscuro', { viewport: { width: 1440, height: 900 } }, 'dark'], ['móvil claro', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, 'light'], ['móvil oscuro', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, 'dark']]) {
    const p = await nueva(opts, tema);
    const r = await p.evaluate(() => ({ ov: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    check('D-' + nombre, `Sin desborde horizontal (${nombre})`, r.ov <= 0, r.ov);
    if (nombre === 'móvil claro') {
      const h = await p.evaluate(() => ['.ds-btn:not(.ds-btn-sm)', '.ds-input', '.ds-select', '.ds-nav-item', '.ds-seg > button', '.ds-tabs > button', '.ds-icon-btn'].map(s => { const e = document.querySelector(s); return [s, e ? Math.round(e.getBoundingClientRect().height) : -1]; }));
      check('T1', 'En pantallas táctiles los controles miden al menos 44 px de alto', h.every(x => x[1] >= 44), JSON.stringify(h));
    }
    if (nombre === 'escritorio claro') {
      const h = await p.evaluate(() => ['.ds-btn:not(.ds-btn-sm)', '.ds-input', '.ds-select', '.ds-nav-item'].map(s => { const e = document.querySelector(s); return [s, e ? Math.round(e.getBoundingClientRect().height) : -1]; }));
      check('T2', 'En escritorio los controles miden al menos 36 px de alto', h.every(x => x[1] >= 36), JSON.stringify(h));
      const fs_ = await p.evaluate(() => { const bad = []; document.querySelectorAll('body *').forEach(e => { if (e.closest('svg,script,style')) return; if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; if (e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12) bad.push(e.tagName + ':' + f); }); return bad; });
      check('T3', 'Ningún texto visible baja de 12 px', fs_.length === 0, fs_.slice(0, 5).join(','));
      const emo = await p.evaluate(() => /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u.test(document.body.innerText.replace(/[✓✕✗◐✅]/g, '')));
      check('T4', 'La guía no usa emojis', !emo);
      const bp = await p.evaluate(() => { const b = document.querySelector('.ds-btn-primary'), cs = getComputedStyle(b); const rgb = c => c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number), lum = a => { const r = a.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r[0] + .7152 * r[1] + .0722 * r[2]; }; const x = lum(rgb(cs.color)), y = lum(rgb(cs.backgroundColor)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); });
      check('T6', 'El texto del botón principal cumple contraste 4.5:1 sobre su fondo', bp >= 4.5, bp);
      // Foco visible
      await p.focus('.ds-btn'); await p.keyboard.press('Tab'); const f1 = await p.evaluate(() => getComputedStyle(document.activeElement).boxShadow);
      check('T5', 'El foco por teclado es visible (anillo)', f1 && f1 !== 'none', f1);
      // Componentes presentes (cada patrón del inventario tiene su ejemplo)
      const cls = ['ds-app', 'ds-side', 'ds-nav-item', 'ds-top', 'ds-card', 'ds-kpi', 'ds-btn', 'ds-icon-btn', 'ds-link-go', 'ds-link-ext', 'ds-seg', 'ds-chip-btn', 'ds-viewtoggle', 'ds-search', 'ds-tabs', 'ds-input', 'ds-select', 'ds-check', 'ds-pill', 'ds-tag', 'ds-notice', 'ds-empty', 'ds-table', 'ds-row-group', 'ds-row-detail', 'ds-row-click', 'ds-disclosure', 'ds-drawer', 'ds-scrim', 'ds-kv', 'ds-tip', 'ds-frame', 'ds-frame-overlay', 'ds-spinner', 'ds-progress', 'ds-meta', 'ds-table-stack', 'ds-list', 'ds-actions', 'ds-option', 'ds-disclosure-btn', 'ds-grid-5-7', 'ds-box', 'ds-tag-btn'];
      const falta = await p.evaluate(cls => cls.filter(c => !document.querySelector('.' + c)), cls);
      check('C1', 'La guía muestra un ejemplo vivo de cada componente', falta.length === 0, falta.join(','));
      // Fila desplegable y desplegables
      const fd = await p.evaluate(() => { const bt = document.querySelector('[data-x="d1"]'), d = document.getElementById('d1'); const a = d.hidden; bt.click(); const b2 = !d.hidden && bt.getAttribute('aria-expanded') === 'true'; bt.click(); return a && b2 && d.hidden; });
      check('C2', 'La fila desplegable abre y cierra, y avisa su estado (aria-expanded)', fd);
      const ex = await p.evaluate(() => { document.getElementById('todos').click(); const ab = [...document.querySelectorAll('#desplegables details')].every(d => d.open); document.getElementById('todos').click(); const ce = [...document.querySelectorAll('#desplegables details')].every(d => !d.open); return ab && ce; });
      check('C3', '«Expandir todos» abre y cierra todos los desplegables', ex);
      // Cajón: abrir, Escape, foco de regreso
      await p.focus('#abre'); await p.click('#abre'); await p.waitForTimeout(250); const ab = await p.evaluate(() => ({ h: document.getElementById('drawer').getAttribute('aria-hidden'), f: document.activeElement.id, vis: getComputedStyle(document.getElementById('drawer')).visibility }));
      await p.keyboard.press('Escape'); await p.waitForTimeout(250); const ce = await p.evaluate(() => ({ h: document.getElementById('drawer').getAttribute('aria-hidden'), f: document.activeElement.id, vis: getComputedStyle(document.getElementById('drawer')).visibility }));
      check('C4', 'El cajón abre con foco en «Cerrar», se cierra con Escape y devuelve el foco', ab.h === 'false' && ab.f === 'cierra' && ab.vis === 'visible' && ce.h === 'true' && ce.f === 'abre' && ce.vis === 'hidden', JSON.stringify({ ab, ce }));
      // Grupos de filtros: uno activo a la vez
      const g = await p.evaluate(() => { const s = document.querySelector('.ds-seg[data-grupo]'), bs = [...s.querySelectorAll('button')]; bs[2].click(); return bs.filter(x => x.getAttribute('aria-pressed') === 'true').length === 1 && bs[2].getAttribute('aria-pressed') === 'true'; });
      check('C5', 'En un filtro segmentado solo hay una opción activa y se anuncia (aria-pressed)', g);
      const bq = await p.evaluate(() => { const i = document.getElementById('busca'), l = document.getElementById('limpia'); const h0 = l.hidden; i.value = 'aov'; i.dispatchEvent(new Event('input')); const h1 = l.hidden; l.click(); return h0 && !h1 && i.value === '' && l.hidden; });
      check('C6', 'La búsqueda muestra el botón de limpiar solo con texto y lo vacía', bq);
    }
    await p.context().close();
  }
  // 3. Contraste en ambos temas
  for (const t of ['light', 'dark']) { const p = await nueva({ viewport: { width: 1440, height: 900 } }, t); const c = await p.evaluate(() => window.__contrastes()); const mal = c.filter(x => x.r < 4.5); check('K-' + t, `Contraste de texto ≥ 4.5:1 en todos los pares (${t})`, mal.length === 0, mal.map(x => x.par + '=' + x.r.toFixed(2)).join(' | ') || c.map(x => x.r.toFixed(1)).join(',')); await p.context().close(); }
  check('E1', 'Sin errores de JavaScript en la guía', errs.length === 0, errs.join(' | '));
  await b.close();
  const f = res.filter(r => !r.ok); console.log(JSON.stringify(res, null, 1)); console.log(`\n${res.length - f.length} de ${res.length} verificaciones aprobadas`); if (f.length) { console.log('FALLAS:\n' + f.map(x => x.id + ': ' + x.desc + ' → ' + x.ev).join('\n')); process.exit(1); }
})();
