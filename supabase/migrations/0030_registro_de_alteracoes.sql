-- Granelado — Registro de alterações: leitura do audit_log por nível.
-- Gestor vê tudo da loja. Quem não é gestor (supervisor) vê só estoque, pedidos, auditoria e os
-- acessos de vendedor e caixa. Linhas sem loja (plataforma) nunca aparecem.

-- Categoria e peso de cada ação (cópia da tabela do design). Ação fora da lista: outras, atenção.
create function public.log_action_info(p_action text, out category text, out weight text)
language sql immutable set search_path = public as $$
  select
    case
      when p_action in ('baixa', 'grupo_excluido', 'etiqueta_substituida', 'reimpressao', 'etiqueta_invalida',
                        'aviso_grupo_aberto_ignorado', 'grupo_incluido') then 'estoque'
      when p_action in ('pedido_cancelado', 'pedido_estornado', 'pedido_lancado', 'pedido_liberado') then 'pedidos'
      when p_action in ('aparelho_novo', 'aparelho_aprovado', 'aparelho_recusado', 'aparelho_revogado',
                        'sessao_derrubada', 'acesso_negado', 'acesso_pausado', 'acesso_liberado',
                        'liberacao_temporaria', 'liberacao_cancelada', 'aparelho_registrado') then 'acessos'
      when p_action in ('usuario_criado', 'permissao_alterada', 'nivel_alterado', 'convite_aceito',
                        'usuario_ativado', 'usuario_inativado', 'gestor_nomeado', 'gestor_excluido', 'gestor_saiu') then 'pessoas'
      when p_action in ('produto_criado', 'produto_alterado', 'sku_alterado', 'expediente_alterado',
                        'escala_alterada', 'fuso_alterado') then 'configuracao'
      when p_action in ('auditoria_aberta', 'auditoria_encerrada', 'consistencia_verificada') then 'auditoria'
      else 'outras'
    end,
    case
      when p_action in ('grupo_incluido', 'pedido_lancado', 'pedido_liberado', 'aparelho_registrado',
                        'auditoria_aberta', 'auditoria_encerrada', 'consistencia_verificada') then 'routine'
      else 'attention'
    end
$$;

-- Linhas do registro, da mais recente para a mais antiga. p_from e p_to são datas no fuso da loja.
create function public.change_log(
  p_from date, p_to date, p_user int default null, p_category text default null, p_routine boolean default false
) returns table (
  id bigint, created_at timestamptz, user_label text, action text, category text, weight text,
  entity text, entity_id text, before jsonb, after jsonb, reason text
)
language plpgsql stable security definer set search_path = public as $$
declare
  v_store uuid := public.current_store();
  v_manager boolean;
  v_tz text;
  v_start timestamptz;
  v_end timestamptz;
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  if p_from is null or p_to is null then
    raise exception 'periodo_obrigatorio';
  end if;
  if p_from > p_to then
    raise exception 'periodo_invalido';
  end if;

  select pr.role = 'manager' into v_manager from public.profiles pr where pr.user_id = auth.uid();
  select s.timezone into v_tz from public.stores s where s.id = v_store;
  v_start := p_from::timestamp at time zone v_tz;
  v_end := (p_to + 1)::timestamp at time zone v_tz;

  return query
    select a.id, a.created_at,
           case when u.user_id is null then null
                else lpad(u.user_code::text, 4, '0') || ' - ' || u.name end,
           a.action, i.category, i.weight, a.entity, a.entity_id, a.before, a.after,
           coalesce(nullif(btrim(a.after ->> 'reason'), ''), nullif(btrim(a.after ->> 'motivo'), ''))
      from public.audit_log a
      cross join lateral public.log_action_info(a.action) i
      left join public.profiles u on u.user_id = a.user_id and u.store_id = v_store
     where a.store_id = v_store
       and a.created_at >= v_start and a.created_at < v_end
       and (p_user is null or u.user_code = p_user)
       and (p_category is null or i.category = p_category)
       and (p_routine or i.weight = 'attention')
       and (v_manager
            or i.category in ('estoque', 'pedidos', 'auditoria')
            -- acessos: só quando dá para saber que a pessoa afetada é vendedor ou caixa
            or (i.category = 'acessos' and exists (
                  select 1 from public.profiles t
                   where t.store_id = v_store
                     and t.role in ('seller', 'cashier')
                     and ((a.entity = 'profiles' and t.user_id::text = a.entity_id)
                       or (a.entity = 'user_devices' and t.user_id in (
                             select d.user_id from public.user_devices d
                              where d.id::text = a.entity_id and d.store_id = v_store))))))
     order by a.created_at desc, a.id desc;
end
$$;

-- Contagem, por ação de atenção, de um dia (nulo = hoje na loja). Mesma visibilidade de change_log.
create function public.change_log_summary(p_date date default null)
returns table (action text, total bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  v_day date := p_date;
begin
  if not public.has_permission('audit') then
    raise exception 'sem_permissao';
  end if;
  if v_day is null then
    select (now() at time zone s.timezone)::date into v_day
      from public.stores s where s.id = public.current_store();
  end if;

  return query
    select c.action, count(*)
      from public.change_log(v_day, v_day) c
     group by c.action
     order by count(*) desc, c.action;
end
$$;

revoke all on function
  public.log_action_info(text), public.change_log(date, date, int, text, boolean), public.change_log_summary(date)
from public, anon, authenticated;
grant execute on function
  public.change_log(date, date, int, text, boolean), public.change_log_summary(date)
to authenticated;

-- Reimpressão de etiqueta passa a exigir motivo. A versão sem motivo deixa de existir.
drop function public.log_reprint(uuid);

create function public.log_reprint(p_group uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_group public.groups;
begin
  if not public.has_permission('include_stock') then
    raise exception 'sem_permissao';
  end if;
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'motivo_obrigatorio';
  end if;
  select * into v_group from public.groups
   where id = p_group and store_id = public.current_store() and status = 'active';
  if not found then
    raise exception 'etiqueta_invalida';
  end if;
  perform public.write_log('reimpressao', 'groups', p_group::text, null,
                           jsonb_build_object('code', v_group.code, 'reason', btrim(p_reason)));
end
$$;

revoke all on function public.log_reprint(uuid, text) from public, anon, authenticated;
grant execute on function public.log_reprint(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Leitura direta da tabela (API, por fora das telas): só o gestor da própria
-- loja e o dono da plataforma. Os demais leem pelas funções acima, que
-- aplicam o nível de quem pergunta.
-- ---------------------------------------------------------------------------
drop policy audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log for select to authenticated
  using (
    public.is_owner()
    or (store_id = public.current_store()
        and exists (select 1 from public.profiles p
                     where p.user_id = auth.uid() and p.role = 'manager'))
  );
