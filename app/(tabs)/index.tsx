import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CapyHomeGreeting } from '@/src/components/mascot/CapyHomeGreeting';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';
import { MASCOT_EVENTS, type MascotEvent } from '@/src/constants/mascotEvents';
import { useChores } from '@/src/hooks/useChores';
import { useExpenses } from '@/src/hooks/useExpenses';
import { useMascotState } from '@/src/hooks/useMascotState';
import { useShopping } from '@/src/hooks/useShopping';
import { useTodos } from '@/src/hooks/useTodos';
import { trackMascotEvent } from '@/src/services/mascotAnalytics.service';
import { scheduleLocalTestNotification } from '@/src/services/notifications.service';
import { getOnboardingProfile, resetOnboardingState, type OnboardingProfile } from '@/src/services/onboarding.service';

export default function HomeScreen() {
  const [notificationStatus, setNotificationStatus] = React.useState<string>('');
  const [onboardingStatus, setOnboardingStatus] = React.useState<string>('');
  const [onboardingProfile, setOnboardingProfile] = React.useState<OnboardingProfile | null>(null);
  const [isPartnerOnline] = React.useState(false);
  const [hasCelebration, setHasCelebration] = React.useState(false);
  const [recentMascotEvent, setRecentMascotEvent] = React.useState<MascotEvent | null>(null);
  const hasAnnouncedPairingRef = React.useRef(false);
  const previousPendingRef = React.useRef<number | null>(null);
  const previousCountsRef = React.useRef<{
    choresTotal: number;
    shoppingTotal: number;
    todosTotal: number;
    choresPending: number;
    shoppingPending: number;
    unsettledExpenses: number;
  } | null>(null);

  const { chores, counts: choreCounts, isLoading: isLoadingChores } = useChores();
  const { todos, counts: todoCounts, isLoading: isLoadingTodos } = useTodos();
  const { items: shoppingItems, counts: shoppingCounts, isLoading: isLoadingShopping } = useShopping();
  const { expenses, isLoading: isLoadingExpenses } = useExpenses();

  const unsettledExpenseCount = React.useMemo(() => {
    return expenses.filter((expense) => !expense.isSettled).length;
  }, [expenses]);

  const pendingItems = choreCounts.pending + todoCounts.pending + shoppingCounts.pending + unsettledExpenseCount;
  const completedItems = choreCounts.completed + todoCounts.completed + shoppingCounts.checked;

  const isPaired = Boolean(onboardingProfile?.coupleId);
  const userName = onboardingProfile?.answers.userName?.trim() || 'You';
  const partnerName = onboardingProfile?.answers.partnerName?.trim() || 'Partner';
  const isFoundingMember = false;

  React.useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      const profile = await getOnboardingProfile();
      if (isMounted) {
        setOnboardingProfile(profile);
      }
    }

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (!isPaired || hasAnnouncedPairingRef.current) {
      return;
    }

    hasAnnouncedPairingRef.current = true;
    setRecentMascotEvent(MASCOT_EVENTS.COUPLE_PAIRED);
    void trackMascotEvent({
      eventName: MASCOT_EVENTS.COUPLE_PAIRED,
      metadata: { surface: 'home' },
    });
    const timeout = setTimeout(() => {
      setRecentMascotEvent((current) => (current === MASCOT_EVENTS.COUPLE_PAIRED ? null : current));
    }, 4500);

    return () => {
      clearTimeout(timeout);
    };
  }, [isPaired]);

  React.useEffect(() => {
    const previousPending = previousPendingRef.current;
    if (previousPending !== null && pendingItems < previousPending) {
      setHasCelebration(true);
      const timeout = setTimeout(() => {
        setHasCelebration(false);
      }, 3000);

      previousPendingRef.current = pendingItems;

      return () => {
        clearTimeout(timeout);
      };
    }

    previousPendingRef.current = pendingItems;
    return undefined;
  }, [pendingItems]);

  React.useEffect(() => {
    const isAnyLoading = isLoadingChores || isLoadingTodos || isLoadingShopping || isLoadingExpenses;
    if (isAnyLoading) {
      return;
    }

    const currentCounts = {
      choresTotal: chores.length,
      shoppingTotal: shoppingItems.length,
      todosTotal: todos.length,
      choresPending: choreCounts.pending,
      shoppingPending: shoppingCounts.pending,
      unsettledExpenses: unsettledExpenseCount,
    };

    const previousCounts = previousCountsRef.current;
    if (!previousCounts) {
      previousCountsRef.current = currentCounts;
      return;
    }

    let event: MascotEvent | null = null;

    const previouslyHadNoItems = previousCounts.choresTotal + previousCounts.shoppingTotal + previousCounts.todosTotal === 0;
    const nowHasItems = currentCounts.choresTotal + currentCounts.shoppingTotal + currentCounts.todosTotal > 0;
    if (previouslyHadNoItems && nowHasItems) {
      event = MASCOT_EVENTS.FIRST_ITEM_ADDED;
    }

    if (!event && previousCounts.choresPending > 0 && currentCounts.choresPending === 0) {
      event = MASCOT_EVENTS.ALL_CHORES_DONE;
    }

    if (!event && previousCounts.shoppingPending > 0 && currentCounts.shoppingPending === 0) {
      event = MASCOT_EVENTS.SHOPPING_TRIP_DONE;
    }

    if (!event && previousCounts.unsettledExpenses > 0 && currentCounts.unsettledExpenses === 0) {
      event = MASCOT_EVENTS.BALANCE_SETTLED;
    }

    previousCountsRef.current = currentCounts;

    if (event) {
      setRecentMascotEvent(event);
      void trackMascotEvent({
        eventName: event,
        metadata: {
          surface: 'home',
          pendingItems,
          completedItems,
        },
      });
      const timeout = setTimeout(() => {
        setRecentMascotEvent(null);
      }, 4500);

      return () => {
        clearTimeout(timeout);
      };
    }

    return undefined;
  }, [
    choreCounts.pending,
    completedItems,
    chores.length,
    isLoadingChores,
    isLoadingExpenses,
    isLoadingShopping,
    isLoadingTodos,
    pendingItems,
    shoppingCounts.pending,
    shoppingItems.length,
    todos.length,
    unsettledExpenseCount,
  ]);

  const mascotState = useMascotState({
    isPartnerOnline,
    isPaired,
    pendingItems,
    completedItems,
    hasCelebration,
    recentEvent: recentMascotEvent,
  });

  const isLoading = isLoadingChores || isLoadingTodos || isLoadingShopping || isLoadingExpenses;

  const handleSendTestNotification = async () => {
    const sent = await scheduleLocalTestNotification();
    setNotificationStatus(sent ? 'Test notification sent.' : 'Notification permission is required first.');
  };

  const handleRestartOnboarding = async () => {
    await resetOnboardingState();
    setOnboardingStatus('Onboarding reset. Opening onboarding flow...');
    router.replace('/onboarding');
  };

  return (
    <View style={styles.container}>
      <CapyHomeGreeting
        userName={userName}
        partnerName={partnerName}
        isPartnerOnline={isPartnerOnline}
        streakDays={completedItems}
        pendingChores={choreCounts.pending}
        pendingShopping={shoppingCounts.pending}
        pendingTodos={todoCounts.pending}
        unsettledExpenses={unsettledExpenseCount}
        mascotState={mascotState}
        isFoundingMember={isFoundingMember}
        recentEvent={recentMascotEvent}
      />

      <View style={styles.stateCard}>
        <Text style={styles.stateTitle}>Mascot state</Text>
        <Text style={styles.stateValue}>{mascotState}</Text>
        <Text style={styles.stateHint}>
          {isLoading
            ? 'Loading your local activity so Capy and Bara can react in real time.'
            : `${pendingItems} items still need attention across chores, shopping, todos, and expenses.`}
        </Text>
        <Text style={styles.stateHint}>
          {chores.length} chores, {shoppingItems.length} shopping items, {todos.length} todos, {expenses.length} expenses tracked.
        </Text>
        {recentMascotEvent ? <Text style={styles.stateHint}>Recent mascot event: {recentMascotEvent}</Text> : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send test notification"
          accessibilityHint="Sends a local notification to verify notification setup"
          style={({ pressed }) => [styles.notifyButton, pressed && styles.notifyButtonPressed]}
          onPress={handleSendTestNotification}
        >
          <Text style={styles.notifyButtonText}>Send test notification</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Restart onboarding"
          accessibilityHint="Resets onboarding progress and opens onboarding again"
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.notifyButtonPressed]}
          onPress={handleRestartOnboarding}
        >
          <Text style={styles.secondaryButtonText}>Restart onboarding</Text>
        </Pressable>

        {notificationStatus ? <Text style={styles.notifyStatus}>{notificationStatus}</Text> : null}
        {onboardingStatus ? <Text style={styles.notifyStatus}>{onboardingStatus}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  stateCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  stateTitle: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.textPrimary,
  },
  stateValue: {
    ...TYPOGRAPHY.heading,
    color: COLORS.brand,
  },
  stateHint: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  notifyButton: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.pill,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  notifyButtonPressed: {
    opacity: 0.8,
  },
  notifyButtonText: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.surface,
  },
  notifyStatus: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  secondaryButton: {
    marginTop: SPACING.xs,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.brand,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.brand,
  },
});
