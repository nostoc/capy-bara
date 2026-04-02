import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    scheduleListClearedNotification,
    scheduleListCreatedNotification,
    scheduleListItemCompletedNotification,
} from '@/src/services/notifications.service';
import {
    addShoppingItem,
    deleteShoppingItem,
    listShoppingItems,
    type ShoppingItem,
    toggleShoppingItemChecked,
} from '@/src/services/shopping.service';
import { logger } from '@/src/utils/logger';

export function useShopping() {
    const [items, setItems] = useState<ShoppingItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadItems = useCallback(async () => {
        try {
            const data = await listShoppingItems();
            setItems(data);
        } catch (error) {
            logger.error('Failed to load shopping items', { error });
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadItems();
    }, [loadItems]);

    const createItem = useCallback(async (input: { title: string }) => {
        const created = await addShoppingItem(input);
        setItems((current) => [created, ...current]);

        void scheduleListCreatedNotification({ listType: 'shopping' });
    }, []);

    const toggleChecked = useCallback(async (itemId: string) => {
        const previous = items.find((item) => item.id === itemId);
        const updated = await toggleShoppingItemChecked(itemId);
        const sorted = updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
        setItems(sorted);

        if (previous && !previous.isChecked) {
            const pendingCount = sorted.filter((item) => !item.isChecked).length;
            void scheduleListItemCompletedNotification({ listType: 'shopping', pendingCount });

            if (pendingCount === 0) {
                void scheduleListClearedNotification({ listType: 'shopping' });
            }
        }
    }, [items]);

    const removeItem = useCallback(async (itemId: string) => {
        const updated = await deleteShoppingItem(itemId);
        setItems(updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt)));
    }, []);

    const counts = useMemo(() => {
        const checked = items.filter((item) => item.isChecked).length;
        const pending = items.length - checked;

        return {
            total: items.length,
            checked,
            pending,
        };
    }, [items]);

    return {
        items,
        isLoading,
        counts,
        createItem,
        toggleChecked,
        removeItem,
        reloadItems: loadItems,
    };
}
