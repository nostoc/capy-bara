create table if not exists public.mascot_events (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid(),
    event_name text not null,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

alter table public.mascot_events enable row level security;

drop policy if exists "users_can_insert_own_mascot_events" on public.mascot_events;
create policy "users_can_insert_own_mascot_events"
on public.mascot_events
for insert
with check (auth.uid() = user_id);

drop policy if exists "users_can_read_own_mascot_events" on public.mascot_events;
create policy "users_can_read_own_mascot_events"
on public.mascot_events
for select
using (auth.uid() = user_id);

create index if not exists idx_mascot_events_user_event_time
on public.mascot_events(user_id, event_name, created_at desc);
