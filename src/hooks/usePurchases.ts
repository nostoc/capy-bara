type PurchaseResult = {
    success: boolean;
    cancelled?: boolean;
    error?: string;
};

export function usePurchases() {
    async function purchasePackage(): Promise<PurchaseResult> {
        return {
            success: false,
            error: 'RevenueCat integration is not configured yet.',
        };
    }

    async function restorePurchases(): Promise<PurchaseResult> {
        return {
            success: false,
            error: 'RevenueCat integration is not configured yet.',
        };
    }

    return { purchasePackage, restorePurchases };
}
