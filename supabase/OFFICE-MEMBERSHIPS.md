# Mahdar office membership groundwork

This is a registry, not shared case management. The existing per-account clients,
cases, appointments, tasks, profile, private file objects, and notification/push
policies are untouched. No records are copied into an office automatically.

| Registry action | Office owner | Lawyer, secretary, intern | Non-member |
| --- | --- | --- | --- |
| Read an office | Own office | Assigned office | No |
| Read its roster | Yes | Own assignment only | No |
| Rename/delete an office | Yes | No | No |
| Grant, change, revoke a role | Yes | No | No |
| Open another account's records or files through membership | No | No | No |

An authenticated non-anonymous account can create its own office; ownership is
separate from the three member roles. A grant targets an existing auth account's
UUID. There is intentionally no public user directory, invitation email, sign-up
link, or customer-facing Office screen yet. Revocation takes effect on the next
database request without waiting for token refresh. A granted role is not a
claim that the collaborator has the corresponding legal qualification.

## Verification before deployment

On a disposable Supabase development database migrated to the candidate commit,
run as the local administrator:

```sh
psql "$LOCAL_DATABASE_URL" -f supabase/tests/workspace_rls.sql
psql "$LOCAL_DATABASE_URL" -f supabase/tests/mahdar_office_memberships_rls.sql
```

The membership test uses synthetic IDs inside a rolled-back transaction. Never
point these commands at production. Run the existing attachment and notification
RLS suites as well before releasing any policy changes. Supabase [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security)
and [Data API grant guidance](https://supabase.com/docs/guides/api/securing-your-api)
explain the policy and privilege layers.

## Before enabling teamwork on legal records

Define which records and actions each role can access, including which interns are
assigned to which matters. Add explicit workspace/case relationships and confirm
how existing personal records opt in. Enforce the resulting rules for the Data API,
object storage and signed URL issuance, exports, search, notification delivery, and
any background handlers. Add secure invitation/acceptance, membership UI, audit
history and end-to-end tests across roles and offices. Do not remove the current
owner filters in the interim.
