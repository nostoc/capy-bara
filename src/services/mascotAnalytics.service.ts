import * as SecureStore from 'expo-secure-store';

import { MASCOT_EVENTS, type MascotEvent } from '@/src/constants/mascotEvents';
import { STORAGE_KEYS } from '@/src/constants/storageKeys';
import {
    ensureSupabaseSession,
    getLastSupabaseSessionError,
    isSupabaseConfigured,
    supabase,
} from '@/src/services/supabase';
import { logger } from '@/src/utils/logger';

type MascotAnalyticsEvent = MascotEvent;

type TrackMascotEventInput = {
    eventName: MascotAnalyticsEvent;
    metadata?: Record<string, unknown>;
};

type LocalMascotEventRecord = {
    eventName: MascotAnalyticsEvent;
    metadata: Record<string, unknown>;
    createdAt: string;
};

const MAX_LOCAL_EVENTS = 50;

function isValidMascotEvent(value: string): value is MascotAnalyticsEvent {
    return Object.values(MASCOT_EVENTS).includes(value as MascotAnalyticsEvent);
}

function parseLocalEvents(value: string | null): LocalMascotEventRecord[] {
    if (!value) {
        return [];
    }

    try {
        const parsed = JSON.parse(value) as unknown;
        if (!Array.isArray(parsed)) {
            return [];
        }

        return parsed.filter((item): item is LocalMascotEventRecord => {
            if (!item || typeof item !== 'object') {
                return false;
            }

            const record = item as Partial<LocalMascotEventRecord>;
            return (
                typeof record.eventName === 'string' &&
                isValidMascotEvent(record.eventName) &&
                typeof record.createdAt === 'string' &&
                typeof record.metadata === 'object' &&
                record.metadata !== null
            );
        });
    } catch {
        return [];
    }
}

async function appendLocalMascotEvent(record: LocalMascotEventRecord): Promise<void> {
    const existingValue = await SecureStore.getItemAsync(STORAGE_KEYS.MASCOT_EVENTS_LOG);
    const existingEvents = parseLocalEvents(existingValue);
    const updatedEvents = [record, ...existingEvents].slice(0, MAX_LOCAL_EVENTS);
    await SecureStore.setItemAsync(STORAGE_KEYS.MASCOT_EVENTS_LOG, JSON.stringify(updatedEvents));
}

export async function getLocalMascotEvents(): Promise<LocalMascotEventRecord[]> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.MASCOT_EVENTS_LOG);
    return parseLocalEvents(value);
}

export async function trackMascotEvent({ eventName, metadata }: TrackMascotEventInput): Promise<void> {
    const record: LocalMascotEventRecord = {
        eventName,
        metadata: metadata ?? {},
        createdAt: new Date().toISOString(),
    };

    await appendLocalMascotEvent(record);

    if (!isSupabaseConfigured) {
        return;
    }

    const hasSession = await ensureSupabaseSession();
    if (!hasSession) {
        logger.warn('Skipping mascot analytics because Supabase session bootstrap failed', {
            eventName,
            reason: getLastSupabaseSessionError(),
        });
        return;
    }

    const { error } = await supabase.from('mascot_events').insert({
        event_name: eventName,
        metadata: metadata ?? {},
    });

    if (error) {
        logger.warn('Failed to track mascot analytics event', {
            eventName,
            error: error.message,
        });
    }
}
