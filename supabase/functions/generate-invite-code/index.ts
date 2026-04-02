// @ts-nocheck
/* eslint-disable import/no-unresolved */
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CODE_LENGTH = 6;
const CODE_MIN = 100000;
const CODE_MAX = 999999;
const CODE_TTL_MINUTES = 15;
const MAX_INSERT_ATTEMPTS = 5;

function jsonResponse(status: number, payload: Record<string, unknown>): Response {
    return new Response(JSON.stringify(payload), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

function extractBearerToken(authHeader: string | null): string | null {
    if (!authHeader) {
        return null;
    }

    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    return match?.[1]?.trim() ?? null;
}

function createInviteCode(): string {
    const value = Math.floor(Math.random() * (CODE_MAX - CODE_MIN + 1)) + CODE_MIN;
    return String(value).padStart(CODE_LENGTH, '0');
}

serve(async (req) => {
    if (req.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    const authHeader = req.headers.get('Authorization') ?? req.headers.get('authorization');
    const token = extractBearerToken(authHeader);
    if (!token) {
        return jsonResponse(401, { error: 'Missing bearer token' });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !serviceRoleKey) {
        return jsonResponse(500, { error: 'Server is not configured' });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
        return jsonResponse(401, {
            error: 'Unauthorized',
            details: userError?.message ?? 'Unable to resolve user',
        });
    }

    const userId = user.id;

    const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000).toISOString();

    let code = '';
    let insertError: string | null = null;

    for (let attempt = 0; attempt < MAX_INSERT_ATTEMPTS; attempt += 1) {
        code = createInviteCode();

        const { error } = await supabase.from('invite_codes').insert({
            code,
            created_by: userId,
            expires_at: expiresAt,
        });

        if (!error) {
            insertError = null;
            break;
        }

        insertError = error.message;
    }

    if (!code || insertError) {
        return jsonResponse(400, { error: insertError ?? 'Failed to generate invite code' });
    }

    return jsonResponse(200, {
        inviteCode: code,
        expiresAt,
    });
});
