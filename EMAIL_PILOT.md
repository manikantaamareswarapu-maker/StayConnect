# Manual email pilot (no domain)

The `test-notification-email` Edge Function is isolated from the real notification queue. The fixed sender is `Stay Connect <onboarding@resend.dev>`. In Supabase Edge Function Secrets, set `RESEND_API_KEY` and `STAYCONNECT_TEST_EMAIL` (the email address associated with the Resend account). Keep `STAYCONNECT_EMAIL_ENABLED` unset or false. Do not share secret keys in chat or commit them.

Open the function in the Supabase Dashboard, click Test, select POST, use the service_role authorization option (or project secret key in the apikey header in a trusted admin environment), and send `{}`. The function independently validates the exact service credential, never accepts a recipient from request data, and uses a daily idempotency key. A 200 response with `status: accepted` confirms provider acceptance only. Check the recipient inbox and Resend dashboard; a 403 provider response may indicate that the test recipient differs from the Resend sign-up address. Test quota still applies. Never enable the production worker or schedule during this test. Remove the test recipient secret after testing; the production worker has separate configuration and requires a verified sender domain plus a public HTTPS application origin.

Unit test: `node --test tests/email-pilot.test.mjs`. No real email is sent in unit tests.
