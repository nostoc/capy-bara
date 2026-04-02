import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';

import { getEmptyMascotImage } from './mascotAssets';

type CapyEmptyVariant = 'expenses' | 'chores' | 'shopping' | 'todos' | 'paired';

type CapyEmptyStateProps = {
    variant: CapyEmptyVariant;
    message?: string;
    actionLabel?: string;
    onAction?: () => void;
};

const DEFAULT_MESSAGES: Record<CapyEmptyVariant, string> = {
    expenses: 'Nothing here yet. Add your first shared expense and Capy will start counting.',
    chores: 'No chores listed. Bara approves this peace, for now.',
    shopping: 'Shopping list is empty. Add items before the next grocery run.',
    todos: 'No tasks queued. Tap add to keep your shared plans moving.',
    paired: 'Invite your partner with a 6-digit code so Capy and Bara can work as a team.',
};

export function CapyEmptyState({
    variant,
    message,
    actionLabel,
    onAction,
}: CapyEmptyStateProps) {
    const mascotImage = getEmptyMascotImage(variant);

    return (
        <View style={styles.container}>
            <Image source={mascotImage} style={styles.mascotImage} contentFit="contain" />
            <View style={styles.mascotBubble}>
                <Text style={styles.mascotLabel}>Capy & Bara</Text>
            </View>
            <Text style={styles.message}>{message ?? DEFAULT_MESSAGES[variant]}</Text>
            {actionLabel && onAction ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={actionLabel}
                    accessibilityHint="Triggers the primary empty state action"
                    style={({ pressed }) => [styles.actionButton, pressed && styles.actionButtonPressed]}
                    onPress={onAction}
                >
                    <Text style={styles.actionText}>{actionLabel}</Text>
                </Pressable>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: SPACING.lg,
        padding: SPACING.xl,
        backgroundColor: COLORS.background,
    },
    mascotBubble: {
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.sm,
        backgroundColor: COLORS.brandSoft,
        borderRadius: RADIUS.pill,
    },
    mascotImage: {
        width: 170,
        height: 170,
    },
    mascotLabel: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    message: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
    actionButton: {
        paddingVertical: SPACING.sm,
        paddingHorizontal: SPACING.lg,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.brand,
    },
    actionButtonPressed: {
        opacity: 0.8,
    },
    actionText: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.surface,
    },
});
