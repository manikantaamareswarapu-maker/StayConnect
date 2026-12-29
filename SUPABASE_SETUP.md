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
