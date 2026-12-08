-- Granelado — Tarefa 6: produtos e código da loja / SKU (R3, R10, R13).

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  sku text not null check (btrim(sku) <> ''),
  -- o SKU é comparado sem espaços nas pontas e sem diferença de maiúsculas
  sku_norm text generated always as (lower(btrim(sku))) stored,
  name text not null check (btrim(name) <> ''),
  sale_unit text not null check (btrim(sale_unit) <> ''),
  purchase_unit text,
  conversion numeric(14,3) not null default 1 check (conversion > 0),
  min_fraction numeric(14,3) not null check (min_fraction > 0),
  max_qty numeric(14,3) not null check (max_qty > 0),
  reversible boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  -- inclui produtos inativos: o SKU de um produto inativo continua reservado
  unique (store_id, sku_norm)
);

alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select on public.products to authenticated;
create policy products_select on public.products for select to authenticated
  using (store_id = public.current_store() or public.is_owner());

-- Toda mudança de SKU fica registrada com o valor anterior.
create function public.log_sku_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.sku is distinct from old.sku then
    insert into public.audit_log (store_id, user_id, action, entity, entity_id, before, after)
    values (new.store_id, auth.uid(), 'sku_alterado', 'products', new.id::text,
            jsonb_build_object('sku', old.sku), jsonb_build_object('sku', new.sku));
  end if;
  return new;
end
$$;
create trigger products_sku_log after update on public.products
  for each row execute function public.log_sku_change();

-- Cria (p_id nulo) ou edita um produto da loja de quem está logado.
create function public.save_product(
  p_id uuid, p_sku text, p_name text, p_sale_unit text, p_purchase_unit text,
  p_conversion numeric, p_min_fraction numeric, p_max_qty numeric, p_reversible boolean
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_norm text := lower(btrim(coalesce(p_sku, '')));
  v_other uuid;
  v_id uuid;
begin
  if not public.has_permission('manage_products') then
    raise exception 'sem_permissao';
  end if;
  if v_norm = '' or btrim(coalesce(p_name, '')) = '' or btrim(coalesce(p_sale_unit, '')) = '' then
    raise exception 'campos_obrigatorios';
  end if;
  if coalesce(p_min_fraction, 0) <= 0 or coalesce(p_max_qty, 0) <= 0 or coalesce(p_conversion, 1) <= 0 then
    raise exception 'quantidades_invalidas';
  end if;

  select id into v_other from public.products
   where store_id = v_store and sku_norm = v_norm and id is distinct from p_id;
  if found then
    raise exception 'sku_duplicado' using detail = v_other::text;
  end if;

  if p_id is null then
    insert into public.products (store_id, sku, name, sale_unit, purchase_unit, conversion,
                                 min_fraction, max_qty, reversible)
    values (v_store, btrim(p_sku), btrim(p_name), btrim(p_sale_unit), nullif(btrim(coalesce(p_purchase_unit, '')), ''),
            coalesce(p_conversion, 1), p_min_fraction, p_max_qty, coalesce(p_reversible, false))
    returning id into v_id;
    perform public.write_log('produto_criado', 'products', v_id::text, null, jsonb_build_object('sku', btrim(p_sku), 'name', btrim(p_name)));
  else
    update public.products
       set sku = btrim(p_sku), name = btrim(p_name), sale_unit = btrim(p_sale_unit),
           purchase_unit = nullif(btrim(coalesce(p_purchase_unit, '')), ''),
           conversion = coalesce(p_conversion, 1), min_fraction = p_min_fraction,
           max_qty = p_max_qty, reversible = coalesce(p_reversible, false)
     where id = p_id and store_id = v_store
     returning id into v_id;
    if v_id is null then
      raise exception 'produto_nao_encontrado';
    end if;
    perform public.write_log('produto_alterado', 'products', v_id::text, null, jsonb_build_object('name', btrim(p_name)));
  end if;
  return v_id;
end
$$;

revoke all on function public.save_product(uuid, text, text, text, text, numeric, numeric, numeric, boolean) from public, anon, authenticated;
grant execute on function public.save_product(uuid, text, text, text, text, numeric, numeric, numeric, boolean) to authenticated;
