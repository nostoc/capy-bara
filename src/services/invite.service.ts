import {
    ensureSupabaseSession,
    getLastSupabaseSessionError,
    isSupabaseConfigured,
    supabase,
} from '@/src/services/supabase';

type FunctionInvokeError = {
    message?: string;
    name?: string;
    context?: {
        status?: number;
        json?: () => Promise<unknown>;
        text?: () => Promise<string>;
        clone?: () => {
            json?: () => Promise<unknown>;
            text?: () => Promise<string>;
        };
    };
};

type EdgeFunctionResponse<T> = {
    data: T | null;
    error: string | null;
    status: number;
};

async function getFunctionErrorMessage(error: FunctionInvokeError | null | undefined, fallback: string): Promise<string> {
    if (!error) {
        return fallback;
    }

    const status = error.context?.status;
    const response = error.context?.clone ? error.context.clone() : error.context;

    if (response?.json) {
        try {
            const payload = await response.json();
            if (
                payload &&
                typeof payload === 'object' &&
                'error' in payload &&
                typeof (payload as { error?: unknown }).error === 'string'
            ) {
                const detail = (payload as { error: string }).error;
                return status ? `${detail} (HTTP ${status})` : detail;
            }
        } catch {
            // no-op: fallback to next extractor
        }
    }

    if (response?.text) {
        try {
            const text = await response.text();
            if (text && text.trim().length > 0) {
                return status ? `${text.trim()} (HTTP ${status})` : text.trim();
            }
        } catch {
            // no-op: fallback to generic error message
        }
    }

    if (error.message && error.message.trim().length > 0) {
        return status ? `${error.message} (HTTP ${status})` : error.message;
    }

    return fallback;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
    const {
        data: { session },
    } = await supabase.auth.getSession();

    const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

    if (!session?.access_token || !publishableKey) {
        return {
            apikey: publishableKey,
        };
    }

    return {
        apikey: publishableKey,
        Authorization: `Bearer ${session.access_token}`,
    };
}

async function invokeEdgeFunction<T>(
    functionName: string,
    body: Record<string, unknown>
): Promise<EdgeFunctionResponse<T>> {
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
    if (!supabaseUrl) {
        return {
            data: null,
            error: 'Supabase URL is not configured',
            status: 0,
        };
    }

    const headers = await getAuthHeaders();
    const response = await fetch(`${supabaseUrl}/functions/v1/${functionName}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...headers,
        },
        body: JSON.stringify(body),
    });

    const rawText = await response.text();
    let parsed: unknown = null;

    if (rawText.trim().length > 0) {
        try {
            parsed = JSON.parse(rawText);
        } catch {
            parsed = rawText;
        }
    }

    if (!response.ok) {
        const parsedError =
            parsed &&
                typeof parsed === 'object' &&
                'error' in parsed &&
                typeof (parsed as { error?: unknown }).error === 'string'
                ? (parsed as { error: string }).error
                : typeof parsed === 'string' && parsed.trim().length > 0
                    ? parsed.trim()
                    : `Edge function returned HTTP ${response.status}`;

        return {
            data: null,
            error: `${parsedError} (HTTP ${response.status})`,
            status: response.status,
        };
    }

    return {
        data: parsed as T,
        error: null,
        status: response.status,
    };
}

export async function requestInviteCode(input: {
    userName: string;
    partnerName: string;
}): Promise<{ inviteCode: string } | null> {
    if (!isSupabaseConfigured) {
        return null;
    }

    const hasSession = await ensureSupabaseSession();
    if (!hasSession) {
        throw new Error(
            getLastSupabaseSessionError() ??
            'Could not start a Supabase session. Enable Anonymous sign-ins and user signups in Supabase Auth.'
        );
    }

    const { data, error } = await invokeEdgeFunction<{ inviteCode?: string }>('generate-invite-code', {
        userName: input.userName,
        partnerName: input.partnerName,
    });

    if (error || !data?.inviteCode || typeof data.inviteCode !== 'string') {
        if (error) {
            throw new Error(error);
        }

        throw new Error('Failed to generate invite code');
    }

    return {
        inviteCode: data.inviteCode,
    };
}

export async function redeemInviteCode(input: {
    inviteCode: string;
}): Promise<{ coupleId: string } | null> {
    if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured yet');
    }

    const hasSession = await ensureSupabaseSession();
    if (!hasSession) {
        throw new Error(
            getLastSupabaseSessionError() ??
            'Could not start a Supabase session. Enable Anonymous sign-ins and user signups in Supabase Auth.'
        );
    }

    const { data, error } = await invokeEdgeFunction<{ coupleId?: string }>('redeem-invite-code', {
        inviteCode: input.inviteCode.trim(),
    });

    if (error || !data?.coupleId || typeof data.coupleId !== 'string') {
        if (error) {
            throw new Error(error);
        }

        throw new Error('Failed to redeem invite code');
    }

    return {
        coupleId: data.coupleId,
    };
}
