import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    addExpense,
    deleteExpense,
    listExpenses,
    toggleExpenseSettled,
    type ExpenseItem,
} from '@/src/services/expenses.service';
import { logger } from '@/src/utils/logger';

export function useExpenses() {
    const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadExpenses = useCallback(async () => {
        try {
            const data = await listExpenses();
            setExpenses(data);
        } catch (error) {
            logger.error('Failed to load expenses', { error });
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadExpenses();
    }, [loadExpenses]);

    const createExpense = useCallback(async (input: { title: string; amount: number }) => {
        const created = await addExpense(input);
        setExpenses((current) => [created, ...current]);
    }, []);

    const toggleSettled = useCallback(async (expenseId: string) => {
        const updated = await toggleExpenseSettled(expenseId);
        setExpenses(updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt)));
    }, []);

    const removeExpense = useCallback(async (expenseId: string) => {
        const updated = await deleteExpense(expenseId);
        setExpenses(updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt)));
    }, []);

    const totals = useMemo(() => {
        const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
        const unsettled = expenses
            .filter((expense) => !expense.isSettled)
            .reduce((sum, expense) => sum + expense.amount, 0);

        return {
            total,
            unsettled,
        };
    }, [expenses]);

    return {
        expenses,
        isLoading,
        totals,
        createExpense,
        toggleSettled,
        removeExpense,
        reloadExpenses: loadExpenses,
    };
}
