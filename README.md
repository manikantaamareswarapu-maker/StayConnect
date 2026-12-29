# Stay Connect

A free-access pilot for connecting students seeking housing in Paris and Île-de-France with authorized rental professionals. It is not a booking, deposit, payment, lease-signing, dossier-vault or commission collection service.

## Run locally

Requires the project's supported Node and npm versions. In your WSL project directory:

```bash
git switch feature/mvp-ui
git pull --ff-only
npm ci
cp .env.example .env.local  # Only if .env.local does not already exist
# Set the public Supabase project URL and publishable key in .env.local.
npm run dev
```

Open http://localhost:3000. Existing users should retain their current .env.local.

| Route | Feature |
|---|---|
| / | Live search, clearly marked sample listings, WhatsApp listing import |
| /account | Sign in, account creation, email confirmation resend, professional application |
| /reset-password | Password recovery and password change |
| /student | Saved approved properties, optional enquiries, rental outcome and report history |
| /agent | Authorized agent's draft editor, photo upload, moderation submission and enquiry outcome |
| /admin | Restricted professional authorization and property moderation, enquiry review, listing reports |
| /notifications | Private student, agent and administrator inbox with read/unread status |
| /help | Safety and pilot information |

## Verification

`npm run check` runs lint, tests and a production build. See SUPABASE_SETUP.md for existing database migrations and configuration; PILOT_RELEASE.md for testing and launch gates. tests/pilot-rls.sql is a rollback-only database test, intended for a dedicated test database or developer-authorized controlled transaction.

No fake listings should be published. Sample listings are illustrative and are separate from live data. The current pilot does not charge platform fees. No automated verification of signed leases or actual external contact is claimed.
