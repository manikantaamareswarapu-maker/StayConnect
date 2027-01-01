# Public demonstration release (not a public rental service)

The public demo branch is separate from feature/mvp-ui. Do not merge the disconnected backend into the operational application.

## Release gates
- Verify the legal publisher, hosting identification, privacy contact and applicable technical processing disclosures. Obtain independent advice for public operation; noindex stays enabled until reviewed.
- Build on this branch with no real Supabase URL or key and verify the site has no live listings, account registration, agent upload, notifications or other calls to the operational backend. Inspect the built JavaScript/network requests. The shared Supabase client is deliberately disabled in this branch.
- Test the sample filters and shortlist at desktop/mobile sizes. Run npm ci and npm run check; run local smoke tests and check /legal.
- The previous deployment and Supabase project are unchanged. Replacing the website with this build does not close existing public database/auth endpoints. Before describing the operational system as private, restrict its public access server-side, with a reviewed backup and rollback plan, or isolate private testing in a separate test environment. Do not delete data.
- Keep this branch separate from the operational application. Confirm the owner accepts the removal of live listings and public registration before deploying it to the existing custom domain.
- No payments, commissions, genuine public rental listings, reservations or claims of legal certification.

## Build
Use a clean checkout of release/public-demo, Node compatible with the project's package.json, no production secrets, and STAYCONNECT_STATIC_PREVIEW=1 for the static hosting build. Do not override the shared client's disconnected state. Confirm the resulting static export and the existing deployment provider configuration before switching the domain's release.

## Rollback
Keep the existing deployment available for rollback and preserve all data. Do not re-enable uncontrolled public onboarding as part of a rollback.
