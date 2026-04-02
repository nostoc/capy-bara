import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    scheduleListClearedNotification,
    scheduleListCreatedNotification,
    scheduleListItemCompletedNotification,
} from '@/src/services/notifications.service';
import { addTodo, deleteTodo, listTodos, toggleTodoDone, type TodoItem } from '@/src/services/todos.service';
import { logger } from '@/src/utils/logger';

export function useTodos() {
    const [todos, setTodos] = useState<TodoItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadTodos = useCallback(async () => {
        try {
            const data = await listTodos();
            setTodos(data);
        } catch (error) {
            logger.error('Failed to load todos', { error });
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadTodos();
    }, [loadTodos]);

    const createTodo = useCallback(async (input: { title: string }) => {
        const created = await addTodo(input);
        setTodos((current) => [created, ...current]);

        void scheduleListCreatedNotification({ listType: 'todos' });
    }, []);

    const toggleDone = useCallback(async (todoId: string) => {
        const previous = todos.find((todo) => todo.id === todoId);
        const updated = await toggleTodoDone(todoId);
        const sorted = updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
        setTodos(sorted);

        if (previous && !previous.isDone) {
            const pendingCount = sorted.filter((todo) => !todo.isDone).length;
            void scheduleListItemCompletedNotification({ listType: 'todos', pendingCount });

            if (pendingCount === 0) {
                void scheduleListClearedNotification({ listType: 'todos' });
            }
        }
    }, [todos]);

    const removeTodo = useCallback(async (todoId: string) => {
        const updated = await deleteTodo(todoId);
        setTodos(updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt)));
    }, []);

    const counts = useMemo(() => {
        const completed = todos.filter((todo) => todo.isDone).length;
        const pending = todos.length - completed;

        return {
            total: todos.length,
            completed,
            pending,
        };
    }, [todos]);

    return {
        todos,
        isLoading,
        counts,
        createTodo,
        toggleDone,
        removeTodo,
        reloadTodos: loadTodos,
    };
}
