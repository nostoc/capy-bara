// @ts-nocheck
/* eslint-disable import/no-unresolved */
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

serve(async (req) => {
    if (req.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    const authHeader = req.headers.get('Authorization') ?? req.headers.get('authorization');
    const token = extractBearerToken(authHeader);
    if (!token) {
        return jsonResponse(401, { error: 'Missing bearer token' });
    }

    const { inviteCode } = await req.json();
    if (typeof inviteCode !== 'string' || !/^\d{6}$/.test(inviteCode)) {
        return new Response('Invalid invite code', { status: 400 });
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

    const { data: invite, error: inviteError } = await supabase
        .from('invite_codes')
        .select('id, code, created_by, expires_at, used_at')
        .eq('code', inviteCode)
        .is('used_at', null)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

    if (inviteError || !invite) {
        return jsonResponse(400, { error: 'Invite code is invalid or expired' });
    }

    if (invite.created_by === userId) {
        return jsonResponse(400, { error: 'You cannot redeem your own invite code' });
    }

    const { data: creatorProfile, error: creatorReadError } = await supabase
        .from('profiles')
        .select('id, couple_id')
        .eq('id', invite.created_by)
        .maybeSingle();

    if (creatorReadError) {
        return new Response(JSON.stringify({ error: creatorReadError.message }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    const { data: redeemerProfile, error: redeemerReadError } = await supabase
        .from('profiles')
        .select('id, couple_id')
        .eq('id', userId)
        .maybeSingle();

    if (redeemerReadError) {
        return new Response(JSON.stringify({ error: redeemerReadError.message }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    const creatorCoupleId = creatorProfile?.couple_id ?? null;
    const redeemerCoupleId = redeemerProfile?.couple_id ?? null;

    if (creatorCoupleId && redeemerCoupleId && creatorCoupleId !== redeemerCoupleId) {
        return jsonResponse(409, { error: 'Both users are already paired with different partners' });
    }

    const coupleId = creatorCoupleId ?? redeemerCoupleId ?? crypto.randomUUID();

    const { data: consumedInvite, error: markUsedError } = await supabase
        .from('invite_codes')
        .update({
            used_at: new Date().toISOString(),
            redeemed_by: userId,
        })
        .eq('id', invite.id)
        .is('used_at', null)
        .select('id')
        .maybeSingle();

    if (markUsedError || !consumedInvite) {
        return jsonResponse(400, { error: markUsedError?.message ?? 'Invite code was already redeemed' });
    }

    const { error: creatorUpdateError } = await supabase
        .from('profiles')
        .upsert({ id: invite.created_by, couple_id: coupleId }, { onConflict: 'id' });

    if (creatorUpdateError) {
        return new Response(JSON.stringify({ error: creatorUpdateError.message }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    const { error: redeemerUpdateError } = await supabase
        .from('profiles')
        .upsert({ id: userId, couple_id: coupleId }, { onConflict: 'id' });

    if (redeemerUpdateError) {
        return new Response(JSON.stringify({ error: redeemerUpdateError.message }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    return jsonResponse(200, { coupleId });
});
