import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';
import { supabase } from '@/src/services/supabase';
import { logger } from '@/src/utils/logger';

type SyncTable = 'expenses' | 'chores' | 'shopping_items' | 'todos';

type SyncCursorMap = Record<SyncTable, string | null>;

type SyncSummary = {
    expenses: number;
    chores: number;
    shoppingItems: number;
    todos: number;
};

type PullResult = {
    updatedAtValues: string[];
};

const SYNC_TABLES: SyncTable[] = ['expenses', 'chores', 'shopping_items', 'todos'];

const SYNC_CURSOR_STORAGE_KEYS: Record<SyncTable, string> = {
    expenses: STORAGE_KEYS.SYNC_CURSOR_EXPENSES,
    chores: STORAGE_KEYS.SYNC_CURSOR_CHORES,
    shopping_items: STORAGE_KEYS.SYNC_CURSOR_SHOPPING_ITEMS,
    todos: STORAGE_KEYS.SYNC_CURSOR_TODOS,
};

async function getStoredCursor(table: SyncTable): Promise<string | null> {
    return SecureStore.getItemAsync(SYNC_CURSOR_STORAGE_KEYS[table]);
}

async function setStoredCursor(table: SyncTable, cursor: string): Promise<void> {
    await SecureStore.setItemAsync(SYNC_CURSOR_STORAGE_KEYS[table], cursor);
}

async function loadCursors(): Promise<SyncCursorMap> {
    const [expenses, chores, shoppingItems, todos] = await Promise.all([
        getStoredCursor('expenses'),
        getStoredCursor('chores'),
        getStoredCursor('shopping_items'),
        getStoredCursor('todos'),
    ]);

    return {
        expenses,
        chores,
        shopping_items: shoppingItems,
        todos,
    };
}

async function pullTableChanges(table: SyncTable, cursor: string | null): Promise<PullResult> {
    let query = supabase
        .from(table)
        .select('updated_at')
        .order('updated_at', { ascending: true });

    if (cursor) {
        query = query.gt('updated_at', cursor);
    }

    const { data, error } = await query;

    if (error) {
        throw error;
    }

    return {
        updatedAtValues: (data ?? [])
            .map((row) => {
                const value = row.updated_at;
                return typeof value === 'string' ? value : null;
            })
            .filter((value): value is string => value !== null),
    };
}

function getLatestCursor(values: string[]): string | null {
    if (values.length === 0) {
        return null;
    }

    return values[values.length - 1] ?? null;
}

function getSummaryFromPullResults(pullResults: Record<SyncTable, PullResult>): SyncSummary {
    return {
        expenses: pullResults.expenses.updatedAtValues.length,
        chores: pullResults.chores.updatedAtValues.length,
        shoppingItems: pullResults.shopping_items.updatedAtValues.length,
        todos: pullResults.todos.updatedAtValues.length,
    };
}

export async function syncDatabase(coupleId: string): Promise<void> {
    try {
        const cursors = await loadCursors();
        const pullResults = await Promise.all(
            SYNC_TABLES.map(async (table) => {
                const pullResult = await pullTableChanges(table, cursors[table]);
                return [table, pullResult] as const;
            }),
        );

        const pullResultsByTable: Record<SyncTable, PullResult> = {
            expenses: { updatedAtValues: [] },
            chores: { updatedAtValues: [] },
            shopping_items: { updatedAtValues: [] },
            todos: { updatedAtValues: [] },
        };

        for (const [table, result] of pullResults) {
            pullResultsByTable[table] = result;
            const latestCursor = getLatestCursor(result.updatedAtValues);
            if (latestCursor) {
                await setStoredCursor(table, latestCursor);
            }
        }

        logger.info('Sync pull completed', {
            coupleId,
            summary: getSummaryFromPullResults(pullResultsByTable),
        });
    } catch (error) {
        logger.error('Sync pull failed', { coupleId, error });
        throw error;
    }
}
