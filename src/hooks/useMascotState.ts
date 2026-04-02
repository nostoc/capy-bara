import { useMemo } from 'react';

import { MASCOT_EVENTS, type MascotEvent } from '@/src/constants/mascotEvents';

export type MascotState =
    | 'idle'
    | 'happy'
    | 'celebrating'
    | 'worried'
    | 'waiting'
    | 'together'
    | 'excited'
    | 'grateful';

type UseMascotStateInput = {
    isPartnerOnline?: boolean;
    pendingItems?: number;
    hasCelebration?: boolean;
    isPaired?: boolean;
    completedItems?: number;
    recentEvent?: MascotEvent | null;
};

export function useMascotState(input: UseMascotStateInput): MascotState {
    return useMemo(() => {
        const pendingItems = input.pendingItems ?? 0;
        const completedItems = input.completedItems ?? 0;
        const recentEvent = input.recentEvent ?? null;

        if (recentEvent === MASCOT_EVENTS.FOUNDING_MEMBER_GRANTED) {
            return 'grateful';
        }

        if (recentEvent === MASCOT_EVENTS.COUPLE_PAIRED || recentEvent === MASCOT_EVENTS.FIRST_ITEM_ADDED) {
            return 'excited';
        }

        if (
            recentEvent === MASCOT_EVENTS.ALL_CHORES_DONE ||
            recentEvent === MASCOT_EVENTS.SHOPPING_TRIP_DONE ||
            recentEvent === MASCOT_EVENTS.BALANCE_SETTLED
        ) {
            return 'celebrating';
        }

        if (input.hasCelebration || completedItems >= 4) {
            return 'celebrating';
        }

        if (input.isPartnerOnline && input.isPaired) {
            return 'together';
        }

        if (pendingItems >= 8) {
            return 'worried';
        }

        if (pendingItems === 0) {
            return 'happy';
        }

        if (pendingItems <= 2) {
            return 'waiting';
        }

        return 'idle';
    }, [input.completedItems, input.hasCelebration, input.isPaired, input.isPartnerOnline, input.pendingItems, input.recentEvent]);
}
