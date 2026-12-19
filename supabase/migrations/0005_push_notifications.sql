-- Nuvia - Notificaciones Web Push (suscripciones y registro de envíos)

-- 1. Suscripciones Web Push por dispositivo del usuario
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "Users can manage own push subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger set_push_subscriptions_updated_at
  before update on public.push_subscriptions
  for each row execute function public.handle_updated_at();

-- 2. Registro de notificaciones push enviadas para evitar duplicados
create table if not exists public.push_dispatch_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  notification_key text not null,
  sent_at timestamptz not null default now(),
  unique (user_id, notification_key)
);

create index if not exists idx_push_dispatch_log_user
  on public.push_dispatch_log (user_id, sent_at desc);

alter table public.push_dispatch_log enable row level security;

create policy "Users can manage own push dispatch log"
  on public.push_dispatch_log for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
