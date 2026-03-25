---
applyTo: "src/components/**,src/screens/**"
---

# Component and screen instructions

## Styling rules

- Use `StyleSheet.create()` — no inline style objects in JSX
- Colors from `COLORS` in `@/constants/colors` — never hardcode hex values
- Spacing from `SPACING` in `@/constants/spacing`
- Border radius from `RADIUS` in `@/constants/radius`
- Font styles from `TYPOGRAPHY` in `@/constants/typography`

## Component structure

```typescript
// Imports: React → RN → third-party → internal (alphabetical within group)
import React, { useState, useCallback } from 'react'
import { View, Text, Pressable, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'

import { COLORS, SPACING, TYPOGRAPHY } from '@/constants'
import { useEntitlement } from '@/hooks/useEntitlement'
import { ENTITLEMENTS } from '@/constants/entitlements'
import type { MyComponentProps } from './MyComponent.types'

export function MyComponent({ prop1, prop2 }: MyComponentProps) {
  // 1. hooks
  // 2. derived state / memos
  // 3. handlers
  // 4. render
}

const styles = StyleSheet.create({ ... })
```

## Subscription-gated component pattern

For any UI that requires `premium` or `founding_free`:

```typescript
import { useEntitlement } from '@/hooks/useEntitlement'
import { ENTITLEMENTS } from '@/constants/entitlements'
import { UpgradePrompt } from '@/components/paywall/UpgradePrompt'

export function PremiumFeature() {
  const { hasAccess, isLoading } = useEntitlement(ENTITLEMENTS.PREMIUM)

  if (isLoading) return <SkeletonLoader />
  if (!hasAccess) return <UpgradePrompt feature="expense_charts" />

  return <ActualPremiumContent />
}
```

Never render premium content and hide it with `display: none` — always gate with `useEntitlement`.

## Paywall component rules

Components in `src/components/paywall/`:
- Must always include a "Restore purchases" button
- Must always include a dismiss / "Maybe later" option
- Must use `<CapyPaywallHero />` at the top
- Must show both monthly and annual options with annual marked as recommended
- If user is `is_founding_member`, show `<CapyFoundingBadge />` instead of plans
- Tone: warm and exciting — never pushy, never "your trial ends soon"-style pressure

## Mascot component rules

Components in `src/components/mascot/`:
- Accept a `size` prop: `'sm' | 'md' | 'lg' | 'full'`
- Accept optional `onPress` for interactive mascot moments
- Use Lottie for animated states, static PNG for non-animated
- Never hardcode animation duration — use `MASCOT_ANIMATION` constants
- `<CapyCelebration>` must call `onComplete` callback when animation ends
- `<CapyCelebration type="fullscreen">` only rendered when entitlement check passes

## Pressable over TouchableOpacity

```typescript
<Pressable style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
```

## Accessibility

Every interactive element must have:
- `accessibilityLabel`
- `accessibilityHint`
- `accessibilityRole` where applicable

Paywall screens additionally need `accessibilityLiveRegion="polite"` on price elements
since they load async from RevenueCat.
