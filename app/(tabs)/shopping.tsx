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
import { useShopping } from '@/src/hooks/useShopping';

export default function ShoppingScreen() {
    const { items, isLoading, counts, createItem, toggleChecked, removeItem } = useShopping();
    const [title, setTitle] = useState('');

    const isSubmitDisabled = useMemo(() => {
        return title.trim().length === 0;
    }, [title]);

    const resetForm = useCallback(() => {
        setTitle('');
    }, []);

    const handleAddItem = useCallback(async () => {
        if (title.trim().length === 0) {
            Alert.alert('Add an item', 'Please enter an item name before adding it.');
            return;
        }

        await createItem({ title });
        resetForm();
    }, [createItem, resetForm, title]);

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.brand} />
            </View>
        );
    }

    if (items.length === 0) {
        return (
            <View style={styles.container}>
                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>Add first item</Text>
                    <TextInput
                        value={title}
                        onChangeText={setTitle}
                        placeholder="What do you need to buy?"
                        placeholderTextColor={COLORS.textSecondary}
                        accessibilityLabel="Shopping item title"
                        style={styles.input}
                    />
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Add item"
                        accessibilityHint="Adds this shopping item to your shared list"
                        disabled={isSubmitDisabled}
                        onPress={() => {
                            void handleAddItem();
                        }}
                        style={({ pressed }) => [
                            styles.addButton,
                            isSubmitDisabled && styles.addButtonDisabled,
                            pressed && !isSubmitDisabled && styles.addButtonPressed,
                        ]}
                    >
                        <Text style={styles.addButtonText}>Add item</Text>
                    </Pressable>
                </View>
                <CapyEmptyState variant="shopping" message="No shopping items yet. Add one above and Capy will keep the aisle mission tidy." />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.summaryRow}>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Total items</Text>
                    <Text style={styles.summaryValue}>{counts.total}</Text>
                </View>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Pending</Text>
                    <Text style={styles.summaryValue}>{counts.pending}</Text>
                </View>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Checked</Text>
                    <Text style={styles.summaryValue}>{counts.checked}</Text>
                </View>
            </View>

            <View style={styles.formCard}>
                <Text style={styles.formTitle}>Add another item</Text>
                <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Item"
                    placeholderTextColor={COLORS.textSecondary}
                    accessibilityLabel="Shopping item title"
                    style={styles.input}
                />
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add item"
                    accessibilityHint="Adds this shopping item to your shared list"
                    disabled={isSubmitDisabled}
                    onPress={() => {
                        void handleAddItem();
                    }}
                    style={({ pressed }) => [
                        styles.addButton,
                        isSubmitDisabled && styles.addButtonDisabled,
                        pressed && !isSubmitDisabled && styles.addButtonPressed,
                    ]}
                >
                    <Text style={styles.addButtonText}>Add item</Text>
                </Pressable>
            </View>

            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => {
                    return (
                        <View style={styles.itemCard}>
                            <View style={styles.itemMain}>
                                <Text style={styles.itemTitle}>{item.title}</Text>
                                <Text style={styles.itemMeta}>{item.isChecked ? 'Checked off' : 'Pending'}</Text>
                            </View>
                            <View style={styles.itemActions}>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={item.isChecked ? 'Mark as pending' : 'Mark as checked'}
                                    accessibilityHint="Updates this shopping item status"
                                    onPress={() => {
                                        void toggleChecked(item.id);
                                    }}
                                    style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]}
                                >
                                    <Text style={styles.secondaryButtonText}>{item.isChecked ? 'Undo' : 'Check'}</Text>
                                </Pressable>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Delete item"
                                    accessibilityHint="Removes this shopping item from your local list"
                                    onPress={() => {
                                        void removeItem(item.id);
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
        gap: SPACING.sm,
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
    itemCard: {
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
    itemMain: {
        flex: 1,
        gap: SPACING.xs,
    },
    itemTitle: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    itemMeta: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    itemActions: {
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
