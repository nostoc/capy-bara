import { MASCOT_EVENTS, type MascotEvent } from '@/src/constants/mascotEvents';
import type { MascotState } from '@/src/hooks/useMascotState';

export type HomeMascotImageInput = {
    mascotState: MascotState;
    recentEvent?: MascotEvent | null;
};

export type EmptyMascotVariant = 'expenses' | 'chores' | 'shopping' | 'todos' | 'paired';

export type PaywallMascotVariant = 'default' | 'founding';

const MASCOT_IMAGES = {
    base: require('@/assets/images/mascots/capybara.png'),
    worried: require('@/assets/images/mascots/sad-capy.png'),
    waiting: require('@/assets/images/mascots/capy-looking-for-bara.png'),
    excited: require('@/assets/images/mascots/capy-wave-hand.png'),
    grateful: require('@/assets/images/mascots/capy-introduce.png'),
    happyBara: require('@/assets/images/mascots/happy-bara.png'),
    happyCouple: require('@/assets/images/mascots/happy-capybara-couple.png'),
    todo: require('@/assets/images/mascots/todo-capy.png'),
} as const;

export function getHomeMascotImage({ mascotState, recentEvent = null }: HomeMascotImageInput): number {
    if (
        recentEvent === MASCOT_EVENTS.ALL_CHORES_DONE ||
        recentEvent === MASCOT_EVENTS.BALANCE_SETTLED ||
        recentEvent === MASCOT_EVENTS.COUPLE_PAIRED
    ) {
        return MASCOT_IMAGES.happyCouple;
    }

    if (recentEvent === MASCOT_EVENTS.SHOPPING_TRIP_DONE) {
        return MASCOT_IMAGES.happyBara;
    }

    if (recentEvent === MASCOT_EVENTS.FIRST_ITEM_ADDED) {
        return MASCOT_IMAGES.excited;
    }

    switch (mascotState) {
        case 'celebrating':
        case 'together':
            return MASCOT_IMAGES.happyCouple;
        case 'worried':
            return MASCOT_IMAGES.worried;
        case 'waiting':
            return MASCOT_IMAGES.waiting;
        case 'excited':
            return MASCOT_IMAGES.excited;
        case 'grateful':
            return MASCOT_IMAGES.grateful;
        case 'happy':
            return MASCOT_IMAGES.happyBara;
        case 'idle':
        default:
            return MASCOT_IMAGES.base;
    }
}

export function getEmptyMascotImage(variant: EmptyMascotVariant): number {
    switch (variant) {
        case 'chores':
            return MASCOT_IMAGES.happyBara;
        case 'shopping':
            return MASCOT_IMAGES.excited;
        case 'todos':
            return MASCOT_IMAGES.todo;
        case 'paired':
            return MASCOT_IMAGES.happyCouple;
        case 'expenses':
        default:
            return MASCOT_IMAGES.base;
    }
}

export function getPaywallMascotImage(variant: PaywallMascotVariant, isFoundingMember: boolean): number {
    if (isFoundingMember || variant === 'founding') {
        return MASCOT_IMAGES.grateful;
    }

    return MASCOT_IMAGES.happyCouple;
}