-- Nuvia v1.0 - Fase 2 Completa
-- Agrega transferencias entre cuentas, evaluaciones de compra e historial de Nuvia AI.

-- 1. Transferencias entre cuentas propias (no alteran patrimonio ni cuentan como ingreso/gasto)
create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  from_account_id uuid not null references public.accounts (id) on delete restrict,
  to_account_id uuid not null references public.accounts (id) on delete restrict,
  amount numeric(14, 2) not null check (amount > 0),
  description text not null default 'Transferencia entre cuentas',
  notes text,
  transferred_on date not null default current_date,
  created_at timestamptz not null default now(),
  check (from_account_id <> to_account_id)
);

create index if not exists idx_transfers_user_date
  on public.transfers (user_id, transferred_on desc);

alter table public.transfers enable row level security;

create policy "Users can manage own transfers"
  on public.transfers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Evaluaciones inteligentes de compra
create table if not exists public.purchase_evaluations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_name text not null,
  amount numeric(14, 2) not null check (amount > 0),
  category_id uuid references public.categories (id) on delete set null,
  verdict text not null check (verdict in ('viable', 'caution', 'not_recommended')),
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_purchase_evaluations_user
  on public.purchase_evaluations (user_id, created_at desc);

alter table public.purchase_evaluations enable row level security;

create policy "Users can manage own purchase evaluations"
  on public.purchase_evaluations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Conversaciones y mensajes de Nuvia AI
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Nueva conversación',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_conversations_user
  on public.ai_conversations (user_id, updated_at desc);

alter table public.ai_conversations enable row level security;

create policy "Users can manage own ai conversations"
  on public.ai_conversations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger set_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.handle_updated_at();

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_messages_conversation
  on public.ai_messages (conversation_id, created_at asc);

alter table public.ai_messages enable row level security;

create policy "Users can manage own ai messages"
  on public.ai_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
