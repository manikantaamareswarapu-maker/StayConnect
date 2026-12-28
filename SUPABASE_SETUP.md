# StayConnect database connection

1. Copy .env.example to .env.local.
2. Open the StayConnect Supabase project's Connect dialog or Settings > API Keys.
3. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY using the project URL and enabled publishable key.
4. Run npm ci and npm run dev.

Do not put the database password, secret key, service-role key or .env.local in Git. Browser operations use RLS; there is no privileged client in the app.

The project already has the core schema migration applied. Do not apply it a second time to the same database.

Email/password accounts and the agent application flow use Supabase Auth. Confirm redirect URLs for localhost and production before deploying. Supabase's default email delivery is limited to authorized project-team addresses; configure custom SMTP before inviting public test users. During the pilot, an agent can submit an application without a SIRET; if entered, it must be 14 digits. Professional authorization is still required and must be reviewed before listing. A verified agent can save an imported listing as a private draft. Admin verification and listing moderation UI, photo storage policies, persistent favorites, and end-to-end account testing are future work.

The sample property section is explicitly fictional and is independent of the database.
