-- Granelado — Tarefa 8: registro de reimpressão de etiqueta (R19).

-- Quem pode incluir estoque pode reimprimir; fica no log quem reimprimiu e qual código.
create function public.log_reprint(p_group uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_group public.groups;
begin
  if not public.has_permission('include_stock') then
    raise exception 'sem_permissao';
  end if;
  select * into v_group from public.groups
   where id = p_group and store_id = public.current_store() and status = 'active';
  if not found then
    raise exception 'etiqueta_invalida';
  end if;
  perform public.write_log('reimpressao', 'groups', p_group::text, null,
                           jsonb_build_object('code', v_group.code));
end
$$;

revoke all on function public.log_reprint(uuid) from public, anon, authenticated;
grant execute on function public.log_reprint(uuid) to authenticated;
