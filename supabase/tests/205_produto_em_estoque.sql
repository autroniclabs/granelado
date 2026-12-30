-- Produto em estoque (peca com saldo ou pedido aguardando no caixa) nao pode ser editado.
begin;
select plan(8);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 1, 500);
insert into public.groups (id, store_id, product_id, code, initial_qty, balance) values
  ('99999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 7, 6, 6);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is(public.product_in_stock('11111111-1111-1111-1111-111111111111'), true, 'com peca ativa esta em estoque');
select throws_ok($$select public.save_product('11111111-1111-1111-1111-111111111111', 'corda', 'Corda nova', 'm', null, 1, 1, 500, false)$$,
  'P0001', 'produto_em_estoque', 'nem o nome muda com o produto em estoque');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is(public.product_in_stock('11111111-1111-1111-1111-111111111111'), false, 'outra loja nao descobre nada');

reset role;
update public.groups set status = 'excluded', balance = 0 where id = '99999999-9999-9999-9999-999999999999';
insert into public.orders (id, store_id, order_date, number, product_id) values
  ('88888888-8888-8888-8888-888888888888', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_date, 1, '11111111-1111-1111-1111-111111111111');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is(public.product_in_stock('11111111-1111-1111-1111-111111111111'), true, 'pedido aguardando no caixa ainda prende o produto');
select throws_ok($$select public.save_product('11111111-1111-1111-1111-111111111111', 'corda', 'Corda', 'cm', null, 1, 1, 500, false)$$,
  'P0001', 'produto_em_estoque', 'a unidade nao muda com pedido pendente');

reset role;
update public.orders set status = 'released' where id = '88888888-8888-8888-8888-888888888888';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is(public.product_in_stock('11111111-1111-1111-1111-111111111111'), false, 'sem peca ativa nem pedido pendente esta livre');
select lives_ok($$select public.save_product('11111111-1111-1111-1111-111111111111', 'corda-2', 'Corda nova', 'm', null, 1, 1, 500, false)$$,
  'produto fora do estoque pode ser editado');
select lives_ok($$select public.save_product(null, 'outra', 'Outra', 'm', null, 1, 1, 500, false)$$, 'cadastro novo continua livre');

select * from finish();
rollback;
