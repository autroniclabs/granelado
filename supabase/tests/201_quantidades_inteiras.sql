-- Quantidades são sempre inteiras: entrada, baixa, pedido, contagem da auditoria e cadastro de produto.
begin;
select plan(8);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@loja.test', now());
insert into public.stores (id, cnpj, name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vendedor', '3', 'seller', 3);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 1, 500);
create function pg_temp.gid(c int) returns uuid language sql security definer as $$ select id from public.groups where code = c $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 2.5, 1, 'teste')$$, 'P0001', 'fracao_invalida', 'entrada fracionada é recusada (menor fração inteira)');
select lives_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'teste')$$, 'entrada inteira é aceita');
select throws_ok($$select public.write_off(pg_temp.gid(1), 1.5, 'perda')$$, 'P0001', 'fracao_invalida', 'baixa fracionada é recusada (menor fração inteira)');
select lives_ok($$select public.write_off(pg_temp.gid(1), 1, 'perda')$$, 'baixa inteira é aceita');
select throws_ok($$select public.save_product(null, 'x1', 'Prego', 'g', null, 1, 0.5, 100, false)$$, '23514', null, 'menor fração fracionada é recusada no cadastro');
select throws_ok($$select public.save_product(null, 'x2', 'Prego', 'g', null, 1, 1, 100.5, false)$$, '23514', null, 'máximo fracionado é recusado no cadastro');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', pg_temp.gid(1), 'qty', '1.5')))$$, null, null, 'pedido fracionado é recusado');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
create temp table t_aud as select public.open_audit(null) as id;
grant select on t_aud to authenticated;
select throws_ok($$select * from public.record_count((select id from t_aud), 1, 2.5)$$, '23514', null, 'contagem fracionada é recusada');

select * from finish();
rollback;
