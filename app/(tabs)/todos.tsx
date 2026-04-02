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
import { useTodos } from '@/src/hooks/useTodos';

export default function TodosScreen() {
    const { todos, isLoading, counts, createTodo, toggleDone, removeTodo } = useTodos();
    const [title, setTitle] = useState('');

    const isSubmitDisabled = useMemo(() => {
        return title.trim().length === 0;
    }, [title]);

    const resetForm = useCallback(() => {
        setTitle('');
    }, []);

    const handleAddTodo = useCallback(async () => {
        if (title.trim().length === 0) {
            Alert.alert('Add a task', 'Please enter a task title before adding it.');
            return;
        }

        await createTodo({ title });
        resetForm();
    }, [createTodo, resetForm, title]);

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.brand} />
            </View>
        );
    }

    if (todos.length === 0) {
        return (
            <View style={styles.container}>
                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>Add first task</Text>
                    <TextInput
                        value={title}
                        onChangeText={setTitle}
                        placeholder="What do you need to do?"
                        placeholderTextColor={COLORS.textSecondary}
                        accessibilityLabel="Todo title"
                        style={styles.input}
                    />
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Add task"
                        accessibilityHint="Adds this task to your shared list"
                        disabled={isSubmitDisabled}
                        onPress={() => {
                            void handleAddTodo();
                        }}
                        style={({ pressed }) => [
                            styles.addButton,
                            isSubmitDisabled && styles.addButtonDisabled,
                            pressed && !isSubmitDisabled && styles.addButtonPressed,
                        ]}
                    >
                        <Text style={styles.addButtonText}>Add task</Text>
                    </Pressable>
                </View>
                <CapyEmptyState variant="todos" message="No tasks yet. Add one above and Capy will cheer each completed task." />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.summaryRow}>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Total tasks</Text>
                    <Text style={styles.summaryValue}>{counts.total}</Text>
                </View>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Pending</Text>
                    <Text style={styles.summaryValue}>{counts.pending}</Text>
                </View>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Done</Text>
                    <Text style={styles.summaryValue}>{counts.completed}</Text>
                </View>
            </View>

            <View style={styles.formCard}>
                <Text style={styles.formTitle}>Add another task</Text>
                <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Task"
                    placeholderTextColor={COLORS.textSecondary}
                    accessibilityLabel="Todo title"
                    style={styles.input}
                />
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add task"
                    accessibilityHint="Adds this task to your shared list"
                    disabled={isSubmitDisabled}
                    onPress={() => {
                        void handleAddTodo();
                    }}
                    style={({ pressed }) => [
                        styles.addButton,
                        isSubmitDisabled && styles.addButtonDisabled,
                        pressed && !isSubmitDisabled && styles.addButtonPressed,
                    ]}
                >
                    <Text style={styles.addButtonText}>Add task</Text>
                </Pressable>
            </View>

            <FlatList
                data={todos}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => {
                    return (
                        <View style={styles.todoCard}>
                            <View style={styles.todoMain}>
                                <Text style={styles.todoTitle}>{item.title}</Text>
                                <Text style={styles.todoMeta}>{item.isDone ? 'Completed' : 'Pending'}</Text>
                            </View>
                            <View style={styles.todoActions}>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={item.isDone ? 'Mark as pending' : 'Mark as done'}
                                    accessibilityHint="Updates this task status"
                                    onPress={() => {
                                        void toggleDone(item.id);
                                    }}
                                    style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]}
                                >
                                    <Text style={styles.secondaryButtonText}>{item.isDone ? 'Undo' : 'Done'}</Text>
                                </Pressable>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Delete task"
                                    accessibilityHint="Removes this task from your local list"
                                    onPress={() => {
                                        void removeTodo(item.id);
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
    todoCard: {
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
    todoMain: {
        flex: 1,
        gap: SPACING.xs,
    },
    todoTitle: {
        ...TYPOGRAPHY.bodyMedium,
        color: COLORS.textPrimary,
    },
    todoMeta: {
        ...TYPOGRAPHY.caption,
        color: COLORS.textSecondary,
    },
    todoActions: {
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
