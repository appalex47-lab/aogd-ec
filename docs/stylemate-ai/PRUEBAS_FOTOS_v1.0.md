# Módulo fotográfico — protocolo de pruebas con fotos reales

Las pruebas automáticas usan imágenes sintéticas: verifican la lógica, **no** la calidad con ropa real. Este protocolo es lo que falta para poder afirmar que el recorte es confiable.

## Qué fotografiar (30 a 50 fotos)
Una prenda por foto, con el teléfono, en tu casa, sin preparar nada. Cubre variedad, no repitas lo fácil:

| Tipo | Mínimo | Variantes a incluir |
| --- | --- | --- |
| Playeras / camisas / polos | 8 | blanca, negra, estampada, de textura |
| Pantalones / jeans / faldas | 6 | colgados y extendidos |
| Vestidos, suéteres, chamarras, abrigos | 8 | al menos 1 con encaje o transparencia |
| Tenis y zapatos | 5 | en el piso, un par junto |
| Bolsas y accesorios | 4 | con correa o cadena fina |
| **Fotos difíciles a propósito** | 5 | prenda blanca sobre pared/cama blanca; negra sobre fondo oscuro; sombra fuerte; poca luz; borrosa |

Escenarios a mezclar: colgada en gancho/puerta/perchero, extendida en cama/mesa/piso; fondo claro, oscuro, de color y con textura; luz natural y artificial.

## Cómo me las pasas
Lo más simple: tómalas con la app (así se prueba el flujo real) y por cada una anota en una hoja:
`# · prenda · colgada/extendida · fondo · resultado (bien / regular / mal) · qué falló`.
Si quieres que yo las analice, envíame las fotos originales (no capturas de pantalla) y el recorte que te dio la app.

## Criterios de aceptación (medibles)
Se evalúa cada foto con los 10 criterios del encargo (sujeto, fondo, partes completas, bordes, detalles, color, proporción, centrado, consistencia, tiempo). Propuesta de umbrales:

- **Aprobada** = prenda completa, sin fondo visible, sin cortes y bordes naturales.
- ≥ **80 %** de las fotos "fáciles" (fondo liso, buena luz) aprobadas.
- ≥ **60 %** del total aprobadas o con solo retoques menores.
- **0 %** de casos en que la app diga "se ve bien" y el recorte esté mal (falso éxito). Es el criterio más importante.
- Tiempo de procesamiento ≤ **8 s** por foto en tu teléfono.
- Las que fallen se reportan una por una; se ajustan umbrales o se cambia de proveedor, no se esconden.

## Qué aún no está medido
Calidad real de ML Kit sobre ropa, rendimiento y memoria en teléfono, umbrales de nitidez/luz/contraste (son iniciales y se calibran con estas fotos).
