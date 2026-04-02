import { useCallback, useEffect, useState } from 'react';

import { getOnboardingCompleted, setOnboardingCompleted } from '@/src/services/onboarding.service';

export function useOnboardingStatus() {
    const [isLoading, setIsLoading] = useState(true);
    const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

    useEffect(() => {
        let isMounted = true;

        async function loadStatus() {
            const completed = await getOnboardingCompleted();
            if (isMounted) {
                setHasCompletedOnboarding(completed);
                setIsLoading(false);
            }
        }

        loadStatus();

        return () => {
            isMounted = false;
        };
    }, []);

    const completeOnboarding = useCallback(async () => {
        await setOnboardingCompleted(true);
        setHasCompletedOnboarding(true);
    }, []);

    return {
        hasCompletedOnboarding,
        isLoading,
        completeOnboarding,
    };
}
