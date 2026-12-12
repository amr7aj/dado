-- Run only against a disposable migrated development database, using psql as admin.
-- Fixture data is synthetic and rolled back even on successful completion.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'mahdar-owner-a@example.invalid'),
  ('00000000-0000-4000-8000-00000000aa02', 'mahdar-owner-b@example.invalid'),
  ('00000000-0000-4000-8000-00000000aa03', 'mahdar-lawyer@example.invalid'),
  ('00000000-0000-4000-8000-00000000aa04', 'mahdar-secretary@example.invalid'),
  ('00000000-0000-4000-8000-00000000aa05', 'mahdar-intern@example.invalid'),
  ('00000000-0000-4000-8000-00000000aa06', 'mahdar-outsider@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000aa01',true);
insert into public.mahdar_offices (name) values ('Synthetic Office A');
insert into public.mahdar_office_memberships (office_id,member_id,role)
select id, grant_to.member_id::uuid, grant_to.role
from public.mahdar_offices
cross join (values ('00000000-0000-4000-8000-00000000aa03','lawyer'),
                   ('00000000-0000-4000-8000-00000000aa04','secretary'),
                   ('00000000-0000-4000-8000-00000000aa05','intern')) as grant_to(member_id, role)
where name='Synthetic Office A';
insert into public.dado_clients (user_id,payload) values (auth.uid(),'{"name":"Private synthetic client","phone":"000"}');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000aa02',true);
insert into public.mahdar_offices (name) values ('Synthetic Office B');
select set_config('test.office_b', id::text, true) from public.mahdar_offices where name='Synthetic Office B';

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000aa01',true);
select set_config('test.office_a', id::text, true) from public.mahdar_offices where name='Synthetic Office A';
do $$
begin
  if (select count(*) from public.mahdar_office_memberships) <> 3 then
    raise exception 'Owner cannot see their grants';
  end if;
  begin
    insert into public.mahdar_office_memberships (office_id, member_id, role)
    values (current_setting('test.office_b')::uuid, '00000000-0000-4000-8000-00000000aa06', 'lawyer');
    raise exception 'Cross-office grant succeeded';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.mahdar_offices set owner_id='00000000-0000-4000-8000-00000000aa02';
    raise exception 'Protected owner_id was writable';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.mahdar_office_memberships (office_id, member_id, role)
    values (current_setting('test.office_a')::uuid, '00000000-0000-4000-8000-00000000aa06', 'owner');
    raise exception 'Unrecognized role was granted';
  exception when check_violation then null;
  end;
end $$;

do $$
declare
  member record;
begin
  for member in select * from (values
    ('00000000-0000-4000-8000-00000000aa03','lawyer'),
    ('00000000-0000-4000-8000-00000000aa04','secretary'),
    ('00000000-0000-4000-8000-00000000aa05','intern')) as m(member_id,role)
  loop
    perform set_config('request.jwt.claim.sub',member.member_id,true);
    if (select count(*) from public.mahdar_offices) <> 1
       or not exists (select 1 from public.mahdar_offices where id=current_setting('test.office_a')::uuid)
       or (select count(*) from public.mahdar_office_memberships) <> 1
       or not exists (select 1 from public.mahdar_office_memberships where role=member.role) then
      raise exception 'Incorrect registry visibility for role %', member.role;
    end if;
    if exists (select 1 from public.dado_clients where payload->>'name'='Private synthetic client') then
      raise exception 'Registry role exposed private legal records';
    end if;
    update public.mahdar_office_memberships set role='lawyer';
    if found then raise exception 'Member can change role'; end if;
    delete from public.mahdar_office_memberships;
    if found then raise exception 'Member can revoke a grant'; end if;
    update public.mahdar_offices set name='Forbidden rename';
    if found then raise exception 'Member can rename office'; end if;
    delete from public.mahdar_offices;
    if found then raise exception 'Member can delete office'; end if;
    begin
      insert into public.mahdar_office_memberships (office_id,office_owner_id,member_id,role)
      values (current_setting('test.office_a')::uuid, '00000000-0000-4000-8000-00000000aa01',
              '00000000-0000-4000-8000-00000000aa06', 'lawyer');
      raise exception 'Member can forge an owner grant';
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000aa06',true);
do $$
begin
  if exists (select 1 from public.mahdar_offices) or exists (select 1 from public.mahdar_office_memberships) then
    raise exception 'Outsider can read registry';
  end if;
end $$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000aa01',true);
update public.mahdar_office_memberships set role='intern' where role='secretary';
delete from public.mahdar_office_memberships where role='lawyer';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000aa03',true);
do $$
begin
  if exists (select 1 from public.mahdar_offices) or exists (select 1 from public.mahdar_office_memberships) then
    raise exception 'Revoked member kept access';
  end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000aa04',true);
do $$
begin
  if not exists (select 1 from public.mahdar_office_memberships where role='intern') then
    raise exception 'Owner could not change role';
  end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-00000000aa04","is_anonymous":true}',true);
do $$
begin
  if exists (select 1 from public.mahdar_offices) or exists (select 1 from public.mahdar_office_memberships) then
    raise exception 'Anonymous auth session can read registry';
  end if;
end $$;

reset role;
set local role anon;
do $$
begin
  begin
    perform count(*) from public.mahdar_office_memberships;
    raise exception 'Unauthenticated role can read registry';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
