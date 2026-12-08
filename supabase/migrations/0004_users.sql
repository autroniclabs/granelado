-- Granelado — Tarefa 5: usuários da loja (R18) e ativar/inativar.

-- Cria o perfil de uma pessoa convidada. Só a chave de serviço (servidor) executa:
-- o convite por e-mail é feito pelo servidor, que depois chama esta função.
create function public.create_profile(
  p_user uuid, p_store uuid, p_name text, p_role public.user_role, p_phone text
) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_code int;
begin
  if p_role = 'manager' then
    raise exception 'ninguem_vira_gestor';
  end if;
  if not exists (select 1 from public.stores where id = p_store) then
    raise exception 'loja_nao_encontrada';
  end if;
  if exists (select 1 from public.profiles where user_id = p_user) then
    raise exception 'usuario_ja_tem_loja';
  end if;
  if btrim(coalesce(p_name, '')) = '' then
    raise exception 'campos_obrigatorios';
  end if;

  v_code := public.next_counter(p_store, 'user');
  insert into public.profiles (user_id, store_id, name, phone, role, user_code)
  values (p_user, p_store, btrim(p_name), btrim(coalesce(p_phone, '')), p_role, v_code);

  -- chamado pelo servidor: não há usuário logado, então grava o log direto com a loja informada
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, after)
  values (p_store, null, 'usuario_criado', 'profiles', p_user::text,
          jsonb_build_object('user_code', v_code, 'role', p_role, 'name', btrim(p_name)));
  return v_code;
end
$$;

-- Ativa ou inativa uma pessoa da mesma loja. Inativar nunca libera o código dela (R18).
create function public.set_user_active(p_user uuid, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
begin
  if not public.has_permission('manage_users') then
    raise exception 'sem_permissao';
  end if;
  if p_user = auth.uid() then
    raise exception 'nao_pode_desativar_a_si_mesmo';
  end if;
  select * into v_target from public.profiles
   where user_id = p_user and store_id = public.current_store();
  if not found then
    raise exception 'usuario_nao_encontrado';
  end if;
  if v_target.role = 'manager' then
    raise exception 'gestor_nao_editavel';
  end if;

  update public.profiles set active = p_active where user_id = p_user;
  perform public.write_log(
    case when p_active then 'usuario_ativado' else 'usuario_inativado' end,
    'profiles', p_user::text,
    jsonb_build_object('active', v_target.active), jsonb_build_object('active', p_active));
end
$$;

revoke all on function public.create_profile(uuid, uuid, text, public.user_role, text),
  public.set_user_active(uuid, boolean) from public, anon, authenticated;
grant execute on function public.create_profile(uuid, uuid, text, public.user_role, text) to service_role;
grant execute on function public.set_user_active(uuid, boolean) to authenticated;
