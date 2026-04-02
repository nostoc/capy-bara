import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';
import { logger } from '@/src/utils/logger';

export type ExpenseItem = {
    id: string;
    title: string;
    amount: number;
    createdAt: string;
    isSettled: boolean;
};

type StoredExpensesData = {
    expenses: ExpenseItem[];
};

const EMPTY_EXPENSES_DATA: StoredExpensesData = {
    expenses: [],
};

function parseStoredExpenses(value: string | null): StoredExpensesData {
    if (!value) {
        return EMPTY_EXPENSES_DATA;
    }

    try {
        const parsed = JSON.parse(value) as StoredExpensesData;
        if (!Array.isArray(parsed.expenses)) {
            return EMPTY_EXPENSES_DATA;
        }

        return {
            expenses: parsed.expenses.filter((expense) => {
                return (
                    typeof expense.id === 'string' &&
                    typeof expense.title === 'string' &&
                    typeof expense.amount === 'number' &&
                    typeof expense.createdAt === 'string' &&
                    typeof expense.isSettled === 'boolean'
                );
            }),
        };
    } catch (error) {
        logger.warn('Failed to parse local expenses data', { error });
        return EMPTY_EXPENSES_DATA;
    }
}

async function getStoredExpensesData(): Promise<StoredExpensesData> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.EXPENSES_DATA);
    return parseStoredExpenses(value);
}

async function saveStoredExpensesData(data: StoredExpensesData): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.EXPENSES_DATA, JSON.stringify(data));
}

export async function listExpenses(): Promise<ExpenseItem[]> {
    const data = await getStoredExpensesData();
    return data.expenses.sort((left, right) => {
        return right.createdAt.localeCompare(left.createdAt);
    });
}

export async function addExpense(input: {
    title: string;
    amount: number;
}): Promise<ExpenseItem> {
    const data = await getStoredExpensesData();
    const newExpense: ExpenseItem = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        title: input.title.trim(),
        amount: input.amount,
        createdAt: new Date().toISOString(),
        isSettled: false,
    };

    const nextData: StoredExpensesData = {
        expenses: [newExpense, ...data.expenses],
    };

    await saveStoredExpensesData(nextData);
    return newExpense;
}

export async function toggleExpenseSettled(expenseId: string): Promise<ExpenseItem[]> {
    const data = await getStoredExpensesData();

    const nextExpenses = data.expenses.map((expense) => {
        if (expense.id !== expenseId) {
            return expense;
        }

        return {
            ...expense,
            isSettled: !expense.isSettled,
        };
    });

    await saveStoredExpensesData({ expenses: nextExpenses });
    return nextExpenses;
}

export async function deleteExpense(expenseId: string): Promise<ExpenseItem[]> {
    const data = await getStoredExpensesData();
    const nextExpenses = data.expenses.filter((expense) => expense.id !== expenseId);

    await saveStoredExpensesData({ expenses: nextExpenses });
    return nextExpenses;
}
