import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/src/constants/storageKeys';
import { logger } from '@/src/utils/logger';

export type ShoppingItem = {
    id: string;
    title: string;
    createdAt: string;
    isChecked: boolean;
};

type StoredShoppingData = {
    items: ShoppingItem[];
};

const EMPTY_SHOPPING_DATA: StoredShoppingData = {
    items: [],
};

function parseStoredShopping(value: string | null): StoredShoppingData {
    if (!value) {
        return EMPTY_SHOPPING_DATA;
    }

    try {
        const parsed = JSON.parse(value) as StoredShoppingData;
        if (!Array.isArray(parsed.items)) {
            return EMPTY_SHOPPING_DATA;
        }

        return {
            items: parsed.items.filter((item) => {
                return (
                    typeof item.id === 'string' &&
                    typeof item.title === 'string' &&
                    typeof item.createdAt === 'string' &&
                    typeof item.isChecked === 'boolean'
                );
            }),
        };
    } catch (error) {
        logger.warn('Failed to parse local shopping data', { error });
        return EMPTY_SHOPPING_DATA;
    }
}

async function getStoredShoppingData(): Promise<StoredShoppingData> {
    const value = await SecureStore.getItemAsync(STORAGE_KEYS.SHOPPING_DATA);
    return parseStoredShopping(value);
}

async function saveStoredShoppingData(data: StoredShoppingData): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.SHOPPING_DATA, JSON.stringify(data));
}

export async function listShoppingItems(): Promise<ShoppingItem[]> {
    const data = await getStoredShoppingData();
    return data.items.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function addShoppingItem(input: { title: string }): Promise<ShoppingItem> {
    const data = await getStoredShoppingData();
    const newItem: ShoppingItem = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        title: input.title.trim(),
        createdAt: new Date().toISOString(),
        isChecked: false,
    };

    const nextData: StoredShoppingData = {
        items: [newItem, ...data.items],
    };

    await saveStoredShoppingData(nextData);
    return newItem;
}

export async function toggleShoppingItemChecked(itemId: string): Promise<ShoppingItem[]> {
    const data = await getStoredShoppingData();
    const nextItems = data.items.map((item) => {
        if (item.id !== itemId) {
            return item;
        }

        return {
            ...item,
            isChecked: !item.isChecked,
        };
    });

    await saveStoredShoppingData({ items: nextItems });
    return nextItems;
}

export async function deleteShoppingItem(itemId: string): Promise<ShoppingItem[]> {
    const data = await getStoredShoppingData();
    const nextItems = data.items.filter((item) => item.id !== itemId);

    await saveStoredShoppingData({ items: nextItems });
    return nextItems;
}
