-- Tabla de estado del tablero Promociones onsite (herramientas/Promociones.html).
-- Mismo patrón que demanda_estado: una sola fila 'principal', acceso solo para dispositivos autorizados. Idempotente.
create table if not exists public.promociones_estado (
  id text primary key default 'principal' check (id = 'principal'),
  promos jsonb not null default '[]'::jsonb,
  acciones jsonb not null default '[]'::jsonb,
  version integer not null default 1,
  actualizado_en timestamptz not null default now()
);
alter table public.promociones_estado enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename='promociones_estado' and policyname='autorizados leen promociones_estado') then
    create policy "autorizados leen promociones_estado" on public.promociones_estado for select to authenticated using ((select tablero_es_dispositivo_autorizado()));
    create policy "autorizados insertan promociones_estado" on public.promociones_estado for insert to authenticated with check ((select tablero_es_dispositivo_autorizado()));
    create policy "autorizados actualizan promociones_estado" on public.promociones_estado for update to authenticated using ((select tablero_es_dispositivo_autorizado())) with check ((select tablero_es_dispositivo_autorizado()));
    create policy "autorizados borran promociones_estado" on public.promociones_estado for delete to authenticated using ((select tablero_es_dispositivo_autorizado()));
  end if;
end $$;
