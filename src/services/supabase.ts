import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const isSupabaseConfigured =
    supabaseUrl.length > 0 &&
    supabasePublishableKey.length > 0;

const safeSupabaseUrl = isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co';
const safeSupabasePublishableKey = isSupabaseConfigured ? supabasePublishableKey : 'placeholder-key';

const SUPABASE_SESSION_STORAGE_KEY = 'supabase.auth.token';

const secureStoreAuthStorage = {
    getItem: (key: string) => SecureStore.getItemAsync(key),
    setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
    removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(safeSupabaseUrl, safeSupabasePublishableKey, {
    auth: {
        storage: secureStoreAuthStorage,
        storageKey: SUPABASE_SESSION_STORAGE_KEY,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

let ensuredSession: boolean | null = null;
let lastSessionBootstrapError: string | null = null;
let lastSessionBootstrapAttemptAt = 0;
const SESSION_BOOTSTRAP_RETRY_MS = 8000;

export function getLastSupabaseSessionError(): string | null {
    return lastSessionBootstrapError;
}

export function clearSupabaseSessionBootstrapError(): void {
    lastSessionBootstrapError = null;
}

export async function ensureSupabaseSession(): Promise<boolean> {
    if (!isSupabaseConfigured) {
        lastSessionBootstrapError = 'Supabase is not configured in app env variables.';
        return false;
    }

    if (ensuredSession === true) {
        lastSessionBootstrapError = null;
        return true;
    }

    if (ensuredSession === false && Date.now() - lastSessionBootstrapAttemptAt < SESSION_BOOTSTRAP_RETRY_MS) {
        return false;
    }

    lastSessionBootstrapAttemptAt = Date.now();

    const {
        data: { session },
        error: sessionError,
    } = await supabase.auth.getSession();

    if (!sessionError && session) {
        ensuredSession = true;
        lastSessionBootstrapError = null;
        return true;
    }

    if (sessionError) {
        lastSessionBootstrapError = sessionError.message;
    }

    const {
        data: anonymousData,
        error: anonymousError,
    } = await supabase.auth.signInAnonymously();
    if (anonymousError || !anonymousData.session) {
        ensuredSession = false;
        lastSessionBootstrapError = anonymousError?.message ?? 'Anonymous sign-in did not return a session.';
        return false;
    }

    ensuredSession = true;
    lastSessionBootstrapError = null;
    return true;
}
