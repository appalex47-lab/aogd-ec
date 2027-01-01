---
name: verificacion-tableros
description: Cómo verificar los tableros de herramientas/ antes de entregar o fusionar un cambio — un solo comando corre la revisión de sintaxis (incluye el Worker y los scripts en línea), las pruebas de cálculo (ofertas, calendario, resumen), las del Worker con SQLite local y las de navegador con Playwright. Úsala después de cambiar cualquier .js o .html de herramientas/ o worker/src/index.js, al agregar un cálculo nuevo (para agregarle su prueba) o cuando CI falle.
---

# Verificación de tableros

Un solo comando, desde la raíz del repo:

```bash
bash .claude/skills/verificacion-tableros/ejecutar.sh                  # todo (≈2 min)
bash .claude/skills/verificacion-tableros/ejecutar.sh --sin-navegador  # solo código y cálculo (segundos)
```

Sale con 1 si algo falla y muestra las líneas `FALLA`. En GitHub corre solo (`.github/workflows/verificar.yml`) en cada PR y en `main`.

## Qué cubre

| Capa | Archivo | Qué atrapa |
|---|---|---|
| Sintaxis | `verificar-sintaxis.js` | Errores de carga en `herramientas/*.js`, en el Worker (se revisa como módulo) y en cada `<script>` en línea de los `.html`; `<script src>` que apunta a un archivo que no existe. Atrapa lo que dejan las fusiones, como una declaración repetida. |
| Cálculo | `calculo-ofertas.js`, `calculo-calendario*.js` (cálculo, config, antecedente, sku, unidades, cierre, copiar, parrilla y su cobertura), `calculo-resumen.js` | Fórmulas, umbrales, «sin base», fechas, importación, y que las partes cuadren con el total (1e-6). |
| Worker | `../worker-turso-endpoints/ejemplo-*.mjs` | Rutas con SQLite local: crear, editar, borrar, validación 400 y 401 sin sesión. |
| Navegador | `navegador/*.js` | Recorridos reales en Promociones y Calendario con la nube simulada: ejemplo, carga, sincronía, borrado, caché vieja, móvil, errores de página. |

Las pruebas de navegador no tocan la nube: interceptan el Worker y Supabase. Nunca apuntan a producción.

## Reglas

1. **Todo cálculo nuevo trae su prueba** en `calculo-*.js` (o un archivo nuevo con ese prefijo) y, si cambia lo que se ve, un caso en `navegador/`. Una fórmula que reparte en partes se prueba con una suma numérica, no a ojo.
2. **Casos mínimos:** sin datos (sin `NaN` ni `Infinity`), un solo día, base insuficiente («sin base»), y el modo ejemplo (que no escribe en la nube).
3. **No se desactiva ni se afloja una prueba para ponerla en verde.** Si una expectativa cambia de verdad, se explica en el commit.
4. Los scripts de navegador resuelven la raíz con `RAIZ` (no rutas absolutas) y guardan capturas en la carpeta temporal del sistema. No guardar datos reales de ventas en el repo.
5. Una prueba de navegador es válida si no imprime `FALLA` ni `HAY FALLAS`; usa el formato `ok('nombre', condición, evidencia)`.

## Requisitos
Node 22 o más (el Worker usa `node:sqlite`). El navegador necesita Playwright: en Claude Code ya viene; en otro equipo `npm i -g playwright && npx playwright install chromium`.

Combínala con `dashboard-logic-auditor` (qué verificar en una fórmula) y `publicar-cambios-tableros` (qué hacer después).
