// Genera perfiles/datos.js a partir del contenido que ya vive en index.html (una sola fuente de contenido).
// Uso: node perfiles/extraer.js          (escribe perfiles/datos.js)
//      node perfiles/extraer.js --revisar (falla si datos.js no coincide con index.html)
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..'), H = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
function arreglo(nombre) {
  const i = H.indexOf('const ' + nombre + ' = '); if (i < 0) throw new Error('No encontré ' + nombre + ' en index.html');
  const j = i + ('const ' + nombre + ' = ').length; let d = 0, k = j, ins = null, esc = false;
  for (; k < H.length; k++) { const c = H[k];
    if (ins) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === ins) ins = null; continue; }
    if (c === "'" || c === '"' || c === '`') { ins = c; continue; }
    if (c === '[' || c === '{' || c === '(') d++; if (c === ']' || c === '}' || c === ')') { d--; if (d === 0) break; } }
  return new Function('return ' + H.slice(j, k + 1))();
}
const limpio = s => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
function desde(id) { const i = H.indexOf('id="' + id + '"'); if (i < 0) throw new Error('No encontré #' + id); return i; }
function tabla(id) {   // filas de la primera tabla que sigue al encabezado con ese id
  const i = desde(id), a = H.indexOf('<tbody', i), b = H.indexOf('</tbody>', a); const cuerpo = H.slice(a, b);
  return cuerpo.split(/<tr\b/).slice(1).map(tr => [...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(m => limpio(m[1])));
}
function texto(idDesde, idHasta) { const a = desde(idDesde); return limpio(H.slice(H.indexOf('>', a), H.lastIndexOf('<', desde(idHasta)))); }
function entre(t, ini, fin) { const a = t.indexOf(ini); if (a < 0) throw new Error('No encontré «' + ini + '»'); const b = t.indexOf(fin, a + ini.length); if (b < 0) throw new Error('No encontré «' + fin + '»'); return t.slice(a + ini.length, b).trim(); }
const cab = limpio(H.slice(H.indexOf('>', desde('mgr-panel-estrategia')), H.lastIndexOf('<', desde('h-canales'))));
const reporta = (cab.match(/Reporta a (.*?) Equipo directo/) || [])[1], equipo = (cab.match(/Equipo directo (.*?) Ver su espacio/) || [])[1], modelo = (cab.match(/Modelo y relación transversal (.*)$/) || [])[1];
if (!reporta || !equipo || !modelo) throw new Error('No pude leer el encabezado del Gerente');
function panelHerramienta(id) {
  const i = desde('tool-panel-' + id), h2 = H.indexOf('<h2', i), p = H.indexOf('<p', h2), q = H.indexOf('</p>', p), href = (H.slice(i, i + 3000).match(/data-src="([^"]+)"/) || [])[1] || null;
  return { id, titulo: limpio(H.slice(h2, H.indexOf('</h2>', h2))), descripcion: limpio(H.slice(p, q)), archivo: href };
}
const datos = {
  gerente: {
    lema: entre(cab, 'Canales Digitales', 'Reporta a'),
    marco: entre(texto('h-limites', 'h-si'), 'Propósito del puesto y fronteras de actuación', 'Propósito del puesto:'),
    proposito: entre(texto('h-limites', 'h-si'), 'motor sostenible de crecimiento', 'Ver Matriz RACI'),
    reporta, equipo, modelo,
    canales: arreglo('heroChannels'), objetivos: arreglo('heroGoals'), pilares: arreglo('fourPilarsData'),
    si: tabla('h-si'), no: tabla('h-no'), dimensiones: tabla('h-exito'), clusteres: arreglo('clustersData'), autoridad: arreglo('authorityRows'), rutina: arreglo('routineData')
  },
  analista: {
    marco: entre(texto('h-an-limites', 'h-an-si'), 'Propósito del puesto y fronteras de actuación', 'Propósito del puesto'),
    proposito: texto('h-an-limites', 'h-an-si').split('Causa raíz')[1].trim(), si: tabla('h-an-si'), no: tabla('h-an-no'),
    actividades: arreglo('analystTasksData'), herramientas: arreglo('ecosystemToolsData'), bloques: arreglo('analystBlocks'), cadencias: arreglo('reglasCadencia')
  },
  compartido: {
    procesos: arreglo('processDocsData'), kpis: arreglo('kpisData'), raci: arreglo('raciRows'), fuentes: arreglo('sourceOfTruthRows'), glosario: arreglo('glossaryTerms'),
    tableros: ['tablero', 'trafico', 'comercial', 'demanda', 'promociones', 'calendario', 'acciones', 'guia'].map(panelHerramienta)
  }
};
const salida = '// Generado por perfiles/extraer.js a partir de index.html. No editar a mano: corre `node perfiles/extraer.js`.\nwindow.PERFILES_DATOS = ' + JSON.stringify(datos, null, 1) + ';\n';
const destino = path.join(__dirname, 'datos.js');
if (process.argv.includes('--revisar')) { const actual = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : ''; if (actual !== salida) { console.error('perfiles/datos.js no coincide con index.html: corre node perfiles/extraer.js'); process.exit(1); } console.log('perfiles/datos.js coincide con index.html'); }
else { fs.writeFileSync(destino, salida); console.log('perfiles/datos.js escrito', (salida.length / 1024).toFixed(0) + ' KB'); }
