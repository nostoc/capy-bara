import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';
import { logger } from '@/src/utils/logger';

export type TodoItem = {
    id: string;
    title: string;
    createdAt: string;
    isDone: boolean;
};

type StoredTodosData = {
    todos: TodoItem[];
};

const EMPTY_TODOS_DATA: StoredTodosData = {
    todos: [],
};

function parseStoredTodos(value: string | null): StoredTodosData {
    if (!value) {
        return EMPTY_TODOS_DATA;
    }

    try {
        const parsed = JSON.parse(value) as StoredTodosData;
        if (!Array.isArray(parsed.todos)) {
            return EMPTY_TODOS_DATA;
        }

        return {
            todos: parsed.todos.filter((todo) => {
                return (
                    typeof todo.id === 'string' &&
                    typeof todo.title === 'string' &&
                    typeof todo.createdAt === 'string' &&
                    typeof todo.isDone === 'boolean'
                );
            }),
        };
    } catch (error) {
        logger.warn('Failed to parse local todos data', { error });
        return EMPTY_TODOS_DATA;
    }
}

async function getStoredTodosData(): Promise<StoredTodosData> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.TODOS_DATA);
    return parseStoredTodos(value);
}

async function saveStoredTodosData(data: StoredTodosData): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.TODOS_DATA, JSON.stringify(data));
}

export async function listTodos(): Promise<TodoItem[]> {
    const data = await getStoredTodosData();
    return data.todos.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function addTodo(input: { title: string }): Promise<TodoItem> {
    const data = await getStoredTodosData();
    const newTodo: TodoItem = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        title: input.title.trim(),
        createdAt: new Date().toISOString(),
        isDone: false,
    };

    const nextData: StoredTodosData = {
        todos: [newTodo, ...data.todos],
    };

    await saveStoredTodosData(nextData);
    return newTodo;
}

export async function toggleTodoDone(todoId: string): Promise<TodoItem[]> {
    const data = await getStoredTodosData();
    const nextTodos = data.todos.map((todo) => {
        if (todo.id !== todoId) {
            return todo;
        }

        return {
            ...todo,
            isDone: !todo.isDone,
        };
    });

    await saveStoredTodosData({ todos: nextTodos });
    return nextTodos;
}

export async function deleteTodo(todoId: string): Promise<TodoItem[]> {
    const data = await getStoredTodosData();
    const nextTodos = data.todos.filter((todo) => todo.id !== todoId);

    await saveStoredTodosData({ todos: nextTodos });
    return nextTodos;
}
