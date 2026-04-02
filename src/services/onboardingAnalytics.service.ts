import {
    ensureSupabaseSession,
    getLastSupabaseSessionError,
    isSupabaseConfigured,
    supabase,
} from '@/src/services/supabase';
import { logger } from '@/src/utils/logger';

type OnboardingAnalyticsEvent =
    | 'onboarding_started'
    | 'onboarding_step_viewed'
    | 'onboarding_invite_generated'
    | 'onboarding_invite_redeemed'
    | 'onboarding_completed'
    | 'onboarding_error';

type TrackOnboardingEventInput = {
    eventName: OnboardingAnalyticsEvent;
    stepIndex?: number;
    metadata?: Record<string, unknown>;
};

export async function trackOnboardingEvent({
    eventName,
    stepIndex,
    metadata,
}: TrackOnboardingEventInput): Promise<void> {
    if (!isSupabaseConfigured) {
        return;
    }

    const hasSession = await ensureSupabaseSession();
    if (!hasSession) {
        logger.warn('Skipping onboarding analytics because Supabase session bootstrap failed', {
            eventName,
            reason: getLastSupabaseSessionError(),
        });
        return;
    }

    const { error } = await supabase.from('onboarding_events').insert({
        event_name: eventName,
        step_index: stepIndex ?? null,
        metadata: metadata ?? {},
    });

    if (error) {
        logger.warn('Failed to track onboarding analytics event', {
            eventName,
            error: error.message,
        });
    }
}
