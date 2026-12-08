-- Granelado — Tarefa 10: pedido com baixa imediata de saldo (R7, R8, R11, R13).
-- O produto já foi separado fisicamente quando o pedido é lançado, por isso o saldo baixa na hora.

create type public.order_status as enum ('awaiting_payment', 'released', 'cancelled');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  order_date date not null,
  number int not null,
  product_id uuid not null references public.products (id),
  seller_id uuid references auth.users (id),
  note text,
  status public.order_status not null default 'awaiting_payment',
  cancel_reason text,
  created_at timestamptz not null default now(),
  -- o pedido é identificado por loja + data + número (o número reinicia todo dia)
  unique (store_id, order_date, number)
);
create index orders_store_status_idx on public.orders (store_id, status, order_date);

alter table public.movements
  add constraint movements_order_fk foreign key (order_id) references public.orders (id);

alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
-- Sem leitura direta: as listas (pedidos do dia, pendentes) vêm de funções na Tarefa 11.
create policy orders_select on public.orders for select to authenticated
  using (store_id = public.current_store() or public.is_owner());

-- Grupo "aberto": o ativo mais antigo que já teve retirada (R7). Vazio se não houver.
create function public.open_group(p_product uuid) returns setof public.groups
language sql stable security definer set search_path = public as $$
  select * from public.groups
   where store_id = public.current_store() and product_id = p_product
     and status = 'active' and balance < initial_qty
   order by entered_at, code
   limit 1
$$;

-- Lança um pedido de UM produto, tirando de um ou mais grupos (complemento, R7).
-- p_lines: [{"group_id": "...", "qty": "2.000"}]. Baixa o saldo na hora e gera um movimento de venda por grupo.
create function public.place_order(
  p_product uuid, p_note text, p_lines jsonb, p_ignored_open_warning boolean default false
) returns table (order_id uuid, number int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_store uuid := public.current_store();
  v_prod public.products;
  v_tz text;
  v_date date;
  v_number int;
  v_order uuid;
  v_open public.groups;
  v_row record;
  v_group public.groups;
  v_after numeric;
  v_lines jsonb[] := '{}';
begin
  if not public.has_permission('place_order') then
    raise exception 'sem_permissao';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' then
    raise exception 'linhas_invalidas';
  end if;
  if jsonb_array_length(p_lines) = 0 then
    raise exception 'pedido_vazio';
  end if;

  select * into v_prod from public.products where id = p_product and store_id = v_store;
  if not found then
    raise exception 'produto_nao_encontrado';
  end if;
  if not v_prod.active then
    raise exception 'produto_inativo';
  end if;

  -- Soma as linhas por grupo e trava os grupos em ordem fixa de id (duas vendas ao mesmo tempo
  -- não se atropelam e não travam uma à outra). Depois da trava o saldo lido é o mais recente.
  begin
    for v_row in
      select (e->>'group_id')::uuid as g, sum((e->>'qty')::numeric) as q
        from jsonb_array_elements(p_lines) e
       group by 1
       order by 1
    loop
      if v_row.g is null or v_row.q is null then
        raise exception 'linhas_invalidas';
      end if;
      v_lines := v_lines || jsonb_build_object('group_id', v_row.g, 'qty', v_row.q);
    end loop;
  exception when invalid_text_representation or numeric_value_out_of_range then
    raise exception 'linhas_invalidas';
  end;

  -- grupo aberto antes de baixar qualquer saldo (para o aviso da R7)
  select * into v_open from public.open_group(p_product);

  for v_row in select (l->>'group_id')::uuid as g, (l->>'qty')::numeric as q from unnest(v_lines) l loop
    if v_row.q <= 0 then
      raise exception 'quantidade_invalida';
    end if;
    select * into v_group from public.groups
     where id = v_row.g and store_id = v_store and product_id = p_product and status = 'active'
       for update;
    if not found then
      raise exception 'etiqueta_invalida';
    end if;
    if mod(v_row.q, v_prod.min_fraction) <> 0 then
      raise exception 'fracao_invalida';
    end if;
    if v_row.q > v_group.balance then
      raise exception 'saldo_insuficiente';
    end if;
  end loop;

  -- data e número seguem o fuso da loja; o número reinicia todo dia
  select timezone into v_tz from public.stores where id = v_store;
  v_date := (now() at time zone v_tz)::date;
  v_number := public.next_counter(v_store, 'order', v_date);

  insert into public.orders (store_id, order_date, number, product_id, seller_id, note)
  values (v_store, v_date, v_number, p_product, auth.uid(), nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_order;

  for v_row in select (l->>'group_id')::uuid as g, (l->>'qty')::numeric as q from unnest(v_lines) l loop
    update public.groups set balance = balance - v_row.q
     where id = v_row.g
     returning balance into v_after;
    if v_after = 0 then
      update public.groups set status = 'exhausted' where id = v_row.g;
    end if;
    insert into public.movements (store_id, group_id, order_id, user_id, type, qty)
    values (v_store, v_row.g, v_order, auth.uid(), 'sale', -v_row.q);
  end loop;

  -- aviso da R7 ignorado: havia grupo aberto e ele não foi usado
  if p_ignored_open_warning and v_open.id is not null
     and not exists (select 1 from unnest(v_lines) l where (l->>'group_id')::uuid = v_open.id) then
    perform public.write_log('aviso_grupo_aberto_ignorado', 'orders', v_order::text, null,
      jsonb_build_object('open_group_code', v_open.code, 'number', v_number));
  end if;
  perform public.write_log('pedido_lancado', 'orders', v_order::text, null,
    jsonb_build_object('number', v_number, 'order_date', v_date, 'product_id', p_product));

  order_id := v_order;
  number := v_number;
  return next;
end
$$;

revoke all on function public.open_group(uuid), public.place_order(uuid, text, jsonb, boolean)
  from public, anon, authenticated;
grant execute on function public.open_group(uuid), public.place_order(uuid, text, jsonb, boolean)
  to authenticated;
