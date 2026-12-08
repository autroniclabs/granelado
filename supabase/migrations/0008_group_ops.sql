-- Granelado — Tarefa 9: leitura de código, baixa, exclusão de grupo e substituição de etiqueta (R9, R12).
-- Invariante: o saldo de cada grupo é sempre a soma dos seus movimentos.

-- Lê o código de uma etiqueta. Só devolve grupo ATIVO da loja de quem lê. Código esgotado, excluído,
-- inexistente ou de outra loja: devolve vazio (nenhuma linha) e grava a tentativa no log, sem revelar
-- qual dos casos é. (Não levanta erro de propósito: um erro desfaria o próprio registro no log.)
create function public.resolve_group(p_code int) returns setof public.groups
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
begin
  if v_store is null then
    raise exception 'sem_permissao';
  end if;
  return query
    select * from public.groups where store_id = v_store and code = p_code and status = 'active';
  if not found then
    perform public.write_log('etiqueta_invalida', 'groups', null, null, jsonb_build_object('code', p_code));
  end if;
  return;
end
$$;

-- Baixa por perda ou ajuste: só reduz o saldo; saldo zero esgota o grupo (R12).
create function public.write_off(p_group uuid, p_qty numeric, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_group public.groups;
  v_frac numeric;
  v_after numeric;
begin
  if not public.has_permission('adjust_stock') then
    raise exception 'sem_permissao';
  end if;
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  if coalesce(p_qty, 0) <= 0 then
    raise exception 'quantidade_invalida';
  end if;
  select * into v_group from public.groups
   where id = p_group and store_id = v_store and status = 'active' for update;
  if not found then
    raise exception 'etiqueta_invalida';
  end if;
  select min_fraction into v_frac from public.products where id = v_group.product_id;
  if mod(p_qty, v_frac) <> 0 then
    raise exception 'fracao_invalida';
  end if;
  if p_qty > v_group.balance then
    raise exception 'saldo_insuficiente';
  end if;

  v_after := v_group.balance - p_qty;
  update public.groups set balance = v_after,
         status = case when v_after = 0 then 'exhausted'::public.group_status else status end
   where id = p_group;
  insert into public.movements (store_id, group_id, user_id, type, qty, reason)
  values (v_store, p_group, auth.uid(), 'write_off', -p_qty, btrim(p_reason));
  perform public.write_log('baixa', 'groups', p_group::text,
    jsonb_build_object('balance', v_group.balance), jsonb_build_object('balance', v_after, 'reason', btrim(p_reason)));
end
$$;

-- Exclui o grupo por qualquer motivo: o saldo restante sai do estoque e o código passa a ser rejeitado (R9).
create function public.exclude_group(p_group uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_group public.groups;
begin
  if not public.has_permission('adjust_stock') then
    raise exception 'sem_permissao';
  end if;
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  select * into v_group from public.groups
   where id = p_group and store_id = v_store and status = 'active' for update;
  if not found then
    raise exception 'etiqueta_invalida';
  end if;

  update public.groups set balance = 0, status = 'excluded' where id = p_group;
  insert into public.movements (store_id, group_id, user_id, type, qty, reason)
  values (v_store, p_group, auth.uid(), 'group_exclusion', -v_group.balance, btrim(p_reason));
  perform public.write_log('grupo_excluido', 'groups', p_group::text,
    jsonb_build_object('balance', v_group.balance, 'code', v_group.code), jsonb_build_object('reason', btrim(p_reason)));
end
$$;

-- Etiqueta extraviada: exclui o grupo antigo e cria um novo com o mesmo saldo e a data de entrada herdada.
create function public.replace_label(p_group uuid, p_reason text) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_old public.groups;
  v_new uuid;
  v_code int;
begin
  if not public.has_permission('adjust_stock') then
    raise exception 'sem_permissao';
  end if;
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  select * into v_old from public.groups
   where id = p_group and store_id = v_store and status = 'active' for update;
  if not found then
    raise exception 'etiqueta_invalida';
  end if;

  update public.groups set balance = 0, status = 'excluded' where id = p_group;
  insert into public.movements (store_id, group_id, user_id, type, qty, reason)
  values (v_store, p_group, auth.uid(), 'label_replacement', -v_old.balance, btrim(p_reason));

  v_code := public.next_counter(v_store, 'group');
  insert into public.groups (store_id, product_id, code, initial_qty, balance, entered_at, replaced_from)
  values (v_store, v_old.product_id, v_code, v_old.initial_qty, v_old.balance, v_old.entered_at, p_group)
  returning id into v_new;
  insert into public.movements (store_id, group_id, user_id, type, qty, reason)
  values (v_store, v_new, auth.uid(), 'label_replacement', v_old.balance, btrim(p_reason));

  perform public.write_log('etiqueta_substituida', 'groups', v_new::text,
    jsonb_build_object('old_code', v_old.code, 'old_group', p_group),
    jsonb_build_object('new_code', v_code, 'balance', v_old.balance, 'reason', btrim(p_reason)));
  return v_code;
end
$$;

revoke all on function public.resolve_group(int), public.write_off(uuid, numeric, text),
  public.exclude_group(uuid, text), public.replace_label(uuid, text) from public, anon, authenticated;
grant execute on function public.resolve_group(int), public.write_off(uuid, numeric, text),
  public.exclude_group(uuid, text), public.replace_label(uuid, text) to authenticated;
