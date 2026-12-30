# Manual email pilot (no domain)

The `test-notification-email` Edge Function is isolated from the real notification queue. The fixed sender is `Stay Connect <onboarding@resend.dev>`. In Supabase Edge Function Secrets, set `RESEND_API_KEY` and `STAYCONNECT_TEST_EMAIL` (the email address associated with the Resend account). Keep `STAYCONNECT_EMAIL_ENABLED` unset or false. Do not share secret keys in chat or commit them.

Open the function in the Supabase Dashboard, click Test, select POST, use the service_role authorization option (or project secret key in the apikey header in a trusted admin environment), and send `{}`. The function independently validates the exact service credential, never accepts a recipient from request data, and uses a daily idempotency key. A 200 response with `status: accepted` confirms provider acceptance only. Check the recipient inbox and Resend dashboard; a 403 provider response may indicate that the test recipient differs from the Resend sign-up address. Test quota still applies. Never enable the production worker or schedule during this test. Remove the test recipient secret after testing; the production worker has separate configuration and requires a verified sender domain plus a public HTTPS application origin.

Unit test: `node --test tests/email-pilot.test.mjs`. No real email is sent in unit tests.

### If the dashboard returns 401
Generate a dedicated test-only token in WSL using `openssl rand -hex 32`. Save it to Supabase Edge Function Secrets as `STAYCONNECT_EMAIL_TEST_TOKEN`. In the test panel add header `x-test-token` with the same value. This token is limited to the configured test recipient and does not grant database or production delivery access. Do not share it. Remove the token and test recipient from Secrets when finished.

### Recommended: use the administrator dashboard
Run the latest application locally on http://localhost:3000, sign in with a verified administrator account, open /admin and click Send test email. The function verifies the user session with Supabase Auth and checks the user's own administrator membership using RLS. No manually copied token is required. The server still sends only to STAYCONNECT_TEST_EMAIL. Keep automatic delivery disabled for the domain-free pilot.
