-- Granelado — Tarefa 14: relatório de fim de expediente (R8).
-- Gerável a qualquer momento (não existe "fechamento do dia"). Lista, para um dia no fuso da loja:
--   pending_orders: pedidos do dia ainda aguardando pagamento;
--   inclusions: entradas de estoque do dia;
--   exceptions: avisos de grupo aberto ignorados e tentativas de ler etiqueta inválida.

create function public.end_of_day_report(p_date date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_tz text;
  v_day date;
  v_start timestamptz;
  v_end timestamptz;
  v_pending jsonb;
  v_inclusions jsonb;
  v_exceptions jsonb;
begin
  if not public.has_permission('reports') then
    raise exception 'sem_permissao';
  end if;
  select timezone into v_tz from public.stores where id = v_store;
  v_day := coalesce(p_date, (now() at time zone v_tz)::date);
  v_start := v_day::timestamp at time zone v_tz;
  v_end := (v_day + 1)::timestamp at time zone v_tz;

  select coalesce(jsonb_agg(jsonb_build_object(
           'number', o.number, 'order_date', o.order_date, 'created_at', o.created_at,
           'product_name', p.name, 'sale_unit', p.sale_unit,
           'qty', (select -sum(m.qty) from public.movements m where m.order_id = o.id and m.type = 'sale'),
           'seller_label', case when pr.user_id is null then null
                                else lpad(pr.user_code::text, 4, '0') || ' - ' || pr.name end,
           'note', o.note) order by o.number), '[]'::jsonb)
    into v_pending
    from public.orders o
    join public.products p on p.id = o.product_id
    left join public.profiles pr on pr.user_id = o.seller_id and pr.store_id = v_store
   where o.store_id = v_store and o.order_date = v_day and o.status = 'awaiting_payment';

  select coalesce(jsonb_agg(jsonb_build_object(
           'group_code', g.code, 'sku', p.sku, 'product_name', p.name, 'sale_unit', p.sale_unit,
           'moved_at', m.created_at, 'qty', m.qty, 'reason', m.reason,
           'user_label', case when pr.user_id is null then null
                              else lpad(pr.user_code::text, 4, '0') || ' - ' || pr.name end)
           order by m.created_at, g.code, m.id), '[]'::jsonb)
    into v_inclusions
    from public.movements m
    join public.groups g on g.id = m.group_id
    join public.products p on p.id = g.product_id
    left join public.profiles pr on pr.user_id = m.user_id and pr.store_id = v_store
   where m.store_id = v_store and m.type = 'inclusion'
     and m.created_at >= v_start and m.created_at < v_end;

  select coalesce(jsonb_agg(jsonb_build_object(
           'kind', a.action, 'moved_at', a.created_at,
           'user_label', case when pr.user_id is null then null
                              else lpad(pr.user_code::text, 4, '0') || ' - ' || pr.name end,
           'detail', case a.action when 'etiqueta_invalida' then a.after->>'code'
                                   else a.after->>'open_group_code' end,
           'order_number', a.after->>'number') order by a.created_at, a.id), '[]'::jsonb)
    into v_exceptions
    from public.audit_log a
    left join public.profiles pr on pr.user_id = a.user_id and pr.store_id = v_store
   where a.store_id = v_store
     and a.action in ('aviso_grupo_aberto_ignorado', 'etiqueta_invalida')
     and a.created_at >= v_start and a.created_at < v_end;

  return jsonb_build_object('pending_orders', v_pending, 'inclusions', v_inclusions, 'exceptions', v_exceptions);
end
$$;

revoke all on function public.end_of_day_report(date) from public, anon, authenticated;
grant execute on function public.end_of_day_report(date) to authenticated;
