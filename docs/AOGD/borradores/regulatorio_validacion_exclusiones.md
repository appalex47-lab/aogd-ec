# Borrador: validación de la lista de exclusión (para Regulatorio)

> Borrador sin enviar. Lo redacté para que lo revises y lo mandes tú. No contiene datos reales de ventas.

**Asunto:** Validación de productos que no deben comunicarse como banner de venta libre (portal de e-commerce)

Hola, equipo de Regulatorio:

En el portal de e-commerce hay un Calendario comercial que propone qué productos promocionar cada mes. Algunos productos de prescripción o de alta especialidad aparecen con una categoría de venta libre en nuestros datos. Para que no se comuniquen como banner, armamos una lista de exclusión inicial con lo que encontramos. **Esa lista no está validada** y necesitamos que ustedes la confirmen.

## Qué les pedimos
1. Revisar los 9 productos de la tabla y responder, por cada uno, «confirmado» o «quitar».
2. Decir si falta algún producto.
3. Revisar la regla por nombre (punto 2 de abajo) y decir si se queda, se cambia o se quita.
4. Indicar quién en Regulatorio puede confirmar cambios futuros a esta lista.

## 1. Productos excluidos hoy (lista inicial)
Hoy se comunican solo como «oferta», nunca como banner de venta libre. Motivo actual: «Prescripción o alta especialidad (confirmar con Regulatorio)».

| # | SKU | Producto | Por qué lo pusimos | Respuesta de Regulatorio |
|---|---|---|---|---|
| 1 | 7501109930555 | Erleada | Oncología | ☐ Confirmado  ☐ Quitar |
| 2 | 7501072350305 | Clexane | Enoxaparina inyectable | ☐ Confirmado  ☐ Quitar |
| 3 | 7501493802254 | Finatak | Inyectable | ☐ Confirmado  ☐ Quitar |
| 4 | 7506335700156 | Traxacord | Inyectable | ☐ Confirmado  ☐ Quitar |
| 5 | 7502209290808 | Palexia Retard | Opioide | ☐ Confirmado  ☐ Quitar |
| 6 | 7502209291379 | Versatis | Parche de lidocaína | ☐ Confirmado  ☐ Quitar |
| 7 | 8904091146772 | Ryaltris | Suspensión nasal de prescripción | ☐ Confirmado  ☐ Quitar |
| 8 | 7501124184995 | Bacmune | Inmunoterapia | ☐ Confirmado  ☐ Quitar |
| 9 | 7501124184988 | Uromune | Inmunoterapia | ☐ Confirmado  ☐ Quitar |

## 2. Regla por nombre
Si el nombre del producto contiene «iny», «inyectable», «ampolleta» o «amp» (como palabra completa), también se excluye. Motivo mostrado: «Inyectable (por el nombre): suele ser de prescripción; confirmar con Regulatorio».

- Puede dejar fuera productos que sí son de venta libre. Si es el caso, ¿qué regla prefieren?
- Respuesta: ☐ Se queda  ☐ Se cambia a: ______________  ☐ Se quita

## 3. Productos que faltan
SKU, producto y motivo: ________________________________

## 4. Por qué también nos importa para la corrección de SKU
El Centro de conciliación de SKU corrige códigos que Excel dañó (por ejemplo `7.5011E+12`). Cuando un código dañado podría corresponder a uno de estos productos excluidos, la herramienta **no lo propone** y lo marca como «Regulatorio». Así evitamos asignarle a un producto libre el código de uno de prescripción. Mientras la lista no esté validada, ese bloqueo es la postura prudente.

## Lo que no estamos pidiendo
- No pedimos clasificar todo el catálogo ni aprobar textos de comunicación.
- Nadie aplicará cambios de producción con esta respuesta; solo se ajustará la lista en el portal.

**Fecha de respuesta sugerida:** __________  **Responsable de Regulatorio:** __________

Gracias.
