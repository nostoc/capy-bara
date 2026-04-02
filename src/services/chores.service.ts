import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';
import { logger } from '@/src/utils/logger';

export type ChoreItem = {
    id: string;
    title: string;
    createdAt: string;
    isDone: boolean;
};

type StoredChoresData = {
    chores: ChoreItem[];
};

const EMPTY_CHORES_DATA: StoredChoresData = {
    chores: [],
};

function parseStoredChores(value: string | null): StoredChoresData {
    if (!value) {
        return EMPTY_CHORES_DATA;
    }

    try {
        const parsed = JSON.parse(value) as StoredChoresData;
        if (!Array.isArray(parsed.chores)) {
            return EMPTY_CHORES_DATA;
        }

        return {
            chores: parsed.chores.filter((chore) => {
                return (
                    typeof chore.id === 'string' &&
                    typeof chore.title === 'string' &&
                    typeof chore.createdAt === 'string' &&
                    typeof chore.isDone === 'boolean'
                );
            }),
        };
    } catch (error) {
        logger.warn('Failed to parse local chores data', { error });
        return EMPTY_CHORES_DATA;
    }
}

async function getStoredChoresData(): Promise<StoredChoresData> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.CHORES_DATA);
    return parseStoredChores(value);
}

async function saveStoredChoresData(data: StoredChoresData): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.CHORES_DATA, JSON.stringify(data));
}

export async function listChores(): Promise<ChoreItem[]> {
    const data = await getStoredChoresData();
    return data.chores.sort((left, right) => {
        return right.createdAt.localeCompare(left.createdAt);
    });
}

export async function addChore(input: { title: string }): Promise<ChoreItem> {
    const data = await getStoredChoresData();
    const newChore: ChoreItem = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        title: input.title.trim(),
        createdAt: new Date().toISOString(),
        isDone: false,
    };

    const nextData: StoredChoresData = {
        chores: [newChore, ...data.chores],
    };

    await saveStoredChoresData(nextData);
    return newChore;
}

export async function toggleChoreDone(choreId: string): Promise<ChoreItem[]> {
    const data = await getStoredChoresData();

    const nextChores = data.chores.map((chore) => {
        if (chore.id !== choreId) {
            return chore;
        }

        return {
            ...chore,
            isDone: !chore.isDone,
        };
    });

    await saveStoredChoresData({ chores: nextChores });
    return nextChores;
}

export async function deleteChore(choreId: string): Promise<ChoreItem[]> {
    const data = await getStoredChoresData();
    const nextChores = data.chores.filter((chore) => chore.id !== choreId);

    await saveStoredChoresData({ chores: nextChores });
    return nextChores;
}
