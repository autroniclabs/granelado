-- Granelado — O gestor corrige o nome de qualquer pessoa da própria loja (inclusive o dele).
-- Muda só o nome; exige ao menos uma letra, para não aceitar um telefone no lugar.

create function public.rename_user(p_user uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_target public.profiles;
begin
  if not exists (select 1 from public.profiles
                  where user_id = auth.uid() and active and role = 'manager') then
    raise exception 'sem_permissao';
  end if;
  if v_name !~ '[[:alpha:]]' or length(v_name) > 80 then
    raise exception 'nome_invalido';
  end if;
  select * into v_target from public.profiles
   where user_id = p_user and store_id = public.current_store() for update;
  if not found then
    raise exception 'usuario_nao_encontrado';
  end if;
  if v_target.name = v_name then
    return;
  end if;
  update public.profiles set name = v_name where user_id = p_user;
  perform public.write_log('nome_alterado', 'profiles', p_user::text,
    jsonb_build_object('name', v_target.name), jsonb_build_object('name', v_name));
end
$$;

revoke all on function public.rename_user(uuid, text) from public, anon, authenticated;
grant execute on function public.rename_user(uuid, text) to authenticated;

-- A ação nova entra em "Pessoas e permissões" no Registro de alterações (o resto é igual à 0030).
create or replace function public.log_action_info(p_action text, out category text, out weight text)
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
                        'usuario_ativado', 'usuario_inativado', 'gestor_nomeado', 'gestor_excluido', 'gestor_saiu',
                        'nome_alterado') then 'pessoas'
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
