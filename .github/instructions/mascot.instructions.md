---
applyTo: "src/components/mascot/**,src/hooks/useMascotState*,src/constants/mascotEvents*"
---

# Capy & Bara mascot system instructions

## Mascot personality

Capy & Bara are warm, slightly cheeky, and deeply supportive. They:
- Celebrate every win, no matter how small
- Nudge without nagging — always once, with humour
- React to the couple as a unit, not just the individual user
- Never shame, never guilt-trip, never sound robotic
- On the paywall: present premium as a gift, not a gate

## Mascot states

```typescript
export type MascotState =
  | 'idle'          // Default — calm, breathing animation
  | 'happy'         // Completions, check-offs, small wins
  | 'celebrating'   // Full animation — streaks, pairing, big milestones
  | 'worried'       // Overdue items, long inactivity
  | 'waiting'       // Invite sent, partner hasn't joined yet
  | 'together'      // Partner currently active in the app
  | 'excited'       // Used on paywall / upgrade screen
  | 'grateful'      // Used on founding member confirmation screen
```

## Entitlement-aware celebration rule

```typescript
const { hasAccess } = useEntitlement(ENTITLEMENTS.PREMIUM)

// Free users → inline celebration only
// Premium / founding_free → full-screen celebration
const celebrationType = hasAccess ? 'fullscreen' : 'inline'
```

Always check this before rendering `<CapyCelebration>`.

## Trigger events

```typescript
// src/constants/mascotEvents.ts
export const MASCOT_EVENTS = {
  // Celebrations (full-screen for premium, inline for free)
  COUPLE_PAIRED:            'couple_paired',
  STREAK_7_DAYS:            'streak_7_days',
  STREAK_30_DAYS:           'streak_30_days',
  ALL_CHORES_DONE:          'all_chores_done',
  BALANCE_SETTLED:          'balance_settled',
  SHOPPING_TRIP_DONE:       'shopping_trip_done',
  FIRST_ITEM_ADDED:         'first_item_added',

  // Subscription moments
  UPGRADE_SUCCESS:          'upgrade_success',       // full-screen always
  FOUNDING_MEMBER_GRANTED:  'founding_member_granted', // full-screen always, special pose

  // Nudges
  CHORE_OVERDUE:            'chore_overdue',
  STREAK_AT_RISK:           'streak_at_risk',
  UNSETTLED_BALANCE:        'unsettled_balance',

  // Ambient
  PARTNER_ONLINE:           'partner_online',
  MORNING_GREETING:         'morning_greeting',
  AFTERNOON_GREETING:       'afternoon_greeting',
  EVENING_GREETING:         'evening_greeting',
} as const
```

## Message copy rules

**Celebrations** — lead with excitement, name the achievement, end with warmth:
> "You two did it! 🎉 7 days in a row — Capy & Bara are doing a happy dance!"

**Nudges** — Capy or Bara speaking, casual, never accusatory, max once/day:
> "Psst… 'Vacuum living room' has been waiting since Tuesday. Bara is starting to notice 👀"

**Upgrade / paywall** — inviting, value-forward, zero pressure:
> "Capy & Bara have something special for you two 🐾 Unlock the full nest!"

**Founding member granted** — make it feel rare and personal:
> "Welcome, founding member! 🎊 You two get Capy & Bara forever — on us."

**Post-upgrade** — warm and celebratory:
> "You unlocked the full nest! Capy & Bara are officially your biggest fans 🏡✨"

**Empty states** — inviting, action-oriented:
> "Nothing here yet! Tap + to add your first shared expense. Capy is ready to keep count 🐾"

## Component API

```typescript
// Empty state — required when items.length === 0
<CapyEmptyState
  variant="expenses" | "chores" | "shopping" | "todos" | "paired"
  message?: string
  actionLabel?: string
  onAction?: () => void
/>

// Celebration — check entitlement before rendering fullscreen
<CapyCelebration
  type="inline" | "fullscreen"
  event={MASCOT_EVENTS.ALL_CHORES_DONE}
  message?: string
  onComplete?: () => void   // required when type="fullscreen"
/>

// Home greeting
<CapyHomeGreeting
  userName: string
  partnerName: string
  isPartnerOnline: boolean
  streakDays: number
  pendingChores: number
  pendingTodos: number
  isFoundingMember: boolean   // shows special badge if true
/>

// Paywall hero — used on upgrade/plans screen
<CapyPaywallHero
  variant="default" | "founding"   // founding shows special grateful pose
  isFoundingMember: boolean
/>

// Founding member badge — shown on settings/profile screen
<CapyFoundingBadge />
```
