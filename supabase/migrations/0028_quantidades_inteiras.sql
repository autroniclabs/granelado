-- Quantidades são sempre números inteiros, na unidade de venda (menos de 1 kg se registra em g, e assim por diante).
-- NOT VALID: vale para toda linha nova ou alterada; dados antigos não são reconferidos.
alter table public.products
  add constraint products_min_fraction_inteira check (min_fraction = trunc(min_fraction)) not valid,
  add constraint products_max_qty_inteira check (max_qty = trunc(max_qty)) not valid;
alter table public.groups
  add constraint groups_initial_qty_inteira check (initial_qty = trunc(initial_qty)) not valid,
  add constraint groups_balance_inteira check (balance = trunc(balance)) not valid;
alter table public.movements
  add constraint movements_qty_inteira check (qty = trunc(qty)) not valid;
alter table public.audit_items
  add constraint audit_items_counted_inteira check (counted = trunc(counted)) not valid;
