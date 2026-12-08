-- Granelado — Tarefa 2: base multiloja (lojas, perfis, contadores, log) com RLS.
--
-- Regra de ouro: o navegador só LÊ (e só da própria loja). Toda escrita acontece
-- por funções do banco (security definer) criadas nas próximas migrações.

-- Níveis de usuário dentro de uma loja. O dono da plataforma fica em outra tabela.
create type public.user_role as enum ('manager', 'supervisor', 'seller', 'cashier');

-- Uma loja = um CNPJ completo (filiais são lojas separadas).
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  cnpj text not null unique check (cnpj ~ '^[0-9]{14}$'),
  name text not null,
  status text not null default 'active',
  timezone text not null default 'America/Sao_Paulo',
  access_until timestamptz,                 -- fim do teste/pagamento/acesso gratuito
  is_partner boolean not null default false,
  partner_label text,
  created_at timestamptz not null default now()
);

-- Pessoas que usam a loja. user_code é sequencial por loja e nunca reaproveitado.
create table public.profiles (
  user_id uuid primary key references auth.users (id),
  store_id uuid not null references public.stores (id),
  name text not null,
  phone text,
  role public.user_role not null,
  user_code int not null,
  active boolean not null default true,
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (store_id, user_code)
);
create index profiles_store_idx on public.profiles (store_id);

-- Dono da plataforma (você). Ninguém lê esta tabela pelo navegador.
create table public.platform_owners (
  user_id uuid primary key references auth.users (id)
);

-- Contadores que só crescem. scope = dia (número do pedido) ou 1970-01-01 (sem escopo).
create table public.counters (
  store_id uuid not null references public.stores (id),
  name text not null,
  scope date not null default date '1970-01-01',
  value int not null,
  primary key (store_id, name, scope)
);

-- Registro de tudo o que importa para auditoria.
create table public.audit_log (
  id bigint generated always as identity primary key,
  store_id uuid references public.stores (id),
  user_id uuid,
  action text not null,
  entity text,
  entity_id text,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_store_idx on public.audit_log (store_id, created_at);

-- ---------------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------------

-- Loja do usuário logado (nulo se não existe ou está inativo).
create function public.current_store() returns uuid
language sql stable security definer set search_path = public as $$
  select store_id from public.profiles where user_id = auth.uid() and active
$$;

-- O usuário logado é o dono da plataforma?
create function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.platform_owners where user_id = auth.uid())
$$;

-- Próximo número de um contador (atômico: dois pedidos simultâneos nunca recebem o mesmo).
create function public.next_counter(p_store uuid, p_name text, p_scope date default null)
returns int
language sql security definer set search_path = public as $$
  insert into public.counters as c (store_id, name, scope, value)
  values (p_store, p_name, coalesce(p_scope, date '1970-01-01'), 1)
  on conflict (store_id, name, scope) do update set value = c.value + 1
  returning value
$$;

-- Grava uma linha no log, em nome do usuário logado e da loja dele.
create function public.write_log(
  p_action text, p_entity text, p_entity_id text, p_before jsonb, p_after jsonb
) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_log (store_id, user_id, action, entity, entity_id, before, after)
  values (public.current_store(), auth.uid(), p_action, p_entity, p_entity_id, p_before, p_after)
$$;

-- ---------------------------------------------------------------------------
-- Segurança: RLS ligada e permissões explícitas
-- ---------------------------------------------------------------------------
alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.platform_owners enable row level security;
alter table public.counters enable row level security;
alter table public.audit_log enable row level security;

-- Nada é aberto por padrão; liberamos só o que o navegador precisa ler.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select on public.stores, public.profiles, public.audit_log to authenticated;
grant execute on function public.current_store(), public.is_owner() to authenticated;

create policy stores_select on public.stores for select to authenticated
  using (id = public.current_store() or public.is_owner());
create policy profiles_select on public.profiles for select to authenticated
  using (store_id = public.current_store() or public.is_owner());
create policy audit_log_select on public.audit_log for select to authenticated
  using (store_id = public.current_store() or public.is_owner());
-- counters e platform_owners: RLS ligada, sem política e sem permissão = invisíveis ao navegador.
