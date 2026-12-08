-- Granelado — Tarefa 15: auditoria por leitura de etiquetas (R21) e verificação de consistência.
-- Regra de ouro: NADA aqui altera groups.balance nem cria movimentação. A auditoria só compara e relata.

create table public.audits (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id),
  product_id uuid references public.products (id),   -- nulo = todos os produtos
  opened_by uuid not null references auth.users (id),
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);
create index audits_store_idx on public.audits (store_id, opened_at);

create table public.audit_items (
  audit_id uuid not null references public.audits (id),
  group_id uuid not null references public.groups (id),
  counted numeric(14,3) not null check (counted >= 0),
  system_balance numeric(14,3) not null,               -- saldo do sistema no momento da leitura
  read_at timestamptz not null default now(),
  primary key (audit_id, group_id)
);

alter table public.audits enable row level security;
alter table public.audit_items enable row level security;
revoke all on public.audits, public.audit_items from anon, authenticated;

create function public.open_audit(p_product uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_id uuid;
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  if p_product is not null and not exists (
       select 1 from public.products where id = p_product and store_id = v_store) then
    raise exception 'produto_nao_encontrado';
  end if;
  insert into public.audits (store_id, product_id, opened_by)
  values (v_store, p_product, auth.uid()) returning id into v_id;
  perform public.write_log('auditoria_aberta', 'audits', v_id::text, null,
                           jsonb_build_object('product_id', p_product));
  return v_id;
end
$$;

-- Lê o grupo pelo código e grava a quantidade encontrada. Etiqueta inválida (inexistente, esgotada, excluída,
-- de outra loja): devolve vazio e registra a tentativa, como resolve_group. Ler de novo o mesmo grupo refaz a contagem.
create function public.record_count(p_audit uuid, p_group_code int, p_counted numeric)
returns table (difference numeric, moved_since_read boolean)
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_audit public.audits;
  v_group public.groups;
  v_prev public.audit_items;
  v_moved boolean := false;
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  select * into v_audit from public.audits where id = p_audit and store_id = v_store;
  if not found then
    raise exception 'auditoria_nao_encontrada';
  end if;
  if v_audit.closed_at is not null then
    raise exception 'auditoria_encerrada';
  end if;
  if p_counted is null or p_counted < 0 then
    raise exception 'quantidade_invalida';
  end if;

  select * into v_group from public.groups
   where store_id = v_store and code = p_group_code and status = 'active';
  if not found then
    perform public.write_log('etiqueta_invalida', 'groups', null, null, jsonb_build_object('code', p_group_code));
    return;
  end if;
  if v_audit.product_id is not null and v_group.product_id <> v_audit.product_id then
    raise exception 'grupo_fora_do_escopo';
  end if;

  select * into v_prev from public.audit_items where audit_id = p_audit and group_id = v_group.id;
  if found then
    v_moved := exists (select 1 from public.movements m
                        where m.group_id = v_group.id and m.created_at > v_prev.read_at);
  end if;

  insert into public.audit_items (audit_id, group_id, counted, system_balance, read_at)
  values (p_audit, v_group.id, p_counted, v_group.balance, clock_timestamp())
  on conflict (audit_id, group_id)
  do update set counted = excluded.counted, system_balance = excluded.system_balance, read_at = excluded.read_at;

  return query select p_counted - v_group.balance, v_moved;
end
$$;

create function public.close_audit(p_audit uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_audit public.audits;
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  select * into v_audit from public.audits where id = p_audit and store_id = v_store for update;
  if not found then
    raise exception 'auditoria_nao_encontrada';
  end if;
  if v_audit.closed_at is not null then
    raise exception 'auditoria_encerrada';
  end if;
  update public.audits set closed_at = now() where id = p_audit;
  perform public.write_log('auditoria_encerrada', 'audits', p_audit::text, null, null);
end
$$;

-- Relatório: grupos conferidos (com diferença) e grupos ativos do escopo ainda não lidos.
create function public.audit_report(p_audit uuid)
returns table (
  group_code int, sku text, product_name text, system_balance numeric, counted numeric,
  difference numeric, status text, moved_since_read boolean
)
language plpgsql stable security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_audit public.audits;
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  select * into v_audit from public.audits where id = p_audit and store_id = v_store;
  if not found then
    raise exception 'auditoria_nao_encontrada';
  end if;
  return query
    select g.code, p.sku, p.name, i.system_balance, i.counted, i.counted - i.system_balance,
           'conferido'::text,
           exists (select 1 from public.movements m where m.group_id = g.id and m.created_at > i.read_at)
      from public.audit_items i
      join public.groups g on g.id = i.group_id
      join public.products p on p.id = g.product_id
     where i.audit_id = p_audit
    union all
    select g.code, p.sku, p.name, g.balance, null::numeric, null::numeric, 'nao_conferido'::text, false
      from public.groups g
      join public.products p on p.id = g.product_id
     where g.store_id = v_store and g.status = 'active'
       and (v_audit.product_id is null or g.product_id = v_audit.product_id)
       and not exists (select 1 from public.audit_items i where i.audit_id = p_audit and i.group_id = g.id)
    order by 7, 1;
end
$$;

-- Lista as auditorias da loja (para a tela).
create function public.list_audits()
returns table (id uuid, product_name text, opened_at timestamptz, closed_at timestamptz, opened_by_label text, read_count bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  return query
    select a.id, p.name, a.opened_at, a.closed_at,
           case when pr.user_id is null then null else lpad(pr.user_code::text, 4, '0') || ' - ' || pr.name end,
           (select count(*) from public.audit_items i where i.audit_id = a.id)
      from public.audits a
      left join public.products p on p.id = a.product_id
      left join public.profiles pr on pr.user_id = a.opened_by and pr.store_id = v_store
     where a.store_id = v_store
     order by a.opened_at desc;
end
$$;

-- Verificação de consistência: só lê. Devolve os grupos cujo saldo guardado não é a soma dos movimentos.
create function public.check_consistency()
returns table (group_id uuid, code int, product_name text, balance numeric, movements_sum numeric, difference numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_count int;
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  return query
    select g.id, g.code, p.name, g.balance, coalesce(s.total, 0), g.balance - coalesce(s.total, 0)
      from public.groups g
      join public.products p on p.id = g.product_id
      left join (select m.group_id, sum(m.qty) as total from public.movements m
                  where m.store_id = v_store group by m.group_id) s on s.group_id = g.id
     where g.store_id = v_store and g.balance <> coalesce(s.total, 0)
     order by g.code;
  get diagnostics v_count = row_count;
  perform public.write_log('consistencia_verificada', null, null, null, jsonb_build_object('differences', v_count));
end
$$;

revoke all on function public.open_audit(uuid), public.record_count(uuid, int, numeric),
  public.close_audit(uuid), public.audit_report(uuid), public.list_audits(),
  public.check_consistency() from public, anon, authenticated;
grant execute on function public.open_audit(uuid), public.record_count(uuid, int, numeric),
  public.close_audit(uuid), public.audit_report(uuid), public.list_audits(),
  public.check_consistency() to authenticated;
