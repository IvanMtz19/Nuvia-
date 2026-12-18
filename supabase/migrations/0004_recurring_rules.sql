-- Nuvia v1.0 - Reglas de movimientos periódicos (ingresos y gastos programados)

create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  type public.transaction_type not null,
  amount numeric(14, 2) not null check (amount > 0),
  description text not null,
  frequency text not null check (frequency in ('weekly', 'biweekly', 'monthly')),
  day_of_month integer check (day_of_month between 1 and 31),
  next_due_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_recurring_rules_user_due
  on public.recurring_rules (user_id, next_due_date);

alter table public.recurring_rules enable row level security;

create policy "Users can manage own recurring rules"
  on public.recurring_rules for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger set_recurring_rules_updated_at
  before update on public.recurring_rules
  for each row execute function public.handle_updated_at();
