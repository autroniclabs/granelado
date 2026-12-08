-- Granelado — Tarefa 7: grupos, movimentações e inclusão de estoque (R4, R6, R13).
-- O saldo só muda por funções do banco; o navegador apenas lê os grupos.

create type public.group_status as enum ('active', 'exhausted', 'excluded');
create type public.movement_type as enum
  ('sale', 'inclusion', 'write_off', 'refund', 'group_exclusion', 'label_replacement');

-- O grupo é o "indivíduo" (R6): um código, um saldo na unidade de venda.
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  product_id uuid not null references public.products (id),
  code int not null,
  initial_qty numeric(14,3) not null check (initial_qty > 0),
  balance numeric(14,3) not null check (balance >= 0),
  status public.group_status not null default 'active',
  entered_at timestamptz not null default now(),
  replaced_from uuid references public.groups (id),
  unique (store_id, code)
);
create index groups_product_idx on public.groups (store_id, product_id, status);

-- Única fonte dos relatórios: toda variação de saldo gera uma linha (qty com sinal).
create table public.movements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  group_id uuid not null references public.groups (id),
  order_id uuid,
  user_id uuid references auth.users (id),
  type public.movement_type not null,
  qty numeric(14,3) not null check (qty <> 0),
  reason text,
  created_at timestamptz not null default now()
);
create index movements_store_time_idx on public.movements (store_id, created_at);
create index movements_group_idx on public.movements (group_id);

alter table public.groups enable row level security;
alter table public.movements enable row level security;
revoke all on public.groups, public.movements from anon, authenticated;
-- Só leitura de grupos; movements é lido apenas por funções de relatório (Tarefa 13).
grant select on public.groups to authenticated;
create policy groups_select on public.groups for select to authenticated
  using (store_id = public.current_store() or public.is_owner());

-- Saldo do produto = soma dos saldos dos grupos ativos.
create function public.product_balance(p_product uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(balance), 0)::numeric(14,3) from public.groups
   where product_id = p_product and store_id = public.current_store() and status = 'active'
$$;

-- Inclui uma quantidade de um produto: SEMPRE cria um grupo novo (R6). p_copies só diz quantas
-- etiquetas imprimir (Tarefa 8); o grupo é um só.
create function public.include_group(p_product uuid, p_qty numeric, p_copies int, p_reason text)
returns table (group_id uuid, code int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_store uuid := public.current_store();
  v_prod public.products;
  v_id uuid;
  v_code int;
begin
  if not public.has_permission('include_stock') then
    raise exception 'sem_permissao';
  end if;
  if coalesce(p_copies, 0) < 1 then
    raise exception 'copias_invalidas';
  end if;
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  if coalesce(p_qty, 0) <= 0 then
    raise exception 'quantidade_invalida';
  end if;

  -- trava o produto: duas inclusões simultâneas não furam o máximo
  select * into v_prod from public.products where id = p_product and store_id = v_store for update;
  if not found then
    raise exception 'produto_nao_encontrado';
  end if;
  if not v_prod.active then
    raise exception 'produto_inativo';
  end if;
  if mod(p_qty, v_prod.min_fraction) <> 0 then
    raise exception 'fracao_invalida';
  end if;
  if public.product_balance(p_product) + p_qty > v_prod.max_qty then
    raise exception 'acima_do_maximo';
  end if;

  v_code := public.next_counter(v_store, 'group');
  insert into public.groups (store_id, product_id, code, initial_qty, balance)
  values (v_store, p_product, v_code, p_qty, p_qty)
  returning id into v_id;

  insert into public.movements (store_id, group_id, user_id, type, qty, reason)
  values (v_store, v_id, auth.uid(), 'inclusion', p_qty, btrim(p_reason));

  perform public.write_log('grupo_incluido', 'groups', v_id::text, null,
    jsonb_build_object('code', v_code, 'product_id', p_product, 'qty', p_qty,
                       'copies', p_copies, 'reason', btrim(p_reason)));

  group_id := v_id;
  code := v_code;
  return next;
end
$$;

revoke all on function public.product_balance(uuid), public.include_group(uuid, numeric, int, text)
  from public, anon, authenticated;
grant execute on function public.product_balance(uuid), public.include_group(uuid, numeric, int, text)
  to authenticated;
