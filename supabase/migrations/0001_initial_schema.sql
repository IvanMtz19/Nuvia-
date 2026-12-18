-- Nuvia v1.0 - Esquema inicial en PostgreSQL / Supabase
-- Incluye tablas principales, índices, triggers de actualización y políticas RLS.

-- Extensión para UUIDs
create extension if not exists "pgcrypto";

-- 1. Perfiles de usuario
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  currency text not null default 'MXN',
  locale text not null default 'es-MX',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- 2. Cuentas financieras
create type public.account_type as enum ('bank', 'cash', 'savings', 'other');

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  type public.account_type not null default 'bank',
  initial_balance numeric(14, 2) not null default 0,
  color text not null default '#174C3C',
  icon text not null default 'landmark',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.accounts enable row level security;

create policy "Users can manage own accounts"
  on public.accounts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Categorías de movimientos
create type public.transaction_type as enum ('income', 'expense');

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  type public.transaction_type not null,
  color text not null default '#72A88A',
  icon text not null default 'tag',
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);

create index if not exists idx_accounts_user
  on public.accounts (user_id);

create index if not exists idx_categories_user
  on public.categories (user_id, type);

alter table public.categories enable row level security;

create policy "Users can manage own categories"
  on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Movimientos (ingresos y gastos)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  type public.transaction_type not null,
  amount numeric(14, 2) not null check (amount > 0),
  description text not null,
  notes text,
  occurred_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, occurred_on desc);

create index if not exists idx_transactions_account
  on public.transactions (account_id);

alter table public.transactions enable row level security;

create policy "Users can manage own transactions"
  on public.transactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Presupuestos mensuales por categoría
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  month date not null, -- Primer día del mes (ej. 2026-12-01)
  limit_amount numeric(14, 2) not null check (limit_amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);

alter table public.budgets enable row level security;

create policy "Users can manage own budgets"
  on public.budgets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Metas de ahorro
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  target_amount numeric(14, 2) not null check (target_amount > 0),
  current_amount numeric(14, 2) not null default 0 check (current_amount >= 0),
  deadline date,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.savings_goals enable row level security;

create policy "Users can manage own savings goals"
  on public.savings_goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Función auxiliar para updated_at
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger set_accounts_updated_at
  before update on public.accounts
  for each row execute function public.handle_updated_at();

create trigger set_transactions_updated_at
  before update on public.transactions
  for each row execute function public.handle_updated_at();

create trigger set_budgets_updated_at
  before update on public.budgets
  for each row execute function public.handle_updated_at();

create trigger set_savings_goals_updated_at
  before update on public.savings_goals
  for each row execute function public.handle_updated_at();

create index if not exists idx_budgets_user_month
  on public.budgets (user_id, month);

create index if not exists idx_savings_goals_user
  on public.savings_goals (user_id);

-- Crear perfil y categorías iniciales automáticamente al registrarse un usuario
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, type, color, icon)
  values
    -- Ingresos
    (new.id, 'Salario', 'income', '#174C3C', 'briefcase'),
    (new.id, 'Negocios', 'income', '#2E6F56', 'building-2'),
    (new.id, 'Ventas', 'income', '#4E8D72', 'shopping-bag'),
    (new.id, 'Becas', 'income', '#72A88A', 'graduation-cap'),
    (new.id, 'Otros ingresos', 'income', '#8FBCA3', 'plus-circle'),
    -- Gastos
    (new.id, 'Alimentación', 'expense', '#D96B6B', 'utensils'),
    (new.id, 'Transporte', 'expense', '#C97B63', 'car'),
    (new.id, 'Servicios', 'expense', '#B5895A', 'zap'),
    (new.id, 'Educación', 'expense', '#5B8A72', 'book-open'),
    (new.id, 'Entretenimiento', 'expense', '#7D7ABC', 'film'),
    (new.id, 'Compras', 'expense', '#C46D8A', 'shopping-cart'),
    (new.id, 'Salud', 'expense', '#4F9D8F', 'heart-pulse'),
    (new.id, 'Suscripciones', 'expense', '#89918C', 'repeat'),
    (new.id, 'Otros gastos', 'expense', '#A0A7A3', 'tag')
  on conflict (user_id, name, type) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
