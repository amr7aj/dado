begin;

create table public.mahdar_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  endpoint text not null unique check (length(endpoint) between 16 and 2000 and endpoint like 'https://%'),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth_key text not null check (auth_key ~ '^[A-Za-z0-9_-]{22}$'),
  timezone text not null default 'UTC' check (length(timezone) between 1 and 80)
);
create index mahdar_push_subscriptions_owner_idx on public.mahdar_push_subscriptions(user_id);
alter table public.mahdar_push_subscriptions enable row level security;
alter table public.mahdar_push_subscriptions force row level security;
revoke all on public.mahdar_push_subscriptions from public, anon, authenticated;
grant select, delete on public.mahdar_push_subscriptions to authenticated;
grant insert (user_id, endpoint, p256dh, auth_key, timezone),
  update (user_id, endpoint, p256dh, auth_key, timezone)
  on public.mahdar_push_subscriptions to authenticated;
grant select, delete on public.mahdar_push_subscriptions to service_role;
create policy mahdar_push_read on public.mahdar_push_subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy mahdar_push_add on public.mahdar_push_subscriptions for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy mahdar_push_edit on public.mahdar_push_subscriptions for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy mahdar_push_remove on public.mahdar_push_subscriptions for delete to authenticated
  using ((select auth.uid()) = user_id);

create table public.mahdar_push_jobs (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.mahdar_push_subscriptions(id) on delete cascade,
  appointment_id uuid not null,
  starts_at timestamptz not null,
  kind text not null check (kind in ('main', 'follow-up')),
  state text not null default 'leased' check (state in ('leased','retry','sent','failed')),
  attempts smallint not null default 1,
  lease_token uuid not null default gen_random_uuid(),
  leased_until timestamptz not null default (now() + interval '4 minutes'),
  unique (subscription_id, appointment_id, starts_at, kind)
);
alter table public.mahdar_push_jobs enable row level security;
alter table public.mahdar_push_jobs force row level security;
revoke all on public.mahdar_push_jobs from public, anon, authenticated;
grant select, insert, update, delete on public.mahdar_push_jobs to service_role;
grant select on public.dado_appointments to service_role;

-- Service-side dispatch only. The client cannot enumerate subscription endpoints beyond its own.
-- A malformed calendar row must not stop other reminders from sending.
create function public.mahdar_claim_due_push()
returns table (job_id uuid, subscription_id uuid, lease_token uuid, endpoint text, p256dh text, auth_key text, attempts smallint)
language sql security invoker set search_path = ''
as $claim$
  with observed as (
    select s.id as sub_id, a.id as appointment_id, time_part.kind,
      case
        when time_part.local_time ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2} ([01][0-9]|2[0-3]):[0-5][0-9]$'
          and pg_catalog.pg_input_is_valid(time_part.local_time, 'timestamp without time zone')
        then (time_part.local_time::timestamp without time zone at time zone z.name)
      end as starts_at
    from public.mahdar_push_subscriptions s
      join pg_catalog.pg_timezone_names z on z.name = s.timezone
      join public.dado_appointments a on a.user_id = s.user_id
      cross join lateral (values
        ('main', (a.payload->>'date') || ' ' || (a.payload->>'time'), a.payload->>'status' = 'scheduled'),
        ('follow-up', (a.payload->'nextAppointment'->>'date') || ' ' || (a.payload->'nextAppointment'->>'time'), a.payload->>'status' in ('scheduled','completed'))
      ) as time_part(kind, local_time, enabled)
    -- Avoid parsing every historic appointment; timezone offset or DST can't move a
    -- near-term local event more than one day across this date boundary.
    where time_part.enabled and left(time_part.local_time, 10)
      between to_char((now() at time zone 'UTC') - interval '1 day', 'YYYY-MM-DD')
          and to_char((now() at time zone 'UTC') + interval '1 day', 'YYYY-MM-DD')
  ), candidates as (
    select d.sub_id, d.appointment_id, d.starts_at, d.kind
      from observed d left join public.mahdar_push_jobs prior
        on prior.subscription_id = d.sub_id and prior.appointment_id = d.appointment_id
       and prior.starts_at = d.starts_at and prior.kind = d.kind
     where d.starts_at > now() and d.starts_at <= now() + interval '30 minutes'
       and (prior.id is null or (prior.state in ('retry','leased') and prior.attempts < 3 and prior.leased_until <= now()))
     order by d.starts_at, d.sub_id, d.appointment_id, d.kind
     limit 30
  ), leases as (
    insert into public.mahdar_push_jobs as job (subscription_id, appointment_id, starts_at, kind)
    select c.sub_id, c.appointment_id, c.starts_at, c.kind from candidates c
    on conflict (subscription_id, appointment_id, starts_at, kind)
    do update set attempts = job.attempts + 1, state = 'leased', lease_token = gen_random_uuid(),
      leased_until = now() + interval '4 minutes'
    where job.state in ('retry','leased') and job.attempts < 3 and job.leased_until <= now()
    returning job.id, job.subscription_id, job.lease_token, job.attempts
  )
  select l.id, l.subscription_id, l.lease_token, s.endpoint, s.p256dh, s.auth_key, l.attempts
    from leases l join public.mahdar_push_subscriptions s on s.id = l.subscription_id
$claim$;
revoke all on function public.mahdar_claim_due_push() from public, anon, authenticated;
grant execute on function public.mahdar_claim_due_push() to service_role;
commit;
