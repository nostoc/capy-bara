# Generate / update Firestore security rules

Review and update `firestore.rules` for the Capy & Bara data model.

## Current data model

```
couples/{coupleId}/
  expenses/{expenseId}
  chores/{choreId}
  shoppingList/{itemId}
  todos/{todoId}
  metadata          ← single document

users/{userId}      ← profile + push token

inviteCodes/{code}  ← server-side only
```

## Security requirements to enforce

### couples/{coupleId}/** 
- Read: allowed only if `request.auth.uid` is in `resource.data.memberIds` OR
  the user document at `users/{uid}.coupleId == coupleId`
- Write: same condition — user must be a member of this couple
- Delete: not allowed from client — only via Cloud Functions

### users/{userId}
- Read: allowed if `request.auth.uid == userId`
- Write: allowed if `request.auth.uid == userId`
- Fields: only `name`, `avatar`, `pushToken`, `notifPrefs` can be updated by client
  — `coupleId` is set only by Cloud Functions

### inviteCodes/{code}
- Read: **denied for all clients** — only Cloud Functions can read
- Write: **denied for all clients** — only Cloud Functions can write

## Output
Generate complete `firestore.rules` content.
Include comments explaining each rule.
Use helper functions for the membership check to avoid repetition.
Test the rules against these scenarios:
1. User reads their couple's expenses ✅
2. User reads another couple's expenses ❌
3. User updates their own profile ✅
4. User updates another user's profile ❌
5. User reads an invite code ❌
6. User writes an invite code ❌
