-- Tarefa 6: produtos e SKU (R3, R10, R13).
begin;
select plan(14);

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
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '3', 'manager', 1);

create function pg_temp.detalhe_do_erro() returns text language plpgsql as $$
declare d text;
begin
  perform public.save_product(null, 'ABC-1', 'Outra corda', 'm', null, 1, 0.5, 500, false);
  return 'sem erro';
exception when others then
  get stacked diagnostics d = pg_exception_detail;
  return d;
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select lives_ok($$select public.save_product(null, 'abc-1', 'Corda 6mm', 'm', 'rolo', 100, 0.5, 500, false)$$, 'gestor cadastra produto');
select is((select reversible from public.products where sku = 'abc-1'), false, 'produto novo nasce sem estorno');
select throws_ok($$select public.save_product(null, 'ABC-1 ', 'Outra corda', 'm', 'rolo', 100, 0.5, 500, false)$$, 'P0001', 'sku_duplicado', 'SKU igual (maiúsculas e espaços) colide');
select throws_ok($$select public.save_product(null, 'x1', ' ', 'm', null, 1, 0.5, 500, false)$$, 'P0001', 'campos_obrigatorios', 'nome vazio é recusado');
select throws_ok($$select public.save_product(null, 'x2', 'Prego', 'kg', null, 1, 0.5, 0, false)$$, 'P0001', 'quantidades_invalidas', 'quantidade máxima precisa ser maior que zero');
select throws_ok($$select public.save_product(null, 'x3', 'Prego', 'kg', null, 1, 0, 10, false)$$, 'P0001', 'quantidades_invalidas', 'fração mínima precisa ser maior que zero');

-- O erro de duplicidade informa o produto original
select is(pg_temp.detalhe_do_erro(), (select id::text from public.products where sku = 'abc-1'), 'o erro de SKU duplicado informa o id do produto original');

-- Editar o SKU grava o valor anterior no log
select lives_ok($$select public.save_product((select id from public.products where sku = 'abc-1'), 'abc-2', 'Corda 6mm', 'm', 'rolo', 100, 0.5, 500, false)$$, 'gestor edita o SKU');
select is((select before->>'sku' from public.audit_log where action = 'sku_alterado'), 'abc-1', 'log guarda o SKU anterior');

-- Produto inativo continua reservando o SKU
reset role;
update public.products set active = false where sku = 'abc-2';
set local role authenticated;
select throws_ok($$select public.save_product(null, 'ABC-2', 'Corda nova', 'm', null, 1, 0.5, 500, false)$$, 'P0001', 'sku_duplicado', 'produto inativo continua reservando o SKU');

-- Vendedor não cadastra
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.save_product(null, 'v1', 'Prego', 'kg', null, 1, 0.5, 10, false)$$, 'P0001', 'sem_permissao', 'vendedor não tem manage_products');
select is((select count(*)::int from public.products), 1, 'vendedor enxerga os produtos da loja');

-- Outra loja não vê nem colide
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.products), 0, 'outra loja não enxerga produtos');
select lives_ok($$select public.save_product(null, 'abc-2', 'Corda da B', 'm', null, 1, 0.5, 50, false)$$, 'mesmo SKU em outra loja é permitido');

select * from finish();
rollback;
