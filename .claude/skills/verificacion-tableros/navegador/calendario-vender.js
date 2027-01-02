// «¿Qué promocionamos en…?»: bloque «Qué podríamos vender» con lo real del mes pasado, lo que sube y las categorías en pico.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : JSON.stringify(x ?? '')); };
  // 24 meses completos que terminan el mes pasado; enero (y solo enero) es pico de «Estacional»
  const hoy = new Date(), fin = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 0)), ultima = fin.toISOString().slice(0, 10);
  const meses = []; for (let k = 23; k >= 0; k--) meses.push(new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - k, 1)).toISOString().slice(0, 7));
  const categorias = [], skus = [];
  meses.forEach(ym => { const m = +ym.slice(5, 7), ene = m === 1;
    categorias.push({ categoria: 'Vitaminas , Minerales', mes: ym, venta: ene ? 20000 : 5000, unidades: 10, dias: 28 }, { categoria: 'Cuidado Personal', mes: ym, venta: 8000, unidades: 10, dias: 28 });
    categorias.push({ categoria: 'Respiratorios', mes: ym, venta: ene ? 3000 : 1000, unidades: 10, dias: 28 }, { categoria: 'Endocrinología', mes: ym, venta: ene && ym.slice(0, 4) === String(fin.getUTCFullYear() - 1) ? 9000 : 5000, unidades: 10, dias: 28 });
    skus.push({ sku: 'V1', producto: 'REDOXON VITAMINA C 1 G TAB EFERV', categoria: 'Vitaminas , Minerales', mes: ym, unidades: 3, venta: 150 });
    skus.push({ sku: 'X9', producto: 'Antirretroviral de alta especialidad', categoria: 'Infectología', mes: ym, unidades: 30, venta: ene ? 90000 : 40000 });
    skus.push({ sku: 'E1', producto: 'Protector invierno', categoria: 'Vitaminas , Minerales', mes: ym, unidades: ene ? 60 : 5, venta: ene ? 9000 : 400 },
              { sku: 'E2', producto: 'Plano de marzo', categoria: 'Vitaminas , Minerales', mes: ym, unidades: m === 3 ? 60 : ene ? 20 : 5, venta: ene ? 900 : 300 },
              { sku: 'E3', producto: 'Constante', categoria: 'Cuidado Personal', mes: ym, unidades: 10, venta: 200 }); });
  const temp = { primera: meses[0] + '-01', ultima, categorias, canales: [], skus };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } });
  await ctx.route(/^https?:\/\/(?!file)/, async r => { const u = new URL(r.request().url()); if (u.host !== 'demanda-api.appalex47.workers.dev') return r.abort(); const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'content-type': 'application/json' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); return r.fulfill({ status: 200, headers: h, body: JSON.stringify(u.pathname === '/ofertas' ? { ofertas: [] } : u.pathname === '/promociones' ? { promos: [] } : u.pathname === '/plan' ? { plan: [] } : { filas: [] }) }); });
  await ctx.addInitScript(t => { window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'jwt' } } }), signInAnonymously: async () => ({}) }, rpc: async n => n === 'calendario_temporada' ? { data: t, error: null } : { data: true } }) }; }, temp);
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + RAIZ + '/herramientas/Calendario.html'); await pg.waitForTimeout(1500);
  await pg.click('#tab-mes'); await pg.waitForTimeout(300);
  const enero = await pg.evaluate(() => [...document.querySelectorAll('#sel-mes option')].map(o => o.value).find(v => v.endsWith('-01')));
  await pg.selectOption('#sel-mes', enero); await pg.waitForTimeout(300);
  const tx = await pg.locator('main').innerText();
  ok('aparece «Lo que sí se mueve en enero»', /Lo que sí se mueve en enero/.test(tx), tx.slice(0, 300));
  ok('lo más vendido del enero pasado: Protector invierno con venta real', /Lo que más vendió en Enero/.test(tx) && /Protector invierno[\s\S]{0,80}\$9,000/.test(tx), tx.slice(-900));
  ok('«También suben»: Plano de marzo, firme', /También suben en enero[\s\S]*Plano de marzo[\s\S]{0,80}firme/.test(tx), tx.slice(-900));
  ok('categoría en pico con su producto', /Vitaminas , Minerales[\s\S]{0,40}× lo normal/.test(tx) && /Con qué aprovechar las categorías en pico/.test(tx));
  ok('el producto constante no aparece como «suben»', !/También suben en enero[\s\S]*Constante[\s\S]{0,60}× su mes típico/.test(tx));
  await pg.screenshot({ path: process.env.CAPTURA || '/tmp/calendario-vender.png', fullPage: true });
  ok('por defecto se proponen todos los productos que dicta el calendario, incluida la alta especialidad, y el filtro «solo venta libre» está apagado', /Antirretroviral de alta especialidad/.test(tx) && /Ver solo venta libre/.test(tx) && !(await pg.isChecked('#chk-promo')), tx.slice(-1200));
  ok('la sección fusionada «Qué proponer en enero» trae los temas con su certeza', /Qué proponer en enero/.test(tx) && !/Posible por la temporada en enero/.test(tx) && /Verificado con fuente/.test(tx) && /Criterio general/.test(tx) && /Hipótesis por comprobar/.test(tx), tx.slice(0, 600));
  ok('la fuente verificada es un enlace con fecha de consulta', await pg.locator('main a[href^="https://www.nmas.com.mx"]').count() === 1 && /consultada/.test(tx));
  ok('Respiratorios: sus ventas lo confirman (sube los dos años)', /Respiratorios[^\n]*2\.5\d×[^\n]*2\.5\d×[^\n]*Tus ventas lo confirman/.test(tx), tx.match(/Respiratorios[^\n]*/g));
  ok('Endocrinología: sin patrón (un año sí y otro no) y pide validar con Regulatorio', /Endocrinología[^\n]*Sin patrón/.test(tx) && /Validar con Regulatorio/.test(tx), tx.match(/Endocrinología[^\n]*/g));
  ok('una categoría del contexto sin ventas lo dice (Gastroenterología)', /Gastroenterología[^\n]*Sin ventas de esa categoría/.test(tx));
  ok('las ideas «Para probar» son filas con su SKU y su motivo dentro del tema (Redoxon en Defensas)', await pg.evaluate(() => { const tr = [...document.querySelectorAll('#copiar-caja tr')].find(x => /Redoxon/i.test(x.innerText) && /Idea para probar|Idea:/.test(x.innerText)); return !!tr; }), tx.slice(0, 300));
  ok('el tema «Defensas, energía y descanso» agrupa sus productos y las ideas sin SKU (Ambroxol va en Respiratorios)', await pg.evaluate(() => { const g = [...document.querySelectorAll('#copiar-caja th[scope=rowgroup]')]; const d = g.find(x => /Defensas, energía/.test(x.innerText)), r = g.find(x => /temporada respiratoria/.test(x.innerText)); return !!d && !!r && /\d+ producto/.test(d.innerText) && /OTC/.test(d.innerText); }));
  ok('Endocrinología aparece como tema, con aviso de Regulatorio y sin ideas para probar', await pg.evaluate(() => { const g = [...document.querySelectorAll('#copiar-caja th[scope=rowgroup]')].find(x => /Salud metabólica/.test(x.innerText)); return !!g && /Validar con Regulatorio/.test(g.innerText); }));
  ok('lo flojo en ventas invita a probar', /candidato para probar/.test(tx), tx.match(/Sin ventas de esa categoría[^\n]*/g));
  // ---- «Para copiar y pegar»: lista con SKU, evidencia y textos para Excel y parrilla ----
  await pg.evaluate(() => { window.__copiado = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__copiado.push(t); } }, configurable: true }); });
  const caja = pg.locator('#copiar-caja'), txc = await caja.innerText();
  ok('aparece «Qué proponer en enero» con sus botones', /Qué proponer en enero/.test(txc) && await pg.locator('[data-a="copiar-excel"]').count() === 1 && await pg.locator('[data-a="copiar-texto"]').count() === 1, txc.slice(0, 300));
  ok('cada fila dice dónde promocionar según OTC / No OTC', await pg.evaluate(() => { const f = re => [...document.querySelectorAll('#copiar-caja tr')].find(x => re.test(x.innerText)); const e = f(/Protector invierno/), a = f(/Antirretroviral/); return !!e && /Dónde: Banner onsite específico/.test(e.innerText) && !!a && /Dónde: Oferta de producto/.test(a.innerText); }));
  ok('la lista trae el SKU y el producto real del mes (E1 Protector invierno)', /E1/.test(txc) && /Protector invierno/.test(txc), txc.slice(0, 600));
  ok('E1 vendió 60 unidades en enero y 8 veces su mes típico: validado con tus ventas', await pg.evaluate(() => { const tr = [...document.querySelectorAll('#copiar-caja tr')].find(x => /Protector invierno/.test(x.innerText)); return !!tr && /Validado con tus ventas/.test(tr.innerText) && /60 u\./.test(tr.innerText); }));
  ok('la alta especialidad entra a la lista marcada «Solo oferta» y E1 como «Banner específico»', await pg.evaluate(() => { const f = re => [...document.querySelectorAll('#copiar-caja tr')].find(x => re.test(x.innerText)); const a = f(/Antirretroviral/), e = f(/Protector invierno/); return !!a && /Solo oferta/.test(a.innerText) && !!e && /Banner específico/.test(e.innerText); }), txc.slice(0, 300));
  ok('la idea Redoxon se encuentra en tus productos (SKU V1) y las ideas sin coincidencia lo dicen', /V1/.test(txc) && /Idea: [^\n]*Redoxon/.test(txc) && /No está entre tus 1,000 de mayor venta/.test(txc), txc.slice(0, 500));
  ok('el resumen declara cuántos validados, cuántos sin repunte y cuántas ideas sin coincidencia', /validados con tus ventas/.test(txc) && /sin repunte/.test(txc) && /ideas sin SKU con ventas en 13 meses \(consulta del 28\/12\/26\)/.test(txc) && /que no aparecen entre tus 1,000 de mayor venta/.test(txc), txc.slice(0, 500));
  ok('aclara que con pocas unidades no concluye y que «venta libre» queda para Regulatorio', /no para demostrar/.test(txc) && /Regulatorio/.test(txc));
  await pg.click('[data-a="copiar-excel"]'); await pg.waitForTimeout(150);
  const excel = await pg.evaluate(() => window.__copiado[window.__copiado.length - 1] || '');
  ok('Excel: encabezado con SKU, evidencia y columna «Venta libre (Regulatorio)»', /^Categoría\tOferta \/ temporalidad\tIdea\tSKU\tProducto/.test(excel) && /Venta libre \(Regulatorio\)$/m.test(excel.split('\n')[0]), excel.slice(0, 200));
  ok('Excel: todas las filas con 36 columnas y la fila de E1 con su evidencia', excel.split('\n').every(l => l.split('\t').length === 36) && excel.split('\n').some(l => /\tE1\t/.test(l) && /Validado con tus ventas/.test(l)), excel.slice(0, 400));
  ok('Excel: la alta especialidad va como «Solo oferta» y E1 como «Banner específico»', excel.split('\n').some(l => /\tX9\t/.test(l) && /\tNo OTC · Solo oferta\t/.test(l)) && excel.split('\n').some(l => /\tE1\t/.test(l) && /\tOTC · Banner específico\t/.test(l)), excel.slice(0, 500));
  ok('el botón avisa que se copió', /Copiado para Excel/.test(await pg.locator('#toast').innerText()));
  const vista = await pg.inputValue('#copiar-vista');
  ok('texto para la parrilla: título, categoría y línea con SKU', /^ENERO · lista de trabajo/.test(vista) && /VITAMINAS , MINERALES/.test(vista) && /SKU E1 · Protector invierno/.test(vista), vista.slice(0, 300));
  await pg.click('[data-a="copiar-texto"]'); await pg.waitForTimeout(150);
  ok('copiar texto lleva la vista previa', await pg.evaluate(() => window.__copiado[window.__copiado.length - 1].startsWith('ENERO')));
  await pg.uncheck('#copiar-caja input[data-copiar="E1"]'); await pg.waitForTimeout(150);
  ok('al quitar E1 sale de la vista previa y del Excel', !/SKU E1/.test(await pg.inputValue('#copiar-vista')));
  ok('quitar una fila no recarga la página ni cambia de mes', (await pg.inputValue('#sel-mes')) === enero);
  await pg.click('[data-a="copiar-nada"]'); await pg.waitForTimeout(150);
  ok('«Quitar todos» deja la vista previa solo con el título', (await pg.inputValue('#copiar-vista')).trim() === 'ENERO · lista de trabajo (para probar)', await pg.inputValue('#copiar-vista'));
  await pg.click('[data-a="copiar-todo"]'); await pg.waitForTimeout(150);
  ok('«Marcar todos» incluye las ideas sin SKU como «Por revisar en el catálogo»', /Por revisar en el catálogo/.test(await pg.inputValue('#copiar-vista')));
  await pg.screenshot({ path: (process.env.CAPTURA || '/tmp/calendario-vender.png').replace('.png', '-copiar.png'), fullPage: true });
  await pg.check('#chk-promo'); await pg.waitForTimeout(200); const tx2 = await pg.locator('main').innerText();
  ok('con «Ver solo venta libre» la alta especialidad sale de las vistas', !/Antirretroviral de alta especialidad/.test(tx2));
  ok('con «Ver solo venta libre» la lista para copiar tampoco trae la alta especialidad', !/X9/.test(await pg.locator('#copiar-caja').innerText()));
  ok('primero lo que sí se mueve y después la sección «Qué proponer»', tx.indexOf('Lo que sí se mueve en enero') > -1 && tx.indexOf('Lo que sí se mueve en enero') < tx.indexOf('Qué proponer en enero'), [tx.indexOf('Lo que sí se mueve'), tx.indexOf('Qué proponer')]);
  // Página del mes (orden aprobado): categorías, ventas reales, temas y productos, plan, y al final año pasado y productos de temporada. Nada del contenido anterior desaparece.
  const txt =  await pg.locator('main').textContent();   // textContent: «Año pasado» abre plegado y innerText no incluye lo plegado
  ok('la página del mes conserva todo lo anterior y en el orden aprobado', ['Categorías, de más a menos oportunidad', 'Lo que sí se mueve en enero', 'Temas y productos para copiar', 'Ya en el plan', 'Acciones de Enero', 'Productos que suelen subir en Enero'].every(t => txt.includes(t)) && ['Categorías, de más a menos oportunidad', 'Lo que sí se mueve en enero', 'Temas y productos para copiar', 'Ya en el plan', 'Acciones de Enero'].map(t => txt.indexOf(t)).every((p, i, a) => i === 0 || p > a[i - 1]));
  ok('sin errores de página', !errs.length, errs);
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
