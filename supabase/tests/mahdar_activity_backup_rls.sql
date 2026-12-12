-- Disposable database only. Baseline migrations must already be applied.
-- This test rolls all fixtures back at the end.
begin;
insert into auth.users (id) values
  ('20000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001', true);
insert into public.dado_clients (id, payload)
  values ('20000000-0000-0000-0000-000000000003', '{"name":"Owner fixture","phone":"test-private-number"}');
update public.dado_clients set payload = payload || '{"notes":"test-private-note"}';
insert into public.dado_cases(id,payload)
  values ('20000000-0000-0000-0000-000000000004',
    '{"name":"Case fixture","caseNumber":"T1","status":"نشطة","clientId":"20000000-0000-0000-0000-000000000003"}');
insert into public.mahdar_case_attachments(id,case_id,original_name,mime_type,size_bytes)
  values ('20000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000004',
    'synthetic-evidence.pdf','application/pdf',32);
insert into public.mahdar_case_billing (case_id,currency,fee_minor)
  values ('20000000-0000-0000-0000-000000000004','USD',20000);
insert into public.mahdar_case_payments (case_id,currency,amount_minor,method,note)
  values ('20000000-0000-0000-0000-000000000004','USD',10000,'cash','test-private-payment-note');
insert into public.dado_tasks (payload)
  values ('{"title":"Task fixture","dueDate":"2040-01-01","status":"pending","priority":"low"}');
delete from public.dado_tasks;

do $owner$
declare
  snapshot jsonb := public.mahdar_export_workspace();
  audit_text text;
begin
  if (select count(*) from public.mahdar_workspace_activity) <> 8 then
    raise exception 'Expected eight recorded changes';
  end if;
  select string_agg(row_to_json(a)::text, ' ') into audit_text from public.mahdar_workspace_activity a;
  if audit_text ~ 'test-private|synthetic-evidence|Owner fixture|Case fixture|Task fixture' then
    raise exception 'Audit contains payload data';
  end if;
  if snapshot->>'format' is distinct from 'mahdar-workspace-v1'
      or snapshot->'data'->'clients'->0->'payload'->>'phone' is distinct from 'test-private-number'
      or snapshot->>'attachments_included' is distinct from 'metadata_only'
      or snapshot->'data'->'attachment_metadata'->0->>'original_name' is distinct from 'synthetic-evidence.pdf'
      or (snapshot->'data'->'attachment_metadata'->0) ? 'object_path'
      or snapshot->'data'->'billing'->0->>'fee_minor' is distinct from '20000'
      or snapshot->'data'->'payments'->0->>'amount_minor' is distinct from '10000'
      or (snapshot->'data') ? 'push_subscriptions'
      or jsonb_array_length(snapshot->'data'->'activity') <> 8 then
    raise exception 'Snapshot missing expected data or contains excluded fields';
  end if;
  if has_table_privilege('public.mahdar_workspace_activity','insert,update,delete,truncate')
      or has_schema_privilege('mahdar_audit_private','usage') then
    raise exception 'Client has unexpected audit mutation permissions';
  end if;
end;
$owner$;

select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000002', true);
insert into public.dado_clients (payload) values ('{"name":"Other owner fixture"}');
do $other$
declare snapshot jsonb := public.mahdar_export_workspace();
begin
  if (select count(*) from public.mahdar_workspace_activity) <> 1
      or (select count(*) from public.mahdar_workspace_activity where user_id =
        '20000000-0000-0000-0000-000000000001') <> 0 then
    raise exception 'Unexpected owner visibility for audit';
  end if;
  if jsonb_array_length(snapshot->'data'->'clients') <> 1
      or snapshot->'data'->'clients'->0->'payload'->>'name' is distinct from 'Other owner fixture'
      or jsonb_array_length(snapshot->'data'->'attachment_metadata') <> 0
      or jsonb_array_length(snapshot->'data'->'payments') <> 0
      or jsonb_array_length(snapshot->'data'->'billing') <> 0
      or snapshot::text ~ 'test-private|synthetic-evidence' then
    raise exception 'Snapshot crosses accounts';
  end if;
end;
$other$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $anonymous$
begin
  if has_table_privilege('public.mahdar_workspace_activity','select')
      or has_function_privilege('public.mahdar_export_workspace()','execute') then
    raise exception 'Anonymous role has access to workspace history or backup';
  end if;
end;
$anonymous$;
rollback;
