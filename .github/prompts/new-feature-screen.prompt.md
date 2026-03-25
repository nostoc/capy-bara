# New feature screen scaffold

Generate a complete feature screen for the Capy & Bara app.

## Instructions

Feature name: **${input:featureName}**
Supabase table name: **${input:tableName}**
WatermelonDB model name: **${input:modelName}** (e.g. `Expense`, `Chore`)
Requires premium entitlement? **${input:requiresPremium: yes | no}**

## Files to generate

### 1. WatermelonDB model
`src/database/models/${input:modelName}.ts`
- Extend `Model` from `@nozbe/watermelondb`
- Fields: `title`, `couple_id`, `created_at`, `updated_at`, `is_deleted`
- Add feature-specific fields
- Export TypeScript interface matching the model

### 2. Schema update
`src/database/schema.ts` — add table definition for `${input:tableName}`
Include `created_at`, `updated_at`, `is_deleted` on every table.

### 3. Service layer
`src/services/${input:tableName}.service.ts`
- `add${input:modelName}(data)` — writes to WatermelonDB only (sync handles Supabase)
- `update${input:modelName}(id, updates)` — WatermelonDB write
- `delete${input:modelName}(id)` — soft delete (`is_deleted = true`)
- WatermelonDB observer for reactive list

### 4. Custom hook
`src/hooks/use${input:featureName}.ts`
- Observes WatermelonDB collection (reactive, auto-updates)
- Triggers sync on mount
- Exposes: `items`, `isLoading`, `error`, `add`, `update`, `remove`

### 5. Screen component
`src/screens/${input:tableName}/${input:featureName}Screen.tsx`
- If `requiresPremium = yes`: check `useEntitlement(ENTITLEMENTS.PREMIUM)` first
- Loading state
- Empty state: `<CapyEmptyState variant="${input:tableName}" />`
- FlatList for item rendering
- FAB or header button to add item
- Pull-to-refresh triggering sync

### 6. Add item bottom sheet
`src/screens/${input:tableName}/Add${input:modelName}Sheet.tsx`
- `@gorhom/bottom-sheet`
- Form validation before save
- Inline Capy celebration on success (check entitlement for full-screen vs inline)

### 7. Supabase migration
`supabase/migrations/[timestamp]_create_${input:tableName}.sql`
- Create table with RLS enabled
- Policy: user can read/write only rows matching their `couple_id`
- Include `created_at`, `updated_at`, `is_deleted` columns
- Add to WatermelonDB sync RPC functions (`pull_changes`, `push_changes`)

### 8. Mascot empty state copy
Add `${input:tableName}` variant to `<CapyEmptyState>` variant map.
Follow mascot copy guidelines in `mascot.instructions.md`.

## Constraints
- Follow all rules in `.github/copilot-instructions.md`
- WatermelonDB writes only in service layer — never direct DB calls in components
- Supabase RLS handles security — no manual `couple_id` filtering in queries
- TypeScript strict — no `any`
- Mascot in empty state — no exceptions
- If premium-gated: use `useEntitlement`, show `<UpgradePrompt>` for free users
