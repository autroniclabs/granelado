-- Granelado — hierarquia de gestores (decisão do dono, 2026-12-08).
-- O gestor que cadastrou a loja é o GESTOR PRINCIPAL (nominated_by nulo) e tem ascendência sobre todos.
-- Quem ele nomeia (ou quem um gestor nomeia) fica com nominated_by = quem nomeou.
--  • o gestor principal só sai por pedido próprio, e então precisa indicar o sucessor, que vira o principal;
--  • um gestor exclui os gestores que ele nomeou; o gestor principal exclui qualquer outro gestor;
--  • o dono do sistema também exclui gestores (e indica o sucessor se for o principal).
-- "Excluir" é lógico: a pessoa fica inativa e o histórico permanece.

alter table public.profiles add column nominated_by uuid references auth.users (id);

-- Quem nomeia fica registrado em set_role.
create or replace function public.set_role(p_user uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
begin
  if p_role = 'manager' and not exists (
       select 1 from public.profiles where user_id = auth.uid() and active and role = 'manager') then
    raise exception 'ninguem_vira_gestor';
  end if;
  if p_user = auth.uid() then
    raise exception 'nao_pode_alterar_o_proprio_nivel';
  end if;
  if not public.has_permission('manage_users') then
    raise exception 'sem_permissao';
  end if;
  select * into v_target from public.profiles
   where user_id = p_user and store_id = public.current_store();
  if not found then
    raise exception 'usuario_nao_encontrado';
  end if;
  if v_target.role = 'manager' then
    raise exception 'gestor_nao_editavel';
  end if;
  if p_role = 'manager' and not v_target.active then
    raise exception 'usuario_inativo';
  end if;
  if exists (select 1 from unnest(public.permission_keys()) k
              where public.role_default_permission(p_role, k) and not public.has_permission(k)) then
    raise exception 'nao_pode_conceder_o_que_nao_tem';
  end if;
  update public.profiles
     set role = p_role, permissions = '{}'::jsonb,
         nominated_by = case when p_role = 'manager' then auth.uid() end
   where user_id = p_user;
  perform public.write_log(case when p_role = 'manager' then 'gestor_nomeado' else 'nivel_alterado' end,
    'profiles', p_user::text, jsonb_build_object('role', v_target.role), jsonb_build_object('role', p_role));
end
$$;

-- Exclusão lógica de um gestor (usada pelo gestor e pelo dono). Não confere permissão: quem chama confere.
create function public.deactivate_manager(p_user uuid, p_store uuid, p_successor uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
begin
  select * into v_target from public.profiles
   where user_id = p_user and store_id = p_store and role = 'manager' and active for update;
  if not found then
    raise exception 'nao_e_gestor';
  end if;
  if v_target.nominated_by is null then
    -- gestor principal: o sucessor assume a ascendência
    if p_successor is null then
      raise exception 'indique_o_novo_gestor';
    end if;
    if p_successor = p_user or not exists (
         select 1 from public.profiles where user_id = p_successor and store_id = p_store and active) then
      raise exception 'usuario_nao_encontrado';
    end if;
    update public.profiles set role = 'manager', permissions = '{}'::jsonb, nominated_by = null
     where user_id = p_successor;
  end if;
  update public.profiles set active = false where user_id = p_user;
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, before, after)
  values (p_store, auth.uid(), p_action, 'profiles', p_user::text,
          jsonb_build_object('principal', v_target.nominated_by is null),
          jsonb_build_object('successor', p_successor));
end
$$;

-- Um gestor exclui outro gestor: o principal exclui qualquer um; os demais, só quem nomearam.
create function public.remove_manager(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_target public.profiles;
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid() and active and role = 'manager') then
    raise exception 'sem_permissao';
  end if;
  if p_user = auth.uid() then
    raise exception 'use_o_pedido_de_saida';
  end if;
  select * into v_target from public.profiles
   where user_id = p_user and store_id = v_store and role = 'manager' and active;
  if not found then
    raise exception 'nao_e_gestor';
  end if;
  if v_target.nominated_by is null then
    raise exception 'gestor_principal_so_sai_por_conta_propria';
  end if;
  if v_target.nominated_by <> auth.uid() and not exists (
       select 1 from public.profiles where user_id = auth.uid() and role = 'manager' and nominated_by is null) then
    raise exception 'sem_permissao';
  end if;
  perform public.deactivate_manager(p_user, v_store, null, 'gestor_excluido');
end
$$;

-- Pedido de saída do próprio gestor. O gestor principal precisa indicar o sucessor, que vira o principal.
create function public.leave_management(p_successor uuid default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid() and active and role = 'manager') then
    raise exception 'sem_permissao';
  end if;
  perform public.deactivate_manager(auth.uid(), public.current_store(), p_successor, 'gestor_saiu');
end
$$;

-- Dono do sistema: exclui um gestor (indicando o sucessor se for o principal). Substitui a antiga "troca de gestor".
drop function public.owner_change_manager(uuid, uuid);
create function public.owner_remove_manager(p_store uuid, p_user uuid, p_successor uuid default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.assert_owner();
  perform public.deactivate_manager(p_user, p_store, p_successor, 'dono_gestor_excluido');
end
$$;

-- Detalhe da loja: mostra quem é o gestor principal e quem nomeou quem.
create or replace function public.owner_store_detail(p_store uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_users jsonb;
  v_log jsonb;
begin
  perform public.assert_owner();
  if not exists (select 1 from public.stores where id = p_store) then
    raise exception 'loja_nao_encontrada';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('user_id', p.user_id, 'user_code', p.user_code, 'name', p.name,
           'role', p.role, 'active', p.active, 'last_seen_at', p.last_seen_at,
           'online', coalesce(p.last_seen_at > now() - interval '5 minutes', false),
           'principal', p.role = 'manager' and p.nominated_by is null,
           'nominated_by', p.nominated_by) order by p.user_code), '[]'::jsonb)
    into v_users from public.profiles p where p.store_id = p_store;
  select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) into v_log
    from (select a.created_at, a.action, a.user_id from public.audit_log a
           where a.store_id = p_store order by a.created_at desc, a.id desc limit 20) x;
  return jsonb_build_object('users', v_users, 'recent_log', v_log);
end
$$;

revoke all on function public.deactivate_manager(uuid, uuid, uuid, text), public.remove_manager(uuid),
  public.leave_management(uuid), public.owner_remove_manager(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.remove_manager(uuid), public.leave_management(uuid),
  public.owner_remove_manager(uuid, uuid, uuid) to authenticated;
