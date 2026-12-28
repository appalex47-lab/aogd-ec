-- Calendario comercial y Resumen de Promociones: ventas históricas leídas desde Supabase (donde ya vive Comercial),
-- sin pasar por el Worker ni por Turso. Mismo formato de respuesta que /calc/temporada y /calc/ventas-sku del Worker.
-- SECURITY INVOKER: se aplican las reglas de acceso de comercial_registros (solo dispositivos autorizados).
-- Es idempotente. Aplicar solo con aprobación; el tablero sigue usando el Worker si estas funciones no existen.

create or replace function public.calendario_temporada(top_skus integer default 400)
returns jsonb language sql stable security invoker set search_path = public as $$
  with lim as (select least(greatest(coalesce(top_skus, 400), 1), 1000) as n),
  cat as (select categoria, left(fecha::text, 7) as mes, sum(venta)::float8 as venta, sum(unidades)::float8 as unidades, count(distinct fecha)::int as dias
          from comercial_registros group by 1, 2),
  can as (select canal, left(fecha::text, 7) as mes, sum(venta)::float8 as venta, sum(unidades)::float8 as unidades
          from comercial_registros group by 1, 2),
  top as (select sku from comercial_registros group by sku order by sum(venta) desc, sku limit (select n from lim)),
  sk as (select r.sku, (array_agg(r.producto order by r.fecha desc))[1] as producto, (array_agg(r.categoria order by r.fecha desc))[1] as categoria,
                left(r.fecha::text, 7) as mes, sum(r.unidades)::float8 as unidades, sum(r.venta)::float8 as venta
         from comercial_registros r join top t on t.sku = r.sku group by r.sku, left(r.fecha::text, 7))
  select jsonb_build_object(
    'primera', (select min(fecha)::text from comercial_registros),
    'ultima', (select max(fecha)::text from comercial_registros),
    'categorias', coalesce((select jsonb_agg(to_jsonb(c) order by c.categoria, c.mes) from cat c), '[]'::jsonb),
    'canales', coalesce((select jsonb_agg(to_jsonb(c) order by c.canal, c.mes) from can c), '[]'::jsonb),
    'skus', coalesce((select jsonb_agg(to_jsonb(s) order by s.sku, s.mes) from sk s), '[]'::jsonb));
$$;

create or replace function public.calendario_ventas_sku(skus text[], desde date)
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object('filas', coalesce(jsonb_agg(to_jsonb(x) order by x.fecha, x.canal, x.sku), '[]'::jsonb))
  from (select fecha::text as fecha, canal, sku, unidades::float8 as unidades, venta::float8 as venta
        from comercial_registros where sku = any((select array(select left(s, 40) from unnest(skus) s limit 500))) and fecha >= desde
        order by fecha, canal, sku limit 60000) x;
$$;

revoke all on function public.calendario_temporada(integer) from public, anon;
revoke all on function public.calendario_ventas_sku(text[], date) from public, anon;
grant execute on function public.calendario_temporada(integer) to authenticated;
grant execute on function public.calendario_ventas_sku(text[], date) to authenticated;
