-- Tarefa 17: painel do dono, cobranca manual e convites de parceiros (R15, R16).
begin;
select plan(28);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000d1', 'dono@plataforma.test', now()),
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'supervisor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now()),
  ('00000000-0000-0000-0000-0000000000c1', 'novo@parceiro.test', now()),
  ('00000000-0000-0000-0000-0000000000c2', 'intruso@outro.test', now());
insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000d1');
insert into public.stores (id, cnpj, name, access_until) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A', now() + interval '10 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B', now() - interval '10 days');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '11911110000', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Supervisor A', '2', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '11922220000', 'manager', 1);

-- Usuario comum nao executa nenhuma funcao do dono
create function pg_temp.bloqueadas() returns int language plpgsql as $$
declare n int := 0; q text;
begin
  foreach q in array array[
    'select * from public.owner_list_stores()',
    'select * from public.owner_indicators()',
    'select public.owner_set_access(''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'', null)',
    'select public.owner_mark_paid(''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'', now() + interval ''30 days'')',
    'select public.owner_block(''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'')',
    'select public.owner_change_cnpj(''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'', ''11444777000161'')',
    'select public.owner_remove_manager(''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'', ''00000000-0000-0000-0000-0000000000a1'', ''00000000-0000-0000-0000-0000000000a2'')',
    'select public.owner_store_detail(''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'')',
    'select public.owner_invite_partner(''x@y.com'', null, null)',
    'select * from public.owner_list_invites()'] loop
    begin
      execute q;
    exception when others then
      if sqlerrm = 'sem_permissao' then n := n + 1; end if;
    end;
  end loop;
  return n;
end $$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is(pg_temp.bloqueadas(), 10, 'gestor de loja nao executa nenhuma funcao do dono');

-- Dono
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
select is((select email || '|' || phone from public.owner_list_stores() where name = 'Loja A'), 'gestor@loja.test|11911110000', 'lista mostra e-mail e celular do responsavel');
select is((select state from public.owner_list_stores() where name = 'Loja B'), 'blocked', 'lista mostra o estado (Loja B esta bloqueada)');
select is((select stores_blocked from public.owner_indicators()), 1::bigint, 'indicador conta lojas bloqueadas');

-- Prorrogar, pagar, bloquear
select public.owner_set_access('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', now() + interval '5 days');
select is((select state from public.owner_list_stores() where name = 'Loja B'), 'active', 'prorrogar reativa a loja');
select is((select count(*)::int from public.audit_log where action = 'dono_acesso_alterado' and store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 1, 'prorrogar grava log');
select throws_ok($$select public.owner_mark_paid('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null)$$, 'P0001', 'data_invalida', 'pagamento exige data');
select public.owner_mark_paid('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now() + interval '60 days');
select is((select count(*)::int from public.audit_log where action = 'dono_pagamento_registrado'), 1, 'pagamento grava log');
select public.owner_block('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select is((select state from public.owner_list_stores() where name = 'Loja A'), 'blocked', 'bloquear bloqueia na hora');
select public.owner_set_access('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null);
select is((select state from public.owner_list_stores() where name = 'Loja A'), 'active', 'sem prazo (nulo) deixa a loja ativa');
select throws_ok($$select public.owner_set_access('99999999-9999-9999-9999-999999999999', null)$$, 'P0001', 'loja_nao_encontrada', 'loja inexistente');

-- CNPJ
select throws_ok($$select public.owner_change_cnpj('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111111111')$$, 'P0001', 'cnpj_invalido', 'CNPJ invalido e recusado');
select throws_ok($$select public.owner_change_cnpj('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '45.997.418/0001-53')$$, 'P0001', 'cnpj_ja_cadastrado', 'CNPJ de outra loja e recusado');
select public.owner_change_cnpj('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11.444.777/0001-61');
select is((select cnpj from public.owner_list_stores() where name = 'Loja A'), '11444777000161', 'CNPJ valido e gravado normalizado');
select is((select count(*)::int from public.audit_log where action = 'dono_cnpj_alterado'), 1, 'troca de CNPJ grava log');

-- Gestor (o principal sai e o sucessor assume)
select throws_ok($$select public.owner_remove_manager('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-0000000000a1', null)$$, 'P0001', 'indique_o_novo_gestor', 'excluir o gestor principal exige indicar o sucessor');
select throws_ok($$select public.owner_remove_manager('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1')$$, 'P0001', 'usuario_nao_encontrado', 'o sucessor precisa ser da loja');
select public.owner_remove_manager('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2');
select is((select string_agg(name || ':' || role || ':' || active, ',' order by user_code) from public.profiles where store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'Gestor A:manager:false,Supervisor A:manager:true', 'gestor principal excluido; o sucessor vira gestor');

-- Suporte
select is(jsonb_array_length(public.owner_store_detail('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')->'users'), 2, 'detalhe mostra as pessoas da loja');
select is((select count(*)::int from public.audit_log where action = 'dono_suporte_acesso'), 0, 'abrir o detalhe nao grava log de suporte');

-- Convites
create temp table t_conv as select
  public.owner_invite_partner('Novo@Parceiro.test', now() + interval '90 days', 'parceiro beta') as ok,
  public.owner_invite_partner('intruso@outro.test', null, null) as outro;
grant select on t_conv to authenticated;
select throws_ok($$select public.owner_invite_partner('sem-arroba', null, null)$$, 'P0001', 'campos_obrigatorios', 'convite exige e-mail');
select is((select state from public.invite_info((select ok from t_conv))), 'valid', 'convite novo vale');
select is((select expires_at::date from public.owner_list_invites() where token = (select ok from t_conv)), (now() + interval '7 days')::date, 'convite expira em 7 dias');

-- Aceite por convite
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select throws_ok(format($$select public.accept_invite(%L, '12ABC34501DE35', 'Parceiro', 'Fulano', '1', true)$$, (select ok from t_conv)), 'P0001', 'convite_de_outro_email', 'convite so vale para o e-mail convidado');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select public.accept_invite((select ok from t_conv), '12ABC34501DE35', 'Loja Parceira', 'Fulano', '11999', true);
select is((select is_partner::text || '|' || partner_label from public.stores where cnpj = '12ABC34501DE35'), 'true|parceiro beta', 'loja nasce parceira com o rotulo do convite');
select ok((select access_until between now() + interval '89 days' and now() + interval '91 days' from public.stores where cnpj = '12ABC34501DE35'), 'vale o prazo do convite, e nao os 21 dias');
select throws_ok(format($$select public.accept_invite(%L, '12ABC34501DE35', 'x', 'y', '1', true)$$, (select ok from t_conv)), 'P0001', 'convite_usado', 'convite usado nao serve de novo');

-- Convite vencido
reset role;
update public.invites set expires_at = now() - interval '1 day' where token = (select outro from t_conv);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select throws_ok(format($$select public.accept_invite(%L, '12ABC34501DE35', 'x', 'y', '1', true)$$, (select outro from t_conv)), 'P0001', 'convite_expirado', 'convite vencido e recusado');

select * from finish();
rollback;
