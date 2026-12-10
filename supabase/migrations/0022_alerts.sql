-- Granelado — Tarefa 23 (R24): fila de aparelhos, lista de aparelhos por pessoa e avisos de acesso.
-- Só quem tem "gerenciar acesso" enxerga; o supervisor enxerga apenas vendedor e caixa, o gestor enxerga todos.
-- Tudo é filtrado pela loja de quem chama (as tabelas continuam fechadas ao navegador).

-- Pergunta usada pelas quatro funções: a pessoa que chama pode cuidar de quem tem este papel?
create function public.can_manage_role(p_role public.user_role) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  v_me public.user_role;
begin
  select role into v_me from public.profiles where user_id = auth.uid() and active;
  return v_me = 'manager' or (v_me is not null and p_role in ('seller', 'cashier'));
end
$$;

-- Fila: aparelhos esperando aprovação que esta pessoa pode decidir.
-- Fica de fora o aparelho de gestor (ele se confirma por código de e-mail) e o da própria pessoa.
create function public.list_pending_devices() returns table (
  device_id uuid, user_id uuid, user_code int, user_name text, role public.user_role, label text, requested_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('manage_access') then
    raise exception 'sem_permissao';
  end if;
  return query
    select d.id, p.user_id, p.user_code, p.name, p.role, d.label, d.created_at
      from public.user_devices d
      join public.profiles p on p.user_id = d.user_id
     where d.store_id = public.current_store()
       and d.status = 'pending'
       and p.active
       and p.role <> 'manager'
       and p.user_id <> auth.uid()
       and public.can_manage_role(p.role)
     order by d.created_at;
end
$$;

-- Todos os aparelhos de uma pessoa da loja (aprovados, pendentes, recusados e revogados).
create function public.list_user_devices(p_user uuid) returns table (
  device_id uuid, label text, status text, created_at timestamptz, decided_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
declare
  v_p public.profiles;
begin
  if not public.has_permission('manage_access') then
    raise exception 'sem_permissao';
  end if;
  select * into v_p from public.profiles where user_id = p_user and store_id = public.current_store();
  if not found then
    raise exception 'usuario_nao_encontrado';
  end if;
  if p_user <> auth.uid() and not public.can_manage_role(v_p.role) then
    raise exception 'sem_permissao';
  end if;
  return query
    select d.id, d.label, d.status, d.created_at, d.decided_at
      from public.user_devices d
     where d.user_id = p_user
     order by d.created_at desc;
end
$$;

-- Avisos dos últimos 30 dias (aparelho novo e sessão derrubada), do mais novo para o mais antigo.
create function public.list_access_alerts() returns table (
  alert_id uuid, kind text, user_name text, user_code int, created_at timestamptz, seen_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('manage_access') then
    raise exception 'sem_permissao';
  end if;
  return query
    select a.id, a.kind, p.name, p.user_code, a.created_at, a.seen_at
      from public.access_alerts a
      left join public.profiles p on p.user_id = a.user_id
     where a.store_id = public.current_store()
       and a.created_at > now() - interval '30 days'
       and (p.user_id is null and public.can_manage_role('manager') or p.user_id is not null and public.can_manage_role(p.role))
     order by a.created_at desc;
end
$$;

create function public.mark_alerts_seen() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('manage_access') then
    raise exception 'sem_permissao';
  end if;
  update public.access_alerts a set seen_at = now()
   where a.store_id = public.current_store()
     and a.seen_at is null
     and a.created_at > now() - interval '30 days'
     and (a.user_id is null and public.can_manage_role('manager')
          or exists (select 1 from public.profiles p where p.user_id = a.user_id and public.can_manage_role(p.role)));
end
$$;

revoke all on function
  public.can_manage_role(public.user_role), public.list_pending_devices(), public.list_user_devices(uuid),
  public.list_access_alerts(), public.mark_alerts_seen()
from public, anon, authenticated;
grant execute on function
  public.list_pending_devices(), public.list_user_devices(uuid), public.list_access_alerts(), public.mark_alerts_seen()
to authenticated;
