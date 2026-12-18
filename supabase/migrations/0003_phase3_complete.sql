-- Nuvia v1.0 - Fase 3: Asistente inteligente, proyecciones, notificaciones y preferencias

-- 1. Horizonte temporal en metas de ahorro (corto, mediano, largo plazo)
alter table public.savings_goals
  add column if not exists horizon text not null default 'medium'
  check (horizon in ('short', 'medium', 'long'));

-- 2. Preferencias de personalización, notificaciones y privacidad
create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  dashboard_focus text not null default 'balanced'
    check (dashboard_focus in ('balanced', 'saving', 'control')),
  show_projections_on_dashboard boolean not null default true,
  show_smart_alerts_on_dashboard boolean not null default true,
  notify_budgets boolean not null default true,
  notify_recurring boolean not null default true,
  notify_goals boolean not null default true,
  notify_unusual_expenses boolean not null default true,
  notify_liquidity boolean not null default true,
  allow_ai_data_access boolean not null default true,
  allow_smart_personalization boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy "Users can manage own preferences"
  on public.user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger set_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.handle_updated_at();

-- 3. Estado de notificaciones inteligentes (leída / archivada)
create table if not exists public.notification_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  notification_key text not null,
  status text not null default 'read' check (status in ('unread', 'read', 'archived')),
  updated_at timestamptz not null default now(),
  unique (user_id, notification_key)
);

create index if not exists idx_notification_states_user
  on public.notification_states (user_id, status);

alter table public.notification_states enable row level security;

create policy "Users can manage own notification states"
  on public.notification_states for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger set_notification_states_updated_at
  before update on public.notification_states
  for each row execute function public.handle_updated_at();
