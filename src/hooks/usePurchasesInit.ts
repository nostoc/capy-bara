import { useEffect } from 'react';

import { logger } from '@/src/utils/logger';

export function usePurchasesInit(userId?: string): void {
    useEffect(() => {
        if (!userId) {
            logger.info('RevenueCat init deferred: missing user id');
            return;
        }

        logger.info('RevenueCat init placeholder', { userId });
    }, [userId]);
}
