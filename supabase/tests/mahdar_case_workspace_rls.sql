-- Local/staging test with disposable rows. No external storage objects are written.
begin;
insert into auth.users (id,email) values
 ('5bc12902-cb4c-4ed7-9c4d-3135f6065c40','mahdar-billing-a@example.invalid'),
 ('5bc12902-cb4c-4ed7-9c4d-3135f6065c41','mahdar-billing-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','5bc12902-cb4c-4ed7-9c4d-3135f6065c40',true);
insert into public.dado_clients (id,user_id,payload) values
 ('59c63f1b-a2f4-4bd0-9bb4-610574733d82',auth.uid(),'{"name":"Private billing QA","phone":"1"}');
insert into public.dado_cases (id,user_id,payload) values
 ('a55703a5-82d4-47f2-86f3-fda0c615fb3e',auth.uid(),'{"name":"Case A","caseNumber":"1","status":"نشطة","clientId":"59c63f1b-a2f4-4bd0-9bb4-610574733d82"}');
insert into public.mahdar_case_billing (case_id,currency,fee_minor) values
 ('a55703a5-82d4-47f2-86f3-fda0c615fb3e','SYP',100000);
insert into public.mahdar_case_payments (case_id,currency,amount_minor,method) values
 ('a55703a5-82d4-47f2-86f3-fda0c615fb3e','SYP',12500,'cash');
insert into public.mahdar_case_attachments (case_id,original_name,mime_type,size_bytes)
values ('a55703a5-82d4-47f2-86f3-fda0c615fb3e','test.pdf','application/pdf',10);
do $body$
begin
  if (select sum(amount_minor) from public.mahdar_case_payments) <> 12500 then raise exception 'Missing owner payment'; end if;
  if (select category from public.mahdar_case_attachments limit 1) <> 'other' then raise exception 'Missing default category'; end if;
  update public.mahdar_case_attachments set category = 'evidence';
  if (select category from public.mahdar_case_attachments limit 1) <> 'evidence' then raise exception 'Owner cannot categorize files'; end if;
  begin
    update public.mahdar_case_billing set currency = 'EUR';
    raise exception 'Changed currency when payments exist';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.mahdar_case_payments (case_id,currency,amount_minor,method) values
      ('a55703a5-82d4-47f2-86f3-fda0c615fb3e','USD',1,'cash');
    raise exception 'Accepted a mismatched currency';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
  begin
    update public.mahdar_case_payments set amount_minor = 1;
    raise exception 'Payment unexpectedly editable';
  exception when insufficient_privilege then null;
  end;
end;
$body$;
select set_config('request.jwt.claim.sub','5bc12902-cb4c-4ed7-9c4d-3135f6065c41',true);
do $body$
declare touched integer;
begin
  if (select count(*) from public.mahdar_case_billing) <> 0 then raise exception 'Another user can see billing'; end if;
  if (select count(*) from public.mahdar_case_payments) <> 0 then raise exception 'Another user can see a payment'; end if;
  update public.mahdar_case_attachments set category = 'decision';
  get diagnostics touched = row_count;
  if touched <> 0 then raise exception 'Another user can categorize an attachment'; end if;
  begin
    insert into public.mahdar_case_payments (case_id,currency,amount_minor,method) values
      ('a55703a5-82d4-47f2-86f3-fda0c615fb3e','SYP',1,'cash');
    raise exception 'Another user can add a payment to this case';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
end;
$body$;
reset role;
set local role anon;
do $body$
begin
  begin
    perform count(*) from public.mahdar_case_payments;
    raise exception 'Anonymous payment read unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$body$;
rollback;
