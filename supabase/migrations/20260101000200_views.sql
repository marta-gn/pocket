create view public.monthly_category_totals with (security_invoker = true) as
select user_id,
       date_trunc('month', date)::date as month,
       category_id,
       type,
       sum(amount_cents)::bigint as total_cents,
       count(*)::int as tx_count
from public.transactions
where type <> 'transfer'
group by user_id, date_trunc('month', date), category_id, type;

create view public.wallet_totals with (security_invoker = true) as
select w.id as wallet_id, w.user_id,
  coalesce(sum(t.amount_cents) filter (where t.type = 'income'   and t.wallet_id = w.id), 0)::bigint as income_cents,
  coalesce(sum(t.amount_cents) filter (where t.type = 'expense'  and t.wallet_id = w.id), 0)::bigint as expense_cents,
  coalesce(sum(t.amount_cents) filter (where t.type = 'transfer' and t.wallet_id = w.id), 0)::bigint as transfer_out_cents,
  coalesce(sum(t.amount_cents) filter (where t.type = 'transfer' and t.transfer_wallet_id = w.id), 0)::bigint as transfer_in_cents
from public.wallets w
left join public.transactions t on t.wallet_id = w.id or t.transfer_wallet_id = w.id
group by w.id, w.user_id;

