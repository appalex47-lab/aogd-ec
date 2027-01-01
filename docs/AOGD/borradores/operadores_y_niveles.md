# Borrador: operadores y niveles del Centro de conciliación de SKU

> Borrador para el visto bueno de Gerencia de e-commerce. **No hay nombres cargados a propósito:** quién opera y con qué nivel lo decide Gerencia, no el desarrollo.

## 1. Qué decide este documento
Quién puede hacer qué cuando el Centro guarde correcciones en la nube. Mientras no haya personas registradas, **nadie puede aplicar nada**. Tampoco se acepta una sesión anónima: cada operador entra con su propia cuenta.

## 2. Los cuatro niveles y lo que permiten hoy
Lo que dice la columna «En el modelo propuesto» sale del script `conciliacion_sku_v1.sql` (aún no aplicado).

| Nivel | Idea | En el modelo propuesto |
|---|---|---|
| Consulta | Ve el estado, no cambia nada | Lee operaciones, equivalencias y auditoría |
| Prepara | Arma propuestas y archivos de trabajo | Igual que consulta: la base no le da ningún permiso extra |
| Aplica | Confirma lotes de correcciones y puede revertirlos | Aplicar y revertir lotes |
| Admin | Supervisa a los operadores | Igual que aplica, y además ve la lista de operadores |

## 3. Dos cosas que conviene decidir antes de registrar a nadie
1. **«Prepara» no se distingue de «consulta» en la base.** Hoy preparar propuestas ocurre en el navegador, sin guardar en la nube. Opciones: (a) quitar el nivel y dejar tres; (b) dejarlo y que más adelante tenga permisos propios. *Recomiendo (a): un nivel sin efecto confunde.*
2. **El script no trae una forma de dar de alta operadores.** La tabla no admite escritura directa, así que hoy los registraría quien administra Supabase, con la lista que apruebe Gerencia. Un «admin» no puede dar de alta a otros. Conviene decidir si eso está bien o si se construye una pantalla de altas en otra fase.

## 4. Quién sugiero que tenga cada nivel (criterio, no nombres)
- **Aplica:** pocas personas de Comercial que conocen el catálogo y responden por él. Conviene al menos dos, para que haya respaldo.
- **Consulta:** quien necesita ver el avance sin cambiarlo, por ejemplo gerencia, Regulatorio o Soporte.
- **Admin:** una persona de confianza con visión de todo el proceso.
- **Separación de funciones:** quien propone una corrección y quien la aplica, idealmente, no son la misma persona. Hoy el script no lo obliga; es una regla de proceso.

## 5. Tabla para llenar (Gerencia de e-commerce)
| Persona | Área | Correo de cuenta propia | Nivel | Aprobó | Fecha |
|---|---|---|---|---|---|
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |

## 6. Reglas de operación a confirmar
- Cada corrección pide un motivo de al menos 5 caracteres.
- Una corrección ya registrada no se sobrescribe sin marcarlo a propósito.
- Un lote solo se revierte si no hay correcciones posteriores sobre los mismos registros.
- Toda acción queda en una auditoría que no se puede editar ni borrar.
- Cuando alguien deja el área, Supabase lo marca como inactivo; su historial se conserva.

| Regla | ¿De acuerdo? | Comentario |
|---|---|---|
| Mínimo dos personas con nivel «aplica» | ☐ Sí  ☐ No |  |
| Quien propone no aplica su propio lote | ☐ Sí  ☐ No |  |
| Revisión trimestral de la lista de operadores | ☐ Sí  ☐ No |  |

## 7. Lo que este documento no cambia
No da acceso a nadie, no aplica el script y no toca el portal. Sirve para que Gerencia decida; después se pasa la lista aprobada a quien administra Supabase (ver el borrador de solicitud a Supabase).
