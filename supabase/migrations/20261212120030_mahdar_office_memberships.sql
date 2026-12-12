-- Registry only: these memberships do NOT grant access to existing legal records,
-- storage, notifications, or the account profile. No backfill or legacy policy change.
create table public.mahdar_offices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create index mahdar_offices_owner_idx on public.mahdar_offices (owner_id);

-- Carry the owner id only to enable non-recursive policies below. The composite
-- foreign key makes a fabricated owner id unusable for a real office.
create table public.mahdar_office_memberships (
  office_id uuid not null,
  office_owner_id uuid not null default auth.uid(),
  member_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('lawyer', 'secretary', 'intern')),
  created_at timestamptz not null default now(),
  primary key (office_id, member_id),
  foreign key (office_id, office_owner_id)
    references public.mahdar_offices(id, owner_id) on delete cascade,
  check (office_owner_id <> member_id)
);

create index mahdar_office_memberships_member_idx on public.mahdar_office_memberships (member_id, office_id);
create index mahdar_office_memberships_owner_idx on public.mahdar_office_memberships (office_owner_id);

alter table public.mahdar_offices enable row level security;
alter table public.mahdar_office_memberships enable row level security;

revoke all on public.mahdar_offices, public.mahdar_office_memberships from public, anon, authenticated;
grant select, delete on public.mahdar_offices, public.mahdar_office_memberships to authenticated;
grant insert (name), update (name) on public.mahdar_offices to authenticated;
grant insert (office_id, member_id, role), update (role) on public.mahdar_office_memberships to authenticated;

-- Supabase anonymous *sessions* use the authenticated database role.
create policy mahdar_offices_permanent_accounts on public.mahdar_offices
  as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'is_anonymous') is distinct from 'true')
  with check ((select auth.jwt() ->> 'is_anonymous') is distinct from 'true');

create policy mahdar_memberships_permanent_accounts on public.mahdar_office_memberships
  as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'is_anonymous') is distinct from 'true')
  with check ((select auth.jwt() ->> 'is_anonymous') is distinct from 'true');

create policy mahdar_offices_read on public.mahdar_offices for select to authenticated
  using (
    owner_id = (select auth.uid())
    or id in (
      select m.office_id from public.mahdar_office_memberships as m
      where m.member_id = (select auth.uid())
    )
  );

create policy mahdar_offices_create on public.mahdar_offices for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy mahdar_offices_edit on public.mahdar_offices for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy mahdar_offices_delete on public.mahdar_offices for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy mahdar_memberships_read on public.mahdar_office_memberships for select to authenticated
  using (office_owner_id = (select auth.uid()) or member_id = (select auth.uid()));

create policy mahdar_memberships_grant on public.mahdar_office_memberships for insert to authenticated
  with check (office_owner_id = (select auth.uid()));

create policy mahdar_memberships_change on public.mahdar_office_memberships for update to authenticated
  using (office_owner_id = (select auth.uid()))
  with check (office_owner_id = (select auth.uid()));

create policy mahdar_memberships_revoke on public.mahdar_office_memberships for delete to authenticated
  using (office_owner_id = (select auth.uid()));

comment on table public.mahdar_offices is 'Private office registry; does not share Dado/Mahdar records or authorize access to file objects.';
comment on table public.mahdar_office_memberships is 'Office-owner-issued roles for existing auth accounts. Grantees see only their own grant; legacy legal records remain personal.';
