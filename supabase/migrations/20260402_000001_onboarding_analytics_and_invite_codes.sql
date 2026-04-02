create table if not exists public.onboarding_events (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid(),
    event_name text not null,
    step_index integer,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

alter table public.onboarding_events enable row level security;

create policy "users_can_insert_own_onboarding_events"
on public.onboarding_events
for insert
with check (auth.uid() = user_id);

create policy "users_can_read_own_onboarding_events"
on public.onboarding_events
for select
using (auth.uid() = user_id);

create table if not exists public.invite_codes (
    id uuid primary key default gen_random_uuid(),
    code text not null unique,
    created_by uuid not null references auth.users(id) on delete cascade,
    redeemed_by uuid references auth.users(id) on delete set null,
    expires_at timestamptz not null,
    used_at timestamptz,
    created_at timestamptz not null default now()
);

alter table public.invite_codes enable row level security;

create policy "users_can_create_invite_codes"
on public.invite_codes
for insert
with check (auth.uid() = created_by);

create policy "users_can_read_own_invite_codes"
on public.invite_codes
for select
using (auth.uid() = created_by or auth.uid() = redeemed_by);
