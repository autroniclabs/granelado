-- Granelado — Tarefa 4: CNPJ (numérico ou alfanumérico) e cadastro da loja (R5, R14).

-- O CNPJ aceita letras maiúsculas nos 12 primeiros caracteres (formato novo da Receita).
alter table public.stores drop constraint stores_cnpj_check;
alter table public.stores add constraint stores_cnpj_check check (cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$');

-- Quando a pessoa aceitou os termos de uso.
alter table public.profiles add column terms_accepted_at timestamptz;

-- Tira pontuação e espaços e põe em maiúsculas (igual ao normalizeCnpj do TypeScript).
create function public.normalize_cnpj(p_cnpj text) returns text
language sql immutable as $$
  select upper(regexp_replace(coalesce(p_cnpj, ''), '[.\-/[:space:]]', '', 'g'))
$$;

-- Formato e dígitos verificadores corretos? (igual ao validateCnpj do TypeScript; não consulta a Receita)
create function public.is_valid_cnpj(p_cnpj text) returns boolean
language plpgsql immutable as $$
declare
  c text := public.normalize_cnpj(p_cnpj);
  pesos int[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
  soma int;
  dv text := '';
  n int;
  resto int;
begin
  if c !~ '^[0-9A-Z]{12}[0-9]{2}$' or c ~ '^(.)\1{13}$' then
    return false;
  end if;
  -- n = 12: primeiro verificador; n = 13: segundo (usa o primeiro já calculado).
  for n in 12..13 loop
    soma := 0;
    for i in 1..n loop
      -- cada caractere vale seu código ASCII menos 48 ("0".."9" = 0..9; "A".."Z" = 17..42)
      soma := soma + (ascii(substr(c || dv, i, 1)) - 48) * pesos[i + 13 - n];
    end loop;
    resto := soma % 11;
    dv := dv || (case when resto < 2 then 0 else 11 - resto end)::text;
  end loop;
  return substr(c, 13, 2) = dv;
end
$$;

-- Cria a loja e o gestor para a pessoa que acabou de validar o e-mail por código (R14).
create function public.register_store(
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

revoke all on function public.normalize_cnpj(text), public.is_valid_cnpj(text),
  public.register_store(text, text, text, text, boolean) from public, anon;
grant execute on function public.register_store(text, text, text, text, boolean) to authenticated;
