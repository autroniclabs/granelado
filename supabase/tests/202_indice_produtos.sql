-- Índice que acelera a busca de produtos por loja, situação e nome.
begin;
select plan(1);

select has_index('public', 'products', 'products_store_active_name_idx', ARRAY['store_id','active','name'], 'índice de busca de produtos existe');

select * from finish();
rollback;
