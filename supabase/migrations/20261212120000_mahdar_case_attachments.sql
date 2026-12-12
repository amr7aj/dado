-- Supabase Storage migration. Apply only after dado_workspace on the private project.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mahdar-case-files', 'mahdar-case-files', false, 10485760,
        array['application/pdf','image/jpeg','image/png']);

create table public.mahdar_case_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  case_id uuid not null,
  original_name text not null check (length(original_name) between 1 and 180
    and original_name !~ '[[:cntrl:]]'),
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  object_path text generated always as (user_id::text || '/' || case_id::text || '/' || id::text) stored unique,
  foreign key (user_id, case_id) references public.dado_cases(user_id,id) on delete no action
);
create index mahdar_attachments_owner_case_idx on public.mahdar_case_attachments(user_id,case_id,created_at desc);
alter table public.mahdar_case_attachments enable row level security;
alter table public.mahdar_case_attachments force row level security;
revoke all on public.mahdar_case_attachments from public, anon, authenticated;
grant select, delete on public.mahdar_case_attachments to authenticated;
grant insert (id, case_id, original_name, mime_type, size_bytes) on public.mahdar_case_attachments to authenticated;
create policy mahdar_file_metadata_read on public.mahdar_case_attachments for select to authenticated
  using ((select auth.uid()) = user_id);
create policy mahdar_file_metadata_add on public.mahdar_case_attachments for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.dado_cases c where c.id = case_id and c.user_id = (select auth.uid())
  ));
create policy mahdar_file_metadata_delete on public.mahdar_case_attachments for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy mahdar_files_add on storage.objects for insert to authenticated
  with check (bucket_id = 'mahdar-case-files' and exists (
    select 1 from public.mahdar_case_attachments a where a.object_path = storage.objects.name
      and a.user_id = (select auth.uid())
  ));
create policy mahdar_files_read on storage.objects for select to authenticated
  using (bucket_id = 'mahdar-case-files' and exists (
    select 1 from public.mahdar_case_attachments a where a.object_path = storage.objects.name
      and a.user_id = (select auth.uid())
  ));
create policy mahdar_files_remove on storage.objects for delete to authenticated
  using (bucket_id = 'mahdar-case-files' and exists (
    select 1 from public.mahdar_case_attachments a where a.object_path = storage.objects.name
      and a.user_id = (select auth.uid())
  ));

-- Require removal through the Storage API before deleting its metadata.
-- This trigger is invoker-only and not an RPC endpoint.
create function public.mahdar_require_object_removal() returns trigger
  language plpgsql set search_path = '' as $body$
begin
  if exists (select 1 from storage.objects where bucket_id = 'mahdar-case-files' and name = old.object_path)
  then raise exception 'Remove the private Storage object before deleting its attachment row.' using errcode = '23503';
  end if;
  return old;
end;
$body$;
revoke all on function public.mahdar_require_object_removal() from public, anon, authenticated;
create trigger mahdar_attachments_protect_object
  before delete on public.mahdar_case_attachments
  for each row execute function public.mahdar_require_object_removal();
commit;
