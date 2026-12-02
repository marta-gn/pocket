-- Every table: a user can only see and modify their own rows.
-- Known limitation: policies don't stop referencing another user's IDs (irrelevant in a single-user app).

alter table public.wallets enable row level security;
create policy "own rows" on public.wallets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.category_groups enable row level security;
create policy "own rows" on public.category_groups for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.categories enable row level security;
create policy "own rows" on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.recurring_rules enable row level security;
create policy "own rows" on public.recurring_rules for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.transactions enable row level security;
create policy "own rows" on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.budgets enable row level security;
create policy "own rows" on public.budgets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
