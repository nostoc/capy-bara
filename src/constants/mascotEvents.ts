export const MASCOT_EVENTS = {
    COUPLE_PAIRED: 'couple_paired',
    STREAK_7_DAYS: 'streak_7_days',
    STREAK_30_DAYS: 'streak_30_days',
    ALL_CHORES_DONE: 'all_chores_done',
    BALANCE_SETTLED: 'balance_settled',
    SHOPPING_TRIP_DONE: 'shopping_trip_done',
    FIRST_ITEM_ADDED: 'first_item_added',
    UPGRADE_SUCCESS: 'upgrade_success',
    FOUNDING_MEMBER_GRANTED: 'founding_member_granted',
    CHORE_OVERDUE: 'chore_overdue',
    STREAK_AT_RISK: 'streak_at_risk',
    UNSETTLED_BALANCE: 'unsettled_balance',
    PARTNER_ONLINE: 'partner_online',
    MORNING_GREETING: 'morning_greeting',
    AFTERNOON_GREETING: 'afternoon_greeting',
    EVENING_GREETING: 'evening_greeting',
} as const;

export type MascotEvent = (typeof MASCOT_EVENTS)[keyof typeof MASCOT_EVENTS];
