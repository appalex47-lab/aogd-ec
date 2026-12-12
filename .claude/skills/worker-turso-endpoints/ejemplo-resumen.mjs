// Pruebas del Worker para las fotos semanales del Resumen: /resumen-foto.
// Uso (desde la raíz del repo): node --no-warnings .claude/skills/worker-turso-endpoints/ejemplo-resumen.mjs
import { montar, probador } from './arnes-turso.mjs';
const { llamar } = await montar(); const { ok, listo } = probador();
const d = (x = {}) => ({ of_pct: 12.5, of_extra_dia: 40.2, of_extra_venta: 15000, of_total: 100, of_medidas: 30, of_subieron: 20, of_bajaron: 5, of_cobertura: 30, of_revisar: 4, of_dias: 9, ban_pct: null, ban_incremento: null, ban_medidas: 0, ...x });
let s, j;
[s, j] = await llamar('GET', '/resumen-foto'); ok('sin fotos = lista vacía', s === 200 && j.fotos.length === 0, [s, j]);
[s] = await llamar('PUT', '/resumen-foto', { semana: '2026-12-07', datos: d() }); ok('guarda la foto de un lunes', s === 200);
await llamar('PUT', '/resumen-foto', { semana: '2026-11-30', datos: d({ of_pct: 8 }) });
[, j] = await llamar('GET', '/resumen-foto'); ok('lista: la más reciente primero, con sus datos', j.fotos.length === 2 && j.fotos[0].semana === '2026-12-07' && j.fotos[0].datos.of_pct === 12.5 && j.fotos[0].datos.ban_pct === null, j);
await llamar('PUT', '/resumen-foto', { semana: '2026-12-07', datos: d({ of_pct: 20 }) });
[, j] = await llamar('GET', '/resumen-foto'); ok('reenviar la misma semana actualiza, no duplica', j.fotos.length === 2 && j.fotos[0].datos.of_pct === 20);
for (const [n, b] of [['semana que no es lunes', { semana: '2026-12-08', datos: d() }], ['fecha inválida', { semana: 'ayer', datos: d() }], ['sin datos', { semana: '2026-12-07' }], ['campo no numérico', { semana: '2026-12-07', datos: d({ of_pct: 'mucho' }) }]]) { [s] = await llamar('PUT', '/resumen-foto', b); ok('rechaza ' + n + ' (400)', s === 400, s); }
await llamar('PUT', '/resumen-foto', { semana: '2026-12-14', datos: { of_pct: 1, extra: 'x', otro: { a: 1 } } });
[, j] = await llamar('GET', '/resumen-foto'); ok('ignora campos desconocidos y completa los faltantes con null', Object.keys(j.fotos[0].datos).sort().join() === ['of_pct','of_extra_dia','of_extra_venta','of_total','of_medidas','of_subieron','of_bajaron','of_cobertura','of_revisar','of_dias','ban_pct','ban_incremento','ban_medidas'].sort().join() && j.fotos[0].datos.of_extra_dia === null, j.fotos[0]);
[s] = await llamar('GET', '/resumen-foto', undefined, { sesion: false }); ok('sin sesión = 401', s === 401);
[s] = await llamar('PUT', '/resumen-foto', { semana: '2026-12-07', datos: d() }, { sesion: false }); ok('guardar sin sesión = 401', s === 401);
process.exit(listo() ? 0 : 1);
