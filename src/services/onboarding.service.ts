import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';

export type CurrencyCode = string;
export type InvitePath = 'have_code' | 'need_code';

export type OnboardingAnswers = {
    userName: string;
    partnerName: string;
    age: number | null;
    currency: CurrencyCode;
    invitePath: InvitePath;
    inviteCode: string;
    generatedInviteCode: string | null;
    notificationsOptIn: boolean;
};

export type OnboardingDraft = {
    stepIndex: number;
    startedAt: string;
    answers: Partial<OnboardingAnswers>;
};

export type OnboardingProfile = {
    onboardingVersion: number;
    completedAt: string;
    completionTimeSeconds: number;
    coupleId?: string | null;
    answers: OnboardingAnswers;
};

function parseJsonValue<T>(value: string | null): T | null {
    if (!value) {
        return null;
    }

    try {
        return JSON.parse(value) as T;
    } catch {
        return null;
    }
}

export async function getOnboardingCompleted(): Promise<boolean> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.ONBOARDING_COMPLETED);
    return value === 'true';
}

export async function setOnboardingCompleted(completed: boolean): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.ONBOARDING_COMPLETED, completed ? 'true' : 'false');
}

export async function getOnboardingDraft(): Promise<OnboardingDraft | null> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.ONBOARDING_DRAFT);
    return parseJsonValue<OnboardingDraft>(value);
}

export async function setOnboardingDraft(draft: OnboardingDraft): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.ONBOARDING_DRAFT, JSON.stringify(draft));
}

export async function clearOnboardingDraft(): Promise<void> {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.ONBOARDING_DRAFT);
}

export async function saveOnboardingProfile(profile: OnboardingProfile): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.ONBOARDING_PROFILE, JSON.stringify(profile));
}

export async function getOnboardingProfile(): Promise<OnboardingProfile | null> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.ONBOARDING_PROFILE);
    return parseJsonValue<OnboardingProfile>(value);
}

export async function resetOnboardingState(): Promise<void> {
    await setOnboardingCompleted(false);
    await clearOnboardingDraft();
    await SecureStore.deleteItemAsync(STORAGE_KEYS.ONBOARDING_PROFILE);
}
