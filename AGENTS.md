# AGENTS.md — Capy & Bara App

This file provides AI coding agents (GitHub Copilot, Cursor, Windsurf, etc.) with full
context about this repository. It mirrors `.github/copilot-instructions.md` and extends
it with agent-specific workflow guidance.

---

## What this project is

**Capy & Bara** is a React Native couples companion app. Two partners link accounts via a
6-digit invite code and share: expenses, chores, shopping lists, and to-dos. The app has
a capybara mascot duo (Capy & Bara) that reacts to everything the user does.

**Backend**: Supabase (Postgres + Auth + Realtime + Edge Functions)
**Offline sync**: WatermelonDB (SQLite on device) ↔ Supabase via sync protocol
**Subscriptions**: RevenueCat — founding free tier + premium monthly/annual

---

## Before writing any code — always check these first

1. `src/types/database.types.ts` — WatermelonDB model types (auto-generated + extended)
2. `src/types/supabase.types.ts` — Supabase table types (auto-generated via CLI)
3. `src/constants/entitlements.ts` — RevenueCat entitlement + offering IDs
4. `src/constants/mascotEvents.ts` — all mascot trigger event names
5. `src/constants/colors.ts` — never hardcode hex values
6. `src/services/` — check if a service already exists before writing Firebase/DB logic

---

## Critical patterns agents must follow

### 1. Two-step data write (always)
```
Step 1 → Write to WatermelonDB (immediate, optimistic UI)
Step 2 → WatermelonDB sync engine pushes to Supabase (background)
```
Never await a Supabase write before updating the UI. Never skip WatermelonDB.

### 2. Entitlement check (always, everywhere)
```typescript
// CORRECT
const { hasAccess } = useEntitlement(ENTITLEMENTS.PREMIUM)
if (!hasAccess) return <UpgradePrompt />

// WRONG — never do this
const { data } = await supabase.from('profiles').select('is_premium')
if (!data.is_premium) return <UpgradePrompt />
```

### 3. Mascot in empty states (always)
```typescript
// CORRECT
if (items.length === 0) return <CapyEmptyState variant="expenses" />

// WRONG — never do this
if (items.length === 0) return <Text>No expenses yet</Text>
```

### 4. New screen template
```typescript
// src/screens/[feature]/[Feature]Screen.tsx
import React from 'react'
import { View, StyleSheet } from 'react-native'
import { CapyEmptyState } from '@/components/mascot/CapyEmptyState'
import { use[Feature] } from '@/hooks/use[Feature]'
import { useEntitlement } from '@/hooks/useEntitlement'
import { ENTITLEMENTS } from '@/constants/entitlements'

export default function [Feature]Screen() {
  const { items, isLoading } = use[Feature]()
  const { hasAccess } = useEntitlement(ENTITLEMENTS.PREMIUM) // only if screen has premium features

  if (!isLoading && items.length === 0) {
    return <CapyEmptyState variant="[feature]" />
  }

  return (
    <View style={styles.container}>
      {/* screen content */}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5EE' }
})
```

### 5. RevenueCat paywall — required elements
Every paywall/upgrade screen must include:
- Capy & Bara in excited/welcoming pose (use `<CapyPaywallHero />`)
- Monthly plan option
- Annual plan option (marked as recommended / best value)
- Founding free badge if `is_founding_member` (already has access — show gratitude screen)
- "Restore purchases" button — always visible
- Clear dismiss / "Maybe later" option — never trap the user

---

## Key file locations

| Purpose | Path |
|---|---|
| Supabase client | `src/services/supabase.ts` |
| RevenueCat service | `src/services/revenuecat.service.ts` |
| Entitlement hook | `src/hooks/useEntitlement.ts` |
| Purchase hook | `src/hooks/usePurchases.ts` |
| RC init hook | `src/hooks/usePurchasesInit.ts` |
| Sync service | `src/services/sync.service.ts` |
| WatermelonDB schema | `src/database/schema.ts` |
| WatermelonDB models | `src/database/models/` |
| Supabase types | `src/types/supabase.types.ts` |
| Entitlement constants | `src/constants/entitlements.ts` |
| Mascot event names | `src/constants/mascotEvents.ts` |
| Color tokens | `src/constants/colors.ts` |
| Notification service | `src/services/notifications.service.ts` |
| Edge Functions | `supabase/functions/` |

---

## Edge Function locations

| Function | Purpose |
|---|---|
| `generate-invite-code` | Creates 6-digit code, stores in Supabase with 15min expiry |
| `redeem-invite-code` | Validates code, links two users under same `couple_id` |
| `send-push-notification` | Sends to partner via APNs/FCM using stored Expo push token |
| `revenuecat-webhook` | Receives RC events, updates `profiles.is_premium` in Supabase |
| `grant-founding-member` | Calls RC REST API to grant `founding_free` entitlement + sets `is_founding_member` |

---

## Environment variables

```
# Client-safe (prefix EXPO_PUBLIC_ required for Expo)
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
EXPO_PUBLIC_REVENUECAT_IOS_API_KEY=
EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY=

# Server-only (Edge Functions — never in client code)
SUPABASE_SERVICE_ROLE_KEY=
REVENUECAT_SECRET_API_KEY=
REVENUECAT_WEBHOOK_SECRET=
```

Schema documented in `.env.example`. Never commit `.env`.
