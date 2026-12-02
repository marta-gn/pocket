create type public.group_kind as enum ('income', 'expense');
create type public.tx_type    as enum ('income', 'expense', 'transfer');

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  emoji text,
  initial_balance_cents bigint not null default 0,
  archived boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.category_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  kind public.group_kind not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  group_id uuid not null references public.category_groups on delete restrict,
  name text not null,
  emoji text,
  archived boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (group_id, name)          -- "Bizums" may exist in both Ingresos and Ocio
);

create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  type public.tx_type not null,
  amount_cents bigint not null check (amount_cents > 0),
  wallet_id uuid not null references public.wallets on delete cascade,
  transfer_wallet_id uuid references public.wallets on delete cascade,
  category_id uuid references public.categories on delete cascade,
  note text not null default '',
  frequency text not null default 'monthly' check (frequency = 'monthly'),
  day_of_month smallint not null check (day_of_month between 1 and 31),
  start_date date not null,
  end_date date,
  last_generated_on date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (
    (type = 'transfer' and transfer_wallet_id is not null and transfer_wallet_id <> wallet_id and category_id is null)
    or (type <> 'transfer' and transfer_wallet_id is null and category_id is not null)
  )
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  amount_cents bigint not null check (amount_cents > 0),
  type public.tx_type not null,
  wallet_id uuid not null references public.wallets on delete restrict,
  transfer_wallet_id uuid references public.wallets on delete restrict,
  category_id uuid references public.categories on delete restrict,
  note text not null default '',
  recurring_rule_id uuid references public.recurring_rules on delete set null,
  import_batch_id uuid,
  created_at timestamptz not null default now(),
  constraint tx_shape check (
    (type = 'transfer' and transfer_wallet_id is not null and transfer_wallet_id <> wallet_id and category_id is null)
    or (type <> 'transfer' and transfer_wallet_id is null and category_id is not null)
  )
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null references public.categories on delete cascade,
  amount_cents bigint not null check (amount_cents >= 0),
  effective_from date not null default date_trunc('month', current_date)::date
    check (extract(day from effective_from) = 1),
  created_at timestamptz not null default now(),
  unique (category_id, effective_from)
);

-- indexes
create index transactions_user_date_idx   on public.transactions (user_id, date desc);
create index transactions_category_idx    on public.transactions (category_id, date);
create index transactions_wallet_idx      on public.transactions (wallet_id, date);
create index transactions_twallet_idx     on public.transactions (transfer_wallet_id) where transfer_wallet_id is not null;
create index transactions_import_idx      on public.transactions (import_batch_id) where import_batch_id is not null;
create unique index transactions_recurring_once on public.transactions (recurring_rule_id, date) where recurring_rule_id is not null;
create index categories_group_idx on public.categories (group_id);
create index budgets_category_idx  on public.budgets (category_id, effective_from desc);

