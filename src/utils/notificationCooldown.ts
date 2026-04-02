import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';

function getKey(notificationKey: string): string {
    return `${STORAGE_KEYS.NOTIFICATION_COOLDOWN_PREFIX}${notificationKey}`;
}

export async function getNotificationCooldown(notificationKey: string): Promise<number | null> {
    const value = await SecureStore.getItemAsync(getKey(notificationKey));
    if (!value) {
        return null;
    }

    const parsedValue = Number(value);
    return Number.isFinite(parsedValue) ? parsedValue : null;
}

export async function setNotificationCooldown(notificationKey: string, timestamp = Date.now()): Promise<void> {
    await SecureStore.setItemAsync(getKey(notificationKey), String(timestamp));
}
