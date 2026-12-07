# Falling Feathers payments (Cloudflare Worker)

A tiny server between the website and Stripe. It creates a Stripe Checkout page for exactly the amount the player typed (from $3), and verifies the payment when they come back. The Stripe secret key lives only here, never in the game.

## Deploy (one time, about 15 minutes)

1. **Stripe:** make an account at stripe.com. Stay in **Test mode** at first. Copy the **Secret key** from Developers → API keys (it starts with `sk_test_`).
2. **Cloudflare:** make a free account at cloudflare.com.
3. In Terminal:
   ```
   cd ~/Desktop/"matching game"/worker
   npm install
   npx wrangler login
   npx wrangler secret put STRIPE_SECRET_KEY
   ```
   (paste the `sk_test_…` key when it asks)
   ```
   npx wrangler deploy
   ```
   It prints the Worker's address, like `https://falling-feathers-payments.<you>.workers.dev`.
   Quick check that it's working (put your address in):
   ```
   curl -X POST https://falling-feathers-payments.<you>.workers.dev/checkout -H "Content-Type: application/json" -d '{"amount":5}'
   ```
   It should answer with a `checkout.stripe.com` link. Open it to see the $5 checkout page.
4. Put that address in `PAYMENTS_API` in `src/game/ui/WebPayments.js` (or send it to Claude).
5. **Test:** donate on the website with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. Your perks should unlock, and the payment shows up in Stripe's dashboard.

## Going live

1. In Stripe, turn Test mode off and finish account activation (business details and bank account). Live payments are blocked until Stripe approves it.
2. Copy the live secret key (`sk_live_…`) and run `npx wrangler secret put STRIPE_SECRET_KEY` again with it. Nothing in the game changes.
3. Make one small real donation with your own card, check that the perks unlock, then refund it in Stripe. (The 4242 test card is declined in live mode, which is expected.)

**Keys:** never commit a key or paste one into a chat. If one leaks, roll it in Stripe (Developers → API keys) right away. `.dev.vars` (for local testing) is already gitignored.

**Logs:** `npm run logs` shows the Worker's requests live, which helps if a payment doesn't unlock.

## Settings

`wrangler.toml`:
- `GAME_URL`: where players come back to after paying.
- `ALLOWED_ORIGINS`: which websites may use this Worker (the live site and the local dev server).

## Why there's no webhook or database

Stripe's guides often add a webhook and a database of orders. This Worker asks Stripe directly instead: when the player comes back, `/verify` looks the checkout up with the secret key, so the answer comes from Stripe itself and can't be faked by the player. It also marks the payment as claimed on Stripe's side. Every payment is still listed in your Stripe dashboard. A webhook would only be needed to do something when the player never comes back, like emailing a receipt (Stripe can send receipts itself: Settings → Emails).

## How a payment is checked

`GET /verify` asks Stripe about the checkout. It only says paid if Stripe says the payment went through. The first time it's checked, it marks the payment as claimed (on the Stripe payment itself), so each payment unlocks perks once.
