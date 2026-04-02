import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { ChoreRecord } from '@/src/database/models/ChoreRecord';
import { ExpenseRecord } from '@/src/database/models/ExpenseRecord';
import { ShoppingRecord } from '@/src/database/models/ShoppingRecord';
import { TodoRecord } from '@/src/database/models/TodoRecord';
import { localDatabaseSchema } from '@/src/database/schema';
import { logger } from '@/src/utils/logger';

let databaseInstance: Database | null = null;
let initializationError: unknown = null;

export function getLocalDatabase(): Database {
    if (databaseInstance) {
        return databaseInstance;
    }

    if (initializationError) {
        throw initializationError;
    }

    try {
        const adapter = new SQLiteAdapter({
            schema: localDatabaseSchema,
            dbName: 'capybara_local',
            jsi: true,
            onSetUpError: (error) => {
                logger.error('Local database setup failed', { error });
            },
        });

        databaseInstance = new Database({
            adapter,
            modelClasses: [ExpenseRecord, ChoreRecord, ShoppingRecord, TodoRecord],
        });

        return databaseInstance;
    } catch (error) {
        initializationError = error;
        logger.warn('Local database is not available in current runtime', { error });
        throw error;
    }
}
