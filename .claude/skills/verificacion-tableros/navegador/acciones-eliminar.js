// Acciones · eliminar una acción: confirmación, borrado en su herramienta con control de versión, conflicto y acción ya inexistente.
const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), T = []; const ok = (n, c, x) => { T.push(!!c); console.log(c ? 'OK  ' : 'FALLA', n, c ? '' : (x ?? '')); };
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctx.route(/^https?:\/\/(?!file)/, r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.tailwind = {}; });
  await p.goto('file://' + RAIZ + '/herramientas/Acciones.html'); await p.waitForTimeout(800);
  await p.addStyleTag({ content: '.hidden{display:none!important}' });
  const r = await p.evaluate(async () => {
    const o = {}, envios = [];
    const acc = (id, titulo) => ({ id, creada: hoy(), titulo, detalle: '', estatus: 'Pendiente', responsable: 'Ana', fechaCompromiso: hoy(), resultado: '' });
    S.raw = { rd: [], tc: [acc('a1', 'Revisar pauta'), acc('a2', 'Cambiar banner')], co: [acc('a3', 'Ajustar precio')], de: [] }; S.version = { rd: 1, tc: 4, co: 2, de: 1 }; S.cargado = true; NUBE.activo = true;
    let choque = false;
    NUBE.client = { from: t => ({ update: v => ({ eq: () => ({ eq: (c, ver) => ({ select: async () => { envios.push({ t, n: v.acciones.length, ver }); return choque ? { data: [], error: null } : { data: [{ version: ver + 1 }], error: null }; } }) }) }) }) };
    window.cargarOrigen = async () => {};   // el recargo no se prueba aquí
    reconstruir(); render(); o.antes = S.acciones.length;
    abrirEditar('tc', 'a1');
    const vis = id => !document.getElementById(id).classList.contains('hidden');
    o.botonVisible = vis('ed-eliminar') && !vis('ed-confirmar');
    confirmarEliminar(true); o.pideConfirmar = !vis('ed-eliminar') && vis('ed-confirmar') && /no se puede deshacer/.test(document.getElementById('ed-confirmar').textContent);
    confirmarEliminar(false); o.noConserva = vis('ed-eliminar') && !vis('ed-confirmar') && S.acciones.length === o.antes;
    confirmarEliminar(true); await eliminarAccion();
    o.borra = S.acciones.length === o.antes - 1 && !S.acciones.some(a => a.id === 'a1') && S.acciones.some(a => a.id === 'a2') && envios.length === 1 && envios[0].t === 'trafico_estado' && envios[0].n === 1 && envios[0].ver === 4 && S.version.tc === 5;
    o.cierra = !vis('modal-editar');
    o.otrasIntactas = S.raw.co.length === 1 && S.raw.rd.length === 0;
    abrirEditar('tc', 'a2'); o.confirmaOculta = !vis('ed-confirmar') && vis('ed-eliminar');
    choque = true; confirmarEliminar(true); await eliminarAccion();
    o.conflicto = /Otra persona guardó/.test(document.getElementById('ed-error').textContent) && S.raw.tc.some(a => a.id === 'a2') && vis('modal-editar');
    choque = false; S.raw.tc = []; await eliminarAccion();
    o.yaNoExiste = /ya no existe/.test(document.getElementById('ed-error').textContent);
    return o;
  });
  Object.entries(r).forEach(([k, v]) => ok(k, v === true || (typeof v === 'number'), v));
  ok('sin errores de página', !errs.length, errs.join('|'));
  await b.close(); process.exit(T.every(Boolean) ? 0 : 1);
})();
