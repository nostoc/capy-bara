import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, getCurrencyOptions, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';
import { useOnboardingStatus } from '@/src/hooks/useOnboardingStatus';
import { useToast } from '@/src/hooks/useToast';
import { redeemInviteCode, requestInviteCode } from '@/src/services/invite.service';
import { registerForNotifications } from '@/src/services/notifications.service';
import {
    clearOnboardingDraft,
    type CurrencyCode,
    getOnboardingDraft,
    type InvitePath,
    type OnboardingAnswers,
    saveOnboardingProfile,
    setOnboardingDraft,
} from '@/src/services/onboarding.service';
import { trackOnboardingEvent } from '@/src/services/onboardingAnalytics.service';
import { isSupabaseConfigured } from '@/src/services/supabase';
import { logger } from '@/src/utils/logger';

const TOTAL_STEPS = 4;
const ONBOARDING_VERSION = 2;

const DEFAULT_ANSWERS: OnboardingAnswers = {
    userName: '',
    partnerName: '',
    age: null,
    currency: 'USD',
    invitePath: 'need_code',
    inviteCode: '',
    generatedInviteCode: null,
    notificationsOptIn: true,
};

type MascotMood = 'happy' | 'worried' | 'waiting';

const MASCOT_BY_MOOD: Record<MascotMood, number> = {
    happy: require('@/assets/images/mascots/happy-capybara-couple.png'),
    worried: require('@/assets/images/mascots/sad-capy.png'),
    waiting: require('@/assets/images/mascots/todo-capy.png'),
};

type ChoiceOption<T extends string> = {
    label: string;
    value: T;
    description: string;
};

const INVITE_PATH_OPTIONS: ChoiceOption<InvitePath>[] = [
    { label: 'I have an invite code', value: 'have_code', description: 'Enter code and pair now.' },
    { label: 'Create new couple', value: 'need_code', description: 'Generate your own invite code.' },
];

function generateInviteCode(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
}

function SelectCard({
    label,
    description,
    isSelected,
    onPress,
}: {
    label: string;
    description: string;
    isSelected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={description}
            style={({ pressed }) => [styles.choiceCard, isSelected && styles.choiceCardSelected, pressed && styles.choiceCardPressed]}
            onPress={onPress}
        >
            <Text style={[styles.choiceTitle, isSelected && styles.choiceTitleSelected]}>{label}</Text>
            <Text style={styles.choiceDescription}>{description}</Text>
        </Pressable>
    );
}

export default function OnboardingScreen() {
    const insets = useSafeAreaInsets();
    const { completeOnboarding } = useOnboardingStatus();
    const { showToast } = useToast();
    const [isLoadingDraft, setIsLoadingDraft] = useState(true);
    const [stepIndex, setStepIndex] = useState(0);
    const [answers, setAnswers] = useState<OnboardingAnswers>(DEFAULT_ANSWERS);
    const [startedAt] = useState(Date.now());
    const [isContinuing, setIsContinuing] = useState(false);
    const [notificationPermissionState, setNotificationPermissionState] = useState<'idle' | 'granted' | 'denied'>('idle');
    const [mascotMessageIndex, setMascotMessageIndex] = useState(0);
    const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
    const [isCurrencyPickerOpen, setIsCurrencyPickerOpen] = useState(false);
    const [currencySearch, setCurrencySearch] = useState('');
    const [isGeneratingInviteCode, setIsGeneratingInviteCode] = useState(false);
    const mascotScale = useRef(new Animated.Value(1)).current;
    const mascotFloat = useRef(new Animated.Value(0)).current;
    const trackedOnboardingStart = useRef(false);
    const currencyOptions = useMemo(() => getCurrencyOptions(), []);

    useEffect(() => {
        let mounted = true;

        async function loadDraft() {
            const draft = await getOnboardingDraft();
            if (!mounted) {
                return;
            }

            if (draft) {
                setStepIndex(Math.min(Math.max(draft.stepIndex, 0), TOTAL_STEPS - 1));
                setAnswers((previous) => ({ ...previous, ...draft.answers }));
            }

            setIsLoadingDraft(false);
        }

        loadDraft();

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (isLoadingDraft) {
            return;
        }

        if (!trackedOnboardingStart.current) {
            trackedOnboardingStart.current = true;
            void trackOnboardingEvent({
                eventName: 'onboarding_started',
                stepIndex,
                metadata: {
                    source: 'onboarding_screen',
                },
            });
        }

        void trackOnboardingEvent({
            eventName: 'onboarding_step_viewed',
            stepIndex,
            metadata: {
                invitePath: answers.invitePath,
            },
        });

        setOnboardingDraft({
            stepIndex,
            startedAt: new Date(startedAt).toISOString(),
            answers,
        });
    }, [answers, isLoadingDraft, startedAt, stepIndex]);

    useEffect(() => {
        setMascotMessageIndex(0);

        Animated.sequence([
            Animated.timing(mascotScale, {
                toValue: 1.05,
                duration: 150,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(mascotScale, {
                toValue: 1,
                duration: 150,
                easing: Easing.in(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [mascotScale, stepIndex]);

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(mascotFloat, {
                    toValue: -8,
                    duration: 1700,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
                Animated.timing(mascotFloat, {
                    toValue: 0,
                    duration: 1700,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
            ])
        );

        loop.start();
        return () => {
            loop.stop();
        };
    }, [mascotFloat]);

    useEffect(() => {
        if (stepIndex === 2) {
            if (answers.invitePath === 'have_code' && !/^\d{6}$/.test(answers.inviteCode.trim())) {
                setMascotMood('waiting');
                return;
            }

            if (answers.invitePath === 'need_code' && !answers.generatedInviteCode) {
                setMascotMood('waiting');
                return;
            }
        }

        if (stepIndex === 3 && answers.notificationsOptIn === false) {
            setMascotMood('waiting');
            return;
        }

        setMascotMood('happy');
    }, [answers.generatedInviteCode, answers.inviteCode, answers.invitePath, answers.notificationsOptIn, stepIndex]);

    const progress = useMemo(() => Math.round(((stepIndex + 1) / TOTAL_STEPS) * 100), [stepIndex]);

    const filteredCurrencyOptions = useMemo(() => {
        const query = currencySearch.trim().toLowerCase();
        if (!query) {
            return currencyOptions;
        }

        return currencyOptions.filter(
            (option) => option.value.toLowerCase().includes(query) || option.description.toLowerCase().includes(query)
        );
    }, [currencyOptions, currencySearch]);

    const selectedCurrencyOption = useMemo(
        () => currencyOptions.find((option) => option.value === answers.currency),
        [answers.currency, currencyOptions]
    );

    const mascotMessages = useMemo(() => {
        if (stepIndex === 0) {
            return [
                'Capy says hi. Let us meet your duo.',
                'Short setup now means less tapping later.',
            ];
        }

        if (stepIndex === 1) {
            return [
                'Bara: Pick the currency you both use most.',
                'Age is optional. Skip it if you prefer.',
            ];
        }

        if (stepIndex === 2) {
            return answers.invitePath === 'have_code'
                ? ['Got a code? Nice. Enter it and we pair fast.', 'Need help? It should be exactly 6 digits.']
                : ['No code yet? We can create one in one tap.', 'Share it with your partner and you are connected.'];
        }

        return [
            'Last step. Should we send gentle reminders?',
            'We keep nudges warm and never spammy.',
        ];
    }, [answers.invitePath, stepIndex]);

    const updateAnswer = <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => {
        setAnswers((previous) => ({ ...previous, [key]: value }));
    };

    const goNext = () => {
        if (stepIndex === 0 && (!answers.userName.trim() || !answers.partnerName.trim())) {
            setMascotMood('worried');
            showToast('Please add both names.', 'warning');
            setTimeout(() => {
                setMascotMood('happy');
            }, 900);
            return;
        }

        if (stepIndex === 2 && answers.invitePath === 'have_code' && !/^\d{6}$/.test(answers.inviteCode.trim())) {
            setMascotMood('worried');
            showToast('Invite code should be 6 digits.', 'warning');
            setTimeout(() => {
                setMascotMood('waiting');
            }, 900);
            return;
        }

        if (stepIndex === 2 && answers.invitePath === 'need_code' && !answers.generatedInviteCode) {
            setMascotMood('worried');
            showToast('Generate an invite code to continue.', 'warning');
            setTimeout(() => {
                setMascotMood('waiting');
            }, 900);
            return;
        }

        if (stepIndex < TOTAL_STEPS - 1) {
            setStepIndex((current) => current + 1);
            showToast('Nice. One more step forward.', 'success', 1400);
        }
    };

    const goBack = () => {
        if (stepIndex > 0) {
            setStepIndex((current) => current - 1);
            showToast('Back a step. No worries.', 'info', 1200);
        }
    };

    const handleGenerateInviteCode = async () => {
        setIsGeneratingInviteCode(true);

        try {
            let code = '';
            let usedRemoteFunction = false;

            if (isSupabaseConfigured) {
                const generated = await requestInviteCode({
                    userName: answers.userName.trim(),
                    partnerName: answers.partnerName.trim(),
                });

                if (!generated?.inviteCode) {
                    throw new Error('Could not generate a redeemable invite code from server');
                }

                code = generated.inviteCode;
                usedRemoteFunction = true;
            } else {
                code = generateInviteCode();
            }

            setAnswers((previous) => ({ ...previous, generatedInviteCode: code }));
            setMascotMood('happy');
            showToast(
                isSupabaseConfigured
                    ? `Code ${code} generated. Share it with your partner.`
                    : `Local code ${code} generated. Configure Supabase for cross-device pairing.`,
                'success'
            );

            void trackOnboardingEvent({
                eventName: 'onboarding_invite_generated',
                stepIndex,
                metadata: {
                    usedRemoteFunction,
                },
            });
        } catch (error) {
            setMascotMood('worried');
            showToast(
                error instanceof Error
                    ? error.message
                    : 'Could not generate code yet. Please try again.',
                'error'
            );

            void trackOnboardingEvent({
                eventName: 'onboarding_error',
                stepIndex,
                metadata: {
                    area: 'invite_generate',
                    error: error instanceof Error ? error.message : 'unknown',
                },
            });
        } finally {
            setIsGeneratingInviteCode(false);
        }
    };

    const handleMascotPress = () => {
        setMascotMessageIndex((current) => (current + 1) % mascotMessages.length);
        Animated.sequence([
            Animated.timing(mascotScale, {
                toValue: 1.08,
                duration: 110,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(mascotScale, {
                toValue: 1,
                duration: 120,
                easing: Easing.in(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    };

    const handleFinish = async () => {
        setIsContinuing(true);
        let pairedCoupleId: string | null = null;

        if (answers.invitePath === 'have_code') {
            try {
                const redeemed = await redeemInviteCode({
                    inviteCode: answers.inviteCode.trim(),
                });

                pairedCoupleId = redeemed?.coupleId ?? null;
                if (!pairedCoupleId) {
                    throw new Error('No couple id returned from invite redemption');
                }

                void trackOnboardingEvent({
                    eventName: 'onboarding_invite_redeemed',
                    stepIndex,
                    metadata: {
                        usedRemoteFunction: redeemed !== null,
                        coupleId: pairedCoupleId,
                    },
                });
            } catch (error) {
                const errorMessage =
                    error instanceof Error && error.message.trim().length > 0
                        ? error.message
                        : 'That invite code was not accepted. Please check and try again.';

                showToast(errorMessage, 'error');
                setIsContinuing(false);

                void trackOnboardingEvent({
                    eventName: 'onboarding_error',
                    stepIndex,
                    metadata: {
                        area: 'invite_redeem',
                        error: error instanceof Error ? error.message : 'unknown',
                    },
                });
                return;
            }
        }

        let permissionState: 'granted' | 'denied' | 'idle' = 'idle';
        if (answers.notificationsOptIn) {
            const granted = await registerForNotifications();
            permissionState = granted ? 'granted' : 'denied';
            setNotificationPermissionState(permissionState);
            if (!granted) {
                showToast('Notifications are off. You can enable them later in Settings.', 'warning');
            }
        }

        const completionTimeSeconds = Math.round((Date.now() - startedAt) / 1000);

        await saveOnboardingProfile({
            onboardingVersion: ONBOARDING_VERSION,
            completedAt: new Date().toISOString(),
            completionTimeSeconds,
            coupleId: pairedCoupleId,
            answers,
        });
        await clearOnboardingDraft();
        await completeOnboarding();

        logger.info('onboarding_completed', {
            completionTimeSeconds,
            notificationPermissionState: permissionState,
            answers,
        });

        void trackOnboardingEvent({
            eventName: 'onboarding_completed',
            stepIndex,
            metadata: {
                completionTimeSeconds,
                coupleId: pairedCoupleId,
                invitePath: answers.invitePath,
                notificationsOptIn: answers.notificationsOptIn,
                notificationPermissionState: permissionState,
            },
        });

        showToast('Setup complete. Welcome to Capy and Bara!', 'success');

        router.replace('/(tabs)');
    };

    const renderStepContent = () => {
        if (stepIndex === 0) {
            return (
                <View style={styles.contentSection}>
                    <Text style={styles.title}>Let us set up your duo</Text>
                    <Text style={styles.subtitle}>Simple setup. Less than a minute.</Text>

                    <TextInput
                        accessibilityLabel="Your name"
                        placeholder="Your name"
                        value={answers.userName}
                        onChangeText={(text) => updateAnswer('userName', text)}
                        style={styles.input}
                        placeholderTextColor={COLORS.textSecondary}
                    />

                    <TextInput
                        accessibilityLabel="Partner name"
                        placeholder="Partner name"
                        value={answers.partnerName}
                        onChangeText={(text) => updateAnswer('partnerName', text)}
                        style={styles.input}
                        placeholderTextColor={COLORS.textSecondary}
                    />
                </View>
            );
        }

        if (stepIndex === 1) {
            return (
                <View style={styles.contentSection}>
                    <Text style={styles.stepTitle}>Choose currency</Text>
                    <Text style={styles.subtitle}>Used for expenses and totals.</Text>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Select currency"
                        accessibilityHint="Opens a searchable list of all currencies"
                        style={({ pressed }) => [styles.dropdownButton, pressed && styles.choiceCardPressed]}
                        onPress={() => setIsCurrencyPickerOpen(true)}
                    >
                        <Text style={styles.dropdownLabel}>Currency</Text>
                        <Text style={styles.dropdownValue}>{selectedCurrencyOption?.value ?? answers.currency}</Text>
                        <Text style={styles.dropdownDescription}>{selectedCurrencyOption?.description ?? 'Select a currency'}</Text>
                    </Pressable>

                    <TextInput
                        accessibilityLabel="Age optional"
                        placeholder="Your age (optional)"
                        keyboardType="number-pad"
                        value={answers.age ? String(answers.age) : ''}
                        onChangeText={(text) => {
                            const digits = text.replace(/[^0-9]/g, '');
                            if (!digits) {
                                updateAnswer('age', null);
                                return;
                            }

                            const parsed = Number(digits);
                            updateAnswer('age', Number.isFinite(parsed) && parsed > 0 ? parsed : null);
                        }}
                        style={styles.input}
                        placeholderTextColor={COLORS.textSecondary}
                    />
                </View>
            );
        }

        if (stepIndex === 2) {
            return (
                <View style={styles.contentSection}>
                    <Text style={styles.stepTitle}>Pair your couple</Text>
                    <Text style={styles.subtitle}>Enter code or generate one.</Text>

                    {INVITE_PATH_OPTIONS.map((option) => (
                        <SelectCard
                            key={option.value}
                            label={option.label}
                            description={option.description}
                            isSelected={answers.invitePath === option.value}
                            onPress={() => updateAnswer('invitePath', option.value)}
                        />
                    ))}

                    {answers.invitePath === 'have_code' ? (
                        <TextInput
                            accessibilityLabel="Invite code"
                            placeholder="Enter 6-digit code"
                            keyboardType="number-pad"
                            maxLength={6}
                            value={answers.inviteCode}
                            onChangeText={(text) => updateAnswer('inviteCode', text.replace(/[^0-9]/g, ''))}
                            style={styles.input}
                            placeholderTextColor={COLORS.textSecondary}
                        />
                    ) : (
                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Your invite code</Text>
                            <Text style={styles.generatedCode}>{answers.generatedInviteCode ?? 'Tap generate'}</Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Generate invite code"
                                accessibilityHint="Creates a 6-digit invite code"
                                style={({ pressed }) => [styles.smallPrimaryButton, pressed && styles.primaryButtonPressed]}
                                onPress={() => {
                                    void handleGenerateInviteCode();
                                }}
                                disabled={isGeneratingInviteCode}
                            >
                                <Text style={styles.smallPrimaryButtonText}>
                                    {isGeneratingInviteCode ? 'Generating...' : 'Generate code'}
                                </Text>
                            </Pressable>
                        </View>
                    )}
                </View>
            );
        }

        return (
            <View style={styles.contentSection}>
                <Text style={styles.stepTitle}>Notifications</Text>
                <Text style={styles.subtitle}>Would you like reminders?</Text>

                <View style={styles.toggleButtons}>
                    <Pressable
                        style={({ pressed }) => [
                            styles.smallToggle,
                            answers.notificationsOptIn && styles.smallToggleSelected,
                            pressed && styles.choiceCardPressed,
                        ]}
                        onPress={() => updateAnswer('notificationsOptIn', true)}
                    >
                        <Text style={[styles.smallToggleText, answers.notificationsOptIn && styles.smallToggleTextSelected]}>Yes</Text>
                    </Pressable>
                    <Pressable
                        style={({ pressed }) => [
                            styles.smallToggle,
                            !answers.notificationsOptIn && styles.smallToggleSelected,
                            pressed && styles.choiceCardPressed,
                        ]}
                        onPress={() => updateAnswer('notificationsOptIn', false)}
                    >
                        <Text style={[styles.smallToggleText, !answers.notificationsOptIn && styles.smallToggleTextSelected]}>Not now</Text>
                    </Pressable>
                </View>

                {notificationPermissionState === 'denied' ? (
                    <Text style={styles.warningText}>Notification permission was denied. You can enable it later in Settings.</Text>
                ) : null}
            </View>
        );
    };

    if (isLoadingDraft) {
        return <View style={styles.loadingScreen} />;
    }

    return (
        <View
            style={[
                styles.container,
                {
                    paddingTop: insets.top + SPACING.md,
                    paddingBottom: insets.bottom + SPACING.md,
                },
            ]}
        >
            <View style={styles.progressRow}>
                <Text style={styles.progressLabel}>Step {stepIndex + 1} of {TOTAL_STEPS}</Text>
                <Text style={styles.progressLabel}>{progress}%</Text>
            </View>
            <View style={styles.progressBarTrack}>
                <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Mascot tip"
                    accessibilityHint="Tap to see another mascot hint"
                    onPress={handleMascotPress}
                    style={styles.mascotCard}
                >
                    <Animated.View style={{ transform: [{ scale: mascotScale }, { translateY: mascotFloat }] }}>
                        <Image source={MASCOT_BY_MOOD[mascotMood]} style={styles.image} contentFit="contain" />
                    </Animated.View>
                    <Text style={styles.mascotBubbleText}>{mascotMessages[mascotMessageIndex]}</Text>
                </Pressable>
                {renderStepContent()}
            </ScrollView>

            <View style={styles.actionsRow}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    accessibilityHint="Returns to previous onboarding step"
                    style={({ pressed }) => [styles.secondaryButton, pressed && styles.primaryButtonPressed, stepIndex === 0 && styles.disabledButton]}
                    onPress={goBack}
                    disabled={stepIndex === 0 || isContinuing}
                >
                    <Text style={styles.secondaryButtonText}>Back</Text>
                </Pressable>

                {stepIndex < TOTAL_STEPS - 1 ? (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Continue"
                        accessibilityHint="Moves to the next onboarding step"
                        style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
                        onPress={goNext}
                        disabled={isContinuing}
                    >
                        <Text style={styles.primaryButtonText}>Continue</Text>
                    </Pressable>
                ) : (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Finish onboarding"
                        accessibilityHint="Saves your preferences and opens the app"
                        style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
                        onPress={handleFinish}
                        disabled={isContinuing}
                    >
                        <Text style={styles.primaryButtonText}>{isContinuing ? 'Finishing...' : 'Finish setup'}</Text>
                    </Pressable>
                )}
            </View>

            <Modal
                visible={isCurrencyPickerOpen}
                animationType="slide"
                transparent
                onRequestClose={() => setIsCurrencyPickerOpen(false)}
            >
                <View style={styles.modalBackdrop}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Close currency picker"
                        accessibilityHint="Closes the currency picker"
                        style={styles.modalBackdropPressable}
                        onPress={() => setIsCurrencyPickerOpen(false)}
                    />
                    <View style={[styles.modalSheet, { paddingBottom: insets.bottom + SPACING.md }]}>
                        <Text style={styles.modalTitle}>Select currency</Text>
                        <TextInput
                            accessibilityLabel="Search currency"
                            placeholder="Search by code or name"
                            value={currencySearch}
                            onChangeText={setCurrencySearch}
                            style={styles.input}
                            placeholderTextColor={COLORS.textSecondary}
                        />

                        <FlatList
                            data={filteredCurrencyOptions}
                            keyExtractor={(item) => item.value}
                            keyboardShouldPersistTaps="handled"
                            style={styles.currencyList}
                            contentContainerStyle={styles.currencyListContent}
                            renderItem={({ item }) => (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={`Select ${item.value}`}
                                    accessibilityHint={item.description}
                                    style={({ pressed }) => [
                                        styles.currencyRow,
                                        answers.currency === item.value && styles.currencyRowSelected,
                                        pressed && styles.choiceCardPressed,
                                    ]}
                                    onPress={() => {
                                        updateAnswer('currency', item.value as CurrencyCode);
                                        setCurrencySearch('');
                                        setIsCurrencyPickerOpen(false);
                                    }}
                                >
                                    <Text style={[styles.currencyRowCode, answers.currency === item.value && styles.choiceTitleSelected]}>
                                        {item.value}
                                    </Text>
                                    <Text style={styles.currencyRowName}>{item.description}</Text>
                                </Pressable>
                            )}
                            ListEmptyComponent={<Text style={styles.subtitle}>No currencies found.</Text>}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    loadingScreen: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        paddingHorizontal: SPACING.lg,
    },
    progressRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.sm,
    },
    progressLabel: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    progressBarTrack: {
        width: '100%',
        height: 8,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.border,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: COLORS.brand,
    },
    scrollContent: {
        paddingTop: SPACING.lg,
        paddingBottom: SPACING.md,
        gap: SPACING.lg,
    },
    mascotCard: {
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
        padding: SPACING.md,
        gap: SPACING.sm,
    },
    image: {
        width: '100%',
        height: 190,
        borderRadius: RADIUS.lg,
    },
    mascotBubbleText: {
        ...TYPOGRAPHY.body,
        color: COLORS.textPrimary,
    },
    contentSection: {
        gap: SPACING.md,
    },
    title: {
        ...TYPOGRAPHY.title,
        color: COLORS.textPrimary,
    },
    stepTitle: {
        ...TYPOGRAPHY.heading,
        color: COLORS.textPrimary,
    },
    subtitle: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.lg,
        borderColor: COLORS.border,
        borderWidth: 1,
        padding: SPACING.lg,
        gap: SPACING.sm,
    },
    cardTitle: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    generatedCode: {
        ...TYPOGRAPHY.heading,
        color: COLORS.brand,
    },
    input: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.body,
    },
    choiceCard: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        gap: SPACING.xs,
    },
    choiceCardSelected: {
        borderColor: COLORS.brand,
        backgroundColor: COLORS.brandSoft,
    },
    choiceCardPressed: {
        opacity: 0.85,
    },
    choiceTitle: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    choiceTitleSelected: {
        color: COLORS.brand,
    },
    choiceDescription: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    dropdownButton: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        gap: SPACING.xs,
    },
    dropdownLabel: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    dropdownValue: {
        ...TYPOGRAPHY.heading,
        color: COLORS.textPrimary,
    },
    dropdownDescription: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
    },
    modalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    modalBackdropPressable: {
        flex: 1,
    },
    modalSheet: {
        backgroundColor: COLORS.background,
        borderTopLeftRadius: RADIUS.lg,
        borderTopRightRadius: RADIUS.lg,
        paddingTop: SPACING.md,
        paddingHorizontal: SPACING.lg,
        maxHeight: '75%',
        gap: SPACING.sm,
    },
    modalTitle: {
        ...TYPOGRAPHY.heading,
        color: COLORS.textPrimary,
    },
    currencyList: {
        flexGrow: 0,
    },
    currencyListContent: {
        gap: SPACING.xs,
        paddingBottom: SPACING.md,
    },
    currencyRow: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        gap: SPACING.xs,
    },
    currencyRowSelected: {
        borderColor: COLORS.brand,
        backgroundColor: COLORS.brandSoft,
    },
    currencyRowCode: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    currencyRowName: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    toggleButtons: {
        flexDirection: 'row',
        gap: SPACING.sm,
    },
    smallToggle: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.pill,
        paddingVertical: SPACING.sm,
        alignItems: 'center',
    },
    smallToggleSelected: {
        borderColor: COLORS.brand,
        backgroundColor: COLORS.brandSoft,
    },
    smallToggleText: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
    },
    smallToggleTextSelected: {
        color: COLORS.brand,
    },
    smallPrimaryButton: {
        marginTop: SPACING.xs,
        backgroundColor: COLORS.brand,
        borderRadius: RADIUS.pill,
        paddingVertical: SPACING.sm,
        alignItems: 'center',
    },
    smallPrimaryButtonText: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.surface,
    },
    actionsRow: {
        flexDirection: 'row',
        gap: SPACING.sm,
        marginTop: SPACING.md,
    },
    primaryButton: {
        flex: 1,
        backgroundColor: COLORS.brand,
        borderRadius: RADIUS.pill,
        paddingVertical: SPACING.md,
        alignItems: 'center',
    },
    primaryButtonPressed: {
        opacity: 0.85,
    },
    primaryButtonText: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.surface,
    },
    secondaryButton: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderRadius: RADIUS.pill,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingVertical: SPACING.md,
        alignItems: 'center',
    },
    secondaryButtonText: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    disabledButton: {
        opacity: 0.4,
    },
    warningText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.warning,
        marginTop: SPACING.sm,
    },
});
