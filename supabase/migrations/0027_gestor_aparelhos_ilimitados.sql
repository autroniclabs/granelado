-- Granelado — o gestor também não tem limite de aparelhos (só vendedor e caixa continuam com 2 aprovados e 5 pendentes).

create or replace function public.register_login(p_label text) returns text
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
    -- Dono da plataforma, gestor e supervisor não têm limite de aparelhos; os demais podem ter até 5 esperando aprovação.
    if not public.is_owner() and v_p.role not in ('supervisor', 'manager') and (select count(*) from public.user_devices where user_id = v_p.user_id and status = 'pending') >= 5 then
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

create or replace function public.decide_device(p_device uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_dev public.user_devices;
begin
  v_dev := public.device_target(p_device);
  if v_dev.status <> 'pending' then
    raise exception 'aparelho_nao_pendente';
  end if;
  if p_approve then
    -- Gestor e supervisor não têm limite de aparelhos; vendedor e caixa, até 2.
    if not exists (select 1 from public.profiles where user_id = v_dev.user_id and role in ('supervisor', 'manager'))
       and (select count(*) from public.user_devices where user_id = v_dev.user_id and status = 'approved') >= 2 then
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

create or replace function public.confirm_device_by_code() returns void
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
  -- O gestor (e, portanto, o dono que também é gestor) aprova quantos aparelhos quiser: sem limite.
  update public.user_devices set status = 'approved', decided_by = auth.uid(), decided_at = now() where id = v_dev.id;
  update public.profiles set session_device = v_dev.id where user_id = v_me.user_id;
  perform public.write_log('aparelho_aprovado', 'user_devices', v_dev.id::text, null,
    jsonb_build_object('user', v_me.user_id, 'por', 'codigo_de_email'));
end
$$;

