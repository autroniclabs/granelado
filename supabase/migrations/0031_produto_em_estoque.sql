-- Produto em estoque nao pode ser editado (as etiquetas impressas e os saldos dependem do cadastro).

-- "Em estoque": peca ativa (com saldo) ou pedido aguardando no caixa, que devolve a quantidade se for cancelado.
create function public.product_in_stock(p_product uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.groups
                  where product_id = p_product and store_id = public.current_store() and status = 'active')
      or exists (select 1 from public.orders
                  where product_id = p_product and store_id = public.current_store() and status = 'awaiting_payment')
$$;
revoke all on function public.product_in_stock(uuid) from public, anon, authenticated;
grant execute on function public.product_in_stock(uuid) to authenticated;

create or replace function public.save_product(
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
    if public.product_in_stock(p_id) then
      raise exception 'produto_em_estoque';
    end if;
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
