-- Granelado — Tarefa 11: caixa, cancelamento e estorno (R8, R13).

-- Caixa libera o pedido pago. Só pedido aguardando pagamento.
create function public.release_order(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
begin
  if not public.has_permission('release_order') then
    raise exception 'sem_permissao';
  end if;
  select * into v_order from public.orders
   where id = p_order and store_id = public.current_store() for update;
  if not found then
    raise exception 'pedido_nao_encontrado';
  end if;
  if v_order.status <> 'awaiting_payment' then
    raise exception 'pedido_nao_pendente';
  end if;
  update public.orders set status = 'released' where id = p_order;
  perform public.write_log('pedido_liberado', 'orders', p_order::text, null,
                           jsonb_build_object('number', v_order.number, 'order_date', v_order.order_date));
end
$$;

-- Cancela um pedido que ainda aguarda pagamento. NÃO muda o saldo (R8): corrigir saldo é o estorno ou uma inclusão nova.
create function public.cancel_order(p_order uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
begin
  if not public.has_permission('cancel_refund_order') then
    raise exception 'sem_permissao';
  end if;
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  select * into v_order from public.orders
   where id = p_order and store_id = public.current_store() for update;
  if not found then
    raise exception 'pedido_nao_encontrado';
  end if;
  if v_order.status <> 'awaiting_payment' then
    raise exception 'pedido_nao_pendente';
  end if;
  update public.orders set status = 'cancelled', cancel_reason = btrim(p_reason) where id = p_order;
  perform public.write_log('pedido_cancelado', 'orders', p_order::text, null,
                           jsonb_build_object('number', v_order.number, 'reason', btrim(p_reason)));
end
$$;

-- Estorno (R13): só produto reversível. Devolve cada quantidade ao grupo ORIGINAL (reativando se estava esgotado),
-- sem passar do máximo do produto e sem grupo excluído. O pedido fica cancelado (o motivo diz que foi estorno).
create function public.refund_order(p_order uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_order public.orders;
  v_prod public.products;
  v_total numeric;
  v_row record;
begin
  if not public.has_permission('cancel_refund_order') then
    raise exception 'sem_permissao';
  end if;
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  select * into v_order from public.orders where id = p_order and store_id = v_store for update;
  if not found then
    raise exception 'pedido_nao_encontrado';
  end if;
  if v_order.status = 'cancelled' then
    raise exception 'pedido_nao_pendente';
  end if;
  select * into v_prod from public.products where id = v_order.product_id for update;
  if not v_prod.reversible then
    raise exception 'produto_irreversivel';
  end if;

  -- trava os grupos em ordem fixa e confere se nenhum foi excluído
  for v_row in
    select m.group_id, -sum(m.qty) as qty
      from public.movements m
     where m.order_id = p_order and m.type = 'sale'
     group by m.group_id
     order by m.group_id
  loop
    if (select status from public.groups where id = v_row.group_id for update) = 'excluded' then
      raise exception 'grupo_excluido';
    end if;
  end loop;

  select coalesce(sum(-qty), 0) into v_total from public.movements where order_id = p_order and type = 'sale';
  if public.product_balance(v_order.product_id) + v_total > v_prod.max_qty then
    raise exception 'acima_do_maximo';
  end if;

  for v_row in
    select m.group_id, -sum(m.qty) as qty
      from public.movements m
     where m.order_id = p_order and m.type = 'sale'
     group by m.group_id
     order by m.group_id
  loop
    update public.groups set balance = balance + v_row.qty, status = 'active' where id = v_row.group_id;
    insert into public.movements (store_id, group_id, order_id, user_id, type, qty, reason)
    values (v_store, v_row.group_id, p_order, auth.uid(), 'refund', v_row.qty, btrim(p_reason));
  end loop;

  update public.orders set status = 'cancelled', cancel_reason = 'Estorno: ' || btrim(p_reason) where id = p_order;
  perform public.write_log('pedido_estornado', 'orders', p_order::text, null,
                           jsonb_build_object('number', v_order.number, 'qty', v_total, 'reason', btrim(p_reason)));
end
$$;

-- Pedidos de um dia (padrão: hoje, no fuso da loja), para o caixa e os demais da loja.
create function public.orders_of_day(p_date date) returns setof public.orders
language plpgsql stable security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_day date;
begin
  if v_store is null then
    raise exception 'sem_permissao';
  end if;
  v_day := coalesce(p_date, (now() at time zone (select timezone from public.stores where id = v_store))::date);
  return query select * from public.orders where store_id = v_store and order_date = v_day order by number;
end
$$;

-- Pedidos ainda aguardando pagamento de dias anteriores (painel de avisos de quem resolve pendências).
create function public.pending_orders() returns setof public.orders
language plpgsql stable security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
begin
  if not public.has_permission('cancel_refund_order') then
    raise exception 'sem_permissao';
  end if;
  return query
    select * from public.orders
     where store_id = v_store and status = 'awaiting_payment'
       and order_date < (now() at time zone (select timezone from public.stores where id = v_store))::date
     order by order_date, number;
end
$$;

revoke all on function public.release_order(uuid), public.cancel_order(uuid, text), public.refund_order(uuid, text),
  public.orders_of_day(date), public.pending_orders() from public, anon, authenticated;
grant execute on function public.release_order(uuid), public.cancel_order(uuid, text), public.refund_order(uuid, text),
  public.orders_of_day(date), public.pending_orders() to authenticated;
