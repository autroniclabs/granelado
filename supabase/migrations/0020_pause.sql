-- Granelado — Tarefa 21 (R23): pausa de acesso.
-- Gestor ou supervisor pausa uma pessoa na hora (saiu da loja para resolver algo particular).
-- A pausa vence a escala e a liberação temporária. Gestor não é pausável.

alter table public.profiles
  add column paused_at timestamptz,
  add column paused_by uuid,
  add column pause_reason text;

-- Porteiro: a pausa é checada primeiro e a liberação temporária não a levanta.
create or replace function public.access_gate() returns text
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
  if v_p.paused_at is not null then
    return 'pausado';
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

create function public.pause_user(p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
begin
  v_target := public.access_target(p_user);
  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  if v_target.paused_at is not null then
    raise exception 'usuario_ja_pausado';
  end if;
  update public.profiles
     set paused_at = now(), paused_by = auth.uid(), pause_reason = btrim(p_reason)
   where user_id = p_user;
  perform public.write_log('acesso_pausado', 'profiles', p_user::text, null,
    jsonb_build_object('reason', btrim(p_reason)));
end
$$;

create function public.unpause_user(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target public.profiles;
begin
  v_target := public.access_target(p_user);
  if v_target.paused_at is null then
    raise exception 'usuario_nao_pausado';
  end if;
  update public.profiles set paused_at = null, paused_by = null, pause_reason = null where user_id = p_user;
  perform public.write_log('acesso_liberado', 'profiles', p_user::text, null, null);
end
$$;

-- A tela de usuários passa a saber também quem está pausado.
drop function public.list_schedules();
create function public.list_schedules() returns table (
  user_id uuid, days smallint[], starts_at time, ends_at time, override_until timestamptz,
  paused_at timestamptz, pause_reason text
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_permission('manage_access') or public.has_permission('store_settings')) then
    raise exception 'sem_permissao';
  end if;
  return query
    select p.user_id, s.days, s.starts_at, s.ends_at,
           (select max(o.until) from public.access_overrides o where o.user_id = p.user_id and o.until > now()),
           p.paused_at, p.pause_reason
      from public.profiles p
      left join public.user_schedules s on s.user_id = p.user_id
     where p.store_id = public.current_store() and p.active;
end
$$;

revoke all on function public.pause_user(uuid, text), public.unpause_user(uuid), public.list_schedules()
  from public, anon, authenticated;
grant execute on function public.pause_user(uuid, text), public.unpause_user(uuid), public.list_schedules()
  to authenticated;
