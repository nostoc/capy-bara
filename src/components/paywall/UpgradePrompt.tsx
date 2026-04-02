import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CapyPaywallHero } from '@/src/components/mascot/CapyPaywallHero';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';

type UpgradePromptProps = {
    feature: string;
    isFoundingMember?: boolean;
    onRestore?: () => void;
    onDismiss?: () => void;
};

export function UpgradePrompt({
    feature,
    isFoundingMember = false,
    onRestore,
    onDismiss,
}: UpgradePromptProps) {
    return (
        <View style={styles.container}>
            <CapyPaywallHero isFoundingMember={isFoundingMember} variant={isFoundingMember ? 'founding' : 'default'} />
            <Text style={styles.copy}>Premium unlocks {feature} with full Capy and Bara celebrations.</Text>

            <View style={styles.pricingRow}>
                <View style={styles.planCard}>
                    <Text style={styles.planTitle}>Monthly</Text>
                    <Text style={styles.planPrice}>From your offering</Text>
                </View>
                <View style={[styles.planCard, styles.recommended]}>
                    <Text style={styles.planTitle}>Annual</Text>
                    <Text style={styles.planPrice}>Best value</Text>
                </View>
            </View>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Restore purchases"
                accessibilityHint="Restores any active purchases linked to this account"
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                onPress={onRestore}
            >
                <Text style={styles.secondaryButtonText}>Restore purchases</Text>
            </Pressable>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Maybe later"
                accessibilityHint="Dismisses the upgrade prompt"
                style={({ pressed }) => [styles.ghostButton, pressed && styles.buttonPressed]}
                onPress={onDismiss}
            >
                <Text style={styles.ghostButtonText}>Maybe later</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: SPACING.lg,
        padding: SPACING.lg,
        backgroundColor: COLORS.background,
    },
    copy: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
    },
    pricingRow: {
        flexDirection: 'row',
        gap: SPACING.md,
    },
    planCard: {
        flex: 1,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
        padding: SPACING.md,
        gap: SPACING.xs,
    },
    recommended: {
        borderColor: COLORS.brand,
    },
    planTitle: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    planPrice: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    secondaryButton: {
        borderRadius: RADIUS.pill,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingVertical: SPACING.sm,
        alignItems: 'center',
        backgroundColor: COLORS.surface,
    },
    secondaryButtonText: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    ghostButton: {
        borderRadius: RADIUS.pill,
        paddingVertical: SPACING.sm,
        alignItems: 'center',
    },
    ghostButtonText: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
    },
    buttonPressed: {
        opacity: 0.8,
    },
});
