-- Local Supabase only; tests Storage metadata authorization, never real object bytes.
begin;
insert into auth.users (id,email) values
 ('d9d5a840-2e78-44aa-a18a-d153b033a27b','mahdar-files-a@example.invalid'),
 ('d9d5a840-2e78-44aa-a18a-d153b033a27c','mahdar-files-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','d9d5a840-2e78-44aa-a18a-d153b033a27b',true);
insert into public.dado_clients (id,user_id,payload) values
 ('9f5d7071-9ae3-42de-9a05-fa500bdb8c03',auth.uid(),'{"name":"Private files QA","phone":"1"}');
insert into public.dado_cases (id,user_id,payload) values
 ('82324436-864c-4c33-9ef0-f262877d7bdd',auth.uid(),'{"name":"Case A","caseNumber":"1","status":"نشطة","clientId":"9f5d7071-9ae3-42de-9a05-fa500bdb8c03"}');
insert into public.mahdar_case_attachments (id,case_id,original_name,mime_type,size_bytes)
values ('5b526ec1-1b73-48bb-882c-c6426dd41bf4','82324436-864c-4c33-9ef0-f262877d7bdd','test.pdf','application/pdf',10);
insert into storage.objects (bucket_id,name)
select 'mahdar-case-files',object_path from public.mahdar_case_attachments;
do $body$
begin
  if (select count(*) from storage.objects where bucket_id='mahdar-case-files') <> 1 then
    raise exception 'Owner cannot see their object';
  end if;
  begin
    delete from public.mahdar_case_attachments where id='5b526ec1-1b73-48bb-882c-c6426dd41bf4';
    raise exception 'Attachment row deletion left an orphan';
  exception when foreign_key_violation then null;
  end;
  begin
    delete from public.dado_cases where id='82324436-864c-4c33-9ef0-f262877d7bdd';
    raise exception 'Case deletion left an attachment';
  exception when foreign_key_violation then null;
  end;
end;
$body$;

select set_config('request.jwt.claim.sub','d9d5a840-2e78-44aa-a18a-d153b033a27c',true);
do $body$
declare affected int;
begin
  if (select count(*) from public.mahdar_case_attachments) <> 0 then raise exception 'Another user can see attachment metadata'; end if;
  if (select count(*) from storage.objects where bucket_id='mahdar-case-files') <> 0 then raise exception 'Another user can see object'; end if;
  begin
    insert into public.mahdar_case_attachments(case_id,original_name,mime_type,size_bytes)
      values ('82324436-864c-4c33-9ef0-f262877d7bdd','test.pdf','application/pdf',10);
    raise exception 'Another user can attach to this case';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
  begin
    insert into storage.objects (bucket_id,name)
      values ('mahdar-case-files', 'd9d5a840-2e78-44aa-a18a-d153b033a27c/82324436-864c-4c33-9ef0-f262877d7bdd/no-reservation');
    raise exception 'Object was inserted without authorized metadata';
  exception when insufficient_privilege then null;
  end;
  delete from storage.objects where bucket_id='mahdar-case-files';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Another user can remove an attachment'; end if;
end;
$body$;

select set_config('request.jwt.claim.sub','d9d5a840-2e78-44aa-a18a-d153b033a27b',true);
delete from storage.objects where bucket_id='mahdar-case-files' and name like '%5b526ec1-1b73-48bb-882c-c6426dd41bf4';
delete from public.mahdar_case_attachments where id='5b526ec1-1b73-48bb-882c-c6426dd41bf4';
do $body$
begin
  if (select count(*) from public.mahdar_case_attachments) <> 0 then raise exception 'Owner cannot remove own metadata'; end if;
end;
$body$;
rollback;
