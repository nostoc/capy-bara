# Code review — Capy & Bara standards

Review the selected code against project standards.

## Checklist

### Architecture
- [ ] WatermelonDB write happens BEFORE any Supabase operation — never skipped
- [ ] No Supabase SDK calls directly in components — all via service layer
- [ ] WatermelonDB observers unsubscribed in `useEffect` cleanup
- [ ] Supabase Realtime channels removed with `supabase.removeChannel()` on unmount
- [ ] No sensitive data in AsyncStorage — session tokens use `expo-secure-store`
- [ ] `service_role` key never referenced in `src/` — Edge Functions only

### Subscription / entitlements
- [ ] Premium features gated with `useEntitlement(ENTITLEMENTS.PREMIUM)` — not inline checks
- [ ] No RevenueCat product IDs hardcoded — fetched from offerings API
- [ ] Every paywall includes "Restore purchases" button
- [ ] Every paywall includes dismiss / "Maybe later" option
- [ ] `PURCHASE_CANCELLED` handled gracefully — no error state shown to user
- [ ] Post-purchase Supabase update done via webhook — NOT from client directly
- [ ] Founding member check (`is_founding_member`) skips paywall and shows gratitude screen

### TypeScript
- [ ] No `any` types
- [ ] All props have explicit interfaces
- [ ] All async functions have return type annotations
- [ ] Supabase table types from `src/types/supabase.types.ts` (auto-generated)
- [ ] WatermelonDB model types from `src/types/database.types.ts`

### Mascot
- [ ] Empty states use `<CapyEmptyState>` — no plain text fallbacks
- [ ] New user achievements trigger appropriate mascot event
- [ ] Celebration type (`inline` vs `fullscreen`) gated by `useEntitlement`
- [ ] Paywall mascot uses `<CapyPaywallHero>` — never a generic image
- [ ] Notification copy follows mascot tone (warm, cheeky, never robotic)
- [ ] No hardcoded mascot message strings in components — via constants

### React Native
- [ ] No inline style objects in JSX — `StyleSheet.create()` only
- [ ] No hardcoded colors/spacing — via constants
- [ ] `<Pressable>` not `<TouchableOpacity>`
- [ ] Lists use `FlatList` or `FlashList` — not `ScrollView` + `map()`
- [ ] Accessibility labels on all interactive elements
- [ ] No `console.log` — use `logger` utility

### Notifications
- [ ] Quiet hours respected (22:00–08:00 local time)
- [ ] Nudge cooldown in place (24h minimum between same nudge type)
- [ ] Expo push tokens stored in Supabase `profiles.push_token`
- [ ] Partner notifications sent via Edge Function — not from client

## Output format
For each issue:
- **File**: path
- **Line**: approximate line number
- **Issue**: what's wrong
- **Fix**: concrete suggestion
