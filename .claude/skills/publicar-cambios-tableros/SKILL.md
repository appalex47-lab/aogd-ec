---
name: publicar-cambios-tableros
description: Lista de pasos para entregar un cambio en los tableros de herramientas/ o en el Worker — subir el ?v= de los .js, regenerar tailwind.css, correr la verificación, abrir el PR, resolver conflictos tras un squash y aplicar a producción (esquema de Turso y Worker con keep_bindings) solo con aprobación. Úsala al terminar un cambio y antes de abrir un PR, fusionar o desplegar.
---

# Publicar cambios en los tableros

Las páginas se sirven desde GitHub Pages con caché. Un navegador puede mezclar un `.js` nuevo con otro viejo (síntoma: «undefined» o «no concluyente» en todo). Sigue este orden.

## 1. Antes del commit

1. **Subir la versión de los scripts** si cambió algún `.js`: `bash herramientas/version.sh` (reemplaza `?v=` en todos los `.html`). Mantén la guarda al inicio de `promociones-ofertas.js`, que pide recargar con Ctrl + F5 si detecta un cálculo viejo.
2. **Regenerar el CSS** si se agregó o cambió una clase de Tailwind en un `.html` o `.js`: `bash herramientas/construir-css.sh`.
3. **Verificar:** `bash .claude/skills/verificacion-tableros/ejecutar.sh`. No se hace commit con fallas.
4. Si tocaste una fórmula, repasa `dashboard-logic-auditor`; si cambiaste cómo se ve, `board-review-methodology`.

## 2. Commit, rama y PR

- Se desarrolla en la rama que indique la sesión; no se hace PR ni merge sin que el usuario lo pida.
- Mensajes en español, con los renglones de atribución que pida la sesión.
- **Tras un squash-merge, la rama diverge y GitHub marca conflicto** (405 «merge conflicts» o «Base branch was modified»). Procedimiento:
  1. `git fetch origin main && git merge origin/main`
  2. En los archivos en conflicto, conservar la versión de la rama (`git checkout --ours <archivo>`) cuando es un superconjunto de lo ya fusionado; revisar a mano si no.
  3. `bash herramientas/construir-css.sh` (si hubo conflicto en `tailwind.css`, se regenera, no se resuelve a mano).
  4. **Volver a verificar** (`ejecutar.sh`): una fusión automática puede dejar bloques repetidos que ningún conflicto avisa (pasó con el plan comercial en el Worker).
  5. Commit, push sin forzar, y esperar unos segundos a que GitHub recalcule antes de fusionar.
- Fusionar con squash solo a petición expresa: `gh api -X PUT repos/<dueño>/<repo>/pulls/<n>/merge -f merge_method=squash`.

## 3. Producción (solo con aprobación del propietario)

El procedimiento completo está en `worker-turso-endpoints`. Resumen:

1. **Primero el esquema** (idempotente, solo el bloque nuevo) y **después el Worker** (un Worker nuevo sobre tablas ausentes devuelve 502).
2. Worker con `keep_bindings` para conservar variables y secretos; comparar `…/settings` antes y después: los bindings deben ser idénticos.
3. Verificar sin sesión: `/health` 200, rutas nuevas 401, preflight `OPTIONS` 204.
4. Pedir al usuario que abra el tablero y confirme «Sincronizado»: el guardado de punta a punta necesita un dispositivo autorizado.
5. Nunca imprimir tokens de Turso; los de base son de corta duración.

Los cambios solo de tablero (HTML/JS) se publican con el merge a `main`; no requieren tocar producción.
