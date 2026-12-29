# Stay Connect — private pilot release checklist

## Local update

Stop Next.js with Ctrl+C, open the WSL terminal, run:

```bash
cd ~/projects/stayconnect
git status
git switch feature/mvp-ui
git pull --ff-only
npm ci
npm run check
npm run dev
```

If /student returns 404, run `ls src/app/student/page.tsx` and `git log -1 --oneline` before restarting. No new environment variable or privileged key is needed. Leave .env.local out of Git.

## Local route smoke check

With the local development or production server running, open a second WSL terminal and run `node tests/smoke-local.mjs`. If the server chose another port, pass its local origin (for example `node tests/smoke-local.mjs http://localhost:3001`). All eight routes should pass. The check is anonymous and read-only; it does not verify signed-in access, browser interactions or database policies. Run the separate authenticated workflow below before release.

## Test workflow (two separate test accounts and a real authorized listing, or isolated test project with labelled fixtures)

- Sign in as a student. Verify email confirmation, resend, recovery and logout. Verify an anonymous browser cannot read private records.
- As a verified authorized agent, create a property draft, supply actual rent, deposit and agency fee, and upload genuine photos with permission.
- Verify that an unapproved listing, private street address and draft photos do not appear in the public search or storage.
- Submit for review, switch to an administrator, review professional authorization, property details, required disclosures and genuine photos, then publish only if authorized and accurate.
- With a separate student account, find the property by city, postal code, type, rent, availability, zero deposit/fee and bills filters. Save it, sign out, sign in and check persistence. Other students must not see the saved record.
- Record an enquiry and share its reference directly with the agent. Record an independent result on each account. Only agreement on a signed lease is shown as a matching report; it is not proof of a lease.
- File a structured listing report; verify only the reporter and administrator can see it. Resolve or dismiss the report in the admin dashboard after investigation. Separately withdraw unsafe listings.
- Mark a legitimately rented property rented or withdraw it. Verify the public listing disappears, refreshed signed photo access is denied and the student's shortlist hides it.
- Verify the bell and notification inbox from separate student, agent and admin accounts; mark notifications read and confirm privacy across accounts.
- Recheck account switching, mobile/desktop screen widths, keyboard navigation, error handling and browser reload.
- Remove any test records and suspend any test-only agent before inviting external users. Do not publish AI-generated or unrelated photos as actual listings.

## Deployment preparation

The Next.js app can be deployed from GitHub with a Node-compatible host. For example, on a hosting account that supports Next.js, import the StayConnect repository, choose feature/mvp-ui for the preview branch, configure the two NEXT_PUBLIC_SUPABASE_* values from your existing project (never a service-role key), and use the standard npm build. Keep the environment private or protected until launch checks pass; noindex is not access control. Verify provider plan terms before choosing a free tier.

Set the Supabase Site URL and explicitly allow localhost and the exact approved preview/production callback URLs, including /account and /reset-password. Configure and test a custom SMTP sender/domain for non-project-team users. Public auth must not be enabled without delivery and rate-limit verification.

## Release blockers

- Confirm the operator's right to operate the service and the scope of agency/intermediation rules with qualified French counsel; verify every professional's authorization independently. SIRET can be optional in the onboarding UI but is not professional authorization.
- Finalize required rental-ad fields and applicable fee/energy disclosures, operator identification, privacy notice, terms, lawful basis, retention and deletion/access requests with an authorized operator and qualified counsel. The /help page is pilot information, not final legal terms. Do not admit real users before this is cleared.
- Confirm hosting account access, deployment protection, production domain and email delivery. Free tier limits and terms can change.
- Complete browser testing with separate accounts, actual authorized property publication, report handling and backup/recovery. Review security advisors, leaked password protection availability/settings, upload and enquiry abuse controls, monitoring, data retention and account deletion process.
- Confirm the listing agent's actual business contact details, provide a reporting/privacy contact and assign staff for moderation.
- No commissions, online payments, identity document vault, reservation or lease execution in this pilot. Do not claim a match is an independently verified booking.

## Rollback

Keep the existing Git branch history. If a release regresses, restore the previous known-good code via a reviewed revert commit; do not force-push or reset user changes. The new additive tables can remain in place; do not delete enquiry/report data as a rollback step. Back up the database before any future destructive migration.
