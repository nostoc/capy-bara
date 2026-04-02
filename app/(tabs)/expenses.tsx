import React, { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { CapyEmptyState } from '@/src/components/mascot/CapyEmptyState';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants';
import { useExpenses } from '@/src/hooks/useExpenses';

function formatCurrency(value: number): string {
    return `$${value.toFixed(2)}`;
}

export default function ExpensesScreen() {
    const { expenses, isLoading, totals, createExpense, toggleSettled, removeExpense } = useExpenses();
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');

    const isSubmitDisabled = useMemo(() => {
        return title.trim().length === 0 || Number.isNaN(Number(amount)) || Number(amount) <= 0;
    }, [amount, title]);

    const resetForm = useCallback(() => {
        setTitle('');
        setAmount('');
    }, []);

    const handleAddExpense = useCallback(async () => {
        const parsedAmount = Number(amount);
        if (title.trim().length === 0 || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
            Alert.alert('Add valid details', 'Please enter a title and amount greater than zero.');
            return;
        }

        await createExpense({
            title,
            amount: parsedAmount,
        });
        resetForm();
    }, [amount, createExpense, resetForm, title]);

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.brand} />
            </View>
        );
    }

    if (expenses.length === 0) {
        return (
            <View style={styles.container}>
                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>Add first expense</Text>
                    <TextInput
                        value={title}
                        onChangeText={setTitle}
                        placeholder="What did you buy?"
                        placeholderTextColor={COLORS.textSecondary}
                        accessibilityLabel="Expense title"
                        style={styles.input}
                    />
                    <TextInput
                        value={amount}
                        onChangeText={setAmount}
                        placeholder="Amount"
                        placeholderTextColor={COLORS.textSecondary}
                        keyboardType="decimal-pad"
                        accessibilityLabel="Expense amount"
                        style={styles.input}
                    />
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Add expense"
                        accessibilityHint="Adds this expense to your shared list"
                        disabled={isSubmitDisabled}
                        onPress={() => {
                            void handleAddExpense();
                        }}
                        style={({ pressed }) => [
                            styles.addButton,
                            isSubmitDisabled && styles.addButtonDisabled,
                            pressed && !isSubmitDisabled && styles.addButtonPressed,
                        ]}
                    >
                        <Text style={styles.addButtonText}>Add expense</Text>
                    </Pressable>
                </View>
                <CapyEmptyState variant="expenses" message="No expenses yet. Add one above and Capy will track your budget trail 🐾" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.summaryRow}>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Total tracked</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(totals.total)}</Text>
                </View>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Unsettled</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(totals.unsettled)}</Text>
                </View>
            </View>

            <View style={styles.formCard}>
                <Text style={styles.formTitle}>Add another expense</Text>
                <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Title"
                    placeholderTextColor={COLORS.textSecondary}
                    accessibilityLabel="Expense title"
                    style={styles.input}
                />
                <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="Amount"
                    placeholderTextColor={COLORS.textSecondary}
                    keyboardType="decimal-pad"
                    accessibilityLabel="Expense amount"
                    style={styles.input}
                />
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add expense"
                    accessibilityHint="Adds this expense to your shared list"
                    disabled={isSubmitDisabled}
                    onPress={() => {
                        void handleAddExpense();
                    }}
                    style={({ pressed }) => [
                        styles.addButton,
                        isSubmitDisabled && styles.addButtonDisabled,
                        pressed && !isSubmitDisabled && styles.addButtonPressed,
                    ]}
                >
                    <Text style={styles.addButtonText}>Add expense</Text>
                </Pressable>
            </View>

            <FlatList
                data={expenses}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => {
                    return (
                        <View style={styles.expenseCard}>
                            <View style={styles.expenseMain}>
                                <Text style={styles.expenseTitle}>{item.title}</Text>
                                <Text style={styles.expenseAmount}>{formatCurrency(item.amount)}</Text>
                                <Text style={styles.expenseMeta}>{item.isSettled ? 'Settled' : 'Unsettled'}</Text>
                            </View>
                            <View style={styles.expenseActions}>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={item.isSettled ? 'Mark as unsettled' : 'Mark as settled'}
                                    accessibilityHint="Updates the settlement status for this expense"
                                    onPress={() => {
                                        void toggleSettled(item.id);
                                    }}
                                    style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]}
                                >
                                    <Text style={styles.secondaryButtonText}>{item.isSettled ? 'Undo' : 'Settle'}</Text>
                                </Pressable>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Delete expense"
                                    accessibilityHint="Removes this expense from your local list"
                                    onPress={() => {
                                        void removeExpense(item.id);
                                    }}
                                    style={({ pressed }) => [styles.deleteButton, pressed && styles.deleteButtonPressed]}
                                >
                                    <Text style={styles.deleteButtonText}>Delete</Text>
                                </Pressable>
                            </View>
                        </View>
                    );
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.background,
    },
    container: {
        flex: 1,
        padding: SPACING.lg,
        gap: SPACING.md,
        backgroundColor: COLORS.background,
    },
    summaryRow: {
        flexDirection: 'row',
        gap: SPACING.md,
    },
    summaryCard: {
        flex: 1,
        padding: SPACING.md,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    summaryLabel: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    summaryValue: {
        ...TYPOGRAPHY.heading,
        color: COLORS.textPrimary,
    },
    formCard: {
        padding: SPACING.md,
        gap: SPACING.sm,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    formTitle: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    input: {
        ...TYPOGRAPHY.body,
        color: COLORS.textPrimary,
        borderRadius: RADIUS.sm,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        backgroundColor: COLORS.surface,
    },
    addButton: {
        paddingVertical: SPACING.sm,
        borderRadius: RADIUS.pill,
        alignItems: 'center',
        backgroundColor: COLORS.brand,
    },
    addButtonPressed: {
        opacity: 0.85,
    },
    addButtonDisabled: {
        opacity: 0.5,
    },
    addButtonText: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.surface,
    },
    listContent: {
        gap: SPACING.sm,
        paddingBottom: SPACING.xxl,
    },
    expenseCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: SPACING.md,
        padding: SPACING.md,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
    },
    expenseMain: {
        flex: 1,
        gap: SPACING.xs,
    },
    expenseTitle: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    expenseAmount: {
        ...TYPOGRAPHY.body,
        color: COLORS.textPrimary,
    },
    expenseMeta: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    expenseActions: {
        flexDirection: 'row',
        gap: SPACING.sm,
    },
    secondaryButton: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        borderRadius: RADIUS.pill,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
    },
    secondaryButtonPressed: {
        opacity: 0.75,
    },
    secondaryButtonText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textPrimary,
    },
    deleteButton: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        borderRadius: RADIUS.pill,
        backgroundColor: COLORS.brandSoft,
    },
    deleteButtonPressed: {
        opacity: 0.75,
    },
    deleteButtonText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textPrimary,
    },
});
