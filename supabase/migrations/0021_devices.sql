-- Granelado — Tarefa 22 (R24): aparelhos autorizados e sessão única.
-- Cada pessoa da loja usa no máximo 2 aparelhos aprovados e só 1 por vez (o último que entrou).
-- O primeiro aparelho é aprovado sozinho; os novos ficam pendentes até o gestor/supervisor aprovar
-- (o gestor confirma o próprio aparelho por código de e-mail).
-- O navegador manda o código do aparelho no cabeçalho x-dispositivo (cookie granelado_dispositivo).

alter table public.profiles add column session_device uuid;

create table public.user_devices (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  user_id uuid not null references public.profiles (user_id),
  code_hash text not null,
  label text,
  status text not null check (status in ('approved', 'pending', 'refused', 'revoked')),
  created_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz,
  unique (user_id, code_hash)
);

create table public.access_alerts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  kind text not null check (kind in ('aparelho_novo', 'sessao_derrubada')),
  user_id uuid references public.profiles (user_id),
  device_id uuid references public.user_devices (id),
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index access_alerts_store_idx on public.access_alerts (store_id, created_at);

alter table public.user_devices enable row level security;
alter table public.access_alerts enable row level security;
-- Sem política e sem permissão: invisíveis ao navegador; só as funções abaixo mexem.

-- ---------------------------------------------------------------------------
-- Código do aparelho (cabeçalho x-dispositivo; só vale se for um UUID)
-- ---------------------------------------------------------------------------
create function public.device_code() returns text
language plpgsql stable set search_path = public as $$
declare
  v text;
begin
  v := nullif(current_setting('request.headers', true), '')::json ->> 'x-dispositivo';
  if v is not null and v ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return lower(v);
  end if;
  return null;
exception when others then
  return null;
end
$$;

create function public.device_hash(p_code text) returns text
language sql immutable as $$
  select encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
$$;

-- ---------------------------------------------------------------------------
-- Porteiro: pausa, aparelho/sessão e horário (nesta ordem). Gestor não tem escala, mas tem aparelho.
-- Quem ainda não tem nenhum aparelho registrado passa (o primeiro login registra).
-- ---------------------------------------------------------------------------
create or replace function public.access_gate() returns text
language plpgsql stable security definer set search_path = public as $$
declare
  v_p public.profiles;
  v_s public.stores;
  v_sch public.user_schedules;
  v_code text;
  v_dev public.user_devices;
begin
  if auth.uid() is null then
    return null;
  end if;
  select * into v_p from public.profiles where user_id = auth.uid() and active;
  if not found then
    return null;
  end if;
  if v_p.paused_at is not null then
    return 'pausado';
  end if;

  if exists (select 1 from public.user_devices where user_id = v_p.user_id) then
    v_code := public.device_code();
    if v_code is null then
      return 'aparelho_nao_autorizado';
    end if;
    select * into v_dev from public.user_devices
     where user_id = v_p.user_id and code_hash = public.device_hash(v_code);
    if not found then
      return 'aparelho_nao_autorizado';
    end if;
    if v_dev.status = 'pending' then
      return 'aparelho_pendente';
    elsif v_dev.status <> 'approved' then
      return 'aparelho_nao_autorizado';
    elsif v_p.session_device is distinct from v_dev.id then
      return 'sessao_encerrada';
    end if;
  end if;

  if v_p.role = 'manager' then
    return null;
  end if;
  if exists (select 1 from public.access_overrides where user_id = v_p.user_id and until > now()) then
    return null;
  end if;
  select * into v_s from public.stores where id = v_p.store_id;
  if v_s.open_days is not null
     and not public.schedule_allows(now(), v_s.timezone, v_s.open_days, v_s.opens_at, v_s.closes_at) then
    return 'fora_do_horario';
  end if;
  select * into v_sch from public.user_schedules where user_id = v_p.user_id;
  if found and not public.schedule_allows(now(), v_s.timezone, v_sch.days, v_sch.starts_at, v_sch.ends_at) then
    return 'fora_do_horario';
  end if;
  return null;
end
$$;

-- ---------------------------------------------------------------------------
-- Chamada logo depois de entrar: registra ou reconhece o aparelho. Devolve 'ok' ou 'pendente'.
-- Quem não é de nenhuma loja (dono da plataforma) não registra aparelho.
-- ---------------------------------------------------------------------------
create function public.register_login(p_label text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code text := public.device_code();
  v_p public.profiles;
  v_dev public.user_devices;
  v_label text := left(btrim(coalesce(p_label, '')), 80);
begin
  select * into v_p from public.profiles where user_id = auth.uid() and active;
  if not found then
    return 'ok';
  end if;
  if v_code is null then
    raise exception 'dispositivo_ausente';
  end if;
  select * into v_dev from public.user_devices
   where user_id = v_p.user_id and code_hash = public.device_hash(v_code);

  if not found then
    if not exists (select 1 from public.user_devices where user_id = v_p.user_id) then
      insert into public.user_devices (store_id, user_id, code_hash, label, status, decided_at)
      values (v_p.store_id, v_p.user_id, public.device_hash(v_code), v_label, 'approved', now())
      returning * into v_dev;
      update public.profiles set session_device = v_dev.id where user_id = v_p.user_id;
      perform public.write_log('aparelho_registrado', 'user_devices', v_dev.id::text, null,
        jsonb_build_object('label', v_label));
      return 'ok';
    end if;
    if (select count(*) from public.user_devices where user_id = v_p.user_id and status = 'pending') >= 5 then
      raise exception 'muitos_aparelhos_pendentes';
    end if;
    insert into public.user_devices (store_id, user_id, code_hash, label, status)
    values (v_p.store_id, v_p.user_id, public.device_hash(v_code), v_label, 'pending')
    returning * into v_dev;
    insert into public.access_alerts (store_id, kind, user_id, device_id)
    values (v_p.store_id, 'aparelho_novo', v_p.user_id, v_dev.id);
    perform public.write_log('aparelho_novo', 'user_devices', v_dev.id::text, null,
      jsonb_build_object('label', v_label));
    return 'pendente';
  end if;

  if v_dev.status = 'pending' then
    return 'pendente';
  elsif v_dev.status <> 'approved' then
    raise exception 'aparelho_nao_autorizado';
  end if;

  -- Aparelho aprovado: passa a ser a sessão da pessoa; se havia outro, ele cai (e avisa, no máximo 1 vez a cada 10 min).
  if v_p.session_device is not null and v_p.session_device <> v_dev.id then
    if not exists (select 1 from public.access_alerts
                    where user_id = v_p.user_id and kind = 'sessao_derrubada' and created_at > now() - interval '10 minutes') then
      insert into public.access_alerts (store_id, kind, user_id, device_id)
      values (v_p.store_id, 'sessao_derrubada', v_p.user_id, v_dev.id);
      perform public.write_log('sessao_derrubada', 'user_devices', v_dev.id::text, null, null);
    end if;
  end if;
  update public.profiles set session_device = v_dev.id where user_id = v_p.user_id;
  return 'ok';
end
$$;

-- Quem decide sobre um aparelho: precisa de "gerenciar acesso", o aparelho é da mesma loja e de outra pessoa;
-- aparelho de gestor só se confirma por código de e-mail; supervisor só cuida de vendedor e caixa.
create function public.device_target(p_device uuid) returns public.user_devices
language plpgsql stable security definer set search_path = public as $$
declare
  v_me public.profiles;
  v_dev public.user_devices;
  v_owner public.profiles;
begin
  if not public.has_permission('manage_access') then
    raise exception 'sem_permissao';
  end if;
  select * into v_me from public.profiles where user_id = auth.uid() and active;
  select * into v_dev from public.user_devices where id = p_device and store_id = v_me.store_id;
  if not found then
    raise exception 'aparelho_nao_encontrado';
  end if;
  if v_dev.user_id = auth.uid() then
    raise exception 'nao_pode_alterar_o_proprio_acesso';
  end if;
  select * into v_owner from public.profiles where user_id = v_dev.user_id;
  if v_owner.role = 'manager' then
    raise exception 'gestor_confirma_por_codigo';
  end if;
  if v_me.role <> 'manager' and v_owner.role not in ('seller', 'cashier') then
    raise exception 'sem_permissao';
  end if;
  return v_dev;
end
$$;

create function public.decide_device(p_device uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_dev public.user_devices;
begin
  v_dev := public.device_target(p_device);
  if v_dev.status <> 'pending' then
    raise exception 'aparelho_nao_pendente';
  end if;
  if p_approve then
    if (select count(*) from public.user_devices where user_id = v_dev.user_id and status = 'approved') >= 2 then
      raise exception 'limite_de_aparelhos';
    end if;
    update public.user_devices set status = 'approved', decided_by = auth.uid(), decided_at = now() where id = p_device;
    update public.profiles set session_device = p_device where user_id = v_dev.user_id;
    perform public.write_log('aparelho_aprovado', 'user_devices', p_device::text, null,
      jsonb_build_object('user', v_dev.user_id));
  else
    update public.user_devices set status = 'refused', decided_by = auth.uid(), decided_at = now() where id = p_device;
    perform public.write_log('aparelho_recusado', 'user_devices', p_device::text, null,
      jsonb_build_object('user', v_dev.user_id));
  end if;
end
$$;

create function public.revoke_device(p_device uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_dev public.user_devices;
begin
  v_dev := public.device_target(p_device);
  if v_dev.status <> 'approved' then
    raise exception 'aparelho_nao_aprovado';
  end if;
  update public.user_devices set status = 'revoked', decided_by = auth.uid(), decided_at = now() where id = p_device;
  update public.profiles set session_device = null where user_id = v_dev.user_id and session_device = p_device;
  perform public.write_log('aparelho_revogado', 'user_devices', p_device::text, null,
    jsonb_build_object('user', v_dev.user_id));
end
$$;

-- O gestor aprova o PRÓPRIO aparelho novo, desde que tenha confirmado um código de e-mail nos últimos 10 minutos.
create function public.confirm_device_by_code() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me public.profiles;
  v_code text := public.device_code();
  v_dev public.user_devices;
begin
  select * into v_me from public.profiles where user_id = auth.uid() and active;
  if not found or v_me.role <> 'manager' then
    raise exception 'sem_permissao';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
     where a ->> 'method' = 'otp' and (a ->> 'timestamp')::bigint > extract(epoch from now())::bigint - 600
  ) then
    raise exception 'codigo_recente_necessario';
  end if;
  select * into v_dev from public.user_devices
   where user_id = v_me.user_id and code_hash = public.device_hash(coalesce(v_code, '')) and status = 'pending';
  if not found then
    raise exception 'aparelho_nao_pendente';
  end if;
  if (select count(*) from public.user_devices where user_id = v_me.user_id and status = 'approved') >= 2 then
    raise exception 'limite_de_aparelhos';
  end if;
  update public.user_devices set status = 'approved', decided_by = auth.uid(), decided_at = now() where id = v_dev.id;
  update public.profiles set session_device = v_dev.id where user_id = v_me.user_id;
  perform public.write_log('aparelho_aprovado', 'user_devices', v_dev.id::text, null,
    jsonb_build_object('user', v_me.user_id, 'por', 'codigo_de_email'));
end
$$;

revoke all on function
  public.device_code(), public.device_hash(text), public.access_gate(), public.register_login(text),
  public.device_target(uuid), public.decide_device(uuid, boolean), public.revoke_device(uuid), public.confirm_device_by_code()
from public, anon, authenticated;
grant execute on function
  public.access_gate(), public.register_login(text), public.decide_device(uuid, boolean),
  public.revoke_device(uuid), public.confirm_device_by_code()
to authenticated;
