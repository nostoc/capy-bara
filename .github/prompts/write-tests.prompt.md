# Write tests for a service, hook, or component

Generate comprehensive tests for a Capy & Bara file.

## Instructions

File to test: **${input:fileToTest}**

## Test setup

- **Jest** + **@testing-library/react-native**
- Mock WatermelonDB: `jest.mock('@nozbe/watermelondb')`
- Mock Supabase: `src/__mocks__/supabase.ts`
- Mock RevenueCat: `jest.mock('react-native-purchases')`
- Mock `src/services/notifications.service.ts` where applicable
- Use `renderHook` for hooks

## Coverage requirements

### For service files
- Happy path: WatermelonDB write succeeds, sync is triggered
- Offline: Supabase sync fails, WatermelonDB write still succeeds
- Invalid input: missing required fields handled gracefully
- RLS: verify Supabase calls use authenticated client (not anon)

### For hooks
- Initial state: `isLoading=true`, `items=[]`, `error=null`
- Data load: items from WatermelonDB observer (reactive)
- Add/update/delete: optimistic update via WatermelonDB
- Sync error: local data still shown, error surfaced to UI
- Unmount: WatermelonDB observer unsubscribed

### For useEntitlement
- Has entitlement: `hasAccess=true` when entitlement in `customerInfo.entitlements.active`
- No entitlement: `hasAccess=false`
- Loading state: `isLoading=true` until `getCustomerInfo` resolves
- RevenueCat error: `hasAccess=false` (fail closed — never grant access on error)
- `addCustomerInfoUpdateListener` fires: state updates reactively
- Listener removed on unmount: no memory leak

### For usePurchases
- Successful purchase: returns `{ success: true, customerInfo }`
- Cancelled: returns `{ success: false, cancelled: true }` — no error thrown
- Network error: returns `{ success: false, error: message }`
- Restore purchases: calls `Purchases.restorePurchases()`

### For mascot hooks/components
- Correct state transitions per trigger event
- 24-hour cooldown on nudge events
- Quiet hours: notifications not scheduled between 22:00–08:00
- Entitlement check: full-screen celebration only when `hasAccess=true`

## File location
`src/__tests__/${input:fileToTest.replace('src/', '').replace('.ts', '.test.ts')}`

## Do not test
- WatermelonDB / Supabase / RevenueCat SDK internals
- Styling or visual appearance
- RevenueCat webhook processing (test that in the Edge Function separately)
