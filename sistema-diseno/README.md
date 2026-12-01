# Sistema de diseño AOGD

Una sola base visual para el portal y las cinco herramientas. Reemplaza los estilos sueltos (Tailwind por clase, colores y radios distintos por pantalla) por tokens y componentes compartidos.

## Contenido
| Archivo | Para qué sirve |
|---|---|
| `tokens.css` | Color, tipografía, espacio, radios, controles y movimiento. Modo claro y oscuro. |
| `componentes.css` | 37 componentes con prefijo `ds-`. Solo usa los tokens; no tiene colores propios. |
| `guia.html` | Guía viva: cada componente funcionando, los tokens con su contraste y el mapa del inventario. |
| `verificar_sistema.js` | 22 pruebas automáticas (contraste, tamaños, foco, desbordes, teclado, componentes). |

Abrir la guía: `guia.html` en cualquier navegador. Probar: `NODE_PATH=/opt/node-tools/node_modules node sistema-diseno/verificar_sistema.js`.

## Reglas
1. **Una sola tipografía** (Inter con respaldo del sistema) y la escala de tamaños: 12 · 13 · 14 · 15 · 16 · 18 · 20 · 24 · 30. Nada baja de 12 px.
2. **Un solo acento.** Verde, rojo y ámbar significan estado (en pacing, fuera de pacing, vigilar) y nunca decoran.
3. **Dos radios** (8 px tarjetas, 6 px controles) y la píldora para estados. Sin sombras salvo en cajón y globo de ayuda.
4. **Tablas para comparar, desplegables para el detalle, cajón lateral para fichas.**
5. **Teclado y lector de pantalla:** foco visible en todo, estados con `aria-pressed`, `aria-selected`, `aria-expanded`, cajón con foco atrapado de regreso.
6. **Contraste ≥ 4.5:1** en texto, en claro y oscuro (lo mide la guía y lo verifican las pruebas).
7. **Táctil:** controles de 44 px de alto en pantallas táctiles; 36 px en escritorio.
8. **Sin emojis como íconos.** Íconos de línea, una sola familia.
9. **Textos cortos, con verbo, desde quien los usa.**
10. **No se quita una función para que se vea más limpio.** Se simplifica la forma, no la función (ver `docs/inventario_funcionalidades.md`).

## Estado de la adopción
El portal completo usa el sistema (marco, Hoy, Gerente, Analista, cadencia, carga de trabajo, cajón lateral y Herramientas) y respeta el modo claro y oscuro del dispositivo. Las cinco herramientas dentro de sus marcos conservan su propio estilo y solo se migran con autorización expresa de quien las gestiona.

## Cómo se adopta
1. El portal carga `tokens.css` y `componentes.css` y sustituye sus clases de Tailwind por `ds-*`, sección por sección, empezando por el marco (barra lateral y glosario).
2. Las herramientas cargan los mismos dos archivos y se migran una a una, solo con autorización expresa de quien las gestiona.
3. Mientras convivan, los componentes `ds-*` no chocan con Tailwind: no comparten nombres.
4. Cada etapa se prueba contra el inventario de funcionalidades: ninguna función desaparece.

## Cambios al sistema
Un color, tamaño o radio nuevo se agrega primero como token en `tokens.css` y se documenta en la guía. Un componente nuevo se agrega a `componentes.css`, a `guia.html` y a la lista de `verificar_sistema.js` (prueba C1).
