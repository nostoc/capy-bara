create extension if not exists pgcrypto;

create or replace function public.current_user_couple_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
    select p.couple_id
    from public.profiles as p
    where p.id = auth.uid()
$$;

grant execute on function public.current_user_couple_id() to authenticated;

create or replace function public.set_generic_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create table if not exists public.expenses (
    id uuid primary key default gen_random_uuid(),
    couple_id uuid not null,
    created_by uuid not null references auth.users(id) on delete cascade,
    title text not null,
    amount_cents bigint not null check (amount_cents >= 0),
    currency_code text not null default 'USD',
    category text not null default 'general',
    note text,
    spent_at timestamptz not null default now(),
    is_settled boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    is_deleted boolean not null default false
);

create table if not exists public.chores (
    id uuid primary key default gen_random_uuid(),
    couple_id uuid not null,
    created_by uuid not null references auth.users(id) on delete cascade,
    title text not null,
    details text,
    is_completed boolean not null default false,
    completed_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    is_deleted boolean not null default false
);

create table if not exists public.shopping_items (
    id uuid primary key default gen_random_uuid(),
    couple_id uuid not null,
    created_by uuid not null references auth.users(id) on delete cascade,
    name text not null,
    quantity integer not null default 1 check (quantity > 0),
    aisle text,
    is_checked boolean not null default false,
    checked_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    is_deleted boolean not null default false
);

create table if not exists public.todos (
    id uuid primary key default gen_random_uuid(),
    couple_id uuid not null,
    created_by uuid not null references auth.users(id) on delete cascade,
    title text not null,
    notes text,
    priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
    is_completed boolean not null default false,
    completed_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    is_deleted boolean not null default false
);

drop trigger if exists set_expenses_updated_at_trigger on public.expenses;
create trigger set_expenses_updated_at_trigger
before update on public.expenses
for each row
execute function public.set_generic_updated_at();

drop trigger if exists set_chores_updated_at_trigger on public.chores;
create trigger set_chores_updated_at_trigger
before update on public.chores
for each row
execute function public.set_generic_updated_at();

drop trigger if exists set_shopping_items_updated_at_trigger on public.shopping_items;
create trigger set_shopping_items_updated_at_trigger
before update on public.shopping_items
for each row
execute function public.set_generic_updated_at();

drop trigger if exists set_todos_updated_at_trigger on public.todos;
create trigger set_todos_updated_at_trigger
before update on public.todos
for each row
execute function public.set_generic_updated_at();

alter table public.expenses enable row level security;
alter table public.chores enable row level security;
alter table public.shopping_items enable row level security;
alter table public.todos enable row level security;

drop policy if exists "couple_members_can_read_expenses" on public.expenses;
create policy "couple_members_can_read_expenses"
on public.expenses
for select
using (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_insert_expenses" on public.expenses;
create policy "couple_members_can_insert_expenses"
on public.expenses
for insert
with check (
    couple_id = public.current_user_couple_id()
    and created_by = auth.uid()
);

drop policy if exists "couple_members_can_update_expenses" on public.expenses;
create policy "couple_members_can_update_expenses"
on public.expenses
for update
using (couple_id = public.current_user_couple_id())
with check (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_delete_expenses" on public.expenses;
create policy "couple_members_can_delete_expenses"
on public.expenses
for delete
using (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_read_chores" on public.chores;
create policy "couple_members_can_read_chores"
on public.chores
for select
using (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_insert_chores" on public.chores;
create policy "couple_members_can_insert_chores"
on public.chores
for insert
with check (
    couple_id = public.current_user_couple_id()
    and created_by = auth.uid()
);

drop policy if exists "couple_members_can_update_chores" on public.chores;
create policy "couple_members_can_update_chores"
on public.chores
for update
using (couple_id = public.current_user_couple_id())
with check (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_delete_chores" on public.chores;
create policy "couple_members_can_delete_chores"
on public.chores
for delete
using (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_read_shopping_items" on public.shopping_items;
create policy "couple_members_can_read_shopping_items"
on public.shopping_items
for select
using (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_insert_shopping_items" on public.shopping_items;
create policy "couple_members_can_insert_shopping_items"
on public.shopping_items
for insert
with check (
    couple_id = public.current_user_couple_id()
    and created_by = auth.uid()
);

drop policy if exists "couple_members_can_update_shopping_items" on public.shopping_items;
create policy "couple_members_can_update_shopping_items"
on public.shopping_items
for update
using (couple_id = public.current_user_couple_id())
with check (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_delete_shopping_items" on public.shopping_items;
create policy "couple_members_can_delete_shopping_items"
on public.shopping_items
for delete
using (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_read_todos" on public.todos;
create policy "couple_members_can_read_todos"
on public.todos
for select
using (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_insert_todos" on public.todos;
create policy "couple_members_can_insert_todos"
on public.todos
for insert
with check (
    couple_id = public.current_user_couple_id()
    and created_by = auth.uid()
);

drop policy if exists "couple_members_can_update_todos" on public.todos;
create policy "couple_members_can_update_todos"
on public.todos
for update
using (couple_id = public.current_user_couple_id())
with check (couple_id = public.current_user_couple_id());

drop policy if exists "couple_members_can_delete_todos" on public.todos;
create policy "couple_members_can_delete_todos"
on public.todos
for delete
using (couple_id = public.current_user_couple_id());

create index if not exists idx_expenses_sync on public.expenses(couple_id, updated_at desc);
create index if not exists idx_expenses_deleted on public.expenses(couple_id, is_deleted, updated_at desc);

create index if not exists idx_chores_sync on public.chores(couple_id, updated_at desc);
create index if not exists idx_chores_deleted on public.chores(couple_id, is_deleted, updated_at desc);

create index if not exists idx_shopping_items_sync on public.shopping_items(couple_id, updated_at desc);
create index if not exists idx_shopping_items_deleted on public.shopping_items(couple_id, is_deleted, updated_at desc);

create index if not exists idx_todos_sync on public.todos(couple_id, updated_at desc);
create index if not exists idx_todos_deleted on public.todos(couple_id, is_deleted, updated_at desc);