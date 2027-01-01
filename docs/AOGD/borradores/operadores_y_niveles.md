# Borrador: operadores y niveles del Centro de conciliación de SKU

> Borrador para el visto bueno de Gerencia de e-commerce. **No hay nombres cargados a propósito:** quién opera y con qué nivel lo decide Gerencia, no el desarrollo.

## 1. Qué decide este documento
Quién puede hacer qué cuando el Centro guarde correcciones en la nube. Mientras no haya personas registradas, **nadie puede aplicar nada**. Tampoco se acepta una sesión anónima: cada operador entra con su propia cuenta.

## 2. Los tres niveles
Lo que dice la columna «En el modelo propuesto» sale del script `conciliacion_sku_v1.sql` (aún no aplicado). Preparar propuestas y archivos de trabajo se hace en el navegador y no necesita un permiso aparte en la base.

| Nivel | Idea | En el modelo propuesto |
|---|---|---|
| Consulta | Ve el estado, no cambia nada | Lee operaciones, equivalencias y auditoría |
| Aplica | Confirma lotes de correcciones y puede revertirlos | Aplicar y revertir lotes |
| Admin | Supervisa y da de alta o de baja a los operadores | Igual que aplica, ve la lista de operadores y registra altas y bajas (con motivo, en la auditoría) |

## 3. Cómo se registran los operadores
- **El primer admin** lo registra quien administra Supabase, con SQL y una sola vez, con el nombre que apruebe Gerencia.
- **Los demás** los registra un admin con la función de altas. Un admin **no puede cambiar su propio nivel ni darse de baja**, así siempre queda al menos un admin activo.
- Solo se puede registrar a una cuenta real (con correo), nunca a una sesión anónima.
- Cada alta y baja exige un motivo y queda en la auditoría.

Nota: en una versión anterior de este borrador había cuatro niveles («prepara» no hacía nada en la base) y no había altas. Ya se corrigió en el script y en sus pruebas.

## 4. Quién sugiero que tenga cada nivel (criterio, no nombres)
- **Aplica:** pocas personas de Comercial que conocen el catálogo y responden por él. Conviene al menos dos, para que haya respaldo.
- **Consulta:** quien necesita ver el avance sin cambiarlo, por ejemplo gerencia, Regulatorio o Soporte.
- **Admin:** una persona de confianza con visión de todo el proceso, y de preferencia una segunda como respaldo.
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
- Cuando alguien deja el área, un admin lo da de baja; su historial se conserva.

| Regla | ¿De acuerdo? | Comentario |
|---|---|---|
| Mínimo dos personas con nivel «aplica» | ☐ Sí  ☐ No |  |
| Quien propone no aplica su propio lote | ☐ Sí  ☐ No |  |
| Revisión trimestral de la lista de operadores | ☐ Sí  ☐ No |  |

## 7. Lo que este documento no cambia
No da acceso a nadie, no aplica el script y no toca el portal. Sirve para que Gerencia decida; después se pasa la lista aprobada a quien administra Supabase (ver el borrador de solicitud a Supabase).
