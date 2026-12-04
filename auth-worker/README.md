# Google sign-in for the archive

The site (`auth.js`) talks to a small Cloudflare Worker (`src/index.js`). The Worker does the Google sign-in and holds the client secret. The site never sees the secret.

## One-time setup

1. **Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: *Web application*
   - Authorized redirect URI: `https://auth.letsprepare.in/auth/google/callback`
   - Copy the **Client ID** and **Client secret**.
   - On the OAuth consent screen, add the app name, support email, and the `openid`, `email`, `profile` scopes. Publish it, or add test users while it is in testing.

2. **Set the Worker config** in `wrangler.toml`:
   - `GOOGLE_CLIENT_ID`: the Client ID.
   - `REDIRECT_URI`: must match the redirect URI above exactly.
   - `ALLOWED_ORIGINS`: the pages that may sign people in (no trailing slash).

3. **Set the secrets** (run from `auth-worker/`, never commit these):
   ```sh
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler secret put SESSION_SECRET   # any long random string, e.g. output of: openssl rand -base64 48
   ```

4. **Deploy**:
   ```sh
   npx wrangler deploy
   ```
   Route the Worker to `auth.letsprepare.in` (uncomment and edit the `[[routes]]` block, or add the route in the Cloudflare dashboard). The `letsprepare.in` domain must be on Cloudflare.

5. **Turn it on for the site.** In `auth.js`, set `AUTH_BASE` to `https://auth.letsprepare.in`. It is empty for now, so the sign-in button stays hidden until the Worker is live.

## How it works

- `/auth/google/start?return=<page>` sends the browser to Google. The `state` value is signed and expires after 10 minutes.
- `/auth/google/callback` exchanges the code for an ID token, checks issuer, audience and expiry, and redirects back to the page with `#auth=<session>`.
- The page stores the session token in `localStorage` and sends it as `Authorization: Bearer ...` to `/auth/me`.
- Sessions last 14 days. Signing out deletes the token in the browser.

## Limits to know about

- **No server-side sign-out.** Tokens stay valid until they expire, even after "Sign out". Revoking one early would need a store (for example Workers KV).
- **The token is in `localStorage`.** Any script running on the page could read it. Acceptable for an archive with no sensitive data. Do not store anything more sensitive behind this login.
- **Only Google.** The Outlook, Yahoo, Zoho and WhatsApp strings in the pages are not wired up.
- **Labels are English.** `auth.js` reads `UI.t()` if the page exposes it. The archive pages keep their translations in their own inline script, so the labels stay English until that is connected.
