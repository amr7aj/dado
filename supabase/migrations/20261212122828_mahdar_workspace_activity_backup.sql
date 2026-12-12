-- Scope: account workspace, no auth/session/push/Storage objects.
begin;

create schema if not exists mahdar_audit_private;
revoke all on schema mahdar_audit_private from public, anon, authenticated;

create table public.mahdar_workspace_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  occurred_at timestamptz not null default pg_catalog.clock_timestamp(),
  entity text not null check (entity in (
    'client','appointment','case','task','profile','attachment','billing','payment'
  )),
  action text not null check (action in ('insert','update','delete'))
);
create index mahdar_workspace_activity_owner_id_desc
  on public.mahdar_workspace_activity (user_id, id desc);

alter table public.mahdar_workspace_activity enable row level security;
alter table public.mahdar_workspace_activity force row level security;
revoke all on public.mahdar_workspace_activity from public, anon, authenticated;
grant select on public.mahdar_workspace_activity to authenticated;
create policy mahdar_activity_owner_read on public.mahdar_workspace_activity
  for select to authenticated using ((select auth.uid()) = user_id);

-- The app never writes audit rows directly. This narrowly scoped private trigger
-- only appends fixed categories derived from successful owner-authenticated DML.
-- Normal workspace RLS still checks the triggering user's write on the source row.
create function mahdar_audit_private.record_workspace_activity()
returns trigger language plpgsql security definer set search_path = ''
as $audit$
declare
  actor uuid := (select auth.uid());
  owner_id uuid;
  entity_name text;
begin
  if actor is null then return null; end if;
  if tg_op = 'DELETE' then owner_id := old.user_id;
  else owner_id := new.user_id; end if;
  if actor is distinct from owner_id then
    raise exception 'Workspace owner mismatch' using errcode = '42501';
  end if;
  if tg_table_schema <> 'public' then
    raise exception 'Unexpected audit source schema';
  end if;
  entity_name := case tg_table_name
    when 'dado_clients' then 'client'
    when 'dado_appointments' then 'appointment'
    when 'dado_cases' then 'case'
    when 'dado_tasks' then 'task'
    when 'dado_profiles' then 'profile'
    when 'mahdar_case_attachments' then 'attachment'
    when 'mahdar_case_billing' then 'billing'
    when 'mahdar_case_payments' then 'payment'
    else null end;
  if entity_name is null then raise exception 'Unexpected audit source table'; end if;

  insert into public.mahdar_workspace_activity (user_id, entity, action)
  values (owner_id, entity_name, pg_catalog.lower(tg_op));
  return null;
end;
$audit$;
revoke all on function mahdar_audit_private.record_workspace_activity() from public, anon, authenticated;

do $triggers$
declare t text;
begin
  foreach t in array array['dado_clients','dado_appointments','dado_cases',
    'dado_tasks','dado_profiles','mahdar_case_attachments','mahdar_case_billing','mahdar_case_payments']
  loop
    execute pg_catalog.format('create trigger mahdar_record_activity
      after insert or update or delete on public.%I for each row
      execute function mahdar_audit_private.record_workspace_activity()', t);
  end loop;
end;
$triggers$;

-- Security invoker keeps all existing row/column permissions and RLS.
-- One statement snapshot, no REST row-cap truncation, no caller-supplied owner ID.
create function public.mahdar_export_workspace()
returns jsonb language sql stable security invoker set search_path = ''
as $backup$
  with owner as (select auth.uid() as id)
  select pg_catalog.jsonb_build_object(
    'format', 'mahdar-workspace-v1',
    'exported_at', pg_catalog.statement_timestamp(),
    'attachments_included', 'metadata_only',
    'data', pg_catalog.jsonb_build_object(
      'clients', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' order by t.id) from public.dado_clients t where t.user_id = owner.id), '[]'::jsonb),
      'appointments', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' order by t.id) from public.dado_appointments t where t.user_id = owner.id), '[]'::jsonb),
      'cases', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' order by t.id) from public.dado_cases t where t.user_id = owner.id), '[]'::jsonb),
      'tasks', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' order by t.id) from public.dado_tasks t where t.user_id = owner.id), '[]'::jsonb),
      'profiles', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' order by t.id) from public.dado_profiles t where t.user_id = owner.id), '[]'::jsonb),
      'attachment_metadata', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' - 'object_path' order by t.id) from public.mahdar_case_attachments t where t.user_id = owner.id), '[]'::jsonb),
      'billing', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' order by t.case_id) from public.mahdar_case_billing t where t.user_id = owner.id), '[]'::jsonb),
      'payments', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' order by t.id) from public.mahdar_case_payments t where t.user_id = owner.id), '[]'::jsonb),
      'activity', coalesce((select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(t) - 'user_id' - 'id' order by t.id) from public.mahdar_workspace_activity t where t.user_id = owner.id), '[]'::jsonb)
    )
  )
  from owner where owner.id is not null;
$backup$;
revoke all on function public.mahdar_export_workspace() from public, anon, authenticated;
grant execute on function public.mahdar_export_workspace() to authenticated;

commit;
