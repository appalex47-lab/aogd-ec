// «Para copiar y pegar»: búsqueda de las ideas en todo el catálogo (función de lectura de Supabase) y lista de exclusiones de prescripción.
// Dos escenarios: la función responde (se encuentran productos fuera del top 1,000) y la función no existe (la lista sigue con el top 1,000 y lo avisa).
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  // Reloj controlado: los datos son de 2025-2026 y el calendario cambia con el año en curso; sin fijarlo la prueba falla desde el 1-ene-2027. FECHA_PRUEBA reproduce otro día.
  const hoy = new Date((process.env.FECHA_PRUEBA || '2026-12-15') + 'T12:00:00Z'), fin = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 0)), ultima = fin.toISOString().slice(0, 10);
  const meses = []; for (let k = 23; k >= 0; k--) meses.push(new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - k, 1)).toISOString().slice(0, 7));
  const categorias = [], skus = [], ideas = [];
  meses.forEach(ym => { const ene = ym.endsWith('-01');
    categorias.push({ categoria: 'Vitaminas , Minerales', mes: ym, venta: ene ? 20000 : 5000, unidades: 10, dias: 28 }, { categoria: 'Respiratorios', mes: ym, venta: ene ? 3000 : 1000, unidades: 10, dias: 28 });
    skus.push({ sku: 'V1', producto: 'REDOXON VITAMINA C 1 G TAB EFERV', categoria: 'Vitaminas , Minerales', mes: ym, unidades: ene ? 9 : 3, venta: ene ? 900 : 150 },
              { sku: '7501109930555', producto: 'ERLEADA 60 mg TAB CAJ C/120', categoria: 'Cuidado Personal', mes: ym, unidades: 1, venta: 200000 },
              { sku: 'F9', producto: 'FINATAK 1 G SOL INY FAM CAJ C/1', categoria: 'Alergología', mes: ym, unidades: 5, venta: 150000 });
    ideas.push({ sku: 'Q1', producto: 'TABCIN 500 TAB CAJ C/12', categoria: 'Respiratorios', mes: ym, unidades: 2, venta: 80 }); });
  const temp = { primera: meses[0] + '-01', ultima, categorias, canales: [], skus };
  async function escenario(nombre, ideasFalla) {
    const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
    await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); return r.fulfill({ status: 200, headers: h, body: JSON.stringify(u.pathname === '/ofertas' ? { ofertas: [] } : u.pathname === '/promociones' ? { promos: [] } : u.pathname === '/plan' ? { plan: [] } : { filas: [] }) }); });
    await ctx.addInitScript(t => { window.__rpc = []; window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) },
      rpc: async (n, a) => { window.__rpc.push([n, a]); return n === 'calendario_temporada' ? { data: t.temp, error: null } : n === 'calendario_ideas_sku' ? (t.falla ? { data: null, error: { message: 'function public.calendario_ideas_sku does not exist' } } : { data: { skus: t.ideas }, error: null }) : { data: true }; } }) }; }, { temp, ideas, falla: ideasFalla });
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.clock.setFixedTime(hoy); await pg.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await pg.waitForTimeout(1500);
    await pg.click('#tab-mes'); await pg.waitForTimeout(300);
    const enero = await pg.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value).find(v => v.endsWith('-01')));
    await pg.selectOption('#sel-mes', enero); await pg.waitForTimeout(800);
    const caja = await pg.locator('#copiar-caja').innerText(), main = await pg.locator('main').innerText();
    ok(`${nombre}: pide la búsqueda con términos de las ideas y solo categorías promocionables`, await pg.evaluate(() => { const c = window.__rpc.find(x => x[0] === 'calendario_ideas_sku'); return !!c && c[1].buscar.includes('tabcin') && c[1].buscar.includes('redoxon') && c[1].categorias.includes('Respiratorios') ; }));
    ok(`${nombre}: Erleada y Finatak (prescripción mal clasificada) se proponen pero como «Solo oferta», no como banner`, await pg.evaluate(() => { const f = re => [...document.querySelectorAll('#copiar-caja tr')].find(x => re.test(x.innerText)); const a = f(/ERLEADA/), b = f(/FINATAK/); return !!a && !!b && /Solo oferta/.test(a.innerText) && /Solo oferta/.test(b.innerText); }), main.slice(0, 300));
    ok(`${nombre}: un renglón avisa cuántos productos con categoría de venta libre van como solo oferta y por qué`, /2 productos con categoría de venta libre van como solo oferta/.test(caja), caja.slice(0, 600));
    await pg.locator('#copiar-caja details summary').click();
    const det = await pg.locator('#copiar-caja details').innerText();
    ok(`${nombre}: el detalle nombra los excluidos con su motivo`, /ERLEADA[\s\S]*Prescripción o alta especialidad/.test(det) && /FINATAK[\s\S]*Inyectable \(por el nombre\)/.test(det), det);
    if (!ideasFalla) {
      ok('con la función: Tabcin (fuera del top 1,000) aparece con su SKU y producto', /Q1/.test(caja) && /TABCIN 500 TAB CAJ C\/12/.test(caja) && /Idea: [^\n]*Tabcin/.test(caja), caja.slice(0, 800));
      ok('con la función: dice que buscó en todo el catálogo', /Las ideas se buscaron en todo el catálogo/.test(caja) && /búsqueda en todo el catálogo/.test(caja));
      ok('con la función: una idea sin ningún producto sale «Sin SKU con ventas en 13 meses» y ya no «no está entre los 1,000»', /Vicks[\s\S]{0,200}Sin SKU con ventas en 13 meses/.test(caja) && !/Ambroxol[^\n]*No está entre tus 1,000/.test(caja) && /0 que no aparecen entre tus 1,000/.test(caja), caja.slice(0, 1500));
      ok('con la función: Redoxon sigue saliendo con su evidencia', /V1/.test(caja) && /Validado con tus ventas/.test(caja));
      await pg.click('[data-a="copiar-excel"]').catch(() => {}); await pg.waitForTimeout(100);
      ok('la función se pide una sola vez por mes', await pg.evaluate(() => window.__rpc.filter(x => x[0] === 'calendario_ideas_sku').length) === 1);
    } else {
      ok('sin la función: avisa que solo ve los 1,000 de mayor venta', /No se pudo buscar en todo el catálogo: solo se ven tus 1,000 productos de mayor venta/.test(caja), caja.slice(0, 500));
      ok('sin la función: la lista sigue funcionando con el top 1,000 (Redoxon) y Tabcin no aparece con SKU', /V1/.test(caja) && !/Q1/.test(caja), caja.slice(0, 600));
      ok('sin la función: Vicks sale por la lista fechada de «sin ventas», Tabcin como «no está entre los 1,000»', /Vicks[\s\S]{0,200}Sin SKU con ventas en 13 meses/.test(caja) && /Tabcin[\s\S]{0,200}No está entre tus 1,000/.test(caja), caja.slice(0, 1500));
    }
    ok(`${nombre}: sin errores de página`, !errs.length, errs);
    await ctx.close();
  }
  await escenario('con función', false);
  await escenario('sin función', true);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
