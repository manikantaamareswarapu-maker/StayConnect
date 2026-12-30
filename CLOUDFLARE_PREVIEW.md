# Cloudflare hosted pilot

The existing `stayconnect` Worker deploys the `feature/mvp-ui` branch with root `/`.

Build command: `STAYCONNECT_STATIC_PREVIEW=1 npm run build`

Deploy command: `npx wrangler deploy` (configuration in `wrangler.jsonc`).

Set the Cloudflare production build variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the intended Supabase project. A publishable key is browser-safe only with appropriate RLS policies; never put service-role keys, secret API keys or email tokens in public environment variables. Removing these public variables and rebuilding returns the site to disconnected demo mode.

Set the Supabase Site URL to the hosted origin and allow the exact `/account` and `/reset-password` redirect paths, keeping localhost equivalents for development.

The hosted pilot uses static assets from `out/` and browser-side Supabase access. Verify anonymous browsing, confirmed account login, role-restricted dashboards, listing moderation, and notification behavior before inviting real users. Email delivery to general users requires a configured sender. The demo listings are fictional and never actual available homes.
