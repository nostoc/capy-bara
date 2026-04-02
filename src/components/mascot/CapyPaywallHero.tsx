import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';

import { getPaywallMascotImage } from './mascotAssets';

type CapyPaywallHeroProps = {
    variant?: 'default' | 'founding';
    isFoundingMember: boolean;
};

export function CapyPaywallHero({
    variant = 'default',
    isFoundingMember,
}: CapyPaywallHeroProps) {
    const mascotImage = getPaywallMascotImage(variant, isFoundingMember);

    return (
        <View style={styles.container}>
            <Image source={mascotImage} style={styles.image} contentFit="cover" />
            <Text style={styles.title}>
                {isFoundingMember || variant === 'founding'
                    ? 'Capy & Bara are grateful you joined early.'
                    : 'Capy & Bara have premium moments ready for your duo.'}
            </Text>
            <Text style={styles.subtitle}>
                {isFoundingMember
                    ? 'You already have full nest access forever.'
                    : 'Unlock richer insights, full celebrations, and shared streak milestones.'}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: COLORS.brandSoft,
        borderRadius: RADIUS.lg,
        padding: SPACING.lg,
        gap: SPACING.sm,
    },
    image: {
        width: '100%',
        height: 130,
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
});
