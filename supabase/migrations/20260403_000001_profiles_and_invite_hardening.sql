create extension if not exists pgcrypto;

create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    couple_id uuid,
    is_premium boolean not null default false,
    is_founding_member boolean not null default false,
    push_token text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.profiles
    add column if not exists couple_id uuid,
    add column if not exists is_premium boolean not null default false,
    add column if not exists is_founding_member boolean not null default false,
    add column if not exists push_token text,
    add column if not exists created_at timestamptz not null default now(),
    add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;

drop policy if exists "users_can_read_own_profile" on public.profiles;
create policy "users_can_read_own_profile"
on public.profiles
for select
using (auth.uid() = id);

drop policy if exists "users_can_insert_own_profile" on public.profiles;
create policy "users_can_insert_own_profile"
on public.profiles
for insert
with check (auth.uid() = id);

drop policy if exists "users_can_update_own_profile" on public.profiles;
create policy "users_can_update_own_profile"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

create or replace function public.protect_profile_sensitive_fields()
returns trigger
language plpgsql
as $$
begin
    -- Only service-role operations can mutate sensitive linkage and entitlement columns.
    if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
        if new.couple_id is distinct from old.couple_id then
            raise exception 'couple_id cannot be updated directly';
        end if;

        if new.is_premium is distinct from old.is_premium then
            raise exception 'is_premium cannot be updated directly';
        end if;

        if new.is_founding_member is distinct from old.is_founding_member then
            raise exception 'is_founding_member cannot be updated directly';
        end if;
    end if;

    return new;
end;
$$;

drop trigger if exists protect_profile_sensitive_fields_trigger on public.profiles;
create trigger protect_profile_sensitive_fields_trigger
before update on public.profiles
for each row
execute function public.protect_profile_sensitive_fields();

create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists set_profiles_updated_at_trigger on public.profiles;
create trigger set_profiles_updated_at_trigger
before update on public.profiles
for each row
execute function public.set_profiles_updated_at();

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id)
    values (new.id)
    on conflict (id) do nothing;

    return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row
execute function public.handle_new_user_profile();

create index if not exists idx_profiles_couple_id on public.profiles(couple_id);

alter table public.invite_codes
    alter column code set not null,
    alter column created_by set not null,
    alter column expires_at set not null;

create index if not exists idx_invite_codes_created_by on public.invite_codes(created_by);
create index if not exists idx_invite_codes_redeemed_by on public.invite_codes(redeemed_by);
create index if not exists idx_invite_codes_expires_at on public.invite_codes(expires_at);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'invite_codes_code_format_check'
          AND conrelid = 'public.invite_codes'::regclass
    ) THEN
        ALTER TABLE public.invite_codes
        ADD CONSTRAINT invite_codes_code_format_check
        CHECK (code ~ '^\\d{6}$');
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'invite_codes_expiry_after_create_check'
          AND conrelid = 'public.invite_codes'::regclass
    ) THEN
        ALTER TABLE public.invite_codes
        ADD CONSTRAINT invite_codes_expiry_after_create_check
        CHECK (expires_at > created_at);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'invite_codes_used_at_after_create_check'
          AND conrelid = 'public.invite_codes'::regclass
    ) THEN
        ALTER TABLE public.invite_codes
        ADD CONSTRAINT invite_codes_used_at_after_create_check
        CHECK (used_at is null or used_at >= created_at);
    END IF;
END $$;

create index if not exists idx_onboarding_events_user_event_time
on public.onboarding_events(user_id, event_name, created_at desc);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'onboarding_events_event_name_check'
          AND conrelid = 'public.onboarding_events'::regclass
    ) THEN
        ALTER TABLE public.onboarding_events
        ADD CONSTRAINT onboarding_events_event_name_check
        CHECK (
            event_name in (
                'onboarding_started',
                'onboarding_step_viewed',
                'onboarding_invite_generated',
                'onboarding_invite_redeemed',
                'onboarding_completed',
                'onboarding_error'
            )
        );
    END IF;
END $$;
