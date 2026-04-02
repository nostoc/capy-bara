import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { COLORS } from '@/src/constants';
import { runSecureStoreToLocalDatabaseMigration } from '@/src/database/secureStoreMigration';
import { useOnboardingStatus } from '@/src/hooks/useOnboardingStatus';
import { usePurchasesInit } from '@/src/hooks/usePurchasesInit';
import { ToastProvider } from '@/src/store/ToastContext';
import { logger } from '@/src/utils/logger';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { hasCompletedOnboarding, isLoading } = useOnboardingStatus();

  usePurchasesInit(process.env.EXPO_PUBLIC_MVP_DEFAULT_USER_ID);

  useEffect(() => {
    void (async () => {
      try {
        const summary = await runSecureStoreToLocalDatabaseMigration();
        if (summary) {
          logger.info('Local DB migration bootstrapped', summary);
        }
      } catch (error) {
        logger.warn('Local DB migration bootstrap failed; keeping SecureStore source active', { error });
      }
    })();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator color={COLORS.brand} />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ToastProvider>
        <Stack initialRouteName={hasCompletedOnboarding ? '(tabs)' : 'onboarding'}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        </Stack>
        <StatusBar style="auto" />
      </ToastProvider>
    </ThemeProvider>
  );
}
