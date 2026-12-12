# Workspace backup and activity

Open **الإعدادات → النشاط والنسخ الاحتياطي** in the signed-in workspace.

- Activity records owner-authenticated additions, updates and deletions after the migration is applied. It stores only the private owner partition plus timestamp, event category and action; it does not store affected record IDs, field values, or file names. It is not a log of sign-ins, downloads, service/admin changes without a signed-in owner, or failed requests.
- Download creates a point-in-time, unencrypted JSON export of the signed-in owner's clients, cases, agenda, tasks, office profile, billing, payments, attachment metadata and activity. It excludes attachment binaries, internal object paths, auth credentials, and browser notification subscriptions. This is data export only; the app does not import it. Keep a separate protected copy of the actual attachment files and a proper database backup if point-in-time restore or disaster recovery is required.
- Existing RLS policies enforce owner access. The export RPC runs with the caller's permissions and has no owner parameter. The audit trigger is not reachable by the app; direct audit table mutations are not granted.
- Apply `20261212122828_mahdar_workspace_activity_backup.sql` only after the workspace, attachment and case billing migrations. On a disposable test project, run `supabase/tests/mahdar_activity_backup_rls.sql` after applying the schema. Never run the fixture on the production database. Review backups and retention before adding real case data.
