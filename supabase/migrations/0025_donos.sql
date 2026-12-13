-- Granelado — vários donos da plataforma. Só quem já é dono lista, adiciona e remove donos.
-- Tudo fica no log (audit_log sem loja).

create function public.owner_list_owners() returns table (user_id uuid, email text, is_me boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_owner();
  return query
    select o.user_id, u.email::text, (o.user_id = auth.uid())
      from public.platform_owners o join auth.users u on u.id = o.user_id
     order by u.email;
end
$$;

-- Adiciona um dono pelo e-mail. A conta precisa existir (o app cria a conta antes, se for nova).
create function public.owner_add_owner(p_email text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_user uuid;
begin
  perform public.assert_owner();
  if v_email = '' then
    raise exception 'campos_obrigatorios';
  end if;
  select id into v_user from auth.users where lower(email) = v_email;
  if v_user is null then
    raise exception 'usuario_nao_encontrado';
  end if;
  if exists (select 1 from public.platform_owners where user_id = v_user) then
    raise exception 'ja_e_dono';
  end if;
  insert into public.platform_owners (user_id) values (v_user);
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, after)
  values (null, auth.uid(), 'dono_adicionado', 'platform_owners', v_user::text, jsonb_build_object('email', v_email));
  return v_user;
end
$$;

-- Remove um dono. Ninguém remove a si mesmo, então sempre sobra pelo menos um.
create function public.owner_remove_owner(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_email text;
begin
  perform public.assert_owner();
  if p_user = auth.uid() then
    raise exception 'dono_nao_remove_a_si_mesmo';
  end if;
  if not exists (select 1 from public.platform_owners where user_id = p_user) then
    raise exception 'dono_nao_encontrado';
  end if;
  select email into v_email from auth.users where id = p_user;
  delete from public.platform_owners where user_id = p_user;
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, before)
  values (null, auth.uid(), 'dono_removido', 'platform_owners', p_user::text, jsonb_build_object('email', v_email));
end
$$;

revoke all on function public.owner_list_owners(), public.owner_add_owner(text), public.owner_remove_owner(uuid)
  from public, anon;
grant execute on function public.owner_list_owners(), public.owner_add_owner(text), public.owner_remove_owner(uuid)
  to authenticated;
