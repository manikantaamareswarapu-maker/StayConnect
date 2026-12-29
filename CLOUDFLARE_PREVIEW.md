# Cloudflare static preview

Use the existing stayconnect Worker, production branch `feature/mvp-ui`, root `/`.

Build command:

```sh
STAYCONNECT_STATIC_PREVIEW=1 NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY= npm run build
```

Deploy command: `npx wrangler deploy` (configuration in `wrangler.jsonc`).

This produces static assets in `out/` and deliberately omits database and authentication configuration. Never add private API keys to public build variables. The public demo is not the production marketplace. Local development with `.env.local` is unchanged. Check the home page and direct routes after deployment.
