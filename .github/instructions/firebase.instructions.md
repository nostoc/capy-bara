---
applyTo: "src/services/**,functions/src/**"
---

# Firebase service layer instructions

## Service file pattern

Every service file follows this structure:

```typescript
// src/services/[feature].service.ts
import AsyncStorage from '@react-native-async-storage/async-storage'
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc,
         doc, query, where, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { logger } from '@/utils/logger'
import type { [Feature]Item } from '@/types/firestore.types'

// Always write local first, then queue remote
export async function add[Feature]Item(coupleId: string, data: Omit<[Feature]Item, 'id' | 'createdAt'>) {
  const item = { ...data, id: generateId(), createdAt: new Date().toISOString() }

  // 1. Local write — never skip this step
  const existing = await getLocal[Feature]Items(coupleId)
  await AsyncStorage.setItem(
    `${STORAGE_KEYS.[FEATURE]}_${coupleId}`,
    JSON.stringify([...existing, item])
  )

  // 2. Remote write — fire and forget (retry handled by sync queue)
  try {
    await addDoc(collection(db, 'couples', coupleId, '[feature]'), {
      ...data,
      createdAt: serverTimestamp(),
    })
  } catch (error) {
    logger.error('[Feature]Service.add', error)
    // Add to sync queue — do not rethrow
    await enqueueSyncOperation({ op: 'add', path: `couples/${coupleId}/[feature]`, data })
  }
}
```

## Firestore listener pattern

```typescript
export function subscribe[Feature](
  coupleId: string,
  onData: (items: [Feature]Item[]) => void,
  onError: (error: Error) => void
): () => void {
  const q = query(
    collection(db, 'couples', coupleId, '[feature]'),
    where('coupleId', '==', coupleId)   // always scope
  )

  return onSnapshot(q, 
    (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() } as [Feature]Item))
      onData(items)
      // Mirror to local cache
      AsyncStorage.setItem(`${STORAGE_KEYS.[FEATURE]}_${coupleId}`, JSON.stringify(items))
    },
    onError
  )
}
```

## Cloud Functions rules

```typescript
// functions/src/[functionName].ts
import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'

// Always validate auth
export const myFunction = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be authenticated')
  }

  const uid = context.auth.uid  // Always use this, never trust data.userId

  // Validate input
  if (!data.requiredField) {
    throw new functions.https.HttpsError('invalid-argument', 'requiredField is required')
  }

  // Business logic here
})
```

## Invite code function — do not modify without review

The `generateInviteCode` and `redeemInviteCode` Cloud Functions handle couple pairing.
These are security-sensitive. Any change requires:
1. Unit tests updated
2. Security rules reviewed
3. Expiry logic (15 min) preserved
4. Single-use enforcement (`used: true`) preserved
