-- Reversión de conciliacion_sku_v1.sql. Solo elimina objetos de esta herramienta; no toca ventas ni otras tablas.
-- Antes de ejecutarla en un entorno con datos reales: exportar conciliacion_auditoria y conciliacion_operacion como evidencia.
begin;
drop function if exists public.conciliacion_aplicar(text,text,text,text,jsonb);
drop function if exists public.conciliacion_revertir(uuid,text);
drop function if exists public.conciliacion_operador_alta(uuid,text,text);
drop function if exists public.conciliacion_operador_baja(uuid,text);
drop table if exists public.conciliacion_auditoria, public.conciliacion_equivalencia, public.conciliacion_operacion, public.conciliacion_operador;
drop function if exists public.conciliacion_rol();
drop function if exists public.conciliacion_nivel(text);
drop function if exists public.conciliacion_inmutable();
commit;
