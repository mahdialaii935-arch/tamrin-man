create table public.tamrin_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 524288 and not (payload ? 'photos')),
  schema_version smallint not null default 1 check (schema_version = 1),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.tamrin_backups enable row level security;
alter table public.tamrin_backups force row level security;
revoke all on table public.tamrin_backups from public, anon, authenticated;
grant select, insert, update, delete on table public.tamrin_backups to authenticated;
create policy "read own backup" on public.tamrin_backups for select to authenticated using ((select auth.uid()) = user_id and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');
create policy "insert own backup" on public.tamrin_backups for insert to authenticated with check ((select auth.uid()) = user_id and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');
create policy "update own backup" on public.tamrin_backups for update to authenticated using ((select auth.uid()) = user_id and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false') with check ((select auth.uid()) = user_id and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');
create policy "delete own backup" on public.tamrin_backups for delete to authenticated using ((select auth.uid()) = user_id and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');