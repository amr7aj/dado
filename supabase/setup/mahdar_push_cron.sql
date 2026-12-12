-- Run manually as owner ONLY after verifying the RLS migrations and deploying
-- mahdar-dispatch to the same Supabase project. Edit the project URL below.
-- Enable the Cron and pg_net extensions through Supabase before running.
-- No secret is printed, passed to Git, or carried in the request URL.
do $setup$
declare
  function_endpoint constant text := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/mahdar-dispatch';
begin
  if function_endpoint !~ '^https://[a-z0-9]{20}\.supabase\.co/functions/v1/mahdar-dispatch$' then
    raise exception 'Set the exact dedicated project Edge Function URL first';
  end if;
  if not exists (select 1 from vault.secrets where name = 'mahdar_edge_dispatch_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'mahdar_edge_dispatch_secret');
  end if;
  if not exists (select 1 from vault.secrets where name = 'mahdar_edge_dispatch_url') then
    perform vault.create_secret(function_endpoint, 'mahdar_edge_dispatch_url');
  elsif not exists (
    select 1 from vault.decrypted_secrets where name = 'mahdar_edge_dispatch_url' and decrypted_secret = function_endpoint
  ) then
    raise exception 'A different dispatch URL is already configured; review it in Vault before changing';
  end if;

  perform cron.schedule('mahdar-edge-appointment-push', '*/5 * * * *', $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'mahdar_edge_dispatch_url'),
      headers := jsonb_build_object(
        'x-mahdar-dispatch', (select decrypted_secret from vault.decrypted_secrets where name = 'mahdar_edge_dispatch_secret'),
        'content-type', 'application/json'
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 25000
    )
  $job$);
end
$setup$;
