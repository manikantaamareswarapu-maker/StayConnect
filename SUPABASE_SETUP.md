# StayConnect database connection

1. Copy .env.example to .env.local.
2. Open the StayConnect Supabase project's Connect dialog or Settings > API Keys.
3. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY using the project URL and enabled publishable key.
4. Run npm ci and npm run dev.

Do not put the database password, secret key, service-role key or .env.local in Git. Browser operations use RLS; there is no privileged client in the app.

The project already has the core schema migration applied. Do not apply it a second time to the same database.

Email/password accounts and the agent application flow use Supabase Auth. Confirm redirect URLs for localhost and production before deploying. Supabase's default email delivery is limited to authorized project-team addresses; configure custom SMTP before inviting public test users. During the pilot, an agent can submit an application without a SIRET; if entered, it must be 14 digits. Professional authorization is still required and must be reviewed before listing. A verified agent can save an imported listing as a private draft. The /admin dashboard is available to users with an explicitly provisioned admin_memberships row. Admins may review saved profiles, verify agent authorization, and moderate properties submitted for review. Verified agents create, edit, upload photos to, and submit drafts from /agent. Agents can withdraw drafts or published listings and mark published listings rented. Submitted listings are frozen until administrator review; the administrator may withdraw them. Admins preview actual photos before publication. The dashboard does not expose auth passwords or all sign-ups. Public email delivery, authenticated photo upload testing, full moderation workflow testing, and production hardening remain future work.

The sample property section is explicitly fictional and is independent of the database.

The admin profile-read migration is already applied in the connected StayConnect database. Administrator membership is provisioned separately after confirming the account; do not commit user IDs or privileged credentials into source code. SIRET is optional during the pilot, not a substitute for professional authorization review.

The private property-photos bucket and migration are already applied to the connected database. The application stores JPEGs in user/property folders, converts JPEG/PNG/WebP input to 2000px JPEG without original metadata, and limits stored files to 5 MiB. Signed URLs expire after five minutes; withdrawing a property blocks new public URLs but existing signed links can remain valid until expiry. The UI limits each listing to eight photos; quotas and upload rate limiting still need production hardening. Incomplete upload cleanup may require an administrator to remove orphan files using the Storage API/dashboard. Never manipulate storage.objects directly.

Student dashboard: /student uses the existing saved_properties table and its ownership policies. Only currently published properties from verified agents appear in the shortlist; unavailable saved items can be removed without revealing their details. Live browsing filters the latest 100 listings; saved homes supports up to 1000 saved rows during the pilot. Call and WhatsApp links open external phone/messaging tools and do not record contact or booking events. Verify saved-home persistence and cross-account privacy with two test accounts before launch.

The enquiry/report migration is already applied to the connected database. Rental enquiries are explicitly created by signed-in students; only the student, the listing's verified agent and administrators can read them. Each side can update its own outcome only; the database trigger prevents editing the other party's report. Reports contain structured reasons only, are hidden from agents, and can be reviewed by administrators. Deleting an enquiry removes both parties' outcomes. No calls, WhatsApp messages, payments or lease documents are monitored. The /reset-password and /account callbacks must be allowed in Supabase Auth. See PILOT_RELEASE.md for the deployment and legal/security gates.

The publication guards migration additionally requires a submitted listing, verified agent with an authorization reference, and at least one stored accommodation photo before publishing. The administrator must still perform actual legal and photo review; database checks do not prove an authorization or identify fake photos.

The in-app notifications migration is already applied to the connected database. Existing RLS-protected account, listing, enquiry and report changes emit private recipient notifications via non-exposed trigger functions. No client can insert a notification. Admin notifications also require current admin membership. The inbox polls every 30 seconds while visible; no historical events are backfilled and direct maintenance mutations without an authenticated actor do not generate alerts. No email, SMS or browser push is sent. See tests/notifications-rls.sql for rollback-only verification.

### New-home alerts
Apply the new-home alerts migration after in-app notifications. Submission queues an admin review alert; only the approved pending-to-published transition sends new-home alerts to confirmed student accounts (or other confirmed accounts that explicitly opt in). The inbox includes a per-account opt-out. Alerts are in-app and refresh every 30 seconds; existing properties are not backfilled. The SQL test `tests/new-home-alerts-rls.sql` exercises real submission, simulated publication and preference isolation in a rolled-back transaction without uploading fictitious photos.

## Optional email alerts (Resend)
Email alerts are opt-in per signed-in account on `/notifications`. They are queued from the existing trusted notification events: admin review, publication/agent status, new homes, enquiries and safety activity. Only verified account email addresses are used. No listing contact details, private addresses or user-supplied messages are included.
The migration creates a service-only outbox and an atomic claim function. The Edge Function `send-notification-emails` is inactive unless explicitly configured. In-app alerts remain independent. SMS is not implemented.

### Activation checklist (project owner)
1. Create a Resend account and verify a sender domain you own (DNS records supplied by Resend). Use a sending-only API key and, for the pilot, stay on the free plan. Verify Supabase Auth email confirmation is on and review existing pilot accounts before activation.
2. Publish the application at an HTTPS origin that users can actually access. Do not use localhost for outgoing links.
3. In Supabase Edge Functions → Secrets, set these values privately (never in GitHub or browser code):
   - `RESEND_API_KEY`: your sending API key
   - `STAYCONNECT_EMAIL_FROM`: e.g. Stay Connect <notifications@your-verified-domain.example>
   - `STAYCONNECT_APP_ORIGIN`: the deployed site origin, e.g. https://your-site.example (no path)
   - `STAYCONNECT_EMAIL_WORKER_TOKEN`: a random secret of at least 32 characters, generated locally
   - `STAYCONNECT_EMAIL_ENABLED`: true only when ready to test
4. Deploy the worker with gateway JWT verification off because it authenticates every POST using the dedicated secret `x-worker-token`. Its database key is read from the protected Edge Function environment. Do **not** make the worker token public.
5. For a test, opt in with a verified test account and create a real permitted notification event. Invoke the worker privately with the token and check the inbox and provider status. Provider acceptance is not proof of delivery.
6. Only after testing, configure Supabase Cron to invoke the worker every five minutes via HTTP POST. Store the same worker token in Supabase Vault; read it at runtime for `x-worker-token`, never hardcode it in a scheduled SQL command. No scheduler is installed automatically. Review the provider free-plan quota and notification volume before increasing cadence.
7. For emergency pause, set `STAYCONNECT_EMAIL_ENABLED=false` and disable the Cron job. Jobs older than 24 hours are skipped. Uncertain provider sends are marked unknown rather than automatically retried; inspect provider logs before any manual resend. Processed queue records expire after 30 days when the worker runs.

References: https://resend.com/docs/dashboard/domains/introduction ; https://supabase.com/docs/guides/functions/secrets ; https://supabase.com/docs/guides/functions/schedule-functions

Tests: `npm run check` (includes mock provider tests) and `tests/email-notifications-rls.sql` (rollback-only; no emails sent).
