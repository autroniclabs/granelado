-- Tarefa 14: relatorio de fim de expediente (R8).
begin;
select plan(13);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'supervisor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedora@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'caixa@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Supervisor', '2', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Maria Souza', '3', 'seller', 7),
  ('00000000-0000-0000-0000-0000000000a4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Caixa', '4', 'cashier', 8),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 0.5, 500);

create function pg_temp.hoje() returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
create function pg_temp.oid(n text) returns uuid language sql security definer as $$ select id from public.orders where note = n $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');  -- grupo 1
select * from public.include_group('11111111-1111-1111-1111-111111111111', 5, 1, 'inclusao');   -- grupo 2

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
-- A: fica aguardando pagamento
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'A', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "2"}]')::jsonb);
-- B: do grupo 2, ignorando o aviso (o grupo 1 ja esta aberto)
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'B', ('[{"group_id": "' || (select id from public.groups where code = 2) || '", "qty": "1"}]')::jsonb, true);
-- C: do grupo 1
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'C', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "1"}]')::jsonb);
-- leitura de etiqueta invalida
select count(*) from public.resolve_group(999);

-- caixa libera B; supervisor cancela C
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select public.release_order(pg_temp.oid('B'));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select public.cancel_order(pg_temp.oid('C'), 'desistiu');

-- Relatorio (supervisor)
select is(jsonb_array_length(public.end_of_day_report(pg_temp.hoje())->'pending_orders'), 1, 'so o pedido nao liberado (nem cancelado) aparece como pendente');
select is((public.end_of_day_report(pg_temp.hoje())->'pending_orders'->0->>'product_name') || '|' || (public.end_of_day_report(pg_temp.hoje())->'pending_orders'->0->>'qty') || '|' || (public.end_of_day_report(pg_temp.hoje())->'pending_orders'->0->>'seller_label'), 'Corda|2.000|0007 - Maria Souza', 'pendente traz produto, quantidade e vendedor');
select is(jsonb_array_length(public.end_of_day_report(pg_temp.hoje())->'inclusions'), 2, 'as duas inclusoes do dia aparecem');
select is((public.end_of_day_report(pg_temp.hoje())->'inclusions'->0->>'qty') || '|' || (public.end_of_day_report(pg_temp.hoje())->'inclusions'->0->>'user_label'), '10.000|0001 - Gestor A', 'inclusao traz quantidade e quem incluiu');
select is((select count(*)::int from jsonb_array_elements(public.end_of_day_report(pg_temp.hoje())->'exceptions') e where e->>'kind' = 'aviso_grupo_aberto_ignorado'), 1, 'aviso de grupo aberto ignorado aparece nas excecoes');
select is((select count(*)::int from jsonb_array_elements(public.end_of_day_report(pg_temp.hoje())->'exceptions') e where e->>'kind' = 'etiqueta_invalida'), 1, 'tentativa de etiqueta invalida aparece nas excecoes');
select is((select e->>'detail' from jsonb_array_elements(public.end_of_day_report(pg_temp.hoje())->'exceptions') e where e->>'kind' = 'etiqueta_invalida'), '999', 'a excecao informa o codigo lido');
select is(public.end_of_day_report(pg_temp.hoje() - 10), '{"pending_orders": [], "inclusions": [], "exceptions": []}'::jsonb, 'dia sem eventos devolve listas vazias');
select is(jsonb_array_length(public.end_of_day_report(null)->'inclusions'), 2, 'data nula significa hoje');

-- Permissao e outra loja
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.end_of_day_report(null)$$, 'P0001', 'sem_permissao', 'vendedora nao gera o relatorio');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is(public.end_of_day_report(null), '{"pending_orders": [], "inclusions": [], "exceptions": []}'::jsonb, 'outra loja nao ve nada');

-- O dia e o do fuso da loja: uma inclusao as 23:30 de ontem (horario da loja) so entra no relatorio de ontem
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
reset role;
update public.movements set created_at = ((pg_temp.hoje() - 1) + time '23:30') at time zone 'America/Sao_Paulo'
 where id = (select id from public.movements where type = 'inclusion' order by qty desc limit 1);
set local role authenticated;
select is(jsonb_array_length(public.end_of_day_report(pg_temp.hoje() - 1)->'inclusions'), 1, 'inclusao de 23:30 entra no dia local de ontem');
select is(jsonb_array_length(public.end_of_day_report(pg_temp.hoje())->'inclusions'), 1, 'e sai do relatorio de hoje');

select * from finish();
rollback;
