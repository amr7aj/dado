begin;

alter table public.mahdar_case_attachments add column category text not null default 'other'
  check (category in ('pleading','evidence','decision','correspondence','other'));
grant insert (category), update (category) on public.mahdar_case_attachments to authenticated;
create policy mahdar_file_metadata_recategorize on public.mahdar_case_attachments for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table public.mahdar_case_billing (
  user_id uuid not null default auth.uid(),
  case_id uuid not null,
  currency text not null check (currency in ('SYP','USD','EUR')),
  fee_minor bigint not null check (fee_minor between 0 and 1000000000000),
  primary key (user_id, case_id),
  unique (user_id, case_id, currency),
  foreign key (user_id, case_id) references public.dado_cases(user_id,id) on delete cascade
);
alter table public.mahdar_case_billing enable row level security;
alter table public.mahdar_case_billing force row level security;
revoke all on public.mahdar_case_billing from public, anon, authenticated;
grant select on public.mahdar_case_billing to authenticated;
grant insert (case_id, currency, fee_minor), update (currency, fee_minor) on public.mahdar_case_billing to authenticated;
create policy mahdar_case_billing_read on public.mahdar_case_billing for select to authenticated
  using ((select auth.uid()) = user_id);
create policy mahdar_case_billing_add on public.mahdar_case_billing for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.dado_cases c where c.id = case_id and c.user_id = (select auth.uid())
  ));
create policy mahdar_case_billing_edit on public.mahdar_case_billing for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table public.mahdar_case_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  case_id uuid not null,
  currency text not null check (currency in ('SYP','USD','EUR')),
  amount_minor bigint not null check (amount_minor between 1 and 1000000000000),
  paid_on date not null default current_date,
  method text not null check (method in ('cash','bank','other')),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  foreign key (user_id, case_id, currency) references public.mahdar_case_billing(user_id,case_id,currency) on delete restrict
);
create index mahdar_case_payments_case_date_idx on public.mahdar_case_payments(user_id,case_id,paid_on desc,id);
create index mahdar_case_payments_report_date_idx on public.mahdar_case_payments(user_id,paid_on desc);
alter table public.mahdar_case_payments enable row level security;
alter table public.mahdar_case_payments force row level security;
revoke all on public.mahdar_case_payments from public, anon, authenticated;
grant select on public.mahdar_case_payments to authenticated;
grant insert (id, case_id, currency, amount_minor, paid_on, method, note) on public.mahdar_case_payments to authenticated;
create policy mahdar_case_payments_read on public.mahdar_case_payments for select to authenticated
  using ((select auth.uid()) = user_id);
create policy mahdar_case_payments_add on public.mahdar_case_payments for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.mahdar_case_billing f where f.case_id = mahdar_case_payments.case_id
      and f.currency = mahdar_case_payments.currency and f.user_id = (select auth.uid())
  ));

commit;
