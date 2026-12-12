-- Dado: a private workspace per authenticated account.
-- UI field names are preserved in payloads; ownership and references are database columns.
begin;

create function public.dado_increment_revision()
returns trigger language plpgsql set search_path = '' as $revision$
begin
  new.revision = old.revision + 1;
  return new;
end;
$revision$;
revoke all on function public.dado_increment_revision() from public, anon, authenticated;

create table public.dado_clients (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  revision integer not null default 1,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 262144),
  primary key (user_id, id),
  check (payload ? 'name' and jsonb_typeof(payload->'name') = 'string' and length(trim(payload->>'name')) > 0)
);
create trigger dado_clients_revision before update on public.dado_clients
  for each row execute function public.dado_increment_revision();
alter table public.dado_clients enable row level security;
alter table public.dado_clients force row level security;
revoke all on public.dado_clients from public, anon, authenticated;
grant select, delete on public.dado_clients to authenticated;
grant insert (id, user_id, payload), update (payload) on public.dado_clients to authenticated;
create policy dado_clients_read on public.dado_clients
  for select to authenticated using ((select auth.uid()) = user_id);
create policy dado_clients_add on public.dado_clients
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy dado_clients_edit on public.dado_clients
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy dado_clients_remove on public.dado_clients
  for delete to authenticated using ((select auth.uid()) = user_id);

create table public.dado_appointments (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  revision integer not null default 1,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 262144),
  primary key (user_id, id),
  client_id uuid generated always as (nullif(payload->>'clientId', '')::uuid) stored,
  foreign key (user_id, client_id) references public.dado_clients(user_id, id) on delete no action deferrable initially immediate,
  check (client_id is not null and payload ?& array['title','date','time','status'] and payload->>'status' in ('scheduled','completed','cancelled') and payload->>'date' ~ '^\d{4}-\d{2}-\d{2}$' and payload->>'time' ~ '^\d{2}:\d{2}$')
);
create trigger dado_appointments_revision before update on public.dado_appointments
  for each row execute function public.dado_increment_revision();
alter table public.dado_appointments enable row level security;
alter table public.dado_appointments force row level security;
revoke all on public.dado_appointments from public, anon, authenticated;
grant select, delete on public.dado_appointments to authenticated;
grant insert (id, user_id, payload), update (payload) on public.dado_appointments to authenticated;
create policy dado_appointments_read on public.dado_appointments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy dado_appointments_add on public.dado_appointments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy dado_appointments_edit on public.dado_appointments
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy dado_appointments_remove on public.dado_appointments
  for delete to authenticated using ((select auth.uid()) = user_id);

create table public.dado_cases (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  revision integer not null default 1,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 262144),
  primary key (user_id, id),
  client_id uuid generated always as (nullif(payload->>'clientId', '')::uuid) stored,
  foreign key (user_id, client_id) references public.dado_clients(user_id, id) on delete no action deferrable initially immediate,
  check (client_id is not null and payload ?& array['name','caseNumber','status'])
);
create trigger dado_cases_revision before update on public.dado_cases
  for each row execute function public.dado_increment_revision();
alter table public.dado_cases enable row level security;
alter table public.dado_cases force row level security;
revoke all on public.dado_cases from public, anon, authenticated;
grant select, delete on public.dado_cases to authenticated;
grant insert (id, user_id, payload), update (payload) on public.dado_cases to authenticated;
create policy dado_cases_read on public.dado_cases
  for select to authenticated using ((select auth.uid()) = user_id);
create policy dado_cases_add on public.dado_cases
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy dado_cases_edit on public.dado_cases
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy dado_cases_remove on public.dado_cases
  for delete to authenticated using ((select auth.uid()) = user_id);

create table public.dado_tasks (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  revision integer not null default 1,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 262144),
  primary key (user_id, id),
  case_id uuid generated always as (nullif(payload->>'caseId', '')::uuid) stored,
  foreign key (user_id, case_id) references public.dado_cases(user_id, id) on delete no action deferrable initially immediate,
  check (payload ?& array['title','dueDate','status','priority'] and payload->>'status' in ('pending','completed','in-progress') and payload->>'priority' in ('low','medium','high'))
);
create trigger dado_tasks_revision before update on public.dado_tasks
  for each row execute function public.dado_increment_revision();
alter table public.dado_tasks enable row level security;
alter table public.dado_tasks force row level security;
revoke all on public.dado_tasks from public, anon, authenticated;
grant select, delete on public.dado_tasks to authenticated;
grant insert (id, user_id, payload), update (payload) on public.dado_tasks to authenticated;
create policy dado_tasks_read on public.dado_tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy dado_tasks_add on public.dado_tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy dado_tasks_edit on public.dado_tasks
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy dado_tasks_remove on public.dado_tasks
  for delete to authenticated using ((select auth.uid()) = user_id);

create table public.dado_profiles (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  revision integer not null default 1,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 4194304),
  primary key (user_id, id),
  constraint dado_profile_owner_id check (id = user_id),
  check (payload ? 'name' and jsonb_typeof(payload->'name') = 'string')
);
create trigger dado_profiles_revision before update on public.dado_profiles
  for each row execute function public.dado_increment_revision();
alter table public.dado_profiles enable row level security;
alter table public.dado_profiles force row level security;
revoke all on public.dado_profiles from public, anon, authenticated;
grant select, delete on public.dado_profiles to authenticated;
grant insert (id, user_id, payload), update (payload) on public.dado_profiles to authenticated;
create policy dado_profiles_read on public.dado_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy dado_profiles_add on public.dado_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy dado_profiles_edit on public.dado_profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy dado_profiles_remove on public.dado_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

create index dado_appointments_client_idx on public.dado_appointments (user_id, client_id);
create index dado_cases_client_idx on public.dado_cases (user_id, client_id);
create index dado_tasks_case_idx on public.dado_tasks (user_id, case_id);

commit;
