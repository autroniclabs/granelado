-- Granelado — Tarefa 17: painel do dono, cobrança manual e convites de parceiros (R15, R16).
-- Todas as funções owner_* só funcionam para quem está em platform_owners. Cada mudança numa loja grava log.
-- access_until nulo = "sem prazo" (acesso gratuito sem data, R16); a regra de acesso já trata nulo como ativo.

create table public.invites (
  token uuid primary key default gen_random_uuid(),
  email text not null,
  access_until timestamptz,                        -- nulo = sem prazo
  partner_label text,
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  store_id uuid references public.stores (id),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;

create function public.assert_owner() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then
    raise exception 'sem_permissao';
  end if;
end
$$;

-- Log em nome do dono, na loja afetada.
create function public.owner_log(p_store uuid, p_action text, p_before jsonb, p_after jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, before, after)
  values (p_store, auth.uid(), p_action, 'stores', p_store::text, p_before, p_after)
$$;

create function public.owner_list_stores() returns table (
  store_id uuid, cnpj text, name text, created_at timestamptz, responsible_name text, email text, phone text,
  state text, is_partner boolean, partner_label text, access_until timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_owner();
  return query
    select s.id, s.cnpj, s.name, s.created_at, m.name, u.email::text, m.phone,
           public.access_state_of(s.access_until, now()), s.is_partner, s.partner_label, s.access_until
      from public.stores s
      left join lateral (select p.* from public.profiles p
                          where p.store_id = s.id and p.role = 'manager' order by p.user_code limit 1) m on true
      left join auth.users u on u.id = m.user_id
     order by s.created_at desc;
end
$$;

create function public.owner_indicators() returns table (
  stores_total bigint, stores_active bigint, stores_grace bigint, stores_blocked bigint,
  partners_no_deadline bigint, outflows_30d bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_owner();
  return query
    select count(*),
           count(*) filter (where public.access_state_of(s.access_until, now()) = 'active'),
           count(*) filter (where public.access_state_of(s.access_until, now()) = 'grace'),
           count(*) filter (where public.access_state_of(s.access_until, now()) = 'blocked'),
           count(*) filter (where s.is_partner and s.access_until is null),
           -- só saídas de estoque (R1): número de movimentações de venda, sem valores em dinheiro
           (select count(*) from public.movements m where m.type = 'sale' and m.created_at >= now() - interval '30 days')
      from public.stores s;
end
$$;

-- Prorrogar ou reativar: define o fim do acesso (nulo = sem prazo).
create function public.owner_set_access(p_store uuid, p_access_until timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_old timestamptz;
begin
  perform public.assert_owner();
  select access_until into v_old from public.stores where id = p_store for update;
  if not found then
    raise exception 'loja_nao_encontrada';
  end if;
  update public.stores set access_until = p_access_until where id = p_store;
  perform public.owner_log(p_store, 'dono_acesso_alterado',
    jsonb_build_object('access_until', v_old), jsonb_build_object('access_until', p_access_until));
end
$$;

-- Pagamento confirmado manualmente: o novo fim do período pago passa a valer.
create function public.owner_mark_paid(p_store uuid, p_paid_until timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_old timestamptz;
begin
  perform public.assert_owner();
  if p_paid_until is null or p_paid_until <= now() then
    raise exception 'data_invalida';
  end if;
  select access_until into v_old from public.stores where id = p_store for update;
  if not found then
    raise exception 'loja_nao_encontrada';
  end if;
  update public.stores set access_until = p_paid_until where id = p_store;
  perform public.owner_log(p_store, 'dono_pagamento_registrado',
    jsonb_build_object('access_until', v_old), jsonb_build_object('access_until', p_paid_until));
end
$$;

-- Bloqueio imediato (fim do acesso e da tolerância já passados).
create function public.owner_block(p_store uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_old timestamptz;
  v_new timestamptz := now() - interval '4 days';
begin
  perform public.assert_owner();
  select access_until into v_old from public.stores where id = p_store for update;
  if not found then
    raise exception 'loja_nao_encontrada';
  end if;
  update public.stores set access_until = v_new where id = p_store;
  perform public.owner_log(p_store, 'dono_loja_bloqueada',
    jsonb_build_object('access_until', v_old), jsonb_build_object('access_until', v_new));
end
$$;

create function public.owner_change_cnpj(p_store uuid, p_cnpj text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_new text := public.normalize_cnpj(p_cnpj);
  v_old text;
begin
  perform public.assert_owner();
  select cnpj into v_old from public.stores where id = p_store for update;
  if not found then
    raise exception 'loja_nao_encontrada';
  end if;
  if not public.is_valid_cnpj(v_new) then
    raise exception 'cnpj_invalido';
  end if;
  if exists (select 1 from public.stores where cnpj = v_new and id <> p_store) then
    raise exception 'cnpj_ja_cadastrado';
  end if;
  update public.stores set cnpj = v_new where id = p_store;
  perform public.owner_log(p_store, 'dono_cnpj_alterado', jsonb_build_object('cnpj', v_old), jsonb_build_object('cnpj', v_new));
end
$$;

-- Passa o papel de gestor para outra pessoa ativa da loja; o gestor anterior vira supervisor.
create function public.owner_change_manager(p_store uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_old uuid[];
begin
  perform public.assert_owner();
  if not exists (select 1 from public.profiles where user_id = p_user and store_id = p_store and active) then
    raise exception 'usuario_nao_encontrado';
  end if;
  select array_agg(user_id) into v_old from public.profiles
   where store_id = p_store and role = 'manager' and user_id <> p_user;
  update public.profiles set role = 'supervisor', permissions = '{}'::jsonb
   where store_id = p_store and role = 'manager' and user_id <> p_user;
  update public.profiles set role = 'manager', permissions = '{}'::jsonb where user_id = p_user;
  perform public.owner_log(p_store, 'dono_gestor_alterado',
    jsonb_build_object('managers', coalesce(to_jsonb(v_old), '[]'::jsonb)), jsonb_build_object('manager', p_user));
end
$$;

-- Acesso de suporte: ver pessoas e últimos registros de uma loja. Cada consulta fica registrada.
create function public.owner_store_detail(p_store uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_users jsonb;
  v_log jsonb;
begin
  perform public.assert_owner();
  if not exists (select 1 from public.stores where id = p_store) then
    raise exception 'loja_nao_encontrada';
  end if;
  perform public.owner_log(p_store, 'dono_suporte_acesso', null, null);
  select coalesce(jsonb_agg(jsonb_build_object('user_id', p.user_id, 'user_code', p.user_code, 'name', p.name,
           'role', p.role, 'active', p.active) order by p.user_code), '[]'::jsonb)
    into v_users from public.profiles p where p.store_id = p_store;
  select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) into v_log
    from (select a.created_at, a.action, a.user_id from public.audit_log a
           where a.store_id = p_store order by a.created_at desc, a.id desc limit 20) x;
  return jsonb_build_object('users', v_users, 'recent_log', v_log);
end
$$;

create function public.owner_invite_partner(p_email text, p_access_until timestamptz, p_label text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_token uuid;
begin
  perform public.assert_owner();
  if position('@' in coalesce(p_email, '')) < 2 then
    raise exception 'campos_obrigatorios';
  end if;
  if p_access_until is not null and p_access_until <= now() then
    raise exception 'data_invalida';
  end if;
  insert into public.invites (email, access_until, partner_label, created_by)
  values (lower(btrim(p_email)), p_access_until, nullif(btrim(coalesce(p_label, '')), ''), auth.uid())
  returning token into v_token;
  return v_token;
end
$$;

create function public.owner_list_invites() returns table (
  token uuid, email text, access_until timestamptz, partner_label text, expires_at timestamptz, used_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_owner();
  return query select i.token, i.email, i.access_until, i.partner_label, i.expires_at, i.used_at
                 from public.invites i order by i.created_at desc;
end
$$;

-- A página do convite pergunta se o link vale (visitante sem login): só diz o e-mail e a situação.
create function public.invite_info(p_token uuid) returns table (email text, state text)
language sql stable security definer set search_path = public as $$
  select i.email, case when i.used_at is not null then 'used'
                       when i.expires_at < now() then 'expired' else 'valid' end
    from public.invites i where i.token = p_token
$$;

-- Cadastro por convite: igual ao cadastro público (register_store), mas a loja nasce parceira,
-- com o rótulo e o fim do acesso escolhidos pelo dono, no lugar dos 21 dias de teste.
create function public.accept_invite(
  p_token uuid, p_cnpj text, p_company text, p_responsible text, p_phone text, p_accepted_terms boolean
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.invites;
  v_email text;
  v_store uuid;
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado';
  end if;
  select * into v_inv from public.invites where token = p_token for update;
  if not found then
    raise exception 'convite_invalido';
  end if;
  if v_inv.used_at is not null then
    raise exception 'convite_usado';
  end if;
  if v_inv.expires_at < now() then
    raise exception 'convite_expirado';
  end if;
  select lower(email) into v_email from auth.users where id = auth.uid();
  if v_email is distinct from lower(v_inv.email) then
    raise exception 'convite_de_outro_email';
  end if;

  v_store := public.register_store(p_cnpj, p_company, p_responsible, p_phone, p_accepted_terms);
  update public.stores set is_partner = true, partner_label = v_inv.partner_label, access_until = v_inv.access_until
   where id = v_store;
  update public.invites set used_at = now(), store_id = v_store where token = p_token;
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, after)
  values (v_store, auth.uid(), 'convite_aceito', 'invites', p_token::text,
          jsonb_build_object('partner_label', v_inv.partner_label, 'access_until', v_inv.access_until));
  return v_store;
end
$$;

revoke all on function public.assert_owner(), public.owner_log(uuid, text, jsonb, jsonb),
  public.owner_list_stores(), public.owner_indicators(), public.owner_set_access(uuid, timestamptz),
  public.owner_mark_paid(uuid, timestamptz), public.owner_block(uuid), public.owner_change_cnpj(uuid, text),
  public.owner_change_manager(uuid, uuid), public.owner_store_detail(uuid),
  public.owner_invite_partner(text, timestamptz, text), public.owner_list_invites(),
  public.invite_info(uuid), public.accept_invite(uuid, text, text, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.owner_list_stores(), public.owner_indicators(), public.owner_set_access(uuid, timestamptz),
  public.owner_mark_paid(uuid, timestamptz), public.owner_block(uuid), public.owner_change_cnpj(uuid, text),
  public.owner_change_manager(uuid, uuid), public.owner_store_detail(uuid),
  public.owner_invite_partner(text, timestamptz, text), public.owner_list_invites(),
  public.accept_invite(uuid, text, text, text, text, boolean) to authenticated;
grant execute on function public.invite_info(uuid) to anon, authenticated;
