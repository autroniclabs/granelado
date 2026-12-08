-- Granelado — Tarefa 12: lista de pedidos para a tela do caixa.
-- O navegador não lê movements nem orders direto; esta função entrega a lista pronta,
-- com produto, quantidade e vendedor. p_pending = true traz os pendentes de dias anteriores.

create function public.orders_overview(p_date date, p_pending boolean default false)
returns table (
  id uuid, number int, order_date date, created_at timestamptz,
  product_id uuid, product_name text, sale_unit text,
  seller_code int, seller_name text, qty numeric, note text,
  status public.order_status, cancel_reason text
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_store uuid := public.current_store();
  v_today date;
begin
  if v_store is null then
    raise exception 'sem_permissao';
  end if;
  if p_pending and not public.has_permission('cancel_refund_order') then
    raise exception 'sem_permissao';
  end if;
  v_today := (now() at time zone (select timezone from public.stores where id = v_store))::date;

  return query
    select o.id, o.number, o.order_date, o.created_at,
           o.product_id, p.name, p.sale_unit,
           pr.user_code, pr.name,
           coalesce((select -sum(m.qty) from public.movements m where m.order_id = o.id and m.type = 'sale'), 0)::numeric,
           o.note, o.status, o.cancel_reason
      from public.orders o
      join public.products p on p.id = o.product_id
      left join public.profiles pr on pr.user_id = o.seller_id
     where o.store_id = v_store
       and case when p_pending
                then o.status = 'awaiting_payment' and o.order_date < v_today
                else o.order_date = coalesce(p_date, v_today) end
     order by o.order_date, o.number;
end
$$;

revoke all on function public.orders_overview(date, boolean) from public, anon, authenticated;
grant execute on function public.orders_overview(date, boolean) to authenticated;
