# Add a new notification

Add a push notification to the Capy & Bara notification system.

## Instructions

Purpose: **${input:purpose}**
Trigger type: **${input:triggerType: scheduled | action-based | realtime}**
Trigger condition: **${input:triggerCondition}**
Recipient: **${input:recipient: user | partner | both}**
Requires premium? **${input:requiresPremium: yes | no}**

## What to generate

### 1. Notification function
`src/services/notifications.service.ts`:
```typescript
export async function schedule${input:notificationName}Notification(params) { ... }
```

### 2. Notification content
Title: < 50 chars, personalised where possible
Body: warm, specific, actionable — mascot tone guide applies
Max 1–2 emoji at end of body

### 3. Quiet hours check
```typescript
import { isQuietHours } from '@/utils/time'
if (isQuietHours()) return  // skip 22:00–08:00 local
```

### 4. Cooldown check (nudge types)
```typescript
const lastSent = await getNotificationCooldown('${input:notificationKey}')
if (lastSent && Date.now() - lastSent < 24 * 60 * 60 * 1000) return
await setNotificationCooldown('${input:notificationKey}')
```

### 5. For partner notifications (realtime / action-based)
The client does NOT send push notifications to partner directly.
Instead, write to Supabase which triggers the Edge Function:

```typescript
// Client side — just write the event to Supabase
await database.write(async () => {
  await database.get('notification_events').create(record => {
    record.type = '${input:notificationKey}'
    record.coupleId = coupleId
    record.triggeredBy = userId
    record.payload = JSON.stringify(params)
  })
})
// The send-push-notification Edge Function handles delivery
```

### 6. Supabase Edge Function handler (if partner notification)
`supabase/functions/send-push-notification/index.ts`:
- Listen for new rows in `notification_events` via Supabase webhook
- Look up partner's `profiles.push_token`
- Call Expo Push API: `https://exp.host/--/api/v2/push/send`
- Never use FCM/APNs directly — use Expo's push service as the abstraction layer

### 7. Entitlement check (if requiresPremium = yes)
Only schedule / send if recipient has `premium` or `founding_free` entitlement.
Check `profiles.is_premium` in the Edge Function — not on client.

## Tone examples to match

Chore overdue:
> **Title**: "Bara noticed something 👀"
> **Body**: "'Take out trash' was due yesterday. The nest needs you!"

Partner added expense:
> **Title**: "New expense added 💸"
> **Body**: "Mia just logged 'Groceries – $47.50'. You owe $23.75"

Weekly recap:
> **Title**: "Your week with Capy & Bara 🐾"
> **Body**: "6 chores, $182 tracked, 4 todos. You two are crushing it!"

Streak at risk:
> **Title**: "Don't break the streak! 🔥"
> **Body**: "Capy hasn't seen you today. Check in to keep your 5-day run going."
