-- Granelado — cadastro público fechado durante os testes.
-- Enquanto signup_open for falso, só convites (accept_invite, feitos pelo dono) criam lojas.
-- Para reabrir: update public.platform_settings set value = 'true'::jsonb where key = 'signup_open';

create table public.platform_settings (
  key text primary key,
  value jsonb not null
);
alter table public.platform_settings enable row level security;
revoke all on public.platform_settings from anon, authenticated;

insert into public.platform_settings (key, value) values ('signup_open', 'false'::jsonb);

create function public.signup_open() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (value)::text = 'true' from public.platform_settings where key = 'signup_open'), false)
$$;
grant execute on function public.signup_open() to anon, authenticated;

-- Miolo do cadastro (antes era o corpo de register_store). Só funções do banco chamam; ninguém de fora.
create function public.create_store_for_user(
  p_cnpj text, p_company text, p_responsible text, p_phone text, p_accepted_terms boolean
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_cnpj text := public.normalize_cnpj(p_cnpj);
  v_store uuid;
begin
  if v_user is null then
    raise exception 'nao_autenticado';
  end if;
  if not exists (select 1 from auth.users where id = v_user and email_confirmed_at is not null) then
    raise exception 'email_nao_confirmado';
  end if;
  if exists (select 1 from public.profiles where user_id = v_user) then
    raise exception 'usuario_ja_tem_loja';
  end if;
  if not coalesce(p_accepted_terms, false) then
    raise exception 'aceite_dos_termos_obrigatorio';
  end if;
  if btrim(coalesce(p_company, '')) = '' or btrim(coalesce(p_responsible, '')) = ''
     or btrim(coalesce(p_phone, '')) = '' then
    raise exception 'campos_obrigatorios';
  end if;
  if not public.is_valid_cnpj(v_cnpj) then
    raise exception 'cnpj_invalido';
  end if;
  if exists (select 1 from public.stores where cnpj = v_cnpj) then
    raise exception 'cnpj_ja_cadastrado';
  end if;

  insert into public.stores (cnpj, name, access_until)
  values (v_cnpj, btrim(p_company), now() + interval '21 days')
  returning id into v_store;

  insert into public.profiles (user_id, store_id, name, phone, role, user_code, terms_accepted_at)
  values (v_user, v_store, btrim(p_responsible), btrim(p_phone), 'manager',
          public.next_counter(v_store, 'user'), now());

  insert into public.audit_log (store_id, user_id, action, entity, entity_id, after)
  values (v_store, v_user, 'loja_criada', 'stores', v_store::text,
          jsonb_build_object('cnpj', v_cnpj, 'name', btrim(p_company)));
  return v_store;
end
$$;

revoke all on function public.create_store_for_user(text, text, text, text, boolean) from public, anon, authenticated;

-- Cadastro público: agora confere se está aberto e chama o miolo.
create or replace function public.register_store(
  p_cnpj text, p_company text, p_responsible text, p_phone text, p_accepted_terms boolean
) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado';
  end if;
  if not public.signup_open() then
    raise exception 'cadastro_fechado';
  end if;
  return public.create_store_for_user(p_cnpj, p_company, p_responsible, p_phone, p_accepted_terms);
end
$$;

-- Convite: continua funcionando com o cadastro fechado (usa o miolo direto).
create or replace function public.accept_invite(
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

  v_store := public.create_store_for_user(p_cnpj, p_company, p_responsible, p_phone, p_accepted_terms);
  update public.stores set is_partner = true, partner_label = v_inv.partner_label, access_until = v_inv.access_until
   where id = v_store;
  update public.invites set used_at = now(), store_id = v_store where token = p_token;
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, after)
  values (v_store, auth.uid(), 'convite_aceito', 'invites', p_token::text,
          jsonb_build_object('partner_label', v_inv.partner_label, 'access_until', v_inv.access_until));
  return v_store;
end
$$;

