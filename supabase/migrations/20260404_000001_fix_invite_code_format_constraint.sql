DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'invite_codes_code_format_check'
          AND conrelid = 'public.invite_codes'::regclass
    ) THEN
        ALTER TABLE public.invite_codes
        DROP CONSTRAINT invite_codes_code_format_check;
    END IF;

    ALTER TABLE public.invite_codes
    ADD CONSTRAINT invite_codes_code_format_check
    CHECK (code ~ '^[0-9]{6}$');
END $$;
