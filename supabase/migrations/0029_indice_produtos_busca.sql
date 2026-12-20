-- Acelera a busca de produtos da loja por situação e nome (campo de busca do estoque).
create index products_store_active_name_idx on public.products (store_id, active, name);
