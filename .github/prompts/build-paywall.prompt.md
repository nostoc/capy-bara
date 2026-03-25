# Build or update a subscription paywall screen

Generate or update a paywall / plans / upgrade screen for Capy & Bara.

## Instructions

Screen purpose: **${input:purpose: full plans page | inline upgrade prompt | post-trial paywall | founding offer}**
Feature being gated (if upgrade prompt): **${input:gatedFeature}**

## Required elements — every paywall must include ALL of these

### 1. Capy & Bara hero
Use `<CapyPaywallHero variant="default" />` at the top.
- If user is a founding member: use `variant="founding"` and skip plans — show gratitude screen
- Tone: excited, welcoming, presenting — not guarding or gatekeeping

### 2. Plan options (for full plans page)
Generate two `<PlanCard>` components:
- Monthly plan — price from RevenueCat offerings (never hardcode)
- Annual plan — marked with "Best value" badge, price shown as monthly equivalent
- Both fetched via `Purchases.getOfferings()` — display `pkg.product.priceString`

```typescript
const { current } = await Purchases.getOfferings()
const monthly = current?.monthly
const annual = current?.annual
```

### 3. Entitlements constants
Reference `src/constants/entitlements.ts`:
```typescript
export const ENTITLEMENTS = {
  PREMIUM: 'premium',
  FOUNDING_FREE: 'founding_free',
} as const

export const REVENUECAT_API_KEYS = {
  IOS: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY!,
  ANDROID: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY!,
} as const
```

### 4. Purchase handler
Use `usePurchases()` hook:
- Show loading state during purchase
- Handle `PURCHASE_CANCELLED` silently (dismiss, no error)
- On success: trigger `MASCOT_EVENTS.UPGRADE_SUCCESS` → full-screen celebration
- On error: show friendly error message (not a crash)

### 5. Restore purchases button
```typescript
const { restorePurchases } = usePurchases()
// Always visible, below plan options
<Pressable onPress={restorePurchases}>Restore purchases</Pressable>
```

### 6. Dismiss option
Always include a clear "Maybe later" or back navigation option.
Never trap the user on the paywall screen.

### 7. Founding member check
```typescript
const { hasAccess: isFoundingFree } = useEntitlement(ENTITLEMENTS.FOUNDING_FREE)
if (isFoundingFree) return <FoundingMemberScreen />  // show gratitude, not plans
```

## For inline upgrade prompts (`<UpgradePrompt>`)

Smaller component, not a full screen. Include:
- One line explaining what premium unlocks for this specific feature
- "Upgrade" button → navigate to full plans screen
- `<CapyEmptyState>` variant with excited mascot pose
- No pricing on the prompt itself — save that for the plans screen

## Supabase sync after purchase
After successful purchase, RevenueCat webhook updates `profiles.is_premium` via
`revenuecat-webhook` Edge Function. Do NOT manually update Supabase from the client.
The `useEntitlement` hook listens to `addCustomerInfoUpdateListener` for real-time updates.
