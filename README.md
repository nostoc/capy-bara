# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Supabase Setup (Onboarding Analytics + Invite Pairing)

### 1. Configure client env vars

Create a local `.env` file from `.env.example` and fill values from your Supabase project:

```bash
cp .env.example .env
```

Required client env vars:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

These are read by [src/services/supabase.ts](src/services/supabase.ts).

### 2. Install and link Supabase CLI

```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>
```

### 3. Apply migrations

This project includes:

- [supabase/migrations/20260402_000001_onboarding_analytics_and_invite_codes.sql](supabase/migrations/20260402_000001_onboarding_analytics_and_invite_codes.sql)
- [supabase/migrations/20260402_000002_profiles_and_invite_hardening.sql](supabase/migrations/20260402_000002_profiles_and_invite_hardening.sql)

Apply them:

```bash
supabase db push
```

### 4. Configure Edge Function secrets

Set required secrets in Supabase:

```bash
supabase secrets set SUPABASE_URL=https://<your-project-ref>.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

Local function env template is in [supabase/functions/.env.example](supabase/functions/.env.example).

### 5. Deploy invite functions

```bash
supabase functions deploy generate-invite-code
supabase functions deploy redeem-invite-code
```

### 6. Verify rollout

1. Sign in two test users.
2. On user A, generate invite code in onboarding.
3. On user B, redeem invite code.
4. Confirm both users now share `profiles.couple_id`.
5. Confirm rows are written to `onboarding_events`.

## Notes

- If client env vars are missing, app logic gracefully falls back to local-only onboarding behavior.
- Invite codes are 6 digits, expire in 15 minutes, and are single-use.
