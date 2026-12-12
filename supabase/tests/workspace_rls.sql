-- Run with psql connected as the local project database admin.
-- Uses fake IDs, and leaves no data after rollback.
\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email)
values ('7c34a4e7-cf7e-4084-bdb6-06e59940d800', 'dado-owner-a@example.invalid'),
       ('12c87f64-ae96-44f4-a4fa-663f3c6b909e', 'dado-owner-b@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub','7c34a4e7-cf7e-4084-bdb6-06e59940d800',true);
insert into public.dado_clients (id, user_id, payload)
values ('4c80a6d9-671c-4c33-9468-22bbfdfec8ba', auth.uid(), '{"name":"موكل تجريبي","phone":"000"}');
insert into public.dado_appointments (id, user_id, payload)
values ('c6375a97-2bee-49f2-af79-2eb090db0100', auth.uid(),
'{"clientId":"4c80a6d9-671c-4c33-9468-22bbfdfec8ba","title":"جلسة تجريبية","date":"2026-12-12","time":"09:00","status":"scheduled"}');
update public.dado_clients set payload = payload || '{"name":"اسم معدّل"}' where id='4c80a6d9-671c-4c33-9468-22bbfdfec8ba';
do $$
begin
  if (select count(*) from public.dado_appointments) <> 1 then raise exception 'Owner cannot see their appointment'; end if;
  if (select revision from public.dado_clients limit 1) <> 2 then raise exception 'Revision not maintained'; end if;
  if (select payload->>'name' from public.dado_clients limit 1) <> 'اسم معدّل' then raise exception 'Owner update failed'; end if;
end $$;

select set_config('request.jwt.claim.sub','12c87f64-ae96-44f4-a4fa-663f3c6b909e',true);
do $$
declare affected integer;
begin
  if (select count(*) from public.dado_clients) <> 0 then raise exception 'Cross-account read'; end if;
  if (select count(*) from public.dado_appointments) <> 0 then raise exception 'Cross-account appointment read'; end if;
  update public.dado_clients set payload='{"name":"bad"}' where id='4c80a6d9-671c-4c33-9468-22bbfdfec8ba';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Cross-account update'; end if;
  delete from public.dado_appointments where id='c6375a97-2bee-49f2-af79-2eb090db0100';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Cross-account delete'; end if;
  begin
    insert into public.dado_clients (user_id, payload)
    values ('7c34a4e7-cf7e-4084-bdb6-06e59940d800', '{"name":"bad"}');
    raise exception 'Forged owner allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.dado_appointments (user_id, payload)
    values (auth.uid(),'{"clientId":"4c80a6d9-671c-4c33-9468-22bbfdfec8ba","title":"bad","date":"2026-12-12","time":"09:00","status":"scheduled"}');
    raise exception 'Cross-account appointment link allowed';
  exception when foreign_key_violation then null;
  end;
end $$;
reset role;
set local role anon;
do $$
begin
  begin
    perform count(*) from public.dado_clients;
    raise exception 'Anonymous read allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
