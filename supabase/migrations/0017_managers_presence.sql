-- Granelado — ajustes pedidos pelo dono após a Tarefa 17:
--  1) o gestor pode nomear outro gestor, e continua gestor (não há troca de função);
--  2) presença: quem usou o sistema há menos de 5 minutos aparece como "online" no painel do dono;
--  3) abrir o detalhe de uma loja no painel do dono não grava mais log de suporte.

-- 1) Nomear gestor ------------------------------------------------------------------------------------------
create or replace function public.set_role(p_user uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
begin
  -- Só um gestor nomeia outro gestor (permissão "gerenciar usuários" sozinha não basta).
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
  -- Ninguém entrega um nível com poderes que ele mesmo não tem.
  if exists (select 1 from unnest(public.permission_keys()) k
              where public.role_default_permission(p_role, k) and not public.has_permission(k)) then
    raise exception 'nao_pode_conceder_o_que_nao_tem';
  end if;
  update public.profiles set role = p_role, permissions = '{}'::jsonb where user_id = p_user;
  perform public.write_log(case when p_role = 'manager' then 'gestor_nomeado' else 'nivel_alterado' end,
    'profiles', p_user::text, jsonb_build_object('role', v_target.role), jsonb_build_object('role', p_role));
end
$$;

-- 2) Presença -----------------------------------------------------------------------------------------------
alter table public.profiles add column last_seen_at timestamptz;

-- Chamada pelo servidor a cada página aberta; grava no máximo uma vez por minuto.
create function public.touch_presence() returns void
language sql security definer set search_path = public as $$
  update public.profiles set last_seen_at = now()
   where user_id = auth.uid() and (last_seen_at is null or last_seen_at < now() - interval '1 minute')
$$;
revoke all on function public.touch_presence() from public, anon, authenticated;
grant execute on function public.touch_presence() to authenticated;

-- 3) Detalhe da loja (dono): sem log de suporte, com a presença de cada pessoa -----------------------------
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
           'online', coalesce(p.last_seen_at > now() - interval '5 minutes', false)) order by p.user_code), '[]'::jsonb)
    into v_users from public.profiles p where p.store_id = p_store;
  select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) into v_log
    from (select a.created_at, a.action, a.user_id from public.audit_log a
           where a.store_id = p_store order by a.created_at desc, a.id desc limit 20) x;
  return jsonb_build_object('users', v_users, 'recent_log', v_log);
end
$$;
