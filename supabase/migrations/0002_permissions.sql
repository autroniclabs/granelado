-- Granelado — Tarefa 3: permissões por pessoa, com padrões por nível e travas.
-- Os padrões abaixo espelham src/lib/permissions.ts (mantenha os dois iguais).

-- Lista fechada de permissões válidas.
create function public.permission_keys() returns text[]
language sql immutable as $$
  select array['place_order','release_order','include_stock','adjust_stock',
               'cancel_refund_order','reports','audit',
               'manage_products','manage_users','store_settings']
$$;

-- Padrão de cada nível, antes de qualquer ajuste.
create function public.role_default_permission(p_role public.user_role, p_key text)
returns boolean
language sql immutable as $$
  select case p_role
    when 'manager' then true
    when 'supervisor' then p_key not in ('manage_products','manage_users','store_settings')
    when 'seller' then p_key = 'place_order'
    when 'cashier' then p_key = 'release_order'
  end
$$;

-- O usuário logado tem esta permissão? (ajuste da pessoa vale mais que o padrão do nível)
create function public.has_permission(p_key text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  v_profile public.profiles;
begin
  if not p_key = any (public.permission_keys()) then
    raise exception 'permissao_invalida';
  end if;
  select * into v_profile from public.profiles where user_id = auth.uid() and active;
  if not found then
    return false;
  end if;
  if v_profile.role = 'manager' then
    return true; -- o gestor sempre tem tudo
  end if;
  return coalesce((v_profile.permissions ->> p_key)::boolean,
                  public.role_default_permission(v_profile.role, p_key));
end
$$;

-- Liga ou desliga uma permissão de outra pessoa da mesma loja.
create function public.set_permission(p_user uuid, p_key text, p_value boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
  v_before boolean;
begin
  if not p_key = any (public.permission_keys()) then
    raise exception 'permissao_invalida';
  end if;
  if p_user = auth.uid() then
    raise exception 'nao_pode_alterar_a_propria_permissao';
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
  if p_value and not public.has_permission(p_key) then
    raise exception 'nao_pode_conceder_o_que_nao_tem';
  end if;

  v_before := coalesce((v_target.permissions ->> p_key)::boolean,
                       public.role_default_permission(v_target.role, p_key));
  update public.profiles
     set permissions = permissions || jsonb_build_object(p_key, p_value)
   where user_id = p_user;
  perform public.write_log('permissao_alterada', 'profiles', p_user::text,
    jsonb_build_object(p_key, v_before), jsonb_build_object(p_key, p_value));
end
$$;

-- Muda o nível de uma pessoa. Ninguém promove alguém a gestor.
create function public.set_role(p_user uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
begin
  if p_role = 'manager' then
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
  -- Ninguém entrega um nível com poderes que ele mesmo não tem.
  if exists (select 1 from unnest(public.permission_keys()) k
              where public.role_default_permission(p_role, k) and not public.has_permission(k)) then
    raise exception 'nao_pode_conceder_o_que_nao_tem';
  end if;
  update public.profiles set role = p_role, permissions = '{}'::jsonb where user_id = p_user;
  perform public.write_log('nivel_alterado', 'profiles', p_user::text,
    jsonb_build_object('role', v_target.role), jsonb_build_object('role', p_role));
end
$$;

-- Só o navegador logado chama estas funções; visitantes não.
revoke all on function
  public.permission_keys(), public.role_default_permission(public.user_role, text),
  public.has_permission(text), public.set_permission(uuid, text, boolean),
  public.set_role(uuid, public.user_role)
from public, anon;
grant execute on function
  public.has_permission(text), public.set_permission(uuid, text, boolean),
  public.set_role(uuid, public.user_role)
to authenticated;
