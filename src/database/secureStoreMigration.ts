import { Database, Model } from '@nozbe/watermelondb';
import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';
import { getLocalDatabase } from '@/src/database/database';
import { ChoreRecord } from '@/src/database/models/ChoreRecord';
import { ExpenseRecord } from '@/src/database/models/ExpenseRecord';
import { ShoppingRecord } from '@/src/database/models/ShoppingRecord';
import { TodoRecord } from '@/src/database/models/TodoRecord';
import { listChores } from '@/src/services/chores.service';
import { listExpenses } from '@/src/services/expenses.service';
import { listShoppingItems } from '@/src/services/shopping.service';
import { listTodos } from '@/src/services/todos.service';
import { logger } from '@/src/utils/logger';

type MigrationSummary = {
    expenses: number;
    chores: number;
    shoppingItems: number;
    todos: number;
};

type RawModel = Model & {
    _raw: Record<string, unknown>;
};

const DONE_FLAG = '1';

function toEpochMillis(isoDate: string): number {
    const parsed = Date.parse(isoDate);
    if (Number.isNaN(parsed)) {
        return Date.now();
    }

    return parsed;
}

export async function runSecureStoreToLocalDatabaseMigration(): Promise<MigrationSummary | null> {
    const isDone = await SecureStore.getItemAsync(STORAGE_KEYS.LOCAL_DB_MIGRATION_V1_DONE);
    if (isDone === DONE_FLAG) {
        return null;
    }

    const [expenses, chores, shoppingItems, todos] = await Promise.all([
        listExpenses(),
        listChores(),
        listShoppingItems(),
        listTodos(),
    ]);

    let localDatabase: Database;
    try {
        localDatabase = getLocalDatabase();
    } catch {
        return null;
    }

    const expenseCollection = localDatabase.get<ExpenseRecord>('expenses');
    const choreCollection = localDatabase.get<ChoreRecord>('chores');
    const shoppingCollection = localDatabase.get<ShoppingRecord>('shopping_items');
    const todoCollection = localDatabase.get<TodoRecord>('todos');

    await localDatabase.write(async () => {
        const expenseOps = expenses.map((item) => {
            return expenseCollection.prepareCreate((record) => {
                const raw = (record as RawModel)._raw;
                raw.legacy_id = item.id;
                raw.title = item.title;
                raw.amount = item.amount;
                raw.is_settled = item.isSettled;
                raw.created_at = toEpochMillis(item.createdAt);
                raw.updated_at = Date.now();
                raw.is_deleted = false;
            });
        });

        const choreOps = chores.map((item) => {
            return choreCollection.prepareCreate((record) => {
                const raw = (record as RawModel)._raw;
                raw.legacy_id = item.id;
                raw.title = item.title;
                raw.is_done = item.isDone;
                raw.created_at = toEpochMillis(item.createdAt);
                raw.updated_at = Date.now();
                raw.is_deleted = false;
            });
        });

        const shoppingOps = shoppingItems.map((item) => {
            return shoppingCollection.prepareCreate((record) => {
                const raw = (record as RawModel)._raw;
                raw.legacy_id = item.id;
                raw.title = item.title;
                raw.is_checked = item.isChecked;
                raw.created_at = toEpochMillis(item.createdAt);
                raw.updated_at = Date.now();
                raw.is_deleted = false;
            });
        });

        const todoOps = todos.map((item) => {
            return todoCollection.prepareCreate((record) => {
                const raw = (record as RawModel)._raw;
                raw.legacy_id = item.id;
                raw.title = item.title;
                raw.is_done = item.isDone;
                raw.created_at = toEpochMillis(item.createdAt);
                raw.updated_at = Date.now();
                raw.is_deleted = false;
            });
        });

        const operations = [...expenseOps, ...choreOps, ...shoppingOps, ...todoOps];
        if (operations.length > 0) {
            await localDatabase.batch(...operations);
        }
    });

    await SecureStore.setItemAsync(STORAGE_KEYS.LOCAL_DB_MIGRATION_V1_DONE, DONE_FLAG);

    const summary: MigrationSummary = {
        expenses: expenses.length,
        chores: chores.length,
        shoppingItems: shoppingItems.length,
        todos: todos.length,
    };

    logger.info('SecureStore to local DB migration completed', summary);

    return summary;
}
