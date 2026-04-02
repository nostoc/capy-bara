import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';
import { MASCOT_EVENTS, type MascotEvent } from '@/src/constants/mascotEvents';
import type { MascotState } from '@/src/hooks/useMascotState';

import { getHomeMascotImage } from './mascotAssets';

type CapyHomeGreetingProps = {
    userName: string;
    partnerName: string;
    isPartnerOnline: boolean;
    streakDays: number;
    pendingChores: number;
    pendingShopping: number;
    pendingTodos: number;
    unsettledExpenses: number;
    mascotState: MascotState;
    isFoundingMember: boolean;
    recentEvent?: MascotEvent | null;
};

export function CapyHomeGreeting({
    userName,
    partnerName,
    isPartnerOnline,
    streakDays,
    pendingChores,
    pendingShopping,
    pendingTodos,
    unsettledExpenses,
    mascotState,
    isFoundingMember,
    recentEvent = null,
}: CapyHomeGreetingProps) {
    const mascotImage = useMemo(
        () => getHomeMascotImage({ mascotState, recentEvent }),
        [mascotState, recentEvent],
    );

    const headline = useMemo(() => {
        const hour = new Date().getHours();

        if (hour < 12) {
            return `Good morning, ${userName}.`;
        }

        if (hour < 18) {
            return `Good afternoon, ${userName}.`;
        }

        return `Good evening, ${userName}.`;
    }, [userName]);

    const moodLine = useMemo(() => {
        if (recentEvent === MASCOT_EVENTS.ALL_CHORES_DONE) {
            return 'Capy and Bara are doing a tiny victory dance for your chore streak.';
        }

        if (recentEvent === MASCOT_EVENTS.SHOPPING_TRIP_DONE) {
            return 'Bara packed the bags. Shopping list complete.';
        }

        if (recentEvent === MASCOT_EVENTS.BALANCE_SETTLED) {
            return 'Capy says your budget is tidy and balanced again.';
        }

        if (recentEvent === MASCOT_EVENTS.FIRST_ITEM_ADDED) {
            return 'Nice start. One shared task at a time builds momentum.';
        }

        if (recentEvent === MASCOT_EVENTS.COUPLE_PAIRED) {
            return 'You are paired. Capy and Bara are officially teaming up with both of you.';
        }

        switch (mascotState) {
            case 'celebrating':
                return 'Capy and Bara are cheering you on. Keep that momentum going!';
            case 'together':
                return 'Both capybara teammates are online together. Great time for a quick sync.';
            case 'worried':
                return 'Capy looks a little worried about the pileup. One small task now helps a lot.';
            case 'happy':
                return 'Bara is relaxed because everything is under control right now.';
            case 'waiting':
                return 'Capy is waiting for your next tiny win.';
            default:
                return 'Capy and Bara are ready for your next move.';
        }
    }, [mascotState, recentEvent]);

    return (
        <View style={styles.card}>
            <Image source={mascotImage} style={styles.image} contentFit="cover" />
            <Text style={styles.title}>{headline}</Text>
            <Text style={styles.subtitle}>
                {partnerName} is {isPartnerOnline ? 'online with Bara' : 'offline right now'}.
            </Text>
            <Text style={styles.metrics}>
                {streakDays} day streak, {pendingChores} chores, {pendingShopping} shopping items, {pendingTodos} todos pending.
            </Text>
            <Text style={styles.metrics}>Unsettled expenses: {unsettledExpenses}</Text>
            <Text style={styles.mood}>{moodLine}</Text>
            {isFoundingMember ? <Text style={styles.badge}>Founding Member</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: RADIUS.lg,
        padding: SPACING.lg,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        gap: SPACING.sm,
    },
    image: {
        width: '100%',
        height: 140,
        borderRadius: RADIUS.md,
    },
    title: {
        ...TYPOGRAPHY.heading,
        color: COLORS.textPrimary,
    },
    subtitle: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
    },
    metrics: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    mood: {
        ...TYPOGRAPHY.body,
        color: COLORS.textPrimary,
    },
    badge: {
        ...TYPOGRAPHY.caption,
        color: COLORS.success,
    },
});
