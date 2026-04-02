# Phase 2 Local DB Setup Runbook

## What changed in code

- Added WatermelonDB schema and model scaffolding for expenses, chores, shopping_items, and todos.
- Added a one-time migration that imports existing SecureStore list data into local DB.
- Wired migration bootstrap at app startup (non-blocking and safe fallback).

## What you need to do on your machine

1. Install JavaScript dependencies (if not already installed):
   npm install

2. Create a native development build (WatermelonDB needs native modules):
   npx expo run:android

   If you are testing on iOS:
   npx expo run:ios

3. Start Metro with cache clear:
   npm run start -- --clear

4. Launch app in the dev build and open onboarding/tabs once.

5. Verify migration log in Metro:
   - Look for: "Local DB migration bootstrapped"
   - If running in unsupported runtime, you will see a warning and app will continue on SecureStore.

## Important notes

- Expo Go is not reliable for WatermelonDB native runtime. Use a dev build.
- Current feature screens still read from SecureStore services for safety.
- This phase prepares the DB and migration path before switching read/write services.

## Next step after this runbook

- Replace expenses/chores/shopping/todos services with WatermelonDB-backed repositories while keeping hook APIs unchanged.
- Then connect sync pull/push merges into local DB writes.
