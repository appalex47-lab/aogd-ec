-- Centro de conciliación de SKU · persistencia v1 · PROPUESTA (NO APLICADA EN PRODUCCIÓN)
-- Se probó solo contra un PostgreSQL local temporal con un esquema «auth» simulado (ver pruebas-pg/conciliacion-sku-pg.sh).
-- Requiere aprobación humana antes de aplicarse en Supabase. No toca comercial_registros ni comercial_lineas.
-- Reversión completa: conciliacion_sku_v1_rollback.sql (solo hay datos de esta herramienta).
--
-- Identidad: hoy TODAS las sesiones son anónimas (sin correo). Este modelo exige una sesión NO anónima registrada
-- en conciliacion_operador por un administrador. Hasta que exista esa configuración nadie puede aplicar nada.
-- Roles (los define Gerencia, no se inventan): consulta < aplica < admin. Preparar propuestas ocurre en el navegador y no necesita permiso en la base.
-- Altas y bajas de operadores: solo un admin, con motivo y en la auditoría. El PRIMER admin lo registra quien administra Supabase (una sola vez, con SQL).

begin;

create table public.conciliacion_operador (
  user_id uuid primary key references auth.users(id),
  rol text not null check (rol in ('consulta','aplica','admin')),
  activo boolean not null default true,
  alta_por uuid references auth.users(id),
  alta_en timestamptz not null default now()
);

create table public.conciliacion_operacion (
  id uuid primary key default gen_random_uuid(),
  clave_idempotencia text not null unique check (length(clave_idempotencia) between 8 and 120),
  creado_en timestamptz not null default now(),
  user_id uuid not null,
  rol text not null,
  motivo text not null check (length(btrim(motivo)) >= 5),
  archivo_huella text,
  catalogo_version text,
  estado text not null default 'aplicada' check (estado in ('aplicada','revertida')),
  filas integer not null check (filas >= 0),
  aplicadas integer not null default 0,
  sin_cambios integer not null default 0,
  fallidas integer not null default 0,
  errores jsonb not null default '[]',
  revertida_en timestamptz,
  revertida_por uuid,
  motivo_reversion text
);

create table public.conciliacion_equivalencia (
  id uuid primary key default gen_random_uuid(),
  registro_id text not null,
  version integer not null check (version >= 1),
  sku_original text not null,            -- texto: conserva ceros iniciales y notación científica tal cual
  nombre text not null,
  sku_maestro text not null,             -- texto, nunca numérico
  estado text not null check (estado in ('activa','reemplazada','revertida')),
  operacion_id uuid not null references public.conciliacion_operacion(id),
  creado_en timestamptz not null default now(),
  unique (registro_id, version)
);
create unique index conciliacion_una_activa on public.conciliacion_equivalencia (registro_id) where estado = 'activa';

create table public.conciliacion_auditoria (
  n bigint generated always as identity primary key,
  en timestamptz not null default now(),
  user_id uuid,
  evento text not null,
  operacion_id uuid,
  registro_id text,
  previo jsonb,
  nuevo jsonb,
  detalle text
);

create function public.conciliacion_inmutable() returns trigger language plpgsql as $$
begin raise exception 'conciliacion_auditoria es de solo agregar'; end $$;
create trigger conciliacion_auditoria_inmutable before update or delete on public.conciliacion_auditoria
  for each row execute function public.conciliacion_inmutable();

-- Rol efectivo de quien llama: exige sesión no anónima, registrada y activa.
create function public.conciliacion_rol() returns text language sql stable security definer set search_path = '' as $$
  select o.rol from public.conciliacion_operador o
  where o.user_id = (select auth.uid()) and o.activo
    and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false;
$$;
create function public.conciliacion_nivel(r text) returns int language sql immutable as $$
  select case r when 'consulta' then 1 when 'aplica' then 2 when 'admin' then 3 else 0 end;
$$;

-- Aplicar un lote: una transacción, idempotente por clave, con versión esperada por fila (detecta cambios concurrentes).
-- p_filas: [{registro_id, sku_original, nombre, sku_maestro, version_esperada, sobrescribir}]
create function public.conciliacion_aplicar(p_clave text, p_motivo text, p_archivo_huella text, p_catalogo_version text, p_filas jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_rol text := public.conciliacion_rol(); v_uid uuid := (select auth.uid());
  v_op public.conciliacion_operacion; f jsonb; v_act public.conciliacion_equivalencia; v_ver int;
  v_ap int := 0; v_sc int := 0; v_fa int := 0; v_err jsonb := '[]'; v_motivo text;
begin
  if public.conciliacion_nivel(v_rol) < 2 then raise exception 'sin_permiso: aplicar correcciones requiere rol aplica o admin' using errcode = '42501'; end if;
  if p_motivo is null or length(btrim(p_motivo)) < 5 then raise exception 'motivo_requerido'; end if;
  if jsonb_typeof(p_filas) <> 'array' or jsonb_array_length(p_filas) = 0 then raise exception 'lote_vacio'; end if;
  if jsonb_array_length(p_filas) > 5000 then raise exception 'lote_demasiado_grande: máximo 5000 filas'; end if;
  perform pg_advisory_xact_lock(hashtext('conciliacion_op:' || p_clave));
  select * into v_op from public.conciliacion_operacion where clave_idempotencia = p_clave;
  if found then return jsonb_build_object('operacion_id', v_op.id, 'repetida', true, 'aplicadas', v_op.aplicadas, 'sin_cambios', v_op.sin_cambios, 'fallidas', v_op.fallidas, 'errores', v_op.errores); end if;
  insert into public.conciliacion_operacion (clave_idempotencia, user_id, rol, motivo, archivo_huella, catalogo_version, filas)
    values (p_clave, v_uid, v_rol, btrim(p_motivo), p_archivo_huella, p_catalogo_version, jsonb_array_length(p_filas)) returning * into v_op;
  for f in select * from jsonb_array_elements(p_filas) loop
    v_motivo := null;
    if coalesce(f->>'registro_id','') = '' or coalesce(f->>'sku_maestro','') = '' or coalesce(f->>'sku_original','') = '' or coalesce(f->>'nombre','') = '' then v_motivo := 'fila_incompleta';
    elsif f->>'sku_maestro' !~ '^[0-9A-Za-z._-]{1,40}$' then v_motivo := 'sku_maestro_invalido';
    else
      perform pg_advisory_xact_lock(hashtext('conciliacion_reg:' || (f->>'registro_id')));
      select * into v_act from public.conciliacion_equivalencia where registro_id = f->>'registro_id' and estado = 'activa';
      v_ver := coalesce(v_act.version, 0);
      if coalesce((f->>'version_esperada')::int, -1) <> v_ver then v_motivo := 'obsoleta: el registro cambió desde que se preparó el archivo';
      elsif found and v_act.sku_maestro = f->>'sku_maestro' then v_sc := v_sc + 1; continue;
      elsif found and coalesce((f->>'sobrescribir')::boolean, false) = false then v_motivo := 'ya_corregida: marca «sobrescribir» para reemplazar una corrección vigente';
      end if;
    end if;
    if v_motivo is not null then
      v_fa := v_fa + 1; v_err := v_err || jsonb_build_array(jsonb_build_object('registro_id', f->>'registro_id', 'motivo', v_motivo));
      insert into public.conciliacion_auditoria (user_id, evento, operacion_id, registro_id, detalle) values (v_uid, 'fila_rechazada', v_op.id, f->>'registro_id', v_motivo);
      continue;
    end if;
    if v_act.id is not null then update public.conciliacion_equivalencia set estado = 'reemplazada' where id = v_act.id; end if;
    insert into public.conciliacion_equivalencia (registro_id, version, sku_original, nombre, sku_maestro, estado, operacion_id)
      values (f->>'registro_id', v_ver + 1, f->>'sku_original', f->>'nombre', f->>'sku_maestro', 'activa', v_op.id);
    insert into public.conciliacion_auditoria (user_id, evento, operacion_id, registro_id, previo, nuevo)
      values (v_uid, 'fila_aplicada', v_op.id, f->>'registro_id', case when v_act.id is null then null else jsonb_build_object('sku_maestro', v_act.sku_maestro, 'version', v_act.version) end, jsonb_build_object('sku_maestro', f->>'sku_maestro', 'version', v_ver + 1));
    v_ap := v_ap + 1;
  end loop;
  update public.conciliacion_operacion set aplicadas = v_ap, sin_cambios = v_sc, fallidas = v_fa, errores = v_err where id = v_op.id;
  insert into public.conciliacion_auditoria (user_id, evento, operacion_id, detalle) values (v_uid, 'operacion', v_op.id, v_ap || ' aplicadas, ' || v_sc || ' sin cambios, ' || v_fa || ' fallidas');
  return jsonb_build_object('operacion_id', v_op.id, 'repetida', false, 'aplicadas', v_ap, 'sin_cambios', v_sc, 'fallidas', v_fa, 'errores', v_err);
end $$;

-- Revertir una operación completa: devuelve cada registro a su versión previa. Solo si nada posterior la reemplazó.
create function public.conciliacion_revertir(p_operacion uuid, p_motivo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_rol text := public.conciliacion_rol(); v_uid uuid := (select auth.uid()); v_op public.conciliacion_operacion; e public.conciliacion_equivalencia; n int := 0; v_prev public.conciliacion_equivalencia;
begin
  if public.conciliacion_nivel(v_rol) < 2 then raise exception 'sin_permiso' using errcode = '42501'; end if;
  if p_motivo is null or length(btrim(p_motivo)) < 5 then raise exception 'motivo_requerido'; end if;
  select * into v_op from public.conciliacion_operacion where id = p_operacion for update;
  if not found then raise exception 'operacion_inexistente'; end if;
  if v_op.estado = 'revertida' then return jsonb_build_object('operacion_id', v_op.id, 'revertidas', 0, 'repetida', true); end if;
  if exists (select 1 from public.conciliacion_equivalencia a join public.conciliacion_equivalencia b on b.registro_id = a.registro_id and b.version > a.version
             where a.operacion_id = p_operacion and b.operacion_id <> p_operacion) then raise exception 'reversion_bloqueada: hay correcciones posteriores sobre estos registros; revierte primero las más recientes'; end if;
  for e in select * from public.conciliacion_equivalencia where operacion_id = p_operacion and estado = 'activa' loop
    update public.conciliacion_equivalencia set estado = 'revertida' where id = e.id;
    select * into v_prev from public.conciliacion_equivalencia where registro_id = e.registro_id and version = e.version - 1;
    if found then update public.conciliacion_equivalencia set estado = 'activa' where id = v_prev.id; end if;
    insert into public.conciliacion_auditoria (user_id, evento, operacion_id, registro_id, previo, nuevo, detalle)
      values (v_uid, 'fila_revertida', p_operacion, e.registro_id, jsonb_build_object('sku_maestro', e.sku_maestro, 'version', e.version), case when v_prev.id is null then null else jsonb_build_object('sku_maestro', v_prev.sku_maestro, 'version', v_prev.version) end, btrim(p_motivo));
    n := n + 1;
  end loop;
  update public.conciliacion_operacion set estado = 'revertida', revertida_en = now(), revertida_por = v_uid, motivo_reversion = btrim(p_motivo) where id = p_operacion;
  return jsonb_build_object('operacion_id', p_operacion, 'revertidas', n, 'repetida', false);
end $$;

-- Altas y bajas de operadores (solo admin). Nadie cambia su propio rol: siempre queda al menos un admin activo (quien opera).
create function public.conciliacion_operador_alta(p_usuario uuid, p_rol text, p_motivo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_prev public.conciliacion_operador;
begin
  if public.conciliacion_nivel(public.conciliacion_rol()) < 3 then raise exception 'sin_permiso: solo admin' using errcode = '42501'; end if;
  if p_motivo is null or length(btrim(p_motivo)) < 5 then raise exception 'motivo_requerido'; end if;
  if p_rol is null or p_rol not in ('consulta','aplica','admin') then raise exception 'rol_invalido'; end if;
  if p_usuario is null or p_usuario = v_uid then raise exception 'no_puede_cambiar_su_propio_rol'; end if;
  if not exists (select 1 from auth.users u where u.id = p_usuario and coalesce(u.is_anonymous, false) = false) then raise exception 'usuario_invalido: debe existir y no ser anonimo'; end if;
  select * into v_prev from public.conciliacion_operador where user_id = p_usuario for update;
  insert into public.conciliacion_operador (user_id, rol, activo, alta_por) values (p_usuario, p_rol, true, v_uid)
    on conflict (user_id) do update set rol = excluded.rol, activo = true;
  insert into public.conciliacion_auditoria (user_id, evento, registro_id, previo, nuevo, detalle)
    values (v_uid, 'operador_alta', p_usuario::text, to_jsonb(v_prev), jsonb_build_object('rol', p_rol, 'activo', true), btrim(p_motivo));
  return jsonb_build_object('usuario', p_usuario, 'rol', p_rol, 'activo', true);
end $$;

create function public.conciliacion_operador_baja(p_usuario uuid, p_motivo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_prev public.conciliacion_operador;
begin
  if public.conciliacion_nivel(public.conciliacion_rol()) < 3 then raise exception 'sin_permiso: solo admin' using errcode = '42501'; end if;
  if p_motivo is null or length(btrim(p_motivo)) < 5 then raise exception 'motivo_requerido'; end if;
  if p_usuario is null or p_usuario = v_uid then raise exception 'no_puede_cambiar_su_propio_rol'; end if;
  select * into v_prev from public.conciliacion_operador where user_id = p_usuario for update;
  if not found then raise exception 'operador_inexistente'; end if;
  update public.conciliacion_operador set activo = false where user_id = p_usuario;
  insert into public.conciliacion_auditoria (user_id, evento, registro_id, previo, nuevo, detalle)
    values (v_uid, 'operador_baja', p_usuario::text, to_jsonb(v_prev), jsonb_build_object('rol', v_prev.rol, 'activo', false), btrim(p_motivo));
  return jsonb_build_object('usuario', p_usuario, 'activo', false);
end $$;

-- Seguridad: nada se escribe directo; solo por las funciones. Lectura según rol.
alter table public.conciliacion_operador enable row level security;
alter table public.conciliacion_operacion enable row level security;
alter table public.conciliacion_equivalencia enable row level security;
alter table public.conciliacion_auditoria enable row level security;
create policy leen_operacion on public.conciliacion_operacion for select to authenticated using (public.conciliacion_nivel((select public.conciliacion_rol())) >= 1);
create policy leen_equivalencia on public.conciliacion_equivalencia for select to authenticated using (public.conciliacion_nivel((select public.conciliacion_rol())) >= 1);
create policy leen_auditoria on public.conciliacion_auditoria for select to authenticated using (public.conciliacion_nivel((select public.conciliacion_rol())) >= 1);
create policy admin_lee_operadores on public.conciliacion_operador for select to authenticated using (public.conciliacion_nivel((select public.conciliacion_rol())) = 3 or user_id = (select auth.uid()));
revoke all on public.conciliacion_operador, public.conciliacion_operacion, public.conciliacion_equivalencia, public.conciliacion_auditoria from anon, authenticated, public;
grant select on public.conciliacion_operador, public.conciliacion_operacion, public.conciliacion_equivalencia, public.conciliacion_auditoria to authenticated;
revoke all on function public.conciliacion_aplicar(text,text,text,text,jsonb), public.conciliacion_revertir(uuid,text), public.conciliacion_rol(), public.conciliacion_operador_alta(uuid,text,text), public.conciliacion_operador_baja(uuid,text) from public, anon;
grant execute on function public.conciliacion_aplicar(text,text,text,text,jsonb), public.conciliacion_revertir(uuid,text), public.conciliacion_rol(), public.conciliacion_operador_alta(uuid,text,text), public.conciliacion_operador_baja(uuid,text) to authenticated;

commit;
