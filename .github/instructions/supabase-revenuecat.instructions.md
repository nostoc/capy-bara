---
applyTo: "src/services/**,src/hooks/usePurchases*,src/hooks/useEntitlement*,supabase/functions/**"
---

# Supabase + RevenueCat service layer instructions

---

## Supabase service pattern

```typescript
// src/services/[feature].service.ts
import { supabase } from './supabase'
import { database } from '@/database'
import { logger } from '@/utils/logger'
import type { [Feature]Item } from '@/types/database.types'

// Always write WatermelonDB first — never skip
export async function add[Feature]Item(data: Omit<[Feature]Item, 'id' | 'createdAt'>) {
  // 1. Local write via WatermelonDB
  await database.write(async () => {
    await database.get<[Feature]Model>('[collection]').create(record => {
      record.title = data.title
      record.coupleId = data.coupleId
      // ... map all fields
    })
  })
  // WatermelonDB sync engine handles the Supabase push in background
  // Do NOT manually call supabase.from() here — let sync handle it
}
```

## WatermelonDB sync service

```typescript
// src/services/sync.service.ts
import { synchronize } from '@nozbe/watermelondb/sync'
import { database } from '@/database'
import { supabase } from './supabase'

export async function syncDatabase(coupleId: string) {
  await synchronize({
    database,
    pullChanges: async ({ lastPulledAt }) => {
      const { data, error } = await supabase
        .rpc('pull_changes', { last_pulled_at: lastPulledAt, couple_id: coupleId })
      if (error) throw error
      return { changes: data.changes, timestamp: data.timestamp }
    },
    pushChanges: async ({ changes }) => {
      const { error } = await supabase
        .rpc('push_changes', { changes, couple_id: coupleId })
      if (error) throw error
    },
  })
}
```

## Supabase Realtime presence

```typescript
// Partner online status — use presence channels
const channel = supabase.channel(`presence:${coupleId}`)
  .on('presence', { event: 'sync' }, () => {
    const state = channel.presenceState()
    // update partner online indicator
  })
  .subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      await channel.track({ userId, lastSeen: new Date().toISOString() })
    }
  })

// Always unsubscribe on unmount
return () => { supabase.removeChannel(channel) }
```

## Edge Function pattern

```typescript
// supabase/functions/[function-name]/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  // Always verify auth
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return new Response('Unauthorized', { status: 401 })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!  // service role — Edge Functions only
  )

  // Get authenticated user — never trust request body for userId
  const { data: { user }, error } = await supabase.auth.getUser(
    authHeader.replace('Bearer ', '')
  )
  if (error || !user) return new Response('Unauthorized', { status: 401 })

  // Business logic here using user.id
})
```

## Invite code functions — do not modify without review

`generate-invite-code` and `redeem-invite-code` are security-sensitive.
Any change requires: unit tests updated, expiry logic (15 min) preserved,
single-use enforcement (`used_at` timestamp) preserved, RLS rules reviewed.

---

## RevenueCat service pattern

```typescript
// src/services/revenuecat.service.ts
import Purchases, { LOG_LEVEL } from 'react-native-purchases'
import { Platform } from 'react-native'
import { REVENUECAT_API_KEYS } from '@/constants/entitlements'

export function initRevenueCat(userId: string) {
  Purchases.configure({
    apiKey: Platform.OS === 'ios'
      ? REVENUECAT_API_KEYS.IOS
      : REVENUECAT_API_KEYS.ANDROID,
    appUserID: userId,   // Always link to Supabase user.id
  })
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG)
}
```

## useEntitlement hook pattern

```typescript
// src/hooks/useEntitlement.ts
import { useEffect, useState } from 'react'
import Purchases, { CustomerInfo } from 'react-native-purchases'

export function useEntitlement(entitlementId: string) {
  const [hasAccess, setHasAccess] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function check() {
      try {
        const info: CustomerInfo = await Purchases.getCustomerInfo()
        setHasAccess(entitlementId in info.entitlements.active)
      } catch {
        setHasAccess(false)
      } finally {
        setIsLoading(false)
      }
    }
    check()

    const listener = Purchases.addCustomerInfoUpdateListener((info) => {
      setHasAccess(entitlementId in info.entitlements.active)
    })
    return () => listener.remove()
  }, [entitlementId])

  return { hasAccess, isLoading }
}
```

## usePurchases hook pattern

```typescript
// src/hooks/usePurchases.ts
import Purchases, { PurchasesError, PURCHASES_ERROR_CODE } from 'react-native-purchases'

export function usePurchases() {
  async function purchasePackage(pkg: PurchasesPackage) {
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg)
      return { success: true, customerInfo }
    } catch (error) {
      const purchasesError = error as PurchasesError
      // PURCHASE_CANCELLED is not an error — user just backed out
      if (purchasesError.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED) {
        return { success: false, cancelled: true }
      }
      return { success: false, error: purchasesError.message }
    }
  }

  async function restorePurchases() {
    const customerInfo = await Purchases.restorePurchases()
    return customerInfo
  }

  return { purchasePackage, restorePurchases }
}
```

## RevenueCat webhook Edge Function

```typescript
// supabase/functions/revenuecat-webhook/index.ts
// Receives RevenueCat events and keeps Supabase profiles in sync

// Verify webhook signature using REVENUECAT_WEBHOOK_SECRET
// On INITIAL_PURCHASE or RENEWAL → set profiles.is_premium = true
// On CANCELLATION or EXPIRATION → set profiles.is_premium = false
// On NON_SUBSCRIPTION_PURCHASE (lifetime) → set profiles.is_premium = true permanently
```
