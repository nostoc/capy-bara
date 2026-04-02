import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const LOCAL_DATABASE_SCHEMA_VERSION = 1;

export const localDatabaseSchema = appSchema({
    version: LOCAL_DATABASE_SCHEMA_VERSION,
    tables: [
        tableSchema({
            name: 'expenses',
            columns: [
                { name: 'legacy_id', type: 'string', isOptional: true },
                { name: 'title', type: 'string' },
                { name: 'amount', type: 'number' },
                { name: 'is_settled', type: 'boolean' },
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
                { name: 'is_deleted', type: 'boolean' },
                { name: 'couple_id', type: 'string', isOptional: true },
                { name: 'created_by', type: 'string', isOptional: true },
            ],
        }),
        tableSchema({
            name: 'chores',
            columns: [
                { name: 'legacy_id', type: 'string', isOptional: true },
                { name: 'title', type: 'string' },
                { name: 'is_done', type: 'boolean' },
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
                { name: 'is_deleted', type: 'boolean' },
                { name: 'couple_id', type: 'string', isOptional: true },
                { name: 'created_by', type: 'string', isOptional: true },
            ],
        }),
        tableSchema({
            name: 'shopping_items',
            columns: [
                { name: 'legacy_id', type: 'string', isOptional: true },
                { name: 'title', type: 'string' },
                { name: 'is_checked', type: 'boolean' },
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
                { name: 'is_deleted', type: 'boolean' },
                { name: 'couple_id', type: 'string', isOptional: true },
                { name: 'created_by', type: 'string', isOptional: true },
            ],
        }),
        tableSchema({
            name: 'todos',
            columns: [
                { name: 'legacy_id', type: 'string', isOptional: true },
                { name: 'title', type: 'string' },
                { name: 'is_done', type: 'boolean' },
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
                { name: 'is_deleted', type: 'boolean' },
                { name: 'couple_id', type: 'string', isOptional: true },
                { name: 'created_by', type: 'string', isOptional: true },
            ],
        }),
    ],
});
