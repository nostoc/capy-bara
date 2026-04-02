import { logger } from '@/src/utils/logger';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getNotificationCooldown, setNotificationCooldown } from '@/src/utils/notificationCooldown';
import { isQuietHours } from '@/src/utils/time';

type ScheduleStreakAtRiskNotificationParams = {
    streakDays: number;
};

type ScheduleListCreatedNotificationParams = {
    listType: 'chores' | 'shopping' | 'todos';
};

type ScheduleListItemCompletedNotificationParams = {
    listType: 'chores' | 'shopping' | 'todos';
    pendingCount: number;
};

type ScheduleListClearedNotificationParams = {
    listType: 'chores' | 'shopping' | 'todos';
};

let notificationBehaviorConfigured = false;

const LIST_TYPE_LABEL: Record<ScheduleListCreatedNotificationParams['listType'], string> = {
    chores: 'chores',
    shopping: 'shopping list',
    todos: 'to-do list',
};

async function ensureNotificationPermissions(): Promise<boolean> {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    return finalStatus === 'granted';
}

export async function configureNotificationBehavior(): Promise<void> {
    if (notificationBehaviorConfigured) {
        return;
    }

    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }),
    });

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'Default',
            importance: Notifications.AndroidImportance.DEFAULT,
        });
    }

    notificationBehaviorConfigured = true;
}

export async function registerForNotifications(): Promise<boolean> {
    const granted = await ensureNotificationPermissions();
    if (!granted) {
        logger.warn('Notifications permission not granted');
        return false;
    }

    await configureNotificationBehavior();
    logger.info('Notifications permission granted');
    return true;
}

export async function scheduleLocalTestNotification(): Promise<boolean> {
    const granted = await ensureNotificationPermissions();
    if (!granted) {
        logger.warn('Skipping test notification: permission not granted');
        return false;
    }

    await configureNotificationBehavior();

    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Capy says hello 🐾',
            body: 'Test notification sent. If you saw this, your local setup is working!',
        },
        trigger: null,
    });

    return true;
}

export async function scheduleStreakAtRiskNotification(
    params: ScheduleStreakAtRiskNotificationParams,
): Promise<void> {
    const notificationKey = 'streak_at_risk';

    if (isQuietHours()) {
        return;
    }

    const lastSent = await getNotificationCooldown(notificationKey);
    if (lastSent && Date.now() - lastSent < 24 * 60 * 60 * 1000) {
        return;
    }

    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Bara noticed something 👀',
            body: `Your ${params.streakDays}-day streak is wobbling. Open the app and keep the nest strong 🐾`,
        },
        trigger: null,
    });

    await setNotificationCooldown(notificationKey);
}

async function canSendNotification(notificationKey: string, cooldownMs: number): Promise<boolean> {
    if (isQuietHours()) {
        return false;
    }

    const granted = await ensureNotificationPermissions();
    if (!granted) {
        return false;
    }

    await configureNotificationBehavior();

    const lastSent = await getNotificationCooldown(notificationKey);
    if (lastSent && Date.now() - lastSent < cooldownMs) {
        return false;
    }

    return true;
}

export async function scheduleListCreatedNotification(
    params: ScheduleListCreatedNotificationParams,
): Promise<void> {
    const notificationKey = `${params.listType}_item_created`;
    const canSend = await canSendNotification(notificationKey, 3 * 60 * 60 * 1000);
    if (!canSend) {
        return;
    }

    const listLabel = LIST_TYPE_LABEL[params.listType];

    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Capy is keeping score ✍️',
            body: `Added to your ${listLabel}. Tiny steps still count, always.`,
        },
        trigger: null,
    });

    await setNotificationCooldown(notificationKey);
}

export async function scheduleListItemCompletedNotification(
    params: ScheduleListItemCompletedNotificationParams,
): Promise<void> {
    const notificationKey = `${params.listType}_item_done`;
    const canSend = await canSendNotification(notificationKey, 2 * 60 * 60 * 1000);
    if (!canSend) {
        return;
    }

    const listLabel = LIST_TYPE_LABEL[params.listType];
    const pendingSuffix =
        params.pendingCount > 0
            ? `${params.pendingCount} left on your ${listLabel}.`
            : `That ${listLabel} is fully done.`;

    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Bara did a happy hop 🐾',
            body: `Nice one. ${pendingSuffix}`,
        },
        trigger: null,
    });

    await setNotificationCooldown(notificationKey);
}

export async function scheduleListClearedNotification(
    params: ScheduleListClearedNotificationParams,
): Promise<void> {
    const notificationKey = `${params.listType}_all_done`;
    const canSend = await canSendNotification(notificationKey, 8 * 60 * 60 * 1000);
    if (!canSend) {
        return;
    }

    const listLabel = LIST_TYPE_LABEL[params.listType];

    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Capy & Bara are celebrating 🎉',
            body: `Your ${listLabel} is clear. Teamwork level: legendary.`,
        },
        trigger: null,
    });

    await setNotificationCooldown(notificationKey);
}
