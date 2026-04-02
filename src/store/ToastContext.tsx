import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';

type ToastType = 'success' | 'warning' | 'error' | 'info';

type ToastState = {
    message: string;
    type: ToastType;
};

type ToastContextValue = {
    showToast: (message: string, type?: ToastType, durationMs?: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function getToastBackground(type: ToastType): string {
    if (type === 'success') {
        return COLORS.success;
    }

    if (type === 'warning') {
        return COLORS.warning;
    }

    if (type === 'error') {
        return '#B93A3A';
    }

    return COLORS.textPrimary;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<ToastState | null>(null);
    const [visible, setVisible] = useState(false);
    const translateY = useRef(new Animated.Value(-30)).current;
    const opacity = useRef(new Animated.Value(0)).current;
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const animateIn = useCallback(() => {
        Animated.parallel([
            Animated.timing(translateY, {
                toValue: 0,
                duration: 180,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 1,
                duration: 180,
                useNativeDriver: true,
            }),
        ]).start();
    }, [opacity, translateY]);

    const animateOut = useCallback((onDone?: () => void) => {
        Animated.parallel([
            Animated.timing(translateY, {
                toValue: -30,
                duration: 170,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 0,
                duration: 170,
                useNativeDriver: true,
            }),
        ]).start(() => {
            setVisible(false);
            setToast(null);
            if (onDone) {
                onDone();
            }
        });
    }, [opacity, translateY]);

    const showToast = useCallback(
        (message: string, type: ToastType = 'info', durationMs = 2200) => {
            if (hideTimer.current) {
                clearTimeout(hideTimer.current);
                hideTimer.current = null;
            }

            const present = () => {
                setToast({ message, type });
                setVisible(true);
                animateIn();
                hideTimer.current = setTimeout(() => {
                    animateOut();
                    hideTimer.current = null;
                }, durationMs);
            };

            if (visible) {
                animateOut(present);
            } else {
                present();
            }
        },
        [animateIn, animateOut, visible],
    );

    const value = useMemo(() => ({ showToast }), [showToast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            {toast && visible ? (
                <View pointerEvents="none" style={styles.overlay}>
                    <Animated.View
                        style={[
                            styles.toast,
                            { backgroundColor: getToastBackground(toast.type), opacity, transform: [{ translateY }] },
                        ]}
                    >
                        <Text style={styles.toastText}>{toast.message}</Text>
                    </Animated.View>
                </View>
            ) : null}
        </ToastContext.Provider>
    );
}

export function useToastContext(): ToastContextValue {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToastContext must be used within ToastProvider');
    }

    return context;
}

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 56,
        left: SPACING.lg,
        right: SPACING.lg,
        zIndex: 999,
    },
    toast: {
        borderRadius: RADIUS.md,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        shadowColor: '#000000',
        shadowOpacity: 0.15,
        shadowOffset: { width: 0, height: 6 },
        shadowRadius: 12,
        elevation: 2,
    },
    toastText: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.surface,
    },
});
