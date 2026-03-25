# Add a Capy & Bara mascot trigger

Add a new mascot interaction event end-to-end.

## Instructions

Trigger description: **${input:triggerDescription}**
Fires when: **${input:triggerCondition}**
Response type: **${input:responseType: inline celebration | fullscreen celebration | nudge notification | ambient indicator}**
Requires premium for full experience? **${input:premiumUpgrade: yes | no}**
Message to show: **${input:message}**

## What to generate

### 1. Event constant
`src/constants/mascotEvents.ts`:
```typescript
${input:eventKey}: '${input:eventValue}'
```

### 2. Trigger call
In `${input:triggerFile}`:
```typescript
triggerMascotEvent(MASCOT_EVENTS.${input:eventKey})
```

### 3. useMascotState handler
`src/hooks/useMascotState.ts` — handle the new event:
- Set mascot state (`happy` / `celebrating` / `worried`)
- Set message copy
- Set duration before returning to `idle`

### 4. Entitlement-aware celebration (if applicable)
If `premiumUpgrade = yes`:
```typescript
const { hasAccess } = useEntitlement(ENTITLEMENTS.PREMIUM)
const type = hasAccess ? 'fullscreen' : 'inline'
return <CapyCelebration type={type} event={MASCOT_EVENTS.${input:eventKey}} />
```

### 5. Notification trigger (if nudge type)
`src/services/notifications.service.ts`:
- Follow mascot tone guide in `mascot.instructions.md`
- Respect quiet hours (22:00–08:00 local)
- 24-hour cooldown to prevent repeat nudges
- Send via Supabase Edge Function `send-push-notification` for partner notifications

### 6. Shareable card (if milestone)
`src/components/mascot/CapyShareCard.tsx` using `expo-sharing`:
- Capy & Bara with achievement text
- Branded with app name
- This is a premium feature — check `useEntitlement` before showing share option

## Copy guidelines
Refer to tone rules in `.github/instructions/mascot.instructions.md`.
Warm, slightly cheeky, never robotic, never guilt-trippy.
