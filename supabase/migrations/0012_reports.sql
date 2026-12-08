-- Granelado — Tarefa 13: relatório de movimentações (R17, R20).
-- Cada linha é uma movimentação de UM grupo (um pedido que consome dois grupos gera duas linhas).

-- Índices para o relatório continuar rápido com anos de histórico (já existem: loja+período e grupo).
create index movements_store_user_time_idx on public.movements (store_id, user_id, created_at);
create index movements_store_group_idx on public.movements (store_id, group_id);

create function public.movement_report(
  p_from date, p_to date,
  p_user int default null, p_product uuid default null, p_group int default null,
  p_type public.movement_type default null
) returns table (
  order_number int, group_code int, sku text, product_name text,
  moved_at timestamptz, reason text, user_label text, qty numeric
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_store uuid := public.current_store();
  v_tz text;
  v_start timestamptz;
  v_end timestamptz;
begin
  if not public.has_permission('reports') then
    raise exception 'sem_permissao';
  end if;
  if p_from is null or p_to is null then
    raise exception 'periodo_obrigatorio';
  end if;
  if p_from > p_to then
    raise exception 'periodo_invalido';
  end if;

  -- o período é de datas do fuso da loja: do início do primeiro dia ao início do dia seguinte ao último
  select timezone into v_tz from public.stores where id = v_store;
  v_start := p_from::timestamp at time zone v_tz;
  v_end := (p_to + 1)::timestamp at time zone v_tz;

  return query
    select o.number, g.code, p.sku, p.name, m.created_at, m.reason,
           case when pr.user_id is null then null
                else lpad(pr.user_code::text, 4, '0') || ' - ' || pr.name end,
           m.qty
      from public.movements m
      join public.groups g on g.id = m.group_id
      join public.products p on p.id = g.product_id
      left join public.orders o on o.id = m.order_id
      left join public.profiles pr on pr.user_id = m.user_id and pr.store_id = v_store
     where m.store_id = v_store
       and m.created_at >= v_start and m.created_at < v_end
       and (p_user is null or pr.user_code = p_user)
       and (p_product is null or p.id = p_product)
       and (p_group is null or g.code = p_group)
       and (p_type is null or m.type = p_type)
     order by m.created_at, g.code, m.id;
end
$$;

revoke all on function public.movement_report(date, date, int, uuid, int, public.movement_type)
  from public, anon, authenticated;
grant execute on function public.movement_report(date, date, int, uuid, int, public.movement_type)
  to authenticated;
