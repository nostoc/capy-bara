# Generate / audit Supabase Row Level Security policies

Review and generate RLS policies for the Capy & Bara Supabase schema.

## Database schema

```sql
-- Core tables
profiles          (id, couple_id, name, avatar, push_token, is_premium, is_founding_member)
couples           (id, created_at, invite_code, invite_expires_at, invite_used_at)
expenses          (id, couple_id, title, amount, paid_by, split_type, category, settled, created_at, updated_at, is_deleted)
chores            (id, couple_id, title, assigned_to, frequency, due_date, completed, streak, created_at, updated_at, is_deleted)
shopping_items    (id, couple_id, text, checked, added_by, quantity, created_at, updated_at, is_deleted)
todos             (id, couple_id, text, completed, assigned_to, due_date, pinned, created_at, updated_at, is_deleted)
notification_events (id, couple_id, type, triggered_by, payload, sent_at, created_at)

-- Server-only tables (no client RLS — Edge Functions only)
invite_codes      (code, couple_id, created_by, expires_at, used_at)
```

## RLS requirements

### profiles
- SELECT: `auth.uid() = id` — users read only their own profile
- UPDATE: `auth.uid() = id` — users update only their own profile
- Fields `is_premium`, `is_founding_member`, `couple_id`: updated by service role only (Edge Functions)
- INSERT: allowed on signup (`auth.uid() = id`)

### couples
- SELECT: user's `profiles.couple_id = couples.id`
- INSERT: authenticated users can create a couple (they become the first member)
- UPDATE: service role only (couple linking done via Edge Function)
- DELETE: service role only

### expenses / chores / shopping_items / todos
- SELECT: `couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())`
- INSERT: same couple_id check + `couple_id` must equal user's couple_id
- UPDATE: same couple_id check
- DELETE: not allowed from client — use `is_deleted = true` (soft delete)

### notification_events
- INSERT: authenticated users can insert for their own couple_id
- SELECT: service role only (Edge Function reads these)
- UPDATE/DELETE: service role only

### invite_codes
- ALL operations: service role only — no client access whatsoever

## Output
Generate complete SQL for all RLS policies.
Use helper functions to avoid repeating the `couple_id` lookup.
Include `CREATE POLICY` statements with descriptive names.
Add comments explaining each policy.

## Test scenarios to cover
1. User reads their couple's expenses ✅
2. User reads another couple's expenses ❌
3. User inserts expense with correct couple_id ✅
4. User inserts expense with a different couple_id ❌
5. User hard-deletes a todo ❌ (soft delete only)
6. User reads invite_codes table ❌
7. User updates their own profile name ✅
8. User updates another user's profile ❌
9. User updates `is_premium` on their own profile (client) ❌ (service role only)
10. Service role updates `is_premium` via Edge Function ✅
