# Notice alerts (Telegram and email)

Students subscribe on the Notices tab for a Regional Centre, a study centre or a programme. When a new notice matches, they get a Telegram message or an email. The static site cannot send messages, so this Cloudflare Worker does it. It checks `data/notices.json` every six hours.

## One-time setup

1. **Telegram bot.** In Telegram, message `@BotFather`, send `/newbot`, and note the bot's username and token.
2. **Email.** Create a Resend account, verify the sending domain (`archive.letsprepare.in`), and create an API key.
3. **KV namespace.** Run `npx wrangler kv namespace create ignou-archive-notify` from `notify-worker/`. Put the printed `id` in `wrangler.toml` under `[[kv_namespaces]]`.
4. **Config.** In `wrangler.toml`, set `TELEGRAM_BOT_USERNAME` (without the @). Check `MAIL_FROM`, `NOTICES_URL` and `PUBLIC_URL`.
5. **Secrets** (run from `notify-worker/`, never commit these):
   ```sh
   npx wrangler secret put TELEGRAM_BOT_TOKEN        # from BotFather
   npx wrangler secret put TELEGRAM_WEBHOOK_SECRET   # any long random string
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put SIGNING_SECRET            # any long random string, e.g. openssl rand -base64 48
   ```
6. **Deploy.** `npx wrangler deploy`. Then tell Telegram where to send updates (replace the two values):
   ```sh
   curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=https://ignou-archive-notify.ignouarchive.workers.dev/telegram&secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```
7. **Site.** `js/notice-alerts.js` calls the Worker at the URL in that file. It must match `PUBLIC_URL`. The page's Content Security Policy already allows that host.

## Endpoints

- `POST /subscribe`: `{channel: "telegram" | "email", address?, filter: {rc, centre, programme}}`. Email sends a confirmation link. Telegram returns a link to open the bot.
- `GET /confirm?t=`: confirms an email subscription.
- `GET /unsubscribe?id=&k=`: stops an email alert (signed link included in every email).
- `POST /telegram`: bot webhook. `/start <token>` subscribes, `/stop` unsubscribes.

## Notes

- The first scheduled run only records the notices already published, so nobody is flooded on day one.
- Subscribe requests are limited to 5 per IP per hour. Add a Cloudflare rate-limit rule as well if spam appears.
- Subscriptions live in KV. Nothing is stored in the browser except the filter the student picks on screen.
