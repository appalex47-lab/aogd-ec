const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route(/fonts\.|jsdelivr/, r => r.abort());
  // simula caché vieja: ofertas-calculo.js sin BASE_LARGA
  await p.route(/ofertas-calculo\.js/, async r => { let t = require('fs').readFileSync(RAIZ + '/herramientas/ofertas-calculo.js', 'utf8'); t = t.replace(/, BASE_LARGA, DIAS_CERO, DESC_ALTO \}/, ' }'); r.fulfill({ status: 200, contentType: 'application/javascript', body: t }); });
  await p.goto('file://' + RAIZ + '/herramientas/Promociones.html#vista=ofertas'); await p.waitForTimeout(800);
  const txt = (await p.locator('main').innerText()).includes('Ctrl + F5'); await p.click('#btn-demo'); await p.waitForTimeout(300); console.log('aviso de recarga:', txt, 'errores', errs); await b.close(); })();
