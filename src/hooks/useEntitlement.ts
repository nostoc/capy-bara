import { useMemo } from 'react';

import { ENTITLEMENTS } from '@/src/constants/entitlements';

const ENABLE_PREMIUM_DEV_OVERRIDE = false;

export function useEntitlement(entitlementId: string) {
    const hasAccess = useMemo(() => {
        if (ENABLE_PREMIUM_DEV_OVERRIDE) {
            return true;
        }

        return entitlementId === ENTITLEMENTS.FOUNDING_FREE ? false : false;
    }, [entitlementId]);

    return { hasAccess, isLoading: false };
}
