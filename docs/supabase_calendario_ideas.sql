-- Calendario comercial · «Para copiar y pegar»: busca las ideas del mes (activos y marcas) en TODO el catálogo, no solo en los 1,000 productos de mayor venta.
-- Solo lectura (security invoker: respeta la seguridad por fila de comercial_registros). Es idempotente. Aplicar solo con aprobación;
-- si la función no existe, el tablero sigue con los 1,000 de mayor venta y lo avisa en pantalla.
-- Devuelve las ventas por SKU y mes (mismo formato que calendario_temporada.skus) de los productos que coinciden por nombre con alguno de los términos,
-- con ventas en los últimos 13 meses y de las categorías indicadas (máximo 400 productos, los de mayor venta).

create or replace function public.calendario_ideas_sku(buscar text[], excluir text[], categorias text[])
returns jsonb language sql stable security invoker set search_path = public as $$
  with prod as (
    select sku, (array_agg(producto order by fecha desc))[1] as producto, (array_agg(categoria order by fecha desc))[1] as categoria, sum(venta) as tot,
           translate(lower((array_agg(producto order by fecha desc))[1]), 'áéíóúüñ', 'aeiouun') as p
    from comercial_registros where fecha >= (current_date - interval '13 months') group by sku),
  sel as (
    select sku, producto, categoria from prod
    where categoria = any(array(select left(c, 60) from unnest(categorias) c limit 40))
      and exists (select 1 from unnest(buscar) b where length(b) >= 3 and position(left(b, 60) in p) > 0)
      and not exists (select 1 from unnest(excluir) e where length(e) >= 3 and position(left(e, 60) in p) > 0)
    order by tot desc, sku limit 400)
  select jsonb_build_object('skus', coalesce(jsonb_agg(to_jsonb(x) order by x.sku, x.mes), '[]'::jsonb))
  from (select r.sku, s.producto, s.categoria, left(r.fecha::text, 7) as mes, sum(r.unidades)::float8 as unidades, sum(r.venta)::float8 as venta
        from comercial_registros r join sel s on s.sku = r.sku group by r.sku, s.producto, s.categoria, left(r.fecha::text, 7)) x;
$$;

revoke all on function public.calendario_ideas_sku(text[], text[], text[]) from public, anon;
grant execute on function public.calendario_ideas_sku(text[], text[], text[]) to authenticated;
