-- Applies after 20261212120010_mahdar_web_push.
-- Vault is enabled by default on hosted Supabase. Fail closed if it is absent.
begin;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- Never return the secret. Hash before comparing so equality doesn't compare
-- the chosen plaintext against the stored plaintext byte by byte.
create schema if not exists mahdar_internal;
revoke all on schema mahdar_internal from public, anon, authenticated;
grant usage on schema mahdar_internal to service_role;

create or replace function mahdar_internal.push_secret_matches(supplied text)
returns boolean
language sql stable security definer set search_path = ''
as $auth$
  select case when supplied ~ '^[0-9a-f]{64}$' then exists (
    select 1 from vault.decrypted_secrets s
    where s.name = 'mahdar_edge_dispatch_secret'
      and extensions.digest(supplied, 'sha256') = extensions.digest(s.decrypted_secret, 'sha256')
  ) else false end
$auth$;

revoke all on function mahdar_internal.push_secret_matches(text) from public, anon, authenticated;
grant execute on function mahdar_internal.push_secret_matches(text) to service_role;

create or replace function public.mahdar_push_secret_matches(supplied text)
returns boolean language sql stable security invoker set search_path = ''
as $wrapper$
  select mahdar_internal.push_secret_matches(supplied)
$wrapper$;
revoke all on function public.mahdar_push_secret_matches(text) from public, anon, authenticated;
grant execute on function public.mahdar_push_secret_matches(text) to service_role;
comment on function public.mahdar_push_secret_matches(text)
  is 'Internal service-only dispatcher authentication. Returns no secret or Vault content.';
commit;
