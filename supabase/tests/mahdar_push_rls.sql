-- Run after both the Dado workspace and Mahdar Web Push migrations.
-- All test inserts are rolled back; no delivery request is made.
begin;
insert into auth.users(id, email)
values ('d5d44657-7215-4684-9d8e-366575512aed', 'mahdar-push-owner@example.invalid'),
       ('0837491a-7951-42b8-88a2-d3e4f477c492', 'mahdar-push-other@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','d5d44657-7215-4684-9d8e-366575512aed',true);
insert into public.mahdar_push_subscriptions (endpoint, p256dh, auth_key, timezone)
values ('https://fcm.googleapis.com/fcm/send/mahdar-qa-fake', repeat('a',87), repeat('b',22), 'Asia/Damascus');
insert into public.dado_clients(id,user_id,payload)
values ('bd294e22-3103-44c5-8535-cebcd844ffa9', auth.uid(), '{"name":"موكل تجريبي"}');
insert into public.dado_appointments(id,user_id,payload)
select '460ef1ac-76b7-42b2-9dd7-c4ca88ed1aa4', auth.uid(),
  jsonb_build_object('clientId','bd294e22-3103-44c5-8535-cebcd844ffa9','title','جلسة تجريبية',
  'status','scheduled','date',to_char(local_due, 'YYYY-MM-DD'), 'time',to_char(local_due, 'HH24:MI'))
from (select (now() + interval '20 minutes') at time zone 'Asia/Damascus' as local_due) d;
select set_config('request.jwt.claim.sub','0837491a-7951-42b8-88a2-d3e4f477c492',true);
do $test$
begin
  if (select count(*) from public.mahdar_push_subscriptions) <> 0 then raise exception 'Another owner read push tokens'; end if;
  begin
    perform public.mahdar_claim_due_push();
    raise exception 'Authenticated callers can claim push jobs';
  exception when insufficient_privilege then null;
  end;
end
$test$;
reset role;
set local role service_role;
do $test$
declare got integer;
begin
  select count(*) into got from public.mahdar_claim_due_push() j where j.endpoint = 'https://fcm.googleapis.com/fcm/send/mahdar-qa-fake';
  if got <> 1 then raise exception 'Expected one due job for test device, got %', got; end if;
  select count(*) into got from public.mahdar_claim_due_push() j where j.endpoint = 'https://fcm.googleapis.com/fcm/send/mahdar-qa-fake';
  if got <> 0 then raise exception 'Duplicate job during lease'; end if;
end
$test$;
rollback;
