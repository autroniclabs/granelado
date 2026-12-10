-- Granelado — Tarefa 20 (R22): expediente da loja, escala por pessoa e liberação temporária.
-- Fora do expediente da loja ou da escala da pessoa, ela não grava nada (gatilho) e as telas dela são barradas pelo proxy.
-- O gestor nunca tem escala. O dono da plataforma e quem não tem loja nunca são barrados.
-- Horários sempre no fuso da loja (stores.timezone).

-- ---------------------------------------------------------------------------
-- Nova permissão: gerenciar acesso (pausa, liberação, aparelhos). Gestor e supervisor sim.
-- (src/lib/permissions.ts precisa ficar igual a isto.)
-- ---------------------------------------------------------------------------
create or replace function public.permission_keys() returns text[]
language sql immutable as $$
  select array['place_order','release_order','include_stock','adjust_stock',
               'cancel_refund_order','reports','audit',
               'manage_products','manage_users','store_settings','manage_access']
$$;

create or replace function public.role_default_permission(p_role public.user_role, p_key text)
returns boolean
language sql immutable as $$
  select case p_role
    when 'manager' then true
    when 'supervisor' then p_key not in ('manage_products','manage_users','store_settings')
    when 'seller' then p_key = 'place_order'
    when 'cashier' then p_key = 'release_order'
  end
$$;

-- ---------------------------------------------------------------------------
-- Dados
-- ---------------------------------------------------------------------------
-- Expediente da loja: os três nulos = sem restrição. 0 = domingo ... 6 = sábado.
alter table public.stores
  add column opens_at time,
  add column closes_at time,
  add column open_days smallint[],
  add constraint stores_expediente_ck check (
    (opens_at is null and closes_at is null and open_days is null)
    or (opens_at is not null and closes_at is not null and open_days is not null
        and closes_at > opens_at and cardinality(open_days) > 0
        and open_days <@ array[0,1,2,3,4,5,6]::smallint[])
  );

create table public.user_schedules (
  user_id uuid primary key references public.profiles (user_id),
  store_id uuid not null references public.stores (id),
  days smallint[] not null check (cardinality(days) > 0 and days <@ array[0,1,2,3,4,5,6]::smallint[]),
  starts_at time not null,
  ends_at time not null,
  check (ends_at > starts_at)
);

create table public.access_overrides (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  user_id uuid not null references public.profiles (user_id),
  until timestamptz not null,
  reason text not null,
  created_by uuid not null,
  created_at timestamptz not null default now()
);
create index access_overrides_user_idx on public.access_overrides (user_id, until);

alter table public.user_schedules enable row level security;
alter table public.access_overrides enable row level security;
-- Sem política e sem permissão: invisíveis ao navegador; só as funções abaixo mexem.

-- ---------------------------------------------------------------------------
-- Regra pura: o instante cai dentro de dias + horário, no fuso informado?
-- Início inclusive, fim exclusive.
-- ---------------------------------------------------------------------------
create function public.schedule_allows(
  p_at timestamptz, p_tz text, p_days smallint[], p_starts time, p_ends time
) returns boolean
language sql stable as $$
  select extract(dow from (p_at at time zone p_tz))::smallint = any (p_days)
     and (p_at at time zone p_tz)::time >= p_starts
     and (p_at at time zone p_tz)::time < p_ends
$$;

-- ---------------------------------------------------------------------------
-- Porteiro: nulo = pode; senão o motivo ('fora_do_horario'; outros motivos entram nas tarefas 21 e 22).
-- ---------------------------------------------------------------------------
create function public.access_gate() returns text
language plpgsql stable security definer set search_path = public as $$
declare
  v_p public.profiles;
  v_s public.stores;
  v_sch public.user_schedules;
begin
  if auth.uid() is null then
    return null;
  end if;
  select * into v_p from public.profiles where user_id = auth.uid() and active;
  if not found or v_p.role = 'manager' then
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

-- Trava única de gravação (como a da R15): quem está barrado não grava nada.
create function public.block_if_user_gated() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_gate text;
begin
  v_gate := public.access_gate();
  if v_gate is not null then
    raise exception '%', v_gate;
  end if;
  return new;
end
$$;

create trigger trava_acesso_humano before insert or update on public.products
  for each row execute function public.block_if_user_gated();
create trigger trava_acesso_humano before insert or update on public.groups
  for each row execute function public.block_if_user_gated();
create trigger trava_acesso_humano before insert or update on public.movements
  for each row execute function public.block_if_user_gated();
create trigger trava_acesso_humano before insert or update on public.orders
  for each row execute function public.block_if_user_gated();
create trigger trava_acesso_humano before insert or update on public.audits
  for each row execute function public.block_if_user_gated();
create trigger trava_acesso_humano before insert or update on public.audit_items
  for each row execute function public.block_if_user_gated();

-- A consulta única do proxy agora também devolve o motivo do bloqueio humano (nulo = liberado).
drop function public.my_access();
create function public.my_access() returns table (state text, access_until timestamptz, gate text)
language sql stable security definer set search_path = public as $$
  select public.access_state_of(s.access_until, now()), s.access_until, public.access_gate()
    from public.stores s where s.id = public.current_store()
$$;

-- Quem mexe no acesso de outra pessoa: precisa de "gerenciar acesso"; o alvo é da mesma loja, ativo, não é gestor
-- e não é a própria pessoa; supervisor só mexe em vendedor e caixa.
create function public.access_target(p_user uuid) returns public.profiles
language plpgsql stable security definer set search_path = public as $$
declare
  v_me public.profiles;
  v_target public.profiles;
begin
  if not public.has_permission('manage_access') then
    raise exception 'sem_permissao';
  end if;
  if p_user = auth.uid() then
    raise exception 'nao_pode_alterar_o_proprio_acesso';
  end if;
  select * into v_me from public.profiles where user_id = auth.uid() and active;
  select * into v_target from public.profiles
   where user_id = p_user and store_id = v_me.store_id and active;
  if not found then
    raise exception 'usuario_nao_encontrado';
  end if;
  if v_target.role = 'manager' then
    raise exception 'gestor_sem_escala';
  end if;
  if v_me.role <> 'manager' and v_target.role not in ('seller', 'cashier') then
    raise exception 'sem_permissao';
  end if;
  return v_target;
end
$$;

-- ---------------------------------------------------------------------------
-- Configuração
-- ---------------------------------------------------------------------------
create function public.set_store_hours(p_opens time, p_closes time, p_days smallint[]) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_before public.stores;
begin
  if not public.has_permission('store_settings') then
    raise exception 'sem_permissao';
  end if;
  -- Os três nulos removem a restrição; qualquer mistura, horário que não avança ou dia fora de 0–6 é recusado.
  if (p_opens is null) <> (p_closes is null) or (p_opens is null) <> (p_days is null) then
    raise exception 'expediente_invalido';
  end if;
  if p_opens is not null and (p_closes <= p_opens or cardinality(p_days) = 0
       or not p_days <@ array[0,1,2,3,4,5,6]::smallint[]) then
    raise exception 'expediente_invalido';
  end if;
  select * into v_before from public.stores where id = v_store;
  update public.stores set opens_at = p_opens, closes_at = p_closes, open_days = p_days where id = v_store;
  perform public.write_log('expediente_alterado', 'stores', v_store::text,
    jsonb_build_object('opens_at', v_before.opens_at, 'closes_at', v_before.closes_at, 'open_days', v_before.open_days),
    jsonb_build_object('opens_at', p_opens, 'closes_at', p_closes, 'open_days', p_days));
end
$$;

-- Fuso da loja: só nomes de fuso que o banco conhece (os horários do expediente e das escalas seguem este fuso).
create function public.set_store_timezone(p_tz text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_before text;
begin
  if not public.has_permission('store_settings') then
    raise exception 'sem_permissao';
  end if;
  if p_tz is null or not exists (select 1 from pg_timezone_names where name = p_tz) then
    raise exception 'fuso_invalido';
  end if;
  select timezone into v_before from public.stores where id = v_store;
  update public.stores set timezone = p_tz where id = v_store;
  perform public.write_log('fuso_alterado', 'stores', v_store::text,
    jsonb_build_object('timezone', v_before), jsonb_build_object('timezone', p_tz));
end
$$;

create function public.set_user_schedule(p_user uuid, p_days smallint[], p_starts time, p_ends time) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_me public.profiles;
  v_target public.profiles;
  v_store public.stores;
  v_before public.user_schedules;
begin
  if not public.has_permission('store_settings') then
    raise exception 'sem_permissao';
  end if;
  select * into v_me from public.profiles where user_id = auth.uid() and active;
  select * into v_target from public.profiles where user_id = p_user and store_id = v_me.store_id and active;
  if not found then
    raise exception 'usuario_nao_encontrado';
  end if;
  if v_target.role = 'manager' then
    raise exception 'gestor_sem_escala';
  end if;
  select * into v_before from public.user_schedules where user_id = p_user;

  if p_days is null and p_starts is null and p_ends is null then
    delete from public.user_schedules where user_id = p_user;
  else
    if p_days is null or p_starts is null or p_ends is null or p_ends <= p_starts
       or cardinality(p_days) = 0 or not p_days <@ array[0,1,2,3,4,5,6]::smallint[] then
      raise exception 'escala_invalida';
    end if;
    select * into v_store from public.stores where id = v_me.store_id;
    if v_store.open_days is not null
       and (not p_days <@ v_store.open_days or p_starts < v_store.opens_at or p_ends > v_store.closes_at) then
      raise exception 'escala_fora_do_expediente';
    end if;
    insert into public.user_schedules (user_id, store_id, days, starts_at, ends_at)
    values (p_user, v_me.store_id, p_days, p_starts, p_ends)
    on conflict (user_id) do update set days = excluded.days, starts_at = excluded.starts_at, ends_at = excluded.ends_at;
  end if;
  perform public.write_log('escala_alterada', 'profiles', p_user::text,
    to_jsonb(v_before) - 'user_id' - 'store_id',
    case when p_days is null then null
         else jsonb_build_object('days', p_days, 'starts_at', p_starts, 'ends_at', p_ends) end);
end
$$;

-- ---------------------------------------------------------------------------
-- Liberação temporária (inventário, hora extra): vale até a hora combinada, no máximo 24 h.
-- ---------------------------------------------------------------------------
create function public.grant_override(p_user uuid, p_until timestamptz, p_reason text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
  v_id uuid;
begin
  v_target := public.access_target(p_user);
  if p_until is null or p_until <= now() or p_until > now() + interval '24 hours' then
    raise exception 'prazo_invalido';
  end if;
  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  insert into public.access_overrides (store_id, user_id, until, reason, created_by)
  values (v_target.store_id, p_user, p_until, btrim(p_reason), auth.uid())
  returning id into v_id;
  perform public.write_log('liberacao_temporaria', 'profiles', p_user::text, null,
    jsonb_build_object('until', p_until, 'reason', btrim(p_reason)));
  return v_id;
end
$$;

create function public.revoke_override(p_override uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_o public.access_overrides;
begin
  select * into v_o from public.access_overrides where id = p_override and store_id = public.current_store();
  if not found then
    raise exception 'liberacao_nao_encontrada';
  end if;
  perform public.access_target(v_o.user_id);
  update public.access_overrides set until = least(until, now()) where id = p_override;
  perform public.write_log('liberacao_cancelada', 'profiles', v_o.user_id::text, null, jsonb_build_object('override', p_override));
end
$$;

-- O proxy avisa que barrou alguém: fica no log, no máximo 1 vez por pessoa e motivo a cada 10 minutos.
create function public.note_gate_denied(p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.current_store() is null then
    return;
  end if;
  if p_reason not in ('fora_do_horario', 'pausado', 'aparelho_pendente', 'aparelho_nao_autorizado', 'sessao_encerrada') then
    raise exception 'motivo_invalido';
  end if;
  if exists (select 1 from public.audit_log
              where user_id = auth.uid() and action = 'acesso_negado'
                and after ->> 'motivo' = p_reason and created_at > now() - interval '10 minutes') then
    return;
  end if;
  perform public.write_log('acesso_negado', 'profiles', auth.uid()::text, null, jsonb_build_object('motivo', p_reason));
end
$$;

-- Para a tela de usuários: escala e liberação vigente de cada pessoa ativa da loja.
create function public.list_schedules() returns table (
  user_id uuid, days smallint[], starts_at time, ends_at time, override_until timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_permission('manage_access') or public.has_permission('store_settings')) then
    raise exception 'sem_permissao';
  end if;
  return query
    select p.user_id, s.days, s.starts_at, s.ends_at,
           (select max(o.until) from public.access_overrides o where o.user_id = p.user_id and o.until > now())
      from public.profiles p
      left join public.user_schedules s on s.user_id = p.user_id
     where p.store_id = public.current_store() and p.active;
end
$$;

revoke all on function
  public.list_schedules(), public.schedule_allows(timestamptz, text, smallint[], time, time), public.access_gate(),
  public.block_if_user_gated(), public.my_access(), public.access_target(uuid),
  public.set_store_hours(time, time, smallint[]), public.set_store_timezone(text), public.set_user_schedule(uuid, smallint[], time, time),
  public.grant_override(uuid, timestamptz, text), public.revoke_override(uuid), public.note_gate_denied(text)
from public, anon, authenticated;
grant execute on function
  public.list_schedules(), public.access_gate(), public.my_access(),
  public.set_store_hours(time, time, smallint[]), public.set_store_timezone(text), public.set_user_schedule(uuid, smallint[], time, time),
  public.grant_override(uuid, timestamptz, text), public.revoke_override(uuid), public.note_gate_denied(text)
to authenticated;
