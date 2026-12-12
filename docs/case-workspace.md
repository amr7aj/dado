# Case workspace

From **القضايا**, open a case and use **الملف**, **التسلسل الزمني**, **الأرشيف** or **الدفعات**.

- The timeline is built from currently visible records. Existing appointments without an explicit case ID must match both the exact case number and client, without ambiguity among visible cases. It is not a change audit.
- Files remain in the private Storage bucket. Owners can categorize any existing files (default: **أخرى**), preview validated PNG/JPEG images locally, inspect PDF details, and download originals. PDFs are not embedded in the application.
- Configure a case's currency and fee before adding payments. Each accepted currency uses two stored minor-unit decimals; do not aggregate different currencies into one amount. Legacy amounts had no currency and are preserved but not silently imported. The receipt button opens a branded printable statement; choose **Save as PDF** in the print dialog.
- The ledger is append-only for signed-in users and represents office fee receipts only; it is not accounting for client funds, a tax invoice, a refund, or an audit consignment system. Corrections/refund workflows are not implemented. A case with receipts cannot be deleted from the app; close the case instead.

Apply `supabase/migrations/20261212120040_mahdar_case_workspace.sql` after the original workspace and attachment migrations. Run `supabase/tests/mahdar_case_workspace_rls.sql` on an isolated Supabase environment. In staging, test a case with one receipt, a PDF and a raster image, with separate owner accounts, and verify client-facing attachment download/photo preview and desktop/mobile print dialogs. Avoid adding test ledger receipts to real case accounts.
