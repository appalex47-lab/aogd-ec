-- Tablas de resumen para «Hoy» de Promociones y Calendario.
-- Mismo formato y las mismas reglas de acceso que comercial_estado / demanda_estado: solo dispositivos autorizados con la clave compartida.
-- Solo guardan config.resumenHoy; las acciones se siguen registrando en Comercial.
create table if not exists public.promociones_estado (
  id text primary key default 'principal',
  acciones jsonb default '[]'::jsonb,
  config jsonb default '{}'::jsonb,
  version integer default 1,
  actualizado_en timestamptz default now()
);
create table if not exists public.calendario_estado (
  id text primary key default 'principal',
  acciones jsonb default '[]'::jsonb,
  config jsonb default '{}'::jsonb,
  version integer default 1,
  actualizado_en timestamptz default now()
);
alter table public.promociones_estado enable row level security;
alter table public.calendario_estado enable row level security;
create policy "autorizados leen promociones_estado" on public.promociones_estado for select to authenticated using ((select tablero_es_dispositivo_autorizado()));
create policy "autorizados insertan promociones_estado" on public.promociones_estado for insert to authenticated with check ((select tablero_es_dispositivo_autorizado()));
create policy "autorizados actualizan promociones_estado" on public.promociones_estado for update to authenticated using ((select tablero_es_dispositivo_autorizado())) with check ((select tablero_es_dispositivo_autorizado()));
create policy "autorizados leen calendario_estado" on public.calendario_estado for select to authenticated using ((select tablero_es_dispositivo_autorizado()));
create policy "autorizados insertan calendario_estado" on public.calendario_estado for insert to authenticated with check ((select tablero_es_dispositivo_autorizado()));
create policy "autorizados actualizan calendario_estado" on public.calendario_estado for update to authenticated using ((select tablero_es_dispositivo_autorizado())) with check ((select tablero_es_dispositivo_autorizado()));
