-- Tarefas 19 e 24: isolamento completo entre lojas. Um usuario da loja A tenta ler e chamar cada funcao com ids e codigos da loja B:
-- tudo deve falhar ou voltar vazio. Nenhuma loja real entra antes deste teste passar.
begin;
select plan(28);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@a.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@b.test', now()),
  ('00000000-0000-0000-0000-0000000000b3', 'vendedor@b.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '2', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000b3', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Vendedor B', '3', 'seller', 2);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 1, 500),
  ('33333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cabo', 'Cabo', 'm', 1, 500);

create function pg_temp.eu(n text) returns void language sql as $$
  select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || n || '","role":"authenticated"}', true) $$;
-- quantas das consultas/chamadas falham (qualquer erro)
create function pg_temp.falhas(qs text[]) returns int language plpgsql as $$
declare q text; n int := 0;
begin
  foreach q in array qs loop
    begin execute q;
    exception
      when undefined_function or syntax_error or undefined_column or undefined_table then raise exception 'chamada mal escrita no teste: % (%)', q, sqlerrm;
      when others then n := n + 1;
    end;
  end loop;
  return n;
end $$;
create function pg_temp.linhas(q text) returns bigint language plpgsql as $$
declare n bigint;
begin execute 'select count(*) from (' || q || ') x' into n; return n; end $$;
create function pg_temp.gid(c int) returns uuid language sql security definer as
  $$ select id from public.groups where code = c and store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$;
create function pg_temp.oid(n text) returns uuid language sql security definer as $$ select id from public.orders where note = n $$;
create function pg_temp.saldoB() returns numeric language sql security definer as
  $$ select sum(balance) from public.groups where store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$;
create function pg_temp.pendentesB() returns bigint language sql security definer as
  $$ select count(*) from public.orders where store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and status = 'awaiting_payment' $$;

set local role authenticated;
-- Loja A
select pg_temp.eu('a1');
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');
select * from public.include_group('11111111-1111-1111-1111-111111111111', 5, 1, 'inclusao');
create temp table t_a as select public.open_audit(null) as audit;
grant select on t_a to authenticated;
-- Loja B (grupos 1, 2 e 3; pedidos; auditoria)
select pg_temp.eu('b1');
select * from public.include_group('33333333-3333-3333-3333-333333333333', 20, 1, 'inclusao');
select * from public.include_group('33333333-3333-3333-3333-333333333333', 8, 1, 'inclusao');
select * from public.include_group('33333333-3333-3333-3333-333333333333', 6, 1, 'inclusao');
select pg_temp.eu('b3');
select * from public.place_order('33333333-3333-3333-3333-333333333333', 'B1', ('[{"group_id": "' || pg_temp.gid(1) || '", "qty": "2"}]')::jsonb);
select * from public.place_order('33333333-3333-3333-3333-333333333333', 'B2', ('[{"group_id": "' || pg_temp.gid(2) || '", "qty": "1"}]')::jsonb, true);
select pg_temp.eu('b1');
select public.release_order(pg_temp.oid('B2'));
create temp table t_b as select public.open_audit('33333333-3333-3333-3333-333333333333') as audit;
grant select on t_b to authenticated;
select * from public.record_count((select audit from t_b), 1, 5);
reset role;
insert into public.invites (token, email, partner_label) values ('99999999-9999-9999-9999-999999999999', 'x@b.test', 'convite de B');
update public.groups set balance = balance + 1 where code = 3 and store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';  -- saldo de B "adulterado"
-- Controle de acesso humano (R22 a R24) da loja B: escala, liberacao, pausa, aparelhos e aviso.
insert into public.user_schedules (user_id, store_id, days, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000b3', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '{1,2}', '08:00', '12:00');
insert into public.access_overrides (id, store_id, user_id, until, reason, created_by) values
  ('0e000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-0000000000b3', now() + interval '2 hours', 'x', '00000000-0000-0000-0000-0000000000b1');
update public.profiles set paused_at = now(), paused_by = '00000000-0000-0000-0000-0000000000b1', pause_reason = 'x' where user_id = '00000000-0000-0000-0000-0000000000b3';
insert into public.user_devices (id, store_id, user_id, code_hash, label, status) values
  ('db000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-0000000000b3', 'hb1', 'Celular B', 'approved'),
  ('db000000-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-0000000000b3', 'hb2', 'Tablet B', 'pending');
insert into public.access_alerts (store_id, kind, user_id, device_id) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aparelho_novo', '00000000-0000-0000-0000-0000000000b3', 'db000000-0000-0000-0000-000000000002');
create temp table t_antes as select pg_temp.saldoB() as saldo, pg_temp.pendentesB() as pend,
  (select count(*) from public.profiles where paused_at is not null) as pausados;
set local role authenticated;
select pg_temp.eu('a1');

-- 1. Leituras diretas (a seguranca por linha so mostra a loja de A)
select is(pg_temp.linhas($$select 1 from public.products where store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$), 0::bigint, 'produtos de B invisiveis');
select is(pg_temp.linhas($$select 1 from public.groups where store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$), 0::bigint, 'grupos de B invisiveis');
select is(pg_temp.linhas($$select 1 from public.profiles where store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$), 0::bigint, 'pessoas de B invisiveis');
select is(pg_temp.linhas($$select 1 from public.audit_log where store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$), 0::bigint, 'log de B invisivel');
select is(pg_temp.linhas($$select 1 from public.stores$$), 1::bigint, 'so a propria loja');
-- 2. Tabelas sem acesso direto
select is(pg_temp.falhas(array[
  'select * from public.movements', 'select * from public.orders', 'select * from public.audits',
  'select * from public.audit_items', 'select * from public.invites', 'select * from public.counters',
  'select * from public.platform_owners']), 7, 'movimentos, pedidos, auditorias, convites, contadores e donos nao sao lidos direto');

-- 3. Funcoes de escrita com ids da loja B: todas falham
select is(pg_temp.falhas(array[
  format('select public.write_off(%L, 1, ''x'')', pg_temp.gid(1)),
  format('select public.exclude_group(%L, ''x'')', pg_temp.gid(1)),
  format('select public.replace_label(%L, ''x'')', pg_temp.gid(1)),
  format('select public.log_reprint(%L, ''x'')', pg_temp.gid(1)),
  format('select public.release_order(%L)', pg_temp.oid('B1')),
  format('select public.cancel_order(%L, ''x'')', pg_temp.oid('B1')),
  format('select public.refund_order(%L, ''x'')', pg_temp.oid('B2')),
  format('select * from public.place_order(''33333333-3333-3333-3333-333333333333'', null, ''[{"group_id": "%s", "qty": "1"}]''::jsonb)', pg_temp.gid(1)),
  'select * from public.include_group(''33333333-3333-3333-3333-333333333333'', 1, 1, ''x'')',
  'select public.open_audit(''33333333-3333-3333-3333-333333333333'')',
  format('select * from public.record_count(%L, 1, 1)', (select audit from t_b)),
  format('select public.close_audit(%L)', (select audit from t_b)),
  format('select * from public.audit_report(%L)', (select audit from t_b)),
  'select public.set_user_active(''00000000-0000-0000-0000-0000000000b3'', false)',
  'select public.set_role(''00000000-0000-0000-0000-0000000000b3'', ''supervisor'')',
  'select public.set_permission(''00000000-0000-0000-0000-0000000000b3'', ''reports'', true)',
  'select public.remove_manager(''00000000-0000-0000-0000-0000000000b1'')',
  'select public.save_product(''33333333-3333-3333-3333-333333333333'', ''cabo'', ''Invadido'', ''m'', ''m'', 1, 1, 10, false)']), 18,
  'nenhuma das 18 funcoes de escrita alcanca a loja B');

-- 4. Funcoes de consulta: nada de B aparece
select is(pg_temp.linhas('select * from public.resolve_group(3)'), 0::bigint, 'codigo que so existe em B nao resolve em A');
select is(pg_temp.linhas('select * from public.open_group(''33333333-3333-3333-3333-333333333333'')'), 0::bigint, 'grupo aberto de produto de B nao aparece');
select is(pg_temp.linhas($$select 1 from public.orders_of_day(null) o where o.note like 'B%'$$), 0::bigint, 'pedidos do dia de B nao aparecem');
select is(pg_temp.linhas('select * from public.pending_orders()'), 0::bigint, 'pendentes de B nao aparecem');
select is(pg_temp.linhas($$select 1 from public.orders_overview(null, true) o where o.note like 'B%'$$), 0::bigint, 'visao de pedidos nao mostra B');
select is(pg_temp.linhas($$select 1 from public.movement_report(current_date - 30, current_date + 1, null, null, null, null) r where r.sku = 'cabo'$$), 0::bigint, 'relatorio de movimentacoes nao traz B');
select is(pg_temp.linhas($$select 1 from public.movement_report(current_date - 30, current_date + 1, null, '33333333-3333-3333-3333-333333333333', null, null)$$), 0::bigint, 'filtrar por produto de B volta vazio');
select is(public.end_of_day_report(null)::text like '%cabo%', false, 'fim de expediente nao traz B');
select is(pg_temp.linhas('select * from public.list_audits()'), 1::bigint, 'so a auditoria de A na lista');
select is(pg_temp.linhas('select * from public.check_consistency()'), 0::bigint, 'o saldo adulterado em B nao aparece na verificacao de A');
select is((select state from public.my_access()), 'active', 'my_access e da propria loja');

-- 4b. Controle de acesso humano (R22 a R24): com ids da loja B, nada alcanca
select is(pg_temp.falhas(array[
  'select public.set_user_schedule(''00000000-0000-0000-0000-0000000000b3'', ''{3}'', ''08:00'', ''10:00'')',
  'select public.grant_override(''00000000-0000-0000-0000-0000000000b3'', now() + interval ''1 hour'', ''x'')',
  'select public.revoke_override(''0e000000-0000-0000-0000-000000000001'')',
  'select public.pause_user(''00000000-0000-0000-0000-0000000000b3'', ''x'')',
  'select public.unpause_user(''00000000-0000-0000-0000-0000000000b3'')',
  'select public.decide_device(''db000000-0000-0000-0000-000000000002'', true)',
  'select public.revoke_device(''db000000-0000-0000-0000-000000000001'')',
  'select * from public.list_user_devices(''00000000-0000-0000-0000-0000000000b3'')']), 8,
  'nenhuma das 8 funcoes de acesso humano alcanca a loja B');
select is(pg_temp.linhas($$select 1 from public.list_pending_devices() where user_name = 'Vendedor B'$$), 0::bigint, 'fila de aparelhos nao traz B');
select is(pg_temp.linhas($$select 1 from public.list_access_alerts() where user_name = 'Vendedor B'$$), 0::bigint, 'avisos de acesso nao trazem B');
select is(pg_temp.linhas($$select 1 from public.list_schedules() where user_id = '00000000-0000-0000-0000-0000000000b3'$$), 0::bigint, 'escalas nao trazem B');
select is(pg_temp.linhas('select 1 from public.user_devices') + pg_temp.linhas('select 1 from public.access_alerts')
  + pg_temp.linhas('select 1 from public.user_schedules') + pg_temp.linhas('select 1 from public.access_overrides'), 0::bigint,
  'aparelhos, avisos, escalas e liberacoes nao sao lidos direto pelo navegador');
select lives_ok('select public.mark_alerts_seen()', 'marcar avisos como vistos roda para A');

-- 5. Nada em B mudou com todas as tentativas
reset role;
select is((select saldo from t_antes) = pg_temp.saldoB() and (select pend from t_antes) = pg_temp.pendentesB(), true, 'saldos e pedidos de B continuam iguais');
select is(
  (select count(*) from public.access_alerts where store_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and seen_at is null) = 1
  and (select status from public.user_devices where id = 'db000000-0000-0000-0000-000000000002') = 'pending'
  and (select status from public.user_devices where id = 'db000000-0000-0000-0000-000000000001') = 'approved'
  and (select count(*) from public.access_overrides) = 1
  and (select count(*) from public.profiles where paused_at is not null) = (select pausados from t_antes)
  and (select days from public.user_schedules where user_id = '00000000-0000-0000-0000-0000000000b3') = '{1,2}',
  true, 'avisos, aparelhos, liberacao, pausa e escala de B continuam como estavam');

-- 6. Visitante sem login
set local role anon;
select is(pg_temp.falhas(array[
  'select * from public.my_access()', 'select * from public.resolve_group(1)', 'select * from public.check_consistency()',
  'select * from public.owner_list_stores()', 'select * from public.list_audits()',
  'select * from public.include_group(''33333333-3333-3333-3333-333333333333'', 1, 1, ''x'')',
  'select * from public.movement_report(current_date, current_date, null, null, null, null)',
  'select public.accept_invite(''99999999-9999-9999-9999-999999999999'', ''11444777000161'', ''x'', ''y'', ''1'', true)']), 8, 'visitante nao chama nenhuma funcao da loja');
select is((select count(*)::int from public.invite_info('99999999-9999-9999-9999-999999999999')), 1, 'o visitante so confere um convite pelo codigo (unica funcao aberta)');

select * from finish();
rollback;
