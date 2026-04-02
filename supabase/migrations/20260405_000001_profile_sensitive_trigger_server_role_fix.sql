create or replace function public.protect_profile_sensitive_fields()
returns trigger
language plpgsql
as $$
declare
    jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
    db_role text := coalesce(current_user, '');
begin
    -- Allow trusted server-side operations (Edge Functions / Supabase internals).
    if jwt_role in ('service_role', 'supabase_admin')
       or db_role in ('postgres', 'service_role', 'supabase_admin') then
        return new;
    end if;

    if new.couple_id is distinct from old.couple_id then
        raise exception 'couple_id cannot be updated directly';
    end if;

    if new.is_premium is distinct from old.is_premium then
        raise exception 'is_premium cannot be updated directly';
    end if;

    if new.is_founding_member is distinct from old.is_founding_member then
        raise exception 'is_founding_member cannot be updated directly';
    end if;

    return new;
end;
$$;
