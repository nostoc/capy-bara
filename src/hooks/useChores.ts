import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    addChore,
    deleteChore,
    listChores,
    toggleChoreDone,
    type ChoreItem,
} from '@/src/services/chores.service';
import {
    scheduleListClearedNotification,
    scheduleListCreatedNotification,
    scheduleListItemCompletedNotification,
} from '@/src/services/notifications.service';
import { logger } from '@/src/utils/logger';

export function useChores() {
    const [chores, setChores] = useState<ChoreItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadChores = useCallback(async () => {
        try {
            const data = await listChores();
            setChores(data);
        } catch (error) {
            logger.error('Failed to load chores', { error });
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadChores();
    }, [loadChores]);

    const createChore = useCallback(async (input: { title: string }) => {
        const created = await addChore(input);
        setChores((current) => [created, ...current]);

        void scheduleListCreatedNotification({ listType: 'chores' });
    }, []);

    const toggleDone = useCallback(async (choreId: string) => {
        const previous = chores.find((chore) => chore.id === choreId);
        const updated = await toggleChoreDone(choreId);
        const sorted = updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
        setChores(sorted);

        if (previous && !previous.isDone) {
            const pendingCount = sorted.filter((chore) => !chore.isDone).length;
            void scheduleListItemCompletedNotification({ listType: 'chores', pendingCount });

            if (pendingCount === 0) {
                void scheduleListClearedNotification({ listType: 'chores' });
            }
        }
    }, [chores]);

    const removeChore = useCallback(async (choreId: string) => {
        const updated = await deleteChore(choreId);
        setChores(updated.sort((left, right) => right.createdAt.localeCompare(left.createdAt)));
    }, []);

    const counts = useMemo(() => {
        const completed = chores.filter((chore) => chore.isDone).length;
        const pending = chores.length - completed;

        return {
            total: chores.length,
            completed,
            pending,
        };
    }, [chores]);

    return {
        chores,
        isLoading,
        counts,
        createChore,
        toggleDone,
        removeChore,
        reloadChores: loadChores,
    };
}
