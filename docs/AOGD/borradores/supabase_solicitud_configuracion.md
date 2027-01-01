# Borrador: solicitud a quien administra Supabase

> Borrador sin enviar. Lo redacté para que lo revises y lo mandes tú. No incluye llaves ni datos de personas.

**Asunto:** Inicio de sesión por persona y rama de pruebas para el Centro de conciliación de SKU

Hola:

Para que Comercial pueda corregir SKU con control y trazabilidad, necesitamos dos cosas en el proyecto de Supabase del portal. **No pedimos aplicar nada en producción.** Primero se prueba en una rama.

## Por qué
Hoy todas las sesiones del portal son anónimas y se autorizan por dispositivo. En las revisiones de solo lectura vimos: 145 usuarios, todos anónimos y ninguno con correo; 46 dispositivos autorizados. Con eso no podemos saber **quién** hizo una corrección, y por eso la herramienta hoy solo permite «proponer» en el navegador de cada persona. No queremos presentar un dispositivo autorizado como si fuera una persona verificada.

## Solicitud 1: inicio de sesión por persona
- Habilitar un método de inicio de sesión con identidad real (por ejemplo correo con enlace o contraseña). Elijan el que prefiera su política; nosotros no lo fijamos.
- El acceso por dispositivo actual **se queda como está**: los tableros siguen funcionando igual para quien ya lo usa.
- Confirmar cuánto tarda en poder usarse y si requiere dominio de correo corporativo.

## Solicitud 2: una rama de pruebas
- Crear una rama de pruebas (o un proyecto desechable) para aplicar ahí `docs/AOGD/sql/conciliacion_sku_v1.sql`.
- Probarla con dos usuarios reales de prueba y ejecutar también `conciliacion_sku_v1_rollback.sql` para confirmar que se revierte limpia.
- Si no es posible una rama, díganos qué alternativa prefieren. Sin una aprobación escrita de Gerencia no se aplica nada en el proyecto productivo.

## Qué hace el script propuesto
- Crea 4 tablas nuevas: operadores, operaciones, equivalencias y auditoría. La auditoría solo se puede agregar, no editar ni borrar.
- Crea funciones para aplicar un lote de correcciones, para revertirlo y para dar de alta o de baja operadores (solo un admin, con motivo y en la auditoría).
- Exige sesión **no anónima** registrada como operador por un administrador. Mientras no haya operadores, nadie puede aplicar nada.
- **No toca** `comercial_registros` ni `comercial_lineas`. Quita los permisos de escritura directa sobre sus propias tablas.
- Se probó solo en un PostgreSQL local temporal con un esquema de autenticación simulado: 52 de 52 verificaciones. **No se ha probado en Supabase.**

## Lo que necesitamos que revisen
1. Que las funciones con privilegios elevados y sus permisos sean aceptables para su política de seguridad.
2. Que el primer admin lo registre Supabase, con SQL, una sola vez: el script no permite que alguien se dé ese nivel a sí mismo. Los demás los registra un admin desde la función de altas.
3. Que el bloqueo de escritura directa no choque con algo que ya use esas tablas.
4. Qué correos de operadores pueden registrarse (ver tabla de abajo; la llena Gerencia, no Soporte).

## Operadores y niveles (lo define Gerencia de e-commerce)
Niveles: consulta, aplica, admin. No hay nombres cargados a propósito.

| Persona | Correo | Nivel | Autoriza |
|---|---|---|---|
|  |  |  |  |

## Lo que no estamos pidiendo
- Cambiar los dispositivos autorizados ni los tableros actuales.
- Migrar datos ni tocar el catálogo maestro.
- Ninguna acción en producción sin aprobación por escrito.

**Fecha deseada para la rama de pruebas:** __________  **Responsable:** __________

Gracias.
