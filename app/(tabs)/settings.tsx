import React from 'react';
import { StyleSheet, View } from 'react-native';

import { UpgradePrompt } from '@/src/components/paywall/UpgradePrompt';
import { COLORS } from '@/src/constants';

export default function SettingsScreen() {
    return (
        <View style={styles.container}>
            <UpgradePrompt feature="advanced couple insights" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
});
