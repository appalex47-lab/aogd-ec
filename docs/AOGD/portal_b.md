# Portal B · Calendario Comercial 2027

Portal B es una segunda versión del portal que incorpora el Calendario Comercial 2027 del PR #294. Portal A (el sitio vigente) no cambia. **Portal B no está publicado.**

## Ruta y estructura
- Ruta: `/portal-b/` (en el sitio actual: `…/aogd-ec/portal-b/`).
- `portal-b/index.html`: **generado** a partir de `../index.html` por `portal-b/construir.js`. Cambian el título, la insignia de versión, el almacenamiento propio y las rutas: las herramientas ajenas al Calendario, `perfiles/` y `sistema-diseno/` se cargan desde la raíz del sitio (`../`); el Calendario se carga desde `portal-b/herramientas/`.
- `portal-b/herramientas/Calendario.html` y `calendario-*.js` (6 módulos): copia del Calendario del PR #294 en el commit de `ORIGEN.json`. Los `.js` son copias idénticas (sha256 verificado). `Calendario.html` tiene solo los cambios enumerados en `CAMBIOS` de `construir.js` (títulos, rutas compartidas, almacenamiento propio, solo lectura e insignia).
- `portal-b/herramientas/tailwind.css`: CSS compilado solo para el Calendario de B (`portal-b/construir-css.sh`).
- `portal-b/ORIGEN.json`: commit de origen y sha256 de cada original y de cada archivo de B. `portal-b/VERSION.json`: versión, commit de origen y fecha de compilación.
- Las demás herramientas (Comercial, Demanda, Tráfico, Promociones, Revisión Diaria, Acciones) **no se duplican**: B las comparte con A. Un cambio en ellas se ve en los dos portales.

## Cómo se identifica la versión
Cada página de B muestra «Portal B · vX.Y.Z · código <commit de origen> · compilado <fecha>» y declara `data-portal="B"` en `<body>`. «Código» es el commit del PR #294 de donde sale el Calendario (un commit no puede contener su propio hash). Portal A no se modificó, así que no muestra marca: la ausencia de la insignia identifica a A.

## Aislamiento: qué sí y qué no (limitación aceptada)
- **Sí:** archivos del Calendario independientes; ninguna página de B carga un archivo del Calendario de A, y viceversa (pruebas `calculo-portal-b.js` y `navegador/portal-b.js`); claves de almacenamiento propias (`portal_b:`) mediante `portal-b-storage.js`, cargado antes que cualquier otro script; `clear()` de B no borra el estado de A.
- **Solo lectura en la nube:** el Calendario de B lee ventas, plan e ideas, pero **no escribe** el plan (Turso `plan_comercial`) ni el resumen (Supabase `calendario_estado`), porque son compartidos con A. El plan que se edita en B queda solo en el equipo (aviso visible).
- **No:** B comparte origen con A (mismo dominio y ruta base), así que no hay aislamiento de origen ni de seguridad. Comparte la sesión de Supabase (claves `sb-…`, a propósito, para no activar de nuevo el dispositivo), el Worker, Turso y Supabase en lectura, y el estado de las herramientas compartidas.

## Compatibilidad con el PR #294
Mismo código y mismos resultados comerciales que el commit `6bcbe98` (clasificación, antecedente de 5 unidades, parámetros, prioridades del tema, producto y bloque, etiqueta de baja confianza, evidencia con configuración, SKU, exclusiones, Excel de 36 columnas). No se cambió ningún parámetro ni exclusión. La prueba determinista de Demanda SEO (`6bcbe98`) pertenece al PR y no a B.

## Regenerar
`bash portal-b/construir.sh [--sellar]` (necesita el commit de origen en el repositorio). Sin `--sellar` la compilación es reproducible; con `--sellar` actualiza la fecha en `VERSION.json`. Después correr la suite: una prueba falla si B se desvía de su origen.

## Publicación (no ejecutada)
1. Revisar el diff de la rama: solo puede cambiar `portal-b/`, sus pruebas y su documentación (lo comprueba `calculo-portal-b.js`).
2. Un merge a `main` redespliega GitHub Pages **completo**: los archivos de A salen idénticos byte a byte, pero ocurre un despliegue. Publica B en `/portal-b/`.
3. Verificar en producción: abrir `/portal-b/`, comprobar la insignia y el Calendario; abrir A y comprobar que no tiene insignia.

## Reversión
Revertir el commit de merge (`git revert -m 1 <merge>`) quita `/portal-b/` y no toca A. No hay estado en la nube que limpiar: B no escribe. Las claves `portal_b:*` quedan en los navegadores que lo usaron y son inofensivas.

## Relación con el PR #294 y estrategia de cierre
- El PR #294 sigue abierto y **sin merge**: su merge publicaría el Calendario nuevo en Portal A.
- Orden recomendado: (1) publicar B (carpeta nueva, A idéntico); (2) validar el Calendario nuevo en B con el equipo; (3) cuando Comercial decida promoverlo, hacer el merge del PR #294 como publicación intencional de A; (4) después retirar `/portal-b/` o regenerarlo.
- Si #294 se cierra sin merge, B conserva el código (procedencia en `ORIGEN.json`) y los siete commits siguen en la rama.
- Ambas ramas modifican `ejecutar.sh` y los `SKILL.md`: se espera un conflicto textual menor al integrar la segunda; se resuelve conservando ambas listas de pruebas.

## Correcciones de la revisión visual (ronda 2)
- **Una sola insignia.** Cada página lleva una insignia en el flujo, al final (ya no flota sobre los controles). El Calendario dentro del marco del índice la oculta; solo se ve la del índice.
- **Aviso de solo lectura permanente** («el plan que captures se guarda solo en este equipo y no se sincroniza con Portal A»), visible a 390, 768 y 1280 px.
- **Mensaje claro cuando falla la lectura del histórico:** explica que la función de lectura de Supabase no respondió y que Portal B no usa el respaldo del Worker. Ofrece «Reintentar» y los datos de ejemplo.
- **Parrilla:** los puntos del carrusel van debajo del botón «Ver productos», no encima; flechas de 44 px y puntos con área de 30×28 px.
- **Casillas** de 24×24 px.
- **Pendiente de autorización:** `apiW()` sigue bloqueando todo lo que no es GET. Permitir los POST de lectura (`/calc/temporada`, `/calc/ventas-sku`) implica una escritura de caché en `demanda_cache` (Turso) y no se implementó.

