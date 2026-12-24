-- Tarefa 8: reimpressao de etiqueta fica no log e exige include_stock.
begin;
select plan(5);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vendedor', '2', 'seller', 2),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 1, 500);
insert into public.groups (id, store_id, product_id, code, initial_qty, balance) values
  ('99999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 7, 6, 6);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.log_reprint('99999999-9999-9999-9999-999999999999', 'rasgada')$$, 'gestor registra a reimpressao');
select is((select after->>'code' from public.audit_log where action = 'reimpressao'), '7', 'o log guarda o codigo do grupo');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.log_reprint('99999999-9999-9999-9999-999999999999', 'rasgada')$$, 'P0001', 'sem_permissao', 'vendedor nao reimprime');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select public.log_reprint('99999999-9999-9999-9999-999999999999', 'rasgada')$$, 'P0001', 'etiqueta_invalida', 'grupo de outra loja e invalido');

reset role;
select is((select count(*)::int from public.audit_log where action = 'reimpressao'), 1, 'so a reimpressao valida foi registrada');

select * from finish();
rollback;
