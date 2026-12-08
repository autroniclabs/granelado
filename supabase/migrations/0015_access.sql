-- Granelado — Tarefa 16: estado de acesso, tolerância de 3 dias e bloqueio (R15).
-- active  : até access_until (inclusive) ou sem prazo (access_until nulo);
-- grace   : nos 3 dias seguintes (aviso na tela);
-- blocked : depois disso. Loja bloqueada não grava nada (pedidos, estoque, produtos, auditoria); consultas e relatórios seguem.

create function public.access_state_of(p_until timestamptz, p_now timestamptz) returns text
language sql immutable as $$
  select case when p_until is null or p_now <= p_until then 'active'
              when p_now <= p_until + interval '3 days' then 'grace'
              else 'blocked' end
$$;

create function public.store_access_state(p_store uuid) returns text
language sql stable security definer set search_path = public as $$
  select public.access_state_of(access_until, now()) from public.stores where id = p_store
$$;

-- Situação da loja de quem está logado (para o aviso e para o bloqueio das telas). Dono da plataforma e sem loja: vazio.
create function public.my_access() returns table (state text, access_until timestamptz)
language sql stable security definer set search_path = public as $$
  select public.access_state_of(s.access_until, now()), s.access_until
    from public.stores s where s.id = public.current_store()
$$;

-- Trava única de escrita: qualquer gravação nas tabelas de operação de uma loja bloqueada é recusada.
create function public.block_if_store_blocked() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid;
begin
  if tg_table_name = 'audit_items' then
    select store_id into v_store from public.audits where id = new.audit_id;
  else
    v_store := new.store_id;
  end if;
  if public.store_access_state(v_store) = 'blocked' then
    raise exception 'loja_bloqueada';
  end if;
  return new;
end
$$;

create trigger trava_loja_bloqueada before insert or update on public.products
  for each row execute function public.block_if_store_blocked();
create trigger trava_loja_bloqueada before insert or update on public.groups
  for each row execute function public.block_if_store_blocked();
create trigger trava_loja_bloqueada before insert or update on public.movements
  for each row execute function public.block_if_store_blocked();
create trigger trava_loja_bloqueada before insert or update on public.orders
  for each row execute function public.block_if_store_blocked();
create trigger trava_loja_bloqueada before insert or update on public.audits
  for each row execute function public.block_if_store_blocked();
create trigger trava_loja_bloqueada before insert or update on public.audit_items
  for each row execute function public.block_if_store_blocked();

revoke all on function public.access_state_of(timestamptz, timestamptz), public.store_access_state(uuid),
  public.my_access(), public.block_if_store_blocked() from public, anon, authenticated;
grant execute on function public.my_access() to authenticated;
